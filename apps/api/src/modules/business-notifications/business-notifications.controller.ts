import { Body, Controller, ForbiddenException, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ArrayMaxSize, ArrayUnique, IsArray, IsUUID } from 'class-validator';
import { CurrentPrincipal } from '../../common/auth/current-principal.decorator';
import type { AuthPrincipal } from '../../common/http/request-context';
import { BusinessNotificationsService } from './business-notifications.service';

const BILLING_ITEMS = ['billing-tables', 'billing-bill'];

class ReadNotificationsDto {
  @IsArray() @ArrayMaxSize(200) @ArrayUnique() @IsUUID('all', { each: true }) ids!: string[];
}

@ApiTags('business-notifications') @ApiBearerAuth() @Controller('business/notifications')
export class BusinessNotificationsController {
  constructor(private readonly service: BusinessNotificationsService) {}
  /** Owners and managers get every alert; a staff login that takes payments gets bill requests. */
  private reader(p: AuthPrincipal) {
    if (p.businessId && ['OWNER', 'ADMIN', 'MANAGER'].includes(p.membershipRole || '')) return { businessId: p.businessId, billRequestsOnly: false };
    if (p.businessId && p.staffPanel?.allowedItems.some((id) => BILLING_ITEMS.includes(id))) return { businessId: p.businessId, billRequestsOnly: true };
    throw new ForbiddenException('Business owner access is required');
  }
  @Get() list(@CurrentPrincipal() p: AuthPrincipal) { const who = this.reader(p); return this.service.list(who.businessId, p.userId, who.billRequestsOnly); }
  @Post('read') read(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: ReadNotificationsDto) { const who = this.reader(p); return this.service.markRead(who.businessId, p.userId, dto.ids, who.billRequestsOnly); }
  @Post(':id/dismiss') dismiss(@CurrentPrincipal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string) { const who = this.reader(p); return this.service.dismiss(who.businessId, p.userId, id, who.billRequestsOnly); }
}
