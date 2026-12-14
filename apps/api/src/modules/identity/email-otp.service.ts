import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { HttpStatus, Inject, Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { OtpChallenge, Prisma } from '@prisma/client';
import type Redis from 'ioredis';
import { createTransport, type Transporter } from 'nodemailer';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';
import type { Environment } from '../../config/environment';
import { PrismaService } from '../../database/prisma.service';
import { AsyncJobsService } from '../../infrastructure/queues/async-jobs.service';
import { REDIS_CACHE, REDIS_QUEUE } from '../../infrastructure/redis/redis.tokens';

type EmailPurpose = 'EMAIL_REGISTER' | 'EMAIL_VERIFY' | 'EMAIL_LOGIN';
const purposes: readonly string[] = ['EMAIL_REGISTER', 'EMAIL_VERIFY', 'EMAIL_LOGIN'];
const expirySeconds = 600;
const resendSeconds = 60;
const attemptLimit = 5;
const quotaWindowMs = 86_400_000;

const rateScript = `
  if redis.call('EXISTS', KEYS[1]) == 1 then return 0 end
  if tonumber(redis.call('GET', KEYS[2]) or '0') >= 5 then return 0 end
  if tonumber(redis.call('GET', KEYS[3]) or '0') >= 20 then return 0 end
  redis.call('SET', KEYS[1], '1', 'EX', ARGV[1])
  for i = 2, 3 do
    if redis.call('INCR', KEYS[i]) == 1 then redis.call('EXPIRE', KEYS[i], 900) end
  end
  return 1`;

const quotaScript = `
  redis.call('ZREMRANGEBYSCORE', KEYS[1], '-inf', ARGV[1])
  local count = redis.call('ZCARD', KEYS[1])
  if count >= tonumber(ARGV[2]) then return 0 end
  redis.call('ZADD', KEYS[1], ARGV[3], ARGV[4])
  redis.call('PEXPIRE', KEYS[1], ARGV[5])
  return count + 1`;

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
    if (this.enabled) this.jobs.registerHandler('email.otp', async ({ challengeId }) => {
      if (typeof challengeId === 'string') await this.deliver(challengeId);
    });
  }

  async request(email: string, purpose: 'register' | 'login', ipAddress: string) {
    this.requireEnabled();
    const destination = email.trim().toLowerCase();
    await this.limitRequest(destination, ipAddress);
    const user = await this.prisma.user.findUnique({
      where: { email: destination },
      select: {
        id: true, emailVerifiedAt: true, isActive: true, deletedAt: true, platformRole: true,
        memberships: {
          where: { isActive: true, deletedAt: null, business: { status: 'ACTIVE', deletedAt: null } },
          orderBy: { createdAt: 'asc' }, take: 1, select: { role: true },
        },
      },
    });
    if (purpose === 'register' && !user) return this.issue(destination, 'EMAIL_REGISTER');
    if (purpose === 'login' && user?.emailVerifiedAt && user.isActive && !user.deletedAt && this.eligible(user)) {
      return this.issue(destination, 'EMAIL_LOGIN', user.id);
    }
    return this.challengeResponse(randomUUID());
  }

  eligible(user: { platformRole: string; memberships: { role: string }[] }): boolean {
    const role = user.memberships[0]?.role;
    return user.platformRole === 'NONE' && (role === undefined || role === 'OWNER');
  }

  async requestForPasswordLogin(email: string, userId: string, ipAddress: string) {
    await this.limitRequest(email, ipAddress);
    return this.issue(email, 'EMAIL_VERIFY', userId);
  }

  async check(challengeId: string, code: string): Promise<OtpChallenge> {
    this.requireEnabled();
    const challenge = await this.prisma.otpChallenge.findUnique({ where: { id: challengeId } });
    if (!challenge || !purposes.includes(challenge.purpose) || challenge.consumedAt || challenge.expiresAt <= new Date() || challenge.attempts >= attemptLimit) {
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

  private async limitRequest(email: string, ipAddress: string): Promise<void> {
    const sent = await this.quota.zcount(this.quotaKey(), Date.now() - quotaWindowMs, '+inf');
    if (sent >= this.config.get('EMAIL_OTP_DAILY_LIMIT', { infer: true })) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Email codes are temporarily unavailable. If your email is verified, use your password to sign in.', HttpStatus.SERVICE_UNAVAILABLE);
    }
    const emailKey = this.digest(`email:${email}`);
    const ipKey = this.digest(`ip:${ipAddress}`);
    const allowed = await this.cache.eval(rateScript, 3,
      `email-otp:cooldown:${emailKey}`, `email-otp:send:${emailKey}`, `email-otp:ip:${ipKey}`, resendSeconds);
    if (allowed !== 1) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Please wait before requesting another email code.', HttpStatus.TOO_MANY_REQUESTS);
  }

  private async issue(destination: string, purpose: EmailPurpose, userId?: string) {
    const id = randomUUID();
    await this.prisma.$transaction(async (transaction) => {
      const now = new Date();
      await transaction.otpChallenge.updateMany({
        where: { destination, purpose, consumedAt: null }, data: { consumedAt: now },
      });
      await transaction.otpChallenge.create({ data: {
        id, destination, purpose, ...(userId ? { userId } : {}),
        codeHash: this.digest(`code:${id}:${this.codeFor(id)}`),
        expiresAt: new Date(now.getTime() + expirySeconds * 1000),
      } });
    });
    if (!await this.jobs.enqueue('email.otp', { challengeId: id })) {
      await this.prisma.otpChallenge.updateMany({ where: { id }, data: { consumedAt: new Date() } });
      this.logger.warn('Email OTP delivery queue is unavailable');
    }
    return this.challengeResponse(id);
  }

  private challengeResponse(challengeId: string) {
    return { challengeId, expiresInSeconds: expirySeconds, resendAfterSeconds: resendSeconds };
  }

  private async deliver(challengeId: string): Promise<void> {
    const challenge = await this.prisma.otpChallenge.findUnique({ where: { id: challengeId } });
    if (!challenge || !purposes.includes(challenge.purpose) || challenge.consumedAt || challenge.expiresAt.getTime() <= Date.now() + 30_000) return;

    const sender = this.config.getOrThrow('EMAIL_FROM', { infer: true })!;
    const limit = this.config.get('EMAIL_OTP_DAILY_LIMIT', { infer: true });
    const now = Date.now();
    const used = await this.quota.eval(quotaScript, 1, this.quotaKey(),
      now - quotaWindowMs, limit, now, randomUUID(), quotaWindowMs) as number;
    if (!used) {
      this.logger.warn('Email OTP daily sending quota is exhausted');
      return;
    }
    if (used === Math.ceil(limit * 0.75)) this.logger.warn(`Email OTP sending quota reached 75% (${used}/${limit})`);

    const code = this.codeFor(challenge.id);
    const subject = challenge.purpose === 'EMAIL_LOGIN' ? 'Your HeyLane sign-in code' : 'Verify your HeyLane email address';
    try {
      await this.mailTransport().sendMail({
        from: sender, to: challenge.destination, subject,
        text: `Your HeyLane code is ${code}. It expires 10 minutes after you requested it. If you did not request this code, you can ignore this email.`,
      });
      this.logger.debug(`Email OTP accepted by SMTP (${challenge.purpose})`);
    } catch {
      throw new Error('Email OTP delivery failed at the SMTP provider');
    }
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
