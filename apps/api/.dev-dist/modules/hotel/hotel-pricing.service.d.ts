import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';
import type { Environment } from '../../config/environment';
import { PrismaService } from '../../database/prisma.service';
import { TenantPrismaService } from '../../database/tenant-prisma.service';
import type { CreateHotelQuoteDto, CreatePromotionDto, CreateTaxSlabDto, PublicBookHotelDto } from './dto/hotel-pricing.dto';
import { RedisCacheService } from '../../infrastructure/redis/redis-cache.service';
export declare class HotelPricingService {
    private readonly prisma;
    private readonly tenants;
    private readonly config;
    private readonly cache;
    constructor(prisma: PrismaService, tenants: TenantPrismaService, config: ConfigService<Environment, true>, cache: RedisCacheService);
    publicProperties(): Promise<({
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
            cancellation: Prisma.JsonValue;
            childPolicy: Prisma.JsonValue;
            extraBedPolicy: Prisma.JsonValue;
            paymentPolicy: Prisma.JsonValue;
            idRequirements: Prisma.JsonValue;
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
                    advancePercent: Prisma.Decimal;
                    channelVisibility: import(".prisma/client").$Enums.HotelChannelVisibility;
                    derivedFromRatePlanId: string | null;
                    adjustmentPercent: Prisma.Decimal | null;
                    adjustmentAmount: Prisma.Decimal | null;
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
            railwayDistanceKm: Prisma.Decimal | null;
            busStandDistanceKm: Prisma.Decimal | null;
            airportDistanceKm: Prisma.Decimal | null;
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
            tariffRate: Prisma.Decimal;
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
        latitude: Prisma.Decimal | null;
        longitude: Prisma.Decimal | null;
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
    publicOffers(): Promise<({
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
    publicFlagships(): Promise<{
        propertyCount: number;
        id: string;
        name: string;
        brand: string;
        logo: string;
        subtitle: string;
        bannerColor: string;
        image: string;
    }[]>;
    publicPropertyRooms(id: string): Promise<{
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
                    adjustmentAmount: Prisma.Decimal | null;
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
    publicProperty(id: string): Promise<({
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
            cancellation: Prisma.JsonValue;
            childPolicy: Prisma.JsonValue;
            extraBedPolicy: Prisma.JsonValue;
            paymentPolicy: Prisma.JsonValue;
            idRequirements: Prisma.JsonValue;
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
                    advancePercent: Prisma.Decimal;
                    channelVisibility: import(".prisma/client").$Enums.HotelChannelVisibility;
                    derivedFromRatePlanId: string | null;
                    adjustmentPercent: Prisma.Decimal | null;
                    adjustmentAmount: Prisma.Decimal | null;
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
            railwayDistanceKm: Prisma.Decimal | null;
            busStandDistanceKm: Prisma.Decimal | null;
            airportDistanceKm: Prisma.Decimal | null;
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
            tariffRate: Prisma.Decimal;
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
        latitude: Prisma.Decimal | null;
        longitude: Prisma.Decimal | null;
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
    publicBook(propertyId: string, key: string | undefined, dto: PublicBookHotelDto): Promise<{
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
            childAges: Prisma.JsonValue;
            nightlyBreakdown: Prisma.JsonValue;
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
        discountTotal: Prisma.Decimal;
        grandTotal: Prisma.Decimal;
        taxTotal: Prisma.Decimal;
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
        policySnapshot: Prisma.JsonValue;
        priceSnapshot: Prisma.JsonValue;
        roomTotal: Prisma.Decimal;
        feeTotal: Prisma.Decimal;
        paidAmount: Prisma.Decimal;
        balanceAmount: Prisma.Decimal;
        advanceAmount: Prisma.Decimal;
        paymentExpiresAt: Date | null;
        cancelledAt: Date | null;
    }>;
    configuration(businessId: string, propertyId: string): Promise<{
        promotions: {
            type: import(".prisma/client").$Enums.HotelPromotionType;
            value: Prisma.Decimal;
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
            taxRate: Prisma.Decimal;
            id: string;
            createdAt: Date;
            name: string;
            businessId: string;
            priceIncludesTax: boolean;
            effectiveFrom: Date;
            effectiveTo: Date | null;
            propertyId: string;
            minTariff: Prisma.Decimal;
            maxTariff: Prisma.Decimal | null;
            cessRate: Prisma.Decimal;
        }[];
    }>;
    createPromotion(businessId: string, actorId: string, key: string, propertyId: string, dto: CreatePromotionDto): Promise<{
        type: import(".prisma/client").$Enums.HotelPromotionType;
        value: Prisma.Decimal;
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
    createTaxSlab(businessId: string, actorId: string, key: string, propertyId: string, dto: CreateTaxSlabDto): Promise<{
        taxRate: Prisma.Decimal;
        id: string;
        createdAt: Date;
        name: string;
        businessId: string;
        priceIncludesTax: boolean;
        effectiveFrom: Date;
        effectiveTo: Date | null;
        propertyId: string;
        minTariff: Prisma.Decimal;
        maxTariff: Prisma.Decimal | null;
        cessRate: Prisma.Decimal;
    }>;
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
            basePrice: Prisma.Decimal.Value;
            extraAdultPrice: Prisma.Decimal.Value;
            extraChildPrice: Prisma.Decimal.Value;
            singleOccupancyPrice?: Prisma.Decimal.Value | null;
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
            cancellation: Prisma.JsonValue;
            childPolicy: Prisma.JsonValue;
            extraBedPolicy: Prisma.JsonValue;
            paymentPolicy: Prisma.JsonValue;
            idRequirements: Prisma.JsonValue;
        } | null;
        payment: {
            mode: string;
            advancePercent: string;
            advanceAmount: string;
            balanceAtHotel: string;
        };
    }>;
    verify(id: string, signature: string): Promise<{
        valid: boolean;
        quoteId: string;
        expiresAt: Date;
        breakdown: Prisma.JsonValue;
    }>;
    private sign;
    private secret;
    private day;
    private invalid;
    private property;
    private mutate;
}
