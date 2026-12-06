import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { SuperAdminGuard } from '../../common/auth/super-admin.guard';
import { RequirePlatformPermission } from '../../common/auth/require-platform-permission.decorator';
import { CurrentPrincipal } from '../../common/auth/current-principal.decorator';
import type { AuthPrincipal } from '../../common/http/request-context';
import {
  CreateAgentDto,
  RevokeAgentDto,
  UpdateAccessDto,
} from './admin-control.dto';
import { AdminControlService } from './admin-control.service';

@Controller('admin/control')
@UseGuards(SuperAdminGuard)
export class AdminControlController {
  constructor(private readonly control: AdminControlService) {}
  @Get('overview')
  @RequirePlatformPermission('overview:read')
  overview() {
    return this.control.overview();
  }
  @Get('access')
  @RequirePlatformPermission('access:manage')
  access(@Query('search') search?: string) {
    return this.control.access(search);
  }
  @Patch('access/:id')
  @RequirePlatformPermission('access:manage')
  accessUpdate(
    @CurrentPrincipal() p: AuthPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAccessDto
  ) {
    return this.control.updateAccess(p.userId, id, dto);
  }
  @Get('agents')
  @RequirePlatformPermission('agents:manage')
  agents() {
    return this.control.agents();
  }
  @Post('agents')
  @RequirePlatformPermission('agents:manage')
  createAgent(
    @CurrentPrincipal() p: AuthPrincipal,
    @Body() dto: CreateAgentDto
  ) {
    return this.control.createAgent(p.userId, dto);
  }
  @Post('agents/:id/revoke')
  @RequirePlatformPermission('agents:manage')
  revokeAgent(
    @CurrentPrincipal() p: AuthPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RevokeAgentDto
  ) {
    return this.control.revokeAgent(p.userId, id, dto.reason);
  }
}
