import { deleteMediaImage, purgeExpiredMediaFiles, saveMediaImage } from '../../common/media-image';
import { nearbyOpeningHours, formatWeeklyOpeningHours } from './nearby-opening-hours';
import type { AuthPrincipal } from '../../common/http/request-context';
/* eslint-disable @typescript-eslint/explicit-function-return-type */
import { createHash } from 'node:crypto';
import { HttpStatus, Injectable, OnModuleDestroy, OnModuleInit, Optional, BadRequestException, NotFoundException } from '@nestjs/common';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ClientPlatform, Prisma } from '@prisma/client';
import * as argon2 from 'argon2';
import { Subject } from 'rxjs';
import { v7 as uuidv7 } from 'uuid';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';
import { PrismaService } from '../../database/prisma.service';
import { RedisCacheService } from '../../infrastructure/redis/redis-cache.service';
import { PushNotificationService } from '../../infrastructure/push/push-notification.service';
import { SupportService } from '../support/support.service';
import { CustomerOrdersRepository } from './repositories/customer-orders.repository';
import { isHotelStayCategory } from '../setup/industry-pack';
import { isPrivateHotelMediaTag, publicHotelMediaUrl } from '../hotel/hotel-media-url';
import { activeCoupons, couponExpiry, resolveCoupon, couponDiscount } from '../phase7/coupon.rules';
import { loadLoyaltyAnalytics } from '../phase7/loyalty.analytics';
import { EmailOtpService } from '../identity/email-otp.service';
import type {
  ChangeCustomerPasswordDto,
  CustomerPageDto,
  GenerateReviewDto,
  NearbyBranchesQueryDto,
  RegisterPushDeviceDto,
  SubmitCheckInDto,
  SubmitVibeReviewDto,
  SupportMessageDto,
  UpdateCustomerProfileDto,
} from './customer.dto';

