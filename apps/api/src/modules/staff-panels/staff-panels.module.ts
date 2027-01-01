import { Module, Controller, Get, Post, Patch, Delete, Param, Body, ParseUUIDPipe } from '@nestjs/common';
import { CurrentPrincipal } from '../../common/auth/current-principal.decorator';
import type { AuthPrincipal } from '../../common/http/request-context';
import { StaffPanelsService } from './staff-panels.service';
import { MakeAdminDto, SaveStaffPanelDto } from './staff-panels.dto';
import { AdminAccessService } from './admin-access.service';
import { Throttle } from '@nestjs/throttler';

@Controller('tenancy/staff-panels')
class StaffPanelsController {
  constructor(private readonly service: StaffPanelsService, private readonly admins: AdminAccessService) {}
  @Throttle({ default: { limit: 5, ttl: 60_000 } }) @Post(':id/admin-code') adminCode(@CurrentPrincipal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string) { return this.admins.requestCode(p, id); }
  @Throttle({ default: { limit: 10, ttl: 60_000 } }) @Post(':id/admin') makeAdmin(@CurrentPrincipal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string, @Body() dto: MakeAdminDto) { return this.admins.makeAdmin(p, id, dto.challengeId, dto.code); }
  @Delete(':id/admin') removeAdmin(@CurrentPrincipal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string) { return this.admins.removeAdmin(p, id); }
  @Get('options') options(@CurrentPrincipal() p: AuthPrincipal) { return this.service.options(p); }
  @Get() list(@CurrentPrincipal() p: AuthPrincipal) { return this.service.list(p); }
  @Post() create(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: SaveStaffPanelDto) { return this.service.save(p, dto); }
  @Patch(':id') update(@CurrentPrincipal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string, @Body() dto: SaveStaffPanelDto) { return this.service.save(p, dto, id); }
  @Delete(':id') remove(@CurrentPrincipal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string) { return this.service.remove(p, id); }
}

@Module({ controllers: [StaffPanelsController], providers: [StaffPanelsService, AdminAccessService] })
export class StaffPanelsModule {}
