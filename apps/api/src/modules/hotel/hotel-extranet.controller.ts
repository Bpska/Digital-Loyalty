import { Body, Controller, Delete, Get, Headers, Param, ParseUUIDPipe, Patch, Post, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentPrincipal } from '../../common/auth/current-principal.decorator';
import { RequirePermission } from '../../common/auth/require-permission.decorator';
import type { AuthPrincipal } from '../../common/http/request-context';
import {
  BulkHotelRoomRatesDto,
  CreateDamageClaimDto,
  CreateDynamicPricingRuleDto,
  CreateLostFoundItemDto,
  CreateMaintenanceTicketDto,
  CreateMediaAssetDto,
  CreatePackageDto,
  CreatePromotionOfferDto,
  CreatePropertyExpenseDto,
  CreateSeasonalPricingDto,
  EffectiveRatePreviewDto,
  ExecuteNightAuditDto,
  MarkNoShowDto,
  ReplyReviewDto,
  ReportReviewDto,
  SaveDigitalGrcDto,
  SendInboxMessageDto,
  SubmitShiftHandoverDto,
  UpdateExtraPaxConfigDto,
  UpdateHourlyStayConfigDto,
  UpdateKycStatusDto,
  UpdateMaintenanceTicketDto,
  UpdateRestrictionsMatrixDto,
  UpdateHotelAvailabilityDto,
  UpdateRolePermissionsDto,
  UpdateStopSellDto,
  UpdateStorefrontProfileDto,
  UploadMediaDto,
} from './dto/hotel-extranet.dto';
import { HotelExtranetService } from './hotel-extranet.service';

@ApiTags('business-hotel-extranet')
@ApiBearerAuth()
@Controller('business/hotel')
export class HotelExtranetController {
  constructor(private readonly service: HotelExtranetService) {}

  @Get('properties/:id/availability-status')
  @RequirePermission('catalogue:read')
  getAvailabilityStatus(@CurrentPrincipal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string, @Query('overview') overview?: string) {
    return this.service.getAvailabilityStatus(p.businessId!, id, overview === 'true' && p.membershipRole !== 'STAFF');
  }

  @Patch('properties/:id/availability-status')
  @RequirePermission('settings:manage')
  updateAvailabilityStatus(@CurrentPrincipal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateHotelAvailabilityDto) {
    return this.service.updateAvailabilityStatus(p.businessId!, id, dto.manualRoomsFull);
  }

  // ── M8 Storefront ────────────────────────────────────────────────
  @Get('storefront')
  @RequirePermission('catalogue:read')
  getStorefront(@CurrentPrincipal() p: AuthPrincipal, @Query('propertyId') propertyId?: string) {
    return this.service.getStorefront(p.businessId!, propertyId);
  }

  @Post('storefront/profile')
  @RequirePermission('settings:manage')
  updateStorefrontProfile(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: UpdateStorefrontProfileDto, @Query('propertyId') propertyId?: string) {
    return this.service.updateStorefrontProfile(p.businessId!, propertyId, dto);
  }

  @Post('storefront/media')
  @RequirePermission('catalogue:manage')
  addMediaAsset(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: CreateMediaAssetDto, @Query('propertyId') propertyId?: string) {
    return this.service.addMediaAsset(p.businessId!, propertyId, dto);
  }

  @Post('storefront/upload')
  @RequirePermission('catalogue:manage')
  uploadMediaFile(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: UploadMediaDto) {
    return this.service.uploadMediaFile(p.businessId!, dto);
  }

  @Delete('storefront/media/:id')
  @RequirePermission('catalogue:manage')
  deleteMediaAsset(@CurrentPrincipal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.deleteMediaAsset(p.businessId!, id);
  }

  // ── M9 Offers ───────────────────────────────────────────────────
  @Get('promotions')
  @RequirePermission('catalogue:read')
  getPromotions(@CurrentPrincipal() p: AuthPrincipal, @Query('propertyId') propertyId?: string) {
    return this.service.getPromotions(p.businessId!, propertyId);
  }

  @Post('promotions')
  @RequirePermission('catalogue:manage')
  createPromotion(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: CreatePromotionOfferDto, @Query('propertyId') propertyId?: string) {
    return this.service.createPromotion(p.businessId!, propertyId, dto);
  }

