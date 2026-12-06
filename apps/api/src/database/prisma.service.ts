import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Prisma, PrismaClient } from '@prisma/client';
import { auditedClient } from './audited-client';

@Injectable()
export class PrismaService extends PrismaClient<Prisma.PrismaClientOptions, 'query'> implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    super({ log: [{ emit: 'event', level: 'query' }] });
    const thresholdMs = Number(process.env.SLOW_QUERY_MS ?? 100);
    this.$on('query', (event) => {
      if (event.duration >= thresholdMs) {
        this.logger.warn({ event: 'slow_query', durationMs: event.duration, query: event.query, target: event.target });
      }
    });
    return auditedClient(this);
  }
  async onModuleInit(): Promise<void> {
    await this.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
