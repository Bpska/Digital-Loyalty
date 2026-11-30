export declare class CreateSalonBookingDto {
    businessId?: string;
    customerName: string;
    customerPhone: string;
    serviceId?: string;
    serviceName: string;
    serviceCategory?: string;
    durationMinutes?: number;
    amount: number;
    bookingDate: string;
    bookingTime: string;
    staffId?: string;
    staffName?: string;
    paymentMethod?: string;
    notes?: string;
}
export declare class UpdateSalonBookingStatusDto {
    status: string;
}
export declare class CreateSalonServiceDto {
    id?: string;
    businessId?: string;
    name: string;
    category?: string;
    gender?: string;
    durationMinutes?: number;
    price: number;
    offerPrice?: number | null;
    description?: string;
    status?: string;
    includedItems?: string[];
    popularityBadge?: string | null;
}
export declare class UpdateSalonServiceDto {
    name?: string;
    category?: string;
    gender?: string;
    durationMinutes?: number;
    price?: number;
    offerPrice?: number | null;
    description?: string;
    status?: string;
    includedItems?: string[];
    popularityBadge?: string | null;
    createdAt?: string;
    updatedAt?: string;
}
export declare class CreateSalonStaffDto {
    id?: string;
    businessId?: string;
    name: string;
    gender?: string;
    age?: number;
    phone: string;
    role: string;
    baseSalary: number;
    joiningDate: string;
    status?: string;
    specialties?: string[];
    createdAt?: string;
    updatedAt?: string;
}
export declare class UpdateSalonStaffDto {
    name?: string;
    gender?: string;
    age?: number;
    phone?: string;
    role?: string;
    baseSalary?: number;
    joiningDate?: string;
    status?: string;
    specialties?: string[];
}
export declare class SaveSalonAttendanceDto {
    businessId?: string;
    staffId: string;
    monthKey: string;
    daysData: Record<string, string>;
}
export declare class RecordSalonSalaryPaymentDto {
    businessId?: string;
    staffId: string;
    monthKey: string;
    paidAmount: number;
    paymentMethod?: string;
    notes?: string;
}
export declare class CreateSalonPaymentDto {
    businessId?: string;
    bookingId?: string;
    bookingNumber?: string;
    customerName: string;
    customerPhone?: string;
    serviceName: string;
    serviceCategory?: string;
    staffName?: string;
    amount: number;
    paymentMethod: string;
    transactionRef?: string;
    notes?: string;
}
export declare class CreateSalonLoyaltyMemberDto {
    businessId?: string;
    customerName: string;
    phone: string;
    email?: string;
    tier?: string;
    pointsBalance?: number;
}
export declare class CreateSalonLoyaltyCouponDto {
    businessId?: string;
    code: string;
    discountType: string;
    discountValue: number;
    minSpend?: number;
    maxDiscount?: number;
    validTill: string;
    description?: string;
}
