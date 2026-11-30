import { AdminService } from './admin.service';
import { BusinessStatus } from '@prisma/client';
import { AdminControlService } from './admin-control.service';
import type { AuthPrincipal } from '../../common/http/request-context';
import { CreateSoftwarePlanDto } from '../billing-core/software-billing.dto';
export declare class AdminController {
    private readonly admin;
    private readonly control;
    constructor(admin: AdminService, control: AdminControlService);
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
    /** Alias: frontend calls /admin/dashboard — redirect to same stats */
    getDashboard(): Promise<{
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
    getBusinesses(page?: number, limit?: number, search?: string, status?: string): Promise<{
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
    createBusiness(body: {
        name: string;
        category?: string;
        email?: string;
        phone?: string;
        address?: string;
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
    updateBusinessStatus(id: string, body: {
        status: BusinessStatus;
        reason?: string;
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
    updateBusinessDescription(id: string, body: {
        description: string;
    }): Promise<{
        id: string;
        description: string;
    }>;
    updateLoyaltySettings(id: string, body: {
        pointsPerRupee: number;
    }): Promise<{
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
    getUsers(page?: number, limit?: number, search?: string, role?: string): Promise<{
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
    updateUserStatus(principal: AuthPrincipal, id: string, body: {
        isActive: boolean;
        reason?: string;
    }): Promise<{
        id: string;
        email: string | null;
        name: string;
        platformRole: import(".prisma/client").$Enums.PlatformRole;
        isActive: boolean;
    }>;
    getPlans(): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        isActive: boolean;
        code: string;
        priceMonthly: import("@prisma/client/runtime/library").Decimal;
        priceYearly: import("@prisma/client/runtime/library").Decimal | null;
        limits: import("@prisma/client/runtime/library").JsonValue;
        features: import("@prisma/client/runtime/library").JsonValue;
    }[]>;
    /** Alias: businesses page calls /admin/plans */
    getPlansAlias(): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        isActive: boolean;
        code: string;
        priceMonthly: import("@prisma/client/runtime/library").Decimal;
        priceYearly: import("@prisma/client/runtime/library").Decimal | null;
        limits: import("@prisma/client/runtime/library").JsonValue;
        features: import("@prisma/client/runtime/library").JsonValue;
    }[]>;
    createPlan(body: CreateSoftwarePlanDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        isActive: boolean;
        code: string;
        priceMonthly: import("@prisma/client/runtime/library").Decimal;
        priceYearly: import("@prisma/client/runtime/library").Decimal | null;
        limits: import("@prisma/client/runtime/library").JsonValue;
        features: import("@prisma/client/runtime/library").JsonValue;
    }>;
    createPlanAlias(body: CreateSoftwarePlanDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        isActive: boolean;
        code: string;
        priceMonthly: import("@prisma/client/runtime/library").Decimal;
        priceYearly: import("@prisma/client/runtime/library").Decimal | null;
        limits: import("@prisma/client/runtime/library").JsonValue;
        features: import("@prisma/client/runtime/library").JsonValue;
    }>;
    updatePlan(id: string, body: {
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
        priceMonthly: import("@prisma/client/runtime/library").Decimal;
        priceYearly: import("@prisma/client/runtime/library").Decimal | null;
        limits: import("@prisma/client/runtime/library").JsonValue;
        features: import("@prisma/client/runtime/library").JsonValue;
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
    getTransactions(page?: number, limit?: number): Promise<{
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
    getPayments(page?: number, limit?: number): Promise<{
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
    getAuditLogs(page?: number, limit?: number, action?: string): Promise<{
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
    createCoupon(body: {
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
    createAdBanner(body: {
        bannerImage: string;
    }): Promise<{
        id: string;
        success: boolean;
    }>;
    deleteAdBanner(index: string): Promise<{
        success: boolean;
    }>;
    getSupportMessages(): Promise<{
        id: string;
        metadata: any;
        body: any;
        createdAt: string;
    }[]>;
    getSettings(): Promise<any>;
    updateSettings(principal: AuthPrincipal, body: Record<string, any>): Promise<Record<string, any>>;
    getNotifications(page?: number, limit?: number): Promise<{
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
    sendNotification(body: {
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
}
