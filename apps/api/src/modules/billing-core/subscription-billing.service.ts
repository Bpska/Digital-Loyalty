import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { v7 as uuidv7 } from 'uuid';
import { PrismaService } from '../../database/prisma.service';

/**
 * Handles recurring subscription billing.
 *
 * Runs daily at 01:00 IST and processes all subscriptions where:
 *  - status = ACTIVE
 *  - currentPeriodEnd <= now (overdue or due today)
 *
 * For each qualifying subscription it:
 *  1. Attempts to charge subscription (simulated/wired when live payment processor is attached).
 *  2. On success: extends currentPeriodEnd by 30 days.
 *  3. On failure: transitions to PAST_DUE and fires OutboxEvent.
 */
@Injectable()
export class SubscriptionBillingService {
  private readonly logger = new Logger(SubscriptionBillingService.name);
  private isRunning = false;

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Daily billing run. Cron: 01:00 every day.
   */
  @Cron('0 1 * * *', { timeZone: 'Asia/Kolkata' })
  async runDailyBillingCycle(): Promise<void> {
    if (this.isRunning) {
      this.logger.warn('[Billing] Previous billing cycle still running, skipping.');
      return;
    }

    this.isRunning = true;
    const now = new Date();
    this.logger.log(`[Billing] Starting daily billing cycle at ${now.toISOString()}`);

    try {
      const dueSubscriptions = await this.prisma.subscription.findMany({
        where: {
          status: 'ACTIVE',
          currentPeriodEnd: { lte: now },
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

      this.logger.log('[Billing] Daily billing cycle complete.');
    } finally {
      this.isRunning = false;
    }
  }

  private async chargeSubscription(sub: {
    id: string;
    businessId: string;
    planId: string;
    plan: { priceMonthly: unknown; name: string };
  }): Promise<void> {
    const paymentSucceeded = true; // Simulated success

    if (paymentSucceeded) {
      const nextPeriodEnd = new Date();
      nextPeriodEnd.setDate(nextPeriodEnd.getDate() + 30);

      await this.prisma.$transaction([
        this.prisma.subscription.update({
          where: { id: sub.id },
          data: {
            currentPeriodStart: new Date(),
            currentPeriodEnd: nextPeriodEnd,
            status: 'ACTIVE',
          },
        }),
        this.prisma.outboxEvent.create({
          data: {
            id: uuidv7(),
            businessId: sub.businessId,
            eventType: 'subscription.renewed',
            aggregateId: sub.id,
            payload: {
              subscriptionId: sub.id,
              planName: sub.plan.name,
              nextRenewal: nextPeriodEnd.toISOString(),
            },
          },
        }),
      ]);

      this.logger.log(`[Billing] Renewed subscription ${sub.id} -> next renewal: ${nextPeriodEnd.toISOString()}`);
    } else {
      await this.prisma.$transaction([
        this.prisma.subscription.update({
          where: { id: sub.id },
          data: { status: 'PAST_DUE' },
        }),
        this.prisma.outboxEvent.create({
          data: {
            id: uuidv7(),
            businessId: sub.businessId,
            eventType: 'subscription.payment_failed',
            aggregateId: sub.id,
            payload: { subscriptionId: sub.id, planName: sub.plan.name },
          },
        }),
      ]);

      this.logger.warn(`[Billing] Payment failed for subscription ${sub.id} - set to PAST_DUE`);
    }
  }
}
