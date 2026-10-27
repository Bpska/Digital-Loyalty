/* eslint-disable @typescript-eslint/explicit-function-return-type */
import { HttpStatus, Injectable } from '@nestjs/common';
import { ClientPlatform, Prisma } from '@prisma/client';
import * as argon2 from 'argon2';
import { v7 as uuidv7 } from 'uuid';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';
import { PrismaService } from '../../database/prisma.service';
import { RedisCacheService } from '../../infrastructure/redis/redis-cache.service';
import type {
  ChangeCustomerPasswordDto,
  CustomerPageDto,
  GenerateReviewDto,
  NearbyBranchesQueryDto,
  RegisterPushDeviceDto,
  SubmitCheckInDto,
  UpdateCustomerProfileDto,
} from './customer.dto';

@Injectable()
export class CustomerService {
  constructor(private readonly prisma: PrismaService, private readonly cache: RedisCacheService) {}

  async profile(userId: string) {
    const user = await this.requireUser(userId);
    return this.toProfile(user);
  }

  async updateProfile(userId: string, dto: UpdateCustomerProfileDto) {
    const email = dto.email.trim().toLowerCase();
    const duplicate = await this.prisma.user.findFirst({ where: { email, id: { not: userId }, deletedAt: null }, select: { id: true } });
    if (duplicate) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Email is already in use', HttpStatus.CONFLICT);
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: { name: dto.name.trim(), email },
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
    await this.prisma.$transaction([
      this.prisma.authSession.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: now, revokeReason: 'account_deleted' } }),
      this.prisma.user.update({ where: { id: userId }, data: { isActive: false, deletedAt: now, purgeAfter: new Date(now.getTime() + 30 * 86400000) } }),
    ]);
    await this.cache.delPattern(`customer:${userId}:*`);
  }

  async dashboard(userId: string) {
    return this.cache.wrap(`customer:${userId}:dashboard:v2`, 60, async () => {
      const user = await this.requireUser(userId);
      const loyaltyWallets = await this.prisma.loyaltyWallet.findMany({
        where: { customerId: userId }, orderBy: { updatedAt: 'desc' }, take: 50,
        select: { businessId: true, pointsBalance: true },
      });
      const businessIds = loyaltyWallets.map((wallet) => wallet.businessId);
      const businesses = businessIds.length ? await this.prisma.business.findMany({
        where: { id: { in: businessIds }, status: 'ACTIVE', deletedAt: null },
        select: { id: true, name: true, category: true },
      }) : [];
      const businessById = new Map(businesses.map((business) => [business.id, business]));
      return {
        customerName: user.name,
        wallets: loyaltyWallets.flatMap((wallet) => {
          const business = businessById.get(wallet.businessId);
          return business ? [{ businessId: business.id, businessName: business.name, points: wallet.pointsBalance, stamps: 0,
            target: 0, loyaltyType: 'POINTS', rewardTitle: business.category ?? 'Registered business', icons: {} }] : [];
        }),
        rewards: [], coupons: [], recentVisits: [], bannerUrls: [], updatedAt: new Date().toISOString(),
      };
    });
  }

  async nearby(query: NearbyBranchesQueryDto) {
    const { latitude, longitude, limit, north, south, east, west } = query;
    const hasBounds = north !== undefined && south !== undefined && east !== undefined && west !== undefined && north >= south;
    const locationScope = latitude === undefined || longitude === undefined ? 'all' : `${latitude.toFixed(2)}:${longitude.toFixed(2)}`;
    const boundsScope = hasBounds ? `${north.toFixed(5)}:${south.toFixed(5)}:${east.toFixed(5)}:${west.toFixed(5)}` : 'unbounded';
    return this.cache.wrap(`public:nearby:v3:${locationScope}:${boundsScope}:limit:${limit}`, 120, async () => {
      const branches = await this.prisma.branch.findMany({
      where: { isActive: true, deletedAt: null,
        latitude: hasBounds ? { gte: south, lte: north } : { not: null },
        longitude: hasBounds && west <= east ? { gte: west, lte: east } : { not: null },
        ...(hasBounds && west > east ? { OR: [{ longitude: { gte: west } }, { longitude: { lte: east } }] } : {}),
        business: { status: 'ACTIVE', deletedAt: null } },
      select: { id: true, businessId: true, name: true, phone: true, addressLine1: true, addressLine2: true, city: true,
        state: true, postalCode: true, latitude: true, longitude: true, business: { select: { name: true, category: true } } },
      orderBy: [{ business: { name: 'asc' } }, { name: 'asc' }], take: limit,
    });
    return { items: branches.map((b) => {
      const branchLatitude = Number(b.latitude);
      const branchLongitude = Number(b.longitude);
      return {
        id: b.id, businessId: b.businessId, businessName: b.business.name, branchName: b.name,
        address: [b.addressLine1, b.addressLine2, b.city, b.state, b.postalCode].filter(Boolean).join(', '),
        latitude: branchLatitude, longitude: branchLongitude, phone: b.phone, category: b.business.category,
        icons: {},
        ...(latitude === undefined || longitude === undefined ? {} : { distanceKm: this.distanceKm(latitude, longitude, branchLatitude, branchLongitude) }),
      };
    }) };
    });
  }

  async rewardsSummary(userId: string, query: CustomerPageDto) {
    const page = await this.pointsHistory(userId, query);
    return { rewards: [], points: page.items, pointsCursor: page.nextCursor, updatedAt: new Date().toISOString() };
  }

  async historySummary(userId: string, query: CustomerPageDto) {
    const key = `customer:${userId}:history:v2:${query.business ?? 'all'}:${query.cursor ?? 'first'}:${query.limit}`;
    return this.cache.wrap(key, 30, async () => {
      const [visits, loyalty] = await Promise.all([this.checkInHistory(userId, query, false), this.loyaltyHistory(userId, query, false)]);
      return { visits: visits.items, loyalty: loyalty.items, visitsCursor: visits.nextCursor, loyaltyCursor: loyalty.nextCursor,
        updatedAt: new Date().toISOString() };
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
      return { items: page.map((row, index) => ({ id: row.id, businessName: businesses.get(row.businessId ?? '') ?? 'Business',
        branchName: branchNames.get(String(afterValues[index]?.branchId)) ?? 'Branch', occurredAt: row.createdAt.toISOString(),
        summary: 'Check-in recorded', status: 'completed' })), nextCursor: rows.length > query.limit ? page.at(-1)!.id : null };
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
      return { items: page.map((row) => ({ id: row.id, businessName: businesses.get(row.businessId) ?? 'Business',
        occurredAt: row.createdAt.toISOString(), status: 'approved', requestedPoints: Math.abs(row.points),
        approvedPoints: row.type === 'EARN' ? row.points : -Math.abs(row.points), stamps: 0 })),
        nextCursor: rows.length > query.limit ? page.at(-1)!.id : null };
    };
    return useCache ? this.cache.wrap(key, 30, fetcher) : fetcher();
  }

  async pointsHistory(userId: string, query: CustomerPageDto) {
    const result = await this.loyaltyHistory(userId, query);
    return { items: result.items.map((item) => ({ id: item.id, businessName: item.businessName, delta: item.approvedPoints,
      reason: item.approvedPoints >= 0 ? 'Points earned' : 'Points redeemed', occurredAt: item.occurredAt })), nextCursor: result.nextCursor };
  }

  async order(userId: string, id: string) {
    const order = await this.prisma.salesDocument.findFirst({
      where: { id, createdBy: userId, docType: 'ORDER' },
      select: { id: true, docNo: true, status: true, version: true, subtotal: true, grandTotal: true,
        createdAt: true, diningTableId: true,
        lines: { select: { id: true, kitchenStatus: true } } },
    });
    if (!order) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Order not found', HttpStatus.NOT_FOUND);
    const kitchenStatuses = order.lines.map((line) => line.kitchenStatus).filter(Boolean);
    const status = kitchenStatuses.includes('READY') ? 'READY'
      : kitchenStatuses.includes('PREPARING') ? 'PREPARING'
      : kitchenStatuses.length && kitchenStatuses.every((value) => value === 'SERVED') ? 'SERVED'
      : order.status;
    return { id: order.id, orderNumber: order.docNo ?? order.id, tableNumber: order.diningTableId ?? '', status,
      version: order.version, subtotal: order.subtotal, tax: order.grandTotal.minus(order.subtotal), grandTotal: order.grandTotal,
      createdAt: order.createdAt.toISOString() };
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
    const earnRate = program?.earnPointsPerRupee ? Number(program.earnPointsPerRupee) : 0.10;
    const spendPoints = dto.billAmount && dto.billAmount > 0 ? Math.floor(dto.billAmount * earnRate) : 0;
    const visitPoints = alreadyVisitedToday ? 0 : 25;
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

      // Fast Redis cache for wallet points
      await this.cache.set(`customer:${userId}:wallet:${branch.businessId}`, wallet.pointsBalance, 3600);
    }

    await this.prisma.auditLog.create({ data: {
      id: uuidv7(), businessId: branch.businessId, actorId: userId, action: 'customer.checkin', entityType: 'checkin',
      entityId: checkInId, requestId: uuidv7(), after: {
        branchId: branch.id,
        tokenAccepted: true,
        pointsEarned: totalPointsEarned,
        occurredAt: occurredAt.toISOString(),
      },
    } });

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

  emptyItems() { return { items: [] }; }

  private profileSelect() {
    return { id: true, name: true, email: true, phone: true, avatarKey: true, createdAt: true } satisfies Prisma.UserSelect;
  }

  private async requireUser(userId: string) {
    const user = await this.prisma.user.findFirst({ where: { id: userId, isActive: true, deletedAt: null }, select: this.profileSelect() });
    if (!user) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Customer not found', HttpStatus.NOT_FOUND);
    return user;
  }

  private toProfile(user: { id: string; name: string; email: string | null; phone: string | null; avatarKey: string | null; createdAt: Date }) {
    return { id: user.id, name: user.name, email: user.email ?? '', phone: user.phone ?? '', avatarUrl: user.avatarKey, createdAt: user.createdAt.toISOString() };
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
}
