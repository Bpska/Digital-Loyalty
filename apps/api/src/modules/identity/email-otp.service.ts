import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { HttpStatus, Inject, Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { OtpChallenge, Prisma } from '@prisma/client';
import { UnrecoverableError } from 'bullmq';
import type Redis from 'ioredis';
import { createTransport, type Transporter } from 'nodemailer';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';
import type { Environment } from '../../config/environment';
import { PrismaService } from '../../database/prisma.service';
import { AsyncJobsService } from '../../infrastructure/queues/async-jobs.service';
import { REDIS_CACHE, REDIS_QUEUE } from '../../infrastructure/redis/redis.tokens';

type EmailPurpose = 'EMAIL_REGISTER' | 'EMAIL_VERIFY' | 'EMAIL_LOGIN' | 'EMAIL_CHANGE';
const purposes: EmailPurpose[] = ['EMAIL_REGISTER', 'EMAIL_VERIFY', 'EMAIL_LOGIN', 'EMAIL_CHANGE'];
const expirySeconds = 600;
const resendSeconds = 60;
const attemptLimit = 5;
const quotaWindowMs = 86_400_000;

const rateScript = `
  if redis.call('EXISTS', KEYS[1]) == 1 then return 0 end
  if tonumber(redis.call('GET', KEYS[2]) or '0') >= 5 then return 0 end
  if tonumber(redis.call('GET', KEYS[3]) or '0') >= 20 then return 0 end
  redis.call('SET', KEYS[1], ARGV[2], 'EX', ARGV[1])
  for i = 2, 3 do
    if redis.call('INCR', KEYS[i]) == 1 then redis.call('EXPIRE', KEYS[i], 900) end
  end
  return 1`;

const clearCooldownScript = `
  if redis.call('GET', KEYS[1]) == ARGV[1] then return redis.call('DEL', KEYS[1]) end
  return 0`;

const quotaScript = `
  redis.call('ZREMRANGEBYSCORE', KEYS[1], '-inf', ARGV[1])
  local count = redis.call('ZCARD', KEYS[1])
  if count >= tonumber(ARGV[2]) then return 0 end
  redis.call('ZADD', KEYS[1], ARGV[3], ARGV[4])
  redis.call('PEXPIRE', KEYS[1], ARGV[5])
  return count + 1`;

const claimDeliveryScript = `
  if not redis.call('ZSCORE', KEYS[1], ARGV[1]) then return 0 end
  redis.call('PSETEX', KEYS[2], ARGV[2], '1')
  return 1`;
const releaseUnclaimedScript = `
  if redis.call('EXISTS', KEYS[2]) == 0 then return redis.call('ZREM', KEYS[1], ARGV[1]) end
  return 0`;

@Injectable()
export class EmailOtpService implements OnModuleInit {
  private readonly logger = new Logger(EmailOtpService.name);
  private transport?: Transporter;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService<Environment, true>,
    private readonly jobs: AsyncJobsService,
    @Inject(REDIS_CACHE) private readonly cache: Redis,
    @Inject(REDIS_QUEUE) private readonly quota: Redis,
  ) {}

  get enabled(): boolean {
    return this.config.get('EMAIL_OTP_ENABLED', { infer: true }) === 'true';
  }

  onModuleInit(): void {
    if (this.enabled) this.jobs.registerHandler('email.otp', async ({ challengeId }, lastAttempt) => {
      if (typeof challengeId === 'string') await this.deliver(challengeId, lastAttempt);
    });
  }

  async request(email: string, purpose: 'register' | 'login', ipAddress: string) {
    this.requireEnabled();
    const destination = email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email: destination },
      select: {
        id: true, emailVerifiedAt: true, isActive: true, deletedAt: true, platformRole: true,
        memberships: {
          where: { isActive: true, deletedAt: null, business: { status: 'ACTIVE', deletedAt: null } },
          select: { role: true },
        },
      },
    });
    if (purpose === 'register' && !user) return this.issue(destination, ipAddress, 'EMAIL_REGISTER');
    if (purpose === 'login' && user?.emailVerifiedAt && user.isActive && !user.deletedAt && this.eligible(user)) {
      return this.issue(destination, ipAddress, 'EMAIL_LOGIN', user.id);
    }
    // Keep public responses and admission behavior independent of account eligibility.
    return this.issue(destination, ipAddress);
  }

  eligible(user: { platformRole: string; memberships: { role: string }[] }): boolean {
    return user.platformRole === 'NONE' &&
      (user.memberships.length === 0 || user.memberships.some(({ role }) => role === 'OWNER'));
  }

  async requestForPasswordLogin(email: string, userId: string, ipAddress: string) {
    return this.issue(email, ipAddress, 'EMAIL_VERIFY', userId);
  }

  async requestEmailChange(email: string, userId: string, ipAddress: string) {
    this.requireEnabled();
    return this.issue(email, ipAddress, 'EMAIL_CHANGE', userId);
  }

  async check(challengeId: string, code: string): Promise<OtpChallenge> {
    this.requireEnabled();
    const challenge = await this.prisma.otpChallenge.findUnique({ where: { id: challengeId } });
    if (!challenge || !this.isEmailPurpose(challenge.purpose) || challenge.consumedAt || challenge.expiresAt <= new Date() || challenge.attempts >= attemptLimit) {
      throw this.invalid();
    }
    const expected = Buffer.from(challenge.codeHash, 'hex');
    const actual = Buffer.from(this.digest(`code:${challenge.id}:${code}`), 'hex');
    if (!timingSafeEqual(expected, actual)) {
      await this.prisma.otpChallenge.updateMany({
        where: { id: challenge.id, attempts: { lt: attemptLimit }, consumedAt: null },
        data: { attempts: { increment: 1 } },
      });
      throw this.invalid();
    }
    return challenge;
  }

  async registration(email: string, challengeId?: string, code?: string): Promise<OtpChallenge | undefined> {
    if (!this.enabled) return undefined;
    const challenge = challengeId && code ? await this.check(challengeId, code) : undefined;
    if (challenge?.purpose !== 'EMAIL_REGISTER' || challenge.destination !== email) throw this.invalid();
    return challenge;
  }

  async consume(transaction: Prisma.TransactionClient, challenge: OtpChallenge): Promise<void> {
    const updated = await transaction.otpChallenge.updateMany({
      where: { id: challenge.id, consumedAt: null, expiresAt: { gt: new Date() }, attempts: { lt: attemptLimit } },
      data: { consumedAt: new Date() },
    });
    if (updated.count !== 1) throw this.invalid();
  }

  async invalidateAccountCodes(transaction: Prisma.TransactionClient, userId: string): Promise<void> {
    await transaction.otpChallenge.updateMany({
      where: { userId, purpose: { in: purposes }, consumedAt: null },
      data: { consumedAt: new Date() },
    });
  }

  private isEmailPurpose(purpose: string): boolean {
    return purposes.some((candidate) => candidate === purpose);
  }

  invalid(): DomainException {
    return new DomainException(ErrorCode.AUTH_INVALID_CREDENTIALS, 'Invalid or expired email code. Request a new code if needed.', HttpStatus.BAD_REQUEST);
  }

  private requireEnabled(): void {
    if (!this.enabled) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Email code sign-in is unavailable.', HttpStatus.NOT_FOUND);
  }

  private digest(value: string): string {
    return createHmac('sha256', this.config.getOrThrow('EMAIL_OTP_SECRET', { infer: true })!).update(value).digest('hex');
  }

  private codeFor(id: string): string {
    const digits = BigInt(`0x${this.digest(`value:${id}`).slice(0, 16)}`) % 1_000_000n;
    return digits.toString().padStart(6, '0');
  }

  private async issue(destination: string, ipAddress: string, purpose?: EmailPurpose, userId?: string) {
    const id = randomUUID();
    const emailKey = this.digest(`email:${destination}`);
    const cooldownKey = `email-otp:cooldown:${purpose === 'EMAIL_VERIFY' ? 'password:' : ''}${emailKey}`;
    let reserved = false;
    try {
      const allowed = await this.cache.eval(rateScript, 3, cooldownKey, `email-otp:send:${emailKey}`,
        `email-otp:ip:${this.digest(`ip:${ipAddress}`)}`, resendSeconds, id);
      if (allowed !== 1) {
        throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Please wait before requesting another email code.', HttpStatus.TOO_MANY_REQUESTS);
      }
      const now = Date.now();
      const limit = this.config.get('EMAIL_OTP_DAILY_LIMIT', { infer: true });
      const used = await this.quota.eval(quotaScript, 1, this.quotaKey(),
        now - quotaWindowMs, limit, now, id, quotaWindowMs) as number;
      reserved = used > 0;
      if (!reserved) throw this.unavailable();
      if (purpose && used === Math.ceil(limit * 0.75)) {
        this.logger.warn(`Email OTP sending quota reached 75% (${used}/${limit})`);
      }
      if (purpose) {
        await this.prisma.otpChallenge.create({ data: {
          id, destination, purpose, ...(userId ? { userId } : {}),
          codeHash: this.digest(`code:${id}:${this.codeFor(id)}`),
          expiresAt: new Date(now + expirySeconds * 1000),
        } });
      }
      if (!await this.jobs.enqueue('email.otp', { challengeId: id })) throw this.unavailable();
    } catch (error) {
      if (reserved) {
        // If enqueue returned an ambiguous result, a worker might have started delivery.
        // Keep its reservation unless we successfully cancel the untouched challenge.
        if (purpose) await this.prisma.otpChallenge.updateMany({
          where: { id, consumedAt: null }, data: { consumedAt: new Date() },
        }).catch(() => this.logger.warn('Could not cancel an email OTP after enqueue failure'));
        await this.quota.eval(releaseUnclaimedScript, 2, this.quotaKey(), this.deliveryKey(id), id)
          .catch(() => this.logger.warn('Could not release unclaimed email OTP quota'));
      }
      await this.cache.eval(clearCooldownScript, 1, cooldownKey, id).catch(() => undefined);
      if (error instanceof DomainException) throw error;
      this.logger.warn('Email OTP request could not be queued');
      throw this.unavailable();
    }
    return this.challengeResponse(id);
  }

  private unavailable(): DomainException {
    return new DomainException(ErrorCode.VALIDATION_FAILED,
      'Email codes are temporarily unavailable. If your email is verified, sign in with your password.',
      HttpStatus.SERVICE_UNAVAILABLE);
  }

  private challengeResponse(challengeId: string) {
    return { challengeId, expiresInSeconds: expirySeconds, resendAfterSeconds: resendSeconds };
  }

  private async deliver(challengeId: string, lastAttempt: boolean): Promise<void> {
    const challenge = await this.prisma.otpChallenge.findUnique({ where: { id: challengeId } });
    if (!challenge || !this.isEmailPurpose(challenge.purpose) || challenge.consumedAt || challenge.expiresAt.getTime() <= Date.now() + 30_000) {
      await this.quota.eval(releaseUnclaimedScript, 2, this.quotaKey(), this.deliveryKey(challengeId), challengeId);
      return;
    }
    if (!await this.quota.eval(claimDeliveryScript, 2, this.quotaKey(), this.deliveryKey(challengeId),
      challengeId, quotaWindowMs)) return;

    const code = this.codeFor(challenge.id);
    const subject = challenge.purpose === 'EMAIL_LOGIN' ? 'Your HeyLane sign-in code' : 'Verify your HeyLane email address';
    try {
      await this.mailTransport().sendMail({
        from: this.config.getOrThrow('EMAIL_FROM', { infer: true })!, to: challenge.destination, subject,
        text: `Your HeyLane code is ${code}. It expires 10 minutes after you requested it. If you did not request this code, you can ignore this email.`,
      });
      this.logger.debug(`Email OTP accepted by SMTP (${challenge.purpose})`);
    } catch (error) {
      const responseCode = (error as { responseCode?: number })?.responseCode;
      const retryable = responseCode !== undefined && responseCode >= 400 && responseCode < 500;
      if (retryable && !lastAttempt) throw new Error('Email OTP delivery temporarily rejected by SMTP');
      if (responseCode !== undefined) await this.releaseQuota(challengeId);
      throw new UnrecoverableError('Email OTP delivery failed at the SMTP provider');
    }
    // Keep the previous code usable until SMTP accepts the replacement.
    await this.prisma.otpChallenge.updateMany({
      where: {
        id: { not: challengeId }, destination: challenge.destination, purpose: challenge.purpose,
        userId: challenge.userId, consumedAt: null, createdAt: { lt: challenge.createdAt },
      },
      data: { consumedAt: new Date() },
    }).catch(() => this.logger.warn('Could not invalidate an older email OTP'));
  }

  private async releaseQuota(id: string): Promise<void> {
    await this.quota.zrem(this.quotaKey(), id).catch(() => this.logger.warn('Could not release email OTP quota'));
  }

  private deliveryKey(id: string): string {
    return `${this.quotaKey()}:delivery:${id}`;
  }

  private quotaKey(): string {
    const mailbox = this.config.get('EMAIL_SMTP_USER', { infer: true }) || this.config.getOrThrow('EMAIL_FROM', { infer: true });
    return `email-otp:quota:${this.digest(`mailbox:${mailbox}`)}`;
  }

  private mailTransport(): Transporter {
    if (this.transport) return this.transport;
    const port = this.config.getOrThrow('EMAIL_SMTP_PORT', { infer: true })!;
    const user = this.config.get('EMAIL_SMTP_USER', { infer: true });
    const pass = this.config.get('EMAIL_SMTP_PASS', { infer: true });
    this.transport = createTransport({
      host: this.config.getOrThrow('EMAIL_SMTP_HOST', { infer: true })!, port, secure: port === 465,
      requireTLS: port !== 465 && this.config.get('EMAIL_SMTP_ALLOW_INSECURE', { infer: true }) !== 'true',
      ...(user && pass ? { auth: { user, pass } } : {}),
      connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 15_000,
    });
    return this.transport;
  }
}
