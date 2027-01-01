/* eslint-disable @typescript-eslint/explicit-function-return-type, @typescript-eslint/no-unused-vars */
import { ForbiddenException, Body, Controller, Delete, Get, HttpCode, HttpStatus, MessageEvent, Param, ParseUUIDPipe, Patch, Post, Query, Req, Sse } from '@nestjs/common';
import type { FastifyRequest } from 'fastify';
import { Observable } from 'rxjs';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentPrincipal, OptionalPrincipal } from '../../common/auth/current-principal.decorator';
import { RequirePermission } from '../../common/auth/require-permission.decorator';
import { Public } from '../../common/auth/public.decorator';
import type { AuthPrincipal } from '../../common/http/request-context';
import { ChangeCustomerPasswordDto, CouponQueryDto, ValidateCouponDto, CustomerPageDto, GenerateReviewDto, LoyaltyFrequencyQueryDto, NearbyBranchesQueryDto, RegisterPushDeviceDto, SubmitCheckInDto, SubmitVibeReviewDto, SupportMessageDto, TrackReviewDto, UpdateCustomerProfileDto, VibeOverviewQueryDto } from './customer.dto';
import { CustomerService } from './customer.service';
import { saveMediaImage } from '../../common/media-image';
import { CircleFollowingDto, CirclePicksDto, CreateVibeCommentDto, SetVibeReactionDto } from './customer.dto';
import { Throttle } from '@nestjs/throttler';

/** The signed-in business; rejects customer accounts on owner-only routes. */
/** Panel staff are limited by their ticks; other business logins need a managing role for the inbox. */
const ownBusiness = (p: AuthPrincipal) => {
  if (!p.businessId) throw new ForbiddenException('A business account is required.');
  if (!p.staffPanel && ['KITCHEN', 'CASHIER', 'STAFF'].includes(p.membershipRole ?? '')) throw new ForbiddenException('This login cannot manage messages for the business.');
  return p.businessId;
};

@ApiTags('customer')
@ApiBearerAuth()
@Controller('customer')
export class CustomerController {
  constructor(private readonly customer: CustomerService) {}

