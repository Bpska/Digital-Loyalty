import { Inject, Injectable, Logger } from '@nestjs/common';
import Redis from 'ioredis';
import { REDIS_CACHE } from './redis.tokens';

@Injectable()
export class RedisCacheService {
  private readonly logger = new Logger(RedisCacheService.name);
  private hits = 0;
  private misses = 0;
  private errors = 0;
  private readonly inFlight = new Map<string, Promise<unknown>>();

  constructor(@Inject(REDIS_CACHE) private readonly redis: Redis) {}

  static tenantKey(tenantId: string, resource: string, id?: string): string {
    return id ? `app:v1:tenant:${tenantId}:${resource}:${id}` : `app:v1:tenant:${tenantId}:${resource}`;
  }

  static globalKey(resource: string, id?: string): string {
    return id ? `app:v1:global:${resource}:${id}` : `app:v1:global:${resource}`;
  }

  async invalidateTenant(tenantId: string, resource?: string): Promise<void> {
    const pattern = resource
      ? `app:v1:tenant:${tenantId}:${resource}*`
      : `app:v1:tenant:${tenantId}:*`;
    await this.delPattern(pattern);
  }

  /**
   * Fetch item from cache by key.
   */
  async get<T>(key: string): Promise<T | null> {
    const startedAt = performance.now();
    try {
      if (this.redis.status === 'wait') {
        await this.redis.connect();
      }
      const raw = await this.redis.get(key);
      if (!raw) {
        this.misses++;
        this.logger.debug({ event: 'cache_access', result: 'miss', durationMs: performance.now() - startedAt, keySpace: this.keySpace(key) });
        return null;
      }
      this.hits++;
      this.logger.debug({ event: 'cache_access', result: 'hit', durationMs: performance.now() - startedAt, keySpace: this.keySpace(key) });
      return JSON.parse(raw) as T;
    } catch (err) {
      this.errors++;
      this.logger.warn(`Redis get failed for key "${key}": ${(err as Error).message}`);
      return null;
    }
  }

  /**
   * Set item in cache with TTL in seconds (default 300s = 5m).
   */
  async set(key: string, value: unknown, ttlSeconds = 300): Promise<void> {
    try {
      if (this.redis.status === 'wait') {
        await this.redis.connect();
      }
      const payload = JSON.stringify(value);
      if (ttlSeconds > 0) {
        await this.redis.set(key, payload, 'EX', ttlSeconds);
      } else {
        await this.redis.set(key, payload);
      }
    } catch (err) {
      this.logger.warn(`Redis set failed for key "${key}": ${(err as Error).message}`);
    }
  }

  /**
   * Delete one or more keys.
   */
  async del(keyOrKeys: string | string[]): Promise<void> {
    try {
      if (this.redis.status === 'wait') {
        await this.redis.connect();
      }
      const keys = Array.isArray(keyOrKeys) ? keyOrKeys : [keyOrKeys];
      if (keys.length > 0) {
        await this.redis.del(...keys);
      }
    } catch (err) {
      this.logger.warn(`Redis del failed: ${(err as Error).message}`);
    }
  }

  /**
   * Invalidate all keys matching a wildcard pattern, e.g. "hotel:properties:*"
   */
  async delPattern(pattern: string): Promise<void> {
    try {
      if (this.redis.status === 'wait') {
        await this.redis.connect();
      }
      let cursor = '0';
      do {
        const [next, keys] = await this.redis.scan(cursor, 'MATCH', pattern, 'COUNT', 100);
        cursor = next;
        if (keys.length > 0) await this.redis.unlink(...keys);
      } while (cursor !== '0');
    } catch (err) {
      this.logger.warn(`Redis delPattern failed for "${pattern}": ${(err as Error).message}`);
    }
  }

  /**
   * Stampede-safe wrap pattern: Try Redis cache first; coalesce concurrent misses
   * onto a single in-flight fetcher promise, store result in Redis, and return.
   */
  async wrap<T>(key: string, ttlSeconds: number, fetcher: () => Promise<T>): Promise<T> {
    const cached = await this.get<T>(key);
    if (cached !== null && cached !== undefined) {
      return cached;
    }

    const pending = this.inFlight.get(key) as Promise<T> | undefined;
    if (pending) {
      return pending;
    }

    const work = (async () => {
      const fresh = await fetcher();
      if (fresh !== null && fresh !== undefined) {
        await this.set(key, fresh, ttlSeconds);
      }
      return fresh;
    })().finally(() => {
      this.inFlight.delete(key);
    });

    this.inFlight.set(key, work);
    return work;
  }

  effectiveness(): { hits: number; misses: number; errors: number; hitRate: number } {
    const attempts = this.hits + this.misses;
    return { hits: this.hits, misses: this.misses, errors: this.errors, hitRate: attempts ? this.hits / attempts : 0 };
  }

  private keySpace(key: string): string {
    return key.split(':').slice(0, 2).join(':');
  }
}
