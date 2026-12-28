import { Inject, Injectable } from '@nestjs/common';
import Redis from 'ioredis';
import { PrismaService } from '../../database/prisma.service';
import { REDIS_CACHE, REDIS_QUEUE } from '../../infrastructure/redis/redis.module';
import { isShuttingDown } from '../../common/http/backpressure.hook';
export interface DependencyStatus { status: 'ok' | 'error'; latencyMs: number; }
export interface ReadinessStatus { status: 'ok' | 'error' | 'draining'; dependencies: { postgres: DependencyStatus; redisCache: DependencyStatus; redisQueue: DependencyStatus }; }
@Injectable()
export class HealthService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService, @Inject(REDIS_CACHE) private readonly cache: Redis, @Inject(REDIS_QUEUE) private readonly queue: Redis) {}
  async readiness(): Promise<ReadinessStatus> {
    if (isShuttingDown()) {
      const draining: DependencyStatus = { status: 'error', latencyMs: 0 };
      return { status: 'draining', dependencies: { postgres: draining, redisCache: draining, redisQueue: draining } };
    }
    const [postgres, redisCache, redisQueue] = await Promise.all([this.check(async()=>{ await this.prisma.$queryRaw`SELECT 1`; }), this.redis(this.cache), this.redis(this.queue)]);
    return { status: postgres.status === 'ok' && redisCache.status === 'ok' && redisQueue.status === 'ok' ? 'ok' : 'error', dependencies: { postgres, redisCache, redisQueue } };
  }
  private redis(redis: Redis): Promise<DependencyStatus> { return this.check(async()=>{ if (redis.status === 'wait') await redis.connect(); await redis.ping(); }); }
  private async check(operation:()=>Promise<void>): Promise<DependencyStatus> { const start=performance.now(); try { await operation(); return {status:'ok',latencyMs:Math.round(performance.now()-start)}; } catch { return {status:'error',latencyMs:Math.round(performance.now()-start)}; } }
}