  @Delete('promotions/:id')
  @RequirePermission('catalogue:manage')
  deletePromotion(@CurrentPrincipal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.deletePromotion(p.businessId!, id);
  }

  @Patch('promotions/:id/status')
  @RequirePermission('catalogue:manage')
  togglePromotion(@CurrentPrincipal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string, @Body('isActive') isActive: boolean) {
    return this.service.togglePromotion(p.businessId!, id, isActive);
  }

  @Post('promotions/preview-rate')
  @RequirePermission('catalogue:read')
  previewRate(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: EffectiveRatePreviewDto) {
    return this.service.previewEffectiveRate(p.businessId!, dto);
  }

  // ── Seasonal Pricing ──────────────────────────────────────────────
  @Get('seasonal-pricing')
  @RequirePermission('catalogue:read')
  getSeasonalPricing(@CurrentPrincipal() p: AuthPrincipal, @Query('propertyId', new ParseUUIDPipe({ optional: true })) propertyId?: string) {
    return this.service.getSeasonalPricing(p.businessId!, propertyId);
  }

  @Post('seasonal-pricing')
  @RequirePermission('catalogue:manage')
  createSeasonalPricing(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: CreateSeasonalPricingDto, @Query('propertyId') propertyId?: string) {
    return this.service.createSeasonalPricing(p.businessId!, propertyId, dto);
  }

  @Delete('seasonal-pricing/:id')
  @RequirePermission('catalogue:manage')
  deleteSeasonalPricing(@CurrentPrincipal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.deleteSeasonalPricing(p.businessId!, id);
  }

  @Patch('seasonal-pricing/:id/status')
  @RequirePermission('catalogue:manage')
  toggleSeasonalPricing(@CurrentPrincipal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string, @Body('isActive') isActive: boolean) {
    return this.service.toggleSeasonalPricing(p.businessId!, id, isActive);
  }

  // ── Dynamic Pricing ───────────────────────────────────────────────
  @Get('dynamic-pricing')
  @RequirePermission('catalogue:read')
  getDynamicPricing(@CurrentPrincipal() p: AuthPrincipal, @Query('propertyId') propertyId?: string) {
    return this.service.getDynamicPricing(p.businessId!, propertyId);
  }

  @Post('dynamic-pricing')
  @RequirePermission('catalogue:manage')
  createDynamicPricing(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: CreateDynamicPricingRuleDto, @Query('propertyId') propertyId?: string) {
    return this.service.createDynamicPricing(p.businessId!, propertyId, dto);
  }

  @Delete('dynamic-pricing/:id')
  @RequirePermission('catalogue:manage')
  deleteDynamicPricing(@CurrentPrincipal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.deleteDynamicPricing(p.businessId!, id);
  }

  @Patch('dynamic-pricing/:id/status')
  @RequirePermission('catalogue:manage')
  toggleDynamicPricing(@CurrentPrincipal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string, @Body('isActive') isActive: boolean) {
    return this.service.toggleDynamicPricing(p.businessId!, id, isActive);
  }

  // ── Packages ──────────────────────────────────────────────────────
  @Get('packages')
  @RequirePermission('catalogue:read')
  getPackages(@CurrentPrincipal() p: AuthPrincipal, @Query('propertyId', new ParseUUIDPipe({ optional: true })) propertyId?: string) {
    return this.service.getPackages(p.businessId!, propertyId);
  }

  @Post('packages')
  @RequirePermission('catalogue:manage')
  createPackage(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: CreatePackageDto, @Query('propertyId') propertyId?: string, @Headers('idempotency-key') idempotencyKey?: string) {
    return this.service.createPackage(p.businessId!, propertyId, dto, idempotencyKey);
  }

  @Delete('packages/:id')
  @RequirePermission('catalogue:manage')
  deletePackage(@CurrentPrincipal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.deletePackage(p.businessId!, id);
  }

  @Patch('packages/:id/status')
  @RequirePermission('catalogue:manage')
  togglePackage(@CurrentPrincipal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string, @Body('isActive') isActive: boolean) {
    return this.service.togglePackage(p.businessId!, id, isActive);
  }

