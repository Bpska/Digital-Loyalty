import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../../database/prisma.service';

/**
 * Dunning workflow: proactively handles PAST_DUE subscriptions.
 *
 * Schedule:
 *  Day 0 (immediate) → Payment failure → subscription becomes PAST_DUE (done by BillingService)
 *  Day 3             → First reminder email/WhatsApp
 *  Day 7             → Second reminder + grace warning
 *  Day 14            → Suspend business (status = SUSPENDED)
 *  Day 30            → Terminate subscription (status = CANCELED)
 */
@Injectable()
export class DunningService {
  private readonly logger = new Logger(DunningService.name);

  constructor(private readonly prisma: PrismaService) {}

  /** Runs every 6 hours to catch any newly lapsed subscriptions. */
  @Cron('0 */6 * * *', { timeZone: 'Asia/Kolkata' })
  async runDunning(): Promise<void> {
    this.logger.log('[Dunning] Starting dunning check...');

    const now = new Date();

    const pastDue = await this.prisma.subscription.findMany({
      where: { status: 'PAST_DUE' },
      include: {
        business: { select: { id: true, name: true, status: true } },
        plan: { select: { name: true } },
      },
    });

    for (const sub of pastDue) {
      const daysPastDue = Math.floor(
        (now.getTime() - sub.renewsAt.getTime()) / (1_000 * 60 * 60 * 24),
      );

      try {
        if (daysPastDue >= 30) {
          await this.terminate(sub.id, sub.businessId);
        } else if (daysPastDue >= 14) {
          await this.suspend(sub.id, sub.businessId);
        } else if (daysPastDue >= 7) {
          await this.sendReminder(sub.id, sub.businessId, 'SECOND_REMINDER', daysPastDue);
        } else if (daysPastDue >= 3) {
          await this.sendReminder(sub.id, sub.businessId, 'FIRST_REMINDER', daysPastDue);
        }
      } catch (err) {
        this.logger.error(`[Dunning] Error processing sub ${sub.id}:`, err);
      }
    }

    this.logger.log(`[Dunning] Processed ${pastDue.length} past-due subscriptions.`);
  }

  private async sendReminder(
    subscriptionId: string,
    businessId: string,
    reminderType: 'FIRST_REMINDER' | 'SECOND_REMINDER',
    daysPastDue: number,
  ): Promise<void> {
    // Avoid sending duplicate reminders: check OutboxEvent.
    const alreadySent = await this.prisma.outboxEvent.findFirst({
      where: { businessId, eventType: `dunning.${reminderType.toLowerCase()}`, aggregateId: subscriptionId },
    });
    if (alreadySent) return;

    await this.prisma.outboxEvent.create({
      data: {
        id: crypto.randomUUID(),
        businessId,
        eventType: `dunning.${reminderType.toLowerCase()}`,
        aggregateId: subscriptionId,
        payload: { subscriptionId, daysPastDue, reminderType },
      },
    });

    this.logger.warn(`[Dunning] ${reminderType} sent for subscription ${subscriptionId} (${daysPastDue} days past due)`);
    // TODO: Wire into NotificationService to send WhatsApp/email.
  }

  private async suspend(subscriptionId: string, businessId: string): Promise<void> {
    const alreadySuspended = await this.prisma.outboxEvent.findFirst({
      where: { businessId, eventType: 'dunning.suspended', aggregateId: subscriptionId },
    });
    if (alreadySuspended) return;

    await this.prisma.$transaction([
      this.prisma.business.update({
        where: { id: businessId },
        data: { status: 'SUSPENDED' },
      }),
      this.prisma.outboxEvent.create({
        data: {
          id: crypto.randomUUID(),
          businessId,
          eventType: 'dunning.suspended',
          aggregateId: subscriptionId,
          payload: { subscriptionId, reason: 'PAYMENT_OVERDUE_14_DAYS' },
        },
      }),
    ]);

    this.logger.warn(`[Dunning] Business ${businessId} SUSPENDED — subscription ${subscriptionId} is 14+ days past due.`);
  }

  private async terminate(subscriptionId: string, businessId: string): Promise<void> {
    const alreadyTerminated = await this.prisma.outboxEvent.findFirst({
      where: { businessId, eventType: 'dunning.terminated', aggregateId: subscriptionId },
    });
    if (alreadyTerminated) return;

    await this.prisma.$transaction([
      this.prisma.subscription.update({
        where: { id: subscriptionId },
        data: { status: 'CANCELED' },
      }),
      this.prisma.outboxEvent.create({
        data: {
          id: crypto.randomUUID(),
          businessId,
          eventType: 'dunning.terminated',
          aggregateId: subscriptionId,
          payload: { subscriptionId, reason: 'PAYMENT_OVERDUE_30_DAYS' },
        },
      }),
    ]);

    this.logger.error(`[Dunning] Subscription ${subscriptionId} TERMINATED — 30+ days past due.`);
  }
}
