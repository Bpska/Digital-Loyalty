import type { AuthPrincipal } from '../../common/http/request-context';
import { CreatePolicyDto, CreatePropertyDto, CreateRatePlanDto, CreateRoomDto, CreateRoomTypeDto, SetAmenitiesDto, UpdatePropertyDto, UpdateRatePlanDto, UpdateRoomDto, UpdateRoomTypeDto } from './dto/hotel.dto';
import { HotelService } from './hotel.service';
export declare class HotelController {
    private readonly hotel;
    constructor(hotel: HotelService);
    amenities(p: AuthPrincipal): Promise<{
        id: string;
        name: string;
        isActive: boolean;
        category: string;
        code: string;
        icon: string | null;
    }[]>;
    list(p: AuthPrincipal): Promise<({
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
            cancellation: import("@prisma/client/runtime/library").JsonValue;
            childPolicy: import("@prisma/client/runtime/library").JsonValue;
            extraBedPolicy: import("@prisma/client/runtime/library").JsonValue;
            paymentPolicy: import("@prisma/client/runtime/library").JsonValue;
            idRequirements: import("@prisma/client/runtime/library").JsonValue;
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
            advancePercent: import("@prisma/client/runtime/library").Decimal;
            channelVisibility: import(".prisma/client").$Enums.HotelChannelVisibility;
            derivedFromRatePlanId: string | null;
            adjustmentPercent: import("@prisma/client/runtime/library").Decimal | null;
            adjustmentAmount: import("@prisma/client/runtime/library").Decimal | null;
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
    get(p: AuthPrincipal, id: string): Promise<{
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
            cancellation: import("@prisma/client/runtime/library").JsonValue;
            childPolicy: import("@prisma/client/runtime/library").JsonValue;
            extraBedPolicy: import("@prisma/client/runtime/library").JsonValue;
            paymentPolicy: import("@prisma/client/runtime/library").JsonValue;
            idRequirements: import("@prisma/client/runtime/library").JsonValue;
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
            advancePercent: import("@prisma/client/runtime/library").Decimal;
            channelVisibility: import(".prisma/client").$Enums.HotelChannelVisibility;
            derivedFromRatePlanId: string | null;
            adjustmentPercent: import("@prisma/client/runtime/library").Decimal | null;
            adjustmentAmount: import("@prisma/client/runtime/library").Decimal | null;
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
    }>;
    create(p: AuthPrincipal, key: string, dto: CreatePropertyDto): Promise<{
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
            cancellation: import("@prisma/client/runtime/library").JsonValue;
            childPolicy: import("@prisma/client/runtime/library").JsonValue;
            extraBedPolicy: import("@prisma/client/runtime/library").JsonValue;
            paymentPolicy: import("@prisma/client/runtime/library").JsonValue;
            idRequirements: import("@prisma/client/runtime/library").JsonValue;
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
            advancePercent: import("@prisma/client/runtime/library").Decimal;
            channelVisibility: import(".prisma/client").$Enums.HotelChannelVisibility;
            derivedFromRatePlanId: string | null;
            adjustmentPercent: import("@prisma/client/runtime/library").Decimal | null;
            adjustmentAmount: import("@prisma/client/runtime/library").Decimal | null;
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
    }>;
    update(p: AuthPrincipal, key: string, id: string, dto: UpdatePropertyDto): Promise<{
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
            cancellation: import("@prisma/client/runtime/library").JsonValue;
            childPolicy: import("@prisma/client/runtime/library").JsonValue;
            extraBedPolicy: import("@prisma/client/runtime/library").JsonValue;
            paymentPolicy: import("@prisma/client/runtime/library").JsonValue;
            idRequirements: import("@prisma/client/runtime/library").JsonValue;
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
            advancePercent: import("@prisma/client/runtime/library").Decimal;
            channelVisibility: import(".prisma/client").$Enums.HotelChannelVisibility;
            derivedFromRatePlanId: string | null;
            adjustmentPercent: import("@prisma/client/runtime/library").Decimal | null;
            adjustmentAmount: import("@prisma/client/runtime/library").Decimal | null;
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
    }>;
    setAmenities(p: AuthPrincipal, key: string, id: string, dto: SetAmenitiesDto): Promise<{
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
            cancellation: import("@prisma/client/runtime/library").JsonValue;
            childPolicy: import("@prisma/client/runtime/library").JsonValue;
            extraBedPolicy: import("@prisma/client/runtime/library").JsonValue;
            paymentPolicy: import("@prisma/client/runtime/library").JsonValue;
            idRequirements: import("@prisma/client/runtime/library").JsonValue;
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
            advancePercent: import("@prisma/client/runtime/library").Decimal;
            channelVisibility: import(".prisma/client").$Enums.HotelChannelVisibility;
            derivedFromRatePlanId: string | null;
            adjustmentPercent: import("@prisma/client/runtime/library").Decimal | null;
            adjustmentAmount: import("@prisma/client/runtime/library").Decimal | null;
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
    }>;
    policy(p: AuthPrincipal, key: string, id: string, dto: CreatePolicyDto): Promise<{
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
    }>;
    roomType(p: AuthPrincipal, key: string, id: string, dto: CreateRoomTypeDto): Promise<{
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
    updateRoomType(p: AuthPrincipal, key: string, id: string, dto: UpdateRoomTypeDto): Promise<{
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
    deleteRoomType(p: AuthPrincipal, id: string): Promise<{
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
    room(p: AuthPrincipal, key: string, id: string, dto: CreateRoomDto): Promise<{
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
    updateRoom(p: AuthPrincipal, key: string, id: string, dto: UpdateRoomDto): Promise<{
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
    deleteRoom(p: AuthPrincipal, id: string): Promise<{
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
    ratePlan(p: AuthPrincipal, key: string, id: string, dto: CreateRatePlanDto): Promise<{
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
        advancePercent: import("@prisma/client/runtime/library").Decimal;
        channelVisibility: import(".prisma/client").$Enums.HotelChannelVisibility;
        derivedFromRatePlanId: string | null;
        adjustmentPercent: import("@prisma/client/runtime/library").Decimal | null;
        adjustmentAmount: import("@prisma/client/runtime/library").Decimal | null;
        minStayDefault: number;
        maxStayDefault: number | null;
    }>;
    updateRatePlan(p: AuthPrincipal, key: string, id: string, dto: UpdateRatePlanDto): Promise<{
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
        advancePercent: import("@prisma/client/runtime/library").Decimal;
        channelVisibility: import(".prisma/client").$Enums.HotelChannelVisibility;
        derivedFromRatePlanId: string | null;
        adjustmentPercent: import("@prisma/client/runtime/library").Decimal | null;
        adjustmentAmount: import("@prisma/client/runtime/library").Decimal | null;
        minStayDefault: number;
        maxStayDefault: number | null;
    }>;
}
