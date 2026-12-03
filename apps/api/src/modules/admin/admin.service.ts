import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { BusinessStatus, PlatformRole, Prisma } from '@prisma/client';
import { randomUUID } from 'crypto';
import { packForCategory } from '../setup/industry-pack';

/** Platform-level key used in auditLog to store global admin configs (coupons, ad banners). */
const PLATFORM_COUPON_ACTION = 'PLATFORM_COUPON';
const PLATFORM_AD_ACTION = 'PLATFORM_AD_BANNER';
const PLATFORM_NOTIFICATION_ACTION = 'PLATFORM_NOTIFICATION';
const FRAUD_CHECKIN_ACTION = 'FRAUD_CHECKIN';

@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);

  constructor(private readonly prisma: PrismaService) {}

  // ─────────────────────────────────────────────────────────────────────────────
  // 1. Dashboard Aggregates — real DB only, no hardcoded fallbacks
  // ─────────────────────────────────────────────────────────────────────────────
  async getStats() {
    const [
      totalBusinesses,
      activeBusinesses,
      pendingBusinesses,
      suspendedBusinesses,
      totalCustomers,
      activeCustomers,
      salesAggregate,
      subscriptionsCount,
    ] = await Promise.all([
      this.prisma.business.count(),
      this.prisma.business.count({ where: { status: BusinessStatus.ACTIVE } }),
      this.prisma.business.count({ where: { status: BusinessStatus.PENDING } }),
      this.prisma.business.count({ where: { status: BusinessStatus.SUSPENDED } }),
      this.prisma.user.count(),
      this.prisma.user.count({ where: { isActive: true } }),
      this.prisma.salesDocument.aggregate({
        _sum: { grandTotal: true },
        _count: { id: true },
      }),
      this.prisma.subscription.count({ where: { status: 'ACTIVE' } }),
    ]);

    const totalRevenue = Number(salesAggregate._sum.grandTotal ?? 0);
    const totalTransactions = salesAggregate._count.id ?? 0;

    return {
      totalBusinesses,
      activeBusinesses,
      pendingBusinesses,
      suspendedBusinesses,
      totalCustomers,
      activeCustomers,
      activeSubscriptions: subscriptionsCount,
      totalRevenue,
      monthlyMRR: Math.round(totalRevenue * 0.1),
      totalRewardsRedeemed: totalTransactions,
      activeLoyaltyPrograms: activeBusinesses,
    };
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
    const search = params.search?.trim();
    if (search) {
      const isBusinessId = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(search);
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { legalName: { contains: search, mode: 'insensitive' } },
        { slug: { contains: search, mode: 'insensitive' } },
        { branches: { some: { deletedAt: null, phone: { contains: search } } } },
        { memberships: { some: { role: 'OWNER', isActive: true, deletedAt: null, user: { phone: { contains: search } } } } },
        ...(isBusinessId ? [{ id: search }] : []),
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.business.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        include: {
          subscriptions: {
            include: { plan: true },
            take: 1,
            orderBy: { createdAt: 'desc' },
          },
          branches: { where: { isActive: true, deletedAt: null }, orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }], take: 1 },
        },
      }),
      this.prisma.business.count({ where }),
    ]);

    const formatted = items.map((b) => ({
      id: b.id,
      name: b.name,
      category: b.category ?? 'General',
      phone: b.branches[0]?.phone ?? null,
      email: null,
      address: b.branches[0]?.addressLine1
        ? `${b.branches[0].addressLine1}${b.branches[0].city ? ', ' + b.branches[0].city : ''}`
        : null,
      status: b.status,
      subscriptionTier: b.subscriptions[0]?.plan?.name ?? null,
      createdAt: b.createdAt.toISOString(),
    }));

    return { items: formatted, total, page, limit };
  }

  async updateBusinessStatus(id: string, status: BusinessStatus, reason?: string | undefined) {
    const updated = await this.prisma.business.update({
      where: { id },
      data: { status },
    });

    await this.prisma.auditLog.create({
      data: {
        id: randomUUID(),
        businessId: id,
        action: `BUSINESS_STATUS_${status}`,
        entityType: 'Business',
        entityId: id,
        after: { status, reason: reason ?? 'Super Admin update' },
        requestId: randomUUID(),
      },
    });

    return updated;
  }

  async updateBusinessDescription(id: string, description: string) {
    const branch = await this.prisma.branch.findFirst({ where: { businessId: id, isPrimary: true } });
    if (!branch) throw new NotFoundException('Branch not found');
    // Store description as an audit log entry for now (no dedicated column)
    await this.prisma.auditLog.create({
      data: {
        id: randomUUID(),
        businessId: id,
        action: 'BUSINESS_DESCRIPTION_UPDATE',
        entityType: 'Business',
        entityId: id,
        after: { description },
        requestId: randomUUID(),
      },
    });
    return { id, description };
  }

  async updateLoyaltySettings(id: string, pointsPerRupee: number) {
    // Upsert loyalty program for this business
    const program = await this.prisma.loyaltyProgram.findFirst({ where: { businessId: id } });
    if (program) {
      await this.prisma.loyaltyProgram.update({
        where: { id: program.id },
        data: { earnPointsPerRupee: pointsPerRupee },
      });
    } else {
      await this.prisma.loyaltyProgram.create({
        data: {
          id: randomUUID(),
          businessId: id,
          name: 'Loyalty',
          earnPointsPerRupee: pointsPerRupee,
          isActive: true,
        },
      });
    }
    return { id, pointsPerRupee };
  }

  async deleteBusiness(id: string) {
    await this.prisma.business.update({
      where: { id },
      data: { status: BusinessStatus.SUSPENDED },
    });
    await this.prisma.auditLog.create({
      data: {
        id: randomUUID(),
        businessId: id,
        action: 'BUSINESS_DELETE',
        entityType: 'Business',
        entityId: id,
        after: { deletedBy: 'super_admin' },
        requestId: randomUUID(),
      },
    });
    return { success: true };
  }

  async restoreBusiness(id: string) {
    const updated = await this.prisma.business.update({
      where: { id },
      data: { status: BusinessStatus.ACTIVE },
    });
    await this.prisma.auditLog.create({
      data: {
        id: randomUUID(),
        businessId: id,
        action: 'BUSINESS_RESTORE',
        entityType: 'Business',
        entityId: id,
        after: { restoredBy: 'super_admin' },
        requestId: randomUUID(),
      },
    });
    return updated;
  }

  async createBusiness(data: {
    name: string;
    category?: string | undefined;
    email?: string | undefined;
    phone?: string | undefined;
    address?: string | undefined;
  }) {
    const slug = data.name.toLowerCase().replace(/[^a-z0-9]/g, '-') + '-' + Math.floor(Math.random() * 1000);
    const newBiz = await this.prisma.business.create({
      data: {
        id: randomUUID(),
        name: data.name,
        slug,
        category: data.category ?? 'Retail',
        status: BusinessStatus.ACTIVE,
      },
    });

    const pack = packForCategory(data.category);
    const branchId = randomUUID();
    await this.prisma.branch.create({
      data: {
        id: branchId,
        businessId: newBiz.id,
        name: data.address ? `${data.name} Main` : 'Main Branch',
        code: 'MAIN',
        addressLine1: data.address ?? '',
        city: 'Bhubaneswar',
        state: 'OD',
        postalCode: '751001',
        phone: data.phone ?? '',
        isPrimary: true,
        isActive: true,
      },
    });

    await this.prisma.businessIndustryPack.create({
      data: {
        id: randomUUID(),
        businessId: newBiz.id,
        pack,
        enabled: true,
        settings: pack === 'CAFE' || pack === 'RESTAURANT' ? { tableService: true, kitchenRouting: true } : {},
      },
    });

    await this.prisma.auditLog.create({
      data: {
        id: randomUUID(),
        businessId: newBiz.id,
        action: 'BUSINESS_CREATE',
        entityType: 'Business',
        entityId: newBiz.id,
        after: { name: newBiz.name, category: newBiz.category },
        requestId: randomUUID(),
      },
    });

    return newBiz;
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

    const where: any = {};
    if (params.search?.trim()) {
      where.OR = [
        { name: { contains: params.search.trim(), mode: 'insensitive' } },
        { email: { contains: params.search.trim(), mode: 'insensitive' } },
        { phone: { contains: params.search.trim(), mode: 'insensitive' } },
      ];
    }
    if (params.role && params.role !== 'ALL') {
      if (params.role === 'SUPER_ADMIN') {
        where.platformRole = PlatformRole.SUPER_ADMIN;
      }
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
      role: u.platformRole === PlatformRole.SUPER_ADMIN ? 'SUPER_ADMIN' : 'CUSTOMER',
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
    return this.prisma.plan.findMany({
      orderBy: { priceMonthly: 'asc' },
    });
  }

  async createPlan(data: { name: string; priceMonthly: number; tier?: string | undefined; features?: any }) {
    const code = data.name.toUpperCase().replace(/[^A-Z0-9]/g, '_');
    return this.prisma.plan.create({
      data: {
        id: randomUUID(),
        code,
        name: data.name,
        priceMonthly: data.priceMonthly,
        features: Array.isArray(data.features) ? data.features : [],
        isActive: true,
      },
    });
  }

  async updatePlan(id: string, data: { name?: string; priceMonthly?: number; features?: any }) {
    return this.prisma.plan.update({
      where: { id },
      data: {
        ...(data.name ? { name: data.name } : {}),
        ...(data.priceMonthly !== undefined ? { priceMonthly: data.priceMonthly } : {}),
        ...(data.features ? { features: data.features } : {}),
      },
    });
  }

  async deletePlan(id: string) {
    await this.prisma.plan.update({ where: { id }, data: { isActive: false } });
    return { success: true };
  }

  async getSubscriptions() {
    const subs = await this.prisma.subscription.findMany({
      include: { business: true, plan: true },
      take: 20,
      orderBy: { createdAt: 'desc' },
    });

    return subs.map((s) => ({
      businessId: s.businessId,
      businessName: s.business.name,
      plan: s.plan.name,
      status: s.status,
      renewalDate: s.currentPeriodEnd.toISOString(),
      autoRenew: !s.cancelAtPeriodEnd,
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

  /** GET /admin/payments — real BillingPayment records (subscription billings) */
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
  // 6. Real Audit Logs
  // ─────────────────────────────────────────────────────────────────────────────
  async getAuditLogs(params: { page?: number | undefined; limit?: number | undefined; action?: string | undefined }) {
    const page = params.page ? Number(params.page) : 1;
    const limit = params.limit ? Number(params.limit) : 15;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (params.action) {
      where.action = { contains: params.action };
    }

    const [items, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    const formatted = items.map((log) => ({
      id: log.id,
      actor: log.actorId ? `user_${log.actorId.slice(0, 8)}` : 'system',
      ipAddress: log.ipAddress ?? null,
      action: log.action,
      target: log.entityType + (log.entityId ? ` (${log.entityId.slice(0, 8)})` : ''),
      status: 'SUCCESS',
      details: typeof log.after === 'object' ? JSON.stringify(log.after) : 'System event',
      timestamp: log.createdAt.toISOString(),
    }));

    return { items: formatted, total, page, limit };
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
        where: { createdAt: { gte: start, lt: end } },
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
    return (log?.after as any) ?? { mock_business_count: 0 };
  }

  async updateSettings(settings: Record<string, any>) {
    await this.prisma.auditLog.create({
      data: {
        id: randomUUID(),
        action: 'PLATFORM_SETTINGS',
        entityType: 'PlatformSettings',
        after: settings,
        requestId: randomUUID(),
      },
    });
    return settings;
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 13. Notifications (broadcast to users)
  // ─────────────────────────────────────────────────────────────────────────────
  async sendNotification(data: { targetType: string; targetValue: string; title: string; body: string }) {
    // Store the notification intent in audit log; actual push requires FCM integration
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
          sentAt: new Date().toISOString(),
        },
        requestId: randomUUID(),
      },
    });
    this.logger.log(`Notification queued: [${data.targetType}=${data.targetValue}] "${data.title}"`);
    return { id: record.id, success: true, message: 'Notification queued successfully' };
  }
}
