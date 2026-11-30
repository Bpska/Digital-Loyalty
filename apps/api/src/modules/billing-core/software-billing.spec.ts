import { ConfigService } from "@nestjs/config";
import { createHmac } from "node:crypto";
import { Prisma } from "@prisma/client";
import {
  nextBillingDate,
  SoftwareBillingService,
} from "./software-billing.service";
import { SoftwareGatewayService } from "./software-gateway.service";
import { SubscriptionBillingService } from "./subscription-billing.service";
import { SuperAdminGuard } from "../../common/auth/super-admin.guard";
import type { ExecutionContext } from "@nestjs/common";

jest.mock("@nestjs/schedule", () => ({ Cron: () => () => {} }));

const businessId = "10000000-0000-4000-8000-000000000001";
const planId = "10000000-0000-4000-8000-000000000002";
const principal = {
  userId: "10000000-0000-4000-8000-000000000003",
  sessionId: "session",
  platformRole: "NONE",
};
const order = { businessId, planId, billingCycle: "MONTHLY" as const };
const captured = {
  id: "pay_test",
  order_id: "order_test",
  amount: 99000,
  currency: "INR",
  status: "captured",
  method: "upi",
  amount_refunded: 0,
};

function setup() {
  let row: any = {
    id: "10000000-0000-4000-8000-000000000004",
    ...order,
    planName: "Growth",
    amountPaise: 99000,
    currency: "INR",
    gateway: "RAZORPAY",
    gatewayOrderId: "order_test",
    gatewayPaymentId: null,
    status: "PENDING",
    paidAt: null,
    refundedPaise: 0,
  };
  let subscription: any = null;
  const db: any = {
    membership: { findFirst: jest.fn().mockResolvedValue({ role: "OWNER" }) },
    business: {
      findFirst: jest
        .fn()
        .mockResolvedValue({ id: businessId, status: "ACTIVE" }),
      findUniqueOrThrow: jest
        .fn()
        .mockResolvedValue({ id: businessId, status: "ACTIVE" }),
      update: jest.fn(),
    },
    plan: {
      findFirst: jest.fn().mockResolvedValue({
        id: planId,
        name: "Growth",
        priceMonthly: new Prisma.Decimal(990),
        priceYearly: new Prisma.Decimal(9900),
      }),
    },
    softwarePayment: {
      findFirst: jest.fn().mockResolvedValue(null),
      findUnique: jest.fn(async ({ where }: any) =>
        where.reference
          ? row.reference === where.reference
            ? row
            : null
          : row,
      ),
      findUniqueOrThrow: jest.fn(async () => row),
      create: jest.fn(async ({ data }: any) => {
        row = { ...row, ...data };
        return { ...row };
      }),
      update: jest.fn(async ({ data }: any) => {
        row = { ...row, ...data };
        return { ...row };
      }),
    },
    subscription: {
      findFirst: jest.fn(async () => subscription),
      create: jest.fn(async ({ data }: any) => {
        subscription = { ...data };
        return { ...subscription };
      }),
      update: jest.fn(async ({ data }: any) => {
        subscription = { ...subscription, ...data };
        return { ...subscription };
      }),
      updateMany: jest.fn(async ({ where, data }: any) => {
        if (
          subscription?.id === where.id &&
          subscription.currentPeriodEnd.getTime() ===
            where.currentPeriodEnd.getTime()
        ) {
          subscription = { ...subscription, ...data };
          return { count: 1 };
        }
        return { count: 0 };
      }),
    },
    auditLog: { create: jest.fn().mockResolvedValue({}) },
    $queryRaw: jest.fn().mockResolvedValue([]),
  };
  db.$transaction = jest.fn((fn: any) => fn(db));
  const gateway: any = {
    configured: jest.fn().mockReturnValue(true),
    keyId: jest.fn().mockReturnValue("rzp_test_public"),
    createOrder: jest
      .fn()
      .mockResolvedValue({ id: "order_test", amount: 99000, currency: "INR" }),
    verifyCheckout: jest.fn().mockReturnValue(true),
    verifyWebhook: jest.fn().mockReturnValue(true),
    fetchPayment: jest.fn().mockResolvedValue(captured),
  };
  const service = new SoftwareBillingService(db, gateway);
  return {
    db,
    gateway,
    service,
    row: () => row,
    subscription: () => subscription,
    setSubscription: (value: any) => {
      subscription = value;
      db.softwarePayment.findFirst.mockResolvedValue({
        planId: value.planId,
        periodEnd: value.currentPeriodEnd,
        periodStart: value.currentPeriodStart,
      });
    },
  };
}

