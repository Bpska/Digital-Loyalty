import type { AuthPrincipal } from '../../common/http/request-context';
import { OnModuleInit } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Subject } from 'rxjs';
import { PrismaService } from '../../database/prisma.service';
import { RedisCacheService } from '../../infrastructure/redis/redis-cache.service';
import { PushNotificationService } from '../../infrastructure/push/push-notification.service';
import type { ChangeCustomerPasswordDto, CustomerPageDto, GenerateReviewDto, NearbyBranchesQueryDto, RegisterPushDeviceDto, SubmitCheckInDto, SubmitVibeReviewDto, SupportMessageDto, UpdateCustomerProfileDto } from './customer.dto';
export declare class CustomerService implements OnModuleInit {
    private readonly prisma;
    private readonly cache;
    private readonly push?;
    private customVibeReviews;
    private laneChatStore;
    readonly chatEvents$: Subject<{
        data: {
            type: string;
            businessId?: string;
            threadId?: string;
            payload?: any;
        };
    }>;
    constructor(prisma: PrismaService, cache: RedisCacheService, push?: PushNotificationService | undefined);
    onModuleInit(): Promise<void>;
    profile(userId: string): Promise<{
        id: string;
        name: string;
        email: string;
        phone: string;
        avatarUrl: string | null;
        createdAt: string;
    }>;
    updateProfile(userId: string, dto: UpdateCustomerProfileDto): Promise<{
        id: string;
        name: string;
        email: string;
        phone: string;
        avatarUrl: string | null;
        createdAt: string;
    }>;
    uploadAvatar(userId: string, avatarUrl?: string): Promise<{
        id: string;
        name: string;
        email: string;
        phone: string;
        avatarUrl: string | null;
        createdAt: string;
    }>;
    changePassword(userId: string, dto: ChangeCustomerPasswordDto): Promise<void>;
    deleteAccount(userId: string): Promise<void>;
    submitSupport(dto: SupportMessageDto, userId?: string): Promise<{
        accepted: boolean;
        ticketId: string;
        message: string;
        createdAt: string;
    }>;
    getSupportFaqs(): Promise<{
        id: string;
        question: string;
        answer: string;
        category: string;
    }[]>;
    private parseLoyaltyConfig;
    dashboard(userId: string): Promise<{
        customerName: string;
        totalVisits: number;
        totalPoints: number;
        wallets: {
            businessId: string;
            businessName: string;
            points: number;
            lifetimeEarned: number;
            timesVisited: number;
            tier: any;
            stamps: number;
            target: number;
            loyaltyType: string;
            rewardTitle: any;
            icons: {
                programName: string;
                pointsPer100: string;
                redemptionValuePerPoint: string;
                minRedeemPoints: string;
                maxRedeemPercent: string;
                stampEnabled: string;
                stampsRequired: string;
                stampReward: string;
                timesVisited: string;
                tier: string;
            };
        }[];
        rewards: {
            id: string;
            businessName: string;
            title: string;
            status: "unlocked" | "locked";
            code?: string | undefined;
            expiresAt: string;
            updatedAt: string;
        }[];
        coupons: {
            id: any;
            businessName: any;
            title: any;
            description: any;
            claimed: boolean;
            code: any;
            expiresAt: any;
        }[];
        recentVisits: {
            id: string;
            businessId: string | null;
            businessName: string;
            branchName: string;
            occurredAt: string;
            type: string;
            note: string;
            summary: string;
            amount: number;
        }[];
        bannerUrls: never[];
        updatedAt: string;
    }>;
    nearby(query: NearbyBranchesQueryDto): Promise<{
        items: ({
            distanceKm?: number;
            id: string;
            branchId: string;
            businessId: string;
            businessName: string;
            branchName: string;
            category: string;
            businessType: string;
            address: string;
            lane: string;
            latitude: number;
            longitude: number;
            isEstimatedLocation: boolean;
            phone: any;
            coverUrl: any;
            coverPhotos: any[];
            logoUrl: any;
            tagline: any;
            description: any;
            featuredQuote: any;
            offerText: any;
            offerPrice: any;
            openingHours: string | null;
            vibeScore: number;
            vibeTags: any[];
            icons: {
                categoryIcon: string;
            } | {
                categoryIcon?: never;
            };
        } | {
            distanceKm?: number;
            id: string;
            branchId: string;
            businessId: string;
            businessName: string;
            branchName: string;
            category: string;
            businessType: string;
            address: string;
            lane: string;
            latitude: number;
            longitude: number;
            isEstimatedLocation: boolean;
            phone: null;
            coverUrl: null;
            coverPhotos: never[];
            logoUrl: null;
            tagline: null;
            description: null;
            featuredQuote: null;
            offerText: null;
            offerPrice: null;
            openingHours: null;
            vibeScore: number;
            vibeTags: never[];
            icons: {};
        })[];
    }>;
    getVibeOverview(businessId?: string): Promise<{
        overallScore: number;
        totalReviews: number;
        positiveCount: number;
        negativeCount: number;
        recommendationRate: number;
        breakdown: {
            ambience: number;
            service: number;
            cleanliness: number;
            value: number;
            musicNoise: number;
        };
        popularVibeTags: {
            tag: string;
            count: number;
        }[];
        reviews: any[];
    }>;
    submitVibeReview(dto: SubmitVibeReviewDto, userId?: string): Promise<{
        success: boolean;
        review: {
            id: string;
            businessId: string | undefined;
            guestName: string;
            guestAvatar: string;
            rating: number;
            vibeScore: number;
            date: string;
            stayDetails: string;
            verified: boolean;
            sentiment: string;
            vibeTags: string[];
            dimensionRatings: {
                ambience: number;
                service: number;
                cleanliness: number;
                value: number;
            };
            comment: string;
            photos: never[];
            reply: null;
            repliedAt: null;
            repliedBy: null;
        };
    }>;
    replyVibeReview(id: string, replyText: string, senderName?: string): Promise<{
        success: boolean;
        review: {
            id: string;
            businessId?: string | undefined;
            guestName: string;
            guestAvatar: string;
            rating: number;
            vibeScore: number;
            date: string;
            stayDetails: string;
            verified: boolean;
            sentiment: string;
            vibeTags: string[];
            dimensionRatings: {
                ambience: number;
                service: number;
                cleanliness: number;
                value: number;
            };
            comment: string;
            photos: string[];
            reply: string | null;
            repliedAt: string | null;
            repliedBy: string | null;
        };
        reply?: never;
        repliedAt?: never;
        repliedBy?: never;
    } | {
        success: boolean;
        reply: string;
        repliedAt: string;
        repliedBy: string;
        review?: never;
    }>;
    reportVibeReview(id: string, reason?: string): {
        success: boolean;
        reportedId: string;
        reason: string;
    };
    getLoyaltyFrequencyAnalytics(businessId?: string, timeRange?: string): Promise<{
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
    rewardsSummary(userId: string, query: CustomerPageDto): Promise<{
        rewards: {
            id: string;
            businessName: string;
            title: string;
            status: "unlocked" | "locked";
            code?: string | undefined;
            expiresAt: string;
            updatedAt: string;
        }[];
        points: {
            id: string;
            businessName: string;
            delta: number;
            reason: string;
            occurredAt: string;
        }[];
        pointsCursor: string | null;
        updatedAt: string;
    }>;
    getCustomerRewardsList(userId: string, wallets?: any[], businesses?: any[]): Promise<{
        id: string;
        businessName: string;
        title: string;
        status: "unlocked" | "locked";
        code?: string | undefined;
        expiresAt: string;
        updatedAt: string;
    }[]>;
    getCustomerDigitalBills(userId: string): Promise<{
        totalBills: number;
        totalVisits: number;
        bills: {
            id: string;
            docNo: string;
            businessId: string;
            businessName: string;
            category: string;
            status: import(".prisma/client").$Enums.SalesDocumentStatus;
            taxableTotal: number;
            taxTotal: number;
            grandTotal: number;
            createdAt: string;
            items: {
                name: string;
                qty: number;
                unitPrice: number;
                lineTotal: number;
            }[];
        }[];
        visits: {
            id: string;
            businessName: string;
            docNo: string;
            grandTotal: number;
            createdAt: string;
            type: string;
            items: {
                name: string;
                qty: number;
                unitPrice: number;
                lineTotal: number;
            }[];
        }[];
    }>;
    historySummary(userId: string, query: CustomerPageDto): Promise<{
        visits: {
            id: string;
            businessName: string;
            branchName: string;
            occurredAt: string;
            summary: string;
            status: string;
        }[];
        loyalty: {
            id: string;
            businessName: string;
            occurredAt: string;
            status: string;
            requestedPoints: number;
            approvedPoints: number;
            stamps: number;
        }[];
        visitsCursor: string | null;
        loyaltyCursor: string | null;
        updatedAt: string;
    }>;
    checkInHistory(userId: string, query: CustomerPageDto, useCache?: boolean): Promise<{
        items: {
            id: string;
            businessName: string;
            branchName: string;
            occurredAt: string;
            summary: string;
            status: string;
        }[];
        nextCursor: string | null;
    }>;
    loyaltyHistory(userId: string, query: CustomerPageDto, useCache?: boolean): Promise<{
        items: {
            id: string;
            businessName: string;
            occurredAt: string;
            status: string;
            requestedPoints: number;
            approvedPoints: number;
            stamps: number;
        }[];
        nextCursor: string | null;
    }>;
    pointsHistory(userId: string, query: CustomerPageDto): Promise<{
        items: {
            id: string;
            businessName: string;
            delta: number;
            reason: string;
            occurredAt: string;
        }[];
        nextCursor: string | null;
    }>;
    order(userId: string, id: string): Promise<{
        id: string;
        orderNumber: string;
        tableNumber: string;
        status: string;
        version: number;
        subtotal: Prisma.Decimal;
        tax: Prisma.Decimal;
        grandTotal: Prisma.Decimal;
        createdAt: string;
    }>;
    registerDevice(userId: string, dto: RegisterPushDeviceDto): Promise<{
        id: string;
    }>;
    generateReview(dto: GenerateReviewDto): Promise<{
        generationId: string;
        business: {
            id: string;
            name: string;
            googleReviewUrl: null;
        };
        rating: number;
        suggestions: {
            id: string;
            text: string;
        }[];
    }>;
    checkIn(userId: string, dto: SubmitCheckInDto): Promise<{
        checkInId: string;
        businessId: string;
        businessName: string;
        branchName: string;
        message: string;
        pointsEarned: number;
        totalPoints: number;
        stampsEarned: number;
        rewardTitle: string;
        approvalPending: boolean;
        occurredAt: string;
    }>;
    getNotifications(phone?: string): Promise<{
        items: any[];
    }>;
    listKiranaDirectory(): Promise<{
        id: any;
        name: any;
        slug: any;
        category: string;
        tagline: string;
        area: string;
        city: any;
        address: string;
        phone: any;
        branchName: any;
        rating: number;
        reviewsCount: number;
        distanceKm: number;
        openTiming: any;
        isOpen: any;
        coverUrl: any;
        tags: string[];
        offerBadge: any;
        loyaltyPerk: any;
        totalItems: number;
    }[]>;
    listKiranaProducts(businessId?: string): Promise<{
        id: string;
        businessId: string;
        name: string;
        brand: string;
        category: string;
        packSize: string;
        mrp: number;
        sellingPrice: number;
        unit: string;
        inStock: boolean;
    }[]>;
    addKiranaProduct(dto: {
        businessId?: string;
        name: string;
        category?: string;
        subcategory?: string;
        brand?: string;
        sku?: string;
        barcode?: string;
        unitType?: string;
        packSize?: string;
        purchasePrice?: number;
        sellingPrice?: number;
        mrp?: number;
        stock?: number;
        expiryDate?: string;
        status?: string;
        description?: string;
    }): Promise<{
        success: boolean;
        item: {
            id: string;
            businessId: string;
            name: string;
            brand: string;
            category: string;
            mrp: number;
            sellingPrice: number;
            unit: string;
            inStock: boolean;
        };
        error?: never;
    } | {
        success: boolean;
        error: any;
        item?: never;
    }>;
    createKiranaOrder(dto: {
        businessId: string;
        customerName: string;
        customerPhone: string;
        customerAddress?: string;
        items: Array<{
            id?: string;
            productId?: string;
            name: string;
            quantity: number;
            price: number;
            mrp?: number;
            unit?: string;
        }>;
        paymentMethod?: string;
        notes?: string;
    }): Promise<any>;
    listKiranaOrders(businessId?: string, customerPhone?: string): Promise<any[]>;
    listKiranaCustomers(businessId?: string): Promise<any[]>;
    listKiranaSuppliers(businessId?: string): Promise<{
        id: string;
        businessId: string;
        name: string;
        code: string;
        gstin: string;
        contactPerson: string;
        phone: string;
        email: string;
        address: string | number | true;
        paymentTermsDays: number;
        status: string;
        totalPurchases: number;
        totalPurchasesAmount: number;
        outstandingDue: number;
        totalPaid: number;
        createdAt: Date;
    }[]>;
    listKiranaLowStock(businessId?: string): Promise<{
        id: string;
        name: string;
        brand: string;
        category: string;
        unit: string;
        mrp: number;
        sellingPrice: number;
        stock: number;
        minStock: number;
        reorderQty: number;
        alertStatus: string;
        priority: string;
        supplierName: string;
    }[]>;
    getKiranaOrderById(orderId: string): Promise<any>;
    createKiranaBill(orderId: string, businessId?: string, dto?: any): Promise<{
        success: boolean;
        message: string;
        billNumber: any;
        order: any;
    }>;
    recordKiranaManualBill(dto: {
        businessId: string;
        customerName?: string;
        customerPhone: string;
        items: any[];
        totalAmount: number;
        subtotal?: number;
        gstRate?: number;
        taxAmount?: number;
        billNumber?: string;
        paymentMethod?: string;
        notes?: string;
    }): Promise<{
        success: boolean;
        message: string;
        billNumber: string;
        order: any;
    }>;
    emptyItems(): {
        items: never[];
    };
    getCustomerRewards(userId: string): Promise<{
        items: {
            id: string;
            businessName: string;
            title: string;
            status: "unlocked" | "locked";
            code?: string | undefined;
            expiresAt: string;
            updatedAt: string;
        }[];
    }>;
    getCustomerCoupons(userId: string, businessId?: string): Promise<{
        items: Record<string, unknown>[];
    }>;
    validateCoupon(businessId: string, code: string, subtotal: string): Promise<{
        businessId: string;
        code: string;
        discountAmount: string;
        subtotal: string;
        totalAfterDiscount: string;
    }>;
    claimCoupon(userId: string, id: string): Promise<{
        status: string;
    }>;
    getCustomerNotifications(userId: string): Promise<{
        items: any[];
        updatedAt: string;
    }>;
    updateNotificationState(userId: string, action: 'read' | 'read-all' | 'clear', notificationId?: string): Promise<{
        updated: boolean;
    }>;
    getAuthenticatedChatFeed(userId: string): Promise<{
        threads: any[];
        statuses: any[];
        campaigns: any[];
        availableBusinesses: {
            id: string;
            name: string;
            category: string;
        }[];
    }>;
    private profileSelect;
    private requireUser;
    private toProfile;
    private distanceKm;
    private businessNames;
    private jsonObject;
    private readLaneChatState;
    private saveLaneChatState;
    getLaneChatOverview(businessId?: string): Promise<{
        threads: any;
        statuses: any;
        campaigns: any;
        contacts: {
            id: string;
            name: string;
            phone: string | null;
            email: string | null;
        }[];
    }>;
    getCustomerChatFeed(customerId?: string, customerPhone?: string): Promise<{
        threads: any[];
        statuses: any[];
        campaigns: any[];
        availableBusinesses: {
            id: string;
            name: string;
            category: string;
        }[];
    }>;
    getChatThread(threadId: string, businessId?: string): Promise<{
        thread: any;
    }>;
    authorizeChatThread(threadId: string, principal: AuthPrincipal): Promise<{
        thread: any;
    }>;
    createAuthenticatedChatThread(principal: AuthPrincipal, dto: {
        businessId?: string;
        customerId?: string;
        customerName: string;
        customerPhone?: string;
        channel?: string;
        initialMessage?: string;
        sender?: 'BUSINESS' | 'CUSTOMER';
        senderName?: string;
    }): Promise<{
        success: boolean;
        thread: any;
    }>;
    createOrOpenChatThread(dto: {
        businessId?: string;
        customerId?: string;
        customerName: string;
        customerPhone?: string;
        channel?: string;
        initialMessage?: string;
        sender?: 'BUSINESS' | 'CUSTOMER';
        senderName?: string;
    }): Promise<{
        success: boolean;
        thread: any;
    }>;
    sendChatMessage(threadId: string, dto: {
        businessId?: string;
        text: string;
        sender?: 'BUSINESS' | 'CUSTOMER';
        senderName?: string;
        type?: string;
        metadata?: Record<string, unknown>;
    }): Promise<{
        success: boolean;
        message: {
            id: string;
            sender: "CUSTOMER" | "BUSINESS";
            senderName: any;
            text: string;
            type: string;
            metadata: Record<string, unknown>;
            createdAt: string;
            seen: boolean;
            seenAt: string | null;
        };
        thread: any;
    }>;
    markChatThreadSeen(threadId: string, dto: {
        businessId?: string;
        reader?: 'BUSINESS' | 'CUSTOMER';
    }): Promise<{
        success: boolean;
        updated: number;
        thread?: never;
    } | {
        success: boolean;
        updated: number;
        thread: any;
    }>;
    createChatStatus(dto: {
        businessId?: string;
        title: string;
        caption: string;
        mediaUrl?: string;
        bgColor?: string;
        category?: string;
    }): Promise<{
        success: boolean;
        status: {
            id: string;
            businessId: string;
            businessName: string;
            title: string;
            caption: string;
            mediaUrl: string | null;
            bgColor: string;
            category: string;
            viewsCount: number;
            createdAt: string;
            expiresAt: string;
            active: boolean;
        };
    }>;
    deleteChatStatus(id: string, businessId?: string): Promise<{
        success: boolean;
        deletedId: string;
    }>;
    runChatCampaign(dto: {
        businessId?: string;
        name: string;
        audienceSegment: string;
        channel?: string;
        message: string;
        offerCode?: string;
    }): Promise<{
        success: boolean;
        campaign: {
            id: string;
            businessId: string;
            name: string;
            audienceSegment: string;
            audienceCount: any;
            channel: string;
            message: string;
            offerCode: string | null;
            status: string;
            sentCount: any;
            deliveredCount: any;
            readCount: number;
            createdAt: string;
        };
    }>;
    getPlaceProfile(businessId?: string, branchId?: string, userId?: string): Promise<{
        businessId: string;
        branchId: any;
        businessName: any;
        category: any;
        phone: any;
        address: string;
        latitude: number | null;
        longitude: number | null;
        openingHours: string | null;
        tagline: string;
        about: any;
        heroMedia: {
            url: string;
            type: "IMAGE" | "VIDEO";
            caption?: string;
            tag?: string;
        }[];
        highlightImages: string[];
        facilities: string[];
        policies: {
            sectionTitle: string;
            secondaryLabel: string;
            cancellationLabel: string;
            checkInTime: any;
            checkOutTime: any;
            houseRules: any;
            cancellationPolicy: string;
            idRequirement: string;
            freeCancellationHours: any;
            localIdAllowed: any;
            freeChildAgeMax: any;
            customPolicies: any[];
        };
        vibe: {
            overallScore: number;
            totalReviews: number;
            positiveCount: number;
            negativeCount: number;
            recommendationRate: number;
            breakdown: {
                ambience: number;
                service: number;
                cleanliness: number;
                value: number;
                musicNoise: number;
            };
            popularVibeTags: {
                tag: string;
                count: number;
            }[];
            reviews: any[];
        };
        loyalty: Record<string, unknown> | null;
        roomTypesCount: any;
    }>;
}