  // ── Revenue Analytics & Reports ───────────────────────────────────
  @Get('weekly-report')
  @RequirePermission('settings:manage')
  weeklyReport(@CurrentPrincipal() p: AuthPrincipal, @Query('propertyId') propertyId?: string, @Query('date') date?: string) {
    return this.service.getWeeklyReport(p.businessId!, propertyId, date);
  }

  @Get('revenue-analytics')
  @RequirePermission('orders:read')
  getRevenueAnalytics(
    @CurrentPrincipal() p: AuthPrincipal,
    @Query('propertyId') propertyId?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('roomTypeId') roomTypeId?: string
  ) {
    return this.service.getRevenueAnalytics(p.businessId!, propertyId, startDate, endDate, roomTypeId);
  }

  @Get('front-desk/revenue-analytics')
  @RequirePermission('orders:read')
  frontDeskRevenueAnalytics(@CurrentPrincipal() p:AuthPrincipal,@Query('propertyId') propertyId?:string,@Query('startDate') startDate?:string,@Query('endDate') endDate?:string,@Query('roomTypeId') roomTypeId?:string){
    return this.service.getFrontDeskRevenueAnalytics(p.businessId!,propertyId,startDate,endDate,roomTypeId);
  }

  // ── M10 Extra Guests & Hourly Stays ─────────────────────────────
  @Get('extra-pax')
  @RequirePermission('catalogue:read')
  getExtraPax(@CurrentPrincipal() p: AuthPrincipal, @Query('propertyId') propertyId?: string) {
    return this.service.getExtraPaxConfigs(p.businessId!, propertyId);
  }

  @Post('extra-pax')
  @RequirePermission('catalogue:manage')
  updateExtraPax(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: UpdateExtraPaxConfigDto, @Query('propertyId') propertyId?: string) {
    return this.service.updateExtraPaxConfig(p.businessId!, propertyId, dto);
  }

  @Post('hourly-stays')
  @RequirePermission('settings:manage')
  updateHourlyStay(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: UpdateHourlyStayConfigDto, @Query('propertyId') propertyId?: string) {
    return this.service.updateHourlyStayConfig(p.businessId!, propertyId, dto);
  }

  // ── Room Category Pricing & Optional Add-on Charges ─────────────
  @Get('room-pricing')
  @RequirePermission('catalogue:read')
  getRoomPricing(@CurrentPrincipal() p: AuthPrincipal, @Query('propertyId') propertyId?: string, @Query('checkIn') checkIn?: string, @Query('checkOut') checkOut?: string) {
    return this.service.getRoomPricing(p.businessId!, propertyId, checkIn, checkOut);
  }

  @Post('room-pricing')
  @RequirePermission('catalogue:manage')
  updateRoomPricing(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: any, @Query('propertyId') propertyId?: string) {
    return this.service.updateRoomPricing(p.businessId!, propertyId, dto);
  }

  @Put('room-pricing/bulk')
  @RequirePermission('catalogue:manage')
  updateRoomRates(@CurrentPrincipal() p: AuthPrincipal, @Query('propertyId', ParseUUIDPipe) propertyId: string, @Body() dto: BulkHotelRoomRatesDto) {
    return this.service.updateRoomRates(p.businessId!, propertyId, dto);
  }

  // ── M11 Restrictions & Stop-Sell ────────────────────────────────
  @Get('restrictions')
  @RequirePermission('catalogue:read')
  getRestrictions(@CurrentPrincipal() p: AuthPrincipal, @Query('propertyId') propertyId?: string) {
    return this.service.getRestrictions(p.businessId!, propertyId);
  }

  @Post('restrictions/stop-sell')
  @RequirePermission('catalogue:manage')
  updateStopSell(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: UpdateStopSellDto, @Query('propertyId') propertyId?: string) {
    return this.service.updateStopSell(p.businessId!, propertyId, dto);
  }

  // ── M12 Payouts ─────────────────────────────────────────────────
  @Get('payouts/ledger')
  @RequirePermission('billing:read')
  getPayoutLedger(@CurrentPrincipal() p: AuthPrincipal, @Query('propertyId') propertyId?: string) {
    return this.service.getPayoutLedger(p.businessId!, propertyId);
  }

