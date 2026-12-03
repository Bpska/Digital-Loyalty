/* eslint-disable @typescript-eslint/explicit-function-return-type, @typescript-eslint/no-unused-vars */
import { Body, Controller, Delete, Get, Header, HttpCode, HttpStatus, MessageEvent, Param, Patch, Post, Query, Sse } from '@nestjs/common';
import { Observable } from 'rxjs';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentPrincipal, OptionalPrincipal } from '../../common/auth/current-principal.decorator';
import { RequirePermission } from '../../common/auth/require-permission.decorator';
import { Public } from '../../common/auth/public.decorator';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';
import type { AuthPrincipal } from '../../common/http/request-context';
import { ChangeCustomerPasswordDto, CouponQueryDto, ValidateCouponDto, CustomerPageDto, GenerateReviewDto, LoyaltyFrequencyQueryDto, NearbyBranchesQueryDto, RegisterPushDeviceDto, SubmitCheckInDto, SubmitVibeReviewDto, SupportMessageDto, TrackReviewDto, UpdateCustomerProfileDto, VibeOverviewQueryDto } from './customer.dto';
import { CustomerService } from './customer.service';

@ApiTags('customer')
@ApiBearerAuth()
@Controller('customer')
export class CustomerController {
  constructor(private readonly customer: CustomerService) {}

  @Header('Cache-Control', 'private, no-store')
  @Get('bookings') bookings(@CurrentPrincipal() p: AuthPrincipal) { return this.customer.bookings(p.userId); }
  @Header('Cache-Control', 'private, no-store')
  @Get('offers') offers(@CurrentPrincipal() p: AuthPrincipal) { return this.customer.offers(p.userId); }
  @Get('dashboard') dashboard(@CurrentPrincipal() p: AuthPrincipal) { return this.customer.dashboard(p.userId); }
  @Get('profile') profile(@CurrentPrincipal() p: AuthPrincipal) { return this.customer.profile(p.userId); }
  @Patch('profile') updateProfile(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: UpdateCustomerProfileDto) { return this.customer.updateProfile(p.userId, dto); }
  @Post('profile/avatar') uploadAvatar(@CurrentPrincipal() p: AuthPrincipal, @Body() body?: { avatarUrl?: string }) { return this.customer.uploadAvatar(p.userId, body?.avatarUrl); }
  @Public()
  @Post('support')
  @HttpCode(HttpStatus.ACCEPTED)
  support(@Body() dto: SupportMessageDto) {
    return this.customer.submitSupport(dto);
  }

  @Public()
  @Get('support/faqs')
  faqs() {
    return this.customer.getSupportFaqs();
  }
  @Post('change-password') @HttpCode(HttpStatus.NO_CONTENT) async changePassword(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: ChangeCustomerPasswordDto) { await this.customer.changePassword(p.userId, dto); }
  @Delete('account') @HttpCode(HttpStatus.NO_CONTENT) async deleteAccount(@CurrentPrincipal() p: AuthPrincipal) { await this.customer.deleteAccount(p.userId); }

