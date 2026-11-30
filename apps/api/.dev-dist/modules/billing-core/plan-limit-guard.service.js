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
var PlanLimitGuardService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.PlanLimitGuardService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../database/prisma.service");
const domain_exception_1 = require("../../common/errors/domain.exception");
const error_codes_1 = require("../../common/errors/error-codes");
/**
 * Enforces plan-level resource limits before create operations.
 *
 * Intended usage:
 *   await this.planLimitGuard.enforce(businessId, 'branches');
 *   // throws 402 PAYMENT_REQUIRED if limit is exceeded
 *   // then proceed to create branch...
 */
let PlanLimitGuardService = PlanLimitGuardService_1 = class PlanLimitGuardService {
    prisma;
    logger = new common_1.Logger(PlanLimitGuardService_1.name);
    constructor(prisma) {
        this.prisma = prisma;
    }
    async enforce(businessId, resource) {
        const entitlements = await this.getEntitlements(businessId);
        if (!entitlements) {
            // No plan attached yet — allow during trial/free tier.
            return;
        }
        const { current, limit, label } = await this.getCurrentUsage(businessId, resource, entitlements);
        if (limit !== null && current >= limit) {
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.PAYMENT_REQUIRED, `Your plan allows a maximum of ${limit} ${label}. ` +
                `You currently have ${current}. Please upgrade your plan to add more.`, common_1.HttpStatus.PAYMENT_REQUIRED);
        }
    }
    /**
     * Returns a summary of current usage vs plan limits for the business dashboard.
     */
    async usageSummary(businessId) {
        const entitlements = await this.getEntitlements(businessId);
        const resources = ['branches', 'staff', 'items', 'terminals'];
        const result = {};
        for (const resource of resources) {
            const { current, limit } = await this.getCurrentUsage(businessId, resource, entitlements);
            result[resource] = { current, limit };
        }
        return result;
    }
    // ─── Private helpers ─────────────────────────────────────────────────────────
    async getEntitlements(businessId) {
        return this.prisma.featureEntitlement.findMany({
            where: {
                businessId,
                enabled: true,
                OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
            },
        });
    }
    async getCurrentUsage(businessId, resource, entitlements) {
        const featureKeyMap = {
            branches: 'max_branches',
            staff: 'max_staff',
            items: 'max_items',
            terminals: 'max_terminals',
        };
        const labelMap = {
            branches: 'branches',
            staff: 'staff members',
            items: 'catalogue items',
            terminals: 'billing terminals',
        };
        const featureKey = featureKeyMap[resource];
        const entitlement = entitlements?.find((e) => e.featureKey === featureKey);
        const limit = entitlement?.limitValue ?? null;
        let current = 0;
        switch (resource) {
            case 'branches':
                current = await this.prisma.branch.count({
                    where: { businessId, deletedAt: null, isActive: true },
                });
                break;
            case 'staff':
                current = await this.prisma.membership.count({
                    where: { businessId, deletedAt: null, isActive: true },
                });
                break;
            case 'items':
                current = await this.prisma.item.count({
                    where: { businessId, isActive: true },
                });
                break;
            case 'terminals':
                current = await this.prisma.billingTerminal.count({
                    where: { businessId, isActive: true },
                });
                break;
        }
        this.logger.debug(`[PlanLimit] ${resource}: ${current}/${limit ?? '∞'} for business ${businessId}`);
        return { current, limit, label: labelMap[resource] };
    }
};
exports.PlanLimitGuardService = PlanLimitGuardService;
exports.PlanLimitGuardService = PlanLimitGuardService = PlanLimitGuardService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], PlanLimitGuardService);
//# sourceMappingURL=plan-limit-guard.service.js.map