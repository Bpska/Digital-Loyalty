import { HotelFolioChargeType, HotelHousekeepingPriority, HotelHousekeepingTaskStatus, PaymentMethod } from '@prisma/client';
declare class RoomAssignmentDto {
    bookingRoomId: string;
    roomId: string;
}
export declare class AssignHotelRoomsDto {
    assignments: RoomAssignmentDto[];
    reason?: string;
}
export declare class CheckInHotelDto {
    identityVerified: boolean;
    guestNotes?: string;
}
export declare class AddFolioChargeDto {
    type: HotelFolioChargeType;
    description: string;
    quantity: number;
    unitPrice: number;
    taxAmount?: number;
}
export declare class AddFolioPaymentDto {
    method: PaymentMethod;
    amount: number;
    reference?: string;
}
export declare class UpdateHousekeepingTaskDto {
    status: HotelHousekeepingTaskStatus;
    priority?: HotelHousekeepingPriority;
    notes?: string;
}
export declare class CreateHousekeepingTaskDto {
    propertyId: string;
    roomId: string;
    bookingId?: string;
    priority?: HotelHousekeepingPriority;
    taskType?: string;
    notes?: string;
    assignedTo?: string;
}
export {};
