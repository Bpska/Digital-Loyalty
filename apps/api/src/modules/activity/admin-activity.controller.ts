import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SuperAdminGuard } from '../../common/auth/super-admin.guard';
import { RequirePlatformPermission } from '../../common/auth/require-platform-permission.decorator';
import { ActivityService } from './activity.service';

@ApiTags('super-admin-activity')
@ApiBearerAuth()
@UseGuards(SuperAdminGuard)
@RequirePlatformPermission('user_activity:read')
@Controller('admin/activity')
export class AdminActivityController {
  constructor(private readonly activity: ActivityService) {}

  @Get('mobile-usage')
  @ApiOperation({ summary: 'List paginated customer mobile app usage and per-screen active durations' })
  getMobileUsage(
    @Query('customer') customer?: string,
    @Query('businessId') businessId?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.activity.getMobileUsageReport({ customer, businessId, from, to, page, limit });
  }

  @Get('cart-checkout')
  @ApiOperation({ summary: 'List paginated customer cart & checkout funnel items with abandonment evaluation' })
  getCartCheckout(
    @Query('customer') customer?: string,
    @Query('businessId') businessId?: string,
    @Query('itemType') itemType?: string,
    @Query('status') status?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('abandonHours') abandonHours?: number,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.activity.getCartCheckoutReport({
      customer,
      businessId,
      itemType,
      status,
      from,
      to,
      abandonHours,
      page,
      limit,
    });
  }

  @Get('cart-checkout/:id')
  @ApiOperation({ summary: 'Get cart funnel item details and full ordered event timeline' })
  getCartCheckoutDetail(
    @Param('id') id: string,
    @Query('abandonHours') abandonHours?: number,
  ) {
    return this.activity.getCartFunnelItemDetail(id, abandonHours);
  }
}
