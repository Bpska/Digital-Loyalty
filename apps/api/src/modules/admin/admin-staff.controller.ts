import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SuperAdminGuard } from '../../common/auth/super-admin.guard';
import { RequirePlatformPermission } from '../../common/auth/require-platform-permission.decorator';
import { CurrentPrincipal } from '../../common/auth/current-principal.decorator';
import type { AuthPrincipal } from '../../common/http/request-context';
import { AdminStaffService } from './admin-staff.service';
import {
  CreateStaffDto,
  StaffOptionsDto,
  StaffQueryDto,
  UpdateStaffDto,
} from './admin-staff.dto';

@ApiTags('super-admin-staff')
@ApiBearerAuth()
@Controller('admin/staff')
@UseGuards(SuperAdminGuard)
export class AdminStaffController {
  constructor(private readonly staff: AdminStaffService) {}

  @Get()
  @RequirePlatformPermission('staff:read')
  @ApiOperation({ summary: 'List internal company staff accounts (never business owners/employees)' })
  list(@Query() query: StaffQueryDto): ReturnType<AdminStaffService['list']> {
    return this.staff.list(query);
  }

  @Get('options')
  @RequirePlatformPermission('staff:manage')
  @ApiOperation({ summary: 'Search eligible non-staff accounts and role catalog for internal onboarding' })
  options(@Query() query: StaffOptionsDto): ReturnType<AdminStaffService['options']> {
    return this.staff.options(query);
  }

  @Get(':id')
  @RequirePlatformPermission('staff:read')
  @ApiOperation({ summary: 'Get internal staff profile, permissions, and audit history' })
  detail(@Param('id', ParseUUIDPipe) id: string): ReturnType<AdminStaffService['detail']> {
    return this.staff.detail(id);
  }

  @Post()
  @RequirePlatformPermission('staff:manage')
  @ApiOperation({ summary: 'Invite or onboard a new internal company staff member' })
  create(
    @CurrentPrincipal() principal: AuthPrincipal,
    @Body() dto: CreateStaffDto,
  ): ReturnType<AdminStaffService['create']> {
    return this.staff.create(principal, dto);
  }

  @Patch(':id')
  @RequirePlatformPermission('staff:manage')
  @ApiOperation({ summary: 'Update internal staff details, role, permissions, or activation status' })
  update(
    @CurrentPrincipal() principal: AuthPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateStaffDto,
  ): ReturnType<AdminStaffService['update']> {
    return this.staff.update(principal, id, dto);
  }

  @Delete(':id')
  @RequirePlatformPermission('staff:manage')
  @ApiOperation({ summary: 'Remove internal staff access (preserves separate business memberships)' })
  remove(
    @CurrentPrincipal() principal: AuthPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body?: { reason?: string },
    @Query('reason') queryReason?: string,
  ): ReturnType<AdminStaffService['remove']> {
    return this.staff.remove(principal, id, body?.reason ?? queryReason);
  }
}
