import { Inject, Injectable, Logger } from '@nestjs/common';
import type { ThrottlerStorage } from '@nestjs/throttler';
import type { ThrottlerStorageRecord } from '@nestjs/throttler/dist/throttler-storage-record.interface';
import type Redis from 'ioredis';
import { REDIS_CACHE } from '../../infrastructure/redis/redis.tokens';

const INCREMENT_SCRIPT = `
local key = KEYS[1]
local blockKey = KEYS[2]
local ttl = tonumber(ARGV[1])
local limit = tonumber(ARGV[2])
local blockDuration = tonumber(ARGV[3])

local blockedTtl = redis.call('PTTL', blockKey)
if blockedTtl and blockedTtl > 0 then
  return { limit + 1, 0, 1, blockedTtl }
end

local hits = redis.call('INCR', key)
if hits == 1 then
  redis.call('PEXPIRE', key, ttl)
end

local timeToExpire = redis.call('PTTL', key)
if timeToExpire < 0 then
  redis.call('PEXPIRE', key, ttl)
  timeToExpire = ttl
end

if hits > limit and blockDuration > 0 then
  redis.call('SET', blockKey, '1', 'PX', blockDuration)
  return { hits, timeToExpire, 1, blockDuration }
end

return { hits, timeToExpire, 0, 0 }
`;

@Injectable()
export class RedisThrottlerStorage implements ThrottlerStorage {
  private readonly logger = new Logger(RedisThrottlerStorage.name);

  constructor(@Inject(REDIS_CACHE) private readonly redis: Redis) {}

  async increment(
    key: string,
    ttl: number,
    limit: number,
    blockDuration: number,
    throttlerName: string,
  ): Promise<ThrottlerStorageRecord> {
    const namespaced = `app:v1:throttle:${throttlerName}:${key}`;
    const blockKey = `${namespaced}:block`;

    try {
      const res = (await this.redis.eval(
        INCREMENT_SCRIPT,
        2,
        namespaced,
        blockKey,
        ttl,
        limit,
        blockDuration,
      )) as [number, number, number, number];

      return {
        totalHits: Number(res[0] ?? 1),
        timeToExpire: Math.max(0, Math.ceil(Number(res[1] ?? ttl) / 1000)),
        isBlocked: Number(res[2] ?? 0) === 1,
        timeToBlockExpire: Math.max(0, Math.ceil(Number(res[3] ?? 0) / 1000)),
      };
    } catch (error) {
      // Fail-open if Redis is temporarily unavailable so cache/throttle hiccups do not take down the API
      this.logger.warn(`Redis throttle fallback (fail-open): ${(error as Error).message}`);
      return {
        totalHits: 1,
        timeToExpire: Math.ceil(ttl / 1000),
        isBlocked: false,
        timeToBlockExpire: 0,
      };
    }
  }
}