describe("Software billing", () => {
  it("clamps calendar months and leap-year renewals", () => {
    expect(
      nextBillingDate(
        new Date("2028-01-31T10:00:00Z"),
        "MONTHLY",
      ).toISOString(),
    ).toBe("2028-02-29T10:00:00.000Z");
    expect(
      nextBillingDate(new Date("2028-02-29T10:00:00Z"), "YEARLY").toISOString(),
    ).toBe("2029-02-28T10:00:00.000Z");
  });
  it("rejects another business before contacting the gateway", async () => {
    const s = setup();
    s.db.membership.findFirst.mockResolvedValue(null);
    await expect(s.service.createOrder(principal, order)).rejects.toThrow(
      "Only this business",
    );
    expect(s.gateway.createOrder).not.toHaveBeenCalled();
  });
  it("uses the database plan price and records a pending intent", async () => {
    const s = setup();
    const result = await s.service.createOrder(principal, {
      ...order,
      amount: 1,
    } as any);
    expect(result.amount).toBe(99000);
    expect(s.row().status).toBe("PENDING");
    expect(s.gateway.createOrder).toHaveBeenCalledWith(
      expect.any(String),
      99000,
      businessId,
    );
  });
  it("rejects an unavailable yearly cycle without creating an order", async () => {
    const s = setup();
    s.db.plan.findFirst.mockResolvedValue({
      name: "Monthly",
      priceMonthly: 990,
      priceYearly: null,
    });
    await expect(
      s.service.createOrder(principal, { ...order, billingCycle: "YEARLY" }),
    ).rejects.toThrow("not available");
    expect(s.db.softwarePayment.create).not.toHaveBeenCalled();
  });
  it("records gateway order creation failures without activating access", async () => {
    const s = setup();
    s.gateway.createOrder.mockRejectedValue(new Error("Offline"));
    await expect(s.service.createOrder(principal, order)).rejects.toThrow(
      "Offline",
    );
    expect(s.row().status).toBe("FAILED");
    expect(s.db.subscription.create).not.toHaveBeenCalled();
  });
  it("rejects a forged checkout signature before fetching a payment", async () => {
    const s = setup();
    s.gateway.verifyCheckout.mockReturnValue(false);
    await expect(
      s.service.verify(principal, {
        businessId,
        razorpayOrderId: "order_test",
        razorpayPaymentId: "pay_test",
        razorpaySignature: "forged",
      }),
    ).rejects.toThrow("signature");
    expect(s.gateway.fetchPayment).not.toHaveBeenCalled();
  });
  it.each([{ amount: 1 }, { currency: "USD" }, { order_id: "order_other" }])(
    "rejects a mismatched gateway capture %j",
    async (change) => {
      const s = setup();
      await expect(
        s.service.reconcile(s.row(), { ...captured, ...change }),
      ).rejects.toThrow("does not match");
      expect(s.db.subscription.create).not.toHaveBeenCalled();
    },
  );
  it("does not grant software access for an authorized but uncaptured payment", async () => {
    const s = setup();
    s.gateway.fetchPayment.mockResolvedValue({
      ...captured,
      status: "authorized",
    });
    await expect(
      s.service.verify(principal, {
        businessId,
        razorpayOrderId: "order_test",
        razorpayPaymentId: "pay_test",
        razorpaySignature: "signature",
      }),
    ).rejects.toThrow("not been captured");
    expect(s.db.subscription.create).not.toHaveBeenCalled();
  });
  it("activates a captured purchase once despite duplicate confirmation", async () => {
    const s = setup();
    await s.service.reconcile(s.row(), captured);
    const end = s.subscription().currentPeriodEnd;
    await s.service.reconcile(s.row(), captured);
    expect(s.row().status).toBe("CAPTURED");
    expect(s.subscription().currentPeriodEnd).toEqual(end);
    expect(s.db.subscription.create).toHaveBeenCalledTimes(1);
    expect(s.db.subscription.update).not.toHaveBeenCalled();
    expect(s.db.auditLog.create).toHaveBeenCalledTimes(1);
  });
  it("extends a prepaid same-plan renewal from the existing end date", async () => {
    const s = setup();
    const end = new Date("2030-01-31T10:00:00Z");
    const start = new Date("2030-01-01T10:00:00Z");
    s.setSubscription({
      id: "subscription",
      planId,
      status: "ACTIVE",
      currentPeriodStart: start,
      currentPeriodEnd: end,
    });
    await s.service.reconcile(s.row(), captured);
    expect(s.subscription().currentPeriodEnd.toISOString()).toBe(
      "2030-02-28T10:00:00.000Z",
    );
    expect(s.subscription().currentPeriodStart).toEqual(start);
    expect(s.row().periodStart).toEqual(end);
  });
  it("does not let a late failed attempt overwrite a confirmed payment", async () => {
    const s = setup();
    await s.service.reconcile(s.row(), captured);
    await s.service.reconcile(s.row(), { ...captured, status: "failed" });
    expect(s.row().status).toBe("CAPTURED");
  });
  it("records a failed attempt, then allows a successful retry for that order", async () => {
    const s = setup();
    await s.service.reconcile(s.row(), {
      ...captured,
      id: "pay_failed",
      status: "failed",
    });
    expect(s.row().status).toBe("FAILED");
    expect(s.db.subscription.create).not.toHaveBeenCalled();
    await s.service.reconcile(s.row(), captured);
    expect(s.row().status).toBe("CAPTURED");
  });
  it("tracks partial refunds and handles full refund replay without reactivation", async () => {
    const s = setup();
    await s.service.reconcile(s.row(), captured);
    await s.service.reconcile(s.row(), { ...captured, amount_refunded: 10000 });
    expect(s.row().refundedPaise).toBe(10000);
    expect(s.row().status).toBe("CAPTURED");
    const refund = { ...captured, status: "refunded", amount_refunded: 99000 };
    await s.service.reconcile(s.row(), refund);
    await s.service.reconcile(s.row(), refund);
    expect(s.row().status).toBe("REFUNDED");
    expect(s.subscription().status).toBe("CANCELLED");
    expect(s.db.subscription.create).toHaveBeenCalledTimes(1);
  });
  it("restores the previously paid-through date when refunding a future renewal", async () => {
    const s = setup();
    const end = new Date("2030-01-31T10:00:00Z");
    s.setSubscription({
      id: "subscription",
      planId,
      status: "ACTIVE",
      currentPeriodStart: new Date(),
      currentPeriodEnd: end,
    });
    await s.service.reconcile(s.row(), captured);
    await s.service.reconcile(s.row(), {
      ...captured,
      status: "refunded",
      amount_refunded: 99000,
    });
    expect(s.subscription().currentPeriodEnd).toEqual(end);
    expect(s.subscription().status).toBe("ACTIVE");
  });
  it("rejects unsigned webhooks and ignores unrelated signed events", async () => {
    const s = setup();
    await expect(s.service.webhook(Buffer.from("{}"))).rejects.toThrow(
      "signature",
    );
    expect(
      await s.service.webhook(
        Buffer.from('{"event":"subscription.activated"}'),
        "signed",
      ),
    ).toEqual({ accepted: true, ignored: true });
    expect(s.gateway.fetchPayment).not.toHaveBeenCalled();
  });

  it("recovers a captured purchase through a signed webhook only once", async () => {
    const s = setup();
    const body = Buffer.from(
      JSON.stringify({
        event: "payment.captured",
        payload: { payment: { entity: { id: captured.id } } },
      }),
    );
    await s.service.webhook(body, "signed");
    await s.service.webhook(body, "signed");
    expect(s.row().status).toBe("CAPTURED");
    expect(s.db.subscription.create).toHaveBeenCalledTimes(1);
  });

  it("ignores gateway payments that do not belong to the software ledger", async () => {
    const s = setup();
    s.db.softwarePayment.findUnique.mockResolvedValue(null);
    const body = Buffer.from(
      JSON.stringify({
        event: "payment.captured",
        payload: { payment: { entity: { id: captured.id } } },
      }),
    );
    expect(await s.service.webhook(body, "signed")).toEqual({
      accepted: true,
      ignored: true,
    });
    expect(s.db.subscription.create).not.toHaveBeenCalled();
  });

  it("does not restore access from a previously refunded receipt", async () => {
    const s = setup();
    s.setSubscription({
      id: "subscription",
      planId,
      status: "ACTIVE",
      currentPeriodStart: new Date(),
      currentPeriodEnd: new Date("2030-01-31T10:00:00Z"),
    });
    await s.service.reconcile(s.row(), captured);
    s.db.softwarePayment.findFirst.mockResolvedValue(null);
    await s.service.reconcile(s.row(), {
      ...captured,
      status: "refunded",
      amount_refunded: 99000,
    });
    expect(s.subscription().status).toBe("CANCELLED");
  });

  it("does not revoke a newer subscription period when an older purchase is refunded", async () => {
    const s = setup();
    await s.service.reconcile(s.row(), captured);
    s.setSubscription({
      ...s.subscription(),
      currentPeriodEnd: new Date("2030-01-31T10:00:00Z"),
    });
    await s.service.reconcile(s.row(), {
      ...captured,
      status: "refunded",
      amount_refunded: 99000,
    });
    expect(s.subscription().status).toBe("ACTIVE");
    expect(s.subscription().currentPeriodEnd.toISOString()).toBe(
      "2030-01-31T10:00:00.000Z",
    );
  });
  it("makes offline receipts idempotent and audits their actor", async () => {
    const s = setup();
    const dto = {
      ...order,
      reference: "BANK-12345",
      method: "BANK_TRANSFER",
      note: "Received bank transfer today",
    };
    await s.service.manual(principal.userId, dto);
    const end = s.subscription().currentPeriodEnd;
    const repeated = await s.service.manual(principal.userId, dto);
    expect(repeated.duplicate).toBe(true);
    expect(s.subscription().currentPeriodEnd).toEqual(end);
    expect(s.db.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          actorId: principal.userId,
          action: "software_payment.captured",
        }),
      }),
    );
  });
  it("rejects reusing an offline receipt reference for another business", async () => {
    const s = setup();
    const dto = {
      ...order,
      reference: "BANK-12345",
      method: "BANK_TRANSFER",
      note: "Received bank transfer today",
    };
    await s.service.manual(principal.userId, dto);
    await expect(
      s.service.manual(principal.userId, {
        ...dto,
        businessId: "another-business",
      }),
    ).rejects.toThrow("already recorded");
  });
});

