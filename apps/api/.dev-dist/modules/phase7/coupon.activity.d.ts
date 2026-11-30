import type { Prisma } from '@prisma/client';
export declare function couponActivity(db: Pick<Prisma.TransactionClient, 'auditLog' | 'discountApplication'>, businessId: string): Promise<{
    items: {
        code: string;
        claimedCount: number;
        appliedCount: number;
        paidCount: number;
        discountTotal: number;
        lastAppliedAt: string | null;
        recentOrders: unknown[];
    }[];
}>;
