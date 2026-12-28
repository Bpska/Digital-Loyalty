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
  private dlq: Queue<Record<string, unknown>> | null = null;
  private worker: Worker<BackgroundJobPayload> | null = null;
  private readonly handlers = new Map<BackgroundJobType, (data: Record<string, unknown>, lastAttempt: boolean) => Promise<void>>();
  private readonly maxQueueDepth = Math.max(100, Number(process.env.MAX_QUEUE_DEPTH ?? 10_000));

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

      this.dlq = new Queue<Record<string, unknown>>('heylane-background-jobs-dlq', {
        connection: this.producerConnection,
        defaultJobOptions: {
          removeOnComplete: 5000,
          removeOnFail: 5000,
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
        const maxAttempts = job?.opts?.attempts ?? 1;
        if (job && job.attemptsMade >= maxAttempts && this.dlq) {
          void this.dlq
            .add('dead-letter', {
              originalJobId: job.id,
              type: job.data.type,
              tenantId: job.data.tenantId ?? null,
              data: job.data.data,
              attemptsMade: job.attemptsMade,
              failedReason: err.message,
              failedAt: new Date().toISOString(),
            })
            .catch((dlqErr: Error) => {
              this.logger.error(`Failed to push job ${job.id} to DLQ: ${dlqErr.message}`);
            });
        }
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
      const waiting = await this.queue.getWaitingCount();
      if (waiting >= this.maxQueueDepth) {
        this.logger.warn(`Queue backpressure active (${waiting}/${this.maxQueueDepth}); shedding ${type}`);
        return false;
      }
      await this.queue.add(type, { type, data, ...(tenantId ? { tenantId } : {}) });
      return true;
    } catch (error) {
      this.logger.warn(`Failed to enqueue ${type}: ${(error as Error).message}`);
      return false;
    }
  }

  async getDeadLetterJobs(limit = 50): Promise<Array<{ id: string | undefined; data: Record<string, unknown> }>> {
    if (!this.dlq) return [];
    const jobs = await this.dlq.getJobs(['waiting', 'delayed', 'completed'], 0, Math.max(0, limit - 1));
    return jobs.map((job) => ({ id: job.id, data: job.data }));
  }

  async replayDeadLetterJob(dlqJobId: string): Promise<boolean> {
    if (!this.dlq || !this.queue) return false;
    const dlqJob = await this.dlq.getJob(dlqJobId);
    if (!dlqJob) return false;
    const payload = dlqJob.data as { type?: BackgroundJobType; data?: Record<string, unknown>; tenantId?: string | null };
    if (!payload.type || !payload.data) return false;
    await this.queue.add(payload.type, {
      type: payload.type,
      data: payload.data,
      ...(payload.tenantId ? { tenantId: payload.tenantId } : {}),
    });
    await dlqJob.remove();
    return true;
  }

  async onModuleDestroy(): Promise<void> {
    await this.worker?.close().catch(() => undefined);
    await this.queue?.close().catch(() => undefined);
    await this.dlq?.close().catch(() => undefined);
    if (this.connection && this.connection.status !== 'end') {
      await this.connection.quit().catch(() => this.connection?.disconnect());
    }
  }
}
