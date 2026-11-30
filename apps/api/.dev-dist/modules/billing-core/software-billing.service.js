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
Object.defineProperty(exports, "__esModule", { value: true });
exports.SoftwareBillingService = void 0;
exports.nextBillingDate = nextBillingDate;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const node_crypto_1 = require("node:crypto");
const prisma_service_1 = require("../../database/prisma.service");
const software_gateway_service_1 = require("./software-gateway.service");
function nextBillingDate(start, cycle) {
    const end = new Date(start);
    const day = end.getUTCDate();
    end.setUTCDate(1);
    end.setUTCMonth(end.getUTCMonth() + (cycle === "YEARLY" ? 12 : 1));
    const lastDay = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() + 1, 0)).getUTCDate();
    end.setUTCDate(Math.min(day, lastDay));
    return end;
}
let SoftwareBillingService = class SoftwareBillingService {
    prisma;
    gateway;
    constructor(prisma, gateway) {
        this.prisma = prisma;
        this.gateway = gateway;
    }
    async pricing() {
        const plans = await this.prisma.plan.findMany({
            where: { isActive: true },
            orderBy: { priceMonthly: "asc" },
        });
        return {
            gatewayConfigured: this.gateway.configured(),
            currency: "INR",
            plans: plans.map((p) => ({
                id: p.id,
                name: p.name,
                priceMonthly: Number(p.priceMonthly),
                priceYearly: p.priceYearly === null ? null : Number(p.priceYearly),
                features: p.features,
            })),
        };
    }
    async current(p, businessId) {
        await this.authorize(p, businessId);
        const subscription = await this.prisma.subscription.findFirst({
            where: { businessId, deletedAt: null },
            orderBy: { createdAt: "desc" },
            include: { plan: { select: { name: true } } },
        });
        return { subscription };
    }
    // Verify membership against the requested business, including owners renewing an overdue account.
    async authorize(p, businessId) {
        if (p.platformRole === "SUPER_ADMIN")
            return;
        const member = await this.prisma.membership.findFirst({
            where: {
                userId: p.userId,
                businessId,
                isActive: true,
                deletedAt: null,
                role: { in: ["OWNER", "ADMIN"] },
                business: { deletedAt: null, status: { in: ["ACTIVE", "PAST_DUE"] } },
            },
        });
        if (!member)
            throw new common_1.ForbiddenException("Only this business owner or administrator can purchase software.");
    }
    async quote(dto) {
        const [plan, business] = await Promise.all([
            this.prisma.plan.findFirst({ where: { id: dto.planId, isActive: true } }),
            this.prisma.business.findFirst({
                where: {
                    id: dto.businessId,
                    deletedAt: null,
                    status: { in: ["ACTIVE", "PAST_DUE"] },
                },
            }),
        ]);
        if (!business)
            throw new common_1.BadRequestException("Business must be active or past due to purchase software.");
        if (!plan)
            throw new common_1.BadRequestException("Select an available software plan.");
        const price = dto.billingCycle === "YEARLY" ? plan.priceYearly : plan.priceMonthly;
        const amountPaise = price === null ? 0 : new client_1.Prisma.Decimal(price).mul(100).toNumber();
        if (!Number.isSafeInteger(amountPaise) ||
            amountPaise <= 0 ||
            amountPaise > 2147483647) {
            throw new common_1.BadRequestException("This plan is not available for the selected billing cycle.");
        }
        return { planName: plan.name, amountPaise };
    }
    async createOrder(p, dto) {
        await this.authorize(p, dto.businessId);
        const quote = await this.quote(dto);
        const id = (0, node_crypto_1.randomUUID)();
        // Store intent before contacting the gateway, so an interrupted request remains traceable.
        await this.prisma.softwarePayment.create({
            data: {
                id,
                ...quote,
                businessId: dto.businessId,
                planId: dto.planId,
                billingCycle: dto.billingCycle,
                gateway: "RAZORPAY",
                createdBy: p.userId,
            },
        });
        try {
            const order = await this.gateway.createOrder(id, quote.amountPaise, dto.businessId);
            if (!order.id ||
                order.amount !== quote.amountPaise ||
                order.currency !== "INR")
                throw new common_1.BadRequestException("Gateway order does not match the software price.");
            await this.prisma.softwarePayment.update({
                where: { id },
                data: { gatewayOrderId: order.id },
            });
            return {
                paymentId: id,
                orderId: order.id,
                keyId: this.gateway.keyId(),
                amount: quote.amountPaise,
                currency: "INR",
                planName: quote.planName,
                billingCycle: dto.billingCycle,
            };
        }
        catch (error) {
            await this.prisma.softwarePayment.update({
                where: { id },
                data: {
                    status: "FAILED",
                    failureReason: "Unable to create payment order. No payment was confirmed.",
                },
            });
            throw error;
        }
    }
    async verify(p, dto) {
        await this.authorize(p, dto.businessId);
        const row = await this.prisma.softwarePayment.findUnique({
            where: { gatewayOrderId: dto.razorpayOrderId },
        });
        if (!row || row.businessId !== dto.businessId)
            throw new common_1.NotFoundException("Software payment order not found.");
        if (!this.gateway.verifyCheckout(row.gatewayOrderId, dto.razorpayPaymentId, dto.razorpaySignature))
            throw new common_1.UnauthorizedException("Invalid payment signature.");
        const payment = await this.gateway.fetchPayment(dto.razorpayPaymentId);
        await this.reconcile(row, payment, p.userId);
        const updated = await this.prisma.softwarePayment.findUniqueOrThrow({
            where: { id: row.id },
        });
        if (!updated.paidAt)
            throw new common_1.ConflictException("Payment has not been captured yet. Your purchase will activate after confirmation.");
        return {
            message: updated.status === "REFUNDED"
                ? "This software payment has been refunded."
                : "Payment verified. Your HeyLane subscription is active.",
            payment: updated,
        };
    }
    async reconcile(row, payment, actorId) {
        if (payment.order_id !== row.gatewayOrderId ||
            payment.amount !== row.amountPaise ||
            payment.currency !== row.currency)
            throw new common_1.BadRequestException("Payment amount, currency, or order does not match.");
        if (!/^pay_[a-zA-Z0-9]+$/.test(payment.id))
            throw new common_1.BadRequestException("Invalid gateway payment reference.");
        return this.prisma.$transaction(async (tx) => {
            await this.lock(tx, row.businessId);
            const current = await tx.softwarePayment.findUniqueOrThrow({
                where: { id: row.id },
            });
            if (current.gatewayPaymentId &&
                current.gatewayPaymentId !== payment.id &&
                current.paidAt)
                return;
            if (["captured", "refunded"].includes(payment.status)) {
                if (!current.paidAt)
                    await this.activate(tx, current, actorId, {
                        gatewayPaymentId: payment.id,
                        method: payment.method ?? "RAZORPAY",
                    });
                const refunded = payment.amount_refunded ??
                    (payment.status === "refunded" ? payment.amount : 0);
                if (refunded > current.refundedPaise) {
                    if (!Number.isSafeInteger(refunded) || refunded > row.amountPaise)
                        throw new common_1.BadRequestException("Invalid refunded amount.");
                    const updated = await tx.softwarePayment.update({
                        where: { id: row.id },
                        data: {
                            refundedPaise: refunded,
                            ...(refunded === row.amountPaise ? { status: "REFUNDED" } : {}),
                        },
                    });
                    // Revoke only the period purchased by this receipt; older refunds cannot cancel a newer renewal.
                    if (refunded === row.amountPaise &&
                        updated.subscriptionId &&
                        updated.periodEnd) {
                        const previousPayment = await tx.softwarePayment.findFirst({
                            where: {
                                subscriptionId: updated.subscriptionId,
                                id: { not: updated.id },
                                status: "CAPTURED",
                                periodEnd: { gt: new Date() },
                            },
                            orderBy: [{ periodEnd: "desc" }, { paidAt: "desc" }],
                        });
                        await tx.subscription.updateMany({
                            where: {
                                id: updated.subscriptionId,
                                planId: updated.planId,
                                currentPeriodEnd: updated.periodEnd,
                            },
                            data: {
                                status: previousPayment ? "ACTIVE" : "CANCELLED",
                                currentPeriodEnd: previousPayment?.periodEnd ?? new Date(),
                                ...(previousPayment
                                    ? {
                                        planId: previousPayment.planId,
                                        currentPeriodStart: previousPayment.periodStart,
                                    }
                                    : {}),
                                cancelAtPeriodEnd: !previousPayment,
                            },
                        });
                    }
                    await this.audit(tx, updated, "software_payment.refunded", actorId, {
                        refundedPaise: refunded,
                    });
                }
            }
            else if (payment.status === "failed" &&
                !current.paidAt &&
                current.status !== "FAILED") {
                await tx.softwarePayment.update({
                    where: { id: row.id },
                    data: {
                        status: "FAILED",
                        failureReason: (payment.error_description ?? "Payment failed at gateway").slice(0, 500),
                    },
                });
                await this.audit(tx, row, "software_payment.failed", actorId);
            }
        });
    }
    lock(tx, businessId) {
        return tx.$queryRaw `SELECT id FROM businesses WHERE id = ${businessId}::uuid FOR UPDATE`;
    }
    async activate(tx, row, actorId, gateway) {
        const now = new Date();
        const business = await tx.business.findUniqueOrThrow({
            where: { id: row.businessId },
        });
        if (business.deletedAt ||
            ["DELETED", "SUSPENDED"].includes(business.status))
            throw new common_1.ConflictException("This business requires support review before subscription activation.");
        const existing = await tx.subscription.findFirst({
            where: { businessId: row.businessId, deletedAt: null },
            orderBy: { createdAt: "desc" },
        });
        const samePaidPlan = existing?.status === "ACTIVE" &&
            existing.planId === row.planId &&
            existing.currentPeriodEnd > now;
        // Plan changes take effect now. A same-plan renewal adds a full period to the paid-through date.
        const start = samePaidPlan ? existing.currentPeriodEnd : now;
        const end = nextBillingDate(start, row.billingCycle);
        const data = {
            planId: row.planId,
            status: "ACTIVE",
            currentPeriodStart: samePaidPlan ? existing.currentPeriodStart : start,
            currentPeriodEnd: end,
            cancelAtPeriodEnd: false,
            trialEndsAt: null,
        };
        const subscription = existing
            ? await tx.subscription.update({ where: { id: existing.id }, data })
            : await tx.subscription.create({
                data: { id: (0, node_crypto_1.randomUUID)(), businessId: row.businessId, ...data },
            });
        await tx.softwarePayment.update({
            where: { id: row.id },
            data: {
                ...gateway,
                status: "CAPTURED",
                failureReason: null,
                paidAt: now,
                subscriptionId: subscription.id,
                periodStart: start,
                periodEnd: end,
            },
        });
        if (business.status === "PAST_DUE")
            await tx.business.update({
                where: { id: row.businessId },
                data: { status: "ACTIVE" },
            });
        await this.audit(tx, row, "software_payment.captured", actorId, {
            subscriptionId: subscription.id,
            amountPaise: row.amountPaise,
            periodStart: start.toISOString(),
            periodEnd: end.toISOString(),
            gateway: row.gateway,
        });
    }
    audit(tx, row, action, actorId, details = {}) {
        return tx.auditLog.create({
            data: {
                id: (0, node_crypto_1.randomUUID)(),
                businessId: row.businessId,
                actorId: actorId ?? null,
                action,
                entityType: "SoftwarePayment",
                entityId: row.id,
                after: details,
                requestId: (0, node_crypto_1.randomUUID)(),
            },
        });
    }
    async webhook(raw, signature) {
        if (!signature || !this.gateway.verifyWebhook(raw, signature))
            throw new common_1.UnauthorizedException("Invalid software payment webhook signature.");
        const event = JSON.parse(raw.toString("utf8"));
        if (!["payment.captured", "payment.failed", "refund.processed"].includes(event.event ?? ""))
            return { accepted: true, ignored: true };
        const paymentId = event.payload?.payment?.entity?.id ??
            event.payload?.refund?.entity?.payment_id;
        if (!paymentId)
            return { accepted: true, ignored: true };
        const payment = await this.gateway.fetchPayment(paymentId);
        const row = payment.order_id
            ? await this.prisma.softwarePayment.findUnique({
                where: { gatewayOrderId: payment.order_id },
            })
            : null;
        if (!row)
            return { accepted: true, ignored: true };
        await this.reconcile(row, payment);
        return { accepted: true };
    }
    async list(query) {
        const { page = 1, limit = 20 } = query;
        const search = query.search?.trim();
        const where = {
            ...(query.businessId ? { businessId: query.businessId } : {}),
            ...(query.status ? { status: query.status } : {}),
            ...(search
                ? {
                    OR: [
                        { planName: { contains: search, mode: "insensitive" } },
                        { gatewayOrderId: { contains: search, mode: "insensitive" } },
                        { gatewayPaymentId: { contains: search, mode: "insensitive" } },
                        { reference: { contains: search, mode: "insensitive" } },
                        { business: { name: { contains: search, mode: "insensitive" } } },
                    ],
                }
                : {}),
        };
        const [items, total, groups] = await Promise.all([
            this.prisma.softwarePayment.findMany({
                where,
                skip: (page - 1) * limit,
                take: limit,
                orderBy: [{ createdAt: "desc" }, { id: "desc" }],
                include: {
                    business: { select: { id: true, name: true, status: true } },
                    subscription: { select: { status: true, currentPeriodEnd: true } },
                },
            }),
            this.prisma.softwarePayment.count({ where }),
            this.prisma.softwarePayment.groupBy({
                by: ["status"],
                where,
                _count: { id: true },
                _sum: { amountPaise: true, refundedPaise: true },
            }),
        ]);
        const summary = {
            capturedPaise: 0,
            refundedPaise: 0,
            pending: 0,
            failed: 0,
        };
        for (const group of groups) {
            if (["CAPTURED", "REFUNDED"].includes(group.status))
                summary.capturedPaise += group._sum.amountPaise ?? 0;
            summary.refundedPaise += group._sum.refundedPaise ?? 0;
            if (group.status === "PENDING")
                summary.pending += group._count.id;
            if (group.status === "FAILED")
                summary.failed += group._count.id;
        }
        return {
            items,
            total,
            page,
            limit,
            summary: {
                ...summary,
                netPaise: summary.capturedPaise - summary.refundedPaise,
            },
            gatewayConfigured: this.gateway.configured(),
        };
    }
    async detail(id) {
        const payment = await this.prisma.softwarePayment.findUnique({
            where: { id },
            include: {
                business: { select: { id: true, name: true, status: true } },
                subscription: true,
            },
        });
        if (!payment)
            throw new common_1.NotFoundException("Software payment not found.");
        const history = await this.prisma.auditLog.findMany({
            where: { entityType: "SoftwarePayment", entityId: id },
            orderBy: { createdAt: "asc" },
            select: {
                id: true,
                action: true,
                actorId: true,
                after: true,
                createdAt: true,
            },
        });
        return { payment, history };
    }
    async sync(id, actorId) {
        const row = await this.prisma.softwarePayment.findUnique({ where: { id } });
        if (!row)
            throw new common_1.NotFoundException("Software payment not found.");
        if (!row.gatewayOrderId || row.gateway !== "RAZORPAY")
            throw new common_1.BadRequestException("This receipt has no gateway order to check.");
        const payments = await this.gateway.fetchOrderPayments(row.gatewayOrderId);
        // Capture before recording failures, since an order can have multiple attempts.
        for (const payment of [...payments.items].sort((a, b) => Number(["captured", "refunded"].includes(b.status)) -
            Number(["captured", "refunded"].includes(a.status))))
            await this.reconcile(row, payment, actorId);
        return this.detail(id);
    }
    async options(search = "") {
        const businesses = await this.prisma.business.findMany({
            where: {
                deletedAt: null,
                status: { in: ["ACTIVE", "PAST_DUE"] },
                ...(search.trim()
                    ? {
                        name: {
                            contains: search.trim().slice(0, 160),
                            mode: "insensitive",
                        },
                    }
                    : {}),
            },
            select: { id: true, name: true },
            take: 100,
            orderBy: { name: "asc" },
        });
        return { businesses, ...(await this.pricing()) };
    }
    async manual(actorId, dto) {
        const reference = dto.reference.trim();
        if (reference.length < 6 || dto.note.trim().length < 10)
            throw new common_1.BadRequestException("Enter a valid receipt reference and payment note.");
        const quote = await this.quote(dto);
        return this.prisma.$transaction(async (tx) => {
            await this.lock(tx, dto.businessId);
            const existing = await tx.softwarePayment.findUnique({
                where: { reference },
            });
            if (existing) {
                if (existing.businessId === dto.businessId &&
                    existing.planId === dto.planId &&
                    existing.billingCycle === dto.billingCycle &&
                    existing.gateway === "MANUAL" &&
                    existing.method === dto.method &&
                    existing.amountPaise === quote.amountPaise)
                    return { payment: existing, duplicate: true };
                throw new common_1.ConflictException("This receipt reference is already recorded.");
            }
            const row = await tx.softwarePayment.create({
                data: {
                    id: (0, node_crypto_1.randomUUID)(),
                    businessId: dto.businessId,
                    planId: dto.planId,
                    billingCycle: dto.billingCycle,
                    ...quote,
                    gateway: "MANUAL",
                    reference,
                    method: dto.method,
                    note: dto.note.trim(),
                    createdBy: actorId,
                },
            });
            await this.activate(tx, row, actorId);
            return {
                payment: await tx.softwarePayment.findUniqueOrThrow({
                    where: { id: row.id },
                }),
                duplicate: false,
            };
        });
    }
};
exports.SoftwareBillingService = SoftwareBillingService;
exports.SoftwareBillingService = SoftwareBillingService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        software_gateway_service_1.SoftwareGatewayService])
], SoftwareBillingService);
//# sourceMappingURL=software-billing.service.js.map