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
exports.HealthService = void 0;
const common_1 = require("@nestjs/common");
const ioredis_1 = __importDefault(require("ioredis"));
const prisma_service_1 = require("../../database/prisma.service");
const redis_module_1 = require("../../infrastructure/redis/redis.module");
let HealthService = class HealthService {
    prisma;
    cache;
    queue;
    constructor(prisma, cache, queue) {
        this.prisma = prisma;
        this.cache = cache;
        this.queue = queue;
    }
    async readiness() {
        const [postgres, redisCache, redisQueue] = await Promise.all([this.check(async () => { await this.prisma.$queryRaw `SELECT 1`; }), this.redis(this.cache), this.redis(this.queue)]);
        return { status: postgres.status === 'ok' && redisCache.status === 'ok' && redisQueue.status === 'ok' ? 'ok' : 'error', dependencies: { postgres, redisCache, redisQueue } };
    }
    redis(redis) { return this.check(async () => { if (redis.status === 'wait')
        await redis.connect(); await redis.ping(); }); }
    async check(operation) { const start = performance.now(); try {
        await operation();
        return { status: 'ok', latencyMs: Math.round(performance.now() - start) };
    }
    catch {
        return { status: 'error', latencyMs: Math.round(performance.now() - start) };
    } }
};
exports.HealthService = HealthService;
exports.HealthService = HealthService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(prisma_service_1.PrismaService)),
    __param(1, (0, common_1.Inject)(redis_module_1.REDIS_CACHE)),
    __param(2, (0, common_1.Inject)(redis_module_1.REDIS_QUEUE)),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService, ioredis_1.default, ioredis_1.default])
], HealthService);
//# sourceMappingURL=health.service.js.map