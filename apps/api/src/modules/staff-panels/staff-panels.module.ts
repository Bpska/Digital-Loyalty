import { Module, Controller, Get, Post, Patch, Delete, Param, Body, ParseUUIDPipe } from '@nestjs/common';
import { CurrentPrincipal } from '../../common/auth/current-principal.decorator';
import type { AuthPrincipal } from '../../common/http/request-context';
import { StaffPanelsService } from './staff-panels.service';
import { SaveStaffPanelDto } from './staff-panels.dto';

@Controller('tenancy/staff-panels')
class StaffPanelsController {
  constructor(private readonly service: StaffPanelsService) {}
  @Get('options') options(@CurrentPrincipal() p: AuthPrincipal) { return this.service.options(p); }
  @Get() list(@CurrentPrincipal() p: AuthPrincipal) { return this.service.list(p); }
  @Post() create(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: SaveStaffPanelDto) { return this.service.save(p, dto); }
  @Patch(':id') update(@CurrentPrincipal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string, @Body() dto: SaveStaffPanelDto) { return this.service.save(p, dto, id); }
  @Delete(':id') remove(@CurrentPrincipal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string) { return this.service.remove(p, id); }
}

@Module({ controllers: [StaffPanelsController], providers: [StaffPanelsService] })
export class StaffPanelsModule {}
