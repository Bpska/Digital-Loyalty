import { createHash, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import { HttpStatus, Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type Redis from 'ioredis';
import { createTransport } from 'nodemailer';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';
import type { AuthPrincipal } from '../../common/http/request-context';
import type { Environment } from '../../config/environment';
import { PrismaService } from '../../database/prisma.service';
import { REDIS_CACHE } from '../../infrastructure/redis/redis.tokens';

const EXPIRY_SECONDS = 600;
const RESEND_SECONDS = 60;
const ATTEMPT_LIMIT = 5;
const hash = (value: string) => createHash('sha256').update(value).digest('hex');

/** Lets the business owner, and only the owner, give a staff login full admin access or take it back. */
@Injectable()
export class AdminAccessService {
  private readonly logger = new Logger(AdminAccessService.name);

  constructor(
    private readonly db: PrismaService,
    private readonly config: ConfigService<Environment, true>,
    @Inject(REDIS_CACHE) private readonly cache: Redis,
  ) {}

  /** Emails the owner a one-time code that approves making this staff login an admin. */
  async requestCode(p: AuthPrincipal, panelId: string) {
    const member = await this.member(p, panelId);
    if (member.role !== 'STAFF') throw this.refuse('This login is already an admin.', HttpStatus.CONFLICT);
    const owner = await this.db.user.findUnique({ where: { id: p.userId }, select: { email: true } });
    if (!owner?.email) throw this.refuse('Add an email address to your account to receive the code.', HttpStatus.CONFLICT);
    const waitKey = `admin-grant:wait:${p.userId}`;
    if (await this.cache.set(waitKey, '1', 'EX', RESEND_SECONDS, 'NX') !== 'OK') {
      throw this.refuse('Please wait a minute before asking for another code.', HttpStatus.TOO_MANY_REQUESTS);
    }

    const host = this.config.get('EMAIL_SMTP_HOST', { infer: true });
    const port = this.config.get('EMAIL_SMTP_PORT', { infer: true });
    const from = this.config.get('EMAIL_FROM', { infer: true });
    const emailReady = Boolean(host && port && from);
    // Same rule as phone sign-in: a fixed code on a developer machine only, never on a deployed server.
    const local = !emailReady && ['development', 'test'].includes(this.config.get('NODE_ENV', { infer: true }));
    if (!emailReady && !local) {
      await this.cache.del(waitKey);
      throw this.refuse('Email sending is not set up on this server, so the code cannot be sent.', HttpStatus.SERVICE_UNAVAILABLE);
    }
    const code = local ? '123456' : String(randomInt(100000, 1000000));
    const challengeId = randomUUID();
    const key = this.key(p, panelId);
    await this.cache.multi().del(key).hset(key, { id: challengeId, hash: hash(`${challengeId}:${code}`), attempts: 0 }).expire(key, EXPIRY_SECONDS).exec();

    if (emailReady) {
      const user = this.config.get('EMAIL_SMTP_USER', { infer: true });
      const pass = this.config.get('EMAIL_SMTP_PASS', { infer: true });
      try {
        await createTransport({
          host: host!, port: port!, secure: port === 465,
          requireTLS: port !== 465 && this.config.get('EMAIL_SMTP_ALLOW_INSECURE', { infer: true }) !== 'true',
          ...(user && pass ? { auth: { user, pass } } : {}),
          connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 15_000,
        }).sendMail({
          from: from!, to: owner.email, subject: 'Your HeyLane code to add an admin',
          text: `Your code is ${code}. It makes ${member.name} an admin with full access to your business, and expires in 10 minutes. If you did not ask for this, change your password.`,
        });
      } catch {
        this.logger.warn('Admin approval code could not be emailed');
        await this.cache.del(key, waitKey);
        throw this.refuse('The code could not be emailed. Please try again.', HttpStatus.SERVICE_UNAVAILABLE);
      }
    }
    const [name, domain] = owner.email.split('@');
    return { challengeId, sentTo: `${name!.slice(0, 2)}***@${domain}`, local, expiresInSeconds: EXPIRY_SECONDS };
  }

  async makeAdmin(p: AuthPrincipal, panelId: string, challengeId: string, code: string) {
    const member = await this.member(p, panelId);
    const key = this.key(p, panelId);
    // Count the attempt before comparing, so parallel guesses cannot get extra tries.
    const attempts = await this.cache.hincrby(key, 'attempts', 1);
    const saved = await this.cache.hgetall(key);
    const valid = attempts <= ATTEMPT_LIMIT && saved.id === challengeId && Boolean(saved.hash)
      && timingSafeEqual(Buffer.from(saved.hash!, 'hex'), Buffer.from(hash(`${challengeId}:${code}`), 'hex'));
    if (!valid) {
      if (!saved.hash) await this.cache.del(key);
      throw this.refuse('Wrong or expired code. Ask for a new one if needed.', HttpStatus.BAD_REQUEST);
    }
    if (await this.cache.del(key) !== 1) throw this.refuse('This code was already used.', HttpStatus.CONFLICT);
    await this.setRole(member, 'ADMIN');
    return { admin: true };
  }

  async removeAdmin(p: AuthPrincipal, panelId: string) {
    const member = await this.member(p, panelId);
    if (member.role !== 'ADMIN') throw this.refuse('This login is not an admin.', HttpStatus.CONFLICT);
    // The staff panel is kept while someone is an admin, so their earlier access comes back.
    await this.setRole(member, 'STAFF');
    return { admin: false };
  }

  private async member(p: AuthPrincipal, panelId: string) {
    if (p.membershipRole !== 'OWNER' || !p.businessId) throw this.refuse('Only the business owner can change admins.', HttpStatus.FORBIDDEN);
    const rows = await this.db.$queryRawUnsafe<{ membershipId: string; userId: string; role: string; name: string }[]>(
      `SELECT m.id AS "membershipId", m.user_id AS "userId", m.role::text AS role, u.name
       FROM business_staff_panels p JOIN memberships m ON m.id=p.membership_id JOIN users u ON u.id=m.user_id
       WHERE p.id=$1::uuid AND p.business_id=$2::uuid AND m.is_active=true AND m.deleted_at IS NULL`, panelId, p.businessId);
    if (!rows[0]) throw this.refuse('Staff login not found.', HttpStatus.NOT_FOUND);
    return rows[0];
  }

  private async setRole(member: { membershipId: string; userId: string }, role: 'ADMIN' | 'STAFF') {
    await this.db.$transaction([
      this.db.membership.update({ where: { id: member.membershipId }, data: { role } }),
      // Sign them out so the new access applies from their next sign-in.
      this.db.authSession.updateMany({ where: { userId: member.userId, revokedAt: null }, data: { revokedAt: new Date(), revokeReason: 'ADMIN_ACCESS_CHANGED' } }),
    ]);
  }

  private key(p: AuthPrincipal, panelId: string) {
    return `admin-grant:${p.businessId}:${panelId}`;
  }

  private refuse(message: string, status: HttpStatus) {
    return new DomainException(status === HttpStatus.FORBIDDEN ? ErrorCode.AUTH_FORBIDDEN : ErrorCode.VALIDATION_FAILED, message, status);
  }
}
