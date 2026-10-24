import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { MembershipRole } from '@prisma/client';
import { CurrentPrincipal } from '../../common/auth/current-principal.decorator';
import type { AuthPrincipal } from '../../common/http/request-context';
import { TenancyService } from './tenancy.service';

export class InviteStaffDto {
  name!: string;
  email!: string;
  phone?: string;
  role!: MembershipRole;
}

export class ToggleModuleDto {
  moduleKey!: string;
  enabled!: boolean;
}

@ApiTags('tenancy')
@ApiBearerAuth()
@Controller('tenancy')
export class TenancyController {
  constructor(private readonly tenancy: TenancyService) {}

  @Get('memberships')
  @ApiOperation({ summary: 'List active businesses available to the current user' })
  memberships(@CurrentPrincipal() principal: AuthPrincipal) {
    return this.tenancy.listMemberships(principal.userId);
  }

  @Get('current')
  @ApiOperation({ summary: 'Get the active tenant derived from the verified access token membership' })
  current(@CurrentPrincipal() principal: AuthPrincipal) {
    return this.tenancy.currentTenant(principal);
  }

  @Get('staff')
  @ApiOperation({ summary: 'List all staff members and invites for the current business' })
  listStaff(@CurrentPrincipal() principal: AuthPrincipal) {
    return this.tenancy.listStaff(principal.businessId!);
  }

  @Post('staff/invite')
  @ApiOperation({ summary: 'Invite or add a team member to the current business' })
  inviteStaff(@CurrentPrincipal() principal: AuthPrincipal, @Body() dto: InviteStaffDto) {
    return this.tenancy.inviteStaff(principal.businessId!, principal.userId, dto);
  }

  @Delete('staff/:membershipId')
  @ApiOperation({ summary: 'Remove a team member from the business' })
  removeStaff(
    @CurrentPrincipal() principal: AuthPrincipal,
    @Param('membershipId', new ParseUUIDPipe()) membershipId: string,
  ) {
    return this.tenancy.removeStaff(principal.businessId!, membershipId);
  }

  @Get('modules')
  @ApiOperation({ summary: 'Get operational module toggles for the current business' })
  getModules(@CurrentPrincipal() principal: AuthPrincipal) {
    return this.tenancy.getModules(principal.businessId!);
  }

  @Post('modules')
  @ApiOperation({ summary: 'Toggle an operational module for the current business' })
  toggleModule(@CurrentPrincipal() principal: AuthPrincipal, @Body() dto: ToggleModuleDto) {
    return this.tenancy.toggleModule(principal.businessId!, dto.moduleKey, dto.enabled);
  }

  @Get('audit-logs')
  @ApiOperation({ summary: 'Get audit logs for the current business' })
  getAuditLogs(@CurrentPrincipal() principal: AuthPrincipal, @Query('limit') limit?: string) {
    const lim = limit ? Number(limit) : 50;
    return this.tenancy.getAuditLogs(principal.businessId!, lim);
  }
}
