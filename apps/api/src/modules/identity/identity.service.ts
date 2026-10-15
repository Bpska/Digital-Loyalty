import { createHash, randomBytes, createHmac } from 'node:crypto';
import { HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { ClientPlatform, MembershipRole } from '@prisma/client';
import * as argon2 from 'argon2';
import { v7 as uuidv7 } from 'uuid';
import type { Environment } from '../../config/environment';
import { PrismaService } from '../../database/prisma.service';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';
import type { LoginDto } from './dto/login.dto';
import type { RefreshDto } from './dto/refresh.dto';
import type { RegisterBusinessDto } from './dto/register-business.dto';
import type { RegisterCustomerDto } from './dto/register-customer.dto';
import type { ForgotPasswordDto } from './dto/forgot-password.dto';
import type { ResetPasswordDto } from './dto/reset-password.dto';
import type { ChangePasswordDto } from './dto/change-password.dto';
import type {
  AuthenticationResult,
  AuthenticatedUser,
  ClientMetadata,
  TokenPair,
} from './identity.types';

@Injectable()
export class IdentityService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService<Environment, true>,
  ) {}

  async registerCustomer(
    dto: RegisterCustomerDto,
    network: Pick<ClientMetadata, 'ipAddress' | 'userAgent'>,
  ): Promise<AuthenticationResult> {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findFirst({
      where: { OR: [{ email }, { phone: dto.phone }] },
      select: { id: true },
    });
    if (existing) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Email or phone is already registered', HttpStatus.CONFLICT);
    }
    const user = await this.prisma.user.create({
      data: {
        id: uuidv7(),
        name: dto.name.trim(),
        email,
        phone: dto.phone,
        passwordHash: await argon2.hash(dto.password, { type: argon2.argon2id }),
      },
    });
    const tokens = await this.createSession(
      user.id,
      undefined,
      undefined,
      user.platformRole,
      this.clientMetadata(dto, network),
    );
    return { user: this.toAuthenticatedUser(user, undefined), tokens };
  }
  async registerBusiness(
    dto: RegisterBusinessDto,
    network: Pick<ClientMetadata, 'ipAddress' | 'userAgent'>,
  ): Promise<AuthenticationResult> {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findFirst({
      where: { OR: [{ email }, { phone: dto.phone }] },
      select: { id: true },
    });
    if (existing) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Email or phone is already registered', HttpStatus.CONFLICT);
    }

    const passwordHash = await argon2.hash(dto.password, { type: argon2.argon2id });
    const userId = uuidv7();
    const businessId = uuidv7();
    const businessName = dto.businessName.trim();
    const slugBase = businessName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const slug = `${slugBase || 'business'}-${businessId.slice(0, 8)}`;

    const user = await this.prisma.$transaction(async (transaction) => {
      const createdUser = await transaction.user.create({
        data: {
          id: userId,
          name: dto.name.trim(),
          email,
          phone: dto.phone,
          passwordHash,
        },
      });
      await transaction.business.create({
        data: {
          id: businessId,
          name: businessName,
          slug,
          category: dto.category.trim(),
          status: 'ACTIVE',
        },
      });
      await transaction.membership.create({
        data: { id: uuidv7(), userId, businessId, role: 'OWNER' },
      });
      await transaction.outboxEvent.create({
        data: {
          id: uuidv7(),
          eventType: 'business.created',
          businessId,
          aggregateId: businessId,
          payload: { businessId, ownerId: userId },
        },
      });
      return createdUser;
    });

    const client = this.clientMetadata(dto, network);
    const tokens = await this.createSession(user.id, businessId, 'OWNER', user.platformRole, client);
    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        platformRole: user.platformRole,
        business: { id: businessId, name: businessName, role: 'OWNER' },
      },
      tokens,
    };
  }

  async login(
    dto: LoginDto,
    network: Pick<ClientMetadata, 'ipAddress' | 'userAgent'>,
  ): Promise<AuthenticationResult> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.trim().toLowerCase() },
      include: {
        memberships: {
          where: { isActive: true, deletedAt: null, business: { status: 'ACTIVE', deletedAt: null } },
          include: { business: true },
          orderBy: { createdAt: 'asc' },
          take: 1,
        },
      },
    });
    if (!user?.passwordHash || !user.isActive || user.deletedAt) {
      throw new DomainException(ErrorCode.AUTH_INVALID_CREDENTIALS, 'Email or password is incorrect', HttpStatus.UNAUTHORIZED);
    }
    if (!(await argon2.verify(user.passwordHash, dto.password))) {
      throw new DomainException(ErrorCode.AUTH_INVALID_CREDENTIALS, 'Email or password is incorrect', HttpStatus.UNAUTHORIZED);
    }

    const membership = user.memberships[0];
    const tokens = await this.createSession(
      user.id,
      membership?.businessId,
      membership?.role,
      user.platformRole,
      this.clientMetadata(dto, network),
    );
    return { user: this.toAuthenticatedUser(user, membership), tokens };
  }

  async refresh(dto: RefreshDto): Promise<TokenPair> {
    const tokenHash = this.hashToken(dto.refreshToken);
    const session = await this.prisma.authSession.findFirst({
      where: { OR: [{ refreshTokenHash: tokenHash }, { previousTokenHash: tokenHash }] },
      include: {
        user: {
          include: {
            memberships: {
              where: { isActive: true, deletedAt: null, business: { status: 'ACTIVE', deletedAt: null } },
              orderBy: { createdAt: 'asc' },
              take: 1,
            },
          },
        },
      },
    });
    if (!session || session.revokedAt || session.expiresAt <= new Date() || !session.user.isActive || session.user.deletedAt) {
      throw new DomainException(ErrorCode.AUTH_SESSION_REVOKED, 'Refresh session is invalid or expired', HttpStatus.UNAUTHORIZED);
    }
    if (session.previousTokenHash === tokenHash) {
      await this.prisma.authSession.updateMany({
        where: { familyId: session.familyId, revokedAt: null },
        data: { revokedAt: new Date(), revokeReason: 'ROTATED_TOKEN_REUSE' },
      });
      throw new DomainException(
        ErrorCode.AUTH_REFRESH_REUSE_DETECTED,
        'Refresh token reuse detected; the session family was revoked',
        HttpStatus.UNAUTHORIZED,
      );
    }

    const membership = session.user.memberships[0];
    const refreshToken = this.newRefreshToken();
    const accessToken = await this.signAccessToken(
      session.userId,
      session.id,
      membership?.businessId,
      membership?.role,
      session.user.platformRole,
    );
    await this.prisma.authSession.update({
      where: { id: session.id },
      data: {
        previousTokenHash: session.refreshTokenHash,
        refreshTokenHash: this.hashToken(refreshToken),
        lastUsedAt: new Date(),
      },
    });
    return this.tokenPair(accessToken, refreshToken, session.expiresAt);
  }

  listSessions(userId: string) {
    return this.prisma.authSession.findMany({
      where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
      select: {
        id: true,
        deviceId: true,
        platform: true,
        appVersion: true,
        ipAddress: true,
        userAgent: true,
        lastUsedAt: true,
        expiresAt: true,
        createdAt: true,
      },
      orderBy: { lastUsedAt: 'desc' },
    });
  }

  async revokeSession(userId: string, sessionId: string): Promise<void> {
    const result = await this.prisma.authSession.updateMany({
      where: { id: sessionId, userId, revokedAt: null },
      data: { revokedAt: new Date(), revokeReason: 'USER_REVOKED' },
    });
    if (result.count === 0) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Session not found', HttpStatus.NOT_FOUND);
    }
  }

  async logoutEverywhere(userId: string): Promise<number> {
    const result = await this.prisma.authSession.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date(), revokeReason: 'LOGOUT_EVERYWHERE' },
    });
    return result.count;
  }

  // ─── Forgot-password flow ───────────────────────────────────────────────────

  /**
   * Step 1: User submits their email → we create an OTP challenge and return a
   * short-lived signed reset token. In production, the OTP must be sent via
   * email/SMS. The reset token is returned in the response ONLY for development
   * convenience — in production, only the OTP reaches the user inbox.
   */
  async forgotPassword(dto: ForgotPasswordDto): Promise<{ message: string; resetToken?: string }> {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true, isActive: true, deletedAt: true },
    });

    // Always return success to prevent user-enumeration attacks.
    if (!user || !user.isActive || user.deletedAt) {
      return { message: 'If the email is registered you will receive a reset code shortly.' };
    }

    const otp = String(Math.floor(100_000 + Math.random() * 900_000));
    const expiresAt = new Date(Date.now() + 15 * 60 * 1_000); // 15 minutes

    // Invalidate any existing password-reset OTPs for this user.
    await this.prisma.otpChallenge.updateMany({
      where: { userId: user.id, purpose: 'PASSWORD_RESET', usedAt: null, expiresAt: { gt: new Date() } },
      data: { usedAt: new Date() },
    });

    const challenge = await this.prisma.otpChallenge.create({
      data: {
        id: randomBytes(16).toString('hex'),
        userId: user.id,
        purpose: 'PASSWORD_RESET',
        code: await argon2.hash(otp, { type: argon2.argon2id }),
        expiresAt,
      },
    });

    // TODO (production): send OTP via email/SMS here.
    // e.g., await this.mailerService.sendPasswordReset(email, otp);

    // Sign a short-lived reset token embedding the challenge ID.
    const resetToken = this.signResetToken(challenge.id, user.id);

    const isProduction = this.config.get('NODE_ENV', { infer: true }) === 'production';
    return {
      message: 'If the email is registered you will receive a reset code shortly.',
      // Expose token only in development for easy testing.
      ...(!isProduction ? { resetToken } : {}),
    };
  }

  /**
   * Step 2: User submits OTP from their inbox + the reset token → we verify
   * both and then re-hash the new password.
   */
  async resetPassword(dto: ResetPasswordDto): Promise<{ success: true }> {
    let payload: { sub: string; challengeId: string };
    try {
      payload = this.verifyResetToken(dto.resetToken);
    } catch {
      throw new DomainException(ErrorCode.AUTH_TOKEN_INVALID, 'Invalid or expired reset token', HttpStatus.BAD_REQUEST);
    }

    const challenge = await this.prisma.otpChallenge.findUnique({
      where: { id: payload.challengeId },
      select: { id: true, userId: true, code: true, expiresAt: true, usedAt: true, resendCount: true },
    });

    if (
      !challenge ||
      challenge.userId !== payload.sub ||
      challenge.usedAt ||
      challenge.expiresAt <= new Date()
    ) {
      throw new DomainException(ErrorCode.AUTH_TOKEN_INVALID, 'Reset code is invalid or has expired', HttpStatus.BAD_REQUEST);
    }

    const isOtpValid = await argon2.verify(challenge.code, dto.otp);
    if (!isOtpValid) {
      // Increment failed attempts; invalidate after 5.
      const newCount = (challenge.resendCount ?? 0) + 1;
      if (newCount >= 5) {
        await this.prisma.otpChallenge.update({ where: { id: challenge.id }, data: { usedAt: new Date() } });
        throw new DomainException(ErrorCode.AUTH_TOKEN_INVALID, 'Too many incorrect attempts. Request a new reset code.', HttpStatus.BAD_REQUEST);
      }
      await this.prisma.otpChallenge.update({ where: { id: challenge.id }, data: { resendCount: newCount } });
      throw new DomainException(ErrorCode.AUTH_TOKEN_INVALID, 'Incorrect reset code', HttpStatus.BAD_REQUEST);
    }

    const newHash = await argon2.hash(dto.newPassword, { type: argon2.argon2id });

    await this.prisma.$transaction([
      // Mark OTP as consumed.
      this.prisma.otpChallenge.update({ where: { id: challenge.id }, data: { usedAt: new Date() } }),
      // Update password.
      this.prisma.user.update({ where: { id: challenge.userId }, data: { passwordHash: newHash } }),
      // Revoke ALL sessions — force re-login on new password.
      this.prisma.authSession.updateMany({
        where: { userId: challenge.userId, revokedAt: null },
        data: { revokedAt: new Date(), revokeReason: 'PASSWORD_RESET' },
      }),
    ]);

    return { success: true };
  }

  // ─── Authenticated password change ──────────────────────────────────────────

  async changePassword(userId: string, dto: ChangePasswordDto): Promise<{ success: true }> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, passwordHash: true },
    });

    if (!user?.passwordHash) {
      throw new DomainException(ErrorCode.AUTH_INVALID_CREDENTIALS, 'Account does not have a password set', HttpStatus.BAD_REQUEST);
    }

    if (!(await argon2.verify(user.passwordHash, dto.currentPassword))) {
      throw new DomainException(ErrorCode.AUTH_INVALID_CREDENTIALS, 'Current password is incorrect', HttpStatus.UNAUTHORIZED);
    }

    const newHash = await argon2.hash(dto.newPassword, { type: argon2.argon2id });
    await this.prisma.user.update({ where: { id: userId }, data: { passwordHash: newHash } });
    return { success: true };
  }

  // ─── Account deletion (self-serve) ──────────────────────────────────────────

  async deleteAccount(userId: string): Promise<{ deleted: true }> {
    await this.prisma.$transaction([
      // Soft-delete the user.
      this.prisma.user.update({
        where: { id: userId },
        data: { deletedAt: new Date(), isActive: false },
      }),
      // Revoke all sessions immediately.
      this.prisma.authSession.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date(), revokeReason: 'ACCOUNT_DELETED' },
      }),
      // Deactivate all memberships.
      this.prisma.membership.updateMany({
        where: { userId, deletedAt: null },
        data: { isActive: false, deletedAt: new Date() },
      }),
    ]);
    return { deleted: true };
  }

  // ─── Reset-token signing (HMAC-SHA256, not JWT to avoid DB lookup) ──────────

  private signResetToken(challengeId: string, userId: string): string {
    const secret = this.config.get('JWT_ACCESS_SECRET', { infer: true });
    const expiresAt = Date.now() + 15 * 60 * 1_000;
    const payload = `${challengeId}.${userId}.${expiresAt}`;
    const sig = createHmac('sha256', secret).update(payload).digest('base64url');
    return Buffer.from(`${payload}.${sig}`).toString('base64url');
  }

  private verifyResetToken(token: string): { sub: string; challengeId: string } {
    const decoded = Buffer.from(token, 'base64url').toString();
    const parts = decoded.split('.');
    if (parts.length !== 4) throw new Error('Malformed');
    const [challengeId, userId, expiresAtStr, sig] = parts;
    const secret = this.config.get('JWT_ACCESS_SECRET', { infer: true });
    const payload = `${challengeId}.${userId}.${expiresAtStr}`;
    const expected = createHmac('sha256', secret).update(payload).digest('base64url');
    if (expected !== sig) throw new Error('Invalid signature');
    if (Date.now() > Number(expiresAtStr)) throw new Error('Expired');
    return { sub: userId, challengeId };
  }

  private async createSession(
    userId: string,
    businessId: string | undefined,
    role: MembershipRole | undefined,
    platformRole: string,
    client: ClientMetadata,
  ): Promise<TokenPair> {
    const sessionId = uuidv7();
    const refreshToken = this.newRefreshToken();
    const expiresAt = this.refreshExpiry(client.platform);
    await this.prisma.authSession.create({
      data: {
        id: sessionId,
        familyId: uuidv7(),
        userId,
        refreshTokenHash: this.hashToken(refreshToken),
        deviceId: client.deviceId,
        platform: client.platform,
        ...(client.appVersion === undefined ? {} : { appVersion: client.appVersion }),
        ...(client.ipAddress === undefined ? {} : { ipAddress: client.ipAddress }),
        ...(client.userAgent === undefined ? {} : { userAgent: client.userAgent }),
        expiresAt,
      },
    });
    const accessToken = await this.signAccessToken(userId, sessionId, businessId, role, platformRole);
    return this.tokenPair(accessToken, refreshToken, expiresAt);
  }

  private async signAccessToken(
    userId: string,
    sessionId: string,
    businessId: string | undefined,
    role: MembershipRole | undefined,
    platformRole: string,
  ): Promise<string> {
    return this.jwt.signAsync(
      {
        sub: userId,
        sessionId,
        platformRole,
        ...(businessId === undefined ? {} : { businessId }),
        ...(role === undefined ? {} : { role }),
      },
      {
        secret: this.config.get('JWT_ACCESS_SECRET', { infer: true }),
        issuer: this.config.get('JWT_ISSUER', { infer: true }),
        audience: this.config.get('JWT_AUDIENCE', { infer: true }),
        expiresIn: this.config.get('ACCESS_TOKEN_TTL_SECONDS', { infer: true }),
      },
    );
  }

  private toAuthenticatedUser(
    user: {
      id: string;
      name: string;
      email: string | null;
      phone: string | null;
      platformRole: AuthenticatedUser['platformRole'];
    },
    membership: { role: MembershipRole; business: { id: string; name: string } } | undefined,
  ): AuthenticatedUser {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      platformRole: user.platformRole,
      business: membership
        ? { id: membership.business.id, name: membership.business.name, role: membership.role }
        : null,
    };
  }

  private clientMetadata(
    dto: { deviceId: string; platform: ClientPlatform; appVersion?: string },
    network: Pick<ClientMetadata, 'ipAddress' | 'userAgent'>,
  ): ClientMetadata {
    return {
      deviceId: dto.deviceId,
      platform: dto.platform,
      ...(dto.appVersion === undefined ? {} : { appVersion: dto.appVersion }),
      ...(network.ipAddress === undefined ? {} : { ipAddress: network.ipAddress }),
      ...(network.userAgent === undefined ? {} : { userAgent: network.userAgent }),
    };
  }

  private newRefreshToken(): string {
    return randomBytes(32).toString('base64url');
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private refreshExpiry(platform: ClientPlatform): Date {
    const days = platform === ClientPlatform.WEB
      ? this.config.get('WEB_REFRESH_TTL_DAYS', { infer: true })
      : this.config.get('MOBILE_REFRESH_TTL_DAYS', { infer: true });
    return new Date(Date.now() + days * 86_400_000);
  }

  private tokenPair(accessToken: string, refreshToken: string, expiresAt: Date): TokenPair {
    return {
      accessToken,
      refreshToken,
      accessTokenExpiresIn: this.config.get('ACCESS_TOKEN_TTL_SECONDS', { infer: true }),
      refreshTokenExpiresAt: expiresAt.toISOString(),
    };
  }
}

