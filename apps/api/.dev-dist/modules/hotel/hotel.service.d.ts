import { Prisma } from '@prisma/client';
import { TenantPrismaService } from '../../database/tenant-prisma.service';
import type { CreatePolicyDto, CreatePropertyDto, CreateRatePlanDto, CreateRoomDto, CreateRoomTypeDto, SetAmenitiesDto, UpdatePropertyDto, UpdateRatePlanDto, UpdateRoomDto, UpdateRoomTypeDto } from './dto/hotel.dto';
export declare class HotelService {
    private readonly db;
    constructor(db: TenantPrismaService);
    amenities(businessId: string): Promise<{
        id: string;
        name: string;
        isActive: boolean;
        category: string;
        code: string;
        icon: string | null;
    }[]>;
    list(businessId: string): Promise<({
        media: {
            id: string;
            createdAt: Date;
            sort: number;
            kind: import(".prisma/client").$Enums.PropertyMediaKind;
            key: string;
            propertyId: string;
            roomTypeId: string | null;
            caption: string | null;
        }[];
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
            media: {
                id: string;
                createdAt: Date;
                sort: number;
                kind: import(".prisma/client").$Enums.PropertyMediaKind;
                key: string;
                propertyId: string;
                roomTypeId: string | null;
                caption: string | null;
            }[];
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
            rooms: ({
                assignments: {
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
                }[];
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
        rooms: ({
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
            assignments: {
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
            }[];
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
        })[];
        ratePlans: ({
            roomTypes: {
                roomTypeId: string;
                ratePlanId: string;
            }[];
        } & {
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
    get(businessId: string, id: string): Promise<{
        media: {
            id: string;
            createdAt: Date;
            sort: number;
            kind: import(".prisma/client").$Enums.PropertyMediaKind;
            key: string;
            propertyId: string;
            roomTypeId: string | null;
            caption: string | null;
        }[];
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
            media: {
                id: string;
                createdAt: Date;
                sort: number;
                kind: import(".prisma/client").$Enums.PropertyMediaKind;
                key: string;
                propertyId: string;
                roomTypeId: string | null;
                caption: string | null;
            }[];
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
            rooms: ({
                assignments: {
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
                }[];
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
        rooms: ({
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
            assignments: {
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
            }[];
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
        })[];
        ratePlans: ({
            roomTypes: {
                roomTypeId: string;
                ratePlanId: string;
            }[];
        } & {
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
    }>;
    createProperty(businessId: string, actorId: string, key: string, dto: CreatePropertyDto): Promise<{
        media: {
            id: string;
            createdAt: Date;
            sort: number;
            kind: import(".prisma/client").$Enums.PropertyMediaKind;
            key: string;
            propertyId: string;
            roomTypeId: string | null;
            caption: string | null;
        }[];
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
            media: {
                id: string;
                createdAt: Date;
                sort: number;
                kind: import(".prisma/client").$Enums.PropertyMediaKind;
                key: string;
                propertyId: string;
                roomTypeId: string | null;
                caption: string | null;
            }[];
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
            rooms: ({
                assignments: {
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
                }[];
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
        rooms: ({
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
            assignments: {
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
            }[];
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
        })[];
        ratePlans: ({
            roomTypes: {
                roomTypeId: string;
                ratePlanId: string;
            }[];
        } & {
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
    }>;
    updateProperty(businessId: string, actorId: string, key: string, id: string, dto: UpdatePropertyDto): Promise<{
        media: {
            id: string;
            createdAt: Date;
            sort: number;
            kind: import(".prisma/client").$Enums.PropertyMediaKind;
            key: string;
            propertyId: string;
            roomTypeId: string | null;
            caption: string | null;
        }[];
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
            media: {
                id: string;
                createdAt: Date;
                sort: number;
                kind: import(".prisma/client").$Enums.PropertyMediaKind;
                key: string;
                propertyId: string;
                roomTypeId: string | null;
                caption: string | null;
            }[];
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
            rooms: ({
                assignments: {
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
                }[];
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
        rooms: ({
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
            assignments: {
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
            }[];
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
        })[];
        ratePlans: ({
            roomTypes: {
                roomTypeId: string;
                ratePlanId: string;
            }[];
        } & {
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
    }>;
    setAmenities(businessId: string, actorId: string, key: string, id: string, dto: SetAmenitiesDto): Promise<{
        media: {
            id: string;
            createdAt: Date;
            sort: number;
            kind: import(".prisma/client").$Enums.PropertyMediaKind;
            key: string;
            propertyId: string;
            roomTypeId: string | null;
            caption: string | null;
        }[];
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
            media: {
                id: string;
                createdAt: Date;
                sort: number;
                kind: import(".prisma/client").$Enums.PropertyMediaKind;
                key: string;
                propertyId: string;
                roomTypeId: string | null;
                caption: string | null;
            }[];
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
            rooms: ({
                assignments: {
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
                }[];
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
        rooms: ({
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
            assignments: {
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
            }[];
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
        })[];
        ratePlans: ({
            roomTypes: {
                roomTypeId: string;
                ratePlanId: string;
            }[];
        } & {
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
    }>;
    createPolicy(businessId: string, actorId: string, key: string, id: string, dto: CreatePolicyDto): Promise<{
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
    }>;
    createRoomType(businessId: string, actorId: string, key: string, propertyId: string, dto: CreateRoomTypeDto): Promise<{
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
        rooms: {
            number: string;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import(".prisma/client").$Enums.HotelRoomStatus;
            propertyId: string;
            roomTypeId: string;
            floor: string | null;
            housekeepingStatus: import(".prisma/client").$Enums.HousekeepingStatus;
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
    }>;
    updateRoomType(businessId: string, actorId: string, key: string, id: string, dto: UpdateRoomTypeDto): Promise<{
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
        rooms: {
            number: string;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import(".prisma/client").$Enums.HotelRoomStatus;
            propertyId: string;
            roomTypeId: string;
            floor: string | null;
            housekeepingStatus: import(".prisma/client").$Enums.HousekeepingStatus;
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
    }>;
    createRoom(businessId: string, actorId: string, key: string, propertyId: string, dto: CreateRoomDto): Promise<{
        number: string;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: import(".prisma/client").$Enums.HotelRoomStatus;
        propertyId: string;
        roomTypeId: string;
        floor: string | null;
        housekeepingStatus: import(".prisma/client").$Enums.HousekeepingStatus;
    }>;
    updateRoom(businessId: string, actorId: string, key: string, id: string, dto: UpdateRoomDto): Promise<{
        number: string;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: import(".prisma/client").$Enums.HotelRoomStatus;
        propertyId: string;
        roomTypeId: string;
        floor: string | null;
        housekeepingStatus: import(".prisma/client").$Enums.HousekeepingStatus;
    }>;
    deleteRoom(businessId: string, id: string): Promise<{
        number: string;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: import(".prisma/client").$Enums.HotelRoomStatus;
        propertyId: string;
        roomTypeId: string;
        floor: string | null;
        housekeepingStatus: import(".prisma/client").$Enums.HousekeepingStatus;
    }>;
    deleteRoomType(businessId: string, id: string): Promise<{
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
    }>;
    createRatePlan(businessId: string, actorId: string, key: string, propertyId: string, dto: CreateRatePlanDto): Promise<{
        roomTypes: {
            roomTypeId: string;
            ratePlanId: string;
        }[];
    } & {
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
    }>;
    updateRatePlan(businessId: string, actorId: string, key: string, id: string, dto: UpdateRatePlanDto): Promise<{
        roomTypes: {
            roomTypeId: string;
            ratePlanId: string;
        }[];
    } & {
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
    }>;
    private property;
    private occupancy;
    private validateRatePlan;
    private notFound;
    private mutate;
}
