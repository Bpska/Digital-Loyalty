import { Inject, Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue, Worker, type Job } from 'bullmq';
import Redis from 'ioredis';
import type { Environment } from '../../config/environment';
import { REDIS_QUEUE } from '../redis/redis.tokens';

export type BackgroundJobType = 'email.send' | 'email.otp' | 'webhook.dispatch' | 'report.generate';

export interface BackgroundJobPayload {
  type: BackgroundJobType;
  tenantId?: string;
  data: Record<string, unknown>;
}

@Injectable()
export class AsyncJobsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(AsyncJobsService.name);
  private connection: Redis | null = null;
  private queue: Queue<BackgroundJobPayload> | null = null;
  private worker: Worker<BackgroundJobPayload> | null = null;
  private readonly handlers = new Map<BackgroundJobType, (data: Record<string, unknown>, lastAttempt: boolean) => Promise<void>>();

  constructor(
    private readonly config: ConfigService<Environment, true>,
    @Inject(REDIS_QUEUE) private readonly producerConnection: Redis,
  ) {}

  onModuleInit(): void {
    const queueUrl = this.config.get('REDIS_QUEUE_URL', { infer: true });
    if (!queueUrl) return;

    try {
      this.connection = new Redis(queueUrl, {
        maxRetriesPerRequest: null,
        enableReadyCheck: true,
        lazyConnect: true,
      });

      this.queue = new Queue<BackgroundJobPayload>('heylane-background-jobs', {
        connection: this.producerConnection,
        defaultJobOptions: {
          attempts: 3,
          backoff: { type: 'exponential', delay: 2000 },
          removeOnComplete: 500,
          removeOnFail: 1000,
        },
      });

      this.worker = new Worker<BackgroundJobPayload>(
        'heylane-background-jobs',
        async (job: Job<BackgroundJobPayload>) => {
          this.logger.debug(`Processing job ${job.id} (${job.data.type})`);
          const handler = this.handlers.get(job.data.type);
          if (handler) await handler(job.data.data, job.attemptsMade + 1 >= (job.opts.attempts ?? 1));
          else if (job.data.type === 'email.otp') throw new Error('Email OTP handler is unavailable');
        },
        { connection: this.connection, concurrency: 5 },
      );

      this.worker.on('failed', (job, err) => {
        this.logger.warn(`Background job ${job?.id} (${job?.data?.type}) failed: ${err.message}`);
      });
    } catch (error) {
      this.logger.warn(`BullMQ initialization skipped: ${(error as Error).message}`);
    }
  }

  registerHandler(type: BackgroundJobType, handler: (data: Record<string, unknown>, lastAttempt: boolean) => Promise<void>): void {
    this.handlers.set(type, handler);
  }

  async enqueue(type: BackgroundJobType, data: Record<string, unknown>, tenantId?: string): Promise<boolean> {
    if (!this.queue) return false;
    try {
      await this.queue.add(type, { type, data, ...(tenantId ? { tenantId } : {}) });
      return true;
    } catch (error) {
      this.logger.warn(`Failed to enqueue ${type}: ${(error as Error).message}`);
      return false;
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.worker?.close().catch(() => undefined);
    await this.queue?.close().catch(() => undefined);
    if (this.connection && this.connection.status !== 'end') {
      await this.connection.quit().catch(() => this.connection?.disconnect());
    }
  }
}