describe("Software payment signatures and admin restriction", () => {
  it("validates HMAC using the persisted order and raw webhook bytes", () => {
    const config = new ConfigService({
      RAZORPAY_KEY_SECRET: "checkout-secret",
      RAZORPAY_WEBHOOK_SECRET: "webhook-secret",
    });
    const gateway = new SoftwareGatewayService(config);
    const signature = createHmac("sha256", "checkout-secret")
      .update("order_test|pay_test")
      .digest("hex");
    expect(gateway.verifyCheckout("order_test", "pay_test", signature)).toBe(
      true,
    );
    expect(gateway.verifyCheckout("order_other", "pay_test", signature)).toBe(
      false,
    );
    expect(
      gateway.verifyCheckout("order_test", "pay_test", "x".repeat(64)),
    ).toBe(false);
    const raw = Buffer.from('{ "event": "payment.captured" }');
    const signed = createHmac("sha256", "webhook-secret")
      .update(raw)
      .digest("hex");
    expect(gateway.verifyWebhook(raw, signed)).toBe(true);
    expect(
      gateway.verifyWebhook(
        Buffer.from('{"event":"payment.captured"}'),
        signed,
      ),
    ).toBe(false);
  });
  it("allows only a super admin to access the admin payment controls", () => {
    const context = (platformRole: string) =>
      ({
        switchToHttp: () => ({
          getRequest: () => ({ context: { principal: { platformRole } } }),
        }),
      }) as unknown as ExecutionContext;
    const guard = new SuperAdminGuard();
    expect(() => guard.canActivate(context("SUPPORT"))).toThrow(
      "Super administrator",
    );
    expect(() => guard.canActivate(context("NONE"))).toThrow(
      "Super administrator",
    );
    expect(guard.canActivate(context("SUPER_ADMIN"))).toBe(true);
  });
  it("expires overdue subscriptions without simulating a successful charge", async () => {
    const db: any = {
      subscription: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: "s",
            businessId,
            cancelAtPeriodEnd: false,
            currentPeriodEnd: new Date("2025-01-01"),
          },
        ]),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      outboxEvent: { create: jest.fn() },
    };
    db.$transaction = jest.fn((fn: any) => fn(db));
    await new SubscriptionBillingService(db).runDailyBillingCycle();
    expect(db.subscription.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ data: { status: "PAST_DUE" } }),
    );
    expect(db.outboxEvent.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          eventType: "subscription.payment_due",
        }),
      }),
    );
  });
});
