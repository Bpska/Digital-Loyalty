import { Body, Controller, Get, Headers, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { CurrentPrincipal, OptionalPrincipal } from '../../common/auth/current-principal.decorator';
import { Public } from '../../common/auth/public.decorator';
import type { AuthPrincipal } from '../../common/http/request-context';
import { DiningService } from './dining.service';
import { ConfirmDiningAddition, DiningTableQuery, QuoteDiningAddition, SubmitDiningOrder } from './dining.dto';

@Controller('customer/dining')
export class DiningController {
  constructor(private readonly service: DiningService) {}
  @Public() @Get('businesses') list() { return this.service.list(); }
  @Public() @Get('businesses/:businessId/menu') menu(@Param('businessId') businessId: string, @Query('branchId') branchId?: string, @OptionalPrincipal() p?: AuthPrincipal) { return this.service.menu(businessId, branchId, undefined, p?.userId); }
  @Public() @Get('resolve') resolve(@Query() q: DiningTableQuery, @OptionalPrincipal() p?: AuthPrincipal) { return this.service.menu(q.businessId, q.branchId, q, p?.userId); }
  @Post('coupon-quote') quoteCoupon(@Body() dto: SubmitDiningOrder) { return this.service.quoteCoupon(dto); }
  @Post('orders') submit(@CurrentPrincipal() p: AuthPrincipal, @Headers('idempotency-key') key: string, @Body() dto: SubmitDiningOrder) { return this.service.submit(p.userId, key, dto); }
  @Get('orders/:id') order(@CurrentPrincipal() p: AuthPrincipal, @Param('id', new ParseUUIDPipe()) id: string) { return this.service.order(p.userId, id); }
  @Post('orders/:id/additions/quote') quoteAddition(@CurrentPrincipal() p: AuthPrincipal, @Param('id', new ParseUUIDPipe()) id: string, @Body() dto: QuoteDiningAddition) { return this.service.quoteAddition(p.userId, id, dto); }
  @Post('orders/:id/additions') addItems(@CurrentPrincipal() p: AuthPrincipal, @Param('id', new ParseUUIDPipe()) id: string, @Headers('idempotency-key') key: string, @Body() dto: ConfirmDiningAddition) { return this.service.addItems(p.userId, id, key, dto); }
}
