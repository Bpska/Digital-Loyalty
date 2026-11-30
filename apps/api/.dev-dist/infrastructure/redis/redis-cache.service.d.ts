import Redis from 'ioredis';
export declare class RedisCacheService {
    private readonly redis;
    private readonly logger;
    private hits;
    private misses;
    private errors;
    constructor(redis: Redis);
    /**
     * Fetch item from cache by key.
     */
    get<T>(key: string): Promise<T | null>;
    /**
     * Set item in cache with TTL in seconds (default 300s = 5m).
     */
    set(key: string, value: unknown, ttlSeconds?: number): Promise<void>;
    /**
     * Delete one or more keys.
     */
    del(keyOrKeys: string | string[]): Promise<void>;
    /**
     * Invalidate all keys matching a wildcard pattern, e.g. "hotel:properties:*"
     */
    delPattern(pattern: string): Promise<void>;
    /**
     * Wrap pattern: Try cache first, if miss execute fallback, cache result, and return.
     */
    wrap<T>(key: string, ttlSeconds: number, fetcher: () => Promise<T>): Promise<T>;
    effectiveness(): {
        hits: number;
        misses: number;
        errors: number;
        hitRate: number;
    };
    private keySpace;
}
