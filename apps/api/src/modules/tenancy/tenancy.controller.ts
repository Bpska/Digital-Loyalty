import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { MembershipRole } from '@prisma/client';
import { IsBoolean, IsEmail, IsEnum, IsOptional, IsString, IsUUID, Length, Matches } from 'class-validator';
import { CurrentBusinessId, CurrentPrincipal } from '../../common/auth/current-principal.decorator';
import { RequirePermission } from '../../common/auth/require-permission.decorator';
import type { AuthPrincipal } from '../../common/http/request-context';
import { TenancyService } from './tenancy.service';

export class UpdateTenantDto {
  @IsString()
  @Length(2, 160)
  name!: string;
}

export class UpdateBusinessOpenStatusDto {
  @IsUUID()
  businessId!: string;

  @IsBoolean()
  isOpen!: boolean;
}

export class InviteStaffDto {
  @IsString()
  @Length(2, 160)
  name!: string;
  @IsEmail()
  email!: string;
  @IsOptional()
  @Matches(/^\+[1-9]\d{7,14}$/)
  phone?: string;
  @IsEnum(MembershipRole)
  role!: MembershipRole;
  @IsOptional()
  @IsString()
  @Length(8, 128)
  password?: string;
}

export class UpdateStaffRoleDto {
  @IsEnum(MembershipRole)
  role!: MembershipRole;
}

export class ToggleModuleDto {
  @IsString()
  @Length(1, 100)
  moduleKey!: string;
  @IsBoolean()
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

  @Patch('current')
  @RequirePermission('settings:manage')
  @ApiOperation({ summary: 'Update the active tenant business display name' })
  updateCurrent(@CurrentPrincipal() principal: AuthPrincipal, @Body() dto: UpdateTenantDto) {
    return this.tenancy.updateCurrentTenant(principal, dto.name);
  }

  @Patch('current/open-status')
  @RequirePermission('settings:manage')
  @ApiOperation({ summary: 'Set the customer-facing open or closed status of the active business' })
  updateOpenStatus(@CurrentBusinessId() businessId: string, @Body() dto: UpdateBusinessOpenStatusDto) {
    return this.tenancy.updateOpenStatus(businessId, dto.businessId, dto.isOpen);
  }

  @Get('staff')
  @RequirePermission('settings:manage')
  @ApiOperation({ summary: 'List all staff members and invites for the current business' })
  listStaff(@CurrentBusinessId() businessId: string) {
    return this.tenancy.listStaff(businessId);
  }

  @Post('staff/invite')
  @RequirePermission('settings:manage')
  @ApiOperation({ summary: 'Invite or add a team member to the current business' })
  inviteStaff(@CurrentBusinessId() businessId: string, @CurrentPrincipal() principal: AuthPrincipal, @Body() dto: InviteStaffDto) {
    return this.tenancy.inviteStaff(businessId, principal, dto);
  }

  @Patch('staff/:membershipId')
  @RequirePermission('settings:manage')
  updateStaffRole(
    @CurrentBusinessId() businessId: string,
    @CurrentPrincipal() principal: AuthPrincipal,
    @Param('membershipId', new ParseUUIDPipe()) membershipId: string,
    @Body() dto: UpdateStaffRoleDto,
  ) {
    return this.tenancy.updateStaffRole(businessId, principal, membershipId, dto.role);
  }

  @Delete('staff/:membershipId')
  @RequirePermission('settings:manage')
  @ApiOperation({ summary: 'Remove a team member from the business' })
  removeStaff(
    @CurrentBusinessId() businessId: string,
    @CurrentPrincipal() principal: AuthPrincipal,
    @Param('membershipId', new ParseUUIDPipe()) membershipId: string,
  ) {
    return this.tenancy.removeStaff(businessId, principal, membershipId);
  }

  @Get('modules')
  @RequirePermission('catalogue:read')
  @ApiOperation({ summary: 'Get operational module toggles for the current business' })
  getModules(@CurrentPrincipal() principal: AuthPrincipal) {
    return this.tenancy.getModules(principal.businessId!);
  }

  @Post('modules')
  @RequirePermission('settings:manage')
  @ApiOperation({ summary: 'Toggle an operational module for the current business' })
  toggleModule(@CurrentPrincipal() principal: AuthPrincipal, @Body() dto: ToggleModuleDto) {
    return this.tenancy.toggleModule(principal.businessId!, dto.moduleKey, dto.enabled);
  }

  @Get('audit-logs')
  @RequirePermission('settings:manage')
  @ApiOperation({ summary: 'Get audit logs for the current business' })
  getAuditLogs(@CurrentPrincipal() principal: AuthPrincipal, @Query('limit') limit?: string) {
    const lim = limit ? Number(limit) : 50;
    return this.tenancy.getAuditLogs(principal.businessId!, lim);
  }
}
