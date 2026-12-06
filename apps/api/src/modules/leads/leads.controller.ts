import { Body, Controller, Get, Post, Patch, Param, Query, ParseUUIDPipe, UseGuards, Module } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { SuperAdminGuard } from '../../common/auth/super-admin.guard';
import { RequirePlatformPermission as Permit } from '../../common/auth/require-platform-permission.decorator';
import { CurrentPrincipal } from '../../common/auth/current-principal.decorator';
import type { AuthPrincipal } from '../../common/http/request-context';
import { LeadsService } from './leads.service';
import { AssignLeadDto, CreateLeadDto, LeadContactDto, LeadPermissionsDto, LeadQueryDto, LogLeadCallDto, UpdateLeadDto } from './leads.dto';

@ApiTags('platform-leads') @ApiBearerAuth() @Controller('admin/leads') @UseGuards(SuperAdminGuard)
export class LeadsController {
  constructor(private readonly leads: LeadsService) {}
  @Get() @Permit('leads:read') list(@CurrentPrincipal() actor: AuthPrincipal, @Query() q: LeadQueryDto) { return this.leads.list(q,actor); }
  @Get('options') @Permit('leads:read') options() { return this.leads.options(); }
  @Get('duplicates') @Permit('leads:read') duplicates(@Query() q: LeadContactDto) { return this.leads.duplicates(q); }
  @Get('overview') @Permit('leads:read','leads:overview') overview(@Query() q: LeadQueryDto) { return this.leads.overview(q); }
  @Get('business-overview') @Permit('leads:read','leads:overview') businessOverview(@Query() q: LeadQueryDto) { return this.leads.businessOverview(q); }
  @Get('business-overview/drilldown') @Permit('leads:read','leads:overview') businessOverviewDrilldown(@Query() q: LeadQueryDto) { return this.leads.businessOverviewDrilldown(q); }
  @Get('access') @Permit('access:manage') access() { return this.leads.access(); }
  @Patch('access/:userId') @Permit('access:manage') permissions(@CurrentPrincipal() actor:AuthPrincipal,@Param('userId',ParseUUIDPipe) userId:string,@Body() dto:LeadPermissionsDto) { return this.leads.setPermissions(actor,userId,dto); }
  @Post() @Permit('leads:read','leads:create') create(@CurrentPrincipal() actor: AuthPrincipal,@Body() dto: CreateLeadDto) { return this.leads.create(actor,dto); }
  @Get(':id') @Permit('leads:read') detail(@Param('id',ParseUUIDPipe) id: string,@Query() q: LeadQueryDto) { return this.leads.detail(id,q); }
  @Patch(':id') @Permit('leads:read','leads:edit') update(@CurrentPrincipal() actor: AuthPrincipal,@Param('id',ParseUUIDPipe) id: string,@Body() dto: UpdateLeadDto) { return this.leads.update(actor,id,dto); }
  @Patch(':id/assignment') @Permit('leads:read','leads:assign') assign(@CurrentPrincipal() actor: AuthPrincipal,@Param('id',ParseUUIDPipe) id: string,@Body() dto: AssignLeadDto) { return this.leads.update(actor,id,dto); }
  @Post(':id/calls') @Permit('leads:read','leads:call') call(@CurrentPrincipal() actor: AuthPrincipal,@Param('id',ParseUUIDPipe) id: string,@Body() dto: LogLeadCallDto) { return this.leads.call(actor,id,dto); }
}
@Module({ controllers:[LeadsController],providers:[LeadsService] })
export class LeadsModule {}
