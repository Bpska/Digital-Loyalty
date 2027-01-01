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
import { RequirePlatformPermission } from '../../common/auth/require-platform-permission.decorator';
import { AdminService } from './admin.service';
import { BusinessStatus } from '@prisma/client';
import { AdminControlService } from './admin-control.service';
import { CurrentPrincipal } from '../../common/auth/current-principal.decorator';
import type { AuthPrincipal } from '../../common/http/request-context';
import { CreateSoftwarePlanDto, UpdateSoftwarePlanDto } from '../billing-core/software-billing.dto';

@ApiTags('super-admin')
@ApiBearerAuth()
@UseGuards(SuperAdminGuard)
@Controller('admin')
export class AdminController {
  constructor(private readonly admin: AdminService, private readonly control: AdminControlService) {}

  // ── Dashboard Stats ───────────────────────────────────────────────────────
  @Get('stats')
  @RequirePlatformPermission('overview:read')
  @ApiOperation({ summary: 'Platform Executive KPIs from real database' })
  getStats() {
    return this.admin.getStats();
  }

  /** Alias: frontend calls /admin/dashboard — redirect to same stats */
  @Get('dashboard')
  @RequirePlatformPermission('overview:read')
  @ApiOperation({ summary: 'Alias for /admin/stats (platform KPIs)' })
  getDashboard() {
    return this.admin.getStats();
  }

  @Get('analytics')
  @RequirePlatformPermission('analytics:read')
  @ApiOperation({ summary: 'Platform growth and industry distribution' })
  getAnalytics(@Query('timeframe') timeframe?: string) {
    return this.admin.getAnalytics(timeframe);
  }

  // ── Businesses ────────────────────────────────────────────────────────────
  @Get('businesses')
  @RequirePlatformPermission('businesses:read')
  @ApiOperation({ summary: 'List real businesses with pagination and search' })
  getBusinesses(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('search') search?: string,
    @Query('status') status?: string,
  ) {
    return this.admin.getBusinesses({ page, limit, search, status });
  }

  @Get('businesses/:businessCode/audit-logs')
  @RequirePlatformPermission('audit_logs:read')
  @ApiOperation({ summary: 'List paginated append-only audit logs for an exact 9-digit Business ID' })
  getBusinessAuditLogs(
    @Param('businessCode') businessCode: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('action') action?: string,
  ) {
    return this.admin.getBusinessAuditLogsByCode(businessCode, { page, limit, action });
  }

  @Get('businesses/:id')
  @RequirePlatformPermission('businesses:read')
  @ApiOperation({ summary: 'Get business detail by internal UUID or 9-digit Business ID' })
  getBusinessDetail(@Param('id') id: string) {
    return this.admin.getBusinessDetail(id);
  }

  @Post('businesses')
  @RequirePlatformPermission('businesses:manage')
  @ApiOperation({ summary: 'Provision new commercial tenant' })
  createBusiness(
    @CurrentPrincipal() principal: AuthPrincipal,
    @Body() body: { name: string; category?: string; email?: string; phone?: string; address?: string; city?: string; state?: string; subscriptionTier?: string },
  ) {
    return this.admin.createBusiness(body, principal);
  }

  @Patch('businesses/:id/status')
  @RequirePlatformPermission('businesses:manage')
  @ApiOperation({ summary: 'Update business tenant status' })
  updateBusinessStatus(
    @CurrentPrincipal() principal: AuthPrincipal,
    @Param('id') id: string,
    @Body() body: { status: BusinessStatus; reason?: string },
  ) {
    return this.admin.updateBusinessStatus(id, body.status, body.reason, principal);
  }

  @Patch('businesses/:id/description')
  @RequirePlatformPermission('businesses:manage')
  @ApiOperation({ summary: 'Update business description' })
  updateBusinessDescription(
    @CurrentPrincipal() principal: AuthPrincipal,
    @Param('id') id: string,
    @Body() body: { description: string },
  ) {
    return this.admin.updateBusinessDescription(id, body.description, principal);
  }

