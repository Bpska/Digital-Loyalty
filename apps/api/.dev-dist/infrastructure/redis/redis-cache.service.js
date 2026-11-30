"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
var RedisCacheService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.RedisCacheService = void 0;
const common_1 = require("@nestjs/common");
const ioredis_1 = __importDefault(require("ioredis"));
const redis_tokens_1 = require("./redis.tokens");
let RedisCacheService = RedisCacheService_1 = class RedisCacheService {
    redis;
    logger = new common_1.Logger(RedisCacheService_1.name);
    hits = 0;
    misses = 0;
    errors = 0;
    constructor(redis) {
        this.redis = redis;
    }
    /**
     * Fetch item from cache by key.
     */
    async get(key) {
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
            return JSON.parse(raw);
        }
        catch (err) {
            this.errors++;
            this.logger.warn(`Redis get failed for key "${key}": ${err.message}`);
            return null;
        }
    }
    /**
     * Set item in cache with TTL in seconds (default 300s = 5m).
     */
    async set(key, value, ttlSeconds = 300) {
        try {
            if (this.redis.status === 'wait') {
                await this.redis.connect();
            }
            const payload = JSON.stringify(value);
            if (ttlSeconds > 0) {
                await this.redis.set(key, payload, 'EX', ttlSeconds);
            }
            else {
                await this.redis.set(key, payload);
            }
        }
        catch (err) {
            this.logger.warn(`Redis set failed for key "${key}": ${err.message}`);
        }
    }
    /**
     * Delete one or more keys.
     */
    async del(keyOrKeys) {
        try {
            if (this.redis.status === 'wait') {
                await this.redis.connect();
            }
            const keys = Array.isArray(keyOrKeys) ? keyOrKeys : [keyOrKeys];
            if (keys.length > 0) {
                await this.redis.del(...keys);
            }
        }
        catch (err) {
            this.logger.warn(`Redis del failed: ${err.message}`);
        }
    }
    /**
     * Invalidate all keys matching a wildcard pattern, e.g. "hotel:properties:*"
     */
    async delPattern(pattern) {
        try {
            if (this.redis.status === 'wait') {
                await this.redis.connect();
            }
            let cursor = '0';
            do {
                const [next, keys] = await this.redis.scan(cursor, 'MATCH', pattern, 'COUNT', 100);
                cursor = next;
                if (keys.length > 0)
                    await this.redis.unlink(...keys);
            } while (cursor !== '0');
        }
        catch (err) {
            this.logger.warn(`Redis delPattern failed for "${pattern}": ${err.message}`);
        }
    }
    /**
     * Wrap pattern: Try cache first, if miss execute fallback, cache result, and return.
     */
    async wrap(key, ttlSeconds, fetcher) {
        const cached = await this.get(key);
        if (cached !== null && cached !== undefined) {
            return cached;
        }
        const fresh = await fetcher();
        if (fresh !== null && fresh !== undefined) {
            await this.set(key, fresh, ttlSeconds);
        }
        return fresh;
    }
    effectiveness() {
        const attempts = this.hits + this.misses;
        return { hits: this.hits, misses: this.misses, errors: this.errors, hitRate: attempts ? this.hits / attempts : 0 };
    }
    keySpace(key) {
        return key.split(':').slice(0, 2).join(':');
    }
};
exports.RedisCacheService = RedisCacheService;
exports.RedisCacheService = RedisCacheService = RedisCacheService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(redis_tokens_1.REDIS_CACHE)),
    __metadata("design:paramtypes", [ioredis_1.default])
], RedisCacheService);
//# sourceMappingURL=redis-cache.service.js.map