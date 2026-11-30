import { CreateSalonBookingDto, CreateSalonLoyaltyCouponDto, CreateSalonLoyaltyMemberDto, CreateSalonPaymentDto, CreateSalonServiceDto, CreateSalonStaffDto, RecordSalonSalaryPaymentDto, SaveSalonAttendanceDto, UpdateSalonBookingStatusDto, UpdateSalonServiceDto, UpdateSalonStaffDto } from './salon.dto';
import { SalonService } from './salon.service';
export declare class SalonController {
    private readonly salonService;
    constructor(salonService: SalonService);
    getSalonDirectory(): Promise<{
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
    listCustomerServices(businessId?: string): Promise<any[]>;
    listBusinessServices(businessId?: string): Promise<any[]>;
    createService(dto: CreateSalonServiceDto): Promise<any>;
    clearAllSalonData(businessId?: string): Promise<{
        success: boolean;
        message: string;
    }>;
    clearAllServices(businessId?: string): Promise<{
        success: boolean;
    }>;
    deleteService(id: string): Promise<{
        success: boolean;
    }>;
    updateService(id: string, dto: UpdateSalonServiceDto): Promise<any>;
    toggleServiceStatus(id: string): Promise<any>;
    listStaff(businessId?: string): Promise<any[]>;
    listCustomerStaff(businessId?: string): Promise<any[]>;
    createStaff(dto: CreateSalonStaffDto): Promise<any>;
    updateStaff(id: string, dto: UpdateSalonStaffDto): Promise<any>;
    deleteStaff(id: string): Promise<{
        success: boolean;
    }>;
    getAttendance(monthKey: string, businessId?: string): Promise<Record<string, Record<string, string>>>;
    saveAttendance(dto: SaveSalonAttendanceDto): Promise<{
        success: boolean;
        staffId: string;
        monthKey: string;
    }>;
    listSalaries(businessId?: string, staffId?: string): Promise<any[]>;
    recordSalaryPayment(dto: RecordSalonSalaryPaymentDto): Promise<any>;
    createCustomerBooking(dto: CreateSalonBookingDto): Promise<any>;
    listCustomerBookings(phone?: string, businessId?: string): Promise<any[]>;
    getCustomerBookingById(id: string): Promise<any>;
    listBusinessBookings(businessId?: string): Promise<any[]>;
    updateBookingStatus(id: string, dto: UpdateSalonBookingStatusDto): Promise<any>;
    listCustomerNotifications(phone?: string): Promise<any[]>;
    markCustomerNotificationRead(id: string): Promise<{
        success: boolean;
        id: string;
    }>;
    listActiveCustomerBookings(phone?: string): Promise<any[]>;
    listPayments(businessId?: string): Promise<any[]>;
    recordPayment(dto: CreateSalonPaymentDto): Promise<any>;
    listLoyaltyMembers(businessId?: string): Promise<any[]>;
    createLoyaltyMember(dto: CreateSalonLoyaltyMemberDto): Promise<any>;
    listLoyaltyCoupons(businessId?: string): Promise<any[]>;
    createLoyaltyCoupon(dto: CreateSalonLoyaltyCouponDto): Promise<any>;
}
