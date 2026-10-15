import { Body, Controller, Get, Headers, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiTags } from '@nestjs/swagger';
import { CurrentPrincipal } from '../../common/auth/current-principal.decorator';
import { RequirePack } from '../../common/auth/require-pack.decorator';
import { RequirePermission } from '../../common/auth/require-permission.decorator';
import type { AuthPrincipal } from '../../common/http/request-context';
import { AriCalendarQueryDto, BulkUpdateAriDto, GenerateAriDto } from './dto/hotel-ari.dto';
import { HotelAriService } from './hotel-ari.service';

@ApiTags('business-hotel-ari') @ApiBearerAuth() @RequirePack('HOTEL') @Controller('business/hotel/properties/:propertyId/ari')
export class HotelAriController {
  constructor(private readonly ari: HotelAriService) {}
  @Get() @RequirePermission('catalogue:read') calendar(@CurrentPrincipal() p: AuthPrincipal, @Param('propertyId', ParseUUIDPipe) propertyId: string, @Query() query: AriCalendarQueryDto) { return this.ari.calendar(p.businessId!, propertyId, query); }
  @Post('generate') @RequirePermission('catalogue:manage') @ApiHeader({ name: 'Idempotency-Key', required: true }) generate(@CurrentPrincipal() p: AuthPrincipal, @Headers('idempotency-key') key: string, @Param('propertyId', ParseUUIDPipe) propertyId: string, @Body() dto: GenerateAriDto) { return this.ari.generate(p.businessId!, p.userId, key, propertyId, dto.days ?? 400); }
  @Post('bulk') @RequirePermission('catalogue:manage') @ApiHeader({ name: 'Idempotency-Key', required: true }) bulk(@CurrentPrincipal() p: AuthPrincipal, @Headers('idempotency-key') key: string, @Param('propertyId', ParseUUIDPipe) propertyId: string, @Body() dto: BulkUpdateAriDto) { return this.ari.bulkUpdate(p.businessId!, p.userId, key, propertyId, dto); }
  @Post('undo-last') @RequirePermission('catalogue:manage') @ApiHeader({ name: 'Idempotency-Key', required: true }) undo(@CurrentPrincipal() p: AuthPrincipal, @Headers('idempotency-key') key: string, @Param('propertyId', ParseUUIDPipe) propertyId: string) { return this.ari.undoLast(p.businessId!, p.userId, key, propertyId); }
}
