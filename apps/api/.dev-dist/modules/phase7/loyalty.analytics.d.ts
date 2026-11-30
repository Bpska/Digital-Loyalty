import type { Prisma } from '@prisma/client';
export declare function loadLoyaltyAnalytics(db: Pick<Prisma.TransactionClient, 'salesDocument' | 'user'>, businessId: string, timeRange?: string): Promise<{
    businessId: string;
    summary: {
        totalCustomers: number;
        repeatCustomers: number;
        repeatCustomerRate: number;
        totalVisits: number;
        avgVisitsPerCustomer: number;
        avgDaysBetweenVisits: number;
    };
    distribution: {
        count: number;
        percentage: number;
        tier: string;
        label: string;
        minVisits: number;
        maxVisits: number;
        color: string;
    }[];
    weeklyTrends: {
        day: string;
        date: string;
        newVisits: number;
        repeatVisits: number;
        totalVisits: number;
    }[];
    topLoyalCustomers: {
        id: string;
        name: string;
        phone: string;
        visitsCount: number;
        totalSpend: number;
        loyaltyTier: string;
        lastVisit: string;
    }[];
}>;
