import { MessageEvent } from '@nestjs/common';
import { Observable } from 'rxjs';
import type { AuthPrincipal } from '../../common/http/request-context';
import { ChangeCustomerPasswordDto, CouponQueryDto, ValidateCouponDto, CustomerPageDto, GenerateReviewDto, LoyaltyFrequencyQueryDto, NearbyBranchesQueryDto, RegisterPushDeviceDto, SubmitCheckInDto, SubmitVibeReviewDto, SupportMessageDto, TrackReviewDto, UpdateCustomerProfileDto, VibeOverviewQueryDto } from './customer.dto';
import { CustomerService } from './customer.service';
export declare class CustomerController {
    private readonly customer;
    constructor(customer: CustomerService);
    dashboard(p: AuthPrincipal): Promise<{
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
    profile(p: AuthPrincipal): Promise<{
        id: string;
        name: string;
        email: string;
        phone: string;
        avatarUrl: string | null;
        createdAt: string;
    }>;
    updateProfile(p: AuthPrincipal, dto: UpdateCustomerProfileDto): Promise<{
        id: string;
        name: string;
        email: string;
        phone: string;
        avatarUrl: string | null;
        createdAt: string;
    }>;
    uploadAvatar(p: AuthPrincipal, body?: {
        avatarUrl?: string;
    }): Promise<{
        id: string;
        name: string;
        email: string;
        phone: string;
        avatarUrl: string | null;
        createdAt: string;
    }>;
    support(dto: SupportMessageDto): Promise<{
        accepted: boolean;
        ticketId: string;
        message: string;
        createdAt: string;
    }>;
    faqs(): Promise<{
        id: string;
        question: string;
        answer: string;
        category: string;
    }[]>;
    changePassword(p: AuthPrincipal, dto: ChangeCustomerPasswordDto): Promise<void>;
    deleteAccount(p: AuthPrincipal): Promise<void>;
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
    placeProfile(businessId?: string, branchId?: string, p?: AuthPrincipal): Promise<{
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
    vibe(query: VibeOverviewQueryDto): Promise<{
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
    submitVibe(dto: SubmitVibeReviewDto, p?: AuthPrincipal): Promise<{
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
    replyVibe(id: string, body: {
        reply: string;
        senderName?: string;
    }): Promise<{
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
    reportVibe(id: string, body: {
        reason?: string;
    }): {
        success: boolean;
        reportedId: string;
        reason: string;
    };
    laneChat(businessId?: string): Promise<{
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
    customerChatFeed(p: AuthPrincipal): Promise<{
        threads: any[];
        statuses: any[];
        campaigns: any[];
        availableBusinesses: {
            id: string;
            name: string;
            category: string;
        }[];
    }>;
    chatStream(): Observable<MessageEvent>;
    getChatThread(p: AuthPrincipal, id: string): Promise<{
        thread: any;
    }>;
    createChatThread(p: AuthPrincipal, body: {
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
    sendChatMessage(p: AuthPrincipal, id: string, body: {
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
    uploadChatImage(body: {
        image: string;
    }): Promise<{
        imageUrl: string;
    }>;
    markChatThreadSeen(p: AuthPrincipal, id: string, body: {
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
    createChatStatus(body: {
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
    runChatCampaign(body: {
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
    loyaltyFrequency(p: AuthPrincipal, query: LoyaltyFrequencyQueryDto): Promise<{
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
    rewards(p: AuthPrincipal): Promise<{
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
    rewardsSummary(p: AuthPrincipal, query: CustomerPageDto): Promise<{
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
    pointsHistory(p: AuthPrincipal, query: CustomerPageDto): Promise<{
        items: {
            id: string;
            businessName: string;
            delta: number;
            reason: string;
            occurredAt: string;
        }[];
        nextCursor: string | null;
    }>;
    coupons(p: AuthPrincipal, query?: CouponQueryDto): Promise<{
        items: Record<string, unknown>[];
    }>;
    validateCoupon(dto: ValidateCouponDto): Promise<{
        businessId: string;
        code: string;
        discountAmount: string;
        subtotal: string;
        totalAfterDiscount: string;
    }>;
    claimCoupon(p: AuthPrincipal, id: string): Promise<{
        status: string;
    }>;
    historySummary(p: AuthPrincipal, query: CustomerPageDto): Promise<{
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
    digitalBills(p: AuthPrincipal): Promise<{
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
    checkInHistory(p: AuthPrincipal, query: CustomerPageDto): Promise<{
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
    loyaltyHistory(p: AuthPrincipal, query: CustomerPageDto): Promise<{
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
    kiranaDirectory(): Promise<{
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
    kiranaProducts(businessId?: string): Promise<{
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
    addKiranaProduct(dto: any): Promise<{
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
    createKiranaOrder(dto: any): Promise<any>;
    recordKiranaManualBill(dto: any): Promise<{
        success: boolean;
        message: string;
        billNumber: string;
        order: any;
    }>;
    listKiranaOrders(businessId?: string, phone?: string, customerPhone?: string): Promise<any[]>;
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
    getKiranaOrder(id: string): Promise<any>;
    createKiranaBill(id: string, dto: any): Promise<{
        success: boolean;
        message: string;
        billNumber: any;
        order: any;
    }>;
    notifications(phone?: string, p?: AuthPrincipal): Promise<{
        items: any[];
    }>;
    order(p: AuthPrincipal, id: string): Promise<{
        id: string;
        orderNumber: string;
        tableNumber: string;
        status: string;
        version: number;
        subtotal: import("@prisma/client/runtime/library").Decimal;
        tax: import("@prisma/client/runtime/library").Decimal;
        grandTotal: import("@prisma/client/runtime/library").Decimal;
        createdAt: string;
    }>;
    markRead(p: AuthPrincipal, id: string): Promise<{
        updated: boolean;
    }>;
    markAllRead(p: AuthPrincipal): Promise<{
        updated: boolean;
    }>;
    clearNotifications(p: AuthPrincipal): Promise<{
        updated: boolean;
    }>;
    registerDevice(p: AuthPrincipal, dto: RegisterPushDeviceDto): Promise<{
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
    trackSelection(_dto: TrackReviewDto): {
        accepted: boolean;
    };
    trackClick(_dto: TrackReviewDto): {
        accepted: boolean;
    };
}
export declare class CustomerCheckInController {
    private readonly customer;
    constructor(customer: CustomerService);
    submit(p: AuthPrincipal, dto: SubmitCheckInDto): Promise<{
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
}
