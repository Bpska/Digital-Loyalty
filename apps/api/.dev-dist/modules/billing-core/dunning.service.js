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
var DunningService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.DunningService = void 0;
const common_1 = require("@nestjs/common");
const schedule_1 = require("@nestjs/schedule");
const uuid_1 = require("uuid");
const prisma_service_1 = require("../../database/prisma.service");
/**
 * Dunning workflow: proactively handles PAST_DUE subscriptions.
 *
 * Schedule:
 *  Day 0 (immediate) → Payment failure → subscription becomes PAST_DUE (done by BillingService)
 *  Day 3             → First reminder email/WhatsApp
 *  Day 7             → Second reminder + grace warning
 *  Day 14            → Suspend business (status = SUSPENDED)
 *  Day 30            → Terminate subscription (status = CANCELLED)
 */
let DunningService = DunningService_1 = class DunningService {
    prisma;
    logger = new common_1.Logger(DunningService_1.name);
    constructor(prisma) {
        this.prisma = prisma;
    }
    /** Runs every 6 hours to catch any newly lapsed subscriptions. */
    async runDunning() {
        this.logger.log('[Dunning] Starting dunning check...');
        const now = new Date();
        const pastDue = await this.prisma.subscription.findMany({
            where: { status: 'PAST_DUE' },
            include: {
                business: { select: { id: true, name: true, status: true } },
                plan: { select: { name: true } },
            },
        });
        for (const sub of pastDue) {
            const daysPastDue = Math.floor((now.getTime() - sub.currentPeriodEnd.getTime()) / (1_000 * 60 * 60 * 24));
            try {
                if (daysPastDue >= 30) {
                    await this.terminate(sub.id, sub.businessId);
                }
                else if (daysPastDue >= 14) {
                    await this.suspend(sub.id, sub.businessId);
                }
                else if (daysPastDue >= 7) {
                    await this.sendReminder(sub.id, sub.businessId, 'SECOND_REMINDER', daysPastDue);
                }
                else if (daysPastDue >= 3) {
                    await this.sendReminder(sub.id, sub.businessId, 'FIRST_REMINDER', daysPastDue);
                }
            }
            catch (err) {
                this.logger.error(`[Dunning] Error processing sub ${sub.id}:`, err);
            }
        }
        this.logger.log(`[Dunning] Processed ${pastDue.length} past-due subscriptions.`);
    }
    async sendReminder(subscriptionId, businessId, reminderType, daysPastDue) {
        const alreadySent = await this.prisma.outboxEvent.findFirst({
            where: { businessId, eventType: `dunning.${reminderType.toLowerCase()}`, aggregateId: subscriptionId },
        });
        if (alreadySent)
            return;
        await this.prisma.outboxEvent.create({
            data: {
                id: (0, uuid_1.v7)(),
                businessId,
                eventType: `dunning.${reminderType.toLowerCase()}`,
                aggregateId: subscriptionId,
                payload: { subscriptionId, daysPastDue, reminderType },
            },
        });
        this.logger.warn(`[Dunning] ${reminderType} sent for subscription ${subscriptionId} (${daysPastDue} days past due)`);
    }
    async suspend(subscriptionId, businessId) {
        const alreadySuspended = await this.prisma.outboxEvent.findFirst({
            where: { businessId, eventType: 'dunning.suspended', aggregateId: subscriptionId },
        });
        if (alreadySuspended)
            return;
        await this.prisma.$transaction([
            this.prisma.business.update({
                where: { id: businessId },
                data: { status: 'SUSPENDED' },
            }),
            this.prisma.outboxEvent.create({
                data: {
                    id: (0, uuid_1.v7)(),
                    businessId,
                    eventType: 'dunning.suspended',
                    aggregateId: subscriptionId,
                    payload: { subscriptionId, reason: 'PAYMENT_OVERDUE_14_DAYS' },
                },
            }),
        ]);
        this.logger.warn(`[Dunning] Business ${businessId} SUSPENDED — subscription ${subscriptionId} is 14+ days past due.`);
    }
    async terminate(subscriptionId, businessId) {
        const alreadyTerminated = await this.prisma.outboxEvent.findFirst({
            where: { businessId, eventType: 'dunning.terminated', aggregateId: subscriptionId },
        });
        if (alreadyTerminated)
            return;
        await this.prisma.$transaction([
            this.prisma.subscription.update({
                where: { id: subscriptionId },
                data: { status: 'CANCELLED' },
            }),
            this.prisma.outboxEvent.create({
                data: {
                    id: (0, uuid_1.v7)(),
                    businessId,
                    eventType: 'dunning.terminated',
                    aggregateId: subscriptionId,
                    payload: { subscriptionId, reason: 'PAYMENT_OVERDUE_30_DAYS' },
                },
            }),
        ]);
        this.logger.error(`[Dunning] Subscription ${subscriptionId} TERMINATED — 30+ days past due.`);
    }
};
exports.DunningService = DunningService;
__decorate([
    (0, schedule_1.Cron)('0 */6 * * *', { timeZone: 'Asia/Kolkata' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], DunningService.prototype, "runDunning", null);
exports.DunningService = DunningService = DunningService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], DunningService);
//# sourceMappingURL=dunning.service.js.map