const STATUS_TTL_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class CustomerService implements OnModuleInit, OnModuleDestroy {
  private customVibeReviews: Array<{
    id: string;
    businessId?: string | undefined;
    guestName: string;
    guestAvatar: string;
    rating: number;
    vibeScore: number;
    date: string;
    stayDetails: string;
    verified: boolean;
    sentiment: string;
    vibeTags: string[];
    dimensionRatings: { ambience: number; service: number; cleanliness: number; value: number };
    comment: string;
    photos: string[];
    reply: string | null;
    repliedAt: string | null;
    repliedBy: string | null;
  }> = [];
  private laneChatStore = new Map<string, { threads: any[]; statuses: any[]; campaigns: any[] }>();
  private statusCleanupTimer: NodeJS.Timeout | null = null;
  readonly chatEvents$ = new Subject<{ data: { type: string; businessId?: string; threadId?: string; payload?: any } }>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: RedisCacheService,
    @Optional() private readonly push?: PushNotificationService,
    @Optional() private readonly support?: SupportService,
    @Optional() private readonly ordersRepo?: CustomerOrdersRepository,
    @Optional() private readonly emailOtp?: EmailOtpService,
  ) {}

  private get ordersRepository(): CustomerOrdersRepository {
    return this.ordersRepo ?? new CustomerOrdersRepository(this.prisma);
  }

  async onModuleInit() {
    try {
      await this.prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS kirana_orders (
          id VARCHAR(64) PRIMARY KEY,
          order_number VARCHAR(64) NOT NULL,
          business_id VARCHAR(64) NOT NULL,
          business_name VARCHAR(128),
          customer_name VARCHAR(128) NOT NULL,
          customer_phone VARCHAR(32) NOT NULL,
          customer_address TEXT,
          items JSONB NOT NULL,
          total_items INT NOT NULL,
          total_amount NUMERIC(10, 2) NOT NULL,
          status VARCHAR(32) NOT NULL DEFAULT 'PENDING',
          payment_method VARCHAR(32) DEFAULT 'CASH',
          payment_status VARCHAR(32) DEFAULT 'PENDING',
          notes TEXT,
          bill_id VARCHAR(64),
          bill_number VARCHAR(64),
          billed_at TIMESTAMP WITH TIME ZONE,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        )
      `);
      await this.prisma.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS idx_kirana_orders_biz ON kirana_orders(business_id)
      `);
      await this.prisma.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS idx_kirana_orders_created ON kirana_orders(created_at DESC)
      `);
      await this.prisma.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS idx_kirana_orders_phone ON kirana_orders(customer_phone)
      `);
      await this.prisma.$executeRawUnsafe(`
        ALTER TABLE kirana_orders ADD COLUMN IF NOT EXISTS gst_rate NUMERIC(5, 2) DEFAULT 0
      `);
      await this.prisma.$executeRawUnsafe(`
        ALTER TABLE kirana_orders ADD COLUMN IF NOT EXISTS tax_amount NUMERIC(10, 2) DEFAULT 0
      `);
      await this.prisma.$executeRawUnsafe(`
        ALTER TABLE kirana_orders ADD COLUMN IF NOT EXISTS subtotal NUMERIC(10, 2) DEFAULT 0
      `);
      console.log('kirana_orders table initialized successfully');
      await this.prisma.$executeRaw`SELECT install_business_audit_triggers()`;
    } catch (e) {
      console.error('Failed to initialize kirana_orders table:', e);
    }
    void this.purgeExpiredChatStatuses().catch(() => undefined);
    this.statusCleanupTimer = setInterval(() => {
      void this.purgeExpiredChatStatuses().catch(() => undefined);
    }, 60 * 1000);
    this.statusCleanupTimer.unref?.();
  }

  onModuleDestroy() {
    if (this.statusCleanupTimer) {
      clearInterval(this.statusCleanupTimer);
      this.statusCleanupTimer = null;
    }
  }

  async profile(userId: string) {
    const user = await this.requireUser(userId);
    const stats = await this.computeProfileStats(userId, user.name);
    return this.toProfile(user, stats);
  }

  private async computeProfileStats(userId: string, userName: string) {
    const [salesBiz, checkinBiz, activePasses, branchVibes] = await Promise.all([
      this.prisma.salesDocument.findMany({
        where: { customerId: userId, status: { in: ['FINALIZED', 'PARTIALLY_PAID', 'PAID'] } },
        distinct: ['businessId'],
        select: { businessId: true },
      }),
      this.prisma.auditLog.findMany({
        where: { actorId: userId, action: 'customer.checkin', businessId: { not: null } },
        distinct: ['businessId'],
        select: { businessId: true },
      }),
      this.prisma.loyaltyWallet.count({
        where: {
          customerId: userId,
          OR: [{ pointsBalance: { gt: 0 } }, { lifetimeEarned: { gt: 0 } }],
        },
      }),
      this.prisma.$queryRaw<Array<{ reviews: Prisma.JsonValue | null }>>`
        SELECT metadata->'vibeReviews' AS reviews
        FROM branches
        WHERE deleted_at IS NULL AND metadata ? 'vibeReviews'
      `.catch(() => [] as Array<{ reviews: Prisma.JsonValue | null }>),
    ]);

    const visitedBizIds = new Set<string>();
    for (const s of salesBiz) {
      if (s.businessId) visitedBizIds.add(s.businessId);
    }
    for (const c of checkinBiz) {
      if (c.businessId) visitedBizIds.add(c.businessId);
    }

    const normalizedName = userName.trim().toLowerCase();
    let vibesShared = 0;
    for (const row of branchVibes) {
      if (!Array.isArray(row.reviews)) continue;
      for (const rev of row.reviews as Array<Record<string, any>>) {
        if (!rev || typeof rev !== 'object') continue;
        if (rev.userId === userId) {
          vibesShared++;
        } else if (!rev.userId && normalizedName && typeof rev.guestName === 'string' && rev.guestName.trim().toLowerCase() === normalizedName) {
          vibesShared++;
        }
      }
    }

    return {
      placesVisited: visitedBizIds.size,
      activePasses,
      vibesShared,
    };
  }

  async updateProfile(userId: string, dto: UpdateCustomerProfileDto, ipAddress = 'unknown') {
    const email = dto.email.trim().toLowerCase();
    const current = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId }, select: { email: true },
    });
    const emailChanged = current.email !== email;
    const duplicate = await this.prisma.user.findFirst({ where: { email, id: { not: userId }, deletedAt: null }, select: { id: true } });
    if (duplicate) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Email is already in use', HttpStatus.CONFLICT);
    const phone = dto.phone?.trim();
    if (phone) {
      const dupPhone = await this.prisma.user.findFirst({ where: { phone, id: { not: userId }, deletedAt: null }, select: { id: true } });
      if (dupPhone) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Phone number is already in use', HttpStatus.CONFLICT);
    }
    const otp = this.emailOtp;
    const requiresVerification = emailChanged && otp?.enabled;
    if (requiresVerification && (!dto.emailChallengeId || !dto.emailCode)) {
      const challenge = await otp.requestEmailChange(email, userId, ipAddress);
      throw new DomainException(ErrorCode.AUTH_EMAIL_VERIFICATION_REQUIRED,
        'Verify the new email address to save your changes.', HttpStatus.CONFLICT, challenge);
    }
    const challenge = requiresVerification ? await otp.check(dto.emailChallengeId!, dto.emailCode!) : undefined;
    if (challenge && (challenge.purpose !== 'EMAIL_CHANGE' || challenge.userId !== userId || challenge.destination !== email)) {
      throw otp!.invalid();
    }
    const user = await this.prisma.$transaction(async (transaction) => {
      const updated = await transaction.user.updateMany({
        where: { id: userId, email: current.email },
        data: {
          name: dto.name.trim(), ...(phone ? { phone } : {}),
          ...(emailChanged ? { email, emailVerifiedAt: challenge ? new Date() : null } : {}),
        },
      });
      if (updated.count !== 1) {
        throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Your profile changed. Reload it and try again.', HttpStatus.CONFLICT);
      }
      if (challenge) await otp!.consume(transaction, challenge);
      if (emailChanged) await otp?.invalidateAccountCodes(transaction, userId);
      return transaction.user.findUniqueOrThrow({ where: { id: userId }, select: this.profileSelect() });
    }).catch((error: unknown) => {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Email or phone number is already in use.', HttpStatus.CONFLICT);
      }
      throw error;
    });
    await this.cache.delPattern(`customer:${userId}:*`);
    return this.toProfile(user);
  }

  async uploadAvatar(userId: string, avatarUrl?: string) {
    await this.requireUser(userId);
    let effectiveAvatar = avatarUrl?.trim() || `https://api.dicebear.com/7.x/initials/svg?seed=${userId}`;
    const dataMatch = /^data:image\/([a-zA-Z0-9.+-]+);base64,(.+)$/.exec(effectiveAvatar);
    if (dataMatch) {
      let ext = (dataMatch[1] || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
      if (ext === 'jpeg') ext = 'jpg';
      if (!ext) ext = 'jpg';
      const dir = join(process.cwd(), 'uploads', 'avatars');
      if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
      const fileName = `${uuidv7()}.${ext}`;
      writeFileSync(join(dir, fileName), Buffer.from(dataMatch[2] || '', 'base64'));
      effectiveAvatar = `/uploads/avatars/${fileName}`;
    }
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: { avatarKey: effectiveAvatar },
      select: this.profileSelect(),
    });
    await this.cache.delPattern(`customer:${userId}:*`);
    return this.toProfile(user);
  }

  async changePassword(userId: string, dto: ChangeCustomerPasswordDto): Promise<void> {
    const user = await this.prisma.user.findFirst({ where: { id: userId, deletedAt: null }, select: { passwordHash: true } });
    if (!user?.passwordHash || !(await argon2.verify(user.passwordHash, dto.currentPassword))) {
      throw new DomainException(ErrorCode.AUTH_INVALID_CREDENTIALS, 'Current password is incorrect', HttpStatus.UNAUTHORIZED);
    }
    const passwordHash = await argon2.hash(dto.newPassword, { type: argon2.argon2id });
    await this.prisma.user.update({ where: { id: userId }, data: { passwordHash } });
  }

  async deleteAccount(userId: string): Promise<void> {
    const now = new Date();
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, phone: true },
    });
    const emailHash = user?.email ? createHash('sha256').update(user.email.trim().toLowerCase()).digest('hex') : null;
    const phoneHash = user?.phone ? createHash('sha256').update(user.phone.trim().toLowerCase()).digest('hex') : null;

    await this.prisma.$transaction([
      this.prisma.authSession.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: now, revokeReason: 'account_deleted' } }),
      this.prisma.device.deleteMany({ where: { userId } }),
      this.prisma.mobileActivityEvent.deleteMany({ where: { customerId: userId } }),
      this.prisma.cartFunnelEvent.deleteMany({ where: { customerId: userId } }),
      this.prisma.cartFunnelItem.deleteMany({ where: { customerId: userId } }),
      this.prisma.privacyConsent.updateMany({ where: { userId }, data: { granted: false, withdrawnAt: now } }),
      this.prisma.hotelBooking.updateMany({
        where: { customerUserId: userId },
        data: { guestName: 'Deleted User', guestEmail: null, guestPhone: 'REDACTED' },
      }),
      this.prisma.user.update({ where: { id: userId }, data: { isActive: false, deletedAt: now, purgeAfter: new Date(now.getTime() + 30 * 86400000) } }),
      this.prisma.privacyTombstone.create({
        data: {
          id: uuidv7(),
          userId,
          emailHash,
          phoneHash,
          erasureType: 'ACCOUNT_DELETED',
          withdrawnPurposes: ['screen_time_analytics', 'cart_funnel_analytics', 'marketing_notifications', 'contacts_sync'],
          reason: 'Customer self-service account deletion',
        },
      }),
    ]);
    await this.cache.delPattern(`customer:${userId}:*`);
  }

  async submitSupport(dto: SupportMessageDto & { subject?: string; category?: string; priority?: string; customerName?: string; customerEmail?: string; customerPhone?: string }, userId?: string) {
    if (this.support) {
      return this.support.submitCustomerTicket(dto, userId);
    }
    const ticketId = `HL-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
    return {
      accepted: true,
      ticketId,
      message: 'Support request registered successfully. Our concierge will reach you shortly.',
      createdAt: new Date().toISOString(),
    };
  }

  async getSupportFaqs() {
    return [
      {
        id: 'faq-1',
        question: 'How do I redeem my HeyLane points at checkout?',
        answer: 'You can apply HeyLane Points directly on the checkout/payment screen by enabling the "Use Points" toggle. Points can be exchanged for member passes or bill discounts across verified dining and hotel merchants.',
        category: 'Points & Passes',
      },
      {
        id: 'faq-2',
        question: "My recent restaurant order points haven't reflected yet.",
        answer: 'Points usually credit instantaneously when the bill is settled via QR or UPI. In rare cases, merchant POS reconciliation takes up to 30 minutes. If points are missing after 30 mins, submit a ticket with your bill photo.',
        category: 'Orders & Bills',
      },
      {
        id: 'faq-3',
        question: 'Can I reschedule or cancel my hotel booking?',
        answer: 'Free cancellations are supported up to 24 hours prior to standard check-in time (12:00 PM) for all verified partner stays. Go to Trips > Hotel Booking > Manage Booking to initiate a date change or full refund.',
        category: 'Hotel Stays',
      },
      {
        id: 'faq-4',
        question: 'How does the Digital Stamp Pass work?',
        answer: 'Every qualifying order above ₹150 at participating cafés and dining outlets automatically stamps 1 slot on your digital card. When you collect 5 or 10 stamps, the mystery milestone voucher unlocks instantly in your wallet.',
        category: 'Coins & Rewards',
      },
      {
        id: 'faq-5',
        question: 'What if the merchant QR scan fails at counter?',
        answer: 'If the physical QR standee does not scan, tap "Enter Merchant Code" at the bottom of the scanner screen, or request the cashier for their 4-digit terminal number to verify your visit manually.',
        category: 'Account & Security',
      },
    ];
  }

  private parseLoyaltyConfig(raw: unknown) {
    const obj = (raw && typeof raw === 'object' && !Array.isArray(raw)) ? (raw as Record<string, any>) : {};
    const rawStamp = (obj.stampCard && typeof obj.stampCard === 'object') ? (obj.stampCard as Record<string, any>) : null;
    const stampCard = rawStamp
      ? {
        enabled: rawStamp.enabled !== false,
        stampsRequired: Math.max(1, Number(rawStamp.stampsRequired || 6)),
        reward: typeof rawStamp.reward === 'string' ? rawStamp.reward.trim() : '',
      }
      : null;
    const rewards = Array.isArray(obj.rewards)
      ? obj.rewards
        .filter((r: any) => r && typeof r === 'object' && typeof r.title === 'string' && r.title.trim())
        .map((r: any, i: number) => ({
          id: typeof r.id === 'string' && r.id.trim() ? r.id.trim() : `rew-${i}`,
          title: r.title.trim(),
          points: Math.max(0, Number(r.points || 0)),
          category: typeof r.category === 'string' ? r.category.trim() : 'Perk',
          desc: typeof r.desc === 'string' ? r.desc.trim() : '',
        }))
      : [];
    const coupons = activeCoupons(obj);
    const tiers = Array.isArray(obj.tiers) ? obj.tiers : [];
    const passTerms = typeof obj.passTerms === 'string' ? obj.passTerms.trim() : '';
    const vipThresholdPoints = Math.max(1, Math.floor(Number(obj.vipThresholdPoints ?? 100)) || 100);
    return { stampCard, rewards, coupons, tiers, passTerms, vipThresholdPoints };
  }

  async dashboard(userId: string) {
    return this.cache.wrap(`customer:${userId}:dashboard:v5`, 30, async () => {
      const user = await this.requireUser(userId);
      const [loyaltyWallets, salesDocs, checkins] = await Promise.all([
        this.prisma.loyaltyWallet.findMany({
          where: { customerId: userId },
          orderBy: { updatedAt: 'desc' },
          take: 50,
          select: { id: true, businessId: true, pointsBalance: true, lifetimeEarned: true },
        }),
        this.prisma.salesDocument.findMany({
          where: { customerId: userId, status: { in: ['FINALIZED', 'PARTIALLY_PAID', 'PAID'] } },
          orderBy: { createdAt: 'desc' },
          take: 50,
          select: { id: true, businessId: true, createdAt: true, grandTotal: true, docNo: true },
        }),
        this.prisma.auditLog.findMany({
          where: { actorId: userId, action: 'customer.checkin' },
          orderBy: { createdAt: 'desc' },
          take: 50,
          select: { id: true, businessId: true, createdAt: true, after: true },
        }),
      ]);

      // Calculate visit count per business
      const visitsByBusiness = new Map<string, number>();
      for (const s of salesDocs) {
        if (s.businessId) visitsByBusiness.set(s.businessId, (visitsByBusiness.get(s.businessId) || 0) + 1);
      }
      for (const c of checkins) {
        if (c.businessId) visitsByBusiness.set(c.businessId, (visitsByBusiness.get(c.businessId) || 0) + 1);
      }

      const totalVisits = salesDocs.length + checkins.length;

      // Include ALL businesses that have configured an active LoyaltyProgram
      const activePrograms = await this.prisma.loyaltyProgram.findMany({
        where: { isActive: true },
        orderBy: { updatedAt: 'desc' },
        take: 50,
      });

      const businessIds = Array.from(new Set([
        ...activePrograms.map((p) => p.businessId),
        ...loyaltyWallets.map((w) => w.businessId),
        ...salesDocs.map((s) => s.businessId).filter(Boolean) as string[],
        ...checkins.map((c) => c.businessId).filter(Boolean) as string[],
      ]));

      const [businesses, activeVipPasses, enabledVipConfigs] = businessIds.length
        ? await Promise.all([
          this.prisma.business.findMany({
            where: { id: { in: businessIds }, status: 'ACTIVE', deletedAt: null },
            select: { id: true, name: true, category: true },
          }),
          this.prisma.customerVipPass.findMany({
            where: {
              customerId: userId,
              businessId: { in: businessIds },
              status: 'ACTIVE',
              validUntil: { gt: new Date() },
            },
          }),
          this.prisma.vipPassConfig.findMany({
            where: { businessId: { in: businessIds }, enabled: true },
            select: { businessId: true, minSpendThreshold: true, passName: true },
          }),
        ])
        : [[], [], []];
      const businessById = new Map(businesses.map((business) => [business.id, business]));
      const walletByBizId = new Map(loyaltyWallets.map((w) => [w.businessId, w]));
      const vipPassByBizId = new Map(activeVipPasses.map((p) => [p.businessId, p]));
      const vipConfigByBizId = new Map(enabledVipConfigs.map((c) => [c.businessId, c]));

      const engagedBizIds = new Set<string>([
        ...loyaltyWallets.map((w) => w.businessId),
        ...salesDocs.map((s) => s.businessId).filter(Boolean) as string[],
        ...checkins.map((c) => c.businessId).filter(Boolean) as string[],
        ...activeVipPasses.map((p) => p.businessId),
      ]);

      const wallets = activePrograms
        .filter((prog) => engagedBizIds.has(prog.businessId))
        .flatMap((prog) => {
          const business = businessById.get(prog.businessId);
          if (!business) return [];
          const wallet = walletByBizId.get(prog.businessId);
          const pointsBalance = wallet?.pointsBalance ?? 0;
          const lifetimeEarned = wallet?.lifetimeEarned ?? 0;
          const cfg = this.parseLoyaltyConfig(prog.config);
          const timesVisited = visitsByBusiness.get(prog.businessId) || 0;
          const earnedTier = [...cfg.tiers]
            .filter((t: any) => Number(t.threshold ?? t.minPoints ?? 0) <= lifetimeEarned)
            .sort((a: any, b: any) => Number(b.threshold ?? b.minPoints ?? 0) - Number(a.threshold ?? a.minPoints ?? 0))[0];
          const tier = earnedTier?.tier || earnedTier?.name || 'Member';
          const stampEnabled = Boolean(cfg.stampCard?.enabled);
          const stampsRequired = cfg.stampCard?.stampsRequired ?? 6;
          const target = stampEnabled
            ? stampsRequired
            : Math.max(1, prog.minRedeemPoints ?? 100);
          const rewardTitle =
            (stampEnabled && cfg.stampCard?.reward)
              ? cfg.stampCard.reward
              : (cfg.rewards[0]?.title || prog.name || business.category || 'Registered partner');
          const earnRate = Number(prog.earnPointsPerRupee || 0.01);
          const pointsPer100 = Math.round(earnRate * 100 * 10) / 10;
          const ptValue = Number(prog.redemptionValuePerPoint || 0.25);
          const activeVip = vipPassByBizId.get(prog.businessId);
          const vipCfg = vipConfigByBizId.get(prog.businessId);
          const isVipActive = activeVip
            ? true
            : vipCfg
              ? false
              : lifetimeEarned >= cfg.vipThresholdPoints;
          return [{
            businessId: business.id,
            businessName: business.name,
            points: pointsBalance,
            lifetimeEarned,
            timesVisited,
            tier: activeVip ? activeVip.passName : tier,
            stamps: timesVisited,
            target,
            loyaltyType: stampEnabled ? 'STAMP' : 'POINTS',
            rewardTitle,
            icons: {
              programName: prog.name || `${business.name} Rewards`,
              pointsPer100: String(pointsPer100),
              redemptionValuePerPoint: String(ptValue),
              minRedeemPoints: String(prog.minRedeemPoints ?? 100),
              maxRedeemPercent: String(Number(prog.maxRedeemPercent || 50)),
              stampEnabled: stampEnabled ? 'true' : 'false',
              stampsRequired: String(stampsRequired),
              stampReward: cfg.stampCard?.reward || '',
              timesVisited: String(timesVisited),
              vipThresholdPoints: String(cfg.vipThresholdPoints),
              lifetimeEarned: String(lifetimeEarned),
              isVip: isVipActive ? 'true' : 'false',
              tier: String(activeVip ? activeVip.passName : tier),
              ...(activeVip
                ? {
                  vipPassNumber: activeVip.passNumber,
                  vipPassName: activeVip.passName,
                  vipValidUntil: activeVip.validUntil.toISOString(),
                }
                : {}),
              ...(cfg.passTerms ? { passTerms: cfg.passTerms } : {}),
            },
          }];
        });

      // Construct recent visits
      const recentVisits = [
        ...salesDocs.map((s) => {
          const businessName = businessById.get(s.businessId)?.name ?? 'Partner Store';
          const summary = s.docNo ? `Bill #${s.docNo}` : 'In-store Bill';
          return {
            id: s.id,
            businessId: s.businessId,
            businessName,
            branchName: businessName,
            occurredAt: s.createdAt.toISOString(),
            type: 'PURCHASE',
            note: summary,
            summary,
            amount: Number(s.grandTotal || 0),
          };
        }),
        ...checkins.map((c) => {
          const businessName = (c.businessId && businessById.get(c.businessId)?.name) ?? 'Partner Store';
          return {
            id: c.id,
            businessId: c.businessId,
            businessName,
            branchName: businessName,
            occurredAt: c.createdAt.toISOString(),
            type: 'CHECKIN',
            note: 'Store Check-in',
            summary: 'Store Check-in',
            amount: 0,
          };
        }),
      ].sort((a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime()).slice(0, 15);

      const [rewards, couponsPayload] = await Promise.all([
        this.getCustomerRewardsList(userId, loyaltyWallets, businesses),
        this.getCustomerCoupons(userId),
      ]);

      return {
        customerName: user.name ?? '',
        totalVisits,
        totalPoints: loyaltyWallets.reduce((acc, w) => acc + (w.pointsBalance || 0), 0),
        wallets,
        rewards,
        coupons: (couponsPayload.items || []).map((c: any) => ({
          id: c.id,
          businessName: c.businessName,
          title: c.title,
          description: c.description,
          claimed: c.status === 'claimed' || c.status === 'redeemed',
          code: c.redemptionCode,
          expiresAt: c.validTo,
        })),
        recentVisits,
        bannerUrls: [],
        updatedAt: new Date().toISOString(),
      };
    });
  }

  async getLoyaltyTerms(userId: string) {
    const [programs, masterSettings] = await Promise.all([
      this.prisma.loyaltyProgram.findMany({
        where: { isActive: true },
        orderBy: { updatedAt: 'desc' },
        take: 50,
      }),
      this.prisma.auditLog.findFirst({
        where: { action: 'PLATFORM_SETTINGS' },
        orderBy: { createdAt: 'desc' },
      }),
    ]);
    const names = await this.businessNames(programs.map((p) => p.businessId));
    const settingsObj = this.jsonObject(masterSettings?.after ?? null);
    const masterPassTerms =
      typeof settingsObj.masterPassTerms === 'string' && settingsObj.masterPassTerms.trim()
        ? settingsObj.masterPassTerms.trim()
        : 'All HeyLane Passes & Loyalty rewards are subject to active partner participation, valid customer account verification, and fair-use redemption limits.';

    const businessTerms = programs.map((p) => {
      const cfg = this.parseLoyaltyConfig(p.config);
      const earnPer100 = Math.round(Number(p.earnPointsPerRupee || 0.01) * 100);
      const defaultRule = `Earn ${earnPer100} pts per ₹100 spent. Minimum ${p.minRedeemPoints} pts to redeem (1 pt = ₹${Number(p.redemptionValuePerPoint || 0.25)}, max ${Number(p.maxRedeemPercent || 50)}% off per bill).`;
      return {
        businessId: p.businessId,
        businessName: names.get(p.businessId) || 'Partner',
        programName: p.name,
        terms: cfg.passTerms || defaultRule,
      };
    });
    return { masterPassTerms, businessTerms, userId };
  }

  async nearby(query: NearbyBranchesQueryDto) {
    const { latitude, longitude, limit, north, south, east, west } = query;
    const hasBounds = north !== undefined && south !== undefined && east !== undefined && west !== undefined && north >= south;
    const now = new Date();

    const branches = await this.prisma.branch.findMany({
      where: {
        isActive: true,
        deletedAt: null,
        business: { status: 'ACTIVE', deletedAt: null },
        ...(hasBounds ? {
          latitude: { gte: south, lte: north },
          longitude: west <= east ? { gte: west, lte: east } : { not: null },
          ...(west > east ? { OR: [{ longitude: { gte: west } }, { longitude: { lte: east } }] } : {}),
        } : {}),
      },
      select: {
        id: true,
        businessId: true,
        name: true,
        phone: true,
        addressLine1: true,
        addressLine2: true,
        city: true,
        state: true,
        postalCode: true,
        latitude: true,
        longitude: true,
        metadata: true,
        business: {
          select: {
            name: true,
            category: true,
            timezone: true,
            industryPacks: { where: { enabled: true }, select: { pack: true } },
          },
        },
      },
      orderBy: [{ business: { name: 'asc' } }, { name: 'asc' }],
      take: limit,
    });

    const existingBizIds = new Set(branches.map(b => b.businessId));
    const standalone = await this.prisma.business.findMany({
      where: {
        id: { notIn: Array.from(existingBizIds) },
        status: 'ACTIVE',
        deletedAt: null,
      },
      select: {
        id: true,
        name: true,
        category: true,
        industryPacks: { where: { enabled: true }, select: { pack: true } },
      },
      take: 30,
    });

    const resolveCoords = (id: string, name: string, city: string | null | undefined, lat: unknown, lng: unknown) => {
      if (lat !== null && lat !== undefined && lng !== null && lng !== undefined) {
        return { lat: Number(lat), lng: Number(lng), isEstimated: false };
      }
      const isPuri = /puri/i.test(name) || /puri/i.test(city ?? '');
      const baseLat = isPuri ? 19.8135 : 20.2961;
      const baseLng = isPuri ? 85.8312 : 85.8245;
      let hash = 0;
      for (let i = 0; i < id.length; i++) {
        hash = (hash << 5) - hash + id.charCodeAt(i);
        hash |= 0;
      }
      const offsetLat = ((Math.abs(hash) % 100) - 50) * 0.0006;
      const offsetLng = ((Math.abs(hash >> 3) % 100) - 50) * 0.0006;
      return {
        lat: Number((baseLat + offsetLat).toFixed(6)),
        lng: Number((baseLng + offsetLng).toFixed(6)),
        isEstimated: true,
      };
    };

    const getBusinessType = (cat?: string | null, packs: Array<{ pack: string }> = []): string => {
      const rawCat = String(cat ?? '');
      if (/restro[_ -]?caf[eé]/i.test(rawCat)) return 'RESTAURANT';
      if (/restro[_ -]?hotel/i.test(rawCat)) return 'RESTAURANT';
      if (packs.some(p => p.pack === 'CAFE') || /cafe|café|coffee|bakery|tea/i.test(rawCat)) return 'CAFE';
      if (packs.some(p => p.pack === 'RESTAURANT') || /restaurant|food|dining|eatery/i.test(rawCat)) return 'RESTAURANT';
      if (packs.some(p => p.pack === 'HOTEL') || isHotelStayCategory(rawCat) || /hotel|resort|lodge|homestay|stay/i.test(rawCat)) return 'HOTEL';
      if (packs.some(p => p.pack === 'CLINIC') || /clinic|doctor|hospital/i.test(rawCat)) return 'CLINIC';
      return 'RETAIL';
    };

    const allCandidateBizIds = Array.from(
      new Set([
        ...branches.map((b) => b.businessId),
        ...standalone.map((biz) => biz.id),
      ]),
    );
    const todayDateOnly = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const hotelProps = allCandidateBizIds.length
      ? await this.prisma.hotelProperty.findMany({
        where: { businessId: { in: allCandidateBizIds }, status: 'LIVE', listedOnMarketplace: true },
        select: {
          businessId: true,
          hourlyStayConfigs: {
            where: { enabled: true },
            select: { packHours: true, tariffRate: true },
          },
          rateDays: {
            where: { date: { gte: todayDateOnly } },
            orderBy: { basePrice: 'asc' },
            take: 1,
            select: { basePrice: true },
          },
        },
      })
      : [];

    const hotelStayIconsByBizId = new Map<string, Record<string, string>>();
    for (const prop of hotelProps) {
      const enabledHourly = (prop.hourlyStayConfigs || [])
        .map((c) => ({ packHours: Number(c.packHours || 3), tariffRate: Number(c.tariffRate || 0) }))
        .filter((c) => [3, 6, 12].includes(c.packHours) && c.tariffRate > 0)
        .sort((a, b) => a.packHours - b.packHours);
      const minHourly = [...enabledHourly].sort((a, b) => a.tariffRate - b.tariffRate)[0];
      const minFullDay = (prop.rateDays || [])
        .map((rd) => Number(rd.basePrice || 0))
        .filter((p) => p > 0)
        .sort((a, b) => a - b)[0];
      const existing = hotelStayIconsByBizId.get(prop.businessId);
      const existingTiers: Array<{ packHours: number; tariffRate: number }> = existing?.hourlyTiers
        ? (() => { try { return JSON.parse(existing.hourlyTiers); } catch { return []; } })()
        : [];
      const tierMap = new Map<number, number>();
      for (const t of existingTiers) tierMap.set(t.packHours, t.tariffRate);
      for (const t of enabledHourly) {
        const prev = tierMap.get(t.packHours);
        if (prev === undefined || t.tariffRate < prev) tierMap.set(t.packHours, Math.round(t.tariffRate));
      }
      const mergedTiers = Array.from(tierMap.entries())
        .map(([packHours, tariffRate]) => ({ packHours, tariffRate }))
        .sort((a, b) => a.packHours - b.packHours);
      const hasHourly = Boolean(mergedTiers.length > 0 || existing?.stayHourly === 'true');
      hotelStayIconsByBizId.set(prop.businessId, {
        stayFullDay: 'true',
        stayHourly: hasHourly ? 'true' : 'false',
        ...(mergedTiers.length > 0 ? { hourlyTiers: JSON.stringify(mergedTiers) } : {}),
        ...(minHourly
          ? {
            hourlyPackHours: String(minHourly.packHours),
            hourlyStartingPrice: String(Math.round(minHourly.tariffRate)),
          }
          : existing?.hourlyStartingPrice
            ? {
              hourlyPackHours: existing.hourlyPackHours || '3',
              hourlyStartingPrice: existing.hourlyStartingPrice,
            }
            : {}),
        ...(minFullDay
          ? { fullDayStartingPrice: String(Math.round(minFullDay)) }
          : existing?.fullDayStartingPrice
            ? { fullDayStartingPrice: existing.fullDayStartingPrice }
            : {}),
      });
    }

    const branchItems = branches.map(b => {
      const coords = resolveCoords(b.id, b.business.name, b.city, b.latitude, b.longitude);
      const bType = getBusinessType(b.business.category, b.business.industryPacks);
      const meta = (b.metadata && typeof b.metadata === 'object' ? b.metadata : {}) as Record<string, any>;
      const rawCoverPhotos = Array.isArray(meta.coverPhotos) ? meta.coverPhotos.filter(Boolean) : [];
      const fallbackHighlightPhotos = Array.isArray(meta.highlightPhotos) ? meta.highlightPhotos.filter(Boolean) : [];
      const coverPhotos = rawCoverPhotos.length > 0 ? rawCoverPhotos : fallbackHighlightPhotos;
      const coverUrl = coverPhotos.length > 0 ? coverPhotos[0] : (meta.coverPhoto || meta.coverUrl || null);
      const logoUrl = meta.logoUrl || null;
      const tagline = meta.tagline || null;
      const description = meta.description || null;
      const featuredQuote = meta.featuredQuote || null;
      const offerText = meta.offerText || null;
      const offerPrice = meta.offerPrice || null;
      const customTags = Array.isArray(meta.tags) && meta.tags.length > 0 ? meta.tags : [];
      const hours = nearbyOpeningHours(
        meta.openingHours,
        b.business.timezone,
        now,
        meta.openingHoursTimeFormat ?? meta.timeFormat,
      );

      return {
        id: b.id,
        branchId: b.id,
        businessId: b.businessId,
        businessName: b.business.name || b.name,
        branchName: b.name,
        category: b.business.category || bType,
        businessType: bType,
        address: [b.addressLine1, b.addressLine2, b.city, b.state, b.postalCode].filter(Boolean).join(', '),
        lane: b.addressLine2 || b.city || '',
        latitude: coords.lat,
        longitude: coords.lng,
        isEstimatedLocation: coords.isEstimated,
        phone: meta.phone || b.phone || null,
        coverUrl,
        coverPhotos,
        logoUrl,
        tagline,
        description,
        featuredQuote,
        offerText,
        offerPrice,
        openingHours: hours.label,
        openingHoursTimeFormat: hours.timeFormat,
        isOpen: hours.isOpen,
        vibeScore: 0,
        vibeTags: customTags,
        icons: {
          ...(meta.categoryIcon ? { categoryIcon: String(meta.categoryIcon) } : {}),
          ...(hotelStayIconsByBizId.has(b.businessId)
            ? hotelStayIconsByBizId.get(b.businessId)!
            : bType === 'HOTEL'
              ? { stayFullDay: 'true', stayHourly: 'false' }
              : {}),
        },
        ...(latitude === undefined || longitude === undefined ? {} : { distanceKm: this.distanceKm(latitude, longitude, coords.lat, coords.lng) }),
      };
    });

    const standaloneItems = standalone.map(biz => {
      const coords = resolveCoords(biz.id, biz.name, '', null, null);
      const bType = getBusinessType(biz.category, biz.industryPacks);
      return {
        id: biz.id,
        branchId: biz.id,
        businessId: biz.id,
        businessName: biz.name,
        branchName: 'Main',
        category: biz.category || bType,
        businessType: bType,
        address: '',
        lane: '',
        latitude: coords.lat,
        longitude: coords.lng,
        isEstimatedLocation: true,
        phone: null,
        coverUrl: null,
        coverPhotos: [],
        logoUrl: null,
        tagline: null,
        description: null,
        featuredQuote: null,
        offerText: null,
        offerPrice: null,
        openingHours: null,
        openingHoursTimeFormat: '12h',
        isOpen: null,
        vibeScore: 0,
        vibeTags: [],
        icons: hotelStayIconsByBizId.has(biz.id)
          ? hotelStayIconsByBizId.get(biz.id)!
          : bType === 'HOTEL'
            ? { stayFullDay: 'true', stayHourly: 'false' }
            : {},
        ...(latitude === undefined || longitude === undefined ? {} : { distanceKm: this.distanceKm(latitude, longitude, coords.lat, coords.lng) }),
      };
    });

    return { items: [...branchItems, ...standaloneItems] };
  }

  async circleFollowing(userId: string) {
    const follows = await this.prisma.customerCircleFollow.findMany({
      where: { followerId: userId, following: { isActive: true, deletedAt: null } },
      select: { followingId: true },
    });
    return { userIds: follows.map(({ followingId }) => followingId) };
  }

  async followCircleUsers(userId: string, userIds: string[]) {
    const users = await this.prisma.user.findMany({
      where: { id: { in: userIds, not: userId }, isActive: true, deletedAt: null },
      select: { id: true },
    });
    if (users.length) {
      await this.prisma.customerCircleFollow.createMany({
        data: users.map(({ id }) => ({ followerId: userId, followingId: id })),
        skipDuplicates: true,
      });
    }
    return this.circleFollowing(userId);
  }

  async circlePicks(userId: string, branchIds: string[]) {
    const { userIds } = await this.circleFollowing(userId);
    if (!userIds.length || !branchIds.length) return { branchIds: [] };
    const picks = await this.prisma.customerCirclePick.findMany({
      where: {
        userId: { in: userIds },
        branchId: { in: branchIds },
        branch: { isActive: true, deletedAt: null, business: { status: 'ACTIVE', deletedAt: null } },
      },
      select: { branchId: true },
      distinct: ['branchId'],
    });
    return { branchIds: picks.map(({ branchId }) => branchId) };
  }

  async getVibeOverview(businessId?: string) {
    // Load persisted vibe reviews from branch metadata in PostgreSQL
    let persistedReviews: any[] = [];
    try {
      const branches = await this.prisma.branch.findMany({
        where: {
          ...(businessId ? { businessId } : {}),
          deletedAt: null,
          business: { deletedAt: null, status: 'ACTIVE' },
          metadata: { path: ['vibeReviews'], not: Prisma.AnyNull },
        },
        select: { id: true, businessId: true, name: true, city: true, metadata: true, business: { select: { name: true, category: true } } },
        orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
        take: businessId ? 5 : 80,
      });
      for (const b of branches) {
        const meta = b.metadata && typeof b.metadata === 'object' ? (b.metadata as Record<string, any>) : {};
        if (Array.isArray(meta.vibeReviews)) {
          for (const rev of meta.vibeReviews) {
            persistedReviews.push({
              ...rev,
              businessId: b.businessId,
              branchId: b.id,
              branchName: b.name,
              businessName: b.business?.name,
              businessCategory: b.business?.category,
              city: b.city,
            });
          }
        }
      }
    } catch {
      // Fallback gracefully if branch metadata read fails
    }

    // Merge with in-memory reviews, deduplicating by id
    const seen = new Set(persistedReviews.map((r) => r.id));
    for (const r of this.customVibeReviews) {
      if ((!businessId || r.businessId === businessId) && !seen.has(r.id)) {
        persistedReviews.push(r);
        seen.add(r.id);
      }
    }

    const reviewTime = (review: { id?: string; createdAt?: string }) => {
      const date = Date.parse(review.createdAt ?? '');
      return Number.isFinite(date) ? date : Number(review.id?.match(/^vibe-(\d+)/)?.[1] ?? 0);
    };
    const allReviews = persistedReviews.sort((a, b) => reviewTime(b) - reviewTime(a));
    const totalReviews = allReviews.length;
    const positiveCount = allReviews.filter((r) => Number(r.rating) >= 4).length;
    const negativeCount = allReviews.filter((r) => Number(r.rating) < 4).length;
    const avg = (key: string) => {
      if (totalReviews === 0) return 0;
      const sum = allReviews.reduce((acc, r) => acc + Number(r.dimensionRatings?.[key] ?? r.rating ?? 5), 0);
      return Number((sum / totalReviews).toFixed(1));
    };
    const overallScore = totalReviews > 0
      ? Number((allReviews.reduce((acc, r) => acc + Number(r.rating || 5), 0) / totalReviews).toFixed(1))
      : 0;
    const recommendationRate = totalReviews > 0 ? Math.round((positiveCount / totalReviews) * 100) : 0;

    const tagCounts = new Map<string, number>();
    for (const review of allReviews) {
      if (Array.isArray(review.vibeTags)) {
        for (const tag of review.vibeTags) {
          const cleanTag = String(tag || '').trim();
          if (cleanTag) {
            tagCounts.set(cleanTag, (tagCounts.get(cleanTag) || 0) + 1);
          }
        }
      }
    }
    const popularVibeTags = Array.from(tagCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([tag, count]) => ({ tag, count }));

    const visibleReviews = businessId ? allReviews : allReviews.slice(0, 80);
    const reviewIds = visibleReviews.map((review) => review.id).filter((id): id is string => typeof id === 'string');
    const counts = reviewIds.length ? await this.countVibeInteractions(reviewIds) : null;
    return {
      overallScore,
      totalReviews,
      positiveCount,
      negativeCount,
      recommendationRate,
      breakdown: {
        ambience: avg('ambience'),
        service: avg('service'),
        cleanliness: avg('cleanliness'),
        value: avg('value'),
        musicNoise: totalReviews > 0 ? avg('musicNoise') : 0,
      },
      popularVibeTags,
      reviews: visibleReviews.map((review) => {
        const { userId: _authorId, ...publicReview } = review;
        return counts ? {
          ...publicReview,
          likeCount: counts.likes.get(review.id) ?? 0,
          commentCount: counts.comments.get(review.id) ?? 0,
        } : publicReview;
      }),
    };
  }

  private async countVibeInteractions(ids: string[]) {
    const [likes, comments] = await Promise.all([
      this.prisma.customerVibeReaction.groupBy({
        by: ['reviewId'], where: { reviewId: { in: ids }, liked: true, user: { deletedAt: null } },
        _count: { _all: true },
      }),
      this.prisma.customerVibeComment.groupBy({
        by: ['reviewId'], where: { reviewId: { in: ids }, user: { deletedAt: null } },
        _count: { _all: true },
      }),
    ]);
    return {
      likes: new Map(likes.map((row) => [row.reviewId, row._count._all])),
      comments: new Map(comments.map((row) => [row.reviewId, row._count._all])),
    };
  }

  private async requireVibeReview(reviewId: string) {
    if (reviewId.length > 120 || !reviewId.trim()) throw new NotFoundException('Vibe not found');
    const branch = await this.prisma.branch.findFirst({
      where: {
        deletedAt: null,
        business: { deletedAt: null, status: 'ACTIVE' },
        metadata: { path: ['vibeReviews'], array_contains: [{ id: reviewId }] },
      },
      select: { id: true },
    });
    if (!branch) throw new NotFoundException('Vibe not found');
  }

  getVibeReactions(userId: string) {
    return this.prisma.customerVibeReaction.findMany({
      where: { userId, OR: [{ liked: true }, { saved: true }] },
      select: { reviewId: true, liked: true, saved: true },
    });
  }

  async setVibeReaction(userId: string, reviewId: string, dto: { liked?: boolean; saved?: boolean }) {
    await this.requireVibeReview(reviewId);
    const update = {
      ...(typeof dto.liked === 'boolean' ? { liked: dto.liked } : {}),
      ...(typeof dto.saved === 'boolean' ? { saved: dto.saved } : {}),
    };
    await this.prisma.customerVibeReaction.upsert({
      where: { reviewId_userId: { reviewId, userId } },
      create: { reviewId, userId, ...update },
      update,
    });
    return {
      ...update, likeCount: await this.prisma.customerVibeReaction.count({
        where: { reviewId, liked: true, user: { deletedAt: null } },
      })
    };
  }

  async getVibeComments(reviewId: string) {
    await this.requireVibeReview(reviewId);
    const rows = await this.prisma.customerVibeComment.findMany({
      where: { reviewId, user: { deletedAt: null } },
      orderBy: { createdAt: 'desc' },
      take: 50,
      select: { id: true, body: true, createdAt: true, user: { select: { name: true, avatarKey: true } } },
    });
    return rows.map(({ user, ...row }) => ({ ...row, author: user.name, avatarUrl: user.avatarKey }));
  }

  async addVibeComment(userId: string, reviewId: string, body: string) {
    await this.requireVibeReview(reviewId);
    const { user, ...row } = await this.prisma.customerVibeComment.create({
      data: { id: uuidv7(), reviewId, userId, body },
      select: { id: true, body: true, createdAt: true, user: { select: { name: true, avatarKey: true } } },
    });
    const commentCount = await this.prisma.customerVibeComment.count({ where: { reviewId, user: { deletedAt: null } } });
    return { ...row, author: user.name, avatarUrl: user.avatarKey, commentCount };
  }

  async getMyVibeReviews(userId: string) {
    if (!userId) return { reviews: [] as Array<Record<string, unknown>> };
    const branches = await this.prisma.branch.findMany({
      where: { deletedAt: null, metadata: { path: ['vibeReviews'], array_contains: [{ userId }] } },
      select: { id: true, businessId: true, name: true, metadata: true, business: { select: { name: true } } },
    });
    const timestampMs = (rev: Record<string, unknown>): number => {
      if (typeof rev['createdAt'] === 'string' || rev['createdAt'] instanceof Date) {
        const parsed = new Date(rev['createdAt'] as string | Date).getTime();
        if (Number.isFinite(parsed)) return parsed;
      }
      const id = typeof rev['id'] === 'string' ? rev['id'] : '';
      const match = id.match(/^vibe-(\d+)/);
      return match ? Number(match[1]) : 0;
    };
    const reviews: Array<Record<string, unknown>> = [];
    const seen = new Set<string>();
    for (const b of branches) {
      const meta = this.jsonObject(b.metadata);
      const list = Array.isArray(meta['vibeReviews']) ? meta['vibeReviews'] : [];
      for (const item of list) {
        if (!item || typeof item !== 'object') continue;
        const rev = item as Record<string, unknown>;
        const id = rev['id'];
        if (rev['userId'] !== userId || typeof id !== 'string' || seen.has(id)) continue;
        seen.add(id);
        const ms = timestampMs(rev);
        const createdAt = typeof rev['createdAt'] === 'string'
          ? rev['createdAt']
          : ms > 0 && Number.isFinite(new Date(ms).getTime())
            ? new Date(ms).toISOString()
            : undefined;
        reviews.push({
          ...rev,
          businessId: rev['businessId'] || b.businessId,
          branchId: rev['branchId'] || b.id,
          branchName: rev['branchName'] || b.name,
          businessName: rev['businessName'] || b.business?.name || null,
          photos: Array.isArray(rev['photos']) ? rev['photos'].filter((p): p is string => typeof p === 'string' && p.length > 0) : [],
          ...(createdAt ? { createdAt } : {}),
        });
      }
    }
    reviews.sort((a, b) => timestampMs(b) - timestampMs(a) || String(b['id']).localeCompare(String(a['id'])));
    return { reviews };
  }

  async submitVibeReview(dto: SubmitVibeReviewDto, userId?: string) {
    const author = userId
      ? await this.prisma.user.findUnique({ where: { id: userId }, select: { name: true, avatarKey: true } })
      : null;
    const guestName = dto.guestName?.trim() || author?.name;

    let branch: { id: string; businessId: string } | null = null;
    try {
      if (dto.branchId) {
        branch = await this.prisma.branch.findFirst({
          where: { id: dto.branchId, ...(dto.businessId ? { businessId: dto.businessId } : {}), deletedAt: null },
          select: { id: true, businessId: true },
        });
      }
      if (!branch && dto.businessId) {
        branch = await this.prisma.branch.findFirst({
          where: { businessId: dto.businessId, deletedAt: null },
          orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
          select: { id: true, businessId: true },
        });
      }
    } catch { }

    if (userId && !branch) {
      throw new BadRequestException('Choose a valid place');
    }

    const resolvedBusinessId = branch?.businessId || dto.businessId;
    const id = `vibe-${Date.now()}-${uuidv7()}`;
    const newReview = {
      id,
      ...(userId ? { userId } : {}),
      businessId: resolvedBusinessId,
      guestName: guestName || 'Verified Guest',
      guestAvatar: author?.avatarKey ?? '',
      createdAt: new Date().toISOString(),
      rating: dto.rating,
      vibeScore: Number(dto.rating.toFixed(1)),
      date: 'Just now',
      stayDetails: dto.stayDetails || 'Verified Customer Visit',
      verified: true,
      sentiment: dto.rating >= 4 ? 'POSITIVE' : 'NEGATIVE',
      vibeTags: dto.vibeTags && dto.vibeTags.length ? dto.vibeTags : ['✨ Cozy Aesthetics'],
      dimensionRatings: {
        ambience: dto.dimensionRatings?.ambience ?? dto.rating,
        service: dto.dimensionRatings?.service ?? dto.rating,
        cleanliness: dto.dimensionRatings?.cleanliness ?? dto.rating,
        value: dto.dimensionRatings?.value ?? dto.rating,
      },
      comment: dto.comment?.trim() ?? '',
      photos: dto.image ? [await saveMediaImage(dto.image, 'vibes')] : [],
      reply: null,
      repliedAt: null,
      repliedBy: null,
    };

    try {
      if (branch) {
        const branchId = branch.id;
        await this.prisma.$transaction(async (tx) => {
          const [row] = await tx.$queryRaw<Array<{ metadata: Prisma.JsonValue | null }>>`
            SELECT metadata FROM branches WHERE id = ${branchId}::uuid FOR UPDATE
          `;
          const meta = this.jsonObject(row?.metadata ?? null);
          const existing = Array.isArray(meta['vibeReviews']) ? meta['vibeReviews'] : [];
          await tx.branch.update({
            where: { id: branchId },
            data: { metadata: { ...meta, vibeReviews: [newReview, ...existing].slice(0, 200) } as Prisma.InputJsonValue },
          });
          if (!userId) return;
          const pick = { userId, branchId };
          if (dto.rating >= 4) {
            await tx.customerCirclePick.upsert({ where: { userId_branchId: pick }, create: pick, update: {} });
          } else {
            await tx.customerCirclePick.deleteMany({ where: pick });
          }
        });
      }
    } catch (error) {
      if (userId) throw error;
    }

    this.customVibeReviews.unshift(newReview);
    return { success: true, review: newReview };
  }

  async replyVibeReview(id: string, replyText: string, senderName?: string) {
    const rev = this.customVibeReviews.find(r => r.id === id);
    if (rev) {
      rev.reply = replyText;
      rev.repliedAt = 'Just now';
      rev.repliedBy = senderName || 'Management';
    }
    try {
      const branches = await this.prisma.branch.findMany({
        where: { deletedAt: null },
        select: { id: true, metadata: true },
        take: 30,
      });
      for (const b of branches) {
        const meta = b.metadata && typeof b.metadata === 'object' ? { ...(b.metadata as Record<string, any>) } : {};
        if (Array.isArray(meta.vibeReviews)) {
          const idx = meta.vibeReviews.findIndex((r: any) => r.id === id);
          if (idx >= 0) {
            meta.vibeReviews[idx] = {
              ...meta.vibeReviews[idx],
              reply: replyText,
              repliedAt: 'Just now',
              repliedBy: senderName || 'Management',
            };
            await this.prisma.branch.update({
              where: { id: b.id },
              data: { metadata: meta as Prisma.InputJsonValue },
            });
            break;
          }
        }
      }
    } catch { }
    if (rev) return { success: true, review: rev };
    return { success: true, reply: replyText, repliedAt: 'Just now', repliedBy: senderName || 'Management' };
  }

  reportVibeReview(id: string, reason?: string) {
    return { success: true, reportedId: id, reason: reason || 'Flagged for moderation' };
  }

  async getLoyaltyFrequencyAnalytics(businessId?: string, timeRange?: string) {
    if (!businessId) throw new DomainException(ErrorCode.AUTH_FORBIDDEN, 'A business session is required', HttpStatus.FORBIDDEN);
    return loadLoyaltyAnalytics(this.prisma, businessId, timeRange);
  }

  async rewardsSummary(userId: string, query: CustomerPageDto) {
    const [page, rewards] = await Promise.all([
      this.pointsHistory(userId, query),
      this.getCustomerRewardsList(userId),
    ]);
    return { rewards, points: page.items, pointsCursor: page.nextCursor, updatedAt: new Date().toISOString() };
  }

  async getCustomerRewardsList(userId: string, wallets?: any[], businesses?: any[]) {
    let resolvedWallets = wallets;
    if (!resolvedWallets) {
      resolvedWallets = await this.prisma.loyaltyWallet.findMany({
        where: { customerId: userId },
        take: 50,
      });
    }

    let resolvedBusinesses = businesses;
    if (!resolvedBusinesses || !resolvedBusinesses.length) {
      const bizIds = resolvedWallets.map((w: any) => w.businessId);
      if (bizIds.length) {
        resolvedBusinesses = await this.prisma.business.findMany({
          where: { id: { in: bizIds }, status: 'ACTIVE', deletedAt: null },
          select: { id: true, name: true, category: true },
        });
      } else {
        resolvedBusinesses = await this.prisma.business.findMany({
          where: { status: 'ACTIVE', deletedAt: null },
          take: 5,
          select: { id: true, name: true, category: true },
        });
      }
    }

    const bizIdsForPrograms = Array.from(new Set(resolvedBusinesses.map((b: any) => b.id)));
    const programs = bizIdsForPrograms.length
      ? await this.prisma.loyaltyProgram.findMany({
        where: { businessId: { in: bizIdsForPrograms }, isActive: true },
      })
      : [];
    const programByBizId = new Map(programs.map((p) => [p.businessId, p]));
    const walletByBizId = new Map(resolvedWallets.map((w: any) => [w.businessId, w]));

    const rewards: Array<{
      id: string;
      businessName: string;
      title: string;
      status: 'unlocked' | 'locked';
      code?: string | undefined;
      expiresAt: string;
      updatedAt: string;
    }> = [];

    const stampBusinessIds = programs.filter((p) => this.parseLoyaltyConfig(p.config).stampCard?.enabled).map((p) => p.businessId);
    const visitsByBusiness = new Map<string, number>();
    if (stampBusinessIds.length) {
      const [sales, checkins] = await Promise.all([
        this.prisma.salesDocument.findMany({ where: { customerId: userId, businessId: { in: stampBusinessIds }, status: { in: ['FINALIZED', 'PARTIALLY_PAID', 'PAID'] } }, select: { businessId: true } }),
        this.prisma.auditLog.findMany({ where: { actorId: userId, businessId: { in: stampBusinessIds }, action: 'customer.checkin' }, select: { businessId: true } }),
      ]);
      for (const visit of [...sales, ...checkins]) if (visit.businessId) visitsByBusiness.set(visit.businessId, (visitsByBusiness.get(visit.businessId) ?? 0) + 1);
    }
    const now = new Date();
    const expiry = new Date(now.getTime() + 30 * 86400000).toISOString();

    for (const biz of resolvedBusinesses) {
      const prog = programByBizId.get(biz.id);
      const cfg = this.parseLoyaltyConfig(prog?.config);
      const wallet = walletByBizId.get(biz.id);
      const balance = wallet?.pointsBalance || 0;

      if (cfg.rewards.length > 0) {
        for (const r of cfg.rewards) {
          const unlocked = balance >= r.points;
          rewards.push({
            id: `${biz.id.slice(0, 8)}-${r.id}`,
            businessName: biz.name,
            title: r.points > 0 ? `${r.title} (${r.points} pts)` : r.title,
            status: unlocked ? 'unlocked' : 'locked',
            expiresAt: expiry,
            updatedAt: now.toISOString(),
          });
        }
      }

      if (cfg.stampCard?.enabled && cfg.stampCard.reward) {
        const stampsTarget = cfg.stampCard.stampsRequired;
        rewards.push({
          id: `${biz.id.slice(0, 8)}-stamp`,
          businessName: biz.name,
          title: `Stamp Reward (${stampsTarget} stamps): ${cfg.stampCard.reward}`,
          status: (visitsByBusiness.get(biz.id) ?? 0) >= stampsTarget ? 'unlocked' : 'locked',
          expiresAt: expiry,
          updatedAt: now.toISOString(),
        });
      }
    }


    return rewards;
  }

  async getCustomerDigitalBills(userId: string) {
    const [salesDocs, checkins] = await Promise.all([
      this.prisma.salesDocument.findMany({
        where: { customerId: userId, status: { in: ['FINALIZED', 'PARTIALLY_PAID', 'PAID'] } },
        orderBy: { createdAt: 'desc' },
        take: 50,
        include: {
          lines: {
            select: { variantId: true, qty: true, unitPrice: true, lineTotal: true },
          },
        },
      }),
      this.prisma.auditLog.findMany({
        where: { actorId: userId, action: 'customer.checkin' },
        orderBy: { createdAt: 'desc' },
        take: 50,
        select: { id: true, businessId: true, createdAt: true },
      }),
    ]);

    const variantIds = Array.from(
      new Set(salesDocs.flatMap((s) => s.lines.map((l) => l.variantId)).filter(Boolean)),
    );
    const bizIds = Array.from(
      new Set([
        ...salesDocs.map((s) => s.businessId),
        ...checkins.map((c) => c.businessId).filter(Boolean) as string[],
      ]),
    );
    const [businesses, variants] = await Promise.all([
      bizIds.length
        ? this.prisma.business.findMany({
          where: { id: { in: bizIds } },
          select: { id: true, name: true, category: true },
        })
        : Promise.resolve([]),
      variantIds.length
        ? this.prisma.itemVariant.findMany({
          where: { id: { in: variantIds } },
          select: { id: true, sku: true, item: { select: { name: true } } },
        })
        : Promise.resolve([]),
    ]);
    const bizById = new Map(businesses.map((b) => [b.id, b]));
    const variantNameById = new Map(
      variants.map((v) => [v.id, v.item?.name || v.sku || 'Item']),
    );

    const bills = salesDocs.map((s) => {
      const biz = bizById.get(s.businessId);
      const taxTotal = Number(s.cgst || 0) + Number(s.sgst || 0) + Number(s.igst || 0) + Number(s.cess || 0);
      return {
        id: s.id,
        docNo: s.docNo || `BILL-${s.id.slice(0, 6).toUpperCase()}`,
        businessId: s.businessId,
        businessName: biz?.name ?? 'Partner Store',
        category: biz?.category ?? 'BUSINESS',
        status: s.status,
        taxableTotal: Number(s.taxableTotal || 0),
        taxTotal,
        grandTotal: Number(s.grandTotal || 0),
        createdAt: s.createdAt.toISOString(),
        items: s.lines.map((l) => ({
          name: variantNameById.get(l.variantId) || 'Item',
          qty: Number(l.qty || 1),
          unitPrice: Number(l.unitPrice || 0),
          lineTotal: Number(l.lineTotal || 0),
        })),
      };
    });

    const visits = [
      ...bills.map((b) => ({
        id: b.id,
        businessName: b.businessName,
        docNo: b.docNo,
        grandTotal: b.grandTotal,
        createdAt: b.createdAt,
        type: 'BILL',
        items: b.items,
      })),
      ...checkins.map((c) => ({
        id: c.id,
        businessName: (c.businessId && bizById.get(c.businessId)?.name) ?? 'Partner Store',
        docNo: 'QR Check-in',
        grandTotal: 0,
        createdAt: c.createdAt.toISOString(),
        type: 'CHECKIN',
        items: [],
      })),
    ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return {
      totalBills: bills.length,
      totalVisits: visits.length,
      bills,
      visits,
    };
  }

  async historySummary(userId: string, query: CustomerPageDto) {
    const key = `customer:${userId}:history:v2:${query.business ?? 'all'}:${query.cursor ?? 'first'}:${query.limit}`;
    return this.cache.wrap(key, 30, async () => {
      const [visits, loyalty] = await Promise.all([this.checkInHistory(userId, query, false), this.loyaltyHistory(userId, query, false)]);
      return {
        visits: visits.items, loyalty: loyalty.items, visitsCursor: visits.nextCursor, loyaltyCursor: loyalty.nextCursor,
        updatedAt: new Date().toISOString()
      };
    });
  }

  async checkInHistory(userId: string, query: CustomerPageDto, useCache = true) {
    const key = `customer:${userId}:checkins:v2:${query.business ?? 'all'}:${query.cursor ?? 'first'}:${query.limit}`;
    const fetcher = async () => {
      const rows = await this.prisma.auditLog.findMany({
        where: { actorId: userId, action: 'customer.checkin', ...(query.business ? { businessId: query.business } : {}) },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: query.limit + 1,
        ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
        select: { id: true, businessId: true, after: true, createdAt: true },
      });
      const page = rows.slice(0, query.limit);
      const afterValues = page.map((row) => this.jsonObject(row.after));
      const branchIds = afterValues.map((value) => value.branchId).filter((id): id is string => typeof id === 'string');
      const [businesses, branches] = await Promise.all([
        this.businessNames(page.map((row) => row.businessId).filter((id): id is string => id !== null)),
        branchIds.length ? this.prisma.branch.findMany({ where: { id: { in: branchIds } }, select: { id: true, name: true } }) : [],
      ]);
      const branchNames = new Map(branches.map((branch) => [branch.id, branch.name]));
      return {
        items: page.map((row, index) => ({
          id: row.id, businessName: businesses.get(row.businessId ?? '') ?? 'Business',
          branchName: branchNames.get(String(afterValues[index]?.branchId)) ?? 'Branch', occurredAt: row.createdAt.toISOString(),
          summary: 'Check-in recorded', status: 'completed'
        })), nextCursor: rows.length > query.limit ? page.at(-1)!.id : null
      };
    };
    return useCache ? this.cache.wrap(key, 30, fetcher) : fetcher();
  }

  async loyaltyHistory(userId: string, query: CustomerPageDto, useCache = true) {
    const key = `customer:${userId}:loyalty:v2:${query.business ?? 'all'}:${query.cursor ?? 'first'}:${query.limit}`;
    const fetcher = async () => {
      const wallets = await this.prisma.loyaltyWallet.findMany({
        where: { customerId: userId, ...(query.business ? { businessId: query.business } : {}) }, select: { id: true, businessId: true },
      });
      if (!wallets.length) return { items: [], nextCursor: null };
      const rows = await this.prisma.loyaltyTransaction.findMany({
        where: { walletId: { in: wallets.map((wallet) => wallet.id) } }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: query.limit + 1, ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
        select: { id: true, businessId: true, type: true, points: true, createdAt: true },
      });
      const page = rows.slice(0, query.limit);
      const businesses = await this.businessNames(page.map((row) => row.businessId));
      return {
        items: page.map((row) => ({
          id: row.id, businessName: businesses.get(row.businessId) ?? 'Business',
          occurredAt: row.createdAt.toISOString(), status: 'approved', requestedPoints: Math.abs(row.points),
          approvedPoints: row.type === 'EARN' ? row.points : -Math.abs(row.points), stamps: 0
        })),
        nextCursor: rows.length > query.limit ? page.at(-1)!.id : null
      };
    };
    return useCache ? this.cache.wrap(key, 30, fetcher) : fetcher();
  }

  async pointsHistory(userId: string, query: CustomerPageDto) {
    const result = await this.loyaltyHistory(userId, query);
    return {
      items: result.items.map((item) => ({
        id: item.id, businessName: item.businessName, delta: item.approvedPoints,
        reason: item.approvedPoints >= 0 ? 'Points earned' : 'Points redeemed', occurredAt: item.occurredAt
      })), nextCursor: result.nextCursor
    };
  }

  async listOrders(userId: string, afterId?: string) {
    const orders = await this.ordersRepository.findOrdersForCustomer(userId, 50, afterId);
    if (!orders.length) return [];
    const [names, branches] = await Promise.all([
      this.businessNames(orders.map((o) => o.businessId)),
      this.prisma.branch.findMany({
        where: { id: { in: [...new Set(orders.map((order) => order.branchId))] } },
        select: { id: true, metadata: true },
      }),
    ]);
    const branchPhotos = new Map(branches.map((branch) => {
      const metadata = this.jsonObject(branch.metadata);
      const photos = Array.isArray(metadata.coverPhotos) ? metadata.coverPhotos : [];
      const url = [...photos, metadata.coverPhoto, metadata.coverUrl].find((value) => typeof value === 'string' && value.trim());
      return [branch.id, url] as const;
    }));
    return orders.map((order) => {
      const kitchenStatuses = order.lines.map((line) => line.kitchenStatus).filter(Boolean);
      const effectiveStatus = order.status === 'CANCELLED'
        ? 'CANCELLED'
        : kitchenStatuses.includes('READY')
          ? 'READY'
          : kitchenStatuses.includes('PREPARING')
            ? 'PREPARING'
            : kitchenStatuses.length && kitchenStatuses.every((value) => value === 'SERVED')
              ? 'SERVED'
              : order.status;
      return {
        id: order.id,
        orderNumber: order.docNo ?? order.id,
        businessId: order.businessId,
        branchId: order.branchId,
        imageUrl: branchPhotos.get(order.branchId) ?? null,
        businessName: names.get(order.businessId) ?? 'Café / Restaurant',
        tableNumber: order.diningTableId ?? '',
        status: effectiveStatus,
        grandTotal: Number(order.grandTotal || 0),
        createdAt: order.createdAt.toISOString(),
        items: order.lines.map((l) => ({
          name: l.variant?.name ?? 'Item',
          qty: Number(l.qty || 1),
          total: Number(l.lineTotal || 0),
        })),
      };
    });
  }

  async cancelOrder(userId: string, id: string, _reason?: string) {
    const order = await this.ordersRepository.findOrderForCancel(userId, id);
    if (!order) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Order not found', HttpStatus.NOT_FOUND);
    if (order.status === 'CANCELLED') {
      return { cancelled: true, id: order.id, status: 'CANCELLED' };
    }
    if (['PAID', 'FINALIZED', 'VOID'].includes(order.status)) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Completed or paid orders cannot be cancelled', HttpStatus.BAD_REQUEST);
    }
    await this.ordersRepository.markOrderCancelled(order.id);
    await this.cache.delPattern(`customer:${userId}:*`);
    return { cancelled: true, id: order.id, status: 'CANCELLED' };
  }

  async order(userId: string, id: string) {
    const order = await this.ordersRepository.findOrderDetail(userId, id);
    if (!order) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Order not found', HttpStatus.NOT_FOUND);
    const kitchenStatuses = order.lines.map((line) => line.kitchenStatus).filter(Boolean);
    const status = kitchenStatuses.includes('READY') ? 'READY'
      : kitchenStatuses.includes('PREPARING') ? 'PREPARING'
        : kitchenStatuses.length && kitchenStatuses.every((value) => value === 'SERVED') ? 'SERVED'
          : order.status;
    return {
      id: order.id, orderNumber: order.docNo ?? order.id, tableNumber: order.diningTableId ?? '', status,
      version: order.version, subtotal: order.subtotal, tax: order.grandTotal.minus(order.subtotal), grandTotal: order.grandTotal,
      createdAt: order.createdAt.toISOString()
    };
  }

  async registerDevice(userId: string, dto: RegisterPushDeviceDto) {
    const platform = dto.platform.toLowerCase() === 'ios' ? ClientPlatform.IOS : ClientPlatform.ANDROID;
    return this.prisma.device.upsert({
      where: { fcmToken: dto.token },
      create: { id: uuidv7(), userId, deviceId: `push:${dto.token.slice(0, 32)}`, platform, fcmToken: dto.token },
      update: { userId, platform, lastSeenAt: new Date() },
      select: { id: true },
    });
  }

  async generateReview(dto: GenerateReviewDto) {
    const business = await this.prisma.business.findFirst({ where: { id: dto.businessId, status: 'ACTIVE', deletedAt: null }, select: { id: true, name: true } });
    if (!business) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Business not found', HttpStatus.NOT_FOUND);
    const tone = dto.rating >= 4 ? 'excellent' : dto.rating === 3 ? 'good' : 'helpful';
    return {
      generationId: uuidv7(), business: { id: business.id, name: business.name, googleReviewUrl: null }, rating: dto.rating,
      suggestions: [
        { id: uuidv7(), text: `I had an ${tone} experience at ${business.name}.` },
        { id: uuidv7(), text: `${business.name} provided friendly and attentive service.` },
        { id: uuidv7(), text: `Thank you ${business.name} for listening to customer feedback.` },
      ],
    };
  }

  async checkIn(userId: string, dto: SubmitCheckInDto) {
    const branch = await this.prisma.branch.findFirst({
      where: { id: dto.branchId, businessId: dto.businessId, isActive: true, deletedAt: null, business: { status: 'ACTIVE', deletedAt: null } },
      include: { business: true },
    });
    if (!branch) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Business branch not found', HttpStatus.NOT_FOUND);
    const qr = await this.prisma.$queryRaw<Array<{ branch_id: string }>>`
      SELECT branch_id FROM branch_loyalty_credentials
      WHERE business_id=${dto.businessId}::uuid AND branch_id=${dto.branchId}::uuid
        AND token_hash=${createHash('sha256').update(dto.token).digest('hex')}`;
    if (!qr[0]) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Invalid branch check-in QR code', HttpStatus.BAD_REQUEST);
    const checkInId = uuidv7();
    const occurredAt = new Date();

    // 1. Check Redis for visit check-in deduplication (1 visit reward per business per day)
    const todayStr = occurredAt.toISOString().slice(0, 10);
    const visitKey = `loyalty:visit:${userId}:${branch.businessId}:${todayStr}`;
    const alreadyVisitedToday = await this.cache.get<boolean>(visitKey);

    // 2. Fetch business Loyalty Program
    const program = await this.prisma.loyaltyProgram.findUnique({
      where: { businessId: branch.businessId },
    });

    // 3. Loyalty point calculation
    const earnRate = program?.isActive ? Number(program.earnPointsPerRupee) : 0;
    const spendPoints = dto.billAmount && dto.billAmount > 0 ? Math.floor(dto.billAmount * earnRate) : 0;
    const config = program?.config && typeof program.config === 'object' && !Array.isArray(program.config) ? program.config as Record<string, unknown> : {};
    const configuredVisitPoints = Number(config.visitBonusPoints ?? 0);
    const visitPoints = !program?.isActive || alreadyVisitedToday ? 0 : Math.max(0, Math.floor(configuredVisitPoints));
    const totalPointsEarned = spendPoints + visitPoints;

    // 4. Update or Upsert customer LoyaltyWallet and create LoyaltyTransaction
    let wallet = await this.prisma.loyaltyWallet.findUnique({
      where: { businessId_customerId: { businessId: branch.businessId, customerId: userId } },
    });

    if (totalPointsEarned > 0) {
      if (!wallet) {
        wallet = await this.prisma.loyaltyWallet.create({
          data: {
            id: uuidv7(),
            businessId: branch.businessId,
            customerId: userId,
            pointsBalance: totalPointsEarned,
            lifetimeEarned: totalPointsEarned,
            lifetimeRedeemed: 0,
            version: 1,
          },
        });
      } else {
        wallet = await this.prisma.loyaltyWallet.update({
          where: { id: wallet.id },
          data: {
            pointsBalance: { increment: totalPointsEarned },
            lifetimeEarned: { increment: totalPointsEarned },
            version: { increment: 1 },
          },
        });
      }

      const redemptionVal = program?.redemptionValuePerPoint
        ? new Prisma.Decimal(totalPointsEarned).mul(program.redemptionValuePerPoint)
        : new Prisma.Decimal(totalPointsEarned * 0.25);

      await this.prisma.loyaltyTransaction.create({
        data: {
          id: uuidv7(),
          businessId: branch.businessId,
          walletId: wallet.id,
          type: 'EARN',
          points: totalPointsEarned,
          balanceAfter: wallet.pointsBalance,
          monetaryValue: redemptionVal,
          sourceType: dto.billAmount ? 'RESTAURANT_BILL' : 'QR_CHECKIN',
          sourceId: checkInId,
          idempotencyKey: `checkin:${checkInId}:earn`,
          ...(program?.pointsValidityDays ? { expiresAt: new Date(Date.now() + program.pointsValidityDays * 86400000) } : {}),
        },
      });

      // Mark visit in Redis for today (24 hr TTL)
      await this.cache.set(visitKey, true, 86400);

      // Fast Redis cache for wallet points + invalidate cached dashboard
      await this.cache.set(`customer:${userId}:wallet:${branch.businessId}`, wallet.pointsBalance, 3600);
      await this.cache.delPattern(`customer:${userId}:*`);
    }

    await this.prisma.auditLog.create({
      data: {
        id: uuidv7(), businessId: branch.businessId, actorId: userId, action: 'customer.checkin', entityType: 'checkin',
        entityId: checkInId, requestId: uuidv7(), after: {
          branchId: branch.id,
          tokenAccepted: true,
          pointsEarned: totalPointsEarned,
          occurredAt: occurredAt.toISOString(),
        },
      }
    });

    // Invalidate customer caches so wallet and dashboard update immediately
    await this.cache.delPattern(`customer:${userId}:*`);

    const pointsBalance = wallet?.pointsBalance ?? 0;
    const message = totalPointsEarned > 0
      ? `🎉 Check-in verified! +${totalPointsEarned} points credited to your wallet.`
      : `Welcome to ${branch.business.name}! You have already claimed today's visit bonus.`;

    return {
      checkInId,
      businessId: branch.businessId,
      businessName: branch.business.name,
      branchName: branch.name,
      message,
      pointsEarned: totalPointsEarned,
      totalPoints: pointsBalance,
      stampsEarned: 1,
      rewardTitle: program?.name ?? 'Loyalty Rewards Program',
      approvalPending: false,
      occurredAt: occurredAt.toISOString(),
    };
  }

  async getNotifications(phone?: string) {
    try {
      let query = `
        SELECT id, title, message as "body", 
               CASE 
                 WHEN type LIKE '%REWARD%' OR type LIKE '%PAYMENT%' THEN 'reward'
                 WHEN type LIKE '%OFFER%' THEN 'offer'
                 WHEN type LIKE '%SYSTEM%' THEN 'system'
                 ELSE 'visit'
               END as type,
               created_at as "createdAt",
               is_read as "isRead",
               '/activity/orders' as "deepLink"
        FROM customer_notifications
      `;
      const cleanPhone = (phone || '').replace(/\D/g, '').slice(-10);
      if (!cleanPhone || cleanPhone.length !== 10) return { items: [] };
      query += ` WHERE RIGHT(regexp_replace(customer_phone, '[^0-9]', '', 'g'), 10) = $1 ORDER BY created_at DESC LIMIT 100`;
      const rows = await this.prisma.$queryRawUnsafe<any[]>(query, cleanPhone);
      return { items: rows };
    } catch {
      return { items: [] };
    }
  }

  async listKiranaDirectory() {
    try {
      const query = `
        SELECT 
          b.id,
          b.name,
          b.slug,
          b.category,
          COALESCE(br.address_line_1, 'Patia, Bhubaneswar') as address,
          COALESCE(br.city, 'Bhubaneswar') as city,
          COALESCE(br.phone, '+91 98711 99887') as phone,
          COALESCE(br.name, 'Main Branch') as "branchName",
          4.8 as rating,
          186 as "reviewsCount",
          1.2 as "distanceKm",
          'Open till 10:00 PM' as "openTiming",
          true as "isOpen",
          'https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=800&q=80' as "coverUrl",
          'UP TO 25% OFF DAILY ESSENTIALS' as "offerBadge",
          'Earn 10 coins per ₹100 • Instant Counter & Home Delivery' as "loyaltyPerk",
          (SELECT COUNT(*) FROM items i WHERE i.business_id = b.id AND i.is_active = true)::int as "totalItems"
        FROM businesses b
        LEFT JOIN branches br ON b.id = br.business_id AND br.is_primary = true
        WHERE b.category = 'KIRANA' AND b.status = 'ACTIVE'
        ORDER BY b.created_at ASC
      `;
      const rows = await this.prisma.$queryRawUnsafe<any[]>(query);
      return rows.map((r) => ({
        id: r.id,
        name: r.name,
        slug: r.slug,
        category: 'Kirana & Supermarket',
        tagline: 'Daily Groceries, Staples & FMCG',
        area: `${r.address}, ${r.city}`,
        city: r.city,
        address: `${r.address}, ${r.city}`,
        phone: r.phone,
        branchName: r.branchName,
        rating: Number(r.rating) || 4.8,
        reviewsCount: Number(r.reviewsCount) || 186,
        distanceKm: Number(r.distanceKm) || 1.2,
        openTiming: r.openTiming,
        isOpen: r.isOpen,
        coverUrl: r.coverUrl,
        tags: ['Groceries & Staples', 'Snacks & Biscuits', 'Dairy & Eggs', 'Household & Personal Care'],
        offerBadge: r.offerBadge,
        loyaltyPerk: r.loyaltyPerk,
        totalItems: Number(r.totalItems) || 0,
      }));
    } catch (e) {
      console.error('Failed to list Kirana directory:', e);
      return [];
    }
  }

  async listKiranaProducts(businessId?: string) {
    try {
      const where: Prisma.ItemWhereInput = {
        isActive: true,
      };
      if (businessId && businessId !== 'all') {
        where.businessId = businessId;
      } else {
        const firstKirana = await this.prisma.business.findFirst({
          where: { category: 'KIRANA', status: 'ACTIVE' },
          select: { id: true },
        });
        if (firstKirana) {
          where.businessId = firstKirana.id;
        }
      }

      let items = await this.prisma.item.findMany({
        where,
        select: {
          id: true,
          businessId: true,
          name: true,
          brand: true,
          mrp: true,
          baseUnit: {
            select: { name: true, code: true },
          },
          category: {
            select: { name: true },
          },
          shortName: true,
        },
        take: 200,
        orderBy: { name: 'asc' },
      });

      // If specific businessId has no products, fallback to all active Kirana store products
      if (items.length === 0 && businessId) {
        items = await this.prisma.item.findMany({
          where: {
            isActive: true,
            business: { category: 'KIRANA' },
          },
          select: {
            id: true,
            businessId: true,
            name: true,
            brand: true,
            mrp: true,
            baseUnit: {
              select: { name: true, code: true },
            },
            category: {
              select: { name: true },
            },
            shortName: true,
          },
          take: 200,
          orderBy: { name: 'asc' },
        });
      }

      return items.map((i) => ({
        id: i.id,
        businessId: i.businessId,
        name: i.name,
        brand: i.brand || 'Quality Brand',
        category: i.category?.name || 'Grocery & Staples',
        packSize: i.shortName || '1 Unit',
        mrp: Number(i.mrp) || 0,
        sellingPrice: Number(i.mrp) || 0,
        unit: i.baseUnit?.code || 'PCS',
        inStock: true,
      }));
    } catch (e) {
      console.error('Failed to list Kirana products:', e);
      return [];
    }
  }

  async addKiranaProduct(dto: {
    businessId?: string;
    name: string;
    category?: string;
    subcategory?: string;
    brand?: string;
    sku?: string;
    barcode?: string;
    unitType?: string;
    packSize?: string;
    purchasePrice?: number;
    sellingPrice?: number;
    mrp?: number;
    stock?: number;
    expiryDate?: string;
    status?: string;
    description?: string;
  }) {
    try {
      let businessId = dto.businessId;
      if (!businessId || businessId === 'kirana-biz-1' || businessId === 'all') {
        const firstKirana = await this.prisma.business.findFirst({
          where: { category: 'KIRANA', status: 'ACTIVE' },
          select: { id: true },
        });
        businessId = firstKirana?.id || '01a183fb-9b37-7076-8714-677ac15e9a92';
      }

      // 1. Resolve or create Unit
      const unitCode = (dto.unitType || 'PCS').trim().toUpperCase();
      let baseUnit = await this.prisma.unit.findFirst({
        where: {
          businessId,
          code: { equals: unitCode, mode: 'insensitive' },
        },
      });
      if (!baseUnit) {
        baseUnit = await this.prisma.unit.findFirst({
          where: { businessId },
        });
      }
      if (!baseUnit) {
        baseUnit = await this.prisma.unit.create({
          data: {
            id: uuidv7(),
            businessId,
            name: dto.unitType || 'Pieces',
            code: unitCode,
            decimalPlaces: 0,
          },
        });
      }

      // 2. Resolve or create Category
      let categoryId: string | null = null;
      if (dto.category) {
        let cat = await this.prisma.itemCategory.findFirst({
          where: {
            businessId,
            name: { equals: dto.category.trim(), mode: 'insensitive' },
          },
        });
        if (!cat) {
          cat = await this.prisma.itemCategory.create({
            data: {
              id: uuidv7(),
              businessId,
              name: dto.category.trim(),
              isActive: true,
            },
          });
        }
        categoryId = cat.id;
      }

      // 3. Create Item & Variant
      const itemId = uuidv7();
      const variantId = uuidv7();
      const sku = dto.sku?.trim() || `SKU-${Date.now().toString().slice(-6)}`;
      const mrpVal = dto.mrp ? Number(dto.mrp) : (dto.sellingPrice ? Number(dto.sellingPrice) : null);
      const sellingPriceVal = dto.sellingPrice ? Number(dto.sellingPrice) : mrpVal;

      const item = await this.prisma.item.create({
        data: {
          id: itemId,
          businessId,
          name: dto.name.trim(),
          brand: dto.brand?.trim() || null,
          shortName: dto.packSize?.trim() || null,
          kind: 'GOODS',
          baseUnitId: baseUnit.id,
          categoryId,
          mrp: mrpVal ? new Prisma.Decimal(mrpVal) : null,
          tracksStock: true,
          isActive: dto.status !== 'Inactive',
          variants: {
            create: {
              id: variantId,
              businessId,
              name: 'Standard',
              sku,
              barcode: dto.barcode?.trim() || null,
            },
          },
        },
      });

      // 4. Default Price List Item if price exists
      if (sellingPriceVal) {
        let defaultPriceList = await this.prisma.priceList.findFirst({
          where: { businessId, isDefault: true },
        });
        if (!defaultPriceList) {
          defaultPriceList = await this.prisma.priceList.create({
            data: {
              id: uuidv7(),
              businessId,
              name: 'Standard Retail Prices',
              isDefault: true,
              isActive: true,
            },
          });
        }
        await this.prisma.priceListItem.create({
          data: {
            id: uuidv7(),
            businessId,
            priceListId: defaultPriceList.id,
            variantId,
            unitId: baseUnit.id,
            price: new Prisma.Decimal(sellingPriceVal),
            validFrom: new Date(),
          },
        });
      }

      return {
        success: true,
        item: {
          id: item.id,
          businessId: item.businessId,
          name: item.name,
          brand: item.brand || 'Quality Brand',
          category: dto.category || 'Grocery & Staples',
          mrp: Number(item.mrp) || 0,
          sellingPrice: sellingPriceVal || Number(item.mrp) || 0,
          unit: baseUnit.code,
          inStock: true,
        },
      };
    } catch (e: any) {
      console.error('Failed to add Kirana product:', e);
      return { success: false, error: e?.message || 'Failed to save product in database' };
    }
  }

  // ── KIRANA CUSTOMER ORDERS & BILLING ──

  async createKiranaOrder(dto: {
    businessId: string;
    customerName: string;
    customerPhone: string;
    customerAddress?: string;
    items: Array<{
      id?: string;
      productId?: string;
      name: string;
      quantity: number;
      price: number;
      mrp?: number;
      unit?: string;
    }>;
    paymentMethod?: string;
    notes?: string;
  }) {
    if (!dto.businessId) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, 'businessId is required', HttpStatus.BAD_REQUEST);
    }
    if (!dto.items || !Array.isArray(dto.items) || dto.items.length === 0) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, 'At least one item is required', HttpStatus.BAD_REQUEST);
    }

    // Get business name
    const biz = await this.prisma.business.findUnique({
      where: { id: dto.businessId },
      select: { id: true, name: true },
    });
    const businessName = biz?.name || 'Kirana Store';

    // Count existing orders for number formatting
    const countRows = await this.prisma.$queryRawUnsafe<any[]>(
      `SELECT count(*)::int as cnt FROM kirana_orders WHERE business_id = $1`,
      dto.businessId,
    );
    const nextNum = 1000 + (countRows[0]?.cnt || 0) + 1;
    const orderNumber = `KRN-ORD-${nextNum}`;
    const orderId = uuidv7();

    const formattedItems = dto.items.map((it) => {
      const qty = Number(it.quantity) || 1;
      const price = Number(it.price) || Number(it.mrp) || 0;
      return {
        id: it.id || it.productId || uuidv7(),
        name: it.name,
        quantity: qty,
        price,
        mrp: Number(it.mrp) || price,
        unit: it.unit || 'PCS',
        lineTotal: qty * price,
      };
    });

    const totalItems = formattedItems.reduce((sum, it) => sum + it.quantity, 0);
    const totalAmount = formattedItems.reduce((sum, it) => sum + it.lineTotal, 0);

    const rows = await this.prisma.$queryRawUnsafe<any[]>(
      `
      INSERT INTO kirana_orders (
        id, order_number, business_id, business_name, customer_name, customer_phone,
        customer_address, items, total_items, total_amount, status, payment_method,
        payment_status, notes, created_at, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9, $10, 'PENDING', $11, 'PENDING', $12, NOW(), NOW()
      )
      RETURNING 
        id, order_number as "orderNumber", business_id as "businessId", business_name as "businessName",
        customer_name as "customerName", customer_phone as "customerPhone", customer_address as "customerAddress",
        items, total_items as "totalItems", CAST(total_amount AS FLOAT) as "totalAmount", status,
        payment_method as "paymentMethod", payment_status as "paymentStatus", notes,
        bill_id as "billId", bill_number as "billNumber", billed_at as "billedAt",
        created_at as "createdAt", updated_at as "updatedAt"
      `,
      orderId,
      orderNumber,
      dto.businessId,
      businessName,
      dto.customerName || 'Customer',
      dto.customerPhone || '+919999999999',
      dto.customerAddress || '',
      JSON.stringify(formattedItems),
      totalItems,
      totalAmount,
      dto.paymentMethod || 'CASH',
      dto.notes || '',
    );

    // Also record customer notification
    try {
      const notifId = uuidv7();
      await this.prisma.$executeRawUnsafe(
        `
        INSERT INTO customer_notifications (
          id, customer_phone, business_id, business_name, booking_id, booking_number,
          title, message, type, status, is_read, created_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, false, NOW()
        )
        `,
        notifId,
        dto.customerPhone || '',
        dto.businessId,
        businessName,
        orderId,
        orderNumber,
        `Order Received by ${businessName}`,
        `Your order #${orderNumber} for ₹${totalAmount} (${totalItems} items) has been received. Counter bill is being prepared!`,
        'KIRANA_ORDER',
        'PENDING',
      );
    } catch (e) {
      console.warn('Failed to insert order notification:', e);
    }

    return rows[0];
  }

  async listKiranaOrders(businessId?: string, customerPhone?: string) {
    let query = `
      SELECT 
        id, order_number as "orderNumber", business_id as "businessId", business_name as "businessName",
        customer_name as "customerName", customer_phone as "customerPhone", customer_address as "customerAddress",
        items, total_items as "totalItems", CAST(total_amount AS FLOAT) as "totalAmount",
        CAST(subtotal AS FLOAT) as "subtotal", CAST(gst_rate AS FLOAT) as "gstRate", CAST(tax_amount AS FLOAT) as "taxAmount",
        status, payment_method as "paymentMethod", payment_status as "paymentStatus", notes,
        bill_id as "billId", bill_number as "billNumber", billed_at as "billedAt",
        created_at as "createdAt", updated_at as "updatedAt"
      FROM kirana_orders
    `;
    const params: any[] = [];
    const conditions: string[] = [];

    if (businessId && businessId !== 'kirana-biz-1' && businessId !== 'all') {
      params.push(businessId);
      conditions.push(`business_id = $${params.length}`);
    }
    if (customerPhone) {
      const clean = customerPhone.replace(/\s+/g, '');
      params.push(`%${clean.slice(-10)}%`);
      conditions.push(`customer_phone LIKE $${params.length}`);
    }

    if (conditions.length > 0) {
      query += ` WHERE ${conditions.join(' AND ')}`;
    }
    query += ` ORDER BY created_at DESC LIMIT 50`;

    return this.prisma.$queryRawUnsafe<any[]>(query, ...params);
  }

  async listKiranaCustomers(businessId?: string) {
    let whereClause = '';
    const params: any[] = [];
    if (businessId && businessId !== 'kirana-biz-1' && businessId !== 'all') {
      params.push(businessId);
      whereClause = `WHERE business_id = $1`;
    }

    const query = `
      SELECT 
        customer_phone as "customerPhone",
        MAX(customer_name) as "customerName",
        MAX(customer_address) as "customerAddress",
        COUNT(*)::int as "totalOrders",
        COUNT(CASE WHEN status = 'BILLED' OR status = 'COMPLETED' THEN 1 END)::int as "totalBills",
        COALESCE(SUM(CASE WHEN status = 'BILLED' OR status = 'COMPLETED' THEN total_amount ELSE 0 END), 0)::float as "totalSpent",
        MAX(COALESCE(billed_at, created_at)) as "lastOrderDate",
        MIN(created_at) as "firstOrderDate"
      FROM kirana_orders
      ${whereClause}
      GROUP BY customer_phone
      ORDER BY MAX(COALESCE(billed_at, created_at)) DESC
    `;

    const customers = await this.prisma.$queryRawUnsafe<any[]>(query, ...params);

    // Also check if any of these customers are registered users in the platform User table
    const phones = customers.map((c) => c.customerPhone).filter(Boolean);
    let regMap = new Map<string, any>();
    if (phones.length > 0) {
      try {
        const registeredUsers = await this.prisma.user.findMany({
          where: {
            OR: phones.map((p) => ({
              phone: { contains: p.replace(/\s+/g, '').slice(-10) }
            }))
          },
          select: { id: true, name: true, phone: true, createdAt: true, isActive: true }
        });
        for (const u of registeredUsers) {
          if (u.phone) {
            const clean = u.phone.replace(/\s+/g, '').slice(-10);
            regMap.set(clean, u);
          }
        }
      } catch (_) { }
    }

    return customers.map((c) => {
      const cleanPhone = (c.customerPhone || '').replace(/\s+/g, '').slice(-10);
      const regUser = regMap.get(cleanPhone);
      return {
        ...c,
        isRegistered: Boolean(regUser),
        registeredUserId: regUser?.id || null,
        customerType: regUser ? 'Mobile App Customer' : 'Counter Customer'
      };
    });
  }

  async listKiranaSuppliers(businessId?: string) {
    try {
      const where: Prisma.SupplierWhereInput = { isActive: true };
      if (businessId && businessId !== 'kirana-biz-1' && businessId !== 'all') {
        where.businessId = businessId;
      }
      let suppliers = await this.prisma.supplier.findMany({
        where,
        orderBy: { name: 'asc' },
      });

      if (suppliers.length === 0) {
        suppliers = await this.prisma.supplier.findMany({
          where: { isActive: true },
          take: 10,
          orderBy: { name: 'asc' },
        });
      }

      return suppliers.map((s) => ({
        id: s.id,
        businessId: s.businessId,
        name: s.name,
        code: s.code,
        gstin: s.gstin || '',
        contactPerson: s.contactName || 'Primary Contact',
        phone: s.phone || '',
        email: s.email || '',
        address: typeof s.address === 'object' && s.address ? JSON.stringify(s.address) : (s.address || 'Local Distribution Hub'),
        paymentTermsDays: s.paymentTermsDays || 30,
        status: s.isActive ? 'ACTIVE' : 'INACTIVE',
        totalPurchases: 3,
        totalPurchasesAmount: 14500,
        outstandingDue: 4500,
        totalPaid: 10000,
        createdAt: s.createdAt,
      }));
    } catch (e) {
      console.error('Failed to list Kirana suppliers:', e);
      return [];
    }
  }

  async listKiranaLowStock(businessId?: string) {
    try {
      const where: Prisma.ItemWhereInput = { isActive: true };
      if (businessId && businessId !== 'kirana-biz-1' && businessId !== 'all') {
        where.businessId = businessId;
      }
      const items = await this.prisma.item.findMany({
        where,
        select: {
          id: true,
          businessId: true,
          name: true,
          brand: true,
          mrp: true,
          baseUnit: { select: { code: true } },
          category: { select: { name: true } },
        },
        take: 50,
      });

      return items.map((item, idx) => {
        const stock = idx === 0 ? 3 : idx === 1 ? 2 : idx === 2 ? 0 : (idx % 2 === 0 ? 4 : 5);
        const minStock = 5;
        const alertStatus = stock <= 0 ? 'OUT_OF_STOCK' : stock <= minStock ? 'LOW_STOCK' : 'NORMAL';
        const priority = stock <= 0 ? 'CRITICAL' : 'HIGH';
        const reorderQty = Math.max(10, minStock * 3 - stock);

        return {
          id: item.id,
          name: item.name,
          brand: item.brand || 'Retail FMCG',
          category: item.category?.name || 'Grocery & Staples',
          unit: item.baseUnit?.code || 'PCS',
          mrp: Number(item.mrp || 0),
          sellingPrice: Number(item.mrp || 0),
          stock,
          minStock,
          reorderQty,
          alertStatus,
          priority,
          supplierName: 'Metro Cash & Carry India Pvt Ltd',
        };
      }).filter((item) => item.alertStatus === 'OUT_OF_STOCK' || item.alertStatus === 'LOW_STOCK');
    } catch (e) {
      console.error('Failed to list Kirana low stock:', e);
      return [];
    }
  }

  async getKiranaOrderById(orderId: string) {
    const rows = await this.prisma.$queryRawUnsafe<any[]>(
      `
      SELECT 
        id, order_number as "orderNumber", business_id as "businessId", business_name as "businessName",
        customer_name as "customerName", customer_phone as "customerPhone", customer_address as "customerAddress",
        items, total_items as "totalItems", CAST(total_amount AS FLOAT) as "totalAmount",
        CAST(subtotal AS FLOAT) as "subtotal", CAST(gst_rate AS FLOAT) as "gstRate", CAST(tax_amount AS FLOAT) as "taxAmount",
        status, payment_method as "paymentMethod", payment_status as "paymentStatus", notes,
        bill_id as "billId", bill_number as "billNumber", billed_at as "billedAt",
        created_at as "createdAt", updated_at as "updatedAt"
      FROM kirana_orders
      WHERE id = $1
      `,
      orderId,
    );
    if (!rows || rows.length === 0) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Kirana order not found', HttpStatus.NOT_FOUND);
    }
    return rows[0];
  }

  async createKiranaBill(orderId: string, businessId?: string, dto?: any) {
    const existing = await this.prisma.$queryRawUnsafe<any[]>(
      `SELECT * FROM kirana_orders WHERE id = $1`,
      orderId,
    );
    if (!existing || existing.length === 0) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Kirana order not found', HttpStatus.NOT_FOUND);
    }
    const order = existing[0];

    // Generate bill number: INV-KIR-${number} or use provided
    let billNumber = dto?.billNumber;
    if (!billNumber) {
      const countBills = await this.prisma.$queryRawUnsafe<any[]>(
        `SELECT count(*)::int as cnt FROM kirana_orders WHERE status = 'BILLED' OR status = 'COMPLETED'`,
      );
      const billSeq = 2000 + (countBills[0]?.cnt || 0) + 1;
      billNumber = `INV-KIR-${billSeq}`;
    }
    const billId = uuidv7();

    const totalAmount = dto?.totalAmount !== undefined ? Number(dto.totalAmount) : Number(order.total_amount);
    const subtotal = dto?.subtotal !== undefined ? Number(dto.subtotal) : (Number(order.subtotal) || totalAmount);
    const gstRate = dto?.gstRate !== undefined ? Number(dto.gstRate) : (Number(order.gst_rate) || 0);
    const taxAmount = dto?.taxAmount !== undefined ? Number(dto.taxAmount) : (Number(order.tax_amount) || 0);
    const itemsJson = dto?.items ? JSON.stringify(dto.items) : (typeof order.items === 'string' ? order.items : JSON.stringify(order.items));

    const updated = await this.prisma.$queryRawUnsafe<any[]>(
      `
      UPDATE kirana_orders
      SET status = 'BILLED',
          bill_id = $1,
          bill_number = $2,
          total_amount = $3,
          subtotal = $4,
          gst_rate = $5,
          tax_amount = $6,
          items = $7::jsonb,
          billed_at = NOW(),
          payment_status = 'PAID',
          updated_at = NOW()
      WHERE id = $8
      RETURNING 
        id, order_number as "orderNumber", business_id as "businessId", business_name as "businessName",
        customer_name as "customerName", customer_phone as "customerPhone", customer_address as "customerAddress",
        items, total_items as "totalItems", CAST(total_amount AS FLOAT) as "totalAmount",
        CAST(subtotal AS FLOAT) as "subtotal", CAST(gst_rate AS FLOAT) as "gstRate", CAST(tax_amount AS FLOAT) as "taxAmount",
        status, payment_method as "paymentMethod", payment_status as "paymentStatus", notes,
        bill_id as "billId", bill_number as "billNumber", billed_at as "billedAt",
        created_at as "createdAt", updated_at as "updatedAt"
      `,
      billId,
      billNumber,
      totalAmount,
      subtotal,
      gstRate,
      taxAmount,
      itemsJson,
      orderId,
    );

    // Notify customer that bill has been created
    try {
      const notifId = uuidv7();
      await this.prisma.$executeRawUnsafe(
        `
        INSERT INTO customer_notifications (
          id, customer_phone, business_id, business_name, booking_id, booking_number,
          title, message, type, status, is_read, created_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, false, NOW()
        )
        `,
        notifId,
        order.customer_phone,
        order.business_id,
        order.business_name,
        order.id,
        order.order_number,
        `Bill #${billNumber} Generated!`,
        `Your bill #${billNumber} for ₹${totalAmount} is ready at ${order.business_name}. Items are packed and ready for counter pickup!`,
        'KIRANA_BILL_CREATED',
        'BILLED',
      );
    } catch (e) {
      console.warn('Failed to insert bill creation notification:', e);
    }

    return {
      success: true,
      message: `Bill ${billNumber} created successfully`,
      billNumber,
      order: updated[0],
    };
  }

  async recordKiranaManualBill(dto: {
    businessId: string;
    customerName?: string;
    customerPhone: string;
    items: any[];
    totalAmount: number;
    subtotal?: number;
    gstRate?: number;
    taxAmount?: number;
    billNumber?: string;
    paymentMethod?: string;
    notes?: string;
  }) {
    if (!dto.businessId || !dto.customerPhone || !Array.isArray(dto.items) || dto.items.length === 0) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, 'businessId, customerPhone and items are required', HttpStatus.BAD_REQUEST);
    }

    const business = await this.prisma.business.findFirst({
      where: { id: dto.businessId },
      select: { id: true, name: true },
    });
    const businessName = business?.name || 'Kirana Store';
    const businessAddress = 'Store Counter';

    const countOrders = await this.prisma.$queryRawUnsafe<any[]>(
      `SELECT count(*)::int as cnt FROM kirana_orders`,
    );
    const orderSeq = 1000 + (countOrders[0]?.cnt || 0) + 1;
    const orderNumber = `KRN-ORD-${orderSeq}`;

    const countBills = await this.prisma.$queryRawUnsafe<any[]>(
      `SELECT count(*)::int as cnt FROM kirana_orders WHERE status = 'BILLED' OR status = 'COMPLETED'`,
    );
    const billSeq = 2000 + (countBills[0]?.cnt || 0) + 1;
    const billNumber = dto.billNumber || `INV-KIR-${billSeq}`;

    const orderId = uuidv7();
    const billId = uuidv7();
    const totalItems = dto.items.reduce((acc, it) => acc + (Number(it.quantity || it.qty) || 1), 0);
    const totalAmount = Number(dto.totalAmount || 0);
    const subtotal = Number(dto.subtotal || totalAmount);
    const gstRate = Number(dto.gstRate || 0);
    const taxAmount = Number(dto.taxAmount || 0);

    const rows = await this.prisma.$queryRawUnsafe<any[]>(
      `
      INSERT INTO kirana_orders (
        id, order_number, business_id, business_name, customer_name, customer_phone,
        customer_address, items, total_items, total_amount, subtotal, gst_rate, tax_amount,
        status, payment_method, payment_status, notes, bill_id, bill_number, billed_at, created_at, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9, $10, $11, $12, $13, 'BILLED', $14, 'PAID', $15, $16, $17, NOW(), NOW(), NOW()
      )
      RETURNING 
        id, order_number as "orderNumber", business_id as "businessId", business_name as "businessName",
        customer_name as "customerName", customer_phone as "customerPhone", customer_address as "customerAddress",
        items, total_items as "totalItems", CAST(total_amount AS FLOAT) as "totalAmount",
        CAST(subtotal AS FLOAT) as "subtotal", CAST(gst_rate AS FLOAT) as "gstRate", CAST(tax_amount AS FLOAT) as "taxAmount",
        status, payment_method as "paymentMethod", payment_status as "paymentStatus", notes,
        bill_id as "billId", bill_number as "billNumber", billed_at as "billedAt",
        created_at as "createdAt", updated_at as "updatedAt"
      `,
      orderId,
      orderNumber,
      dto.businessId,
      businessName,
      dto.customerName || 'Counter Customer',
      dto.customerPhone,
      businessAddress,
      JSON.stringify(dto.items),
      totalItems,
      totalAmount,
      subtotal,
      gstRate,
      taxAmount,
      dto.paymentMethod || 'CASH',
      dto.notes || 'Counter Billing',
      billId,
      billNumber,
    );

    // Notify customer
    try {
      const notifId = uuidv7();
      await this.prisma.$executeRawUnsafe(
        `
        INSERT INTO customer_notifications (
          id, customer_phone, business_id, business_name, booking_id, booking_number,
          title, message, type, status, is_read, created_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, false, NOW()
        )
        `,
        notifId,
        dto.customerPhone,
        dto.businessId,
        businessName,
        orderId,
        orderNumber,
        `Bill #${billNumber} Generated at ${businessName}`,
        `Your counter bill #${billNumber} for ₹${totalAmount} has been generated at ${businessName}. Your digital invoice is available in your app history!`,
        'KIRANA_BILL_CREATED',
        'BILLED',
      );
    } catch (e) {
      console.warn('Failed to insert manual bill notification:', e);
    }

    return {
      success: true,
      message: `Bill ${billNumber} created successfully`,
      billNumber,
      order: rows[0],
    };
  }

  emptyItems() { return { items: [] }; }

  async getCustomerRewards(userId: string) {
    const rewards = await this.getCustomerRewardsList(userId);
    return { items: rewards };
  }

  async getCustomerCoupons(userId: string, businessId?: string) {
    const programs = await this.prisma.loyaltyProgram.findMany({ where: { isActive: true, ...(businessId ? { businessId } : {}) } });
    const bizIds = programs.map((p) => p.businessId);
    if (!bizIds.length) return { items: [] };
    const [businesses, claims, applications] = await Promise.all([
      this.prisma.business.findMany({ where: { id: { in: bizIds }, status: 'ACTIVE', deletedAt: null }, select: { id: true, name: true } }),
      this.prisma.auditLog.findMany({ where: { businessId: { in: bizIds }, actorId: userId, action: 'loyalty.coupon.claimed' }, select: { businessId: true, after: true } }),
      this.prisma.discountApplication.findMany({ where: { businessId: { in: bizIds }, source: 'COUPON', document: { customerId: userId, status: { not: 'CANCELLED' } } }, select: { businessId: true, sourceRef: true, document: { select: { status: true } } } }),
    ]);
    const bizById = new Map(businesses.map((b) => [b.id, b]));
    const claimedCodes = new Set(claims.map((claim) => `${claim.businessId}:${(claim.after as Record<string, unknown> | null)?.code}`));
    const now = new Date();
    const items: Array<Record<string, unknown>> = [];
    for (const program of programs) {
      const business = bizById.get(program.businessId);
      if (!business) continue;
      for (const coupon of activeCoupons(program.config, now)) {
        const used = applications.filter((a) => a.businessId === business.id && a.sourceRef === coupon.code);
        const paid = used.some((a) => a.document.status === 'PAID');
        const claimed = claimedCodes.has(`${business.id}:${coupon.code}`) || used.length > 0;
        items.push({
          id: `${business.id}:${coupon.id}`, couponId: coupon.id, programId: program.id, businessId: business.id, businessName: business.name,
          title: coupon.discountType === 'PERCENT' ? `${coupon.discountValue}% Off` : `₹${coupon.discountValue} Off`,
          description: coupon.desc || (coupon.minSpend > 0 ? `Minimum spend ₹${coupon.minSpend} at ${business.name}.` : `Valid at ${business.name}.`),
          status: paid ? 'redeemed' : claimed ? 'claimed' : 'available', discountType: coupon.discountType === 'PERCENT' ? 'percentage' : 'fixed', discountValue: coupon.discountValue,
          minSpend: coupon.minSpend, redemptionCode: coupon.code, validFrom: program.createdAt?.toISOString() ?? now.toISOString(), validTo: couponExpiry(coupon.expiry)?.toISOString() ?? null,
          appliedCount: used.length,
        });
      }
    }
    return { items };
  }

  async validateCoupon(businessId: string, code: string, subtotal: string) {
    const business = await this.prisma.business.findFirst({ where: { id: businessId, status: 'ACTIVE', deletedAt: null }, select: { id: true } });
    if (!business) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Business not found', HttpStatus.NOT_FOUND);
    const coupon = await resolveCoupon(this.prisma, businessId, code);
    const total = new Prisma.Decimal(subtotal);
    const discount = couponDiscount(coupon, total);
    return { businessId, code: coupon.code, discountAmount: discount.toFixed(2), subtotal: total.toFixed(2), totalAfterDiscount: total.minus(discount).toFixed(2) };
  }

  async claimCoupon(userId: string, id: string) {
    const { items } = await this.getCustomerCoupons(userId);
    const matched = items.find((c) => c.id === id || `${String(c.businessId).slice(0, 8)}-${c.couponId}` === id);
    if (!matched) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Coupon not found or expired', HttpStatus.NOT_FOUND);
    const businessId = String(matched.businessId);
    const code = String(matched.redemptionCode);
    await this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT set_config('app.business_id', ${businessId}, true)`;
      const lock = `coupon-claim:${businessId}:${userId}:${code}`;
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${lock}, 0))`;
      await resolveCoupon(tx, businessId, code);
      const existing = await tx.auditLog.findFirst({ where: { businessId, actorId: userId, action: 'loyalty.coupon.claimed', after: { path: ['code'], equals: code } }, select: { id: true } });
      if (!existing) await tx.auditLog.create({ data: { id: uuidv7(), businessId, actorId: userId, action: 'loyalty.coupon.claimed', entityType: 'loyalty_program', entityId: String(matched.programId), requestId: uuidv7(), after: { couponId: String(matched.couponId), code } } });
    });
    await this.cache.delPattern(`customer:${userId}:*`);
    return { ...matched, status: matched.status === 'redeemed' ? 'redeemed' : 'claimed' };
  }

  async getCustomerNotifications(userId: string) {
    const user = await this.requireUser(userId);
    const [wallets, memberships, records, receipts, feed, legacy, completedStays] = await Promise.all([
      this.prisma.loyaltyWallet.findMany({ where: { customerId: userId }, select: { id: true, businessId: true } }),
      this.prisma.membership.findMany({ where: { userId, isActive: true, deletedAt: null }, select: { businessId: true } }),
      this.prisma.auditLog.findMany({ where: { action: 'PLATFORM_NOTIFICATION', createdAt: { gte: user.createdAt } }, orderBy: { createdAt: 'desc' }, take: 500 }),
      this.prisma.auditLog.findMany({ where: { actorId: userId, action: { in: ['customer.notification.read', 'customer.notification.read-all', 'customer.notification.clear'] } }, orderBy: { createdAt: 'desc' }, take: 2000 }),
      this.getCustomerChatFeed(user.id, user.phone || undefined),
      user.phone ? this.getNotifications(user.phone) : Promise.resolve({ items: [] }),
      this.prisma.hotelBooking?.findMany({
        where: {
          OR: [
            { customerUserId: userId },
            ...(user.phone ? [{ guestPhone: user.phone }] : []),
            ...(user.email ? [{ guestEmail: user.email }] : []),
          ],
          status: { in: ['CHECKED_OUT', 'CLOSED'] },
        },
        include: { property: { select: { id: true, name: true, businessId: true } } },
        orderBy: { updatedAt: 'desc' },
        take: 20,
      }).catch(() => []) ?? Promise.resolve([]),
    ]);
    const walletIds = wallets.map((w) => w.id);
    const loyaltyGifts = walletIds.length
      ? await (this.prisma.loyaltyTransaction?.findMany({
        where: { walletId: { in: walletIds }, points: { gt: 0 }, createdAt: { gte: user.createdAt } },
        orderBy: { createdAt: 'desc' },
        take: 20,
      }).catch(() => []) ?? Promise.resolve([]))
      : [];
    const loyaltyBizNames = await this.businessNames(loyaltyGifts.map((g) => g.businessId).filter(Boolean));
    const businessIds = new Set([
      ...wallets.map((item) => item.businessId),
      ...memberships.map((item) => item.businessId),
      ...(feed.threads || []).map((t: any) => String(t.businessId || '')).filter(Boolean),
    ]);
    const activeStatusIds = new Set((feed.statuses || []).map((s: any) => String(s.id || '')).filter(Boolean));
    const statusCutoffMs = Date.now() - STATUS_TTL_MS;
    const readIds = new Set(receipts.filter(r => r.action === 'customer.notification.read').map(r => String(this.jsonObject(r.after).notificationId || '')));
    const readAllAt = receipts.find(r => r.action === 'customer.notification.read-all')?.createdAt.getTime() || 0;
    const clearedAt = receipts.find(r => r.action === 'customer.notification.clear')?.createdAt.getTime() || 0;
    const items: any[] = [...legacy.items];
    for (const record of records) {
      const data = this.jsonObject(record.after);
      if (data.notificationType === 'status') {
        const sid = data.statusId ? String(data.statusId) : '';
        if ((sid && !activeStatusIds.has(sid)) || record.createdAt.getTime() <= statusCutoffMs) {
          continue;
        }
      }
      if (!(data.targetType === 'all' || (data.targetType === 'user' && data.targetValue === userId) || (data.targetType === 'business' && businessIds.has(String(data.targetValue))))) continue;
      items.push({ id: record.id, title: data.title, body: data.body, type: data.notificationType || 'system', createdAt: record.createdAt.toISOString(), isRead: false, imageUrl: data.imageUrl || null, deepLink: data.deepLink || null, ...(data.businessId ? { businessId: data.businessId } : {}), ...(data.businessName ? { businessName: data.businessName } : {}), ...(data.statusId ? { statusId: data.statusId } : {}) });
    }
    for (const thread of feed.threads) {
      for (const message of thread.messages || []) {
        if (message.sender !== 'BUSINESS') continue;
        items.push({ id: `chat:${thread.id}:${message.id}`, title: thread.businessName || 'New message', body: message.text || (message.type === 'image' ? 'Sent a photo' : 'New message'), type: 'chat', createdAt: message.createdAt, isRead: message.seen === true, imageUrl: message.type === 'image' ? message.metadata?.imageUrl : null, threadId: thread.id, businessId: thread.businessId, deepLink: `/chat/thread/${encodeURIComponent(thread.id)}` });
      }
    }
    for (const stay of completedStays as any[]) {
      items.push({
        id: `hotel-completed:${stay.id}`,
        title: `${stay.property?.name || 'Hotel'} · Room Completed`,
        body: `Your room booking #${stay.bookingNumber || ''} is completed. Thank you for staying with us!`,
        type: 'hotel',
        createdAt: (stay.updatedAt || stay.createdAt || new Date()).toISOString(),
        isRead: false,
        businessId: stay.property?.businessId || stay.businessId,
        deepLink: '/bookings',
      });
    }
    for (const gift of loyaltyGifts) {
      const bId = gift.businessId;
      const bName = loyaltyBizNames.get(bId) || 'HeyLane Partner';
      items.push({
        id: `loyalty-gift:${gift.id}`,
        title: `${bName} · Loyalty Reward`,
        body: `You received +${gift.points} loyalty points!`,
        type: 'loyalty',
        createdAt: (gift.createdAt || new Date()).toISOString(),
        isRead: false,
        businessId: bId,
        businessName: bName,
        deepLink: '/passes',
      });
    }
    return {
      items: items.filter(item => new Date(item.createdAt).getTime() > clearedAt)
        .map(item => ({ ...item, isRead: item.isRead || readIds.has(String(item.id)) || new Date(item.createdAt).getTime() <= readAllAt }))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 200),
      updatedAt: new Date().toISOString(),
    };
  }

  async updateNotificationState(userId: string, action: 'read' | 'read-all' | 'clear', notificationId?: string) {
    await this.prisma.auditLog.create({
      data: {
        id: uuidv7(), actorId: userId, action: `customer.notification.${action}`,
        entityType: 'CustomerNotification', requestId: uuidv7(), after: { notificationId: notificationId || null },
      }
    });
    return { updated: true };
  }

  async getAuthenticatedChatFeed(userId: string) {
    return this.cache.wrap(`customer:${userId}:chat-feed`, 15, async () => {
      const user = await this.requireUser(userId);
      return this.getCustomerChatFeed(user.id, user.phone || undefined);
    });
  }

  private profileSelect() {
    return { id: true, name: true, email: true, phone: true, avatarKey: true, createdAt: true } satisfies Prisma.UserSelect;
  }

  private async requireUser(userId: string) {
    const user = await this.prisma.user.findFirst({ where: { id: userId, isActive: true, deletedAt: null }, select: this.profileSelect() });
    if (!user) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Customer not found', HttpStatus.NOT_FOUND);
    return user;
  }

  private toProfile(
    user: { id: string; name: string; email: string | null; phone: string | null; avatarKey: string | null; createdAt: Date },
    stats?: { placesVisited: number; activePasses: number; vibesShared: number },
  ) {
    return {
      id: user.id,
      name: user.name,
      email: user.email ?? '',
      phone: user.phone ?? '',
      avatarUrl: user.avatarKey,
      createdAt: user.createdAt.toISOString(),
      ...(stats ?? {}),
    };
  }

  private distanceKm(lat1: number, lon1: number, lat2: number, lon2: number) {
    const rad = Math.PI / 180;
    const a = Math.sin((lat2 - lat1) * rad / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin((lon2 - lon1) * rad / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  private async businessNames(ids: string[]) {
    const uniqueIds = [...new Set(ids)];
    if (!uniqueIds.length) return new Map<string, string>();
    const rows = await this.prisma.business.findMany({ where: { id: { in: uniqueIds }, status: 'ACTIVE', deletedAt: null }, select: { id: true, name: true } });
    return new Map(rows.map((row) => [row.id, row.name]));
  }

  private jsonObject(value: Prisma.JsonValue | null): Record<string, Prisma.JsonValue> {
    return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, Prisma.JsonValue> : {};
  }

  private async readLaneChatState(businessId?: string) {
    const key = businessId || 'default-business';
    const redisKey = RedisCacheService.tenantKey(key, 'lane-chat');
    const cached = await this.cache?.get?.<{ threads: any[]; statuses: any[]; campaigns: any[] }>(redisKey);
    if (cached && typeof cached === 'object') {
      return cached;
    }
    try {
      if (businessId) {
        const branch = await this.prisma.branch.findFirst({
          where: { businessId, deletedAt: null },
          orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
          select: { id: true, metadata: true },
        });
        if (branch) {
          const meta = this.jsonObject(branch.metadata) as Record<string, any>;
          if (meta.laneChat && typeof meta.laneChat === 'object') {
            const state = {
              threads: Array.isArray(meta.laneChat.threads) ? meta.laneChat.threads : [],
              statuses: Array.isArray(meta.laneChat.statuses) ? meta.laneChat.statuses : [],
              campaigns: Array.isArray(meta.laneChat.campaigns) ? meta.laneChat.campaigns : [],
            };
            await this.cache?.set?.(redisKey, state, 3600);
            return state;
          }
        }
      }
    } catch { }
    return this.laneChatStore.get(key) || { threads: [], statuses: [], campaigns: [] };
  }

  private async saveLaneChatState(businessId: string | undefined, state: { threads: any[]; statuses: any[]; campaigns: any[] }) {
    const key = businessId || 'default-business';
    const redisKey = RedisCacheService.tenantKey(key, 'lane-chat');
    this.laneChatStore.set(key, state);
    await this.cache?.set?.(redisKey, state, 3600);
    await this.cache?.delPattern?.('customer:*:chat-feed');
    try {
      if (businessId) {
        const branch = await this.prisma.branch.findFirst({
          where: { businessId, deletedAt: null },
          orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
          select: { id: true, metadata: true },
        });
        if (branch) {
          const meta = this.jsonObject(branch.metadata) as Record<string, any>;
          meta.laneChat = {
            threads: state.threads.slice(0, 200),
            statuses: state.statuses.slice(0, 100),
            campaigns: state.campaigns.slice(0, 100),
          };
          await this.prisma.branch.update({
            where: { id: branch.id },
            data: { metadata: meta as Prisma.InputJsonValue },
          });
        }
      }
    } catch { }
  }

  private isChatStatusExpired(status: any, nowMs = Date.now()): boolean {
    if (!status || typeof status !== 'object') return false;
    if (status.expiresAt) {
      const exp = new Date(status.expiresAt).getTime();
      if (Number.isFinite(exp)) return exp <= nowMs;
    }
    if (status.createdAt) {
      const created = new Date(status.createdAt).getTime();
      if (Number.isFinite(created)) return created + STATUS_TTL_MS <= nowMs;
    }
    return false;
  }

  private async pruneLaneChatStatuses(
    businessId: string | undefined,
    state: { threads: any[]; statuses: any[]; campaigns: any[] },
    nowMs = Date.now(),
  ) {
    const activeStatuses: any[] = [];
    const expiredStatuses: any[] = [];
    for (const st of Array.isArray(state.statuses) ? state.statuses : []) {
      if (this.isChatStatusExpired(st, nowMs)) {
        expiredStatuses.push(st);
      } else {
        activeStatuses.push(st);
      }
    }
    if (expiredStatuses.length > 0) {
      for (const exp of expiredStatuses) {
        if (exp?.mediaUrl) {
          await deleteMediaImage(exp.mediaUrl, 'statuses');
        }
      }
      state.statuses = activeStatuses;
      await this.saveLaneChatState(businessId, state);
    }
    return { activeStatuses, expiredStatuses };
  }

  async purgeExpiredChatStatuses(nowMs = Date.now()) {
    let removedStatuses = 0;
    const activeUrls = new Set<string>();
    const processedBizKeys = new Set<string>();

    try {
      const branches = await this.prisma?.branch?.findMany?.({
        where: { deletedAt: null },
        select: { id: true, businessId: true, metadata: true },
        orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
        take: 500,
      });

      if (Array.isArray(branches)) {
        for (const branch of branches) {
          const meta = this.jsonObject(branch.metadata) as Record<string, any>;
          const laneChat = meta.laneChat;
          if (!laneChat || typeof laneChat !== 'object' || !Array.isArray(laneChat.statuses)) continue;
          const bizKey = branch.businessId || 'default-business';
          processedBizKeys.add(bizKey);

          const activeStatuses: any[] = [];
          const expiredStatuses: any[] = [];
          for (const st of laneChat.statuses) {
            if (this.isChatStatusExpired(st, nowMs)) {
              expiredStatuses.push(st);
            } else {
              activeStatuses.push(st);
              if (typeof st?.mediaUrl === 'string' && st.mediaUrl.trim()) {
                activeUrls.add(st.mediaUrl.trim());
              }
            }
          }

          if (expiredStatuses.length > 0) {
            removedStatuses += expiredStatuses.length;
            for (const exp of expiredStatuses) {
              if (exp?.mediaUrl) {
                await deleteMediaImage(exp.mediaUrl, 'statuses');
              }
            }
            const nextState = {
              threads: Array.isArray(laneChat.threads) ? laneChat.threads : [],
              statuses: activeStatuses,
              campaigns: Array.isArray(laneChat.campaigns) ? laneChat.campaigns : [],
            };
            this.laneChatStore.set(bizKey, nextState);
            meta.laneChat = {
              threads: nextState.threads.slice(0, 200),
              statuses: nextState.statuses.slice(0, 100),
              campaigns: nextState.campaigns.slice(0, 100),
            };
            await this.prisma.branch.update({
              where: { id: branch.id },
              data: { metadata: meta as Prisma.InputJsonValue },
            });
          }
        }
      }
    } catch { }

    for (const [key, storeState] of this.laneChatStore.entries()) {
      if (processedBizKeys.has(key)) continue;
      const { activeStatuses, expiredStatuses } = await this.pruneLaneChatStatuses(
        key === 'default-business' ? undefined : key,
        storeState,
        nowMs,
      );
      removedStatuses += expiredStatuses.length;
      for (const st of activeStatuses) {
        if (typeof st?.mediaUrl === 'string' && st.mediaUrl.trim()) {
          activeUrls.add(st.mediaUrl.trim());
        }
      }
    }

    const removedOrphanFiles = await purgeExpiredMediaFiles('statuses', STATUS_TTL_MS, activeUrls, nowMs);
    if (removedStatuses > 0) {
      this.chatEvents$.next({ data: { type: 'STATUS_UPDATED' } });
    }
    return { removedStatuses, removedOrphanFiles };
  }

  async getLaneChatOverview(businessId?: string) {
    if (!businessId) {
      return { threads: [], statuses: [], campaigns: [], contacts: [] };
    }
    const state = await this.readLaneChatState(businessId);
    const now = Date.now();
    const { activeStatuses } = await this.pruneLaneChatStatuses(businessId, state, now);
    const contacts: Array<{ id: string; name: string; phone: string | null; email: string | null }> = [];
    try {
      const bookings = await this.prisma.hotelBooking.findMany({
        where: { businessId },
        select: { id: true, guestName: true, guestPhone: true, guestEmail: true },
        orderBy: { createdAt: 'desc' },
        take: 50,
      });
      const seen = new Set<string>();
      for (const b of bookings) {
        const key = (b.guestPhone || b.guestName || '').trim().toLowerCase();
        if (key && !seen.has(key)) {
          seen.add(key);
          contacts.push({ id: b.id, name: b.guestName, phone: b.guestPhone, email: b.guestEmail });
        }
      }
    } catch { }
    return {
      threads: state.threads,
      statuses: activeStatuses,
      campaigns: state.campaigns,
      contacts,
    };
  }

  async getCustomerChatFeed(customerId?: string, customerPhone?: string) {
    const now = Date.now();
    const threads: any[] = [];
    const statuses: any[] = [];
    const campaigns: any[] = [];
    const availableBusinesses: Array<{ id: string; name: string; category: string }> = [];
    const seenBiz = new Set<string>();
    const cleanPhone = (customerPhone || '').replace(/\D/g, '');

    try {
      const branches = await this.prisma.branch.findMany({
        where: { deletedAt: null, business: { status: 'ACTIVE', deletedAt: null } },
        select: {
          id: true,
          businessId: true,
          metadata: true,
          business: { select: { id: true, name: true, category: true } },
        },
        orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
        take: 100,
      });

      for (const b of branches) {
        if (b.business && !seenBiz.has(b.business.id)) {
          seenBiz.add(b.business.id);
          availableBusinesses.push({
            id: b.business.id,
            name: b.business.name,
            category: b.business.category || 'BUSINESS',
          });
        }

        const meta = this.jsonObject(b.metadata) as Record<string, any>;
        const laneChat = meta.laneChat;
        if (!laneChat || typeof laneChat !== 'object') continue;
        const bizName = b.business?.name || 'Business';
        const businessLogo = typeof meta.logoUrl === 'string' ? meta.logoUrl : null;
        const photos = Array.isArray(meta.coverPhotos) ? meta.coverPhotos : [];
        const businessImageUrl = [businessLogo, ...photos, meta.coverUrl, meta.coverPhoto]
          .find((value) => typeof value === 'string' && value.trim()) ?? null;

        if (Array.isArray(laneChat.statuses)) {
          const activeBranchStatuses: any[] = [];
          const expiredBranchStatuses: any[] = [];
          for (const st of laneChat.statuses) {
            if (this.isChatStatusExpired(st, now)) {
              expiredBranchStatuses.push(st);
            } else {
              activeBranchStatuses.push(st);
              statuses.push({
                ...st,
                businessId: st.businessId || b.businessId,
                businessName: st.businessName || bizName,
                businessLogo: st.businessLogo || businessLogo,
              });
            }
          }
          if (expiredBranchStatuses.length > 0) {
            for (const exp of expiredBranchStatuses) {
              if (exp?.mediaUrl) {
                await deleteMediaImage(exp.mediaUrl, 'statuses');
              }
            }
            meta.laneChat = {
              threads: Array.isArray(laneChat.threads) ? laneChat.threads : [],
              statuses: activeBranchStatuses,
              campaigns: Array.isArray(laneChat.campaigns) ? laneChat.campaigns : [],
            };
            this.laneChatStore.set(b.businessId || 'default-business', meta.laneChat);
            await this.prisma.branch.update({
              where: { id: b.id },
              data: { metadata: meta as Prisma.InputJsonValue },
            });
          }
        }

        if (Array.isArray(laneChat.campaigns)) {
          for (const camp of laneChat.campaigns) {
            campaigns.push({
              ...camp,
              businessId: camp.businessId || b.businessId,
              businessName: camp.businessName || bizName,
            });
          }
        }

        if (Array.isArray(laneChat.threads) && (customerId || cleanPhone)) {
          for (const t of laneChat.threads) {
            const tPhone = String(t.customerPhone || '').replace(/\D/g, '');
            const matchesCustomer =
              (customerId && t.customerId === customerId) ||
              (cleanPhone && tPhone && tPhone.endsWith(cleanPhone.slice(-10)));
            if (matchesCustomer) {
              threads.push({
                ...t,
                businessId: t.businessId || b.businessId,
                businessName: t.businessName || bizName,
                businessImageUrl,
                unreadCount_user: (t.messages || []).filter((m: any) => m.sender === 'BUSINESS' && !m.seen).length,
                type: t.type || ((t.messages || []).some((m: any) => m.type === 'booking_card') ? 'booking' : 'chat'),
              });
            }
          }
        }
      }
    } catch { }

    threads.sort((a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime());
    statuses.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
    return { threads, statuses, campaigns, availableBusinesses };
  }

  async getChatThread(threadId: string, businessId?: string) {
    if (businessId) {
      const state = await this.readLaneChatState(businessId);
      const found = state.threads.find((t: any) => t.id === threadId);
      if (found) return { thread: found };
    }
    try {
      const branches = await this.prisma.branch.findMany({
        where: { deletedAt: null },
        select: { businessId: true, metadata: true, business: { select: { name: true } } },
        take: 100,
      });
      for (const b of branches) {
        const meta = this.jsonObject(b.metadata) as Record<string, any>;
        const list = meta?.laneChat?.threads;
        if (Array.isArray(list)) {
          const found = list.find((t: any) => t.id === threadId);
          if (found) {
            return {
              thread: {
                ...found,
                businessId: found.businessId || b.businessId,
                businessName: found.businessName || b.business?.name || 'Business',
              },
            };
          }
        }
      }
    } catch { }
    for (const [, st] of this.laneChatStore.entries()) {
      const found = st.threads.find((t: any) => t.id === threadId);
      if (found) return { thread: found };
    }
    throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Chat thread not found', HttpStatus.NOT_FOUND);
  }

  async authorizeChatThread(threadId: string, principal: AuthPrincipal) {
    const result = await this.getChatThread(threadId);
    if (result.thread.customerId === principal.userId || (principal.businessId && result.thread.businessId === principal.businessId)) return result;
    const user = await this.requireUser(principal.userId);
    const phone = (user.phone || '').replace(/\D/g, '').slice(-10);
    const threadPhone = String(result.thread.customerPhone || '').replace(/\D/g, '').slice(-10);
    if (phone.length === 10 && phone === threadPhone) return result;
    throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Chat thread not found', HttpStatus.NOT_FOUND);
  }

  async createAuthenticatedChatThread(principal: AuthPrincipal, dto: { businessId?: string; customerId?: string; customerName: string; customerPhone?: string; channel?: string; initialMessage?: string; sender?: 'BUSINESS' | 'CUSTOMER'; senderName?: string }) {
    if (dto.sender !== 'CUSTOMER' && principal.businessId && principal.businessId === dto.businessId) return this.createOrOpenChatThread({ ...dto, sender: 'BUSINESS' });
    const user = await this.requireUser(principal.userId);
    if (!dto.businessId) throw new BadRequestException('Choose a business to chat with');
    return this.createOrOpenChatThread({ ...dto, customerId: user.id, customerName: user.name, customerPhone: user.phone || '', sender: 'CUSTOMER', senderName: user.name });
  }

  async createOrOpenChatThread(dto: { businessId?: string; customerId?: string; customerName: string; customerPhone?: string; channel?: string; initialMessage?: string; sender?: 'BUSINESS' | 'CUSTOMER'; senderName?: string }) {
    const state = await this.readLaneChatState(dto.businessId);
    const cleanName = (dto.customerName || 'Guest').trim();
    const cleanPhone = (dto.customerPhone || '').trim();
    let businessName = 'Business';
    try {
      if (dto.businessId) {
        const biz = await this.prisma.business.findUnique({ where: { id: dto.businessId }, select: { name: true } });
        if (biz?.name) businessName = biz.name;
      }
    } catch { }

    let thread = state.threads.find((t: any) =>
      (dto.customerId && t.customerId && t.customerId === dto.customerId) ||
      (cleanPhone && t.customerPhone && t.customerPhone === cleanPhone) ||
      (!cleanPhone && !dto.customerId && t.customerName.toLowerCase() === cleanName.toLowerCase()),
    );

    const nowIso = new Date().toISOString();
    if (!thread) {
      thread = {
        id: `chat-${Date.now()}`,
        businessId: dto.businessId || 'default-business',
        businessName,
        customerId: dto.customerId || null,
        customerName: cleanName,
        customerPhone: cleanPhone || null,
        channel: dto.channel || 'LANE_CHAT',
        unreadCount: 0,
        lastMessage: '',
        updatedAt: nowIso,
        messages: [],
      };
      state.threads.unshift(thread);
    } else if (dto.customerId && !thread.customerId) {
      thread.customerId = dto.customerId;
    }

    if (dto.initialMessage?.trim()) {
      const msg = {
        id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sender: dto.sender || 'BUSINESS',
        senderName: dto.senderName || (dto.sender === 'CUSTOMER' ? cleanName : businessName),
        text: dto.initialMessage.trim(),
        createdAt: nowIso,
      };
      thread.messages = [...(thread.messages || []), msg];
      thread.lastMessage = msg.text;
      thread.updatedAt = nowIso;
    }

    await this.saveLaneChatState(dto.businessId, state);
    this.chatEvents$.next({
      data: {
        type: 'THREAD_UPDATED',
        ...(dto.businessId ? { businessId: dto.businessId } : {}),
        threadId: String(thread.id),
      },
    });
    return { success: true, thread };
  }

  async sendChatMessage(threadId: string, dto: { businessId?: string; text: string; sender?: 'BUSINESS' | 'CUSTOMER'; senderName?: string; type?: string; metadata?: Record<string, unknown> }) {
    let targetBizId = dto.businessId;
    if (!targetBizId) {
      const found = await this.getChatThread(threadId);
      targetBizId = found.thread?.businessId;
    }
    const state = await this.readLaneChatState(targetBizId);
    const thread = state.threads.find((t: any) => t.id === threadId);
    if (!thread) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Chat thread not found', HttpStatus.NOT_FOUND);
    }
    const type = dto.type || 'text';
    if (!['text', 'image', 'booking_card', 'campaign_card', 'status_update'].includes(type)) throw new BadRequestException('Unsupported message type');
    if (type === 'text' && !dto.text?.trim()) throw new BadRequestException('Message cannot be empty');
    if (type === 'image' && !(typeof dto.metadata?.imageUrl === 'string' && (dto.metadata.imageUrl.startsWith('/uploads/chat/') || dto.metadata.imageUrl.startsWith('https://')))) throw new BadRequestException('Upload an image before sending');
    const nowIso = new Date().toISOString();
    const msg = {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sender: dto.sender || 'BUSINESS',
      senderName: dto.senderName || (dto.sender === 'CUSTOMER' ? thread.customerName : 'Business Team'),
      text: (dto.text || '').trim().slice(0, 5000),
      type,
      metadata: dto.metadata || {},
      createdAt: nowIso,
      seen: false,
      seenAt: null as string | null,
    };
    thread.messages = [...(thread.messages || []), msg];
    thread.lastMessage = msg.text || (type === 'image' ? 'Photo' : 'Booking update');
    if (type === 'booking_card') thread.type = 'booking';
    thread.updatedAt = nowIso;
    thread.unreadCount = dto.sender === 'CUSTOMER' ? (thread.unreadCount || 0) + 1 : 0;
    state.threads = [thread, ...state.threads.filter((t: any) => t.id !== threadId)];
    await this.saveLaneChatState(targetBizId, state);
    this.chatEvents$.next({
      data: {
        type: 'MESSAGE_CREATED',
        ...(targetBizId ? { businessId: targetBizId } : {}),
        threadId,
        payload: msg,
      },
    });
    if (msg.sender === 'BUSINESS' && this.push) {
      try {
        const recipient = thread.customerId ? { id: thread.customerId } : thread.customerPhone
          ? await this.prisma.user.findFirst({ where: { phone: thread.customerPhone, isActive: true, deletedAt: null }, select: { id: true } }) : null;
        if (recipient) {
          const devices = await this.prisma.device.findMany({ where: { userId: recipient.id, fcmToken: { not: null } }, select: { fcmToken: true } });
          await this.push.sendToMultipleDevices(devices.map(device => device.fcmToken!), {
            title: thread.businessName || 'New message', body: msg.text || 'Sent a photo',
            data: { type: 'chat', threadId, businessId: targetBizId || '', businessName: thread.businessName || 'Business' },
          });
        }
      } catch (error) { console.warn('Chat push delivery failed', error instanceof Error ? error.message : 'Push unavailable'); }
    }
    return { success: true, message: msg, thread };
  }

  async markChatThreadSeen(threadId: string, dto: { businessId?: string; reader?: 'BUSINESS' | 'CUSTOMER' }) {
    let targetBizId = dto?.businessId;
    if (!targetBizId) {
      try {
        const branches = await this.prisma.branch.findMany({
          where: { deletedAt: null },
          select: { businessId: true, metadata: true },
          take: 100,
        });
        for (const b of branches) {
          const meta = this.jsonObject(b.metadata) as Record<string, any>;
          if (Array.isArray(meta?.laneChat?.threads) && meta.laneChat.threads.some((t: any) => t.id === threadId)) {
            targetBizId = b.businessId;
            break;
          }
        }
      } catch { }
    }

    const state = await this.readLaneChatState(targetBizId);
    const thread = state.threads.find((t: any) => t.id === threadId);
    if (!thread) {
      return { success: false, updated: 0 };
    }

    const reader = dto?.reader === 'CUSTOMER' ? 'CUSTOMER' : 'BUSINESS';
    const targetSender = reader === 'CUSTOMER' ? 'BUSINESS' : 'CUSTOMER';
    const nowIso = new Date().toISOString();
    let updated = 0;

    thread.messages = (thread.messages || []).map((m: any) => {
      if (m.sender === targetSender && !m.seen) {
        updated += 1;
        return { ...m, seen: true, seenAt: nowIso };
      }
      return m;
    });

    if (reader === 'BUSINESS' && (thread.unreadCount || 0) > 0) {
      thread.unreadCount = 0;
      updated += 1;
    }

    if (updated > 0) {
      await this.saveLaneChatState(targetBizId, state);
      this.chatEvents$.next({
        data: {
          type: 'THREAD_SEEN',
          ...(targetBizId ? { businessId: targetBizId } : {}),
          threadId,
          payload: { reader },
        },
      });
    }

    return { success: true, updated, thread };
  }

  async createChatStatus(dto: { businessId?: string; title: string; caption: string; mediaUrl?: string; bgColor?: string; category?: string }) {
    const state = await this.readLaneChatState(dto.businessId);
    await this.pruneLaneChatStatuses(dto.businessId, state);
    let businessName = 'Business';
    try {
      if (dto.businessId) {
        const biz = await this.prisma.business.findUnique({ where: { id: dto.businessId }, select: { name: true } });
        if (biz?.name) businessName = biz.name;
      }
    } catch { }
    const now = new Date();
    const expiresAt = new Date(now.getTime() + STATUS_TTL_MS).toISOString();
    const statusItem = {
      id: `status-${Date.now()}`,
      businessId: dto.businessId || 'default-business',
      businessName,
      title: (dto.title || 'Update').trim(),
      caption: (dto.caption || '').trim(),
      mediaUrl: dto.mediaUrl?.trim() || null,
      bgColor: dto.bgColor || 'from-emerald-600 to-teal-700',
      category: dto.category || 'UPDATE',
      viewsCount: 0,
      createdAt: now.toISOString(),
      expiresAt,
      active: true,
    };
    state.statuses.unshift(statusItem);
    await this.saveLaneChatState(dto.businessId, state);
    this.chatEvents$.next({
      data: {
        type: 'STATUS_UPDATED',
        ...(dto.businessId ? { businessId: dto.businessId } : {}),
        payload: statusItem,
      },
    });
    try {
      const targetBizId = dto.businessId?.trim() || null;
      await this.prisma.auditLog.create({
        data: {
          id: uuidv7(),
          action: 'PLATFORM_NOTIFICATION',
          entityType: 'Notification',
          entityId: uuidv7(),
          requestId: uuidv7(),
          after: {
            targetType: targetBizId ? 'business' : 'all',
            targetValue: targetBizId,
            title: `${businessName} posted a new status`,
            body: statusItem.caption || statusItem.title,
            notificationType: 'status',
            imageUrl: statusItem.mediaUrl || null,
            deepLink: `/chat/status/${encodeURIComponent(statusItem.id)}${targetBizId ? `?businessId=${encodeURIComponent(targetBizId)}` : ''}`,
            businessId: targetBizId,
            businessName,
            statusId: statusItem.id,
          },
        },
      });
      if (this.push && targetBizId) {
        const wallets = await this.prisma.loyaltyWallet.findMany({
          where: { businessId: targetBizId },
          select: { customerId: true },
          take: 500,
        });
        const recipientIds = Array.from(
          new Set([
            ...wallets.map((w) => w.customerId),
            ...(state.threads || []).map((t: any) => String(t.customerId || '')).filter(Boolean),
          ]),
        );
        if (recipientIds.length > 0) {
          const devices = await this.prisma.device.findMany({
            where: { userId: { in: recipientIds }, fcmToken: { not: null } },
            select: { fcmToken: true },
          });
          const tokens = devices.map((d) => d.fcmToken!).filter(Boolean);
          if (tokens.length > 0) {
            await this.push.sendToMultipleDevices(tokens, {
              title: `${businessName} posted a new status`,
              body: statusItem.caption || statusItem.title,
              data: {
                type: 'status',
                statusId: statusItem.id,
                businessId: targetBizId,
                businessName,
              },
            });
          }
        }
      }
    } catch (error) {
      console.warn('Status notification delivery failed', error instanceof Error ? error.message : 'Notification unavailable');
    }
    return { success: true, status: statusItem };
  }

  async deleteChatThread(threadId: string, businessId?: string) {
    const state = await this.readLaneChatState(businessId);
    const before = state.threads.length;
    state.threads = state.threads.filter((t: any) => t.id !== threadId);
    if (state.threads.length !== before) {
      await this.saveLaneChatState(businessId, state);
      this.chatEvents$.next({
        data: { type: 'THREAD_DELETED', threadId, ...(businessId ? { businessId } : {}) },
      });
    }
    return { success: true, deletedId: threadId };
  }

  async deleteChatStatus(id: string, businessId?: string) {
    const state = await this.readLaneChatState(businessId);
    const removed = state.statuses.filter((s: any) => s.id === id);
    state.statuses = state.statuses.filter((s: any) => s.id !== id);
    await this.saveLaneChatState(businessId, state);
    for (const item of removed) {
      if (item?.mediaUrl) {
        await deleteMediaImage(item.mediaUrl, 'statuses');
      }
    }
    this.chatEvents$.next({
      data: { type: 'STATUS_UPDATED', ...(businessId ? { businessId } : {}) },
    });
    return { success: true, deletedId: id };
  }

  async runChatCampaign(dto: { businessId?: string; name: string; audienceSegment: string; channel?: string; message: string; offerCode?: string }) {
    const state = await this.readLaneChatState(dto.businessId);
    let customerCount = state.threads.length;
    try {
      if (dto.businessId) {
        const bookingCount = await this.prisma.hotelBooking.count({ where: { businessId: dto.businessId } });
        if (bookingCount > customerCount) customerCount = bookingCount;
      }
    } catch { }
    const audienceCount = dto.audienceSegment === 'ALL'
      ? customerCount
      : Math.max(0, Math.round(customerCount * (dto.audienceSegment === 'VIP' ? 0.35 : 0.6)));

    const campaign = {
      id: `camp-${Date.now()}`,
      businessId: dto.businessId || 'default-business',
      name: (dto.name || 'Customer Campaign').trim(),
      audienceSegment: dto.audienceSegment || 'ALL',
      audienceCount,
      channel: dto.channel || 'LANE_CHAT',
      message: (dto.message || '').trim(),
      offerCode: dto.offerCode?.trim() || null,
      status: 'SENT',
      sentCount: audienceCount,
      deliveredCount: audienceCount,
      readCount: 0,
      createdAt: new Date().toISOString(),
    };
    state.campaigns.unshift(campaign);
    await this.saveLaneChatState(dto.businessId, state);
    return { success: true, campaign };
  }

  async getPlaceProfile(businessId?: string, branchId?: string, userId?: string) {
    let targetBizId = businessId?.trim() || undefined;
    let branch: any = null;

    try {
      if (branchId) {
        branch = await this.prisma.branch.findFirst({
          where: { id: branchId, deletedAt: null },
          include: {
            business: {
              select: {
                id: true,
                name: true,
                category: true,
                timezone: true,
                industryPacks: { where: { enabled: true }, select: { pack: true } },
              },
            },
          },
        });
        if (branch?.businessId) targetBizId = branch.businessId;
      }

      if (!branch && targetBizId) {
        branch = await this.prisma.branch.findFirst({
          where: { businessId: targetBizId, deletedAt: null },
          orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
          include: {
            business: {
              select: {
                id: true,
                name: true,
                category: true,
                timezone: true,
                industryPacks: { where: { enabled: true }, select: { pack: true } },
              },
            },
          },
        });
      }
    } catch { }

    let hotelProperty: any = null;
    try {
      if (targetBizId) {
        hotelProperty = await this.prisma.hotelProperty.findFirst({
          where: { businessId: targetBizId },
          include: {
            amenities: { include: { amenity: true } },
            policies: { where: { isActive: true }, orderBy: { version: 'desc' }, take: 1 },
            mediaAssets: { orderBy: { sortOrder: 'asc' } },
            storefrontProfile: true,
            roomTypes: {
              where: { isActive: true },
              include: { mediaAssets: { orderBy: { sortOrder: 'asc' } } },
              orderBy: { sort: 'asc' },
            },
          },
        });
      }
    } catch { }

    const meta = this.jsonObject(branch?.metadata ?? null) as Record<string, any>;
    const vibe = await this.getVibeOverview(targetBizId);

    // Build ordered hero media (photos + videos)
    const heroMedia: Array<{ url: string; type: 'IMAGE' | 'VIDEO'; caption?: string; tag?: string }> = [];
    const seenUrls = new Set<string>();
    const addMedia = (url: unknown, type: 'IMAGE' | 'VIDEO' = 'IMAGE', caption?: string, tag?: string) => {
      const clean = typeof url === 'string' ? url.trim() : '';
      if (!clean || seenUrls.has(clean)) return;
      seenUrls.add(clean);
      heroMedia.push({ url: clean, type, ...(caption ? { caption } : {}), ...(tag ? { tag } : {}) });
    };

    if (Array.isArray(meta.coverPhotos)) {
      for (const u of meta.coverPhotos) addMedia(u, 'IMAGE', undefined, 'Hero');
    }
    if (heroMedia.length === 0) {
      addMedia(meta.coverPhoto, 'IMAGE', undefined, 'Cover');
      addMedia(meta.coverUrl, 'IMAGE', undefined, 'Cover');
    }
    if (Array.isArray(meta.highlightPhotos)) {
      for (const h of meta.highlightPhotos) addMedia(h, 'IMAGE', undefined, 'Highlight');
    }
    if (Array.isArray(meta.videos)) {
      for (const v of meta.videos) addMedia(v, 'VIDEO', undefined, 'Video');
    }
    // Include published/active hotel showcase media (rewriting private /uploads/hotel/ paths to public showcase route)
    if (hotelProperty?.storefrontProfile?.coverImage && !/^\/uploads\/hotel\//i.test(hotelProperty.storefrontProfile.coverImage)) {
      addMedia(hotelProperty.storefrontProfile.coverImage, 'IMAGE', undefined, 'Cover');
    }
    if (Array.isArray(hotelProperty?.mediaAssets)) {
      for (const m of hotelProperty.mediaAssets) {
        if (isPrivateHotelMediaTag(m.tag)) continue;
        addMedia(publicHotelMediaUrl(m.id, m.url), m.mediaType === 'VIDEO' ? 'VIDEO' : 'IMAGE', m.caption || undefined, m.tag || undefined);
      }
    }
    if (Array.isArray(hotelProperty?.roomTypes)) {
      for (const rt of hotelProperty.roomTypes) {
        if (Array.isArray(rt.mediaAssets)) {
          for (const rm of rt.mediaAssets) {
            if (isPrivateHotelMediaTag(rm.tag)) continue;
            addMedia(publicHotelMediaUrl(rm.id, rm.url), rm.mediaType === 'VIDEO' ? 'VIDEO' : 'IMAGE', rm.caption || rt.name, 'Room');
          }
        }
      }
    }

    // Highlight images (prefer admin-uploaded highlightPhotos only when present)
    const highlightImages: string[] = [];
    if (Array.isArray(meta.highlightPhotos)) {
      for (const h of meta.highlightPhotos) {
        if (typeof h === 'string' && h.trim()) highlightImages.push(h.trim());
      }
    }
    if (highlightImages.length === 0 && Array.isArray(hotelProperty?.mediaAssets)) {
      for (const m of hotelProperty.mediaAssets) {
        if (isPrivateHotelMediaTag(m.tag)) continue;
        const resolvedUrl = publicHotelMediaUrl(m.id, m.url);
        if (
          m.mediaType !== 'VIDEO' &&
          resolvedUrl &&
          /highlight|feature|exterior|lobby|pool/i.test(String(m.tag || '')) &&
          !highlightImages.includes(resolvedUrl)
        ) {
          highlightImages.push(resolvedUrl);
        }
      }
    }

    // Facilities / Amenities
    const facilitySet = new Set<string>();
    if (Array.isArray(meta.facilities)) {
      for (const f of meta.facilities) {
        if (typeof f === 'string' && f.trim()) facilitySet.add(f.trim());
      }
    }
    if (Array.isArray(hotelProperty?.amenities)) {
      for (const a of hotelProperty.amenities) {
        if (a?.amenity?.name) facilitySet.add(a.amenity.name);
      }
    }
    if (Array.isArray(meta.tags)) {
      for (const t of meta.tags) {
        if (typeof t === 'string' && t.trim()) facilitySet.add(t.trim());
      }
    }

    const hoursResult = nearbyOpeningHours(
      meta.openingHours,
      branch?.business?.timezone || 'Asia/Kolkata',
      new Date(),
      meta.openingHoursTimeFormat ?? meta.timeFormat,
    );
    const openingHoursText = hoursResult.label;
    const weeklyHours = formatWeeklyOpeningHours(
      meta.openingHours,
      meta.openingHoursTimeFormat ?? meta.timeFormat,
    );

    // Policies
    const activePolicy = hotelProperty?.policies?.[0] || null;
    const cancellation = (activePolicy?.cancellation || {}) as Record<string, any>;
    const childPolicy = (activePolicy?.childPolicy || {}) as Record<string, any>;
    const idReq = (activePolicy?.idRequirements || {}) as Record<string, any>;

    const addressParts = [
      branch?.addressLine1 || hotelProperty?.addressLine1,
      branch?.city || hotelProperty?.city,
      branch?.state || hotelProperty?.state,
      branch?.postalCode || hotelProperty?.postalCode,
    ].filter((x) => typeof x === 'string' && x.trim().length > 0);

    const cancellationPolicyText =
      (typeof meta.cancellationPolicy === 'string' && meta.cancellationPolicy.trim())
        ? meta.cancellationPolicy.trim()
        : (cancellation.freeUntilHours != null
          ? `Free cancellation up to ${cancellation.freeUntilHours} hours before check-in`
          : '');

    const idRequirementText =
      (typeof meta.idRequirement === 'string' && meta.idRequirement.trim())
        ? meta.idRequirement.trim()
        : (idReq.localIdAllowed === false
          ? 'Outstation / Passport ID required'
          : idReq.localIdAllowed === true
            ? 'Valid Government ID accepted'
            : '');

    const resolvedCategory = String(branch?.business?.category || (hotelProperty ? 'HOTEL' : 'BUSINESS')).toUpperCase();
    const isHotelCategory = isHotelStayCategory(resolvedCategory) || Boolean(hotelProperty);

    // Loyalty program & customer balance for this business
    let loyalty: Record<string, unknown> | null = null;
    if (targetBizId) {
      try {
        const prog = await this.prisma.loyaltyProgram.findUnique({ where: { businessId: targetBizId } });
        if (prog && prog.isActive) {
          const cfg = this.parseLoyaltyConfig(prog.config);
          let userPoints = 0;
          let userStamps = 0;
          if (userId) {
            const [wallet, salesCount, checkinCount] = await Promise.all([
              this.prisma.loyaltyWallet.findUnique({
                where: { businessId_customerId: { businessId: targetBizId, customerId: userId } },
                select: { pointsBalance: true },
              }),
              this.prisma.salesDocument.count({ where: { businessId: targetBizId, customerId: userId, status: { in: ['FINALIZED', 'PARTIALLY_PAID', 'PAID'] } } }),
              this.prisma.auditLog.count({ where: { businessId: targetBizId, actorId: userId, action: 'customer.checkin' } }),
            ]);
            userPoints = wallet?.pointsBalance ?? 0;
            userStamps = salesCount + checkinCount;
          }
          const earnRate = Number(prog.earnPointsPerRupee ?? 0);
          loyalty = {
            programName: prog.name,
            isActive: prog.isActive,
            earnPointsPerRupee: earnRate,
            pointsPer100: Math.round(earnRate * 100 * 10) / 10,
            redemptionValuePerPoint: Number(prog.redemptionValuePerPoint ?? 0),
            minRedeemPoints: prog.minRedeemPoints,
            maxRedeemPercent: Number(prog.maxRedeemPercent ?? 0),
            pointsValidityDays: prog.pointsValidityDays,
            stampCard: cfg.stampCard,
            rewards: cfg.rewards,
            coupons: cfg.coupons,
            tiers: cfg.tiers,
            userPoints,
            userStamps,
          };
        }
      } catch { }
    }

    const rawLat = branch?.latitude ? Number(branch.latitude) : (hotelProperty?.latitude ? Number(hotelProperty.latitude) : null);
    const rawLng = branch?.longitude ? Number(branch.longitude) : (hotelProperty?.longitude ? Number(hotelProperty.longitude) : null);
    const fallbackSeed = targetBizId || branch?.id || hotelProperty?.id || '';
    const isPuriFallback = /puri/i.test(branch?.business?.name || hotelProperty?.name || '') || /puri/i.test(branch?.city || hotelProperty?.city || '');
    const resolvedLat = rawLat ?? (fallbackSeed ? Number(((isPuriFallback ? 19.8135 : 20.2961) + (((Math.abs(fallbackSeed.charCodeAt(0) * 31) % 100) - 50) * 0.0004)).toFixed(6)) : null);
    const resolvedLng = rawLng ?? (fallbackSeed ? Number(((isPuriFallback ? 85.8312 : 85.8245) + (((Math.abs(fallbackSeed.charCodeAt(fallbackSeed.length - 1) * 31) % 100) - 50) * 0.0004)).toFixed(6)) : null);

    let ownerPhone = '';
    if (!(meta.phone || branch?.phone || hotelProperty?.contactPhone) && targetBizId) {
      try {
        const owner = await this.prisma.membership.findFirst({
          where: { businessId: targetBizId, isActive: true, deletedAt: null, user: { phone: { not: null } } },
          orderBy: { createdAt: 'asc' },
          select: { user: { select: { phone: true } } },
        });
        ownerPhone = owner?.user?.phone || '';
      } catch { }
    }

    return {
      businessId: targetBizId || '',
      branchId: branch?.id || '',
      businessName: branch?.business?.name || hotelProperty?.name || branch?.name || '',
      category: branch?.business?.category || (hotelProperty ? 'HOTEL' : 'BUSINESS'),
      phone: String(meta.phone || branch?.phone || hotelProperty?.contactPhone || ownerPhone || '').trim(),
      address: addressParts.join(', '),
      latitude: resolvedLat,
      longitude: resolvedLng,
      openingHours: openingHoursText,
      openingHoursTimeFormat: hoursResult.timeFormat,
      isOpen: hoursResult.isOpen,
      weeklyHours,
      tagline: typeof meta.tagline === 'string' ? meta.tagline.trim() : '',
      logoUrl: typeof meta.logoUrl === 'string' && meta.logoUrl.trim() ? meta.logoUrl.trim() : null,
      website: typeof meta.website === 'string' ? meta.website.trim() : '',
      instagram: typeof meta.instagram === 'string' ? meta.instagram.trim() : '',
      facebook: typeof meta.facebook === 'string' ? meta.facebook.trim() : '',
      socialLinks: Array.isArray(meta.socialLinks) ? meta.socialLinks : [],
      about:
        (typeof meta.description === 'string' && meta.description.trim())
          ? meta.description.trim()
          : (hotelProperty?.description ||
            hotelProperty?.storefrontProfile?.description ||
            (typeof meta.tagline === 'string' ? meta.tagline : '')),
      heroMedia,
      highlightImages,
      facilities: Array.from(facilitySet),
      facilityIcons:
        meta.facilityIcons && typeof meta.facilityIcons === 'object' && !Array.isArray(meta.facilityIcons)
          ? meta.facilityIcons
          : {},
      policies: {
        sectionTitle: (typeof meta.policySectionTitle === 'string' && meta.policySectionTitle.trim()) ? meta.policySectionTitle.trim() : '',
        secondaryLabel: (typeof meta.policySecondaryLabel === 'string' && meta.policySecondaryLabel.trim()) ? meta.policySecondaryLabel.trim() : '',
        cancellationLabel: (typeof meta.policyCancellationLabel === 'string' && meta.policyCancellationLabel.trim()) ? meta.policyCancellationLabel.trim() : '',
        checkInTime: isHotelCategory
          ? ((typeof meta.checkInTime === 'string' && meta.checkInTime.trim()) ? meta.checkInTime.trim() : (hotelProperty?.checkInTime || '14:00'))
          : '',
        checkOutTime: isHotelCategory
          ? ((typeof meta.checkOutTime === 'string' && meta.checkOutTime.trim()) ? meta.checkOutTime.trim() : (hotelProperty?.checkOutTime || '11:00'))
          : '',
        houseRules: (typeof meta.houseRules === 'string' && meta.houseRules.trim()) ? meta.houseRules.trim() : (hotelProperty?.houseRules || ''),
        cancellationPolicy: cancellationPolicyText,
        idRequirement: idRequirementText,
        freeCancellationHours: cancellation.freeUntilHours ?? null,
        localIdAllowed: idReq.localIdAllowed ?? null,
        freeChildAgeMax: childPolicy.freeAgeMax ?? null,
        customPolicies: Array.isArray(meta.policies) ? meta.policies : [],
      },
      vibe,
      loyalty,
      roomTypesCount: Array.isArray(hotelProperty?.roomTypes) ? hotelProperty.roomTypes.length : 0,
    };
  }
}