  // ── M13 e-KYC, GRC, Police Register ────────────────────────────
  @Get('kyc')
  @RequirePermission('kyc:read')
  getKycQueue(@CurrentPrincipal() p: AuthPrincipal, @Query('propertyId') propertyId?: string) {
    return this.service.getKycQueue(p.businessId!, propertyId);
  }

  @Patch('kyc/:id/status')
  @RequirePermission('kyc:manage')
  updateKycStatus(@CurrentPrincipal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateKycStatusDto) {
    return this.service.updateKycStatus(p.businessId!, id, dto, p.userId);
  }

  @Get('grc/:bookingId')
  @RequirePermission('kyc:read')
  getDigitalGrc(@CurrentPrincipal() p: AuthPrincipal, @Param('bookingId', ParseUUIDPipe) bookingId: string) {
    return this.service.getDigitalGrc(p.businessId!, bookingId);
  }

  @Post('grc')
  @RequirePermission('kyc:manage')
  saveDigitalGrc(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: SaveDigitalGrcDto, @Query('propertyId') propertyId?: string) {
    return this.service.saveDigitalGrc(p.businessId!, propertyId, dto);
  }

  @Get('police-register')
  @RequirePermission('kyc:read')
  getPoliceRegister(@CurrentPrincipal() p: AuthPrincipal, @Query('propertyId') propertyId?: string) {
    return this.service.getPoliceRegister(p.businessId!, propertyId);
  }

  // ── M14 Inbox ───────────────────────────────────────────────────
  @Get('inbox/threads')
  @RequirePermission('orders:read')
  getInboxThreads(@CurrentPrincipal() p: AuthPrincipal, @Query('propertyId') propertyId?: string) {
    return this.service.getInboxThreads(p.businessId!, propertyId);
  }

  @Post('inbox/messages')
  @RequirePermission('orders:update')
  sendInboxMessage(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: SendInboxMessageDto) {
    return this.service.sendInboxMessage(p.businessId!, dto, p.userId);
  }

  // ── M15 Reviews ─────────────────────────────────────────────────
  @Get('reviews')
  @RequirePermission('catalogue:read')
  getReviews(@CurrentPrincipal() p: AuthPrincipal, @Query('propertyId') propertyId?: string) {
    return this.service.getReviews(p.businessId!, propertyId);
  }

  @Post('reviews/:id/reply')
  @RequirePermission('catalogue:manage')
  replyReview(@CurrentPrincipal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ReplyReviewDto) {
    return this.service.replyReview(p.businessId!, id, dto);
  }

  @Post('reviews/:id/report')
  @RequirePermission('catalogue:manage')
  reportReview(@CurrentPrincipal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ReportReviewDto) {
    return this.service.reportReview(p.businessId!, id, dto);
  }

  // ── M16 Disputes & Claims ───────────────────────────────────────
  @Get('disputes')
  @RequirePermission('billing:read')
  getDisputes(@CurrentPrincipal() p: AuthPrincipal, @Query('propertyId') propertyId?: string) {
    return this.service.getDisputes(p.businessId!, propertyId);
  }

  @Post('disputes/no-show')
  @RequirePermission('orders:update')
  markNoShow(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: MarkNoShowDto, @Query('propertyId') propertyId?: string) {
    return this.service.markNoShow(p.businessId!, propertyId, dto);
  }

  @Post('disputes/damage-claim')
  @RequirePermission('billing:create')
  createDamageClaim(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: CreateDamageClaimDto, @Query('propertyId') propertyId?: string) {
    return this.service.createDamageClaim(p.businessId!, propertyId, dto);
  }

  @Patch('disputes/:id/resolve')
  @RequirePermission('billing:create')
  resolveDispute(
    @CurrentPrincipal() p: AuthPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body('status') status?: string,
    @Body('postToFolio') postToFolio?: boolean,
  ) {
    return this.service.resolveDispute(p.businessId!, id, status, postToFolio);
  }

