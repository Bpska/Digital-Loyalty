import Redis from 'ioredis';
import { PrismaService } from '../../database/prisma.service';
export interface DependencyStatus {
    status: 'ok' | 'error';
    latencyMs: number;
}
export interface ReadinessStatus {
    status: 'ok' | 'error';
    dependencies: {
        postgres: DependencyStatus;
        redisCache: DependencyStatus;
        redisQueue: DependencyStatus;
    };
}
export declare class HealthService {
    private readonly prisma;
    private readonly cache;
    private readonly queue;
    constructor(prisma: PrismaService, cache: Redis, queue: Redis);
    readiness(): Promise<ReadinessStatus>;
    private redis;
    private check;
}
