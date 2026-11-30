import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { SuperAdminGuard } from '../../common/auth/super-admin.guard';
import { AdminService } from './admin.service';
import { BusinessStatus } from '@prisma/client';
import { AdminControlService } from './admin-control.service';
import { CurrentPrincipal } from '../../common/auth/current-principal.decorator';
import type { AuthPrincipal } from '../../common/http/request-context';
import { CreateSoftwarePlanDto } from '../billing-core/software-billing.dto';

@ApiTags('super-admin')
@ApiBearerAuth()
@UseGuards(SuperAdminGuard)
@Controller('admin')
export class AdminController {
  constructor(private readonly admin: AdminService, private readonly control: AdminControlService) {}

  // ── Dashboard Stats ───────────────────────────────────────────────────────
  @Get('stats')
  @ApiOperation({ summary: 'Platform Executive KPIs from real database' })
  getStats() {
    return this.admin.getStats();
  }

  /** Alias: frontend calls /admin/dashboard — redirect to same stats */
  @Get('dashboard')
  @ApiOperation({ summary: 'Alias for /admin/stats (platform KPIs)' })
  getDashboard() {
    return this.admin.getStats();
  }

  @Get('analytics')
  @ApiOperation({ summary: 'Platform growth and industry distribution' })
  getAnalytics(@Query('timeframe') timeframe?: string) {
    return this.admin.getAnalytics(timeframe);
  }

  // ── Businesses ────────────────────────────────────────────────────────────
  @Get('businesses')
  @ApiOperation({ summary: 'List real businesses with pagination and search' })
  getBusinesses(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('search') search?: string,
    @Query('status') status?: string,
  ) {
    return this.admin.getBusinesses({ page, limit, search, status });
  }

  @Post('businesses')
  @ApiOperation({ summary: 'Provision new commercial tenant' })
  createBusiness(
    @Body() body: { name: string; category?: string; email?: string; phone?: string; address?: string },
  ) {
    return this.admin.createBusiness(body);
  }

  @Patch('businesses/:id/status')
  @ApiOperation({ summary: 'Update business tenant status' })
  updateBusinessStatus(
    @Param('id') id: string,
    @Body() body: { status: BusinessStatus; reason?: string },
  ) {
    return this.admin.updateBusinessStatus(id, body.status, body.reason);
  }

  @Patch('businesses/:id/description')
  @ApiOperation({ summary: 'Update business description' })
  updateBusinessDescription(@Param('id') id: string, @Body() body: { description: string }) {
    return this.admin.updateBusinessDescription(id, body.description);
  }

  @Patch('businesses/:id/loyalty-settings')
  @ApiOperation({ summary: 'Update business loyalty program settings' })
  updateLoyaltySettings(@Param('id') id: string, @Body() body: { pointsPerRupee: number }) {
    return this.admin.updateLoyaltySettings(id, body.pointsPerRupee);
  }

  @Delete('businesses/:id')
  @ApiOperation({ summary: 'Soft-delete (suspend) a business tenant' })
  deleteBusiness(@Param('id') id: string) {
    return this.admin.deleteBusiness(id);
  }

  @Post('businesses/:id/restore')
  @ApiOperation({ summary: 'Restore a suspended business tenant' })
  restoreBusiness(@Param('id') id: string) {
    return this.admin.restoreBusiness(id);
  }

  // ── Users ─────────────────────────────────────────────────────────────────
  @Get('users')
  @ApiOperation({ summary: 'List real users from database' })
  getUsers(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('search') search?: string,
    @Query('role') role?: string,
  ) {
    return this.admin.getUsers({ page, limit, search, role });
  }

  @Patch('users/:id/status')
  @ApiOperation({ summary: 'Update user account active state' })
  updateUserStatus(
    @CurrentPrincipal() principal: AuthPrincipal,
    @Param('id') id: string,
    @Body() body: { isActive: boolean; reason?: string },
  ) {
    return this.control.updateStatus(principal.userId, id, body.isActive, body.reason || 'Account status updated from user directory');
  }

  // ── Subscriptions & Plans ─────────────────────────────────────────────────
  @Get('subscriptions/plans')
  @ApiOperation({ summary: 'List real billing plans from database' })
  getPlans() {
    return this.admin.getPlans();
  }

  /** Alias: businesses page calls /admin/plans */
  @Get('plans')
  @ApiOperation({ summary: 'Alias for /admin/subscriptions/plans' })
  getPlansAlias() {
    return this.admin.getPlans();
  }

  @Post('subscriptions/plans')
  @ApiOperation({ summary: 'Create new billing plan' })
  createPlan(@Body() body: CreateSoftwarePlanDto) {
    return this.admin.createPlan(body);
  }

  @Post('plans')
  @ApiOperation({ summary: 'Alias: Create new billing plan' })
  createPlanAlias(@Body() body: CreateSoftwarePlanDto) {
    return this.admin.createPlan(body);
  }

