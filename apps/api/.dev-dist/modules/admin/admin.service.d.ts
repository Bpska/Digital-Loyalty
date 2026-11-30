import { PrismaService } from '../../database/prisma.service';
import { PushNotificationService } from '../../infrastructure/push/push-notification.service';
import { BusinessStatus, Prisma } from '@prisma/client';
export declare class AdminService {
    private readonly prisma;
    private readonly push;
    private readonly logger;
    constructor(prisma: PrismaService, push: PushNotificationService);
    getStats(): Promise<{
        totalBusinesses: number;
        activeBusinesses: number;
        pendingBusinesses: number;
        suspendedBusinesses: number;
        totalCustomers: number;
        activeCustomers: number;
        activeSubscriptions: number;
        totalRevenue: number;
        monthlyMRR: number;
        totalRewardsRedeemed: number;
        activeLoyaltyPrograms: number;
    }>;
    getBusinesses(params: {
        page?: number | undefined;
        limit?: number | undefined;
        search?: string | undefined;
        status?: string | undefined;
    }): Promise<{
        items: {
            id: string;
            name: string;
            category: string;
            phone: string | null;
            email: null;
            address: string | null;
            status: import(".prisma/client").$Enums.BusinessStatus;
            subscriptionTier: string | null;
            createdAt: string;
        }[];
        total: number;
        page: number;
        limit: number;
    }>;
    updateBusinessStatus(id: string, status: BusinessStatus, reason?: string | undefined): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        deletedAt: Date | null;
        legalName: string | null;
        slug: string;
        category: string | null;
        gstin: string | null;
        timezone: string;
        currency: string;
        status: import(".prisma/client").$Enums.BusinessStatus;
        switchAutoApprove: boolean;
    }>;
    updateBusinessDescription(id: string, description: string): Promise<{
        id: string;
        description: string;
    }>;
    updateLoyaltySettings(id: string, pointsPerRupee: number): Promise<{
        id: string;
        pointsPerRupee: number;
    }>;
    deleteBusiness(id: string): Promise<{
        success: boolean;
    }>;
    restoreBusiness(id: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        deletedAt: Date | null;
        legalName: string | null;
        slug: string;
        category: string | null;
        gstin: string | null;
        timezone: string;
        currency: string;
        status: import(".prisma/client").$Enums.BusinessStatus;
        switchAutoApprove: boolean;
    }>;
    createBusiness(data: {
        name: string;
        category?: string | undefined;
        email?: string | undefined;
        phone?: string | undefined;
        address?: string | undefined;
    }): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        deletedAt: Date | null;
        legalName: string | null;
        slug: string;
        category: string | null;
        gstin: string | null;
        timezone: string;
        currency: string;
        status: import(".prisma/client").$Enums.BusinessStatus;
        switchAutoApprove: boolean;
    }>;
    getUsers(params: {
        page?: number | undefined;
        limit?: number | undefined;
        search?: string | undefined;
        role?: string | undefined;
    }): Promise<{
        items: {
            id: string;
            fullName: string;
            email: string | null;
            phone: string | null;
            role: string;
            status: string;
            createdAt: string;
        }[];
        total: number;
        page: number;
        limit: number;
    }>;
    updateUserStatus(id: string, isActive: boolean, reason?: string | undefined): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        email: string | null;
        phone: string | null;
        name: string;
        passwordHash: string | null;
        avatarKey: string | null;
        platformRole: import(".prisma/client").$Enums.PlatformRole;
        personRole: import(".prisma/client").$Enums.PersonRole | null;
        isActive: boolean;
        emailVerifiedAt: Date | null;
        phoneVerifiedAt: Date | null;
        deletedAt: Date | null;
        purgeAfter: Date | null;
    }>;
    getPlans(): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        isActive: boolean;
        code: string;
        priceMonthly: Prisma.Decimal;
        priceYearly: Prisma.Decimal | null;
        limits: Prisma.JsonValue;
        features: Prisma.JsonValue;
    }[]>;
    createPlan(data: {
        name: string;
        priceMonthly: number;
        priceYearly?: number;
        features?: string[];
    }): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        isActive: boolean;
        code: string;
        priceMonthly: Prisma.Decimal;
        priceYearly: Prisma.Decimal | null;
        limits: Prisma.JsonValue;
        features: Prisma.JsonValue;
    }>;
    updatePlan(id: string, data: {
        name?: string;
        priceMonthly?: number;
        features?: any;
    }): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        isActive: boolean;
        code: string;
        priceMonthly: Prisma.Decimal;
        priceYearly: Prisma.Decimal | null;
        limits: Prisma.JsonValue;
        features: Prisma.JsonValue;
    }>;
    deletePlan(id: string): Promise<{
        success: boolean;
    }>;
    getSubscriptions(): Promise<{
        id: string;
        businessId: string;
        businessName: string;
        plan: string;
        status: import(".prisma/client").$Enums.SubscriptionStatus;
        renewalDate: string;
        autoRenew: boolean;
        latestPayment: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            businessId: string;
            currency: string;
            status: import(".prisma/client").$Enums.PaymentStatus;
            createdBy: string | null;
            method: string | null;
            reference: string | null;
            note: string | null;
            paidAt: Date | null;
            planId: string;
            subscriptionId: string | null;
            billingCycle: import(".prisma/client").$Enums.SoftwareBillingCycle;
            planName: string;
            amountPaise: number;
            refundedPaise: number;
            gateway: string;
            gatewayOrderId: string | null;
            gatewayPaymentId: string | null;
            failureReason: string | null;
            periodStart: Date | null;
            periodEnd: Date | null;
        } | null;
    }[]>;
    getTransactions(params: {
        page?: number | undefined;
        limit?: number | undefined;
    }): Promise<{
        items: {
            id: string | null;
            gatewayRef: string | null;
            businessName: string;
            customerName: null;
            amount: number;
            paymentMethod: import(".prisma/client").$Enums.PaymentMethod;
            status: string;
            createdAt: string;
        }[];
        total: number;
        page: number;
        limit: number;
    }>;
    /** GET /admin/payments — merchant customer BillingPayment records; software purchases use /admin/software-payments */
    getPayments(params: {
        page?: number | undefined;
        limit?: number | undefined;
    }): Promise<{
        data: {
            id: string;
            razorpayPaymentId: string | null;
            businessName: string;
            amount: number;
            method: import(".prisma/client").$Enums.PaymentMethod;
            status: import(".prisma/client").$Enums.PaymentStatus;
            paidAt: string;
            createdAt: string;
        }[];
        meta: {
            total: number;
            currentPage: number;
            totalPages: number;
            limit: number;
        };
    }>;
    getAuditLogs(params: {
        page?: number | undefined;
        limit?: number | undefined;
        action?: string | undefined;
    }): Promise<{
        items: {
            id: string;
            actor: string;
            ipAddress: string | null;
            action: string;
            target: string;
            status: string;
            details: string;
            timestamp: string;
        }[];
        total: number;
        page: number;
        limit: number;
    }>;
    getAnalytics(timeframe?: string): Promise<{
        timeframe: string;
        growthData: {
            month: string;
            revenue: number;
            users: number;
            checkins: number;
        }[];
        industryDistribution: {
            industry: string;
            count: number;
        }[];
    }>;
    getFraudCheckins(): Promise<{
        id: string;
        customer: {
            name: any;
            phone: any;
        };
        business: {
            name: any;
        };
        branch: {
            name: any;
            radiusMeters: any;
        };
        distanceMeters: any;
        latitude: any;
        longitude: any;
        ipAddress: string | null;
        deviceId: any;
        createdAt: string;
    }[]>;
    deleteFraudCheckin(id: string): Promise<{
        success: boolean;
    }>;
    getCoupons(): Promise<any[]>;
    createCoupon(data: {
        code: string;
        discountType: string;
        discountValue: number;
        description?: string;
    }): Promise<{
        error: string;
        code: string;
        discountType: string;
        discountValue: number;
        description?: string;
        id: string;
    } | {
        isActive: boolean;
        code: string;
        discountType: string;
        discountValue: number;
        description?: string;
        id: string;
    }>;
    deleteCoupon(code: string): Promise<{
        success: boolean;
    }>;
    getAdBanners(): Promise<{
        banners: any[];
    }>;
    createAdBanner(bannerImage: string): Promise<{
        id: string;
        success: boolean;
    }>;
    deleteAdBanner(index: number): Promise<{
        success: boolean;
    }>;
    getSupportMessages(): Promise<{
        id: string;
        metadata: any;
        body: any;
        createdAt: string;
    }[]>;
    getSettings(): Promise<any>;
    updateSettings(settings: Record<string, any>, actorId?: string): Promise<Record<string, any>>;
    sendNotification(data: {
        targetType: string;
        targetValue: string;
        title: string;
        body: string;
        notificationType?: string;
        image?: string;
    }): Promise<{
        id: string;
        success: boolean;
        recipientCount: number;
        successCount: number;
        failureCount: number;
    }>;
    getNotificationHistory(params: {
        page?: number | undefined;
        limit?: number | undefined;
    }): Promise<{
        items: {
            id: string;
            targetType: any;
            targetValue: any;
            title: any;
            body: any;
            notificationType: any;
            imageUrl: any;
            recipientCount: any;
            successCount: any;
            failureCount: any;
            sentAt: any;
        }[];
        total: number;
        page: number;
        limit: number;
    }>;
}
