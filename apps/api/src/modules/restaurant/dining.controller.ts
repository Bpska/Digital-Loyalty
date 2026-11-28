import { Body, Controller, Get, Headers, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { CurrentPrincipal } from '../../common/auth/current-principal.decorator';
import { Public } from '../../common/auth/public.decorator';
import type { AuthPrincipal } from '../../common/http/request-context';
import { DiningService } from './dining.service';
import { DiningTableQuery, SubmitDiningOrder } from './dining.dto';

@Controller('customer/dining')
export class DiningController {
  constructor(private readonly service: DiningService) {}
  @Public() @Get('businesses') list() { return this.service.list(); }
  @Public() @Get('businesses/:businessId/menu') menu(@Param('businessId') businessId: string, @Query('branchId') branchId?: string) { return this.service.menu(businessId, branchId); }
  @Public() @Get('resolve') resolve(@Query() q: DiningTableQuery) { return this.service.menu(q.businessId, q.branchId, q); }
  @Post('coupon-quote') quoteCoupon(@Body() dto: SubmitDiningOrder) { return this.service.quoteCoupon(dto); }
  @Post('orders') submit(@CurrentPrincipal() p: AuthPrincipal, @Headers('idempotency-key') key: string, @Body() dto: SubmitDiningOrder) { return this.service.submit(p.userId, key, dto); }
  @Get('orders/:id') order(@CurrentPrincipal() p: AuthPrincipal, @Param('id', new ParseUUIDPipe()) id: string) { return this.service.order(p.userId, id); }
}
