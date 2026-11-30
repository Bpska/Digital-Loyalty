import { HotelChannelVisibility, HotelRoomStatus, HousekeepingStatus, MealPlanCode, PropertyStatus } from '@prisma/client';
export declare class CreatePropertyDto {
    name: string;
    slug: string;
    branchId?: string;
    starRating?: number;
    description?: string;
    addressLine1: string;
    addressLine2?: string;
    city: string;
    locality?: string;
    state: string;
    postalCode: string;
    latitude?: number;
    longitude?: number;
    timeZone?: string;
    checkInTime?: string;
    checkOutTime?: string;
    contactPhone?: string;
    contactEmail?: string;
    gstin?: string;
    minGuestAge?: number;
    petPolicy?: string;
    coupleFriendly?: boolean;
    localIdAllowed?: boolean;
    houseRules?: string;
}
declare const UpdatePropertyDto_base: import("@nestjs/common").Type<Partial<CreatePropertyDto>>;
export declare class UpdatePropertyDto extends UpdatePropertyDto_base {
    status?: PropertyStatus;
    listedOnMarketplace?: boolean;
}
export declare class SetAmenitiesDto {
    amenityIds: string[];
}
export declare class CreatePolicyDto {
    name: string;
    cancellation: Record<string, unknown>;
    childPolicy: Record<string, unknown>;
    extraBedPolicy: Record<string, unknown>;
    paymentPolicy: Record<string, unknown>;
    idRequirements: Record<string, unknown>;
}
export declare class CreateRoomTypeDto {
    name: string;
    description?: string;
    maxAdults: number;
    maxChildren?: number;
    maxOccupancy: number;
    baseOccupancy?: number;
    bedType: string;
    sizeSqft?: number;
    view?: string;
    smoking?: boolean;
    sort?: number;
    amenityIds?: string[];
}
declare const UpdateRoomTypeDto_base: import("@nestjs/common").Type<Partial<CreateRoomTypeDto>>;
export declare class UpdateRoomTypeDto extends UpdateRoomTypeDto_base {
    isActive?: boolean;
}
export declare class CreateRoomDto {
    roomTypeId: string;
    number: string;
    floor?: string;
}
export declare class UpdateRoomDto {
    number?: string;
    roomTypeId?: string;
    status?: HotelRoomStatus;
    housekeepingStatus?: HousekeepingStatus;
    floor?: string;
}
export declare class CreateRatePlanDto {
    name: string;
    mealPlan: MealPlanCode;
    cancellationPolicyId: string;
    refundable?: boolean;
    prepaymentRequired?: boolean;
    advancePercent?: number;
    channelVisibility?: HotelChannelVisibility;
    derivedFromRatePlanId?: string;
    adjustmentPercent?: number;
    adjustmentAmount?: number;
    minStayDefault?: number;
    maxStayDefault?: number;
    roomTypeIds: string[];
}
declare const UpdateRatePlanDto_base: import("@nestjs/common").Type<Partial<CreateRatePlanDto>>;
export declare class UpdateRatePlanDto extends UpdateRatePlanDto_base {
    isActive?: boolean;
}
export {};
