import { HotelBookingStatus } from '@prisma/client';
export declare class CreateHotelHoldDto {
    quoteId: string;
    signature: string;
}
export declare class ConfirmHotelBookingDto {
    guestName: string;
    guestPhone: string;
    guestEmail?: string;
    arrivalTime?: string;
    specialRequests?: string;
}
export declare class UpdateHotelBookingStatusDto {
    status: HotelBookingStatus;
    reason?: string;
}
export declare class CreateBusinessHotelBookingDto {
    propertyId: string;
    roomTypeId: string;
    roomId?: string;
    guestName: string;
    guestPhone: string;
    guestEmail?: string;
    checkIn: string;
    checkOut: string;
    adults?: number;
    children?: number;
    totalAmount: number;
    advanceAmount?: number;
    paymentMode?: string;
    channel?: string;
    specialRequests?: string;
    autoCheckIn?: boolean;
}