  @Public()
  @Get('nearby-branches') nearby(@Query() query: NearbyBranchesQueryDto) { return this.customer.nearby(query); }
  @Public()
  @Header('Cache-Control', 'private, no-store')
  @Get('place-profile') placeProfile(@Query('businessId') businessId?: string, @Query('branchId') branchId?: string, @OptionalPrincipal() p?: AuthPrincipal) { return this.customer.getPlaceProfile(businessId, branchId, p?.userId); }
  @Public()
  @Get('vibe') vibe(@Query() query: VibeOverviewQueryDto) { return this.customer.getVibeOverview(query.businessId); }
  @Public()
  @Post('vibe/reviews') submitVibe(@Body() dto: SubmitVibeReviewDto, @OptionalPrincipal() p?: AuthPrincipal) { return this.customer.submitVibeReview(dto, p?.userId); }
  @Public()
  @Post('vibe/reviews/:id/reply') replyVibe(@Param('id') id: string, @Body() body: { reply: string; senderName?: string }) { return this.customer.replyVibeReview(id, body.reply, body.senderName); }
  @Public()
  @Post('vibe/reviews/:id/report') reportVibe(@Param('id') id: string, @Body() body: { reason?: string }) { return this.customer.reportVibeReview(id, body.reason); }
  @Public()
  @Get('chat') laneChat(@Query('businessId') businessId?: string) { return this.customer.getLaneChatOverview(businessId); }
  @Public()
  @Get('chat/feed') customerChatFeed(@Query('customerId') customerId?: string, @Query('customerPhone') customerPhone?: string) { return this.customer.getCustomerChatFeed(customerId, customerPhone); }
  @Public()
  @Sse('chat/stream') chatStream(): Observable<MessageEvent> { return this.customer.chatEvents$.asObservable(); }
  @Public()
  @Get('chat/threads/:id') getChatThread(@Param('id') id: string, @Query('businessId') businessId?: string) { return this.customer.getChatThread(id, businessId); }
  @Public()
  @Post('chat/threads') createChatThread(@Body() body: { businessId?: string; customerId?: string; customerName: string; customerPhone?: string; channel?: string; initialMessage?: string; sender?: 'BUSINESS' | 'CUSTOMER'; senderName?: string }) { return this.customer.createOrOpenChatThread(body); }
  @Public()
  @Post('chat/threads/:id/messages') sendChatMessage(@Param('id') id: string, @Body() body: { businessId?: string; text: string; sender?: 'BUSINESS' | 'CUSTOMER'; senderName?: string }) { return this.customer.sendChatMessage(id, body); }

  @Public()
  @Post('chat/threads/:id/seen') markChatThreadSeen(@Param('id') id: string, @Body() body: { businessId?: string; reader?: 'BUSINESS' | 'CUSTOMER' }) { return this.customer.markChatThreadSeen(id, body); }
  @Public()
  @Post('chat/statuses') createChatStatus(@Body() body: { businessId?: string; title: string; caption: string; mediaUrl?: string; bgColor?: string; category?: string }) { return this.customer.createChatStatus(body); }
  @Public()
  @Delete('chat/statuses/:id') deleteChatStatus(@Param('id') id: string, @Query('businessId') businessId?: string) { return this.customer.deleteChatStatus(id, businessId); }
  @Public()
  @Post('chat/campaigns') runChatCampaign(@Body() body: { businessId?: string; name: string; audienceSegment: string; channel?: string; message: string; offerCode?: string }) { return this.customer.runChatCampaign(body); }
  @RequirePermission('reports:view')
  @Get('analytics/loyalty-frequency') loyaltyFrequency(@CurrentPrincipal() p: AuthPrincipal, @Query() query: LoyaltyFrequencyQueryDto) { return this.customer.getLoyaltyFrequencyAnalytics(p.businessId, query.timeRange); }
  @Get('rewards') rewards(@CurrentPrincipal() p: AuthPrincipal) { return this.customer.getCustomerRewards(p.userId); }
  @Get('rewards/summary') rewardsSummary(@CurrentPrincipal() p: AuthPrincipal, @Query() query: CustomerPageDto) { return this.customer.rewardsSummary(p.userId, query); }
  @Get('points-history') pointsHistory(@CurrentPrincipal() p: AuthPrincipal, @Query() query: CustomerPageDto) { return this.customer.pointsHistory(p.userId, query); }
  @Get('coupons') coupons(@CurrentPrincipal() p: AuthPrincipal, @Query() query: CouponQueryDto = {}) { return this.customer.getCustomerCoupons(p.userId, query.businessId); }
  @Post('coupons/validate') validateCoupon(@Body() dto: ValidateCouponDto) { return this.customer.validateCoupon(dto.businessId, dto.code, dto.subtotal); }
  @Post('coupons/:id/claim') claimCoupon(@CurrentPrincipal() p: AuthPrincipal, @Param('id') id: string) { return this.customer.claimCoupon(p.userId, id); }
  @Get('history/summary') historySummary(@CurrentPrincipal() p: AuthPrincipal, @Query() query: CustomerPageDto) { return this.customer.historySummary(p.userId, query); }
  @Get('digital-bills') digitalBills(@CurrentPrincipal() p: AuthPrincipal) { return this.customer.getCustomerDigitalBills(p.userId); }
  @Get('checkins/history') checkInHistory(@CurrentPrincipal() p: AuthPrincipal, @Query() query: CustomerPageDto) { return this.customer.checkInHistory(p.userId, query); }
  @Get('loyalty-history') loyaltyHistory(@CurrentPrincipal() p: AuthPrincipal, @Query() query: CustomerPageDto) { return this.customer.loyaltyHistory(p.userId, query); }
  @Public()
  @Get('kirana/directory')
  kiranaDirectory() {
    return this.customer.listKiranaDirectory();
  }

