import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
  UnauthorizedException,
} from "@nestjs/common";
import { Prisma, type SoftwarePayment } from "@prisma/client";
import { randomUUID } from "node:crypto";
import type { AuthPrincipal } from "../../common/http/request-context";
import { PrismaService } from "../../database/prisma.service";
import {
  SoftwareGatewayService,
  type GatewayPayment,
} from "./software-gateway.service";
import { PlatformBillingService } from "./platform-billing.service";
import {
  SoftwareManualPaymentDto,
  SoftwareOrderDto,
  SoftwarePaymentQuery,
  SoftwareVerifyDto,
} from "./software-billing.dto";

export function nextBillingDate(start: Date, cycle: "MONTHLY" | "YEARLY") {
  const end = new Date(start);
  const day = end.getUTCDate();
  end.setUTCDate(1);
  end.setUTCMonth(end.getUTCMonth() + (cycle === "YEARLY" ? 12 : 1));
  const lastDay = new Date(
    Date.UTC(end.getUTCFullYear(), end.getUTCMonth() + 1, 0),
  ).getUTCDate();
  end.setUTCDate(Math.min(day, lastDay));
  return end;
}

@Injectable()
export class SoftwareBillingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: SoftwareGatewayService,
    @Optional() private readonly platformBilling?: PlatformBillingService,
  ) {}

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

  async current(p: AuthPrincipal, businessId: string) {
    await this.authorize(p, businessId);
    const subscription = await this.prisma.subscription.findFirst({
      where: { businessId, deletedAt: null },
      orderBy: { createdAt: "desc" },
      include: { plan: { select: { name: true } } },
    });
    return { subscription };
  }

  // Verify membership against the requested business, including owners renewing an overdue account.
  private async authorize(p: AuthPrincipal, businessId: string) {
    if (p.platformRole === "SUPER_ADMIN") return;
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
      throw new ForbiddenException(
        "Only this business owner or administrator can purchase software.",
      );
  }

  private async quote(dto: SoftwareOrderDto) {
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
      throw new BadRequestException(
        "Business must be active or past due to purchase software.",
      );
    if (!plan)
      throw new BadRequestException("Select an available software plan.");
    const price =
      dto.billingCycle === "YEARLY" ? plan.priceYearly : plan.priceMonthly;
    const amountPaise =
      price === null ? 0 : new Prisma.Decimal(price).mul(100).toNumber();
    if (
      !Number.isSafeInteger(amountPaise) ||
      amountPaise <= 0 ||
      amountPaise > 2147483647
    ) {
      throw new BadRequestException(
        "This plan is not available for the selected billing cycle.",
      );
    }
    return { planName: plan.name, amountPaise };
  }

  async createOrder(p: AuthPrincipal, dto: SoftwareOrderDto) {
    await this.authorize(p, dto.businessId);
    const quote = await this.quote(dto);
    const id = randomUUID();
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
      const order = await this.gateway.createOrder(
        id,
        quote.amountPaise,
        dto.businessId,
      );
      if (
        !order.id ||
        order.amount !== quote.amountPaise ||
        order.currency !== "INR"
      )
        throw new BadRequestException(
          "Gateway order does not match the software price.",
        );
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
    } catch (error) {
      await this.prisma.softwarePayment.update({
        where: { id },
        data: {
          status: "FAILED",
          failureReason:
            "Unable to create payment order. No payment was confirmed.",
        },
      });
      throw error;
    }
  }

  async verify(p: AuthPrincipal, dto: SoftwareVerifyDto) {
    await this.authorize(p, dto.businessId);
    const row = await this.prisma.softwarePayment.findUnique({
      where: { gatewayOrderId: dto.razorpayOrderId },
    });
    if (!row || row.businessId !== dto.businessId)
      throw new NotFoundException("Software payment order not found.");
    if (
      !this.gateway.verifyCheckout(
        row.gatewayOrderId!,
        dto.razorpayPaymentId,
        dto.razorpaySignature,
      )
    )
      throw new UnauthorizedException("Invalid payment signature.");
    const payment = await this.gateway.fetchPayment(dto.razorpayPaymentId);
    await this.reconcile(row, payment, p.userId);
    const updated = await this.prisma.softwarePayment.findUniqueOrThrow({
      where: { id: row.id },
    });
    if (!updated.paidAt)
      throw new ConflictException(
        "Payment has not been captured yet. Your purchase will activate after confirmation.",
      );
    return {
      message:
        updated.status === "REFUNDED"
          ? "This software payment has been refunded."
          : "Payment verified. Your HeyLane subscription is active.",
      payment: updated,
    };
  }

  async reconcile(
    row: SoftwarePayment,
    payment: GatewayPayment,
    actorId?: string,
  ) {
    if (
      payment.order_id !== row.gatewayOrderId ||
      payment.amount !== row.amountPaise ||
      payment.currency !== row.currency
    )
      throw new BadRequestException(
        "Payment amount, currency, or order does not match.",
      );
    if (!/^pay_[a-zA-Z0-9]+$/.test(payment.id))
      throw new BadRequestException("Invalid gateway payment reference.");
    return this.prisma.$transaction(async (tx) => {
      await this.lock(tx, row.businessId);
      const current = await tx.softwarePayment.findUniqueOrThrow({
        where: { id: row.id },
      });
      if (
        current.gatewayPaymentId &&
        current.gatewayPaymentId !== payment.id &&
        current.paidAt
      )
        return;
      if (["captured", "refunded"].includes(payment.status)) {
        if (!current.paidAt)
          await this.activate(tx, current, actorId, {
            gatewayPaymentId: payment.id,
            method: payment.method ?? "RAZORPAY",
          });
        const refunded =
          payment.amount_refunded ??
          (payment.status === "refunded" ? payment.amount : 0);
        if (refunded > current.refundedPaise) {
          if (!Number.isSafeInteger(refunded) || refunded > row.amountPaise)
            throw new BadRequestException("Invalid refunded amount.");
          const updated = await tx.softwarePayment.update({
            where: { id: row.id },
            data: {
              refundedPaise: refunded,
              ...(refunded === row.amountPaise ? { status: "REFUNDED" } : {}),
            },
          });
          // Revoke only the period purchased by this receipt; older refunds cannot cancel a newer renewal.
          if (
            refunded === row.amountPaise &&
            updated.subscriptionId &&
            updated.periodEnd
          ) {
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
                      currentPeriodStart: previousPayment.periodStart!,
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
      } else if (
        payment.status === "failed" &&
        !current.paidAt &&
        current.status !== "FAILED"
      ) {
        await tx.softwarePayment.update({
          where: { id: row.id },
          data: {
            status: "FAILED",
            failureReason: (
              payment.error_description ?? "Payment failed at gateway"
            ).slice(0, 500),
          },
        });
        await this.audit(tx, row, "software_payment.failed", actorId);
      }
    });
  }

  private lock(tx: Prisma.TransactionClient, businessId: string) {
    return tx.$queryRaw`SELECT id FROM businesses WHERE id = ${businessId}::uuid FOR UPDATE`;
  }

  private async activate(
    tx: Prisma.TransactionClient,
    row: SoftwarePayment,
    actorId?: string,
    gateway?: { gatewayPaymentId: string; method: string },
  ) {
    const now = new Date();
    const business = await tx.business.findUniqueOrThrow({
      where: { id: row.businessId },
    });
    if (
      business.deletedAt ||
      ["DELETED", "SUSPENDED"].includes(business.status)
    )
      throw new ConflictException(
        "This business requires support review before subscription activation.",
      );
    const existing = await tx.subscription.findFirst({
      where: { businessId: row.businessId, deletedAt: null },
      orderBy: { createdAt: "desc" },
    });
    const samePaidPlan =
      existing?.status === "ACTIVE" &&
      existing.planId === row.planId &&
      existing.currentPeriodEnd > now;
    // Plan changes take effect now. A same-plan renewal adds a full period to the paid-through date.
    const start = samePaidPlan ? existing.currentPeriodEnd : now;
    const end = nextBillingDate(start, row.billingCycle);
    const data = {
      planId: row.planId,
      status: "ACTIVE" as const,
      currentPeriodStart: samePaidPlan ? existing.currentPeriodStart : start,
      currentPeriodEnd: end,
      cancelAtPeriodEnd: false,
      trialEndsAt: null,
    };
    const subscription = existing
      ? await tx.subscription.update({ where: { id: existing.id }, data })
      : await tx.subscription.create({
          data: { id: randomUUID(), businessId: row.businessId, ...data },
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

  private audit(
    tx: Prisma.TransactionClient,
    row: SoftwarePayment,
    action: string,
    actorId?: string,
    details: Record<string, string | number> = {},
  ) {
    return tx.auditLog.create({
      data: {
        id: randomUUID(),
        businessId: row.businessId,
        actorId: actorId ?? null,
        action,
        entityType: "SoftwarePayment",
        entityId: row.id,
        after: details,
        requestId: randomUUID(),
      },
    });
  }

  async webhook(raw: Buffer, signature?: string) {
    if (!signature || !this.gateway.verifyWebhook(raw, signature))
      throw new UnauthorizedException(
        "Invalid software payment webhook signature.",
      );
    const event = JSON.parse(raw.toString("utf8")) as {
      event?: string;
      payload?: {
        payment?: { entity?: { id?: string; order_id?: string } };
        refund?: { entity?: { payment_id?: string } };
      };
    };
    if (
      !["payment.captured", "payment.failed", "refund.processed"].includes(
        event.event ?? "",
      )
    )
      return { accepted: true, ignored: true };
    const paymentId =
      event.payload?.payment?.entity?.id ??
      event.payload?.refund?.entity?.payment_id;
    if (!paymentId) return { accepted: true, ignored: true };
    const payment = await this.gateway.fetchPayment(paymentId);
    const row = payment.order_id
      ? await this.prisma.softwarePayment.findUnique({
          where: { gatewayOrderId: payment.order_id },
        })
      : null;
    if (!row) return { accepted: true, ignored: true };
    await this.reconcile(row, payment);
    return { accepted: true };
  }

  async list(query: SoftwarePaymentQuery) {
    const { page = 1, limit = 20 } = query;
    const search = query.search?.trim();
    const where: Prisma.SoftwarePaymentWhereInput = {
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
      if (group.status === "PENDING") summary.pending += group._count.id;
      if (group.status === "FAILED") summary.failed += group._count.id;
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

  async detail(id: string) {
    const payment = await this.prisma.softwarePayment.findUnique({
      where: { id },
      include: {
        business: { select: { id: true, name: true, status: true } },
        subscription: true,
      },
    });
    if (!payment) throw new NotFoundException("Software payment not found.");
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

  async sync(id: string, actorId: string) {
    const row = await this.prisma.softwarePayment.findUnique({ where: { id } });
    if (!row) throw new NotFoundException("Software payment not found.");
    if (!row.gatewayOrderId || row.gateway !== "RAZORPAY")
      throw new BadRequestException(
        "This receipt has no gateway order to check.",
      );
    const payments = await this.gateway.fetchOrderPayments(row.gatewayOrderId);
    // Capture before recording failures, since an order can have multiple attempts.
    for (const payment of [...payments.items].sort(
      (a, b) =>
        Number(["captured", "refunded"].includes(b.status)) -
        Number(["captured", "refunded"].includes(a.status)),
    ))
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

  async manual(actorId: string, dto: SoftwareManualPaymentDto) {
    const reference = dto.reference.trim();
    if (reference.length < 6 || dto.note.trim().length < 10)
      throw new BadRequestException(
        "Enter a valid receipt reference and payment note.",
      );
    const quote = await this.quote(dto);
    const result = await this.prisma.$transaction(async (tx) => {
      await this.lock(tx, dto.businessId);
      const existing = await tx.softwarePayment.findUnique({
        where: { reference },
      });
      if (existing) {
        if (
          existing.businessId === dto.businessId &&
          existing.planId === dto.planId &&
          existing.billingCycle === dto.billingCycle &&
          existing.gateway === "MANUAL" &&
          existing.method === dto.method &&
          existing.amountPaise === quote.amountPaise
        )
          return { payment: existing, duplicate: true };
        throw new ConflictException(
          "This receipt reference is already recorded.",
        );
      }
      const row = await tx.softwarePayment.create({
        data: {
          id: randomUUID(),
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

    if (!result.duplicate && this.platformBilling) {
      try {
        const biz = await this.prisma.business.findUnique({
          where: { id: dto.businessId },
          include: {
            branches: {
              where: { deletedAt: null },
              select: { addressLine1: true, city: true, state: true, postalCode: true },
              take: 1,
            },
            memberships: {
              where: { role: "OWNER", isActive: true, deletedAt: null },
              include: { user: { select: { name: true, email: true, phone: true } } },
              take: 1,
            },
          },
        });
        const owner = biz?.memberships?.[0]?.user;
        const primaryBranch = biz?.branches?.[0];
        const branchAddress = primaryBranch
          ? [primaryBranch.addressLine1, primaryBranch.city, primaryBranch.state, primaryBranch.postalCode]
              .filter(Boolean)
              .join(", ")
          : "";
        if (biz) {
          await this.platformBilling.issueRegistrationInvoice({
            businessId: biz.id,
            businessName: biz.legalName || biz.name,
            businessCode: biz.businessCode,
            businessAddress: branchAddress,
            businessGstin: biz.gstin || null,
            ownerName: owner?.name || null,
            ownerPhone: owner?.phone || null,
            ownerEmail: owner?.email || null,
            planId: dto.planId,
            billingCycle: dto.billingCycle,
            paymentMethod: dto.method || "Manual Receipt",
            gatewayPaymentId: reference,
            amountOverridePaise: result.payment.amountPaise,
          });
        }
      } catch {
        // Non-blocking: payment is already recorded
      }
    }

    return result;
  }
}
