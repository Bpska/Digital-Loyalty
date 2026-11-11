import { Body, Controller, Delete, Get, NotFoundException, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/auth/public.decorator';
import {
  CreateSalonBookingDto,
  CreateSalonLoyaltyCouponDto,
  CreateSalonLoyaltyMemberDto,
  CreateSalonPaymentDto,
  CreateSalonServiceDto,
  CreateSalonStaffDto,
  RecordSalonSalaryPaymentDto,
  SaveSalonAttendanceDto,
  UpdateSalonBookingStatusDto,
  UpdateSalonServiceDto,
  UpdateSalonStaffDto,
} from './salon.dto';
import { SalonService } from './salon.service';

@ApiTags('salon')
@Controller()
export class SalonController {
  constructor(private readonly salonService: SalonService) {}

  // ── SALON DIRECTORY (REGISTERED BUSINESSES IN DB) ──

  @Public()
  @Get('customer/salon/directory')
  getSalonDirectory() {
    return this.salonService.listSalonDirectory();
  }

  // ── CUSTOMER & BUSINESS SERVICES CATALOG ──

  @Public()
  @Get('customer/salon/services')
  listCustomerServices(@Query('businessId') businessId?: string) {
    return this.salonService.listServices(businessId, true);
  }

  @Public()
  @Get('business/salon/services')
  listBusinessServices(@Query('businessId') businessId?: string) {
    return this.salonService.listServices(businessId, false);
  }

  @Public()
  @Post('business/salon/services')
  createService(@Body() dto: CreateSalonServiceDto) {
    return this.salonService.createService(dto);
  }

  @Public()
  @Delete('business/salon/all-data')
  clearAllSalonData(@Query('businessId') businessId?: string) {
    return this.salonService.clearAllSalonData(businessId);
  }

  @Public()
  @Delete('business/salon/services/all')
  clearAllServices(@Query('businessId') businessId?: string) {
    return this.salonService.clearAllServices(businessId);
  }

  @Public()
  @Delete('business/salon/services/:id')
  deleteService(@Param('id') id: string) {
    return this.salonService.deleteService(id);
  }

  @Public()
  @Patch('business/salon/services/:id')
  updateService(@Param('id') id: string, @Body() dto: UpdateSalonServiceDto) {
    return this.salonService.updateService(id, dto);
  }

  @Public()
  @Patch('business/salon/services/:id/toggle')
  toggleServiceStatus(@Param('id') id: string) {
    return this.salonService.toggleServiceStatus(id);
  }

  // ── STAFF MANAGEMENT ──

  @Public()
  @Get('business/salon/staff')
  listStaff(@Query('businessId') businessId?: string) {
    return this.salonService.listStaff(businessId);
  }

  @Public()
  @Get('customer/salon/staff')
  listCustomerStaff(@Query('businessId') businessId?: string) {
    return this.salonService.listStaff(businessId);
  }

  @Public()
  @Post('business/salon/staff')
  createStaff(@Body() dto: CreateSalonStaffDto) {
    return this.salonService.createStaff(dto);
  }

  @Public()
  @Patch('business/salon/staff/:id')
  updateStaff(@Param('id') id: string, @Body() dto: UpdateSalonStaffDto) {
    return this.salonService.updateStaff(id, dto);
  }

  @Public()
  @Delete('business/salon/staff/:id')
  deleteStaff(@Param('id') id: string) {
    return this.salonService.deleteStaff(id);
  }

  // ── ATTENDANCE & SALARY ──

  @Public()
  @Get('business/salon/attendance')
  getAttendance(
    @Query('monthKey') monthKey: string,
    @Query('businessId') businessId?: string,
  ) {
    const key = monthKey || new Date().toISOString().slice(0, 7);
    return this.salonService.getStaffAttendance(businessId, key);
  }

  @Public()
  @Post('business/salon/attendance')
  saveAttendance(@Body() dto: SaveSalonAttendanceDto) {
    return this.salonService.saveStaffAttendance(dto);
  }

  @Public()
  @Get('business/salon/salaries')
  listSalaries(
    @Query('businessId') businessId?: string,
    @Query('staffId') staffId?: string,
  ) {
    return this.salonService.listSalaryPayments(businessId, staffId);
  }

  @Public()
  @Post('business/salon/salaries')
  recordSalaryPayment(@Body() dto: RecordSalonSalaryPaymentDto) {
    return this.salonService.recordSalaryPayment(dto);
  }

  // ── BOOKINGS ──

  @Public()
  @Post('customer/salon/bookings')
  createCustomerBooking(@Body() dto: CreateSalonBookingDto) {
    return this.salonService.createBooking(dto);
  }

  @Public()
  @Get('customer/salon/bookings')
  listCustomerBookings(
    @Query('phone') phone?: string,
    @Query('businessId') businessId?: string,
  ) {
    return this.salonService.listBookings(businessId, phone);
  }

  @Public()
  @Get('customer/salon/bookings/:id')
  async getCustomerBookingById(@Param('id') id: string) {
    const booking = await this.salonService.getBookingById(id);
    if (!booking) {
      throw new NotFoundException(`Booking #${id} not found`);
    }
    return booking;
  }

  @Public()
  @Get('business/salon/bookings')
  listBusinessBookings(@Query('businessId') businessId?: string) {
    return this.salonService.listBookings(businessId);
  }

  @Public()
  @Patch('business/salon/bookings/:id/status')
  updateBookingStatus(
    @Param('id') id: string,
    @Body() dto: UpdateSalonBookingStatusDto,
  ) {
    return this.salonService.updateBookingStatus(id, dto.status);
  }

  // ── CUSTOMER NOTIFICATIONS & ACTIVE TRACKING ──

  @Public()
  @Get('customer/salon/notifications')
  listCustomerNotifications(@Query('phone') phone?: string) {
    return this.salonService.listCustomerNotifications(phone);
  }

  @Public()
  @Patch('customer/salon/notifications/:id/read')
  markCustomerNotificationRead(@Param('id') id: string) {
    return this.salonService.markNotificationRead(id);
  }

  @Public()
  @Get('customer/salon/bookings/active')
  listActiveCustomerBookings(@Query('phone') phone?: string) {
    return this.salonService.listActiveCustomerBookings(phone);
  }

  // ── PAYMENTS LEDGER ──

  @Public()
  @Get('business/salon/payments')
  listPayments(@Query('businessId') businessId?: string) {
    return this.salonService.listPayments(businessId);
  }

  @Public()
  @Post('business/salon/payments')
  recordPayment(@Body() dto: CreateSalonPaymentDto) {
    return this.salonService.recordPayment(dto);
  }

  // ── LOYALTY ──

  @Public()
  @Get('business/salon/loyalty/members')
  listLoyaltyMembers(@Query('businessId') businessId?: string) {
    return this.salonService.listLoyaltyMembers(businessId);
  }

  @Public()
  @Post('business/salon/loyalty/members')
  createLoyaltyMember(@Body() dto: CreateSalonLoyaltyMemberDto) {
    return this.salonService.createLoyaltyMember(dto);
  }

  @Public()
  @Get('business/salon/loyalty/coupons')
  listLoyaltyCoupons(@Query('businessId') businessId?: string) {
    return this.salonService.listLoyaltyCoupons(businessId);
  }

  @Public()
  @Post('business/salon/loyalty/coupons')
  createLoyaltyCoupon(@Body() dto: CreateSalonLoyaltyCouponDto) {
    return this.salonService.createLoyaltyCoupon(dto);
  }
}
