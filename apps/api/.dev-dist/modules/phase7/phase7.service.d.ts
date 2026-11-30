import { Prisma } from '@prisma/client';
import { TenantPrismaService } from '../../database/tenant-prisma.service';
import { RedisCacheService } from '../../infrastructure/redis/redis-cache.service';
import { SalesService } from '../sales/sales.service';
import type { AdjustLoyaltyDto, ConfigureLoyaltyDto, GenerateGstExportDto, RedeemLoyaltyDto, RegisterOfflineTerminalDto, SyncOfflineDto } from './phase7.dto';
export declare class Phase7Service {
    private readonly db;
    private readonly sales;
    private readonly cache?;
    constructor(db: TenantPrismaService, sales: SalesService, cache?: RedisCacheService | undefined);
    couponActivity(businessId: string): Promise<{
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
    loyaltyQr(businessId: string, actorId: string, branchId: string): Promise<{
        branchId: string;
        branchName: string;
        qrPayload: string;
    }>;
    registerTerminal(businessId: string, dto: RegisterOfflineTerminalDto): Promise<{
        secretHash: undefined;
        terminalSecret: string;
        id: string;
        deviceId: string;
        revokedAt: Date | null;
        createdAt: Date;
        updatedAt: Date;
        businessId: string;
        branchId: string;
        terminalId: string;
        lastSeenAt: Date;
        label: string;
        lastSyncCursor: Date | null;
    }>;
    sync(businessId: string, actorId: string, dto: SyncOfflineDto): Promise<{
        serverTime: string;
        results: unknown[];
    }>;
    changes(businessId: string, cursor?: string): Promise<{
        cursor: string;
        events: {
            id: string;
            eventType: string;
            aggregateId: string;
            payload: Prisma.JsonValue;
            occurredAt: Date;
        }[];
    }>;
    generateGst(businessId: string, actorId: string, dto: GenerateGstExportDto): Promise<{
        type: import(".prisma/client").$Enums.GstExportType;
        id: string;
        createdAt: Date;
        businessId: string;
        status: import(".prisma/client").$Enums.GstExportStatus;
        payload: Prisma.JsonValue;
        taxableTotal: Prisma.Decimal;
        invoiceCount: number;
        schemaVersion: string;
        taxTotal: Prisma.Decimal;
        periodFrom: Date;
        periodTo: Date;
        checksum: string;
        generatedBy: string;
    }>;
    listGst(businessId: string): Promise<{
        type: import(".prisma/client").$Enums.GstExportType;
        id: string;
        createdAt: Date;
        businessId: string;
        status: import(".prisma/client").$Enums.GstExportStatus;
        payload: Prisma.JsonValue;
        taxableTotal: Prisma.Decimal;
        invoiceCount: number;
        schemaVersion: string;
        taxTotal: Prisma.Decimal;
        periodFrom: Date;
        periodTo: Date;
        checksum: string;
        generatedBy: string;
    }[]>;
    configureLoyalty(businessId: string, dto: ConfigureLoyaltyDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        isActive: boolean;
        businessId: string;
        config: Prisma.JsonValue | null;
        earnPointsPerRupee: Prisma.Decimal;
        redemptionValuePerPoint: Prisma.Decimal;
        minRedeemPoints: number;
        maxRedeemPercent: Prisma.Decimal;
        pointsValidityDays: number | null;
    }>;
    getLoyaltyProgram(businessId: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        isActive: boolean;
        businessId: string;
        config: Prisma.JsonValue | null;
        earnPointsPerRupee: Prisma.Decimal;
        redemptionValuePerPoint: Prisma.Decimal;
        minRedeemPoints: number;
        maxRedeemPercent: Prisma.Decimal;
        pointsValidityDays: number | null;
    } | null>;
    loyaltyAnalytics(businessId: string, timeRange?: string): Promise<{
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
    listLoyaltyWallets(businessId: string): Promise<{
        id: string;
        customerId: string;
        pointsBalance: number;
        lifetimeEarned: number;
        lifetimeRedeemed: number;
        updatedAt: string;
        customer: {
            id: string;
            name: string;
            email: string | null;
            phone: string | null;
            joinedAt: string;
        } | null;
    }[]>;
    wallet(businessId: string, customerId: string): Promise<{
        program: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            name: string;
            isActive: boolean;
            businessId: string;
            config: Prisma.JsonValue | null;
            earnPointsPerRupee: Prisma.Decimal;
            redemptionValuePerPoint: Prisma.Decimal;
            minRedeemPoints: number;
            maxRedeemPercent: Prisma.Decimal;
            pointsValidityDays: number | null;
        } | null;
        wallet: {
            transactions: {
                type: import(".prisma/client").$Enums.LoyaltyTransactionType;
                idempotencyKey: string;
                id: string;
                expiresAt: Date | null;
                createdAt: Date;
                businessId: string;
                points: number;
                walletId: string;
                balanceAfter: number;
                monetaryValue: Prisma.Decimal;
                sourceType: string;
                sourceId: string;
            }[];
            id: string;
            createdAt: Date;
            updatedAt: Date;
            businessId: string;
            version: number;
            customerId: string;
            pointsBalance: number;
            lifetimeEarned: number;
            lifetimeRedeemed: number;
        } | null;
    }>;
    adjust(businessId: string, actorId: string, key: string, dto: AdjustLoyaltyDto): Promise<{
        type: import(".prisma/client").$Enums.LoyaltyTransactionType;
        idempotencyKey: string;
        id: string;
        expiresAt: Date | null;
        createdAt: Date;
        businessId: string;
        points: number;
        walletId: string;
        balanceAfter: number;
        monetaryValue: Prisma.Decimal;
        sourceType: string;
        sourceId: string;
    }>;
    redeem(businessId: string, key: string, dto: RedeemLoyaltyDto): Promise<{
        type: import(".prisma/client").$Enums.LoyaltyTransactionType;
        idempotencyKey: string;
        id: string;
        expiresAt: Date | null;
        createdAt: Date;
        businessId: string;
        points: number;
        walletId: string;
        balanceAfter: number;
        monetaryValue: Prisma.Decimal;
        sourceType: string;
        sourceId: string;
    }>;
}
