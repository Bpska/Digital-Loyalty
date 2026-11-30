import { OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import Redis from 'ioredis';
export interface DispatchResult {
    dispatched: number;
    succeeded: number;
    failed: number;
}
export declare class OutboxDispatcherService implements OnModuleInit, OnModuleDestroy {
    private readonly prisma;
    private readonly redis?;
    private readonly logger;
    private timer?;
    private isProcessing;
    constructor(prisma: PrismaService, redis?: Redis | undefined);
    onModuleInit(): void;
    onModuleDestroy(): void;
    /**
     * Process pending outbox events from the PostgreSQL database.
     * Guarantees database-transaction persistence and reliable dispatch with exponential backoff.
     */
    dispatchPending(limit?: number): Promise<DispatchResult>;
    /**
     * Publish single event payload to subscribers.
     */
    private publishEvent;
}
