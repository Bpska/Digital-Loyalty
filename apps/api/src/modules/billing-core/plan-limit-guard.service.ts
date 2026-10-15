import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';

export type PlanLimitResource = 'branches' | 'staff' | 'items' | 'terminals';

/**
 * Enforces plan-level resource limits before create operations.
 *
 * Intended usage:
 *   await this.planLimitGuard.enforce(businessId, 'branches');
 *   // throws 402 PAYMENT_REQUIRED if limit is exceeded
 *   // then proceed to create branch...
 */
@Injectable()
export class PlanLimitGuardService {
  private readonly logger = new Logger(PlanLimitGuardService.name);

  constructor(private readonly prisma: PrismaService) {}

  async enforce(businessId: string, resource: PlanLimitResource): Promise<void> {
    const entitlements = await this.getEntitlements(businessId);
    if (!entitlements) {
      // No plan attached yet — allow during trial/free tier.
      return;
    }

    const { current, limit, label } = await this.getCurrentUsage(businessId, resource, entitlements);

    if (limit !== null && current >= limit) {
      throw new DomainException(
        ErrorCode.PAYMENT_REQUIRED,
        `Your plan allows a maximum of ${limit} ${label}. ` +
          `You currently have ${current}. Please upgrade your plan to add more.`,
        HttpStatus.PAYMENT_REQUIRED,
      );
    }
  }

  /**
   * Returns a summary of current usage vs plan limits for the business dashboard.
   */
  async usageSummary(businessId: string): Promise<Record<PlanLimitResource, { current: number; limit: number | null }>> {
    const entitlements = await this.getEntitlements(businessId);

    const resources: PlanLimitResource[] = ['branches', 'staff', 'items', 'terminals'];
    const result = {} as Record<PlanLimitResource, { current: number; limit: number | null }>;

    for (const resource of resources) {
      const { current, limit } = await this.getCurrentUsage(businessId, resource, entitlements);
      result[resource] = { current, limit };
    }

    return result;
  }

  // ─── Private helpers ─────────────────────────────────────────────────────────

  private async getEntitlements(businessId: string) {
    const subscription = await this.prisma.subscription.findFirst({
      where: {
        businessId,
        status: { in: ['ACTIVE', 'PAST_DUE'] },
      },
      include: {
        plan: {
          include: { entitlements: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return subscription?.plan?.entitlements ?? null;
  }

  private async getCurrentUsage(
    businessId: string,
    resource: PlanLimitResource,
    entitlements: Array<{ featureKey: string; limitValue: number | null }> | null,
  ): Promise<{ current: number; limit: number | null; label: string }> {
    const featureKeyMap: Record<PlanLimitResource, string> = {
      branches: 'max_branches',
      staff: 'max_staff',
      items: 'max_items',
      terminals: 'max_terminals',
    };

    const labelMap: Record<PlanLimitResource, string> = {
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
}
