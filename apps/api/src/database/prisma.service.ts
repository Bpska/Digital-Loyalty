import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Prisma, PrismaClient } from '@prisma/client';
import { auditedClient } from './audited-client';

@Injectable()
export class PrismaService extends PrismaClient<Prisma.PrismaClientOptions, 'query'> implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);
  private readonly readClient: PrismaClient | null = null;

  constructor() {
    super({ log: [{ emit: 'event', level: 'query' }] });
    const thresholdMs = Number(process.env.SLOW_QUERY_MS ?? 100);
    this.$on('query', (event) => {
      if (event.duration >= thresholdMs) {
        this.logger.warn({ event: 'slow_query', durationMs: event.duration, query: event.query, target: event.target });
      }
    });
    const readUrl = process.env.DATABASE_READ_URL?.trim();
    const writeUrl = process.env.DATABASE_URL?.trim();
    if (readUrl && readUrl !== writeUrl) {
      this.readClient = new PrismaClient({ datasources: { db: { url: readUrl } } });
      this.logger.log('Database read replica client configured');
    }
    return auditedClient(this);
  }

  /**
   * Returns the configured read-replica PrismaClient when DATABASE_READ_URL is set,
   * otherwise falls back to the primary writer connection.
   */
  get read(): PrismaClient {
    return this.readClient ?? this;
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
    if (this.readClient) {
      await this.readClient.$connect();
    }
  }

  async onModuleDestroy(): Promise<void> {
    await Promise.allSettled([
      this.$disconnect(),
      this.readClient ? this.readClient.$disconnect() : Promise.resolve(),
    ]);
  }
}
