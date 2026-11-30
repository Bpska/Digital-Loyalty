import type { AuthPrincipal } from '../../common/http/request-context';
import { AdjustLoyaltyDto, ConfigureLoyaltyDto, GenerateGstExportDto, RedeemLoyaltyDto, RegisterOfflineTerminalDto, SyncOfflineDto } from './phase7.dto';
import { Phase7Service } from './phase7.service';
export declare class Phase7Controller {
    private readonly service;
    constructor(service: Phase7Service);
    register(p: AuthPrincipal, dto: RegisterOfflineTerminalDto): Promise<{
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
    sync(p: AuthPrincipal, dto: SyncOfflineDto): Promise<{
        serverTime: string;
        results: unknown[];
    }>;
    changes(p: AuthPrincipal, cursor?: string): Promise<{
        cursor: string;
        events: {
            id: string;
            eventType: string;
            aggregateId: string;
            payload: import("@prisma/client/runtime/library").JsonValue;
            occurredAt: Date;
        }[];
    }>;
    gst(p: AuthPrincipal, dto: GenerateGstExportDto): Promise<{
        type: import(".prisma/client").$Enums.GstExportType;
        id: string;
        createdAt: Date;
        businessId: string;
        status: import(".prisma/client").$Enums.GstExportStatus;
        payload: import("@prisma/client/runtime/library").JsonValue;
        taxableTotal: import("@prisma/client/runtime/library").Decimal;
        invoiceCount: number;
        schemaVersion: string;
        taxTotal: import("@prisma/client/runtime/library").Decimal;
        periodFrom: Date;
        periodTo: Date;
        checksum: string;
        generatedBy: string;
    }>;
    gstList(p: AuthPrincipal): Promise<{
        type: import(".prisma/client").$Enums.GstExportType;
        id: string;
        createdAt: Date;
        businessId: string;
        status: import(".prisma/client").$Enums.GstExportStatus;
        payload: import("@prisma/client/runtime/library").JsonValue;
        taxableTotal: import("@prisma/client/runtime/library").Decimal;
        invoiceCount: number;
        schemaVersion: string;
        taxTotal: import("@prisma/client/runtime/library").Decimal;
        periodFrom: Date;
        periodTo: Date;
        checksum: string;
        generatedBy: string;
    }[]>;
    getLoyaltyProgram(p: AuthPrincipal): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        isActive: boolean;
        businessId: string;
        config: import("@prisma/client/runtime/library").JsonValue | null;
        earnPointsPerRupee: import("@prisma/client/runtime/library").Decimal;
        redemptionValuePerPoint: import("@prisma/client/runtime/library").Decimal;
        minRedeemPoints: number;
        maxRedeemPercent: import("@prisma/client/runtime/library").Decimal;
        pointsValidityDays: number | null;
    } | null>;
    loyalty(p: AuthPrincipal, dto: ConfigureLoyaltyDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        isActive: boolean;
        businessId: string;
        config: import("@prisma/client/runtime/library").JsonValue | null;
        earnPointsPerRupee: import("@prisma/client/runtime/library").Decimal;
        redemptionValuePerPoint: import("@prisma/client/runtime/library").Decimal;
        minRedeemPoints: number;
        maxRedeemPercent: import("@prisma/client/runtime/library").Decimal;
        pointsValidityDays: number | null;
    }>;
    loyaltyQr(p: AuthPrincipal, branchId: string): Promise<{
        branchId: string;
        branchName: string;
        qrPayload: string;
    }>;
    couponActivity(p: AuthPrincipal): Promise<{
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
    loyaltyAnalytics(p: AuthPrincipal, timeRange?: string): Promise<{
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
    listLoyaltyWallets(p: AuthPrincipal): Promise<{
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
    wallet(p: AuthPrincipal, id: string): Promise<{
        program: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            name: string;
            isActive: boolean;
            businessId: string;
            config: import("@prisma/client/runtime/library").JsonValue | null;
            earnPointsPerRupee: import("@prisma/client/runtime/library").Decimal;
            redemptionValuePerPoint: import("@prisma/client/runtime/library").Decimal;
            minRedeemPoints: number;
            maxRedeemPercent: import("@prisma/client/runtime/library").Decimal;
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
                monetaryValue: import("@prisma/client/runtime/library").Decimal;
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
    adjust(p: AuthPrincipal, key: string, dto: AdjustLoyaltyDto): Promise<{
        type: import(".prisma/client").$Enums.LoyaltyTransactionType;
        idempotencyKey: string;
        id: string;
        expiresAt: Date | null;
        createdAt: Date;
        businessId: string;
        points: number;
        walletId: string;
        balanceAfter: number;
        monetaryValue: import("@prisma/client/runtime/library").Decimal;
        sourceType: string;
        sourceId: string;
    }>;
    redeem(p: AuthPrincipal, key: string, dto: RedeemLoyaltyDto): Promise<{
        type: import(".prisma/client").$Enums.LoyaltyTransactionType;
        idempotencyKey: string;
        id: string;
        expiresAt: Date | null;
        createdAt: Date;
        businessId: string;
        points: number;
        walletId: string;
        balanceAfter: number;
        monetaryValue: import("@prisma/client/runtime/library").Decimal;
        sourceType: string;
        sourceId: string;
    }>;
}
