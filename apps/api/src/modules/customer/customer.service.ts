/* eslint-disable @typescript-eslint/explicit-function-return-type */
import { HttpStatus, Injectable } from '@nestjs/common';
import { ClientPlatform, Prisma } from '@prisma/client';
import * as argon2 from 'argon2';
import { v7 as uuidv7 } from 'uuid';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';
import { PrismaService } from '../../database/prisma.service';
import type {
  ChangeCustomerPasswordDto,
  GenerateReviewDto,
  RegisterPushDeviceDto,
  SubmitCheckInDto,
  UpdateCustomerProfileDto,
} from './customer.dto';

@Injectable()
export class CustomerService {
  constructor(private readonly prisma: PrismaService) {}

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
  }

  async dashboard(userId: string) {
    const user = await this.requireUser(userId);
    const [businesses, loyaltyWallets] = await Promise.all([
      this.prisma.business.findMany({ where: { status: 'ACTIVE', deletedAt: null }, orderBy: { name: 'asc' }, take: 100 }),
      this.prisma.loyaltyWallet.findMany({ where: { customerId: userId } }),
    ]);
    const walletByBusiness = new Map(loyaltyWallets.map((wallet) => [wallet.businessId, wallet]));
    return {
      customerName: user.name,
      wallets: businesses.map((business) => ({
        businessId: business.id, businessName: business.name, points: walletByBusiness.get(business.id)?.pointsBalance ?? 0, stamps: 0,
        target: 0, loyaltyType: walletByBusiness.has(business.id) ? 'POINTS' : 'NONE',
        rewardTitle: business.category ?? 'Registered business', icons: {},
      })),
      rewards: [], coupons: [], recentVisits: [], bannerUrls: [], updatedAt: new Date().toISOString(),
    };
  }

  async nearby(latitude?: number, longitude?: number) {
    const branches = await this.prisma.branch.findMany({
      where: { isActive: true, deletedAt: null, business: { status: 'ACTIVE', deletedAt: null } },
      include: { business: true }, orderBy: [{ business: { name: 'asc' } }, { name: 'asc' }], take: 100,
    });
    return { items: branches.filter((b) => b.latitude !== null && b.longitude !== null).map((b) => {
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
    await this.prisma.auditLog.create({ data: {
      id: uuidv7(), businessId: branch.businessId, actorId: userId, action: 'customer.checkin', entityType: 'checkin',
      entityId: checkInId, requestId: uuidv7(), after: { branchId: branch.id, tokenAccepted: true, occurredAt: occurredAt.toISOString() },
    } });
    return { checkInId, businessId: branch.businessId, businessName: branch.business.name, branchName: branch.name,
      message: 'Check-in recorded', pointsEarned: 0, stampsEarned: 0, approvalPending: false, occurredAt: occurredAt.toISOString() };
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
}
