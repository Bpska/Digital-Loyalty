"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var AdminService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AdminService = void 0;
const media_image_1 = require("../../common/media-image");
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../database/prisma.service");
const push_notification_service_1 = require("../../infrastructure/push/push-notification.service");
const client_1 = require("@prisma/client");
const crypto_1 = require("crypto");
const industry_pack_1 = require("../setup/industry-pack");
/** Platform-level key used in auditLog to store global admin configs (coupons, ad banners). */
const PLATFORM_COUPON_ACTION = 'PLATFORM_COUPON';
const PLATFORM_AD_ACTION = 'PLATFORM_AD_BANNER';
const PLATFORM_NOTIFICATION_ACTION = 'PLATFORM_NOTIFICATION';
const FRAUD_CHECKIN_ACTION = 'FRAUD_CHECKIN';
let AdminService = AdminService_1 = class AdminService {
    prisma;
    push;
    logger = new common_1.Logger(AdminService_1.name);
    constructor(prisma, push) {
        this.prisma = prisma;
        this.push = push;
    }
    // ─────────────────────────────────────────────────────────────────────────────
    // 1. Dashboard Aggregates — real DB only, no hardcoded fallbacks
    // ─────────────────────────────────────────────────────────────────────────────
    async getStats() {
        const invoices = { docType: 'INVOICE', status: { in: ['FINALIZED', 'PARTIALLY_PAID', 'PAID'] } };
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
    async getBusinesses(params) {
        const page = params.page ? Number(params.page) : 1;
        const limit = params.limit ? Number(params.limit) : 10;
        const skip = (page - 1) * limit;
        const where = {};
        if (params.status && params.status !== 'ALL') {
            where.status = params.status;
        }
        if (params.search?.trim()) {
            where.OR = [
                { name: { contains: params.search.trim(), mode: 'insensitive' } },
                { legalName: { contains: params.search.trim(), mode: 'insensitive' } },
                { slug: { contains: params.search.trim(), mode: 'insensitive' } },
            ];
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
                    branches: { take: 1 },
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
    async updateBusinessStatus(id, status, reason) {
        const updated = await this.prisma.business.update({
            where: { id },
            data: { status },
        });
        await this.prisma.auditLog.create({
            data: {
                id: (0, crypto_1.randomUUID)(),
                businessId: id,
                action: `BUSINESS_STATUS_${status}`,
                entityType: 'Business',
                entityId: id,
                after: { status, reason: reason ?? 'Super Admin update' },
                requestId: (0, crypto_1.randomUUID)(),
            },
        });
        return updated;
    }
    async updateBusinessDescription(id, description) {
        const branch = await this.prisma.branch.findFirst({ where: { businessId: id, isPrimary: true } });
        if (!branch)
            throw new common_1.NotFoundException('Branch not found');
        // Store description as an audit log entry for now (no dedicated column)
        await this.prisma.auditLog.create({
            data: {
                id: (0, crypto_1.randomUUID)(),
                businessId: id,
                action: 'BUSINESS_DESCRIPTION_UPDATE',
                entityType: 'Business',
                entityId: id,
                after: { description },
                requestId: (0, crypto_1.randomUUID)(),
            },
        });
        return { id, description };
    }
    async updateLoyaltySettings(id, pointsPerRupee) {
        // Upsert loyalty program for this business
        const program = await this.prisma.loyaltyProgram.findFirst({ where: { businessId: id } });
        if (program) {
            await this.prisma.loyaltyProgram.update({
                where: { id: program.id },
                data: { earnPointsPerRupee: pointsPerRupee },
            });
        }
        else {
            await this.prisma.loyaltyProgram.create({
                data: {
                    id: (0, crypto_1.randomUUID)(),
                    businessId: id,
                    name: 'Loyalty',
                    earnPointsPerRupee: pointsPerRupee,
                    isActive: true,
                },
            });
        }
        return { id, pointsPerRupee };
    }
    async deleteBusiness(id) {
        await this.prisma.business.update({
            where: { id },
            data: { status: client_1.BusinessStatus.SUSPENDED },
        });
        await this.prisma.auditLog.create({
            data: {
                id: (0, crypto_1.randomUUID)(),
                businessId: id,
                action: 'BUSINESS_DELETE',
                entityType: 'Business',
                entityId: id,
                after: { deletedBy: 'super_admin' },
                requestId: (0, crypto_1.randomUUID)(),
            },
        });
        return { success: true };
    }
    async restoreBusiness(id) {
        const updated = await this.prisma.business.update({
            where: { id },
            data: { status: client_1.BusinessStatus.ACTIVE },
        });
        await this.prisma.auditLog.create({
            data: {
                id: (0, crypto_1.randomUUID)(),
                businessId: id,
                action: 'BUSINESS_RESTORE',
                entityType: 'Business',
                entityId: id,
                after: { restoredBy: 'super_admin' },
                requestId: (0, crypto_1.randomUUID)(),
            },
        });
        return updated;
    }
    async createBusiness(data) {
        const slug = data.name.toLowerCase().replace(/[^a-z0-9]/g, '-') + '-' + Math.floor(Math.random() * 1000);
        const newBiz = await this.prisma.business.create({
            data: {
                id: (0, crypto_1.randomUUID)(),
                name: data.name,
                slug,
                category: data.category ?? 'Retail',
                status: client_1.BusinessStatus.ACTIVE,
            },
        });
        const pack = (0, industry_pack_1.packForCategory)(data.category);
        const branchId = (0, crypto_1.randomUUID)();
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
                id: (0, crypto_1.randomUUID)(),
                businessId: newBiz.id,
                pack,
                enabled: true,
                settings: pack === 'CAFE' || pack === 'RESTAURANT' ? { tableService: true, kitchenRouting: true } : {},
            },
        });
        await this.prisma.auditLog.create({
            data: {
                id: (0, crypto_1.randomUUID)(),
                businessId: newBiz.id,
                action: 'BUSINESS_CREATE',
                entityType: 'Business',
                entityId: newBiz.id,
                after: { name: newBiz.name, category: newBiz.category },
                requestId: (0, crypto_1.randomUUID)(),
            },
        });
        return newBiz;
    }
    // ─────────────────────────────────────────────────────────────────────────────
    // 3. Real Users from DB
    // ─────────────────────────────────────────────────────────────────────────────
    async getUsers(params) {
        const page = params.page ? Number(params.page) : 1;
        const limit = params.limit ? Number(params.limit) : 10;
        const skip = (page - 1) * limit;
        const where = {};
        if (params.search?.trim()) {
            where.OR = [
                { name: { contains: params.search.trim(), mode: 'insensitive' } },
                { email: { contains: params.search.trim(), mode: 'insensitive' } },
                { phone: { contains: params.search.trim(), mode: 'insensitive' } },
            ];
        }
        if (params.role && params.role !== 'ALL') {
            if (params.role === 'SUPER_ADMIN' || params.role === 'SUPPORT') {
                where.platformRole = params.role;
            }
            else if (params.role === 'CUSTOMER') {
                where.platformRole = client_1.PlatformRole.NONE;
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
            role: u.platformRole === client_1.PlatformRole.NONE ? 'CUSTOMER' : u.platformRole,
            status: u.isActive ? 'ACTIVE' : 'SUSPENDED',
            createdAt: u.createdAt.toISOString(),
        }));
        return { items: formatted, total, page, limit };
    }
    async updateUserStatus(id, isActive, reason) {
        const updated = await this.prisma.user.update({
            where: { id },
            data: { isActive },
        });
        await this.prisma.auditLog.create({
            data: {
                id: (0, crypto_1.randomUUID)(),
                action: isActive ? 'USER_REACTIVATE' : 'USER_SUSPEND',
                entityType: 'User',
                entityId: id,
                after: { isActive, reason },
                requestId: (0, crypto_1.randomUUID)(),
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
    async createPlan(data) {
        const code = `${data.name.trim().toUpperCase().replace(/[^A-Z0-9]/g, '_').slice(0, 30)}_${(0, crypto_1.randomUUID)().slice(0, 8)}`;
        return this.prisma.plan.create({
            data: {
                id: (0, crypto_1.randomUUID)(),
                code,
                name: data.name,
                priceMonthly: data.priceMonthly,
                priceYearly: data.priceYearly ?? null,
                features: Array.isArray(data.features) ? data.features : [],
                isActive: true,
            },
        });
    }
    async updatePlan(id, data) {
        return this.prisma.plan.update({
            where: { id },
            data: {
                ...(data.name ? { name: data.name } : {}),
                ...(data.priceMonthly !== undefined ? { priceMonthly: data.priceMonthly } : {}),
                ...(data.features ? { features: data.features } : {}),
            },
        });
    }
    async deletePlan(id) {
        await this.prisma.plan.update({ where: { id }, data: { isActive: false } });
        return { success: true };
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
    async getTransactions(params) {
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
    async getPayments(params) {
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
    async getAuditLogs(params) {
        const page = params.page ? Number(params.page) : 1;
        const limit = params.limit ? Number(params.limit) : 15;
        const skip = (page - 1) * limit;
        const where = {};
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
            details: typeof log.after === 'object' ? JSON.stringify(log.after, (key, value) => /tokenHash|password|secret|refreshToken/i.test(key) ? '[REDACTED]' : value) : 'System event',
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
        const months = [];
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
            const data = log.after ?? {};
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
    async deleteFraudCheckin(id) {
        const log = await this.prisma.auditLog.findUnique({ where: { id } });
        if (!log || log.action !== FRAUD_CHECKIN_ACTION) {
            throw new common_1.NotFoundException('Fraud log not found');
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
        return logs.map((log) => ({ id: log.id, ...log.after }));
    }
    async createCoupon(data) {
        // Check for duplicates by scanning after JSON
        const all = await this.prisma.auditLog.findMany({ where: { action: PLATFORM_COUPON_ACTION } });
        const existing = all.find((l) => l.after?.code === data.code);
        if (existing) {
            return { id: existing.id, ...data, error: 'Coupon code already exists' };
        }
        const record = await this.prisma.auditLog.create({
            data: {
                id: (0, crypto_1.randomUUID)(),
                action: PLATFORM_COUPON_ACTION,
                entityType: 'Coupon',
                entityId: (0, crypto_1.randomUUID)(),
                after: {
                    code: data.code,
                    discountType: data.discountType,
                    discountValue: data.discountValue,
                    description: data.description ?? '',
                    isActive: true,
                    createdAt: new Date().toISOString(),
                },
                requestId: (0, crypto_1.randomUUID)(),
            },
        });
        return { id: record.id, ...data, isActive: true };
    }
    async deleteCoupon(code) {
        const all = await this.prisma.auditLog.findMany({ where: { action: PLATFORM_COUPON_ACTION } });
        const target = all.find((l) => l.after?.code === code);
        if (!target)
            throw new common_1.NotFoundException(`Coupon "${code}" not found`);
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
        const banners = logs.map((l) => l.after?.imageUrl ?? null).filter(Boolean);
        return { banners };
    }
    async createAdBanner(bannerImage) {
        // bannerImage is a base64 data URL — store the reference as-is (no S3 in this setup)
        const record = await this.prisma.auditLog.create({
            data: {
                id: (0, crypto_1.randomUUID)(),
                action: PLATFORM_AD_ACTION,
                entityType: 'AdBanner',
                entityId: (0, crypto_1.randomUUID)(),
                after: { imageUrl: bannerImage, uploadedAt: new Date().toISOString() },
                requestId: (0, crypto_1.randomUUID)(),
            },
        });
        return { id: record.id, success: true };
    }
    async deleteAdBanner(index) {
        const logs = await this.prisma.auditLog.findMany({
            where: { action: PLATFORM_AD_ACTION },
            orderBy: { createdAt: 'asc' },
        });
        const target = logs[index];
        if (index < 0 || !target)
            throw new common_1.NotFoundException('Banner not found at that index');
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
            metadata: log.after?.metadata ?? {},
            body: log.after?.body ?? '',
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
        return log?.after ?? { mock_business_count: 0 };
    }
    async updateSettings(settings, actorId) {
        await this.prisma.auditLog.create({
            data: {
                id: (0, crypto_1.randomUUID)(),
                action: 'PLATFORM_SETTINGS',
                ...(actorId ? { actorId } : {}),
                entityType: 'PlatformSettings',
                after: settings,
                requestId: (0, crypto_1.randomUUID)(),
            },
        });
        return settings;
    }
    // ─────────────────────────────────────────────────────────────────────────────
    // 13. Notifications (broadcast to users)
    // ─────────────────────────────────────────────────────────────────────────────
    async sendNotification(data) {
        const imageUrl = data.image ? await (0, media_image_1.saveMediaImage)(data.image, 'notifications') : null;
        const publicOrigin = (process.env.PUBLIC_API_URL || '').replace(/\/$/, '');
        const pushImage = imageUrl && publicOrigin.startsWith('https://') ? `${publicOrigin}${imageUrl}` : undefined;
        const payload = { title: data.title, body: data.body, data: { type: data.notificationType ?? 'system', ...(imageUrl ? { imageUrl } : {}) }, ...(pushImage ? { imageUrl: pushImage } : {}) };
        let tokens = [];
        if (data.targetType === 'all') {
            const devices = await this.prisma.device.findMany({
                where: { fcmToken: { not: null } },
                select: { fcmToken: true },
            });
            tokens = devices.map((d) => d.fcmToken);
        }
        else if (data.targetType === 'business') {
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
                tokens = devices.map((d) => d.fcmToken);
            }
        }
        else if (data.targetType === 'user') {
            const devices = await this.prisma.device.findMany({
                where: { userId: data.targetValue, fcmToken: { not: null } },
                select: { fcmToken: true },
            });
            tokens = devices.map((d) => d.fcmToken);
        }
        let result = { successCount: 0, failureCount: 0 };
        if (tokens.length > 0) {
            result = await this.push.sendToMultipleDevices(tokens, payload);
        }
        const record = await this.prisma.auditLog.create({
            data: {
                id: (0, crypto_1.randomUUID)(),
                action: PLATFORM_NOTIFICATION_ACTION,
                entityType: 'Notification',
                entityId: (0, crypto_1.randomUUID)(),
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
                requestId: (0, crypto_1.randomUUID)(),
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
    async getNotificationHistory(params) {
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
            const data = log.after ?? {};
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
};
exports.AdminService = AdminService;
exports.AdminService = AdminService = AdminService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        push_notification_service_1.PushNotificationService])
], AdminService);
//# sourceMappingURL=admin.service.js.map