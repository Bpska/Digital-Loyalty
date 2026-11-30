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
var OutboxDispatcherService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.OutboxDispatcherService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../database/prisma.service");
const ioredis_1 = __importDefault(require("ioredis"));
const redis_tokens_1 = require("../redis/redis.tokens");
let OutboxDispatcherService = OutboxDispatcherService_1 = class OutboxDispatcherService {
    prisma;
    redis;
    logger = new common_1.Logger(OutboxDispatcherService_1.name);
    timer;
    isProcessing = false;
    constructor(prisma, redis) {
        this.prisma = prisma;
        this.redis = redis;
    }
    onModuleInit() {
        // Run background outbox dispatch loop every 5 seconds
        this.timer = setInterval(() => void this.dispatchPending(), 5_000);
        this.timer.unref();
        void this.dispatchPending();
    }
    onModuleDestroy() {
        if (this.timer) {
            clearInterval(this.timer);
        }
    }
    /**
     * Process pending outbox events from the PostgreSQL database.
     * Guarantees database-transaction persistence and reliable dispatch with exponential backoff.
     */
    async dispatchPending(limit = 50) {
        if (this.isProcessing) {
            return { dispatched: 0, succeeded: 0, failed: 0 };
        }
        this.isProcessing = true;
        let succeeded = 0;
        let failed = 0;
        try {
            const now = new Date();
            // A worker may die after claiming an event. Expired leases make those
            // events eligible again instead of leaving them stuck forever.
            await this.prisma.outboxEvent.updateMany({
                where: { status: 'PROCESSING', availableAt: { lte: now } },
                data: { status: 'PENDING' },
            });
            // Select pending events that are ready for dispatch (availableAt <= now)
            const events = await this.prisma.outboxEvent.findMany({
                where: {
                    status: 'PENDING',
                    availableAt: { lte: now },
                    attempts: { lt: 5 },
                },
                orderBy: [{ occurredAt: 'asc' }, { id: 'asc' }],
                take: limit,
            });
            for (const event of events) {
                // This conditional update is the cross-process claim. Only one API
                // replica can transition a particular event from PENDING.
                const claim = await this.prisma.outboxEvent.updateMany({
                    where: { id: event.id, status: 'PENDING' },
                    data: {
                        status: 'PROCESSING',
                        availableAt: new Date(Date.now() + 60_000),
                    },
                });
                if (claim.count !== 1)
                    continue;
                try {
                    await this.publishEvent(event);
                    // Mark delivered directly in PostgreSQL database
                    await this.prisma.outboxEvent.update({
                        where: { id: event.id },
                        data: {
                            status: 'DELIVERED',
                            deliveredAt: new Date(),
                            lastError: null,
                        },
                    });
                    succeeded++;
                }
                catch (error) {
                    failed++;
                    const nextAttempt = event.attempts + 1;
                    const backoffMs = Math.min(60_000, 1000 * Math.pow(2, nextAttempt));
                    const isFailed = nextAttempt >= 5;
                    const errorMessage = error instanceof Error ? error.message : String(error);
                    this.logger.warn(`Failed to dispatch outbox event ${event.id} (attempt ${nextAttempt}/5): ${errorMessage}`);
                    await this.prisma.outboxEvent.update({
                        where: { id: event.id },
                        data: {
                            attempts: { increment: 1 },
                            lastError: errorMessage.slice(0, 500),
                            availableAt: new Date(Date.now() + backoffMs),
                            status: isFailed ? 'DEAD_LETTER' : 'PENDING',
                        },
                    });
                }
            }
        }
        catch (err) {
            this.logger.error('Error in outbox dispatch loop:', err);
        }
        finally {
            this.isProcessing = false;
        }
        return {
            dispatched: succeeded + failed,
            succeeded,
            failed,
        };
    }
    /**
     * Publish single event payload to subscribers.
     */
    async publishEvent(event) {
        const serialized = JSON.stringify({
            id: event.id,
            eventType: event.eventType,
            aggregateId: event.aggregateId,
            businessId: event.businessId,
            branchId: event.branchId,
            payload: event.payload,
            occurredAt: event.occurredAt.toISOString(),
        });
        if (!this.redis || this.redis.status !== 'ready') {
            throw new Error('Outbox transport is unavailable');
        }
        await this.redis.publish(`outbox:${event.eventType}`, serialized);
        await this.redis.publish('outbox:events', serialized);
    }
};
exports.OutboxDispatcherService = OutboxDispatcherService;
exports.OutboxDispatcherService = OutboxDispatcherService = OutboxDispatcherService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(1, (0, common_1.Optional)()),
    __param(1, (0, common_1.Inject)(redis_tokens_1.REDIS_CACHE)),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        ioredis_1.default])
], OutboxDispatcherService);
//# sourceMappingURL=outbox-dispatcher.service.js.map