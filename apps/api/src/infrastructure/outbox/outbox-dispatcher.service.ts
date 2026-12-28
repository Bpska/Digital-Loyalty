import { Inject, Injectable, Logger, OnModuleDestroy, OnModuleInit, Optional } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import Redis from 'ioredis';
import { REDIS_CACHE } from '../redis/redis.tokens';

export interface DispatchResult {
  dispatched: number;
  succeeded: number;
  failed: number;
}

@Injectable()
export class OutboxDispatcherService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(OutboxDispatcherService.name);
  private timer?: NodeJS.Timeout;
  private isProcessing = false;

  constructor(
    private readonly prisma: PrismaService,
    @Optional() @Inject(REDIS_CACHE) private readonly redis?: Redis,
  ) {}

  onModuleInit() {
    // Run background outbox dispatch loop every 5 seconds
    this.timer = setInterval(() => void this.dispatchPending(), 5_000);
    this.timer.unref();
    void this.dispatchPending();
  }

  onModuleDestroy() {
    if (this.timer) {
      clearInterval(this.timer);
    }
  }

  /**
   * Process pending outbox events from the PostgreSQL database.
   * Guarantees database-transaction persistence and reliable dispatch with exponential backoff.
   */
  async dispatchPending(limit = 50): Promise<DispatchResult> {
    if (this.isProcessing) {
      return { dispatched: 0, succeeded: 0, failed: 0 };
    }
    this.isProcessing = true;

    let succeeded = 0;
    let failed = 0;

    try {
      const now = new Date();
      // A worker may die after claiming an event. Expired leases make those
      // events eligible again instead of leaving them stuck forever.
      await this.prisma.outboxEvent.updateMany({
        where: { status: 'PROCESSING', availableAt: { lte: now } },
        data: { status: 'PENDING' },
      });
      // Select pending events that are ready for dispatch (availableAt <= now)
      const events = await this.prisma.outboxEvent.findMany({
        where: {
          status: 'PENDING',
          availableAt: { lte: now },
          attempts: { lt: 5 },
        },
        orderBy: [{ occurredAt: 'asc' }, { id: 'asc' }],
        take: limit,
      });

      for (const event of events) {
        // This conditional update is the cross-process claim. Only one API
        // replica can transition a particular event from PENDING.
        const claim = await this.prisma.outboxEvent.updateMany({
          where: { id: event.id, status: 'PENDING' },
          data: {
            status: 'PROCESSING',
            availableAt: new Date(Date.now() + 60_000),
          },
        });
        if (claim.count !== 1) continue;
        try {
          await this.publishEvent(event);
          // Mark delivered directly in PostgreSQL database
          await this.prisma.outboxEvent.update({
            where: { id: event.id },
            data: {
              status: 'DELIVERED',
              deliveredAt: new Date(),
              lastError: null,
            },
          });
          succeeded++;
        } catch (error) {
          failed++;
          const nextAttempt = event.attempts + 1;
          const backoffMs = Math.min(60_000, 1000 * Math.pow(2, nextAttempt));
          const isFailed = nextAttempt >= 5;
          const errorMessage = error instanceof Error ? error.message : String(error);

          this.logger.warn(`Failed to dispatch outbox event ${event.id} (attempt ${nextAttempt}/5): ${errorMessage}`);

          await this.prisma.outboxEvent.update({
            where: { id: event.id },
            data: {
              attempts: { increment: 1 },
              lastError: errorMessage.slice(0, 500),
              availableAt: new Date(Date.now() + backoffMs),
              status: isFailed ? 'DEAD_LETTER' : 'PENDING',
            },
          });
        }
      }
    } catch (err) {
      this.logger.error('Error in outbox dispatch loop:', err);
    } finally {
      this.isProcessing = false;
    }

    return {
      dispatched: succeeded + failed,
      succeeded,
      failed,
    };
  }

  async listDeadLetterEvents(limit = 50) {
    return this.prisma.outboxEvent.findMany({
      where: { status: 'DEAD_LETTER' },
      orderBy: { occurredAt: 'desc' },
      take: limit,
    });
  }

  async replayDeadLetterEvent(id: string): Promise<boolean> {
    const updated = await this.prisma.outboxEvent.updateMany({
      where: { id, status: 'DEAD_LETTER' },
      data: {
        status: 'PENDING',
        attempts: 0,
        availableAt: new Date(),
        lastError: null,
      },
    });
    return updated.count === 1;
  }

  /**
   * Publish single event payload to subscribers.
   */
  private async publishEvent(event: {
    id: string;
    eventType: string;
    aggregateId: string;
    businessId: string | null;
    branchId: string | null;
    payload: unknown;
    occurredAt: Date;
  }): Promise<void> {
    const serialized = JSON.stringify({
      id: event.id,
      eventType: event.eventType,
      aggregateId: event.aggregateId,
      businessId: event.businessId,
      branchId: event.branchId,
      payload: event.payload,
      occurredAt: event.occurredAt.toISOString(),
    });

    if (!this.redis || this.redis.status !== 'ready') {
      throw new Error('Outbox transport is unavailable');
    }
    await this.redis.publish(`outbox:${event.eventType}`, serialized);
    await this.redis.publish('outbox:events', serialized);
  }
}
