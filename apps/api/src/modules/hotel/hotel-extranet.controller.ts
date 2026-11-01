import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentPrincipal } from '../../common/auth/current-principal.decorator';
import { RequirePermission } from '../../common/auth/require-permission.decorator';
import type { AuthPrincipal } from '../../common/http/request-context';
import {
  CreateDamageClaimDto,
  CreateLostFoundItemDto,
  CreateMaintenanceTicketDto,
  CreateMediaAssetDto,
  CreatePromotionOfferDto,
  CreatePropertyExpenseDto,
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
  UpdateRolePermissionsDto,
  UpdateStopSellDto,
  UpdateStorefrontProfileDto,
} from './dto/hotel-extranet.dto';
import { HotelExtranetService } from './hotel-extranet.service';

@ApiTags('business-hotel-extranet')
@ApiBearerAuth()
@Controller('business/hotel')
export class HotelExtranetController {
  constructor(private readonly service: HotelExtranetService) {}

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

  @Post('promotions/preview-rate')
  @RequirePermission('catalogue:read')
  previewRate(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: EffectiveRatePreviewDto) {
    return this.service.previewEffectiveRate(p.businessId!, dto);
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
  @RequirePermission('orders:read')
  getKycQueue(@CurrentPrincipal() p: AuthPrincipal, @Query('propertyId') propertyId?: string) {
    return this.service.getKycQueue(p.businessId!, propertyId);
  }

  @Patch('kyc/:id/status')
  @RequirePermission('orders:update')
  updateKycStatus(@CurrentPrincipal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateKycStatusDto) {
    return this.service.updateKycStatus(p.businessId!, id, dto, p.userId);
  }

  @Get('grc/:bookingId')
  @RequirePermission('orders:read')
  getDigitalGrc(@CurrentPrincipal() p: AuthPrincipal, @Param('bookingId') bookingId: string) {
    return this.service.getDigitalGrc(p.businessId!, bookingId);
  }

  @Post('grc')
  @RequirePermission('orders:update')
  saveDigitalGrc(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: SaveDigitalGrcDto, @Query('propertyId') propertyId?: string) {
    return this.service.saveDigitalGrc(p.businessId!, propertyId, dto);
  }

  @Get('police-register')
  @RequirePermission('orders:read')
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
  createExpense(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: CreatePropertyExpenseDto, @Query('propertyId') propertyId?: string) {
    return this.service.createExpense(p.businessId!, propertyId, dto, p.userId);
  }

  @Get('operations/maintenance')
  @RequirePermission('orders:read')
  getMaintenance(@CurrentPrincipal() p: AuthPrincipal, @Query('propertyId') propertyId?: string) {
    return this.service.getMaintenanceTickets(p.businessId!, propertyId);
  }

  @Post('operations/maintenance')
  @RequirePermission('orders:update')
  createMaintenance(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: CreateMaintenanceTicketDto, @Query('propertyId') propertyId?: string) {
    return this.service.createMaintenanceTicket(p.businessId!, propertyId, dto, p.userId);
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