  @Patch('businesses/:id/loyalty-settings')
  @RequirePlatformPermission('businesses:manage')
  @ApiOperation({ summary: 'Update business loyalty program settings' })
  updateLoyaltySettings(
    @CurrentPrincipal() principal: AuthPrincipal,
    @Param('id') id: string,
    @Body() body: { pointsPerRupee: number },
  ) {
    return this.admin.updateLoyaltySettings(id, body.pointsPerRupee, principal);
  }

  @Delete('businesses/:id')
  @RequirePlatformPermission('businesses:manage')
  @ApiOperation({ summary: 'Soft-delete (suspend) a business tenant' })
  deleteBusiness(@CurrentPrincipal() principal: AuthPrincipal, @Param('id') id: string) {
    return this.admin.deleteBusiness(id, principal);
  }

  @Post('businesses/:id/restore')
  @RequirePlatformPermission('businesses:manage')
  @ApiOperation({ summary: 'Restore a suspended business tenant' })
  restoreBusiness(@CurrentPrincipal() principal: AuthPrincipal, @Param('id') id: string) {
    return this.admin.restoreBusiness(id, principal);
  }

  // ── Users ─────────────────────────────────────────────────────────────────
  @Get('users')
  @RequirePlatformPermission('users:read')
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
  @RequirePlatformPermission('access:manage')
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
  @RequirePlatformPermission('billing:read')
  @ApiOperation({ summary: 'List real billing plans from database' })
  getPlans() {
    return this.admin.getPlans();
  }

  /** Alias: businesses page calls /admin/plans */
  @Get('plans')
  @RequirePlatformPermission('billing:read')
  @ApiOperation({ summary: 'Alias for /admin/subscriptions/plans' })
  getPlansAlias() {
    return this.admin.getPlans();
  }

  @Post('subscriptions/plans')
  @RequirePlatformPermission('billing:manage')
  @ApiOperation({ summary: 'Create new billing plan' })
  createPlan(@Body() body: CreateSoftwarePlanDto) {
    return this.admin.createPlan(body);
  }

  @Post('plans')
  @RequirePlatformPermission('billing:manage')
  @ApiOperation({ summary: 'Alias: Create new billing plan' })
  createPlanAlias(@Body() body: CreateSoftwarePlanDto) {
    return this.admin.createPlan(body);
  }

  @Patch('plans/:id')
  @RequirePlatformPermission('billing:manage')
  @ApiOperation({ summary: 'Update billing plan' })
  updatePlan(
    @Param('id') id: string,
    @Body() body: UpdateSoftwarePlanDto,
  ) {
    return this.admin.updatePlan(id, body);
  }

  @Delete('plans/:id')
  @RequirePlatformPermission('billing:manage')
  @ApiOperation({ summary: 'Hide or permanently delete billing plan' })
  deletePlan(@Param('id') id: string, @Query('permanent') permanent?: string) {
    return this.admin.deletePlan(id, permanent === 'true' || permanent === '1');
  }

  @Get('subscriptions')
  @RequirePlatformPermission('billing:read')
  @ApiOperation({ summary: 'List active business subscriptions' })
  getSubscriptions() {
    return this.admin.getSubscriptions();
  }

  // ── Transactions ──────────────────────────────────────────────────────────
  @Get('transactions')
  @RequirePlatformPermission('billing:read')
  @ApiOperation({ summary: 'List real financial transactions from database' })
  getTransactions(@Query('page') page?: number, @Query('limit') limit?: number) {
    return this.admin.getTransactions({ page, limit });
  }

  // ── Payments (subscription billing records) ───────────────────────────────
  @Get('payments')
  @RequirePlatformPermission('billing:read')
  @ApiOperation({ summary: 'List real billing payment records' })
  getPayments(@Query('page') page?: number, @Query('limit') limit?: number) {
    return this.admin.getPayments({ page, limit });
  }

  // ── Audit Logs ────────────────────────────────────────────────────────────
  @Get('audit-logs')
  @RequirePlatformPermission('audit_logs:read')
  @ApiOperation({ summary: 'List real immutable audit logs with optional exact 9-digit Business ID filter' })
  getAuditLogs(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('action') action?: string,
    @Query('businessId') businessId?: string,
  ) {
    return this.admin.getAuditLogs({ page, limit, action, businessCode: businessId });
  }