  @Public()
  @Get('kirana/products')
  kiranaProducts(@Query('businessId') businessId?: string) {
    return this.customer.listKiranaProducts(businessId);
  }

  @Public()
  @Post('kirana/products')
  addKiranaProduct(@Body() dto: any) {
    return this.customer.addKiranaProduct(dto);
  }

  @Public()
  @Post('kirana/orders')
  createKiranaOrder(@Body() dto: any) {
    return this.customer.createKiranaOrder(dto);
  }

  @Public()
  @Post('kirana/manual-bill')
  recordKiranaManualBill(@Body() dto: any) {
    return this.customer.recordKiranaManualBill(dto);
  }

  @Public()
  @Get('kirana/orders')
  listKiranaOrders(
    @Query('businessId') businessId?: string,
    @Query('phone') phone?: string,
    @Query('customerPhone') customerPhone?: string,
  ) {
    return this.customer.listKiranaOrders(businessId, customerPhone || phone);
  }

  @Public()
  @Get('kirana/customers')
  listKiranaCustomers(@Query('businessId') businessId?: string) {
    return this.customer.listKiranaCustomers(businessId);
  }

  @Public()
  @Get('kirana/suppliers')
  listKiranaSuppliers(@Query('businessId') businessId?: string) {
    return this.customer.listKiranaSuppliers(businessId);
  }

  @Public()
  @Get('kirana/low-stock')
  listKiranaLowStock(@Query('businessId') businessId?: string) {
    return this.customer.listKiranaLowStock(businessId);
  }

  @Public()
  @Get('kirana/orders/:id')
  getKiranaOrder(@Param('id') id: string) {
    return this.customer.getKiranaOrderById(id);
  }

  @Public()
  @Post('kirana/orders/:id/create-bill')
  createKiranaBill(@Param('id') id: string, @Body() dto: any) {
    return this.customer.createKiranaBill(id, dto?.businessId, dto);
  }

  @Public()
  @Get('notifications')
  notifications(@Query('phone') phone?: string, @CurrentPrincipal() p?: AuthPrincipal) {
    if (p?.userId) {
      return this.customer.getCustomerNotifications(p.userId);
    }
    return this.customer.getNotifications(phone);
  }
  @Get('orders/:id') order(@CurrentPrincipal() p: AuthPrincipal, @Param('id') id: string) { return this.customer.order(p.userId, id); }
  @Post('notifications/:id/read') markRead(@Param('id') _id: string) { return { updated: true }; }
  @Post('notifications/read-all') markAllRead() { return { updated: true }; }
  @Delete('notifications') clearNotifications() { return { deleted: 0 }; }
  @Post('push-devices') registerDevice(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: RegisterPushDeviceDto) { return this.customer.registerDevice(p.userId, dto); }
  @Post('reviews/generate') generateReview(@Body() dto: GenerateReviewDto) { return this.customer.generateReview(dto); }
  @Post('reviews/track-selection') @HttpCode(HttpStatus.ACCEPTED) trackSelection(@Body() _dto: TrackReviewDto) { return { accepted: true }; }
  @Post('reviews/track-click') @HttpCode(HttpStatus.ACCEPTED) trackClick(@Body() _dto: TrackReviewDto) { return { accepted: true }; }
}

@ApiTags('customer-checkins')
@ApiBearerAuth()
@Controller('checkins')
export class CustomerCheckInController {
  constructor(private readonly customer: CustomerService) {}
  @Post() submit(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: SubmitCheckInDto) { return this.customer.checkIn(p.userId, dto); }
}
