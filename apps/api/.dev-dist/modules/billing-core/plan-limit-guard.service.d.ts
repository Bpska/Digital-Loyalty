import { PrismaService } from '../../database/prisma.service';
export type PlanLimitResource = 'branches' | 'staff' | 'items' | 'terminals';
/**
 * Enforces plan-level resource limits before create operations.
 *
 * Intended usage:
 *   await this.planLimitGuard.enforce(businessId, 'branches');
 *   // throws 402 PAYMENT_REQUIRED if limit is exceeded
 *   // then proceed to create branch...
 */
export declare class PlanLimitGuardService {
    private readonly prisma;
    private readonly logger;
    constructor(prisma: PrismaService);
    enforce(businessId: string, resource: PlanLimitResource): Promise<void>;
    /**
     * Returns a summary of current usage vs plan limits for the business dashboard.
     */
    usageSummary(businessId: string): Promise<Record<PlanLimitResource, {
        current: number;
        limit: number | null;
    }>>;
    private getEntitlements;
    private getCurrentUsage;
}
