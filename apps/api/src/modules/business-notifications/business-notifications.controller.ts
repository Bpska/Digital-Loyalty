import { Body, Controller, ForbiddenException, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ArrayMaxSize, ArrayUnique, IsArray, IsUUID } from 'class-validator';
import { CurrentPrincipal } from '../../common/auth/current-principal.decorator';
import type { AuthPrincipal } from '../../common/http/request-context';
import { BusinessNotificationsService } from './business-notifications.service';

class ReadNotificationsDto {
  @IsArray() @ArrayMaxSize(200) @ArrayUnique() @IsUUID('all', { each: true }) ids!: string[];
}

@ApiTags('business-notifications') @ApiBearerAuth() @Controller('business/notifications')
export class BusinessNotificationsController {
  constructor(private readonly service: BusinessNotificationsService) {}
  private owner(p: AuthPrincipal) {
    if (!p.businessId || !['OWNER', 'ADMIN', 'MANAGER'].includes(p.membershipRole || '')) throw new ForbiddenException('Business owner access is required');
    return p.businessId;
  }
  @Get() list(@CurrentPrincipal() p: AuthPrincipal) { return this.service.list(this.owner(p), p.userId); }
  @Post('read') read(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: ReadNotificationsDto) { return this.service.markRead(this.owner(p), p.userId, dto.ids); }
  @Post(':id/dismiss') dismiss(@CurrentPrincipal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string) { return this.service.dismiss(this.owner(p), p.userId, id); }
}
