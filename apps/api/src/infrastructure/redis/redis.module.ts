import { Global, Inject, Injectable, Module, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import type { Environment } from '../../config/environment';
import { RedisCacheService } from './redis-cache.service';
import { REDIS_CACHE, REDIS_QUEUE } from './redis.tokens';

export { REDIS_CACHE, REDIS_QUEUE } from './redis.tokens';

function client(url: string): Redis {
  return new Redis(url, { lazyConnect: true, enableReadyCheck: true, maxRetriesPerRequest: 1, connectTimeout: 2_000, retryStrategy: (attempt) => Math.min(attempt * 100, 2_000) });
}

@Injectable()
class RedisLifecycle implements OnModuleDestroy {
  constructor(@Inject(REDIS_CACHE) private readonly cache: Redis, @Inject(REDIS_QUEUE) private readonly queue: Redis) {}
  async onModuleDestroy(): Promise<void> {
    await Promise.all([this.close(this.cache), this.close(this.queue)]);
  }
  private async close(redis: Redis): Promise<void> { if (redis.status !== 'end') await redis.quit().catch(() => redis.disconnect()); }
}

@Global()
@Module({
  providers: [
    { provide: REDIS_CACHE, inject: [ConfigService], useFactory: (config: ConfigService<Environment, true>) => client(config.get('REDIS_CACHE_URL', { infer: true })) },
    { provide: REDIS_QUEUE, inject: [ConfigService], useFactory: (config: ConfigService<Environment, true>) => client(config.get('REDIS_QUEUE_URL', { infer: true })) },
    RedisLifecycle,
    RedisCacheService,
  ],
  exports: [REDIS_CACHE, REDIS_QUEUE, RedisCacheService],
})
export class RedisModule {}