  // ── M17 Operations & RBAC ───────────────────────────────────────
  @Get('operations/night-audit')
  @RequirePermission('billing:read')
  getNightAuditLogs(@CurrentPrincipal() p: AuthPrincipal, @Query('propertyId') propertyId?: string) {
    return this.service.getNightAuditLogs(p.businessId!, propertyId);
  }

  @Post('operations/night-audit/execute')
  @RequirePermission('billing:create')
  executeNightAudit(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: ExecuteNightAuditDto, @Query('propertyId') propertyId?: string) {
    return this.service.executeNightAudit(p.businessId!, propertyId, dto, p.userId);
  }

  @Get('operations/shift-handover')
  @RequirePermission('billing:read')
  getShiftHandovers(@CurrentPrincipal() p: AuthPrincipal, @Query('propertyId') propertyId?: string) {
    return this.service.getShiftHandovers(p.businessId!, propertyId);
  }

  @Post('operations/shift-handover')
  @RequirePermission('billing:create')
  submitShiftHandover(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: SubmitShiftHandoverDto, @Query('propertyId') propertyId?: string) {
    return this.service.submitShiftHandover(p.businessId!, propertyId, dto, p.userId);
  }

  @Get('operations/expenses')
  @RequirePermission('billing:read')
  getExpenses(@CurrentPrincipal() p: AuthPrincipal, @Query('propertyId') propertyId?: string) {
    return this.service.getExpenses(p.businessId!, propertyId);
  }

  @Post('operations/expenses')
  @RequirePermission('billing:create')
  createExpense(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: CreatePropertyExpenseDto, @Query('propertyId') propertyId?: string, @Headers('idempotency-key') idempotencyKey?: string) {
    return this.service.createExpense(p.businessId!, propertyId, dto, p.userId, idempotencyKey);
  }

  @Delete('operations/expenses/:id')
  @RequirePermission('billing:create')
  deleteExpense(@CurrentPrincipal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.deleteExpense(p.businessId!, id);
  }

  @Get('operations/maintenance')
  @RequirePermission('orders:read')
  getMaintenance(@CurrentPrincipal() p: AuthPrincipal, @Query('propertyId') propertyId?: string) {
    return this.service.getMaintenanceTickets(p.businessId!, propertyId);
  }

  @Post('operations/maintenance')
  @RequirePermission('orders:update')
  createMaintenance(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: CreateMaintenanceTicketDto, @Query('propertyId') propertyId?: string, @Headers('idempotency-key') idempotencyKey?: string) {
    return this.service.createMaintenanceTicket(p.businessId!, propertyId, dto, p.userId, idempotencyKey);
  }

  @Patch('operations/maintenance/:id')
  @RequirePermission('orders:update')
  updateMaintenance(@CurrentPrincipal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateMaintenanceTicketDto) {
    return this.service.updateMaintenanceTicket(p.businessId!, id, dto);
  }

  @Get('operations/lost-found')
  @RequirePermission('orders:read')
  getLostFound(@CurrentPrincipal() p: AuthPrincipal, @Query('propertyId') propertyId?: string) {
    return this.service.getLostAndFound(p.businessId!, propertyId);
  }

  @Post('operations/lost-found')
  @RequirePermission('orders:update')
  createLostFound(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: CreateLostFoundItemDto, @Query('propertyId') propertyId?: string) {
    return this.service.createLostAndFound(p.businessId!, propertyId, dto);
  }

  @Get('settings/staff-roles')
  @RequirePermission('settings:manage')
  getStaffRoles(@CurrentPrincipal() p: AuthPrincipal, @Query('propertyId') propertyId?: string) {
    return this.service.getStaffRoles(p.businessId!, propertyId);
  }

  @Post('settings/staff-roles')
  @RequirePermission('settings:manage')
  updateStaffRoles(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: UpdateRolePermissionsDto, @Query('propertyId') propertyId?: string) {
    return this.service.updateStaffRolePermissions(p.businessId!, propertyId, dto);
  }

  @Get('settings/audit-logs')
  @RequirePermission('settings:manage')
  getAuditLogs(@CurrentPrincipal() p: AuthPrincipal, @Query('propertyId') propertyId?: string) {
    return this.service.getAuditLogs(p.businessId!, propertyId);
  }
}

