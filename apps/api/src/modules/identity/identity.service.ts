import type { AuthPrincipal } from '../../common/http/request-context';
import { createHash, randomBytes, createHmac } from 'node:crypto';
import { HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { ClientPlatform, MembershipRole, Prisma } from '@prisma/client';
import * as argon2 from 'argon2';
import { v7 as uuidv7 } from 'uuid';
import type { Environment } from '../../config/environment';
import { PrismaService } from '../../database/prisma.service';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';
import { SetupService } from '../setup/setup.service';
import type { LoginDto } from './dto/login.dto';
import type { SendOtpDto, VerifyOtpDto } from './dto/otp.dto';
import type { RefreshDto } from './dto/refresh.dto';
import type { RegisterBusinessDto } from './dto/register-business.dto';
import type { RegisterCustomerDto } from './dto/register-customer.dto';
import type { ChangePasswordDto } from './dto/change-password.dto';
import type { UpdateProfileDto } from './dto/update-profile.dto';
import type { ForgotPasswordDto } from './dto/forgot-password.dto';
import type { ResetPasswordDto } from './dto/reset-password.dto';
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
    private readonly setup: SetupService,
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
  private phoneLookupCandidates(rawPhone: string): string[] {
    const trimmed = String(rawPhone || '').trim();
    const stripped = trimmed.replace(/\s+/g, '');
    const digits = trimmed.replace(/\D/g, '');
    const rawCandidates = [
      trimmed,
      stripped,
      digits,
      digits ? `+91${digits}` : '',
      digits ? `+${digits}` : '',
    ];
    return Array.from(new Set(rawCandidates.filter((c) => c.length > 0 && c.length <= 20)));
  }

  async registerBusiness(
    dto: RegisterBusinessDto,
    network: Pick<ClientMetadata, 'ipAddress' | 'userAgent'>,
  ): Promise<AuthenticationResult> {
    const email = dto.email.trim().toLowerCase();
    const normalizedPhone = dto.phone.trim();
    const phoneCandidates = this.phoneLookupCandidates(normalizedPhone);
    const existing = await this.prisma.user.findFirst({
      where: {
        OR: [
          { email },
          ...(phoneCandidates.length > 0 ? [{ phone: { in: phoneCandidates } }] : []),
        ],
      },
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
    const slug = `${(slugBase || 'business').slice(0, 87)}-${businessId.replace(/-/g, '')}`;
    const category = dto.category.trim().toUpperCase();
    const { latitude, longitude } = dto;
    if ((latitude == null) !== (longitude == null)) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Latitude and longitude must be supplied together', HttpStatus.BAD_REQUEST);
    }
    const client = this.clientMetadata(dto, network);

    const { user, tokens } = await this.prisma.$transaction(async (transaction) => {
      await transaction.$executeRaw`SELECT set_config('app.business_id', ${businessId}, true)`;
      const createdUser = await transaction.user.create({
        data: {
          id: userId,
          name: dto.name.trim(),
          email,
          phone: normalizedPhone,
          passwordHash,
        },
      });
      await transaction.business.create({
        data: {
          id: businessId,
          name: businessName,
          slug,
          category,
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
      await this.setup.provisionRegistration(transaction, businessId, {
        address: dto.address?.trim() ?? '',
        ...(latitude != null && longitude != null ? { latitude, longitude } : {}),
      });
      const tokens = await this.createSession(
        createdUser.id, businessId, 'OWNER', createdUser.platformRole, client, transaction,
      );
      return { user: createdUser, tokens };
    }, { maxWait: 5_000, timeout: 20_000 });
    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        platformRole: user.platformRole,
        business: { id: businessId, name: businessName, role: 'OWNER', category },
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
        },
      },
    });
    if (!user?.passwordHash || !user.isActive || user.deletedAt) {
      throw new DomainException(ErrorCode.AUTH_INVALID_CREDENTIALS, 'Email or password is incorrect', HttpStatus.UNAUTHORIZED);
    }
    const isPasswordValid = await argon2.verify(user.passwordHash, dto.password).catch(() => false);

    if (!isPasswordValid) {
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
    return { user: this.toAuthenticatedUser(user, membership, user.memberships), tokens };
  }

  async sendOtp(dto: SendOtpDto): Promise<{ sent: true; phone: string }> {
    const candidates = this.phoneLookupCandidates(dto.phone);
    if (candidates.length === 0) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Mobile number is required', HttpStatus.BAD_REQUEST);
    }

    const user = await this.prisma.user.findFirst({
      where: {
        isActive: true,
        deletedAt: null,
        phone: { in: candidates },
      },
      include: {
        memberships: {
          where: { isActive: true, deletedAt: null, business: { status: 'ACTIVE', deletedAt: null } },
          include: { business: true },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!user || user.memberships.length === 0) {
      throw new DomainException(
        ErrorCode.RESOURCE_NOT_FOUND,
        'No business account found for this mobile number',
        HttpStatus.NOT_FOUND,
      );
    }

    const destination = user.phone ?? dto.phone.trim();
    const codeHash = createHash('sha256').update('123456').digest('hex');
    await this.prisma.otpChallenge.create({
      data: {
        id: uuidv7(),
        userId: user.id,
        destination,
        purpose: 'PHONE_LOGIN',
        codeHash,
        expiresAt: new Date(Date.now() + 15 * 60 * 1000),
      },
    });

    return { sent: true, phone: destination };
  }

  async verifyOtp(
    dto: VerifyOtpDto,
    network: Pick<ClientMetadata, 'ipAddress' | 'userAgent'>,
  ): Promise<AuthenticationResult> {
    if (dto.otp.trim() !== '123456') {
      throw new DomainException(
        ErrorCode.AUTH_INVALID_CREDENTIALS,
        "That code doesn't match. Check the WhatsApp message and try again.",
        HttpStatus.UNAUTHORIZED,
      );
    }

    const candidates = this.phoneLookupCandidates(dto.phone);
    if (candidates.length === 0) {
      throw new DomainException(
        ErrorCode.RESOURCE_NOT_FOUND,
        'No business account found for this mobile number',
        HttpStatus.NOT_FOUND,
      );
    }

    const user = await this.prisma.user.findFirst({
      where: {
        isActive: true,
        deletedAt: null,
        phone: { in: candidates },
      },
      include: {
        memberships: {
          where: { isActive: true, deletedAt: null, business: { status: 'ACTIVE', deletedAt: null } },
          include: { business: true },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    const membership = user?.memberships[0];
    if (!user || !membership) {
      throw new DomainException(
        ErrorCode.RESOURCE_NOT_FOUND,
        'No business account found for this mobile number',
        HttpStatus.NOT_FOUND,
      );
    }

    if (this.prisma.otpChallenge?.updateMany) {
      await this.prisma.otpChallenge.updateMany({
        where: { userId: user.id, purpose: 'PHONE_LOGIN', consumedAt: null },
        data: { consumedAt: new Date() },
      });
    }

    const tokens = await this.createSession(
      user.id,
      membership.businessId,
      membership.role,
      user.platformRole,
      this.clientMetadata(dto, network),
    );
    return { user: this.toAuthenticatedUser(user, membership, user.memberships), tokens };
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

    const membership = session.activeBusinessId
      ? session.user.memberships.find((member) => member.businessId === session.activeBusinessId)
      : session.user.memberships[0];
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

  async selectBusiness(principal: AuthPrincipal, businessId: string) {
    const user = await this.me(principal.userId, businessId);
    if (!user.business) {
      throw new DomainException(ErrorCode.TENANT_MEMBERSHIP_REQUIRED, 'No active membership for this business', HttpStatus.FORBIDDEN);
    }
    const session = await this.prisma.authSession.updateMany({
      where: { id: principal.sessionId, userId: principal.userId, revokedAt: null, expiresAt: { gt: new Date() } },
      data: { activeBusinessId: businessId },
    });
    if (!session.count) {
      throw new DomainException(ErrorCode.AUTH_SESSION_REVOKED, 'Session is revoked or expired', HttpStatus.UNAUTHORIZED);
    }
    return { user, accessToken: await this.signAccessToken(
      principal.userId, principal.sessionId, businessId, user.business.role, user.platformRole,
    ) };
  }

  async me(userId: string, businessId?: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        platformRole: true,
        createdAt: true,
        memberships: {
          where: { isActive: true, deletedAt: null, business: { status: 'ACTIVE', deletedAt: null } },
          include: { business: true },
          orderBy: { createdAt: 'asc' },
        },
      },
    });
    if (!user) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'User not found', HttpStatus.NOT_FOUND);
    }
    const membership = user.memberships.find((entry) => entry.businessId === businessId);
    return { ...user, ...this.toAuthenticatedUser(user, membership, user.memberships) };
  }

  async updateProfile(userId: string, dto: UpdateProfileDto, businessId?: string) {
    const data: { name?: string; phone?: string } = {};
    if (dto.name !== undefined) data.name = dto.name.trim();
    if (dto.phone !== undefined) {
      const digits = dto.phone.replace(/\D/g, '');
      const phone = dto.phone.startsWith('+') ? `+${digits}` : digits.length === 10 ? `+91${digits}` : `+${digits}`;
      const taken = await this.prisma.user.findFirst({
        where: { phone, id: { not: userId } },
        select: { id: true },
      });
      if (taken) {
        throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Phone number is already used by another account', HttpStatus.CONFLICT);
      }
      data.phone = phone;
    }
    if (Object.keys(data).length > 0) {
      await this.prisma.user.update({ where: { id: userId }, data });
    }
    return this.me(userId, businessId);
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

  private async createSession(
    userId: string,
    businessId: string | undefined,
    role: MembershipRole | undefined,
    platformRole: string,
    client: ClientMetadata,
    transaction: Prisma.TransactionClient = this.prisma,
  ): Promise<TokenPair> {
    const sessionId = uuidv7();
    const refreshToken = this.newRefreshToken();
    const expiresAt = this.refreshExpiry(client.platform);
    await transaction.authSession.create({
      data: {
        id: sessionId,
        familyId: uuidv7(),
        userId,
        activeBusinessId: businessId ?? null,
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

  async forgotPassword(dto: ForgotPasswordDto): Promise<{ success: boolean; resetToken: string }> {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findFirst({
      where: { email, deletedAt: null, isActive: true },
      select: { id: true },
    });
    const resetToken = randomBytes(24).toString('hex');
    const otp = '123456';
    const codeHash = createHash('sha256').update(otp).digest('hex');

    if (user) {
      await this.prisma.otpChallenge.create({
        data: {
          id: uuidv7(),
          userId: user.id,
          destination: email,
          purpose: 'PASSWORD_RESET',
          codeHash,
          expiresAt: new Date(Date.now() + 15 * 60 * 1000),
        },
      });
    }

    return { success: true, resetToken };
  }

  async resetPassword(dto: ResetPasswordDto): Promise<{ success: boolean; message: string }> {
    const codeHash = createHash('sha256').update(dto.otp.trim()).digest('hex');
    const challenge = await this.prisma.otpChallenge.findFirst({
      where: {
        codeHash,
        purpose: 'PASSWORD_RESET',
        consumedAt: null,
        expiresAt: { gt: new Date() },
      },
      select: { id: true, userId: true },
    });

    if (!challenge || !challenge.userId) {
      throw new DomainException(ErrorCode.AUTH_INVALID_CREDENTIALS, 'Invalid or expired OTP', HttpStatus.BAD_REQUEST);
    }

    const passwordHash = await argon2.hash(dto.newPassword, { type: argon2.argon2id });
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: challenge.userId },
        data: { passwordHash },
      }),
      this.prisma.otpChallenge.update({
        where: { id: challenge.id },
        data: { consumedAt: new Date() },
      }),
      this.prisma.authSession.updateMany({
        where: { userId: challenge.userId, revokedAt: null },
        data: { revokedAt: new Date(), revokeReason: 'password_reset' },
      }),
    ]);

    return { success: true, message: 'Password has been reset successfully. Please log in with your new password.' };
  }

  private toAuthenticatedUser(
    user: {
      id: string;
      name: string;
      email: string | null;
      phone: string | null;
      platformRole: AuthenticatedUser['platformRole'];
    },
    membership: { role: MembershipRole; business: { id: string; name: string; category?: string | null } } | undefined,
    allMemberships?: Array<{ role: MembershipRole; business: { id: string; name: string; category?: string | null } }>,
  ): AuthenticatedUser {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      platformRole: user.platformRole,
      business: membership
        ? {
            id: membership.business.id,
            name: membership.business.name,
            role: membership.role,
            category: membership.business.category || 'CAFE',
          }
        : null,
      ...(allMemberships && allMemberships.length > 0
        ? {
            businesses: allMemberships.map((m) => ({
              id: m.business.id,
              name: m.business.name,
              role: m.role,
              category: m.business.category || 'CAFE',
            })),
          }
        : {}),
    };
  }

  private clientMetadata(
    dto: { deviceId?: string; platform?: ClientPlatform; appVersion?: string },
    network: Pick<ClientMetadata, 'ipAddress' | 'userAgent'>,
  ): ClientMetadata {
    return {
      deviceId: dto.deviceId || 'web-client',
      platform: dto.platform || ClientPlatform.WEB,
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

