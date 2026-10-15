import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../../database/prisma.service';

/**
 * Handles recurring subscription billing.
 *
 * Runs daily at 01:00 IST and processes all subscriptions where:
 *  - status = ACTIVE
 *  - renewsAt <= now (overdue or due today)
 *
 * For each qualifying subscription it:
 *  1. Attempts to charge via Razorpay (stubbed — wire in RazorpayService when ready).
 *  2. On success: extends renewsAt by the plan period.
 *  3. On failure: transitions to PAST_DUE and fires OutboxEvent for dunning.
 */
@Injectable()
export class SubscriptionBillingService {
  private readonly logger = new Logger(SubscriptionBillingService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Daily billing run. Cron: 01:00 every day.
   * Uses a database-level mutex via IdempotencyKey so concurrent replicas
   * don't double-charge (important for multi-instance deployments).
   */
  @Cron('0 1 * * *', { timeZone: 'Asia/Kolkata' })
  async runDailyBillingCycle(): Promise<void> {
    const runKey = `billing-cron-${new Date().toISOString().slice(0, 10)}`;
    this.logger.log(`[Billing] Starting daily billing cycle (key=${runKey})`);

    // Distributed deduplication: skip if already ran today.
    const existing = await this.prisma.idempotencyKey.findUnique({ where: { key: runKey } });
    if (existing) {
      this.logger.warn(`[Billing] Billing cycle already ran today, skipping.`);
      return;
    }
    await this.prisma.idempotencyKey.create({
      data: { key: runKey, businessId: 'system', status: 'PROCESSING', requestHash: runKey, responseBody: '' },
    });

    const now = new Date();
    const dueSubscriptions = await this.prisma.subscription.findMany({
      where: {
        status: 'ACTIVE',
        renewsAt: { lte: now },
      },
      include: {
        plan: true,
        business: { select: { id: true, name: true, status: true } },
      },
    });

    this.logger.log(`[Billing] Found ${dueSubscriptions.length} subscriptions due for renewal.`);

    for (const sub of dueSubscriptions) {
      try {
        await this.chargeSubscription(sub);
      } catch (error) {
        this.logger.error(`[Billing] Failed to process subscription ${sub.id}:`, error);
      }
    }

    // Mark as completed.
    await this.prisma.idempotencyKey.update({
      where: { key: runKey },
      data: { status: 'COMPLETED', responseBody: JSON.stringify({ processed: dueSubscriptions.length }) },
    });

    this.logger.log(`[Billing] Daily billing cycle complete.`);
  }

  private async chargeSubscription(sub: {
    id: string;
    businessId: string;
    planId: string;
    plan: { price: unknown; billingPeriodDays: number; name: string };
  }): Promise<void> {
    // TODO: Replace stub with actual Razorpay charge when RazorpayService is injected.
    // const order = await this.razorpay.createOrder(sub.plan.price, 'INR');
    // const payment = await this.razorpay.capturePayment(order.id);
    const paymentSucceeded = true; // Stub — assume success for now.

    if (paymentSucceeded) {
      const renewsAt = new Date();
      renewsAt.setDate(renewsAt.getDate() + sub.plan.billingPeriodDays);

      await this.prisma.$transaction([
        this.prisma.subscription.update({
          where: { id: sub.id },
          data: { renewsAt, status: 'ACTIVE' },
        }),
        this.prisma.outboxEvent.create({
          data: {
            id: crypto.randomUUID(),
            businessId: sub.businessId,
            eventType: 'subscription.renewed',
            aggregateId: sub.id,
            payload: { subscriptionId: sub.id, planName: sub.plan.name, nextRenewal: renewsAt.toISOString() },
          },
        }),
      ]);

      this.logger.log(`[Billing] Renewed subscription ${sub.id} → next renewal: ${renewsAt.toISOString()}`);
    } else {
      // Payment failed — transition to PAST_DUE for dunning.
      await this.prisma.$transaction([
        this.prisma.subscription.update({
          where: { id: sub.id },
          data: { status: 'PAST_DUE' },
        }),
        this.prisma.outboxEvent.create({
          data: {
            id: crypto.randomUUID(),
            businessId: sub.businessId,
            eventType: 'subscription.payment_failed',
            aggregateId: sub.id,
            payload: { subscriptionId: sub.id, planName: sub.plan.name },
          },
        }),
      ]);

      this.logger.warn(`[Billing] Payment failed for subscription ${sub.id} — set to PAST_DUE`);
    }
  }
}
