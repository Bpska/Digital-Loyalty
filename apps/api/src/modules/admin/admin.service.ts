import { saveMediaImage } from '../../common/media-image';
import { ConflictException, HttpStatus, Injectable, Logger, NotFoundException, Optional } from '@nestjs/common';
import { AuditService } from '../../common/audit/audit.service';
import { sanitizeAuditValue } from '../../common/audit/audit-sanitizer';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';
import type { AuthPrincipal } from '../../common/http/request-context';
import { allocateBusinessCode, isValidBusinessCode } from '../../common/utils/business-code';
import { PrismaService } from '../../database/prisma.service';
import { PushNotificationService } from '../../infrastructure/push/push-notification.service';
import { BusinessStatus, PlatformRole, Prisma } from '@prisma/client';
import { randomBytes, randomUUID } from 'crypto';
import * as argon2 from 'argon2';
import { packForCategory } from '../setup/industry-pack';

const isUuid = (v: string): boolean =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);

/** Platform-level key used in auditLog to store global admin configs (coupons, ad banners). */
const PLATFORM_COUPON_ACTION = 'PLATFORM_COUPON';
const PLATFORM_AD_ACTION = 'PLATFORM_AD_BANNER';
const PLATFORM_NOTIFICATION_ACTION = 'PLATFORM_NOTIFICATION';
const FRAUD_CHECKIN_ACTION = 'FRAUD_CHECKIN';