  @Patch('plans/:id')
  @ApiOperation({ summary: 'Update billing plan' })
  updatePlan(
    @Param('id') id: string,
    @Body() body: { name?: string; priceMonthly?: number; features?: any },
  ) {
    return this.admin.updatePlan(id, body);
  }

  @Delete('plans/:id')
  @ApiOperation({ summary: 'Deactivate billing plan' })
  deletePlan(@Param('id') id: string) {
    return this.admin.deletePlan(id);
  }

  @Get('subscriptions')
  @ApiOperation({ summary: 'List active business subscriptions' })
  getSubscriptions() {
    return this.admin.getSubscriptions();
  }

  // ── Transactions ──────────────────────────────────────────────────────────
  @Get('transactions')
  @ApiOperation({ summary: 'List real financial transactions from database' })
  getTransactions(@Query('page') page?: number, @Query('limit') limit?: number) {
    return this.admin.getTransactions({ page, limit });
  }

  // ── Payments (subscription billing records) ───────────────────────────────
  @Get('payments')
  @ApiOperation({ summary: 'List real billing payment records' })
  getPayments(@Query('page') page?: number, @Query('limit') limit?: number) {
    return this.admin.getPayments({ page, limit });
  }

  // ── Audit Logs ────────────────────────────────────────────────────────────
  @Get('audit-logs')
  @ApiOperation({ summary: 'List real immutable audit logs' })
  getAuditLogs(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('action') action?: string,
  ) {
    return this.admin.getAuditLogs({ page, limit, action });
  }

  // ── Fraud / Risk Sentinel ─────────────────────────────────────────────────
  @Get('fraud/checkins')
  @ApiOperation({ summary: 'List suspicious check-in fraud logs' })
  getFraudCheckins() {
    return this.admin.getFraudCheckins();
  }

  @Delete('fraud/checkins/:id')
  @ApiOperation({ summary: 'Delete (soft) a fraud check-in log' })
  deleteFraudCheckin(@Param('id') id: string) {
    return this.admin.deleteFraudCheckin(id);
  }

  // ── Coupons ───────────────────────────────────────────────────────────────
  @Get('coupons')
  @ApiOperation({ summary: 'List all platform coupon codes' })
  getCoupons() {
    return this.admin.getCoupons();
  }

  @Post('coupons')
  @ApiOperation({ summary: 'Create a new platform coupon code' })
  createCoupon(
    @Body() body: { code: string; discountType: string; discountValue: number; description?: string },
  ) {
    return this.admin.createCoupon(body);
  }

  @Delete('coupons/:code')
  @ApiOperation({ summary: 'Delete a platform coupon by code' })
  deleteCoupon(@Param('code') code: string) {
    return this.admin.deleteCoupon(code);
  }

  // ── Ad Banners ────────────────────────────────────────────────────────────
  @Get('ads')
  @ApiOperation({ summary: 'List live ad banner images' })
  getAdBanners() {
    return this.admin.getAdBanners();
  }

  @Post('ads')
  @ApiOperation({ summary: 'Upload a new ad banner (base64 image)' })
  createAdBanner(@Body() body: { bannerImage: string }) {
    return this.admin.createAdBanner(body.bannerImage);
  }

  @Delete('ads/:index')
  @ApiOperation({ summary: 'Remove an ad banner by position index' })
  deleteAdBanner(@Param('index') index: string) {
    return this.admin.deleteAdBanner(Number(index));
  }

  // ── Support Messages ──────────────────────────────────────────────────────
  @Get('support-messages')
  @ApiOperation({ summary: 'List customer support messages' })
  getSupportMessages() {
    return this.admin.getSupportMessages();
  }

  // ── Platform Settings ─────────────────────────────────────────────────────
  @Get('settings')
  @ApiOperation({ summary: 'Get platform-level settings' })
  getSettings() {
    return this.admin.getSettings();
  }

  @Put('settings')
  @ApiOperation({ summary: 'Update platform-level settings' })
  updateSettings(@CurrentPrincipal() principal: AuthPrincipal, @Body() body: Record<string, any>) {
    return this.admin.updateSettings(body, principal.userId);
  }

  // ── Notifications ─────────────────────────────────────────────────────────
  @Get('notifications')
  @ApiOperation({ summary: 'List sent notification history' })
  getNotifications(@Query('page') page?: number, @Query('limit') limit?: number) {
    return this.admin.getNotificationHistory({ page, limit });
  }

  @Post('notifications')
  @ApiOperation({ summary: 'Send a targeted platform notification via FCM' })
  sendNotification(
    @Body() body: { targetType: string; targetValue: string; title: string; body: string; notificationType?: string; image?: string },
  ) {
    return this.admin.sendNotification(body);
  }
}
