import { Injectable, Logger } from "@nestjs/common";
import { Cron } from "@nestjs/schedule";
import { randomUUID } from "node:crypto";
import { PrismaService } from "../../database/prisma.service";

/** Without a recurring mandate, only verified receipts can extend a paid period. */
@Injectable()
export class SubscriptionBillingService {
  private readonly logger = new Logger(SubscriptionBillingService.name);
  private isRunning = false;
  constructor(private readonly prisma: PrismaService) {}

  @Cron("0 1 * * *", { timeZone: "Asia/Kolkata" })
  async runDailyBillingCycle(): Promise<void> {
    if (this.isRunning) return;
    this.isRunning = true;
    const now = new Date();
    try {
      const due = await this.prisma.subscription.findMany({
        where: {
          status: { in: ["ACTIVE", "TRIAL"] },
          deletedAt: null,
          currentPeriodEnd: { lte: now },
        },
      });
      for (const sub of due) {
        try {
          await this.prisma.$transaction(async (tx) => {
            const result = await tx.subscription.updateMany({
              where: {
                id: sub.id,
                status: { in: ["ACTIVE", "TRIAL"] },
                currentPeriodEnd: { lte: now },
              },
              data: {
                status: sub.cancelAtPeriodEnd ? "CANCELLED" : "PAST_DUE",
              },
            });
            if (result.count)
              await tx.outboxEvent.create({
                data: {
                  id: randomUUID(),
                  businessId: sub.businessId,
                  eventType: sub.cancelAtPeriodEnd
                    ? "subscription.cancelled"
                    : "subscription.payment_due",
                  aggregateId: sub.id,
                  payload: {
                    subscriptionId: sub.id,
                    expiredAt: sub.currentPeriodEnd.toISOString(),
                  },
                },
              });
          });
        } catch (error) {
          this.logger.error(`Unable to expire subscription ${sub.id}`, error);
        }
      }
    } finally {
      this.isRunning = false;
    }
  }
}