@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly push: PushNotificationService,
    @Optional() private readonly audit?: AuditService,
  ) {}

  // ─────────────────────────────────────────────────────────────────────────────
  // 1. Dashboard Aggregates — real DB only, no hardcoded fallbacks
  // ─────────────────────────────────────────────────────────────────────────────
  async getStats() {
    const invoices: Prisma.SalesDocumentWhereInput = { docType: 'INVOICE', status: { in: ['FINALIZED', 'PARTIALLY_PAID', 'PAID'] } };
    const [totalBusinesses, activeBusinesses, pendingBusinesses, suspendedBusinesses, totalCustomers, activeCustomers, sales, subscriptions, redeemed, programs] = await Promise.all([
      this.prisma.business.count({ where: { deletedAt: null } }),
      this.prisma.business.count({ where: { status: 'ACTIVE', deletedAt: null } }),
      this.prisma.business.count({ where: { status: 'PENDING', deletedAt: null } }),
      this.prisma.business.count({ where: { status: 'SUSPENDED', deletedAt: null } }),
      this.prisma.user.count({ where: { deletedAt: null } }),
      this.prisma.user.count({ where: { isActive: true, deletedAt: null } }),
      this.prisma.salesDocument.aggregate({ where: invoices, _sum: { grandTotal: true } }),
      this.prisma.subscription.findMany({ where: { status: 'ACTIVE', deletedAt: null, currentPeriodEnd: { gt: new Date() } }, select: { plan: { select: { priceMonthly: true } } } }),
      this.prisma.loyaltyTransaction.count({ where: { type: 'REDEEM' } }),
      this.prisma.loyaltyProgram.count({ where: { isActive: true } }),
    ]);
    return { totalBusinesses, activeBusinesses, pendingBusinesses, suspendedBusinesses, totalCustomers, activeCustomers,
      activeSubscriptions: subscriptions.length, totalRevenue: Number(sales._sum.grandTotal ?? 0),
      monthlyMRR: subscriptions.reduce((sum, item) => sum + Number(item.plan.priceMonthly), 0), totalRewardsRedeemed: redeemed, activeLoyaltyPrograms: programs };
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 2. Real Businesses from DB
  // ─────────────────────────────────────────────────────────────────────────────
  async getBusinesses(params: {
    page?: number | undefined;
    limit?: number | undefined;
    search?: string | undefined;
    status?: string | undefined;
  }) {
    const page = params.page ? Number(params.page) : 1;
    const limit = params.limit ? Number(params.limit) : 10;
    const skip = (page - 1) * limit;

    const where: Prisma.BusinessWhereInput = {};
    if (params.status && params.status !== 'ALL') {
      where.status = params.status as BusinessStatus;
    }
    if (params.search?.trim()) {
      const q = params.search.trim();
      if (isValidBusinessCode(q)) {
        where.businessCode = q;
      } else {
        where.OR = [
          { businessCode: { contains: q } },
          { name: { contains: q, mode: 'insensitive' } },
          { legalName: { contains: q, mode: 'insensitive' } },
          { slug: { contains: q, mode: 'insensitive' } },
        ];
      }
    }

    const [items, total] = await Promise.all([
      this.prisma.business.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          subscriptions: {
            include: { plan: true },
            take: 1,
            orderBy: { createdAt: 'desc' },
          },
          branches: { take: 1, orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }] },
          memberships: {
            where: { role: 'OWNER', deletedAt: null },
            include: { user: { select: { email: true, phone: true } } },
            take: 1,
          },
        },
      }),
      this.prisma.business.count({ where }),
    ]);

    const formatted = items.map((b) => ({
      id: b.id,
      businessCode: b.businessCode,
      name: b.name,
      category: b.category ?? 'General',
      phone: b.branches[0]?.phone || b.memberships[0]?.user?.phone || null,
      email: b.memberships[0]?.user?.email ?? null,
      address: b.branches[0]?.addressLine1
        ? `${b.branches[0].addressLine1}${b.branches[0].city ? ', ' + b.branches[0].city : ''}`
        : null,
      status: b.status,
      subscriptionTier: b.subscriptions[0]?.plan?.name ?? null,
      createdAt: b.createdAt.toISOString(),
    }));

    return { items: formatted, total, page, limit };
  }

  async getBusinessDetail(idOrCode: string) {
    const trimmed = idOrCode.trim();
    const where: Prisma.BusinessWhereUniqueInput = isValidBusinessCode(trimmed)
      ? { businessCode: trimmed }
      : isUuid(trimmed)
        ? { id: trimmed }
        : (() => {
            throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Invalid business identifier', HttpStatus.BAD_REQUEST);
          })();

    const b = await this.prisma.business.findUnique({
      where,
      include: {
        subscriptions: {
          include: { plan: true },
          take: 1,
          orderBy: { createdAt: 'desc' },
        },
        branches: { take: 5, orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }] },
        memberships: {
          where: { role: 'OWNER', deletedAt: null },
          include: { user: { select: { id: true, name: true, email: true, phone: true } } },
          take: 1,
        },
      },
    });
    if (!b) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Business not found', HttpStatus.NOT_FOUND);
    }

    return {
      id: b.id,
      businessCode: b.businessCode,
      name: b.name,
      legalName: b.legalName,
      slug: b.slug,
      category: b.category ?? 'General',
      status: b.status,
      phone: b.branches[0]?.phone || b.memberships[0]?.user?.phone || null,
      email: b.memberships[0]?.user?.email ?? null,
      ownerName: b.memberships[0]?.user?.name ?? null,
      address: b.branches[0]?.addressLine1
        ? `${b.branches[0].addressLine1}${b.branches[0].city ? ', ' + b.branches[0].city : ''}`
        : null,
      subscriptionTier: b.subscriptions[0]?.plan?.name ?? null,
      createdAt: b.createdAt.toISOString(),
      updatedAt: b.updatedAt.toISOString(),
    };
  }

  async updateBusinessStatus(
    id: string,
    status: BusinessStatus,
    reason?: string | undefined,
    principal?: AuthPrincipal,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const prior = await tx.business.findUnique({
        where: { id },
        select: { id: true, businessCode: true, name: true, status: true },
      });
      if (!prior) {
        throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Business not found', HttpStatus.NOT_FOUND);
      }
      const updated = await tx.business.update({
        where: { id },
        data: { status },
      });
      await this.audit?.record(
        {
          businessId: id,
          businessCode: updated.businessCode,
          actorId: principal?.userId,
          actorRole: principal?.platformRole || 'SUPER_ADMIN',
          sourcePanel: 'MASTER_PANEL',
          action: `BUSINESS_STATUS_${status}`,
          entityType: 'Business',
          entityId: id,
          recordId: id,
          before: { status: prior.status },
          after: { status: updated.status, reason: reason ?? 'Super Admin update' },
        },
        tx,
      );
      return updated;
    });
  }

  async updateBusinessDescription(id: string, description: string, principal?: AuthPrincipal) {
    const branch = await this.prisma.branch.findFirst({ where: { businessId: id, isPrimary: true } });
    if (!branch) throw new NotFoundException('Branch not found');
    await this.audit?.record({
      businessId: id,
      actorId: principal?.userId,
      actorRole: principal?.platformRole || 'SUPER_ADMIN',
      sourcePanel: 'MASTER_PANEL',
      action: 'BUSINESS_DESCRIPTION_UPDATE',
      entityType: 'Business',
      entityId: id,
      recordId: id,
      after: { description },
    });
    return { id, description };
  }

  async updateLoyaltySettings(id: string, pointsPerRupee: number, principal?: AuthPrincipal) {
    await this.prisma.$transaction(async (tx) => {
      const program = await tx.loyaltyProgram.findFirst({ where: { businessId: id } });
      const before = program ? { earnPointsPerRupee: Number(program.earnPointsPerRupee) } : null;
      const saved = program
        ? await tx.loyaltyProgram.update({
            where: { id: program.id },
            data: { earnPointsPerRupee: pointsPerRupee },
          })
        : await tx.loyaltyProgram.create({
            data: {
              id: randomUUID(),
              businessId: id,
              name: 'Loyalty',
              earnPointsPerRupee: pointsPerRupee,
              isActive: true,
            },
          });
      await this.audit?.record(
        {
          businessId: id,
          actorId: principal?.userId,
          actorRole: principal?.platformRole || 'SUPER_ADMIN',
          sourcePanel: 'MASTER_PANEL',
          action: 'BUSINESS_LOYALTY_SETTINGS_UPDATED',
          entityType: 'LoyaltyProgram',
          entityId: saved.id,
          recordId: saved.id,
          before,
          after: { earnPointsPerRupee: pointsPerRupee },
        },
        tx,
      );
    });
    return { id, pointsPerRupee };
  }

  async deleteBusiness(id: string, principal?: AuthPrincipal) {
    await this.prisma.$transaction(async (tx) => {
      const prior = await tx.business.findUnique({ where: { id }, select: { status: true, businessCode: true } });
      if (!prior) throw new NotFoundException('Business not found');
      await tx.business.update({
        where: { id },
        data: { status: BusinessStatus.SUSPENDED },
      });
      await this.audit?.record(
        {
          businessId: id,
          businessCode: prior.businessCode,
          actorId: principal?.userId,
          actorRole: principal?.platformRole || 'SUPER_ADMIN',
          sourcePanel: 'MASTER_PANEL',
          action: 'BUSINESS_DELETE',
          entityType: 'Business',
          entityId: id,
          recordId: id,
          before: { status: prior.status },
          after: { status: BusinessStatus.SUSPENDED },
        },
        tx,
      );
    });
    return { success: true };
  }

  async restoreBusiness(id: string, principal?: AuthPrincipal) {
    return this.prisma.$transaction(async (tx) => {
      const prior = await tx.business.findUnique({ where: { id }, select: { status: true, businessCode: true } });
      if (!prior) throw new NotFoundException('Business not found');
      const updated = await tx.business.update({
        where: { id },
        data: { status: BusinessStatus.ACTIVE },
      });
      await this.audit?.record(
        {
          businessId: id,
          businessCode: updated.businessCode,
          actorId: principal?.userId,
          actorRole: principal?.platformRole || 'SUPER_ADMIN',
          sourcePanel: 'MASTER_PANEL',
          action: 'BUSINESS_RESTORE',
          entityType: 'Business',
          entityId: id,
          recordId: id,
          before: { status: prior.status },
          after: { status: BusinessStatus.ACTIVE },
        },
        tx,
      );
      return updated;
    });
  }

  async createBusiness(
    data: {
      name: string;
      category?: string | undefined;
      email?: string | undefined;
      phone?: string | undefined;
      address?: string | undefined;
      city?: string | undefined;
      state?: string | undefined;
      subscriptionTier?: string | undefined;
    },
    principal?: AuthPrincipal,
  ) {
    const email = data.email?.trim().toLowerCase() || '';
    const phone = (data.phone ?? '').replace(/[\s-]/g, '').replace(/^(\+91|91(?=\d{10}$))/, '');
    const category = data.category?.trim() || 'CAFE';
    const existingOwner = email ? await this.prisma.user.findUnique({ where: { email }, select: { id: true } }) : null;
    if (email && !existingOwner && phone && await this.prisma.user.findFirst({ where: { phone: { in: [phone, `+91${phone}`] } }, select: { id: true } })) {
      throw new ConflictException('That phone number already belongs to another account.');
    }
    // Shown to the admin once; only the hash is stored.
    const temporaryPassword = email && !existingOwner ? `Hl@${randomBytes(9).toString('base64url')}7` : null;
    const passwordHash = temporaryPassword ? await argon2.hash(temporaryPassword, { type: argon2.argon2id }) : null;
    const plan = email && data.subscriptionTier ? await this.prisma.plan.findFirst({ where: { isActive: true, code: { equals: data.subscriptionTier, mode: 'insensitive' } }, select: { id: true } }) : null;
    const slug = data.name.toLowerCase().replace(/[^a-z0-9]/g, '-') + '-' + Math.floor(Math.random() * 1000);
    const bizId = randomUUID();
    const pack = packForCategory(category);
    const branchId = randomUUID();

    return this.prisma.$transaction(async (tx) => {
      const businessCode = await allocateBusinessCode(tx, bizId);
      const newBiz = await tx.business.create({
        data: {
          id: bizId,
          businessCode,
          name: data.name.trim(),
          slug,
          category,
          status: BusinessStatus.ACTIVE,
        },
      });

      await tx.branch.create({
        data: {
          id: branchId,
          businessId: newBiz.id,
          name: data.address ? `${data.name} Main` : 'Main Branch',
          code: 'MAIN',
          addressLine1: data.address ?? '',
          city: data.city?.trim() || 'Bhubaneswar',
          state: data.state?.trim() || 'Odisha',
          postalCode: '000000',
          phone,
          isPrimary: true,
          isActive: true,
        },
      });

      await tx.businessIndustryPack.create({
        data: {
          id: randomUUID(),
          businessId: newBiz.id,
          pack,
          enabled: true,
          settings: pack === 'CAFE' || pack === 'RESTAURANT' ? { tableService: true, kitchenRouting: true } : {},
        },
      });

      await this.audit?.record(
        {
          businessId: newBiz.id,
          businessCode,
          actorId: principal?.userId,
          actorRole: principal?.platformRole || 'SUPER_ADMIN',
          sourcePanel: 'MASTER_PANEL',
          action: 'BUSINESS_CREATE',
          entityType: 'Business',
          entityId: newBiz.id,
          recordId: newBiz.id,
          after: { businessCode, name: newBiz.name, category: newBiz.category, status: newBiz.status },
        },
        tx,
      );

      if (email) {
        const ownerId = existingOwner?.id ?? randomUUID();
        if (!existingOwner) await tx.user.create({ data: { id: ownerId, name: data.name.trim().slice(0, 160), email, phone: phone || null, passwordHash: passwordHash! } });
        await tx.membership.create({ data: { id: randomUUID(), businessId: newBiz.id, userId: ownerId, role: 'OWNER' } });
        if (plan) {
          const start = new Date();
          const trialEnd = new Date(start.getTime() + 14 * 24 * 60 * 60 * 1000);
          await tx.subscription.create({ data: { id: randomUUID(), businessId: newBiz.id, planId: plan.id, status: 'TRIAL', currentPeriodStart: start, currentPeriodEnd: trialEnd, trialEndsAt: trialEnd } });
        }
        if (pack === 'CAFE' || pack === 'RESTAURANT') {
          await tx.businessTaxProfile.create({ data: { id: randomUUID(), businessId: newBiz.id, registration: 'UNREGISTERED', stateCode: '21', defaultPlaceOfSupply: '21', effectiveFrom: new Date() } });
        }
      }

      return email ? { ...newBiz, ownerLogin: { email, temporaryPassword } } : newBiz;
    });
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 3. Real Users from DB
  // ─────────────────────────────────────────────────────────────────────────────
  async getUsers(params: {
    page?: number | undefined;
    limit?: number | undefined;
    search?: string | undefined;
    role?: string | undefined;
  }) {
    const page = params.page ? Number(params.page) : 1;
    const limit = params.limit ? Number(params.limit) : 10;
    const skip = (page - 1) * limit;

    const where: any = {
      deletedAt: null,
      platformStaff: null,
      platformRole: PlatformRole.NONE,
      memberships: { none: { deletedAt: null } },
    };
    if (params.search?.trim()) {
      where.OR = [
        { name: { contains: params.search.trim(), mode: 'insensitive' } },
        { email: { contains: params.search.trim(), mode: 'insensitive' } },
        { phone: { contains: params.search.trim(), mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.user.count({ where }),
    ]);

    const formatted = items.map((u) => ({
      id: u.id,
      fullName: u.name,
      email: u.email ?? null,
      phone: u.phone ?? null,
      role: u.platformRole === PlatformRole.NONE ? 'CUSTOMER' : u.platformRole,
      status: u.isActive ? 'ACTIVE' : 'SUSPENDED',
      createdAt: u.createdAt.toISOString(),
    }));

    return { items: formatted, total, page, limit };
  }

  async updateUserStatus(id: string, isActive: boolean, reason?: string | undefined) {
    const updated = await this.prisma.user.update({
      where: { id },
      data: { isActive },
    });

    await this.prisma.auditLog.create({
      data: {
        id: randomUUID(),
        action: isActive ? 'USER_REACTIVATE' : 'USER_SUSPEND',
        entityType: 'User',
        entityId: id,
        after: { isActive, reason },
        requestId: randomUUID(),
      },
    });

    return updated;
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 4. Real Plans & Subscriptions
  // ─────────────────────────────────────────────────────────────────────────────
  async getPlans() {
    const plans = await this.prisma.plan.findMany({
      orderBy: { priceMonthly: 'asc' },
    });
    return plans.filter((p) => {
      const limits =
        p.limits && typeof p.limits === 'object' && !Array.isArray(p.limits)
          ? (p.limits as Record<string, unknown>)
          : {};
      return limits.archived !== true;
    });
  }

  async createPlan(data: {
    name: string;
    priceMonthly: number;
    priceYearly?: number;
    features?: string[];
    limits?: Record<string, unknown>;
    isActive?: boolean;
  }) {
    const code = `${data.name.trim().toUpperCase().replace(/[^A-Z0-9]/g, '_').slice(0, 30)}_${randomUUID().slice(0, 8)}`;
    return this.prisma.plan.create({
      data: {
        id: randomUUID(),
        code,
        name: data.name,
        priceMonthly: data.priceMonthly,
        priceYearly: data.priceYearly ?? null,
        features: Array.isArray(data.features) ? data.features : [],
        limits: (data.limits && typeof data.limits === 'object' ? data.limits : {}) as any,
        isActive: typeof data.isActive === 'boolean' ? data.isActive : true,
      },
    });
  }

  async updatePlan(
    id: string,
    data: {
      name?: string;
      priceMonthly?: number;
      priceYearly?: number | null;
      features?: any;
      limits?: Record<string, unknown>;
      isActive?: boolean;
    },
  ) {
    let mergedLimits: Record<string, unknown> | undefined;
    if (data.limits && typeof data.limits === 'object') {
      const existing = await this.prisma.plan.findUnique({
        where: { id },
        select: { limits: true },
      });
      const existingLimits =
        existing?.limits &&
        typeof existing.limits === 'object' &&
        !Array.isArray(existing.limits)
          ? (existing.limits as Record<string, unknown>)
          : {};
      mergedLimits = { ...existingLimits, ...data.limits };
    }
    return this.prisma.plan.update({
      where: { id },
      data: {
        ...(data.name ? { name: data.name } : {}),
        ...(data.priceMonthly !== undefined ? { priceMonthly: data.priceMonthly } : {}),
        ...(data.priceYearly !== undefined ? { priceYearly: data.priceYearly } : {}),
        ...(data.features ? { features: data.features } : {}),
        ...(mergedLimits ? { limits: mergedLimits as any } : {}),
        ...(typeof data.isActive === 'boolean' ? { isActive: data.isActive } : {}),
      },
    });
  }

  async deletePlan(id: string, permanent = false) {
    if (permanent) {
      const existing = await this.prisma.plan.findUnique({
        where: { id },
        select: {
          id: true,
          name: true,
          limits: true,
          _count: { select: { subscriptions: true, softwarePayments: true } },
        },
      });
      if (!existing) {
        throw new NotFoundException('Plan not found');
      }
      if (existing._count.subscriptions === 0 && existing._count.softwarePayments === 0) {
        await this.prisma.plan.delete({ where: { id } });
        return { success: true, deleted: true };
      }
      const activeSubs = await this.prisma.subscription.count({
        where: {
          planId: id,
          deletedAt: null,
          status: { in: ['TRIAL', 'ACTIVE', 'PAST_DUE'] },
        },
      });
      if (activeSubs > 0) {
        throw new ConflictException(
          `Cannot delete "${existing.name}" because ${activeSubs} active business subscription(s) currently use it. Hide it instead.`,
        );
      }
      const existingLimits =
        existing.limits &&
        typeof existing.limits === 'object' &&
        !Array.isArray(existing.limits)
          ? (existing.limits as Record<string, unknown>)
          : {};
      await this.prisma.plan.update({
        where: { id },
        data: {
          isActive: false,
          limits: { ...existingLimits, archived: true } as any,
        },
      });
      return { success: true, deleted: true, archived: true };
    }
    await this.prisma.plan.update({ where: { id }, data: { isActive: false } });
    return { success: true, deleted: false };
  }

  async getSubscriptions() {
    const subs = await this.prisma.subscription.findMany({
      where: { deletedAt: null },
      include: { business: true, plan: true, softwarePayments: { where: { paidAt: { not: null } }, orderBy: { paidAt: 'desc' }, take: 1 } },
      orderBy: { createdAt: 'desc' },
    });

    return subs.map((s) => ({
      id: s.id,
      businessId: s.businessId,
      businessName: s.business.name,
      plan: s.plan.name,
      status: s.status,
      renewalDate: s.currentPeriodEnd.toISOString(),
      autoRenew: false,
      latestPayment: s.softwarePayments[0] ?? null,
    }));
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 5. Real Transactions & Payments
  // ─────────────────────────────────────────────────────────────────────────────
  async getTransactions(params: { page?: number | undefined; limit?: number | undefined }) {
    const page = params.page ? Number(params.page) : 1;
    const limit = params.limit ? Number(params.limit) : 10;
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      this.prisma.salesDocument.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { business: true, payments: true },
      }),
      this.prisma.salesDocument.count(),
    ]);

    const formatted = items.map((doc) => ({
      id: doc.docNo,
      gatewayRef: doc.payments[0]?.reference ?? null,
      businessName: doc.business.name,
      customerName: null,
      amount: Number(doc.grandTotal),
      paymentMethod: doc.payments[0]?.method ?? 'CASH',
      status: doc.status === 'PAID' || doc.status === 'FINALIZED' ? 'SUCCESS' : 'PENDING',
      createdAt: doc.createdAt.toISOString(),
    }));

    return { items: formatted, total, page, limit };
  }

  /** GET /admin/payments — merchant customer BillingPayment records; software purchases use /admin/software-payments */
  async getPayments(params: { page?: number | undefined; limit?: number | undefined }) {
    const page = params.page ? Number(params.page) : 1;
    const limit = params.limit ? Number(params.limit) : 20;
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      this.prisma.billingPayment.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          business: true,
          document: { include: { payments: true } },
        },
      }),
      this.prisma.billingPayment.count(),
    ]);

    const formatted = items.map((p) => ({
      id: p.id,
      razorpayPaymentId: p.reference ?? null,
      businessName: p.business.name,
      amount: Number(p.amount),
      method: p.method,
      status: p.status,
      paidAt: p.createdAt.toISOString(),
      createdAt: p.createdAt.toISOString(),
    }));

    const totalPages = Math.ceil(total / limit);
    return {
      data: formatted,
      meta: { total, currentPage: page, totalPages, limit },
    };
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 6. Real Append-Only Audit Logs & Exact 9-Digit Business ID Search
  // ─────────────────────────────────────────────────────────────────────────────
  private async formatAuditLogRows(
    logs: Array<{
      id: string;
      businessId: string | null;
      businessCode: string | null;
      actorId: string | null;
      actorRole: string | null;
      sourcePanel: string;
      action: string;
      entityType: string;
      entityId: string | null;
      recordId: string | null;
      outcome: string;
      changedFields: string[];
      before: Prisma.JsonValue;
      after: Prisma.JsonValue;
      ipAddress: string | null;
      requestId: string;
      createdAt: Date;
      business?: { id: string; businessCode: string; name: string } | null;
    }>,
    fixedBusiness?: { id: string; businessCode: string; name: string },
  ) {
    const actorIds = Array.from(
      new Set(logs.map((l) => l.actorId).filter((id): id is string => Boolean(id))),
    );
    const actors =
      actorIds.length > 0
        ? await this.prisma.user.findMany({
            where: { id: { in: actorIds } },
            select: { id: true, name: true, email: true, platformRole: true },
          })
        : [];
    const actorMap = new Map(actors.map((a) => [a.id, a]));

    return logs.map((log) => {
      const actorUser = log.actorId ? actorMap.get(log.actorId) : undefined;
      const resolvedBiz = fixedBusiness ?? log.business ?? null;
      const safeBefore = log.before !== null ? sanitizeAuditValue(log.before) : null;
      const safeAfter = log.after !== null ? sanitizeAuditValue(log.after) : null;
      const recId = log.recordId || log.entityId || null;
      const shortRec = recId ? (recId.length > 12 ? `${recId.slice(0, 8)}...` : recId) : null;

      const actorDisplay = actorUser
        ? `${actorUser.name}${actorUser.email ? ` (${actorUser.email})` : ''}`
        : log.actorId
          ? `user_${log.actorId.slice(0, 8)}`
          : 'system';

      let summary = '';
      if (log.changedFields.length > 0) {
        summary = `Changed: ${log.changedFields.join(', ')}`;
      } else if (safeAfter && typeof safeAfter === 'object') {
        summary = JSON.stringify(safeAfter);
      } else {
        summary = 'System event';
      }

      return {
        id: log.id,
        businessId: log.businessId,
        businessCode: resolvedBiz?.businessCode ?? log.businessCode ?? null,
        businessName: resolvedBiz?.name ?? null,
        actorId: log.actorId,
        actorName: actorUser?.name ?? null,
        actorEmail: actorUser?.email ?? null,
        actorRole: log.actorRole || actorUser?.platformRole || (log.actorId ? 'USER' : 'SYSTEM'),
        actor: actorDisplay,
        sourcePanel: log.sourcePanel || 'SYSTEM',
        ipAddress: log.ipAddress ?? null,
        action: log.action,
        entityType: log.entityType,
        entityId: log.entityId,
        recordId: recId,
        target: `${log.entityType}${shortRec ? ` (${shortRec})` : ''}`,
        outcome: log.outcome || 'SUCCESS',
        status: log.outcome || 'SUCCESS',
        changedFields: log.changedFields || [],
        before: safeBefore,
        after: safeAfter,
        details: summary,
        requestId: log.requestId,
        timestamp: log.createdAt.toISOString(),
      };
    });
  }

  async getBusinessAuditLogsByCode(
    rawBusinessCode: string,
    params: { page?: number | undefined; limit?: number | undefined; action?: string | undefined } = {},
  ) {
    const code = String(rawBusinessCode || '').trim();
    if (!isValidBusinessCode(code)) {
      throw new DomainException(
        ErrorCode.VALIDATION_FAILED,
        'Invalid Business ID. Enter an exact 9-digit Business ID (100000000–999999999).',
        HttpStatus.BAD_REQUEST,
      );
    }

    const business = await this.prisma.business.findUnique({
      where: { businessCode: code },
      select: {
        id: true,
        businessCode: true,
        name: true,
        category: true,
        status: true,
      },
    });

    if (!business) {
      throw new DomainException(
        ErrorCode.RESOURCE_NOT_FOUND,
        `No business found with Business ID ${code}`,
        HttpStatus.NOT_FOUND,
      );
    }

    const page = Math.min(1000000, Math.max(1, Math.floor(Number(params.page)) || 1));
    const limit = Math.min(Math.max(1, Math.floor(Number(params.limit)) || 15), 100);
    const skip = (page - 1) * limit;

    const where: Prisma.AuditLogWhereInput = {
      businessId: business.id,
      ...(params.action?.trim()
        ? { action: { contains: params.action.trim(), mode: 'insensitive' } }
        : {}),
    };

    const [rows, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    const items = await this.formatAuditLogRows(rows, business);
    return {
      business,
      items,
      total,
      page,
      limit,
    };
  }

  async getAuditLogs(params: {
    page?: number | undefined;
    limit?: number | undefined;
    action?: string | undefined;
    businessCode?: string | undefined;
  }) {
    if (params.businessCode !== undefined && String(params.businessCode).trim() !== '') {
      return this.getBusinessAuditLogsByCode(String(params.businessCode), params);
    }

    const page = Math.min(1000000, Math.max(1, Math.floor(Number(params.page)) || 1));
    const limit = Math.min(Math.max(1, Math.floor(Number(params.limit)) || 15), 100);
    const skip = (page - 1) * limit;

    const excludedPseudoActions = [
      PLATFORM_COUPON_ACTION,
      'PLATFORM_COUPON_DELETED',
      PLATFORM_AD_ACTION,
      'PLATFORM_AD_BANNER_DELETED',
      'PLATFORM_SETTINGS',
    ];

    const where: Prisma.AuditLogWhereInput = {
      action: params.action?.trim()
        ? { contains: params.action.trim(), mode: 'insensitive', notIn: excludedPseudoActions }
        : { notIn: excludedPseudoActions },
    };

    const [rows, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        include: {
          business: {
            select: { id: true, businessCode: true, name: true },
          },
        },
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    const items = await this.formatAuditLogRows(rows);
    return { business: null, items, total, page, limit };
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 7. Analytics — real industry distribution + empty growth data when no sales
  // ─────────────────────────────────────────────────────────────────────────────
  async getAnalytics(timeframe = '30d') {
    const industries = await this.prisma.business.groupBy({
      by: ['category'],
      _count: { id: true },
    });

    const industryDistribution = industries.map((ind) => ({
      industry: ind.category ?? 'General Retail',
      count: ind._count.id,
    }));

    // Real monthly aggregation from salesDocument
    const now = new Date();
    const months: { month: string; revenue: number; users: number; checkins: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
      const agg = await this.prisma.salesDocument.aggregate({
        _sum: { grandTotal: true },
        _count: { id: true },
        where: { docType: 'INVOICE', status: { in: ['FINALIZED', 'PARTIALLY_PAID', 'PAID'] }, createdAt: { gte: start, lt: end } },
      });
      const userCount = await this.prisma.user.count({ where: { createdAt: { gte: start, lt: end } } });
      months.push({
        month: start.toLocaleString('en-IN', { month: 'short' }),
        revenue: Number(agg._sum.grandTotal ?? 0),
        users: userCount,
        checkins: agg._count.id,
      });
    }

    return {
      timeframe,
      growthData: months,
      industryDistribution,
    };
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 8. Fraud Check-in Logs (stored in AuditLog with action='FRAUD_CHECKIN')
  // ─────────────────────────────────────────────────────────────────────────────
  async getFraudCheckins() {
    const logs = await this.prisma.auditLog.findMany({
      where: { action: FRAUD_CHECKIN_ACTION },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });

    return logs.map((log) => {
      const data: any = log.after ?? {};
      return {
        id: log.id,
        customer: { name: data.customerName ?? null, phone: data.customerPhone ?? null },
        business: { name: data.businessName ?? null },
        branch: { name: data.branchName ?? null, radiusMeters: data.radiusMeters ?? null },
        distanceMeters: data.distanceMeters ?? null,
        latitude: data.latitude ?? null,
        longitude: data.longitude ?? null,
        ipAddress: log.ipAddress ?? null,
        deviceId: data.deviceId ?? null,
        createdAt: log.createdAt.toISOString(),
      };
    });
  }

  async deleteFraudCheckin(id: string) {
    const log = await this.prisma.auditLog.findUnique({ where: { id } });
    if (!log || log.action !== FRAUD_CHECKIN_ACTION) {
      throw new NotFoundException('Fraud log not found');
    }
    // Soft-delete by overwriting action
    await this.prisma.auditLog.update({
      where: { id },
      data: { action: 'FRAUD_CHECKIN_DELETED' },
    });
    return { success: true };
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 9. Coupons (stored as AuditLog entries with action='PLATFORM_COUPON')
  // ─────────────────────────────────────────────────────────────────────────────
  async getCoupons() {
    const logs = await this.prisma.auditLog.findMany({
      where: { action: PLATFORM_COUPON_ACTION },
      orderBy: { createdAt: 'desc' },
    });
    return logs.map((log) => ({ id: log.id, ...(log.after as any) }));
  }

  async createCoupon(data: { code: string; discountType: string; discountValue: number; description?: string }) {
    // Check for duplicates by scanning after JSON
    const all = await this.prisma.auditLog.findMany({ where: { action: PLATFORM_COUPON_ACTION } });
    const existing = all.find((l) => (l.after as any)?.code === data.code);
    if (existing) {
      return { id: existing.id, ...data, error: 'Coupon code already exists' };
    }
    const record = await this.prisma.auditLog.create({
      data: {
        id: randomUUID(),
        action: PLATFORM_COUPON_ACTION,
        entityType: 'Coupon',
        entityId: randomUUID(),
        after: {
          code: data.code,
          discountType: data.discountType,
          discountValue: data.discountValue,
          description: data.description ?? '',
          isActive: true,
          createdAt: new Date().toISOString(),
        },
        requestId: randomUUID(),
      },
    });
    return { id: record.id, ...data, isActive: true };
  }

  async deleteCoupon(code: string) {
    const all = await this.prisma.auditLog.findMany({ where: { action: PLATFORM_COUPON_ACTION } });
    const target = all.find((l) => (l.after as any)?.code === code);
    if (!target) throw new NotFoundException(`Coupon "${code}" not found`);
    await this.prisma.auditLog.update({
      where: { id: target.id },
      data: { action: 'PLATFORM_COUPON_DELETED' },
    });
    return { success: true };
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 10. Ad Banners (stored as AuditLog entries with action='PLATFORM_AD_BANNER')
  // ─────────────────────────────────────────────────────────────────────────────
  async getAdBanners() {
    const logs = await this.prisma.auditLog.findMany({
      where: { action: PLATFORM_AD_ACTION },
      orderBy: { createdAt: 'asc' },
    });
    const banners = logs.map((l) => (l.after as any)?.imageUrl ?? null).filter(Boolean);
    return { banners };
  }

  async createAdBanner(bannerImage: string) {
    // bannerImage is a base64 data URL — store the reference as-is (no S3 in this setup)
    const record = await this.prisma.auditLog.create({
      data: {
        id: randomUUID(),
        action: PLATFORM_AD_ACTION,
        entityType: 'AdBanner',
        entityId: randomUUID(),
        after: { imageUrl: bannerImage, uploadedAt: new Date().toISOString() },
        requestId: randomUUID(),
      },
    });
    return { id: record.id, success: true };
  }

  async deleteAdBanner(index: number) {
    const logs = await this.prisma.auditLog.findMany({
      where: { action: PLATFORM_AD_ACTION },
      orderBy: { createdAt: 'asc' },
    });
    const target = logs[index];
    if (index < 0 || !target) throw new NotFoundException('Banner not found at that index');
    await this.prisma.auditLog.update({
      where: { id: target.id },
      data: { action: 'PLATFORM_AD_BANNER_DELETED' },
    });
    return { success: true };
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 11. Support Messages (read AuditLog for SUPPORT_MESSAGE action)
  // ─────────────────────────────────────────────────────────────────────────────
  async getSupportMessages() {
    const logs = await this.prisma.auditLog.findMany({
      where: { action: 'SUPPORT_MESSAGE' },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return logs.map((log) => ({
      id: log.id,
      metadata: (log.after as any)?.metadata ?? {},
      body: (log.after as any)?.body ?? '',
      createdAt: log.createdAt.toISOString(),
    }));
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 12. Platform Settings (global KV stored in AuditLog as PLATFORM_SETTINGS)
  // ─────────────────────────────────────────────────────────────────────────────
  async getSettings() {
    const log = await this.prisma.auditLog.findFirst({
      where: { action: 'PLATFORM_SETTINGS' },
      orderBy: { createdAt: 'desc' },
    });
    const saved = (log?.after as Record<string, any>) ?? { mock_business_count: 0 };
    return {
      globalPointsPer100: 10,
      ...saved,
    };
  }

  async updateSettings(settings: Record<string, any>, actorId?: string) {
    const normalized = { ...settings };
    if (normalized.globalPointsPer100 !== undefined) {
      const ptsPer100 = Number(normalized.globalPointsPer100);
      if (Number.isFinite(ptsPer100) && ptsPer100 >= 0 && ptsPer100 <= 1000) {
        normalized.globalPointsPer100 = ptsPer100;
        const perRupee = (ptsPer100 / 100).toFixed(4);
        await this.prisma.loyaltyProgram.updateMany({
          data: { earnPointsPerRupee: new Prisma.Decimal(perRupee) },
        });
      }
    }
    await this.prisma.auditLog.create({
      data: {
        id: randomUUID(),
        action: 'PLATFORM_SETTINGS',
        ...(actorId ? { actorId } : {}),
        entityType: 'PlatformSettings',
        after: normalized,
        requestId: randomUUID(),
      },
    });
    return normalized;
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 13. Notifications (broadcast to users)
  // ─────────────────────────────────────────────────────────────────────────────
  async sendNotification(data: { targetType: string; targetValue: string; title: string; body: string; notificationType?: string; image?: string }) {
    const imageUrl = data.image ? await saveMediaImage(data.image, 'notifications') : null;
    const publicOrigin = (process.env.PUBLIC_API_URL || '').replace(/\/$/, '');
    const pushImage = imageUrl && publicOrigin.startsWith('https://') ? `${publicOrigin}${imageUrl}` : undefined;
    const payload = { title: data.title, body: data.body, data: { type: data.notificationType ?? 'system', ...(imageUrl ? { imageUrl } : {}) }, ...(pushImage ? { imageUrl: pushImage } : {}) };

    let tokens: string[] = [];

    if (data.targetType === 'all') {
      const devices = await this.prisma.device.findMany({
        where: { fcmToken: { not: null } },
        select: { fcmToken: true },
      });
      tokens = devices.map((d) => d.fcmToken!);
    } else if (data.targetType === 'business') {
      const memberships = await this.prisma.membership.findMany({
        where: { businessId: data.targetValue },
        select: { userId: true },
      });
      const wallets = await this.prisma.loyaltyWallet.findMany({ where: { businessId: data.targetValue }, select: { customerId: true } });
      const userIds = [...new Set([...memberships.map((m) => m.userId), ...wallets.map(w => w.customerId)])];
      if (userIds.length > 0) {
        const devices = await this.prisma.device.findMany({
          where: { userId: { in: userIds }, fcmToken: { not: null } },
          select: { fcmToken: true },
        });
        tokens = devices.map((d) => d.fcmToken!);
      }
    } else if (data.targetType === 'user') {
      const devices = await this.prisma.device.findMany({
        where: { userId: data.targetValue, fcmToken: { not: null } },
        select: { fcmToken: true },
      });
      tokens = devices.map((d) => d.fcmToken!);
    }

    let result = { successCount: 0, failureCount: 0 };
    if (tokens.length > 0) {
      result = await this.push.sendToMultipleDevices(tokens, payload);
    }

    const record = await this.prisma.auditLog.create({
      data: {
        id: randomUUID(),
        action: PLATFORM_NOTIFICATION_ACTION,
        entityType: 'Notification',
        entityId: randomUUID(),
        after: {
          targetType: data.targetType,
          targetValue: data.targetValue,
          title: data.title,
          body: data.body,
          notificationType: data.notificationType ?? 'system',
          imageUrl,
          sentAt: new Date().toISOString(),
          recipientCount: tokens.length,
          successCount: result.successCount,
          failureCount: result.failureCount,
        },
        requestId: randomUUID(),
      },
    });

    this.logger.log(`Notification sent: [${data.targetType}=${data.targetValue}] "${data.title}" → ${tokens.length} devices`);
    return {
      id: record.id,
      success: true,
      recipientCount: tokens.length,
      successCount: result.successCount,
      failureCount: result.failureCount,
    };
  }

  async getNotificationHistory(params: { page?: number | undefined; limit?: number | undefined }) {
    const page = params.page ? Number(params.page) : 1;
    const limit = params.limit ? Number(params.limit) : 20;
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where: { action: PLATFORM_NOTIFICATION_ACTION },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.auditLog.count({ where: { action: PLATFORM_NOTIFICATION_ACTION } }),
    ]);

    const formatted = items.map((log) => {
      const data: any = log.after ?? {};
      return {
        id: log.id,
        targetType: data.targetType,
        targetValue: data.targetValue,
        title: data.title,
        body: data.body,
        notificationType: data.notificationType ?? 'system',
        imageUrl: data.imageUrl ?? null,
        recipientCount: data.recipientCount ?? 0,
        successCount: data.successCount ?? 0,
        failureCount: data.failureCount ?? 0,
        sentAt: data.sentAt ?? log.createdAt.toISOString(),
      };
    });

    return { items: formatted, total, page, limit };
  }
}
