import { ConflictException, Inject, Injectable, Optional } from '@nestjs/common';
import { createHash } from 'node:crypto';
import type Redis from 'ioredis';
import { REDIS_CACHE } from '../../infrastructure/redis/redis.tokens';

interface StoredIdempotentEntry<T> {
  status: 'IN_PROGRESS' | 'COMPLETED';
  payloadHash: string;
  response?: T;
}

/**
 * Stateless Redis-backed idempotency coordinator across horizontally scaled API replicas.
 * Uses atomic Redis SET NX EX locks to prevent duplicate side effects on retries.
 */
@Injectable()
export class IdempotencyService {
  constructor(@Optional() @Inject(REDIS_CACHE) private readonly redis?: Redis) {}

  static hashPayload(payload: unknown): string {
    return createHash('sha256').update(JSON.stringify(payload ?? null)).digest('hex').slice(0, 32);
  }

  async execute<T>(params: {
    scope: string;
    idempotencyKey: string;
    payload?: unknown;
    ttlSeconds?: number;
    handler: () => Promise<T>;
  }): Promise<T> {
    const cleanKey = params.idempotencyKey.trim();
    if (!cleanKey || !this.redis) {
      return params.handler();
    }

    const ttl = Math.max(30, params.ttlSeconds ?? 86_400);
    const redisKey = `app:v1:idemp:${params.scope}:${cleanKey}`;
    const payloadHash = IdempotencyService.hashPayload(params.payload);

    if (this.redis.status === 'wait') {
      await this.redis.connect();
    }

    const existingRaw = await this.redis.get(redisKey);
    if (existingRaw) {
      const parsed = JSON.parse(existingRaw) as StoredIdempotentEntry<T>;
      if (parsed.payloadHash !== payloadHash) {
        throw new ConflictException('Idempotency-Key cannot be reused with a different request payload');
      }
      if (parsed.status === 'COMPLETED' && parsed.response !== undefined) {
        return parsed.response;
      }
      throw new ConflictException('An identical request with this Idempotency-Key is already in progress');
    }

    const inProgress: StoredIdempotentEntry<T> = { status: 'IN_PROGRESS', payloadHash };
    const acquired = await this.redis.set(redisKey, JSON.stringify(inProgress), 'EX', 60, 'NX');
    if (acquired !== 'OK') {
      throw new ConflictException('An identical request with this Idempotency-Key is already in progress');
    }

    try {
      const response = await params.handler();
      const completed: StoredIdempotentEntry<T> = { status: 'COMPLETED', payloadHash, response };
      await this.redis.set(redisKey, JSON.stringify(completed), 'EX', ttl);
      return response;
    } catch (error) {
      await this.redis.del(redisKey).catch(() => undefined);
      throw error;
    }
  }
}
