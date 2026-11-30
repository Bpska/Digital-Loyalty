import { HotelPromotionStatus, HotelPromotionType } from '@prisma/client';
export declare class QuoteRoomDto {
    roomTypeId: string;
    ratePlanId: string;
    count: number;
    adults: number;
    childAges: number[];
}
export declare class CreateHotelQuoteDto {
    checkIn: string;
    checkOut: string;
    rooms: QuoteRoomDto[];
    couponCode?: string;
}
export declare class VerifyHotelQuoteDto {
    signature: string;
}
export declare class CreatePromotionDto {
    name: string;
    type: HotelPromotionType;
    value: number;
    stayFrom: string;
    stayTo: string;
    bookingFrom: string;
    bookingTo: string;
    minNights?: number;
    earlyBirdDays?: number;
    lastMinuteDays?: number;
    roomTypeIds: string[];
    ratePlanIds: string[];
    platformFunded?: boolean;
    stackable?: boolean;
    priority?: number;
    status?: HotelPromotionStatus;
}
export declare class CreateTaxSlabDto {
    name: string;
    minTariff: number;
    maxTariff?: number;
    taxRate: number;
    cessRate?: number;
    priceIncludesTax?: boolean;
    effectiveFrom: string;
    effectiveTo?: string;
}
export declare class PublicBookHotelDto {
    guestName: string;
    guestPhone: string;
    guestEmail?: string;
    checkIn: string;
    checkOut: string;
    roomTypeId?: string;
    ratePlanId?: string;
    adults?: number;
    tariff?: number;
    specialRequests?: string;
}