  // ── Fraud / Risk Sentinel ─────────────────────────────────────────────────
  @Get('fraud/checkins')
  @RequirePlatformPermission('moderation:manage')
  @ApiOperation({ summary: 'List suspicious check-in fraud logs' })
  getFraudCheckins() {
    return this.admin.getFraudCheckins();
  }

  @Delete('fraud/checkins/:id')
  @RequirePlatformPermission('moderation:manage')
  @ApiOperation({ summary: 'Delete (soft) a fraud check-in log' })
  deleteFraudCheckin(@Param('id') id: string) {
    return this.admin.deleteFraudCheckin(id);
  }

  // ── Coupons ───────────────────────────────────────────────────────────────
  @Get('coupons')
  @RequirePlatformPermission('billing:read')
  @ApiOperation({ summary: 'List all platform coupon codes' })
  getCoupons() {
    return this.admin.getCoupons();
  }

  @Post('coupons')
  @RequirePlatformPermission('billing:manage')
  @ApiOperation({ summary: 'Create a new platform coupon code' })
  createCoupon(
    @Body() body: { code: string; discountType: string; discountValue: number; description?: string },
  ) {
    return this.admin.createCoupon(body);
  }

  @Delete('coupons/:code')
  @RequirePlatformPermission('billing:manage')
  @ApiOperation({ summary: 'Delete a platform coupon by code' })
  deleteCoupon(@Param('code') code: string) {
    return this.admin.deleteCoupon(code);
  }

  // ── Ad Banners ────────────────────────────────────────────────────────────
  @Get('ads')
  @RequirePlatformPermission('settings:manage')
  @ApiOperation({ summary: 'List live ad banner images' })
  getAdBanners() {
    return this.admin.getAdBanners();
  }

  @Post('ads')
  @RequirePlatformPermission('settings:manage')
  @ApiOperation({ summary: 'Upload a new ad banner (base64 image)' })
  createAdBanner(@Body() body: { bannerImage: string }) {
    return this.admin.createAdBanner(body.bannerImage);
  }

  @Delete('ads/:index')
  @RequirePlatformPermission('settings:manage')
  @ApiOperation({ summary: 'Remove an ad banner by position index' })
  deleteAdBanner(@Param('index') index: string) {
    return this.admin.deleteAdBanner(Number(index));
  }

  // ── Support Messages ──────────────────────────────────────────────────────
  @Get('support-messages')
  @RequirePlatformPermission('users:read')
  @ApiOperation({ summary: 'List customer support messages' })
  getSupportMessages() {
    return this.admin.getSupportMessages();
  }

  // ── Platform Settings ─────────────────────────────────────────────────────
  @Get('settings')
  @RequirePlatformPermission('settings:manage')
  @ApiOperation({ summary: 'Get platform-level settings' })
  getSettings() {
    return this.admin.getSettings();
  }

  @Put('settings')
  @RequirePlatformPermission('settings:manage')
  @ApiOperation({ summary: 'Update platform-level settings' })
  updateSettings(@CurrentPrincipal() principal: AuthPrincipal, @Body() body: Record<string, any>) {
    return this.admin.updateSettings(body, principal.userId);
  }

  // ── Notifications ─────────────────────────────────────────────────────────
  @Get('notifications')
  @RequirePlatformPermission('notifications:send')
  @ApiOperation({ summary: 'List sent notification history' })
  getNotifications(@Query('page') page?: number, @Query('limit') limit?: number) {
    return this.admin.getNotificationHistory({ page, limit });
  }

  @Post('notifications')
  @RequirePlatformPermission('notifications:send')
  @ApiOperation({ summary: 'Send a targeted platform notification via FCM' })
  sendNotification(
    @Body() body: { targetType: string; targetValue: string; title: string; body: string; notificationType?: string; image?: string },
  ) {
    return this.admin.sendNotification(body);
  }
}
