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
var SubscriptionBillingService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.SubscriptionBillingService = void 0;
const common_1 = require("@nestjs/common");
const schedule_1 = require("@nestjs/schedule");
const node_crypto_1 = require("node:crypto");
const prisma_service_1 = require("../../database/prisma.service");
/** Without a recurring mandate, only verified receipts can extend a paid period. */
let SubscriptionBillingService = SubscriptionBillingService_1 = class SubscriptionBillingService {
    prisma;
    logger = new common_1.Logger(SubscriptionBillingService_1.name);
    isRunning = false;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async runDailyBillingCycle() {
        if (this.isRunning)
            return;
        this.isRunning = true;
        const now = new Date();
        try {
            const due = await this.prisma.subscription.findMany({
                where: {
                    status: { in: ["ACTIVE", "TRIAL"] },
                    deletedAt: null,
                    currentPeriodEnd: { lte: now },
                },
            });
            for (const sub of due) {
                try {
                    await this.prisma.$transaction(async (tx) => {
                        const result = await tx.subscription.updateMany({
                            where: {
                                id: sub.id,
                                status: { in: ["ACTIVE", "TRIAL"] },
                                currentPeriodEnd: { lte: now },
                            },
                            data: {
                                status: sub.cancelAtPeriodEnd ? "CANCELLED" : "PAST_DUE",
                            },
                        });
                        if (result.count)
                            await tx.outboxEvent.create({
                                data: {
                                    id: (0, node_crypto_1.randomUUID)(),
                                    businessId: sub.businessId,
                                    eventType: sub.cancelAtPeriodEnd
                                        ? "subscription.cancelled"
                                        : "subscription.payment_due",
                                    aggregateId: sub.id,
                                    payload: {
                                        subscriptionId: sub.id,
                                        expiredAt: sub.currentPeriodEnd.toISOString(),
                                    },
                                },
                            });
                    });
                }
                catch (error) {
                    this.logger.error(`Unable to expire subscription ${sub.id}`, error);
                }
            }
        }
        finally {
            this.isRunning = false;
        }
    }
};
exports.SubscriptionBillingService = SubscriptionBillingService;
__decorate([
    (0, schedule_1.Cron)("0 1 * * *", { timeZone: "Asia/Kolkata" }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SubscriptionBillingService.prototype, "runDailyBillingCycle", null);
exports.SubscriptionBillingService = SubscriptionBillingService = SubscriptionBillingService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], SubscriptionBillingService);
//# sourceMappingURL=subscription-billing.service.js.map