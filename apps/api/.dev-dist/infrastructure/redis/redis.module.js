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
Object.defineProperty(exports, "__esModule", { value: true });
exports.RedisModule = exports.REDIS_QUEUE = exports.REDIS_CACHE = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const ioredis_1 = __importDefault(require("ioredis"));
const redis_cache_service_1 = require("./redis-cache.service");
const redis_tokens_1 = require("./redis.tokens");
var redis_tokens_2 = require("./redis.tokens");
Object.defineProperty(exports, "REDIS_CACHE", { enumerable: true, get: function () { return redis_tokens_2.REDIS_CACHE; } });
Object.defineProperty(exports, "REDIS_QUEUE", { enumerable: true, get: function () { return redis_tokens_2.REDIS_QUEUE; } });
function client(url) {
    return new ioredis_1.default(url, { lazyConnect: true, enableReadyCheck: true, maxRetriesPerRequest: 1, connectTimeout: 2_000, retryStrategy: (attempt) => Math.min(attempt * 100, 2_000) });
}
let RedisLifecycle = class RedisLifecycle {
    cache;
    queue;
    constructor(cache, queue) {
        this.cache = cache;
        this.queue = queue;
    }
    async onModuleDestroy() {
        await Promise.all([this.close(this.cache), this.close(this.queue)]);
    }
    async close(redis) { if (redis.status !== 'end')
        await redis.quit().catch(() => redis.disconnect()); }
};
RedisLifecycle = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(redis_tokens_1.REDIS_CACHE)),
    __param(1, (0, common_1.Inject)(redis_tokens_1.REDIS_QUEUE)),
    __metadata("design:paramtypes", [ioredis_1.default, ioredis_1.default])
], RedisLifecycle);
let RedisModule = class RedisModule {
};
exports.RedisModule = RedisModule;
exports.RedisModule = RedisModule = __decorate([
    (0, common_1.Global)(),
    (0, common_1.Module)({
        providers: [
            { provide: redis_tokens_1.REDIS_CACHE, inject: [config_1.ConfigService], useFactory: (config) => client(config.get('REDIS_CACHE_URL', { infer: true })) },
            { provide: redis_tokens_1.REDIS_QUEUE, inject: [config_1.ConfigService], useFactory: (config) => client(config.get('REDIS_QUEUE_URL', { infer: true })) },
            RedisLifecycle,
            redis_cache_service_1.RedisCacheService,
        ],
        exports: [redis_tokens_1.REDIS_CACHE, redis_tokens_1.REDIS_QUEUE, redis_cache_service_1.RedisCacheService],
    })
], RedisModule);
//# sourceMappingURL=redis.module.js.map