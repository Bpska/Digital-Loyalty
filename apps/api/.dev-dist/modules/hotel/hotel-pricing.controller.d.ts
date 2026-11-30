import type { AuthPrincipal } from '../../common/http/request-context';
import { CreateHotelQuoteDto, CreatePromotionDto, CreateTaxSlabDto, PublicBookHotelDto, VerifyHotelQuoteDto } from './dto/hotel-pricing.dto';
import { HotelPricingService } from './hotel-pricing.service';
export declare class PublicHotelPricingController {
    private readonly pricing;
    constructor(pricing: HotelPricingService);
    offers(): Promise<({
        id: string;
        code: string;
        title: string;
        discountPercent: number;
        description: string;
        category: string;
        tag: string;
        bannerGradient: string[];
        terms: string;
        propertyId: string;
        propertyName: string;
    } | {
        id: string;
        code: string;
        title: string;
        discountPercent: number;
        description: string;
        category: string;
        tag: string;
        bannerGradient: string[];
        terms: string;
        bankName?: never;
    } | {
        id: string;
        code: string;
        title: string;
        discountPercent: number;
        description: string;
        category: string;
        tag: string;
        bankName: string;
        bannerGradient: string[];
        terms: string;
    })[]>;
    flagships(): Promise<{
        propertyCount: number;
        id: string;
        name: string;
        brand: string;
        logo: string;
        subtitle: string;
        bannerColor: string;
        image: string;
    }[]>;
    properties(): Promise<({
        business: {
            id: string;
            name: string;
            category: string | null;
        };
        amenities: ({
            amenity: {
                id: string;
                name: string;
                isActive: boolean;
                category: string;
                code: string;
                icon: string | null;
            };
        } & {
            propertyId: string;
            amenityId: string;
        })[];
        policies: {
            id: string;
            createdAt: Date;
            name: string;
            isActive: boolean;
            version: number;
            effectiveFrom: Date;
            propertyId: string;
            cancellation: import("@prisma/client/runtime/library").JsonValue;
            childPolicy: import("@prisma/client/runtime/library").JsonValue;
            extraBedPolicy: import("@prisma/client/runtime/library").JsonValue;
            paymentPolicy: import("@prisma/client/runtime/library").JsonValue;
            idRequirements: import("@prisma/client/runtime/library").JsonValue;
        }[];
        roomTypes: ({
            amenities: ({
                amenity: {
                    id: string;
                    name: string;
                    isActive: boolean;
                    category: string;
                    code: string;
                    icon: string | null;
                };
            } & {
                roomTypeId: string;
                amenityId: string;
            })[];
            ratePlans: ({
                ratePlan: {
                    id: string;
                    createdAt: Date;
                    updatedAt: Date;
                    name: string;
                    isActive: boolean;
                    propertyId: string;
                    mealPlan: import(".prisma/client").$Enums.MealPlanCode;
                    cancellationPolicyId: string;
                    refundable: boolean;
                    prepaymentRequired: boolean;
                    advancePercent: import("@prisma/client/runtime/library").Decimal;
                    channelVisibility: import(".prisma/client").$Enums.HotelChannelVisibility;
                    derivedFromRatePlanId: string | null;
                    adjustmentPercent: import("@prisma/client/runtime/library").Decimal | null;
                    adjustmentAmount: import("@prisma/client/runtime/library").Decimal | null;
                    minStayDefault: number;
                    maxStayDefault: number | null;
                };
            } & {
                roomTypeId: string;
                ratePlanId: string;
            })[];
            mediaAssets: {
                url: string;
                id: string;
                createdAt: Date;
                sortOrder: number;
                tag: string;
                propertyId: string;
                roomTypeId: string | null;
                caption: string | null;
                isCover: boolean;
            }[];
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            name: string;
            isActive: boolean;
            sort: number;
            description: string | null;
            propertyId: string;
            maxAdults: number;
            maxChildren: number;
            maxOccupancy: number;
            baseOccupancy: number;
            bedType: string;
            sizeSqft: number | null;
            view: string | null;
            smoking: boolean;
            totalRooms: number;
        })[];
        storefrontProfile: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            description: string | null;
            tagline: string | null;
            propertyId: string;
            coverImage: string | null;
            railwayDistanceKm: import("@prisma/client/runtime/library").Decimal | null;
            busStandDistanceKm: import("@prisma/client/runtime/library").Decimal | null;
            airportDistanceKm: import("@prisma/client/runtime/library").Decimal | null;
            arrivalInstructions: string | null;
            completenessScore: number;
        } | null;
        mediaAssets: {
            url: string;
            id: string;
            createdAt: Date;
            sortOrder: number;
            tag: string;
            propertyId: string;
            roomTypeId: string | null;
            caption: string | null;
            isCover: boolean;
        }[];
        hourlyStayConfigs: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            enabled: boolean;
            propertyId: string;
            packHours: number;
            checkInWindowStart: string;
            checkInWindowEnd: string;
            turnaroundBufferMin: number;
            tariffRate: import("@prisma/client/runtime/library").Decimal;
        }[];
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        businessId: string;
        slug: string;
        gstin: string | null;
        status: import(".prisma/client").$Enums.PropertyStatus;
        branchId: string | null;
        description: string | null;
        latitude: import("@prisma/client/runtime/library").Decimal | null;
        longitude: import("@prisma/client/runtime/library").Decimal | null;
        addressLine1: string;
        addressLine2: string | null;
        city: string;
        state: string;
        postalCode: string;
        starRating: number | null;
        locality: string | null;
        timeZone: string;
        checkInTime: string;
        checkOutTime: string;
        contactPhone: string | null;
        contactEmail: string | null;
        listedOnMarketplace: boolean;
        minGuestAge: number;
        petPolicy: string | null;
        coupleFriendly: boolean;
        localIdAllowed: boolean;
        houseRules: string | null;
    })[]>;
    propertyRooms(id: string): Promise<{
        id: string;
        businessId: string;
        name: string;
        roomTypes: {
            id: string;
            name: string;
            description: string;
            bedType: string;
            sizeSqft: number | null;
            baseOccupancy: number;
            maxAdults: number;
            maxOccupancy: number;
            basePrice: number;
            weekendRate: number;
            extraAdultCharge: number;
            ratePlans: {
                ratePlan: {
                    id: string;
                    name: string;
                    mealPlan: import(".prisma/client").$Enums.MealPlanCode;
                    adjustmentAmount: import("@prisma/client/runtime/library").Decimal | null;
                };
            }[];
            amenities: {
                amenity: {
                    name: string;
                };
            }[];
            mediaAssets: {
                url: string;
                tag: string;
                caption: string | null;
            }[];
        }[];
    } | null>;
    property(id: string): Promise<({
        business: {
            id: string;
            name: string;
            category: string | null;
        };
        amenities: ({
            amenity: {
                id: string;
                name: string;
                isActive: boolean;
                category: string;
                code: string;
                icon: string | null;
            };
        } & {
            propertyId: string;
            amenityId: string;
        })[];
        policies: {
            id: string;
            createdAt: Date;
            name: string;
            isActive: boolean;
            version: number;
            effectiveFrom: Date;
            propertyId: string;
            cancellation: import("@prisma/client/runtime/library").JsonValue;
            childPolicy: import("@prisma/client/runtime/library").JsonValue;
            extraBedPolicy: import("@prisma/client/runtime/library").JsonValue;
            paymentPolicy: import("@prisma/client/runtime/library").JsonValue;
            idRequirements: import("@prisma/client/runtime/library").JsonValue;
        }[];
        roomTypes: ({
            amenities: ({
                amenity: {
                    id: string;
                    name: string;
                    isActive: boolean;
                    category: string;
                    code: string;
                    icon: string | null;
                };
            } & {
                roomTypeId: string;
                amenityId: string;
            })[];
            ratePlans: ({
                ratePlan: {
                    id: string;
                    createdAt: Date;
                    updatedAt: Date;
                    name: string;
                    isActive: boolean;
                    propertyId: string;
                    mealPlan: import(".prisma/client").$Enums.MealPlanCode;
                    cancellationPolicyId: string;
                    refundable: boolean;
                    prepaymentRequired: boolean;
                    advancePercent: import("@prisma/client/runtime/library").Decimal;
                    channelVisibility: import(".prisma/client").$Enums.HotelChannelVisibility;
                    derivedFromRatePlanId: string | null;
                    adjustmentPercent: import("@prisma/client/runtime/library").Decimal | null;
                    adjustmentAmount: import("@prisma/client/runtime/library").Decimal | null;
                    minStayDefault: number;
                    maxStayDefault: number | null;
                };
            } & {
                roomTypeId: string;
                ratePlanId: string;
            })[];
            mediaAssets: {
                url: string;
                id: string;
                createdAt: Date;
                sortOrder: number;
                tag: string;
                propertyId: string;
                roomTypeId: string | null;
                caption: string | null;
                isCover: boolean;
            }[];
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            name: string;
            isActive: boolean;
            sort: number;
            description: string | null;
            propertyId: string;
            maxAdults: number;
            maxChildren: number;
            maxOccupancy: number;
            baseOccupancy: number;
            bedType: string;
            sizeSqft: number | null;
            view: string | null;
            smoking: boolean;
            totalRooms: number;
        })[];
        storefrontProfile: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            description: string | null;
            tagline: string | null;
            propertyId: string;
            coverImage: string | null;
            railwayDistanceKm: import("@prisma/client/runtime/library").Decimal | null;
            busStandDistanceKm: import("@prisma/client/runtime/library").Decimal | null;
            airportDistanceKm: import("@prisma/client/runtime/library").Decimal | null;
            arrivalInstructions: string | null;
            completenessScore: number;
        } | null;
        mediaAssets: {
            url: string;
            id: string;
            createdAt: Date;
            sortOrder: number;
            tag: string;
            propertyId: string;
            roomTypeId: string | null;
            caption: string | null;
            isCover: boolean;
        }[];
        hourlyStayConfigs: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            enabled: boolean;
            propertyId: string;
            packHours: number;
            checkInWindowStart: string;
            checkInWindowEnd: string;
            turnaroundBufferMin: number;
            tariffRate: import("@prisma/client/runtime/library").Decimal;
        }[];
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        businessId: string;
        slug: string;
        gstin: string | null;
        status: import(".prisma/client").$Enums.PropertyStatus;
        branchId: string | null;
        description: string | null;
        latitude: import("@prisma/client/runtime/library").Decimal | null;
        longitude: import("@prisma/client/runtime/library").Decimal | null;
        addressLine1: string;
        addressLine2: string | null;
        city: string;
        state: string;
        postalCode: string;
        starRating: number | null;
        locality: string | null;
        timeZone: string;
        checkInTime: string;
        checkOutTime: string;
        contactPhone: string | null;
        contactEmail: string | null;
        listedOnMarketplace: boolean;
        minGuestAge: number;
        petPolicy: string | null;
        coupleFriendly: boolean;
        localIdAllowed: boolean;
        houseRules: string | null;
    }) | null>;
    quote(propertyId: string, dto: CreateHotelQuoteDto): Promise<{
        currency: string;
        subtotal: string;
        promotionDiscount: string;
        couponDiscount: string;
        discountTotal: string;
        taxTotal: string;
        feeTotal: string;
        grandTotal: string;
        promotions: {
            id: string;
            name: string;
            discount: string;
        }[];
        coupon: string | null;
        nightly: {
            baseAndOccupancy: string;
            discount: string;
            taxableValue: string;
            taxRate: string;
            cessRate: string;
            tax: string;
            total: string;
            taxSlabId: string;
            key: string;
            date: string;
            roomTypeId: string;
            ratePlanId: string;
            basePrice: import("@prisma/client/runtime/library").Decimal.Value;
            extraAdultPrice: import("@prisma/client/runtime/library").Decimal.Value;
            extraChildPrice: import("@prisma/client/runtime/library").Decimal.Value;
            singleOccupancyPrice?: import("@prisma/client/runtime/library").Decimal.Value | null;
            adults: number;
            childAges: number[];
            baseOccupancy: number;
            childFreeAge: number;
        }[];
        quoteId: string;
        signature: string;
        expiresAt: Date;
        property: {
            id: string;
            name: string;
            timeZone: string;
        };
        policy: {
            id: string;
            createdAt: Date;
            name: string;
            isActive: boolean;
            version: number;
            effectiveFrom: Date;
            propertyId: string;
            cancellation: import("@prisma/client/runtime/library").JsonValue;
            childPolicy: import("@prisma/client/runtime/library").JsonValue;
            extraBedPolicy: import("@prisma/client/runtime/library").JsonValue;
            paymentPolicy: import("@prisma/client/runtime/library").JsonValue;
            idRequirements: import("@prisma/client/runtime/library").JsonValue;
        } | null;
        payment: {
            mode: string;
            advancePercent: string;
            advanceAmount: string;
            balanceAtHotel: string;
        };
    }>;
    verify(quoteId: string, dto: VerifyHotelQuoteDto): Promise<{
        valid: boolean;
        quoteId: string;
        expiresAt: Date;
        breakdown: import("@prisma/client/runtime/library").JsonValue;
    }>;
    book(propertyId: string, key: string | undefined, dto: PublicBookHotelDto): Promise<{
        rooms: ({
            assignment: ({
                room: {
                    roomType: {
                        id: string;
                        createdAt: Date;
                        updatedAt: Date;
                        name: string;
                        isActive: boolean;
                        sort: number;
                        description: string | null;
                        propertyId: string;
                        maxAdults: number;
                        maxChildren: number;
                        maxOccupancy: number;
                        baseOccupancy: number;
                        bedType: string;
                        sizeSqft: number | null;
                        view: string | null;
                        smoking: boolean;
                        totalRooms: number;
                    };
                } & {
                    number: string;
                    id: string;
                    createdAt: Date;
                    updatedAt: Date;
                    status: import(".prisma/client").$Enums.HotelRoomStatus;
                    propertyId: string;
                    roomTypeId: string;
                    floor: string | null;
                    housekeepingStatus: import(".prisma/client").$Enums.HousekeepingStatus;
                };
            } & {
                id: string;
                businessId: string;
                status: import(".prisma/client").$Enums.HotelRoomAssignmentStatus;
                propertyId: string;
                checkIn: Date;
                checkOut: Date;
                bookingId: string;
                bookingRoomId: string;
                roomId: string;
                assignedBy: string;
                assignedAt: Date;
                releasedAt: Date | null;
            }) | null;
        } & {
            id: string;
            businessId: string;
            roomTypeId: string;
            bookingId: string;
            ratePlanId: string;
            adults: number;
            childAges: import("@prisma/client/runtime/library").JsonValue;
            nightlyBreakdown: import("@prisma/client/runtime/library").JsonValue;
            assignedRoomId: string | null;
        })[];
        property: {
            id: string;
            name: string;
            city: string;
        };
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        businessId: string;
        status: import(".prisma/client").$Enums.HotelBookingStatus;
        version: number;
        channel: import(".prisma/client").$Enums.HotelBookingChannel;
        discountTotal: import("@prisma/client/runtime/library").Decimal;
        grandTotal: import("@prisma/client/runtime/library").Decimal;
        taxTotal: import("@prisma/client/runtime/library").Decimal;
        paymentMode: import(".prisma/client").$Enums.HotelPaymentMode;
        guestName: string;
        propertyId: string;
        customerUserId: string;
        holdId: string | null;
        quoteId: string;
        bookingNumber: string;
        checkIn: Date;
        checkOut: Date;
        nightsCount: number;
        guestEmail: string | null;
        guestPhone: string;
        arrivalTime: string | null;
        specialRequests: string | null;
        policySnapshot: import("@prisma/client/runtime/library").JsonValue;
        priceSnapshot: import("@prisma/client/runtime/library").JsonValue;
        roomTotal: import("@prisma/client/runtime/library").Decimal;
        feeTotal: import("@prisma/client/runtime/library").Decimal;
        paidAmount: import("@prisma/client/runtime/library").Decimal;
        balanceAmount: import("@prisma/client/runtime/library").Decimal;
        advanceAmount: import("@prisma/client/runtime/library").Decimal;
        paymentExpiresAt: Date | null;
        cancelledAt: Date | null;
    }>;
}
export declare class BusinessHotelPricingController {
    private readonly pricing;
    constructor(pricing: HotelPricingService);
    list(p: AuthPrincipal, propertyId: string): Promise<{
        promotions: {
            type: import(".prisma/client").$Enums.HotelPromotionType;
            value: import("@prisma/client/runtime/library").Decimal;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            name: string;
            businessId: string;
            status: import(".prisma/client").$Enums.HotelPromotionStatus;
            propertyId: string;
            roomTypeIds: string[];
            ratePlanIds: string[];
            stayFrom: Date;
            stayTo: Date;
            bookingFrom: Date;
            bookingTo: Date;
            minNights: number;
            earlyBirdDays: number | null;
            lastMinuteDays: number | null;
            platformFunded: boolean;
            stackable: boolean;
            priority: number;
        }[];
        taxSlabs: {
            taxRate: import("@prisma/client/runtime/library").Decimal;
            id: string;
            createdAt: Date;
            name: string;
            businessId: string;
            priceIncludesTax: boolean;
            effectiveFrom: Date;
            effectiveTo: Date | null;
            propertyId: string;
            minTariff: import("@prisma/client/runtime/library").Decimal;
            maxTariff: import("@prisma/client/runtime/library").Decimal | null;
            cessRate: import("@prisma/client/runtime/library").Decimal;
        }[];
    }>;
    promotion(p: AuthPrincipal, key: string, propertyId: string, dto: CreatePromotionDto): Promise<{
        type: import(".prisma/client").$Enums.HotelPromotionType;
        value: import("@prisma/client/runtime/library").Decimal;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        businessId: string;
        status: import(".prisma/client").$Enums.HotelPromotionStatus;
        propertyId: string;
        roomTypeIds: string[];
        ratePlanIds: string[];
        stayFrom: Date;
        stayTo: Date;
        bookingFrom: Date;
        bookingTo: Date;
        minNights: number;
        earlyBirdDays: number | null;
        lastMinuteDays: number | null;
        platformFunded: boolean;
        stackable: boolean;
        priority: number;
    }>;
    tax(p: AuthPrincipal, key: string, propertyId: string, dto: CreateTaxSlabDto): Promise<{
        taxRate: import("@prisma/client/runtime/library").Decimal;
        id: string;
        createdAt: Date;
        name: string;
        businessId: string;
        priceIncludesTax: boolean;
        effectiveFrom: Date;
        effectiveTo: Date | null;
        propertyId: string;
        minTariff: import("@prisma/client/runtime/library").Decimal;
        maxTariff: import("@prisma/client/runtime/library").Decimal | null;
        cessRate: import("@prisma/client/runtime/library").Decimal;
    }>;
}
