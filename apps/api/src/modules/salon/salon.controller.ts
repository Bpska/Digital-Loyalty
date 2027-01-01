import { Body, Controller, Delete, Get, NotFoundException, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/auth/public.decorator';
import { CurrentPrincipal } from '../../common/auth/current-principal.decorator';
import type { AuthPrincipal } from '../../common/http/request-context';
import {
  UploadSalonServiceMediaDto,
  CheckoutSalonBookingDto,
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
  UpdateSalonSlotSettingsDto,
  UpdateSalonStaffDto,
} from './salon.dto';
import { SalonService } from './salon.service';
import { BusinessWeeklyReportService } from '../reports/business-weekly-report.service';
import { RequirePermission } from '../../common/auth/require-permission.decorator';
import { roleHasPermission } from '../../common/auth/permissions';
import type { MembershipRole } from '@prisma/client';

@ApiTags('salon')
@Controller()
export class SalonController {
  constructor(private readonly salonService: SalonService, private readonly weeklyReports: BusinessWeeklyReportService) {}

  @Get('business/salon/weekly-report')
  @RequirePermission('settings:manage')
  weeklyReport(@CurrentPrincipal() p: AuthPrincipal, @Query('date') date?: string) {
    return this.weeklyReports.get(p.businessId!, 'SALON', date);
  }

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

  @Get('business/salon/services')
  listBusinessServices(@CurrentPrincipal() p: AuthPrincipal) {
    return this.salonService.listServices(p.businessId!, false);
  }

  @Post('business/salon/services')
  createService(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: CreateSalonServiceDto) {
    return this.salonService.createService({ ...dto, businessId: p.businessId! });
  }

  @RequirePermission('settings:manage')
  @Delete('business/salon/all-data')
  clearAllSalonData(@CurrentPrincipal() p: AuthPrincipal) {
    return this.salonService.clearAllSalonData(p.businessId!);
  }

  @RequirePermission('settings:manage')
  @Delete('business/salon/services/all')
  clearAllServices(@CurrentPrincipal() p: AuthPrincipal) {
    return this.salonService.clearAllServices(p.businessId!);
  }

  @Post('business/salon/services/media/upload')
  uploadServiceMedia(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: UploadSalonServiceMediaDto) {
    return this.salonService.uploadServiceMedia(p.businessId!, dto.dataUrl, dto.fileName);
  }

  @Delete('business/salon/services/:id')
  deleteService(@CurrentPrincipal() p: AuthPrincipal, @Param('id') id: string) {
    return this.salonService.deleteService(id, p.businessId!);
  }

  @Patch('business/salon/services/:id')
  updateService(@CurrentPrincipal() p: AuthPrincipal, @Param('id') id: string, @Body() dto: UpdateSalonServiceDto) {
    return this.salonService.updateService(id, dto, p.businessId!);
  }

  @Patch('business/salon/services/:id/toggle')
  toggleServiceStatus(@CurrentPrincipal() p: AuthPrincipal, @Param('id') id: string) {
    return this.salonService.toggleServiceStatus(id, p.businessId!);
  }

  // ── STAFF MANAGEMENT ──

  @RequirePermission('orders:read')
  @Get(['business/salon/staff', 'business/workforce/staff'])
  async listStaff(@CurrentPrincipal() p: AuthPrincipal) {
    const staff = await this.salonService.listStaff(p.businessId!);
    // Custom staff panels are checked by StaffPanelGuard. Without one, pay and phone need manager access.
    if (p.staffPanel || p.platformRole === 'SUPER_ADMIN' || roleHasPermission(p.membershipRole as MembershipRole, 'reports:view')) return staff;
    return staff.map(member => ({ ...member, phone: '', baseSalary: 0 }));
  }

  @Public()
  @Get('customer/salon/staff')
  async listCustomerStaff(@Query('businessId') businessId?: string) {
    // Customers choose a stylist; pay and contact details stay with the business.
    const staff = await this.salonService.listStaff(businessId);
    return staff.map(({ id, businessId: owner, name, gender, role, status, specialties }) => ({ id, businessId: owner, name, gender, role, status, specialties }));
  }

  @RequirePermission('reports:view')
  @Post(['business/salon/staff', 'business/workforce/staff'])
  createStaff(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: CreateSalonStaffDto) {
    return this.salonService.createStaff({ ...dto, businessId: p.businessId! });
  }

  @RequirePermission('reports:view')
  @Patch(['business/salon/staff/:id', 'business/workforce/staff/:id'])
  updateStaff(@CurrentPrincipal() p: AuthPrincipal, @Param('id') id: string, @Body() dto: UpdateSalonStaffDto) {
    return this.salonService.updateStaff(id, dto, p.businessId!);
  }

  @RequirePermission('reports:view')
  @Delete(['business/salon/staff/:id', 'business/workforce/staff/:id'])
  deleteStaff(@CurrentPrincipal() p: AuthPrincipal, @Param('id') id: string) {
    return this.salonService.deleteStaff(id, p.businessId!);
  }

  // ── ATTENDANCE & SALARY ──

  @RequirePermission('orders:read')
  @Get(['business/salon/attendance', 'business/workforce/attendance'])
  getAttendance(
    @CurrentPrincipal() p: AuthPrincipal,
    @Query('monthKey') monthKey: string,
  ) {
    const key = monthKey || new Date().toISOString().slice(0, 7);
    return this.salonService.getStaffAttendance(p.businessId!, key);
  }

  @RequirePermission('reports:view')
  @Post(['business/salon/attendance', 'business/workforce/attendance'])
  saveAttendance(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: SaveSalonAttendanceDto) {
    return this.salonService.saveStaffAttendance({ ...dto, businessId: p.businessId! });
  }

  @RequirePermission('reports:view')
  @Get(['business/salon/salaries', 'business/workforce/salaries'])
  listSalaries(
    @CurrentPrincipal() p: AuthPrincipal,
    @Query('staffId') staffId?: string,
  ) {
    return this.salonService.listSalaryPayments(p.businessId!, staffId);
  }

  @RequirePermission('reports:view')
  @Post(['business/salon/salaries', 'business/workforce/salaries'])
  recordSalaryPayment(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: RecordSalonSalaryPaymentDto) {
    return this.salonService.recordSalaryPayment({ ...dto, businessId: p.businessId! });
  }

  @RequirePermission('reports:view')
  @Delete(['business/salon/salaries/:staffId/:monthKey', 'business/workforce/salaries/:staffId/:monthKey'])
  revertSalaryPayment(@CurrentPrincipal() p: AuthPrincipal, @Param('staffId') staffId: string, @Param('monthKey') monthKey: string) {
    return this.salonService.revertSalaryPayment(p.businessId!, staffId, monthKey);
  }

  // ── BOOKINGS ──

  @Public()
  @Get('customer/salon/slots')
  getCustomerSlotAvailability(
    @Query('businessId') businessId?: string,
    @Query('date') date?: string,
  ) {
    return this.salonService.getSlotAvailability(businessId, date);
  }

  @Get('business/salon/slots')
  getBusinessSlotAvailability(
    @CurrentPrincipal() p: AuthPrincipal,
    @Query('date') date?: string,
  ) {
    return this.salonService.getSlotAvailability(p.businessId!, date);
  }

  @Patch('business/salon/slots/settings')
  updateSlotSettings(
    @CurrentPrincipal() p: AuthPrincipal,
    @Body() dto: UpdateSalonSlotSettingsDto,
  ) {
    return this.salonService.updateSlotCapacityLimit(p.businessId!, dto.slotCapacity);
  }

  @Public()
  @Post('customer/salon/bookings')
  createCustomerBooking(@Body() dto: CreateSalonBookingDto) {
    return this.salonService.createBooking(dto);
  }

  @Get('customer/salon/bookings')
  listCustomerBookings(
    @Query('phone') phone?: string,
    @Query('businessId') businessId?: string,
  ) {
    return this.salonService.listBookings(businessId, phone);
  }

  @Get('customer/salon/bookings/:id')
  async getCustomerBookingById(@Param('id') id: string) {
    const booking = await this.salonService.getBookingById(id);
    if (!booking) {
      throw new NotFoundException(`Booking #${id} not found`);
    }
    return booking;
  }

  @Post('customer/salon/bookings/:id/cancel')
  async cancelCustomerBooking(@Param('id') id: string) {
    const booking = await this.salonService.getBookingById(id);
    if (!booking) {
      throw new NotFoundException(`Booking #${id} not found`);
    }
    return this.salonService.updateBookingStatus(id, 'CANCELLED', booking.businessId);
  }

  @Get('business/salon/bookings')
  listBusinessBookings(@CurrentPrincipal() p: AuthPrincipal) {
    return this.salonService.listBookings(p.businessId!);
  }

  @Post('business/salon/bookings')
  createBusinessBooking(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: CreateSalonBookingDto) {
    return this.salonService.createBooking({ ...dto, businessId: p.businessId! }, 'WALK_IN');
  }

  @Get('business/salon/checkout/bookings')
  listCheckoutBookings(@CurrentPrincipal() p: AuthPrincipal) {
    return this.salonService.listCheckoutBookings(p.businessId!);
  }

  @Post('business/salon/bookings/:id/checkout')
  checkoutBooking(@CurrentPrincipal() p: AuthPrincipal, @Param('id') id: string, @Body() dto: CheckoutSalonBookingDto) {
    return this.salonService.checkoutBooking(p.businessId!, id, dto);
  }

  @Patch('business/salon/bookings/:id/status')
  updateBookingStatus(
    @CurrentPrincipal() p: AuthPrincipal,
    @Param('id') id: string,
    @Body() dto: UpdateSalonBookingStatusDto,
  ) {
    return this.salonService.updateBookingStatus(id, dto.status, p.businessId!);
  }

  // ── CUSTOMER NOTIFICATIONS & ACTIVE TRACKING ──

  @Get('customer/salon/notifications')
  listCustomerNotifications(@Query('phone') phone?: string) {
    return this.salonService.listCustomerNotifications(phone);
  }

  @Patch('customer/salon/notifications/:id/read')
  markCustomerNotificationRead(@Param('id') id: string) {
    return this.salonService.markNotificationRead(id);
  }

  @Get('customer/salon/bookings/active')
  listActiveCustomerBookings(@Query('phone') phone?: string) {
    return this.salonService.listActiveCustomerBookings(phone);
  }

  // ── PAYMENTS LEDGER ──

  @Get('business/salon/payments')
  listPayments(@CurrentPrincipal() p: AuthPrincipal) {
    return this.salonService.listPayments(p.businessId!);
  }

  @Post('business/salon/payments')
  recordPayment(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: CreateSalonPaymentDto) {
    return this.salonService.recordPayment({ ...dto, businessId: p.businessId! });
  }

  // ── LOYALTY ──

  @Get('business/salon/loyalty/members')
  listLoyaltyMembers(@CurrentPrincipal() p: AuthPrincipal) {
    return this.salonService.listLoyaltyMembers(p.businessId!);
  }

  @Post('business/salon/loyalty/members')
  createLoyaltyMember(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: CreateSalonLoyaltyMemberDto) {
    return this.salonService.createLoyaltyMember({ ...dto, businessId: p.businessId! });
  }

  @Get('business/salon/loyalty/coupons')
  listLoyaltyCoupons(@CurrentPrincipal() p: AuthPrincipal) {
    return this.salonService.listLoyaltyCoupons(p.businessId!);
  }

  @Post('business/salon/loyalty/coupons')
  createLoyaltyCoupon(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: CreateSalonLoyaltyCouponDto) {
    return this.salonService.createLoyaltyCoupon({ ...dto, businessId: p.businessId! });
  }
}
