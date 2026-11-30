import { OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateSalonBookingDto, CreateSalonLoyaltyCouponDto, CreateSalonLoyaltyMemberDto, CreateSalonPaymentDto, CreateSalonServiceDto, CreateSalonStaffDto, RecordSalonSalaryPaymentDto, SaveSalonAttendanceDto, UpdateSalonServiceDto, UpdateSalonStaffDto } from './salon.dto';
export declare class SalonService implements OnModuleInit {
    private readonly prisma;
    private readonly logger;
    private readonly defaultBusinessId;
    constructor(prisma: PrismaService);
    onModuleInit(): Promise<void>;
    createCustomerNotification(params: {
        customerPhone: string;
        businessId?: string;
        businessName?: string;
        bookingId?: string;
        bookingNumber?: string;
        title: string;
        message: string;
        type: string;
        status: string;
    }): Promise<void>;
    listCustomerNotifications(phone?: string): Promise<any[]>;
    markNotificationRead(id: string): Promise<{
        success: boolean;
        id: string;
    }>;
    listActiveCustomerBookings(phone?: string): Promise<any[]>;
    listSalonDirectory(): Promise<{
        id: any;
        name: any;
        category: string;
        genderTarget: string;
        area: string;
        city: any;
        address: string;
        phone: any;
        rating: number;
        reviewsCount: number;
        distanceKm: number;
        openTiming: any;
        isOpen: any;
        coverUrl: any;
        tags: string[];
        offerBadge: any;
        loyaltyPerk: any;
    }[]>;
    listServices(businessId?: string, onlyAvailable?: boolean): Promise<any[]>;
    createService(dto: CreateSalonServiceDto): Promise<any>;
    updateService(id: string, dto: UpdateSalonServiceDto): Promise<any>;
    toggleServiceStatus(id: string): Promise<any>;
    deleteService(id: string): Promise<{
        success: boolean;
    }>;
    clearAllServices(businessId?: string): Promise<{
        success: boolean;
    }>;
    clearAllSalonData(businessId?: string): Promise<{
        success: boolean;
        message: string;
    }>;
    listStaff(businessId?: string): Promise<any[]>;
    createStaff(dto: CreateSalonStaffDto): Promise<any>;
    updateStaff(id: string, dto: UpdateSalonStaffDto): Promise<any>;
    deleteStaff(id: string): Promise<{
        success: boolean;
    }>;
    getStaffAttendance(businessId: string | undefined, monthKey: string): Promise<Record<string, Record<string, string>>>;
    saveStaffAttendance(dto: SaveSalonAttendanceDto): Promise<{
        success: boolean;
        staffId: string;
        monthKey: string;
    }>;
    recordSalaryPayment(dto: RecordSalonSalaryPaymentDto): Promise<any>;
    listSalaryPayments(businessId?: string, staffId?: string): Promise<any[]>;
    createBooking(dto: CreateSalonBookingDto): Promise<any>;
    listBookings(businessId?: string, phone?: string): Promise<any[]>;
    getBookingById(id: string): Promise<any>;
    updateBookingStatus(id: string, status: string): Promise<any>;
    recordPayment(dto: CreateSalonPaymentDto): Promise<any>;
    listPayments(businessId?: string): Promise<any[]>;
    listLoyaltyMembers(businessId?: string): Promise<any[]>;
    createLoyaltyMember(dto: CreateSalonLoyaltyMemberDto): Promise<any>;
    listLoyaltyCoupons(businessId?: string): Promise<any[]>;
    createLoyaltyCoupon(dto: CreateSalonLoyaltyCouponDto): Promise<any>;
}