  @Get('dashboard') dashboard(@CurrentPrincipal() p: AuthPrincipal) { return this.customer.dashboard(p.userId); }
  @Get('profile') profile(@CurrentPrincipal() p: AuthPrincipal) { return this.customer.profile(p.userId); }
  @Patch('profile') updateProfile(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: UpdateCustomerProfileDto, @Req() request: FastifyRequest) {
    return this.customer.updateProfile(p.userId, dto, request.ip);
  }
  @Post('profile/avatar') uploadAvatar(@CurrentPrincipal() p: AuthPrincipal, @Body() body?: { avatarUrl?: string }) { return this.customer.uploadAvatar(p.userId, body?.avatarUrl); }
  @Public()
  @Post('support')
  @HttpCode(HttpStatus.ACCEPTED)
  support(@Body() dto: SupportMessageDto, @OptionalPrincipal() p?: AuthPrincipal) {
    return this.customer.submitSupport(dto, p?.userId);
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
  @Get('place-profile') placeProfile(@Query('businessId') businessId?: string, @Query('branchId') branchId?: string, @OptionalPrincipal() p?: AuthPrincipal) { return this.customer.getPlaceProfile(businessId, branchId, p?.userId); }
  @Public()
  @Get('vibe') vibe(@Query() query: VibeOverviewQueryDto) { return this.customer.getVibeOverview(query.businessId); }
  // Reviews need a signed-in account, so each one belongs to a real person.
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('vibe/reviews') submitVibe(@Body() dto: SubmitVibeReviewDto, @CurrentPrincipal() p: AuthPrincipal) { return this.customer.submitVibeReview(dto, p.userId); }
  @Post('vibe/my-reviews') submitMyVibe(@Body() dto: SubmitVibeReviewDto, @CurrentPrincipal() p: AuthPrincipal) { return this.customer.submitVibeReview(dto, p.userId); }
  @Get('vibe/my-reviews') myVibeReviews(@CurrentPrincipal() p: AuthPrincipal) { return this.customer.getMyVibeReviews(p.userId); }
  @Get('vibe/reactions') vibeReactions(@CurrentPrincipal() p: AuthPrincipal) {
    return this.customer.getVibeReactions(p.userId);
  }
  @Patch('vibe/reviews/:id/reaction')
  setVibeReaction(@CurrentPrincipal() p: AuthPrincipal, @Param('id') id: string, @Body() dto: SetVibeReactionDto) {
    return this.customer.setVibeReaction(p.userId, id, dto);
  }
  @Public()
  @Get('vibe/reviews/:id/comments')
  vibeComments(@Param('id') id: string) {
    return this.customer.getVibeComments(id);
  }
  @Post('vibe/reviews/:id/comments')
  addVibeComment(@CurrentPrincipal() p: AuthPrincipal, @Param('id') id: string, @Body() dto: CreateVibeCommentDto) {
    return this.customer.addVibeComment(p.userId, id, dto.body);
  }
  @Get('circle/following') circleFollowing(@CurrentPrincipal() p: AuthPrincipal) { return this.customer.circleFollowing(p.userId); }
  @Post('circle/following') followCircleUsers(@Body() dto: CircleFollowingDto, @CurrentPrincipal() p: AuthPrincipal) { return this.customer.followCircleUsers(p.userId, dto.userIds); }
  @Post('circle/picks') circlePicks(@Body() dto: CirclePicksDto, @CurrentPrincipal() p: AuthPrincipal) { return this.customer.circlePicks(p.userId, dto.branchIds); }
  @Post('vibe/reviews/:id/reply') replyVibe(@Param('id') id: string, @Body() body: { reply: string; senderName?: string }, @CurrentPrincipal() p: AuthPrincipal) { return this.customer.replyVibeReview(id, body.reply, body.senderName, ownBusiness(p)); }
  @Post('vibe/reviews/:id/report') reportVibe(@Param('id') id: string, @Body() body: { reason?: string }) { return this.customer.reportVibeReview(id, body.reason); }
  @Get('chat/badges') badges(@CurrentPrincipal() p: AuthPrincipal) { return this.customer.getLaneBadges(ownBusiness(p)); }
  @Get('chat') laneChat(@CurrentPrincipal() p: AuthPrincipal, @Query('businessId') businessId?: string) { return this.customer.getLaneChatFor(p, businessId); }
  @Get('chat/feed') customerChatFeed(@CurrentPrincipal() p: AuthPrincipal) { return this.customer.getAuthenticatedChatFeed(p.userId); }
  @Public()
  @Sse('chat/stream') chatStream(): Observable<MessageEvent> { return this.customer.chatSignals(); }
  @Get('chat/threads/:id') getChatThread(@CurrentPrincipal() p: AuthPrincipal, @Param('id') id: string) { return this.customer.authorizeChatThread(id, p); }
  @Delete('chat/threads/:id') async deleteChatThread(@CurrentPrincipal() p: AuthPrincipal, @Param('id') id: string) { const { thread } = await this.customer.authorizeChatThread(id, p); return this.customer.deleteChatThread(id, thread.businessId); }
  @Post('chat/threads') createChatThread(@CurrentPrincipal() p: AuthPrincipal, @Body() body: { businessId?: string; customerId?: string; customerName: string; customerPhone?: string; channel?: string; initialMessage?: string; sender?: 'BUSINESS' | 'CUSTOMER'; senderName?: string }) { return this.customer.createAuthenticatedChatThread(p, body); }
  @Post('chat/threads/:id/messages') async sendChatMessage(@CurrentPrincipal() p: AuthPrincipal, @Param('id') id: string, @Body() body: { businessId?: string; text: string; sender?: 'BUSINESS' | 'CUSTOMER'; senderName?: string; type?: string; metadata?: Record<string, unknown> }) { const { thread } = await this.customer.authorizeChatThread(id, p); const asBusiness = p.businessId === thread.businessId && body.sender !== 'CUSTOMER'; const imageUrl = body.metadata?.imageUrl; return this.customer.sendChatMessage(id, asBusiness ? { ...body, businessId: thread.businessId, sender: 'BUSINESS' } : { text: body.text, businessId: thread.businessId, sender: 'CUSTOMER', type: body.type === 'image' ? 'image' : 'text', metadata: typeof imageUrl === 'string' ? { imageUrl } : {} }); }

  @Post('chat/media') uploadChatImage(@Body() body: { image: string }) { return saveMediaImage(body.image || '', 'chat').then(imageUrl => ({ imageUrl })); }

  @Post('chat/threads/:id/seen') async markChatThreadSeen(@CurrentPrincipal() p: AuthPrincipal, @Param('id') id: string, @Body() body: { businessId?: string; reader?: 'BUSINESS' | 'CUSTOMER' }) { const { thread } = await this.customer.authorizeChatThread(id, p); return this.customer.markChatThreadSeen(id, { businessId: thread.businessId, reader: p.businessId === thread.businessId && body.reader !== 'CUSTOMER' ? 'BUSINESS' : 'CUSTOMER' }); }
  @Post('chat/statuses/upload')
  async uploadChatStatusImage(@Body() body: { image?: string; dataUrl?: string }) {
    const mediaUrl = await saveMediaImage(body?.image || body?.dataUrl || '', 'statuses');
    return { mediaUrl, url: mediaUrl };
  }
  @Post('chat/statuses') createChatStatus(@CurrentPrincipal() p: AuthPrincipal, @Body() body: { businessId?: string; title: string; caption: string; mediaUrl?: string; bgColor?: string; category?: string }) { return this.customer.createChatStatus({ ...body, businessId: ownBusiness(p) }); }
  @Delete('chat/statuses/:id') deleteChatStatus(@CurrentPrincipal() p: AuthPrincipal, @Param('id') id: string) { return this.customer.deleteChatStatus(id, ownBusiness(p)); }
  @Post('chat/campaigns') runChatCampaign(@CurrentPrincipal() p: AuthPrincipal, @Body() body: { businessId?: string; name: string; audienceSegment: string; channel?: string; message: string; offerCode?: string }) { return this.customer.runChatCampaign({ ...body, businessId: ownBusiness(p) }); }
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

  @Post('kirana/products')
  addKiranaProduct(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: any) {
    return this.customer.addKiranaProduct({ ...dto, businessId: ownBusiness(p) });
  }

  @Post('kirana/orders')
  createKiranaOrder(@Body() dto: any) {
    return this.customer.createKiranaOrder(dto);
  }

  @Post('kirana/manual-bill')
  recordKiranaManualBill(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: any) {
    return this.customer.recordKiranaManualBill({ ...dto, businessId: ownBusiness(p) });
  }

  @Get('kirana/orders')
  listKiranaOrders(@CurrentPrincipal() p: AuthPrincipal, @Query('phone') phone?: string, @Query('customerPhone') customerPhone?: string) {
    return this.customer.listKiranaOrders(ownBusiness(p), customerPhone || phone);
  }

  @Get('kirana/customers')
  listKiranaCustomers(@CurrentPrincipal() p: AuthPrincipal) {
    return this.customer.listKiranaCustomers(ownBusiness(p));
  }

  @Get('kirana/suppliers')
  listKiranaSuppliers(@CurrentPrincipal() p: AuthPrincipal) {
    return this.customer.listKiranaSuppliers(ownBusiness(p));
  }

  @Get('kirana/low-stock')
  listKiranaLowStock(@CurrentPrincipal() p: AuthPrincipal) {
    return this.customer.listKiranaLowStock(ownBusiness(p));
  }

  @Get('kirana/orders/:id')
  async getKiranaOrder(@CurrentPrincipal() p: AuthPrincipal, @Param('id') id: string) {
    const order: any = await this.customer.getKiranaOrderById(id);
    if (order && order.businessId !== ownBusiness(p)) throw new ForbiddenException('This order belongs to another business.');
    return order;
  }

  @Post('kirana/orders/:id/create-bill')
  async createKiranaBill(@CurrentPrincipal() p: AuthPrincipal, @Param('id') id: string, @Body() dto: any) {
    const order: any = await this.customer.getKiranaOrderById(id);
    if (order && order.businessId !== ownBusiness(p)) throw new ForbiddenException('This order belongs to another business.');
    return this.customer.createKiranaBill(id, ownBusiness(p), dto);
  }

  @Get('notifications')
  notifications(@Query('phone') phone?: string, @CurrentPrincipal() p?: AuthPrincipal) {
    if (p?.userId) {
      return this.customer.getCustomerNotifications(p.userId);
    }
    return this.customer.getNotifications(phone);
  }
  @Get('orders')
  listOrders(
    @CurrentPrincipal() p: AuthPrincipal,
    @Query('afterId', new ParseUUIDPipe({ optional: true })) afterId?: string,
  ) {
    return this.customer.listOrders(p.userId, afterId);
  }
  @Get('stamp-offers') stampOffers(@CurrentPrincipal() p: AuthPrincipal, @Query('businessId') businessId?: string) { return this.customer.stampOffers(p.userId, businessId); }
  @Post('stamp-offers/:id/claim') claimStampOffer(@CurrentPrincipal() p: AuthPrincipal, @Param('id', new ParseUUIDPipe()) id: string) { return this.customer.claimStampOffer(p.userId, id); }
  @Get('stamp-cards') stampCards(@CurrentPrincipal() p: AuthPrincipal) { return this.customer.stampCards(p.userId); }
  @Get('loyalty/terms') loyaltyTerms(@CurrentPrincipal() p: AuthPrincipal) { return this.customer.getLoyaltyTerms(p.userId); }
  @Get('orders/:id') order(@CurrentPrincipal() p: AuthPrincipal, @Param('id') id: string) { return this.customer.order(p.userId, id); }
  @Post('orders/:id/cancel') cancelOrder(@CurrentPrincipal() p: AuthPrincipal, @Param('id') id: string, @Body() body?: { reason?: string }) { return this.customer.cancelOrder(p.userId, id, body?.reason); }
  @Post('notifications/:id/read') markRead(@CurrentPrincipal() p: AuthPrincipal, @Param('id') id: string) { return this.customer.updateNotificationState(p.userId, 'read', id); }
  @Post('notifications/read-all') markAllRead(@CurrentPrincipal() p: AuthPrincipal) { return this.customer.updateNotificationState(p.userId, 'read-all'); }
  @Delete('notifications') clearNotifications(@CurrentPrincipal() p: AuthPrincipal) { return this.customer.updateNotificationState(p.userId, 'clear'); }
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
