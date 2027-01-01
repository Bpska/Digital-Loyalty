import { getStaffPanelAccess } from '../staff-panels/staff-panel-access';
import { createHash, randomBytes, randomInt } from 'node:crypto';
import { mkdir, writeFile, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { HttpStatus, Injectable, Logger, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { ClientPlatform, MembershipRole, type Prisma } from '@prisma/client';
import * as argon2 from 'argon2';
import { v7 as uuidv7 } from 'uuid';
import type { Environment } from '../../config/environment';
import { PrismaService } from '../../database/prisma.service';
import { AuditService } from '../../common/audit/audit.service';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';
import { allocateBusinessCode } from '../../common/utils/business-code';
import { getAuditContext } from '../../common/audit/audit-context';
import { auditContextQuery } from '../../database/audited-client';
import { SetupService } from '../setup/setup.service';
import { PlatformBillingService } from '../billing-core/platform-billing.service';
import type { LoginDto } from './dto/login.dto';
import type { SendOtpDto, VerifyOtpDto } from './dto/otp.dto';
import type { VerifyEmailOtpDto } from './dto/email-otp.dto';
import { EmailOtpService } from './email-otp.service';
import type { RefreshDto } from './dto/refresh.dto';
import type { RegisterBusinessDto } from './dto/register-business.dto';
import type { AddBusinessDto } from './dto/add-business.dto';
import type { RegisterCustomerDto } from './dto/register-customer.dto';
import type { ChangePasswordDto } from './dto/change-password.dto';
import type { UpdateProfileDto } from './dto/update-profile.dto';
import type { ForgotPasswordDto } from './dto/forgot-password.dto';
import type { ResetPasswordDto } from './dto/reset-password.dto';
import type {
  AuthenticationResult,
  AuthenticatedUser,
  ClientMetadata,
  RegistrationInvoiceSummary,
  TokenPair,
} from './identity.types';

const loginUserInclude = {
  memberships: {
    where: { isActive: true, deletedAt: null, business: { status: 'ACTIVE', deletedAt: null } },
    include: { business: true },
    orderBy: { createdAt: 'asc' },
  },
} satisfies Prisma.UserInclude;
type LoginUser = Prisma.UserGetPayload<{ include: typeof loginUserInclude }>;

/** One challenge per reset token, so wrong codes can be counted against it. */
const resetChallengeId = (token: string) => createHash('sha256').update(`reset:${token}`).digest('hex').replace(/^(.{8})(.{4}).(.{3}).(.{3})(.{12}).*$/, '$1-$2-7$3-8$4-$5');

@Injectable()
export class IdentityService {
  private readonly logger = new Logger(IdentityService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService<Environment, true>,
    private readonly setup: SetupService,
    @Optional() private readonly audit?: AuditService,
    @Optional() private readonly platformBilling?: PlatformBillingService,
    @Optional() private readonly emailOtp?: EmailOtpService,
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
    const challenge = await this.emailOtp?.registration(email, dto.emailChallengeId, dto.emailCode);
    const data = {
      id: uuidv7(), name: dto.name.trim(), email, phone: dto.phone,
      passwordHash: await argon2.hash(dto.password, { type: argon2.argon2id }),
      ...(challenge ? { emailVerifiedAt: new Date() } : {}),
    };
    const user = challenge ? await this.prisma.$transaction(async (transaction) => {
      await this.emailOtp!.consume(transaction, challenge);
      return transaction.user.create({ data });
    }) : await this.prisma.user.create({ data });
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
      // Numbers are stored as ten digits; match them when +91 is typed.
      digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : '',
    ];
    return Array.from(new Set(rawCandidates.filter((c) => c.length > 0 && c.length <= 20)));
  }

  /** One business with its owner membership, branch, trial plan and audit trail. Used by sign-up and "Add business". */
  private async createBusinessWithin(
    transaction: Prisma.TransactionClient,
    input: {
      spec: { id: string; category: string; slugSuffix: string; membershipCreatedAt: Date };
      ownerId: string; ownerEmail: string; ownerPhone: string; businessName: string; slugBase: string;
      place: { address?: string | undefined; latitude?: number | undefined; longitude?: number | undefined; city?: string | undefined; state?: string | undefined; postalCode?: string | undefined };
      gstin: string | null; planId?: string | undefined; bundleSourceCategory?: string | undefined; ipAddress?: string | undefined; nowMs: number;
    },
  ) {
    const { spec } = input;
        const allocatedCode = await allocateBusinessCode(transaction, spec.id);
        const slug = `${input.slugBase || 'business'}${spec.slugSuffix ? `-${spec.slugSuffix}` : ''}-${spec.id.slice(0, 8)}`;
        const auditContext = getAuditContext();
        if (auditContext) {
          auditContext.actorId = input.ownerId;
          auditContext.actorRole = 'OWNER';
          auditContext.businessId = spec.id;
          await auditContextQuery(transaction);
        }
        await transaction.business.create({
          data: {
            id: spec.id,
            businessCode: allocatedCode,
            name: input.businessName,
            slug,
            category: spec.category,
            ...(input.gstin ? { gstin: input.gstin } : {}),
            status: 'ACTIVE',
          },
        });
        await transaction.membership.create({
          data: {
            id: uuidv7(),
            userId: input.ownerId,
            businessId: spec.id,
            role: 'OWNER',
            createdAt: spec.membershipCreatedAt,
          },
        });
        const hasCoords =
          typeof input.place.latitude === 'number' &&
          Number.isFinite(input.place.latitude) &&
          typeof input.place.longitude === 'number' &&
          Number.isFinite(input.place.longitude);
        const trimmedAddress = input.place.address?.trim() || '';
        if (hasCoords || trimmedAddress) {
          await transaction.branch.create({
            data: {
              id: uuidv7(),
              businessId: spec.id,
              name: input.businessName.slice(0, 160),
              code: 'MAIN',
              phone: input.ownerPhone.slice(0, 20),
              addressLine1: (trimmedAddress || input.businessName).slice(0, 240),
              city: (input.place.city?.trim() || 'Bhubaneswar').slice(0, 100),
              state: (input.place.state?.trim() || 'Odisha').slice(0, 100),
              postalCode: (input.place.postalCode?.trim() || '000000').slice(0, 12),
              ...(hasCoords ? { latitude: input.place.latitude!, longitude: input.place.longitude! } : {}),
              isPrimary: true,
              isActive: true,
            },
          });
        }
        if (input.planId) {
          const periodStart = new Date(input.nowMs);
          const trialEnd = new Date(input.nowMs + 14 * 24 * 60 * 60 * 1000);
          await transaction.subscription.create({
            data: {
              id: uuidv7(),
              businessId: spec.id,
              planId: input.planId,
              status: 'TRIAL',
              currentPeriodStart: periodStart,
              currentPeriodEnd: trialEnd,
              trialEndsAt: trialEnd,
            },
          });
        }
        // Food businesses can take orders straight away; GST details can be edited later.
        if (/CAFE|COFFEE|BAKERY|RESTRO|RESTAURANT/i.test(spec.category) && !/HOTEL$/i.test(spec.category)) {
          const registeredGstin = input.gstin;
          const stateCode = registeredGstin?.slice(0, 2) ?? '21';
          await transaction.businessTaxProfile?.create({
            data: { id: uuidv7(), businessId: spec.id, gstin: registeredGstin, registration: registeredGstin ? 'REGULAR' : 'UNREGISTERED', stateCode, defaultPlaceOfSupply: stateCode, effectiveFrom: new Date(input.nowMs) },
          });
        }
        await transaction.outboxEvent.create({
          data: {
            id: uuidv7(),
            eventType: 'business.created',
            businessId: spec.id,
            aggregateId: spec.id,
            payload: { businessId: spec.id, businessCode: allocatedCode, ownerId: input.ownerId, category: spec.category },
          },
        });
        await this.audit?.record(
          {
            businessId: spec.id,
            businessCode: allocatedCode,
            actorId: input.ownerId,
            actorRole: 'OWNER',
            sourcePanel: 'BUSINESS_PANEL',
            action: 'BUSINESS_REGISTERED',
            entityType: 'Business',
            entityId: spec.id,
            recordId: spec.id,
            outcome: 'SUCCESS',
            after: {
              businessCode: allocatedCode,
              name: input.businessName,
              category: spec.category,
              status: 'ACTIVE',
              ownerEmail: input.ownerEmail,
              ownerPhone: input.ownerPhone,
              bundleSourceCategory: input.bundleSourceCategory,
            },
            ipAddress: input.ipAddress,
          },
          transaction,
        );
        return {
          id: spec.id,
          businessCode: allocatedCode,
          name: input.businessName,
          role: 'OWNER' as MembershipRole,
          category: spec.category ? spec.category.toUpperCase() : 'CAFE',
        };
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

    const challenge = await this.emailOtp?.registration(email, dto.emailChallengeId, dto.emailCode);
    const passwordHash = await argon2.hash(dto.password, { type: argon2.argon2id });
    const userId = uuidv7();
    const businessName = dto.businessName.trim();
    const slugBase = businessName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const rawCategory = dto.category.trim();
    const isRestroHotelBundle = /^restro[_ -]?hotel$/i.test(rawCategory);
    const planIdTrimmed = dto.planId?.trim();
    const planCodeTrimmed = dto.planCode?.trim();
    const selectedPlan =
      planIdTrimmed || planCodeTrimmed
        ? await this.prisma.plan.findFirst({
            where: {
              isActive: true,
              ...(planIdTrimmed
                ? { id: planIdTrimmed }
                : { code: { equals: planCodeTrimmed!, mode: 'insensitive' } }),
            },
            select: { id: true, code: true, name: true },
          })
        : null;
    const nowMs = Date.now();
    const businessSpecs = isRestroHotelBundle
      ? [
          {
            id: uuidv7(),
            category: 'HOTEL',
            slugSuffix: 'hotel',
            membershipCreatedAt: new Date(nowMs),
          },
          {
            id: uuidv7(),
            category: 'RESTRO_CAFE',
            slugSuffix: 'restro-cafe',
            membershipCreatedAt: new Date(nowMs + 10),
          },
        ]
      : [
          {
            id: uuidv7(),
            category: rawCategory,
            slugSuffix: '',
            membershipCreatedAt: new Date(nowMs),
          },
        ];

    const cleanGstin = dto.gstin?.trim().toUpperCase();
    const validGstin =
      cleanGstin && /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(cleanGstin)
        ? cleanGstin
        : null;
    const gstinTaken = validGstin
      ? await this.prisma.business.findUnique({ where: { gstin: validGstin }, select: { id: true } })
      : null;

    const { user, createdBusinesses } = await this.prisma.$transaction(async (transaction) => {
      if (challenge) await this.emailOtp!.consume(transaction, challenge);
      const createdUser = await transaction.user.create({
        data: {
          id: userId,
          name: dto.name.trim(),
          email,
          phone: normalizedPhone,
          passwordHash,
          ...(challenge ? { emailVerifiedAt: new Date() } : {}),
        },
      });
      const results: Array<{
        id: string;
        businessCode: string;
        name: string;
        role: MembershipRole;
        category: string;
      }> = [];

      for (const spec of businessSpecs) {
        results.push(await this.createBusinessWithin(transaction, {
          spec, ownerId: createdUser.id, ownerEmail: email, ownerPhone: normalizedPhone, businessName, slugBase,
          place: dto, gstin: validGstin && !gstinTaken && spec.id === businessSpecs[0]?.id ? validGstin : null,
          planId: selectedPlan?.id, bundleSourceCategory: isRestroHotelBundle ? rawCategory : undefined, ipAddress: network.ipAddress, nowMs,
        }));
      }

      return { user: createdUser, createdBusinesses: results };
    });

    for (const biz of createdBusinesses) {
      this.audit?.primeBusinessCode(biz.id, biz.businessCode);
      // Branch, stock location, billing terminal and industry pack; hotel property is provisioned for HOTEL accounts.
      await this.setup.provisionDefaults(biz.id, dto.address);
    }

    const primaryBusiness = createdBusinesses[0]!;
    const client = this.clientMetadata(dto, network);
    const tokens = await this.createSession(user.id, primaryBusiness.id, 'OWNER', user.platformRole, client);

    let registrationInvoice: RegistrationInvoiceSummary | null = null;
    if (this.platformBilling) {
      try {
        const inv = await this.platformBilling.issueRegistrationInvoice({
          businessId: primaryBusiness.id,
          businessName: primaryBusiness.name,
          businessCode: primaryBusiness.businessCode,
          businessAddress: dto.address || '',
          businessGstin: validGstin,
          ownerName: user.name,
          ownerPhone: user.phone,
          ownerEmail: user.email,
          planId: selectedPlan?.id ?? null,
        });
        registrationInvoice = {
          id: inv.id,
          invoiceNumber: inv.invoiceNumber,
          totalPaise: inv.totalPaise,
          gstEnabled: inv.gstEnabled,
          emailStatus: inv.emailStatus,
          emailedTo: inv.emailedTo,
        };
      } catch (err) {
        this.logger.warn(
          `Registration invoice failed for business ${primaryBusiness.id}: ${err instanceof Error ? err.message : String(err)}`,
        );
        registrationInvoice = null;
      }
    }

    const result: AuthenticationResult = {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        platformRole: user.platformRole,
        business: primaryBusiness,
        businesses: createdBusinesses,
      },
      tokens,
    };
    if (registrationInvoice) {
      result.registrationInvoice = registrationInvoice;
    }
    return result;
  }

  async login(
    dto: LoginDto,
    network: Pick<ClientMetadata, 'ipAddress' | 'userAgent'>,
  ): Promise<AuthenticationResult> {
    this.assertAuthRateLimit(`login:${dto.email.trim().toLowerCase()}:${network.ipAddress ?? 'unknown'}`, 10, 15 * 60 * 1000);
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.trim().toLowerCase() },
      include: loginUserInclude,
    });
    if (!user?.passwordHash || !user.isActive || user.deletedAt) {
      throw new DomainException(ErrorCode.AUTH_INVALID_CREDENTIALS, 'Email or password is incorrect', HttpStatus.UNAUTHORIZED);
    }
    const isPasswordValid = await argon2.verify(user.passwordHash, dto.password).catch(() => false);

    if (!isPasswordValid) {
      const targetMembership = user.memberships[0];
      if (targetMembership?.businessId) {
        await this.audit?.record({
          businessId: targetMembership.businessId,
          businessCode: targetMembership.business.businessCode,
          actorId: user.id,
          actorRole: targetMembership.role,
          action: 'AUTH_LOGIN_FAILED',
          entityType: 'AuthSession',
          recordId: user.id,
          outcome: 'FAILURE',
          after: { reason: 'invalid_credentials' },
          ipAddress: network.ipAddress,
        });
      }
      throw new DomainException(ErrorCode.AUTH_INVALID_CREDENTIALS, 'Email or password is incorrect', HttpStatus.UNAUTHORIZED);
    }

    if (this.emailOtp?.enabled && user.email && !user.emailVerifiedAt && this.emailOtp.eligible(user)) {
      const challenge = await this.emailOtp.requestForPasswordLogin(user.email, user.id, network.ipAddress ?? 'unknown');
      throw new DomainException(ErrorCode.AUTH_EMAIL_VERIFICATION_REQUIRED, 'Verify your email to continue signing in.', HttpStatus.CONFLICT, challenge);
    }
    return this.completeLogin(user, dto, network);
  }

  async verifyEmailOtp(dto: VerifyEmailOtpDto, network: Pick<ClientMetadata, 'ipAddress' | 'userAgent'>): Promise<AuthenticationResult> {
    const emailOtp = this.emailOtp!;
    const challenge = await emailOtp.check(dto.challengeId, dto.code);
    if (!challenge.userId || (challenge.purpose !== 'EMAIL_VERIFY' && challenge.purpose !== 'EMAIL_LOGIN')) throw emailOtp.invalid();
    const user = await this.prisma.$transaction(async (transaction) => {
      const account = await transaction.user.findUnique({ where: { id: challenge.userId! }, include: loginUserInclude });
      if (!account?.isActive || account.deletedAt || account.email !== challenge.destination || !emailOtp.eligible(account) ||
          (challenge.purpose === 'EMAIL_LOGIN' && !account.emailVerifiedAt)) throw emailOtp.invalid();
      const updated = await transaction.user.updateMany({
        where: { id: account.id, email: challenge.destination, isActive: true, deletedAt: null },
        data: { emailVerifiedAt: account.emailVerifiedAt ?? new Date() },
      });
      if (updated.count !== 1) throw emailOtp.invalid();
      await emailOtp.consume(transaction, challenge);
      return account;
    });
    return this.completeLogin(user, dto, network, user.memberships.find(({ role }) => role === 'OWNER'));
  }

  private async completeLogin(
    user: LoginUser,
    dto: Pick<LoginDto, 'deviceId' | 'platform' | 'appVersion'>,
    network: Pick<ClientMetadata, 'ipAddress' | 'userAgent'>,
    membership = user.memberships[0],
  ): Promise<AuthenticationResult> {
    const tokens = await this.createSession(
      user.id,
      membership?.businessId,
      membership?.role,
      user.platformRole,
      this.clientMetadata(dto, network),
    );
    if (membership?.businessId) {
      await this.audit?.record({
        businessId: membership.businessId,
        businessCode: membership.business.businessCode,
        actorId: user.id,
        actorRole: membership.role,
        action: 'AUTH_LOGIN',
        entityType: 'AuthSession',
        recordId: user.id,
        outcome: 'SUCCESS',
        after: { email: user.email, role: membership.role },
        ipAddress: network.ipAddress,
      });
    }
    return {
      user: {
        ...this.toAuthenticatedUser(user, membership, user.memberships),
        staffPanel: membership?.role === 'STAFF' ? await getStaffPanelAccess(this.prisma, user.id, membership.businessId) : null,
      },
      tokens,
    };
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
    this.assertAuthRateLimit(`otp-send:${destination}`, 5, 15 * 60 * 1000);
    const isProd = process.env.NODE_ENV === 'production';
    const smsWebhook = process.env.OTP_SMS_WEBHOOK_URL?.trim();
    if (isProd && !smsWebhook) {
      throw new DomainException(
        ErrorCode.INTERNAL_ERROR,
        'OTP delivery provider is not configured in this environment. Sign in with email and password.',
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }
    const otp = isProd ? String(randomInt(100000, 1000000)) : '123456';
    if (isProd && smsWebhook) {
      const delivery = await fetch(smsWebhook, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ phone: destination, otp, purpose: 'PHONE_LOGIN' }),
      });
      if (!delivery.ok) {
        throw new DomainException(
          ErrorCode.INTERNAL_ERROR,
          'Unable to dispatch verification code right now. Please try again later.',
          HttpStatus.SERVICE_UNAVAILABLE,
        );
      }
    }
    const codeHash = createHash('sha256').update(otp).digest('hex');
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
    this.assertAuthRateLimit(`otp-verify:${dto.phone.trim()}:${network.ipAddress ?? 'unknown'}`, 10, 15 * 60 * 1000);
    const candidates = this.phoneLookupCandidates(dto.phone);
    if (candidates.length === 0) {
      throw new DomainException(
        ErrorCode.AUTH_INVALID_CREDENTIALS,
        'Invalid OTP or phone number',
        HttpStatus.UNAUTHORIZED,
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
        ErrorCode.AUTH_INVALID_CREDENTIALS,
        'Invalid OTP or phone number',
        HttpStatus.UNAUTHORIZED,
      );
    }

    const trimmedOtp = dto.otp.trim();
    const submittedHash = createHash('sha256').update(trimmedOtp).digest('hex');
    if (this.prisma.otpChallenge?.findFirst) {
      const challenge = await this.prisma.otpChallenge.findFirst({
        where: { userId: user.id, purpose: 'PHONE_LOGIN', consumedAt: null, expiresAt: { gt: new Date() } },
        orderBy: { createdAt: 'desc' },
      });
      if (!challenge || challenge.attempts >= 5 || challenge.codeHash !== submittedHash) {
        if (challenge && this.prisma.otpChallenge.update) {
          await this.prisma.otpChallenge.update({
            where: { id: challenge.id },
            data: { attempts: { increment: 1 } },
          });
        }
        throw new DomainException(
          ErrorCode.AUTH_INVALID_CREDENTIALS,
          "That code doesn't match or has expired.",
          HttpStatus.UNAUTHORIZED,
        );
      }
    } else if (process.env.NODE_ENV === 'production' || trimmedOtp !== '123456') {
      throw new DomainException(
        ErrorCode.AUTH_INVALID_CREDENTIALS,
        "That code doesn't match. Check the WhatsApp message and try again.",
        HttpStatus.UNAUTHORIZED,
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
    return { user: { ...this.toAuthenticatedUser(user, membership, user.memberships), staffPanel: membership?.role === 'STAFF' ? await getStaffPanelAccess(this.prisma, user.id, membership.businessId) : null }, tokens };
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

    const membership =
      (session.activeBusinessId
        ? session.user.memberships.find((m) => m.businessId === session.activeBusinessId)
        : undefined) ?? session.user.memberships[0];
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
        avatarKey: true,
        platformStaff: {
          select: { id: true, role: true, permissions: true, isActive: true, mustChangePassword: true },
        },
        memberships: {
          where: { deletedAt: null, isActive: true },
          include: { business: true },
          orderBy: { createdAt: 'asc' },
        },
      },
    });
    if (!user) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'User not found', HttpStatus.NOT_FOUND);
    }
    const membership =
      (businessId ? user.memberships.find((m) => m.businessId === businessId) : undefined) ??
      user.memberships.find((m) => m.isActive && m.business?.status === 'ACTIVE') ??
      user.memberships[0];
    const effectivePlatformRole = user.platformStaff
      ? user.platformStaff.isActive
        ? user.platformStaff.role === 'SUPER_ADMIN'
          ? 'SUPER_ADMIN'
          : user.platformRole
        : 'NONE'
      : user.platformRole;
    return {
      ...user,
      ...this.toAuthenticatedUser(
        { ...user, platformRole: effectivePlatformRole },
        membership,
        user.memberships,
      ),
      platformRole: effectivePlatformRole,
      avatarUrl: user.avatarKey ?? null,
      staffPanel: membership?.role === 'STAFF' ? await getStaffPanelAccess(this.prisma, userId, membership.businessId) : null,
    };
  }

  /** An owner opens another business under the same account. It starts on the chosen plan's trial. */
  async addBusiness(userId: string, dto: AddBusinessDto, ipAddress?: string) {
    const owner = await this.prisma.user.findFirst({
      where: { id: userId, isActive: true, deletedAt: null },
      select: { id: true, email: true, phone: true, memberships: { where: { role: 'OWNER', isActive: true, deletedAt: null }, select: { businessId: true } } },
    });
    if (!owner || !owner.memberships.length) {
      throw new DomainException(ErrorCode.AUTH_FORBIDDEN, 'Only a business owner can add another business', HttpStatus.FORBIDDEN);
    }
    if (owner.memberships.length >= 10) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, 'An account can own up to 10 businesses. Contact HeyLane support for more.', HttpStatus.CONFLICT);
    }
    const plan = await this.prisma.plan.findFirst({ where: { isActive: true, code: { equals: dto.planCode.trim(), mode: 'insensitive' } }, select: { id: true } });
    if (!plan) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Choose a plan', HttpStatus.BAD_REQUEST);

    const businessName = dto.businessName.trim();
    const spec = { id: uuidv7(), category: dto.category.trim().toUpperCase(), slugSuffix: '', membershipCreatedAt: new Date() };
    const created = await this.prisma.$transaction((transaction) => this.createBusinessWithin(transaction, {
      spec, ownerId: owner.id, ownerEmail: owner.email ?? '', ownerPhone: owner.phone ?? '', businessName,
      slugBase: businessName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
      place: dto, gstin: null, planId: plan.id, ipAddress, nowMs: Date.now(),
    }));
    this.audit?.primeBusinessCode(created.id, created.businessCode);
    await this.setup.provisionDefaults(created.id, dto.address);
    return created;
  }

  async switchBusiness(
    userId: string,
    sessionId: string,
    targetBusinessId: string,
    network: Pick<ClientMetadata, 'ipAddress' | 'userAgent'>,
  ): Promise<AuthenticationResult> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        isActive: true,
        deletedAt: true,
        platformRole: true,
        avatarKey: true,
        platformStaff: {
          select: { role: true, isActive: true },
        },
        memberships: {
          where: { deletedAt: null, isActive: true, business: { status: 'ACTIVE', deletedAt: null } },
          include: { business: true },
          orderBy: { createdAt: 'asc' },
        },
      },
    });
    if (!user || !user.isActive || user.deletedAt) {
      throw new DomainException(ErrorCode.AUTH_SESSION_REVOKED, 'User is inactive or deleted', HttpStatus.UNAUTHORIZED);
    }

    const targetMembership = user.memberships.find((m) => m.businessId === targetBusinessId);
    if (!targetMembership) {
      throw new DomainException(
        ErrorCode.AUTH_FORBIDDEN,
        'You do not have access to the selected business account',
        HttpStatus.FORBIDDEN,
      );
    }

    const session = await this.prisma.authSession.findFirst({
      where: { id: sessionId, userId, revokedAt: null, expiresAt: { gt: new Date() } },
    });
    if (!session) {
      throw new DomainException(ErrorCode.AUTH_SESSION_REVOKED, 'Session is invalid or expired', HttpStatus.UNAUTHORIZED);
    }

    const effectivePlatformRole = user.platformStaff
      ? user.platformStaff.isActive && user.platformStaff.role === 'SUPER_ADMIN'
        ? 'SUPER_ADMIN'
        : user.platformRole
      : user.platformRole;

    const refreshToken = this.newRefreshToken();
    const expiresAt = this.refreshExpiry(session.platform);
    const accessToken = await this.signAccessToken(
      userId,
      sessionId,
      targetMembership.businessId,
      targetMembership.role,
      effectivePlatformRole,
    );

    await this.prisma.authSession.update({
      where: { id: sessionId },
      data: {
        activeBusinessId: targetMembership.businessId,
        previousTokenHash: session.refreshTokenHash,
        refreshTokenHash: this.hashToken(refreshToken),
        expiresAt,
        lastUsedAt: new Date(),
      },
    });

    await this.audit?.record({
      businessId: targetMembership.businessId,
      businessCode: targetMembership.business.businessCode,
      actorId: userId,
      actorRole: targetMembership.role,
      action: 'AUTH_BUSINESS_SWITCHED',
      entityType: 'AuthSession',
      recordId: sessionId,
      outcome: 'SUCCESS',
      after: {
        businessId: targetMembership.businessId,
        businessCode: targetMembership.business.businessCode,
        category: targetMembership.business.category,
      },
      ipAddress: network.ipAddress,
    });

    return {
      user: {
        ...this.toAuthenticatedUser(
          { ...user, platformRole: effectivePlatformRole },
          targetMembership,
          user.memberships,
        ),
        staffPanel:
          targetMembership.role === 'STAFF'
            ? await getStaffPanelAccess(this.prisma, userId, targetMembership.businessId)
            : null,
      },
      tokens: this.tokenPair(accessToken, refreshToken, expiresAt),
    };
  }

  async uploadProfilePhoto(userId: string, dataUrl: string) {
    const user = await this.prisma.user.findFirst({ where: { id: userId, deletedAt: null, isActive: true }, select: { id: true } });
    if (!user) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'User not found', HttpStatus.NOT_FOUND);
    const match = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(dataUrl || '');
    if (!match || dataUrl.length > 6_990_608) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Choose a PNG, JPG or WebP photo up to 5 MB', HttpStatus.BAD_REQUEST);
    const mime = match[1]!;
    const encoded = match[2]!;
    const buffer = Buffer.from(encoded, 'base64');
    const correctSignature = buffer.length >= 12 && (
      (mime === 'png' && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) ||
      (mime === 'jpeg' && buffer[0] === 255 && buffer[1] === 216 && buffer[2] === 255) ||
      (mime === 'webp' && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP')
    );
    if (!correctSignature || buffer.length > 5 * 1024 * 1024 || buffer.toString('base64') !== encoded) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, 'The selected file must be a valid PNG, JPG or WebP photo up to 5 MB', HttpStatus.BAD_REQUEST);
    }
    const directory = join(process.cwd(), 'uploads', 'avatars');
    await mkdir(directory, { recursive: true });
    const filename = `${uuidv7()}.${mime === 'jpeg' ? 'jpg' : mime}`;
    const filePath = join(directory, filename);
    await writeFile(filePath, buffer, { flag: 'wx' });
    const avatarUrl = `/uploads/avatars/${filename}`;
    try {
      // The user ID comes from the authenticated session, never from the upload body.
      await this.prisma.user.update({ where: { id: userId }, data: { avatarKey: avatarUrl } });
    } catch (error) {
      await unlink(filePath).catch(() => {});
      throw error;
    }
    return { avatarUrl };
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const existing = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        name: true,
        phone: true,
        memberships: { where: { isActive: true, deletedAt: null }, take: 1, select: { businessId: true, role: true } },
      },
    });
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
      const primaryMembership = existing?.memberships[0];
      await this.prisma.$transaction(async (tx) => {
        const updated = await tx.user.update({
          where: { id: userId },
          data,
          select: { name: true, phone: true },
        });
        if (primaryMembership?.businessId) {
          await this.audit?.record(
            {
              businessId: primaryMembership.businessId,
              actorId: userId,
              actorRole: primaryMembership.role,
              action: 'USER_PROFILE_UPDATED',
              entityType: 'User',
              entityId: userId,
              recordId: userId,
              before: { name: existing?.name, phone: existing?.phone },
              after: { name: updated.name, phone: updated.phone },
            },
            tx,
          );
        }
      });
    }
    return this.me(userId);
  }

  // ─── Authenticated password change ──────────────────────────────────────────

  async changePassword(userId: string, dto: ChangePasswordDto, keepSessionId?: string): Promise<{ success: true }> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        passwordHash: true,
        memberships: { where: { isActive: true, deletedAt: null }, take: 1, select: { businessId: true, role: true } },
      },
    });

    if (!user?.passwordHash) {
      throw new DomainException(ErrorCode.AUTH_INVALID_CREDENTIALS, 'Account does not have a password set', HttpStatus.BAD_REQUEST);
    }

    if (!(await argon2.verify(user.passwordHash, dto.currentPassword))) {
      const m = user.memberships[0];
      if (m?.businessId) {
        await this.audit?.record({
          businessId: m.businessId,
          actorId: userId,
          actorRole: m.role,
          action: 'AUTH_PASSWORD_CHANGE_FAILED',
          entityType: 'User',
          entityId: userId,
          recordId: userId,
          outcome: 'FAILURE',
          after: { reason: 'incorrect_current_password' },
        });
      }
      throw new DomainException(ErrorCode.AUTH_INVALID_CREDENTIALS, 'Current password is incorrect', HttpStatus.UNAUTHORIZED);
    }

    const newHash = await argon2.hash(dto.newPassword, { type: argon2.argon2id });
    const primaryMembership = user.memberships[0];
    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id: userId }, data: { passwordHash: newHash } });
      await tx.authSession?.updateMany({
        where: { userId, revokedAt: null, ...(keepSessionId ? { id: { not: keepSessionId } } : {}) },
        data: { revokedAt: new Date(), revokeReason: 'password_changed' },
      });
      await tx.platformStaff.updateMany({
        where: { userId },
        data: { mustChangePassword: false },
      });
      if (primaryMembership?.businessId) {
        await this.audit?.record(
          {
            businessId: primaryMembership.businessId,
            actorId: userId,
            actorRole: primaryMembership.role,
            action: 'AUTH_PASSWORD_CHANGED',
            entityType: 'User',
            entityId: userId,
            recordId: userId,
            after: { passwordChanged: true },
          },
          tx,
        );
      }
    });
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
  ): Promise<TokenPair> {
    const sessionId = uuidv7();
    const refreshToken = this.newRefreshToken();
    const expiresAt = this.refreshExpiry(client.platform);
    await this.prisma.authSession.create({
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

  private readonly authRateBuckets = new Map<string, { count: number; resetAt: number }>();

  private assertAuthRateLimit(key: string, maxAttempts: number, windowMs: number): void {
    const now = Date.now();
    const existing = this.authRateBuckets.get(key);
    if (!existing || existing.resetAt <= now) {
      this.authRateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      return;
    }
    if (existing.count >= maxAttempts) {
      throw new DomainException(
        ErrorCode.AUTH_INVALID_CREDENTIALS,
        'Too many authentication attempts. Please try again later.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    existing.count += 1;
  }

  async forgotPassword(dto: ForgotPasswordDto): Promise<{ success: boolean; resetToken: string }> {
    const email = dto.email.trim().toLowerCase();
    this.assertAuthRateLimit(`forgot-pw:${email}`, 5, 15 * 60 * 1000);
    const isProd = process.env.NODE_ENV === 'production';
    const resetWebhook = process.env.PASSWORD_RESET_WEBHOOK_URL?.trim();
    if (isProd && !resetWebhook) {
      throw new DomainException(
        ErrorCode.INTERNAL_ERROR,
        'Password reset email delivery is not configured in this environment. Contact your property administrator.',
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }
    const user = await this.prisma.user.findFirst({
      where: { email, deletedAt: null, isActive: true },
      select: { id: true },
    });
    const resetToken = randomBytes(24).toString('hex');
    const otp = isProd ? String(randomInt(100000, 1000000)) : '123456';
    if (isProd && resetWebhook && user) {
      const delivery = await fetch(resetWebhook, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email, otp, resetToken, purpose: 'PASSWORD_RESET' }),
      });
      if (!delivery.ok) {
        throw new DomainException(
          ErrorCode.INTERNAL_ERROR,
          'Unable to send password reset code right now. Please try again later.',
          HttpStatus.SERVICE_UNAVAILABLE,
        );
      }
    }
    const boundHash = createHash('sha256').update(`${resetToken}:${otp}`).digest('hex');

    if (user) {
      // Invalidate any previously issued unconsumed reset challenges so only the latest link/code works.
      await this.prisma.$transaction([
        this.prisma.otpChallenge.updateMany({
          where: { userId: user.id, purpose: 'PASSWORD_RESET', consumedAt: null },
          data: { consumedAt: new Date() },
        }),
        this.prisma.otpChallenge.create({
          data: {
            id: resetChallengeId(resetToken),
            userId: user.id,
            destination: email,
            purpose: 'PASSWORD_RESET',
            codeHash: boundHash,
            expiresAt: new Date(Date.now() + 15 * 60 * 1000),
          },
        }),
      ]);
    }

    return { success: true, resetToken };
  }

  async resetPassword(dto: ResetPasswordDto): Promise<{ success: boolean; message: string }> {
    this.assertAuthRateLimit(`reset-pw:${dto.resetToken.slice(0, 12)}`, 10, 15 * 60 * 1000);
    const boundHash = createHash('sha256').update(`${dto.resetToken.trim()}:${dto.otp.trim()}`).digest('hex');
    const challenge = await this.prisma.otpChallenge.findFirst({
      where: {
        codeHash: boundHash,
        purpose: 'PASSWORD_RESET',
        consumedAt: null,
        attempts: { lt: 5 },
        expiresAt: { gt: new Date() },
      },
      select: { id: true, userId: true },
    });

    if (!challenge || !challenge.userId) {
      // Counted in the database, so the limit holds across servers and restarts.
      await this.prisma.otpChallenge.updateMany({
        where: { id: resetChallengeId(dto.resetToken.trim()), purpose: 'PASSWORD_RESET', consumedAt: null },
        data: { attempts: { increment: 1 } },
      });
      throw new DomainException(ErrorCode.AUTH_INVALID_CREDENTIALS, 'Invalid or expired OTP', HttpStatus.BAD_REQUEST);
    }

    const passwordHash = await argon2.hash(dto.newPassword, { type: argon2.argon2id });
    await this.prisma.$transaction(async (tx) => {
      // Atomic single-use claim prevents replay under concurrent requests.
      const claimed = await tx.otpChallenge.updateMany({
        where: { id: challenge.id, consumedAt: null, expiresAt: { gt: new Date() } },
        data: { consumedAt: new Date() },
      });
      if (claimed.count !== 1) {
        throw new DomainException(
          ErrorCode.AUTH_INVALID_CREDENTIALS,
          'Reset link or code has already been used or expired',
          HttpStatus.BAD_REQUEST,
        );
      }
      await tx.user.update({
        where: { id: challenge.userId! },
        data: { passwordHash },
      });
      await tx.platformStaff.updateMany({
        where: { userId: challenge.userId! },
        data: { mustChangePassword: false },
      });
      await tx.authSession.updateMany({
        where: { userId: challenge.userId!, revokedAt: null },
        data: { revokedAt: new Date(), revokeReason: 'password_reset' },
      });
    });

    return { success: true, message: 'Password has been reset successfully. Please log in with your new password.' };
  }

  private toAuthenticatedUser(
    user: {
      id: string;
      name: string;
      email: string | null;
      phone: string | null;
      platformRole: AuthenticatedUser['platformRole'];
      avatarKey?: string | null;
    },
    membership: { role: MembershipRole; business: { id: string; businessCode: string; name: string; category?: string | null } } | undefined,
    allMemberships?: Array<{ role: MembershipRole; business: { id: string; businessCode: string; name: string; category?: string | null } }>,
  ): AuthenticatedUser {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      platformRole: user.platformRole,
      avatarUrl: user.avatarKey ?? null,
      business: membership
        ? {
            id: membership.business.id,
            businessCode: membership.business.businessCode,
            name: membership.business.name,
            role: membership.role,
            category: membership.business.category || 'CAFE',
          }
        : null,
      ...(allMemberships && allMemberships.length > 0
        ? {
            businesses: allMemberships.map((m) => ({
              id: m.business.id,
              businessCode: m.business.businessCode,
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

