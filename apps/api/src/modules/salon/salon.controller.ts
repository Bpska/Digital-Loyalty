import { Body, ConflictException, Controller, Delete, Get, Header, Headers, NotFoundException, Param, Patch, Post, Query, StreamableFile } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CurrentBusinessId, CurrentPrincipal } from '../../common/auth/current-principal.decorator';
import { RequirePermission } from '../../common/auth/require-permission.decorator';
import type { AuthPrincipal } from '../../common/http/request-context';
import { Public } from '../../common/auth/public.decorator';
import {
  CreateSalonAppointmentDto,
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
  @Get('customer/salon/services/:id/image')
  async getServiceImage(@Param('id') id: string) {
    const image = await this.salonService.getServiceImage(id);
    if (!image) throw new NotFoundException('Salon service image not found');
    return new StreamableFile(image.data, { type: image.contentType });
  }

  @RequirePermission('catalogue:read')
  @Get('business/salon/services')
  @Header('Cache-Control', 'private, no-store')
  listBusinessServices(@CurrentBusinessId() businessId: string, @Query('businessId') selectedBusinessId?: string) {
    this.checkCatalogueBusiness(businessId, selectedBusinessId);
    return this.salonService.listServices(businessId, false);
  }

  @RequirePermission('catalogue:manage')
  @Post('business/salon/services')
  createService(
    @CurrentBusinessId() businessId: string,
    @Body() dto: CreateSalonServiceDto,
    @Headers('idempotency-key') key?: string,
  ) {
    this.checkCatalogueBusiness(businessId, dto.businessId);
    return this.salonService.createService(businessId, dto, key);
  }

  @RequirePermission('settings:manage')
  @Delete('business/salon/all-data')
  clearAllSalonData(@CurrentBusinessId() businessId: string) {
    return this.salonService.clearAllSalonData(businessId);
  }

  @RequirePermission('catalogue:manage')
  @Delete('business/salon/services/all')
  clearAllServices(@CurrentBusinessId() businessId: string, @Query('businessId') selectedBusinessId?: string) {
    this.checkCatalogueBusiness(businessId, selectedBusinessId);
    return this.salonService.clearAllServices(businessId);
  }

  @RequirePermission('catalogue:manage')
  @Delete('business/salon/services/:id')
  deleteService(
    @CurrentBusinessId() businessId: string,
    @Param('id') id: string,
    @Query('businessId') selectedBusinessId?: string,
  ) {
    this.checkCatalogueBusiness(businessId, selectedBusinessId);
    return this.salonService.deleteService(businessId, id);
  }

  @RequirePermission('catalogue:manage')
  @Patch('business/salon/services/:id')
  updateService(
    @CurrentBusinessId() businessId: string,
    @Param('id') id: string,
    @Body() dto: UpdateSalonServiceDto,
    @Query('businessId') selectedBusinessId?: string,
  ) {
    this.checkCatalogueBusiness(businessId, selectedBusinessId);
    return this.salonService.updateService(businessId, id, dto);
  }

  @RequirePermission('catalogue:manage')
  @Patch('business/salon/services/:id/toggle')
  toggleServiceStatus(@CurrentBusinessId() businessId: string, @Param('id') id: string) {
    return this.salonService.toggleServiceStatus(businessId, id);
  }

  private checkCatalogueBusiness(activeId: string, selectedId?: string) {
    if (selectedId && selectedId !== activeId) {
      throw new ConflictException('The selected business changed. Open the Salon catalogue again.');
    }
  }

  // ── STAFF MANAGEMENT ──

  @RequirePermission('settings:manage')
  @Get('business/salon/staff')
  listStaff(@CurrentBusinessId() businessId: string) {
    return this.salonService.listStaff(businessId);
  }

  @Public()
  @Get('customer/salon/staff')
  listCustomerStaff(@Query('businessId') businessId?: string) {
    return this.salonService.listCustomerStaff(businessId);
  }

  @RequirePermission('settings:manage')
  @Post('business/salon/staff')
  createStaff(@CurrentBusinessId() businessId: string, @Body() dto: CreateSalonStaffDto) {
    return this.salonService.createStaff({ ...dto, businessId });
  }

  @RequirePermission('settings:manage')
  @Patch('business/salon/staff/:id')
  updateStaff(@CurrentBusinessId() businessId: string, @Param('id') id: string, @Body() dto: UpdateSalonStaffDto) {
    return this.salonService.updateStaff(businessId, id, dto);
  }

  @RequirePermission('settings:manage')
  @Delete('business/salon/staff/:id')
  deleteStaff(@CurrentBusinessId() businessId: string, @Param('id') id: string) {
    return this.salonService.deleteStaff(businessId, id);
  }

  // ── ATTENDANCE & SALARY ──

  @RequirePermission('settings:manage')
  @Get('business/salon/attendance')
  getAttendance(
    @Query('monthKey') monthKey: string,
    @CurrentBusinessId() businessId: string,
  ) {
    const key = monthKey || new Date().toISOString().slice(0, 7);
    return this.salonService.getStaffAttendance(businessId, key);
  }

  @RequirePermission('settings:manage')
  @Post('business/salon/attendance')
  saveAttendance(@CurrentBusinessId() businessId: string, @Body() dto: SaveSalonAttendanceDto) {
    return this.salonService.saveStaffAttendance({ ...dto, businessId });
  }

  @RequirePermission('settings:manage')
  @Get('business/salon/salaries')
  listSalaries(
    @CurrentBusinessId() businessId: string,
    @Query('staffId') staffId?: string,
  ) {
    return this.salonService.listSalaryPayments(businessId, staffId);
  }

  @RequirePermission('settings:manage')
  @Post('business/salon/salaries')
  recordSalaryPayment(
    @CurrentBusinessId() businessId: string,
    @Body() dto: RecordSalonSalaryPaymentDto,
    @Headers('idempotency-key') key?: string,
  ) {
    return this.salonService.recordSalaryPayment({ ...dto, businessId }, key);
  }

  @RequirePermission('settings:manage')
  @Patch('business/salon/salaries/:staffId/:monthKey/reverse')
  reverseSalaryPayment(
    @CurrentBusinessId() businessId: string,
    @Param('staffId') staffId: string,
    @Param('monthKey') monthKey: string,
  ) {
    return this.salonService.reverseSalaryPayment(businessId, staffId, monthKey);
  }

  // ── BOOKINGS ──

  @Post('customer/salon/appointments')
  createAppointment(
    @CurrentPrincipal() principal: AuthPrincipal,
    @Body() dto: CreateSalonAppointmentDto,
    @Headers('idempotency-key') key?: string,
  ) {
    return this.salonService.createAppointment(principal.userId, dto, key);
  }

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
    return phone ? this.salonService.listBookings(businessId, phone) : [];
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

  @RequirePermission('orders:read')
  @Get('business/salon/bookings')
  listBusinessBookings(@CurrentBusinessId() businessId: string) {
    return this.salonService.listBookings(businessId);
  }

  @RequirePermission('orders:update')
  @Patch('business/salon/bookings/:id/status')
  async updateBookingStatus(
    @CurrentBusinessId() businessId: string,
    @Param('id') id: string,
    @Body() dto: UpdateSalonBookingStatusDto,
  ) {
    const booking = await this.salonService.updateBookingStatus(businessId, id, dto.status);
    if (!booking) throw new NotFoundException('Salon booking not found');
    return booking;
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
