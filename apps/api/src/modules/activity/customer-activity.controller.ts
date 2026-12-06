import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentPrincipal } from '../../common/auth/current-principal.decorator';
import type { AuthPrincipal } from '../../common/http/request-context';
import { ActivityService, type CartFunnelEventInput, type ScreenActivityInput } from './activity.service';

@ApiTags('customer-activity')
@ApiBearerAuth()
@Controller('customer/activity')
export class CustomerActivityController {
  constructor(private readonly activity: ActivityService) {}

  @Post('screens/batch')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Ingest authenticated mobile customer screen activity batch (idempotent)' })
  recordScreenEvents(
    @CurrentPrincipal() principal: AuthPrincipal,
    @Body() body: { events?: ScreenActivityInput[] },
  ) {
    return this.activity.recordScreenEvents(principal.userId, body?.events ?? []);
  }

  @Post('cart-events/batch')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Ingest authenticated mobile customer cart and checkout funnel events (idempotent)' })
  recordCartFunnelEvents(
    @CurrentPrincipal() principal: AuthPrincipal,
    @Body() body: { events?: CartFunnelEventInput[] },
  ) {
    return this.activity.recordCartFunnelEvents(principal.userId, body?.events ?? []);
  }
}
