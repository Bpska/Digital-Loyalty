import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentPrincipal } from '../../common/auth/current-principal.decorator';
import { Public } from '../../common/auth/public.decorator';
import { RequirePlatformPermission } from '../../common/auth/require-platform-permission.decorator';
import { SuperAdminGuard } from '../../common/auth/super-admin.guard';
import type { AuthPrincipal } from '../../common/http/request-context';
import { SupportService, type SupportTeam } from './support.service';

@ApiTags('customer-support')
@Controller('customer/support')
export class CustomerSupportController {
  constructor(private readonly support: SupportService) {}

  @Get('tickets')
  @ApiBearerAuth()
  myTickets(@CurrentPrincipal() p: AuthPrincipal) {
    return this.support.getCustomerTickets(p.userId);
  }

  @Public()
  @Get('tickets/:ticketNumber')
  ticketByNumber(@Param('ticketNumber') ticketNumber: string, @CurrentPrincipal() p?: AuthPrincipal) {
    return this.support.getCustomerTicketByNumber(ticketNumber, p?.userId);
  }
}

@ApiTags('admin-support')
@ApiBearerAuth()
@UseGuards(SuperAdminGuard)
@Controller('admin/support')
export class AdminSupportController {
  constructor(private readonly support: SupportService) {}

  @Get('overview')
  @RequirePlatformPermission('support:read')
  overview(@Query('team') team?: string) {
    return this.support.getSupervisorOverview(team);
  }

  @Get('shifts')
  @RequirePlatformPermission('support:read')
  shifts(@Query('team') team?: string) {
    return this.support.listShifts(team);
  }

  @Post('shifts')
  @RequirePlatformPermission('support:shifts')
  createShift(
    @CurrentPrincipal() p: AuthPrincipal,
    @Body()
    body: {
      team: SupportTeam;
      dayOfWeek: number;
      startMinute: number;
      endMinute: number;
      timezone?: string;
      assignedUserId?: string | null;
      backupUserId?: string | null;
      agentStatus?: 'ONLINE' | 'BREAK' | 'OFFLINE';
      notes?: string;
    },
  ) {
    return this.support.createShift(p.userId, body);
  }

  @Patch('shifts/:id')
  @RequirePlatformPermission('support:shifts')
  updateShift(
    @CurrentPrincipal() p: AuthPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body()
    body: {
      assignedUserId?: string | null;
      backupUserId?: string | null;
      agentStatus?: 'ONLINE' | 'BREAK' | 'OFFLINE';
      isActive?: boolean;
      notes?: string;
    },
  ) {
    return this.support.updateShift(p.userId, id, body);
  }

  @Delete('shifts/:id')
  @RequirePlatformPermission('support:shifts')
  deleteShift(@CurrentPrincipal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string) {
    return this.support.deleteShift(p.userId, id);
  }

  @Patch('tickets/:id/assign')
  @RequirePlatformPermission('support:manage')
  assignTicket(
    @CurrentPrincipal() p: AuthPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { assignedUserId?: string | null },
  ) {
    return this.support.assignTicket(p.userId, id, body.assignedUserId ?? null);
  }

  @Post('tickets/:id/escalate')
  @RequirePlatformPermission('support:escalate')
  escalateTicket(
    @CurrentPrincipal() p: AuthPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { targetTeam: SupportTeam; reason: string; assignedUserId?: string | null },
  ) {
    return this.support.escalateTicket(p.userId, id, body);
  }

  @Post('tickets/:id/reply')
  @RequirePlatformPermission('support:manage')
  replyTicket(
    @CurrentPrincipal() p: AuthPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { body: string; isInternalNote?: boolean },
  ) {
    return this.support.replyTicket(p.userId, p.platformStaffRole || 'Support Agent', id, body.body, Boolean(body.isInternalNote));
  }

  @Patch('tickets/:id/resolve')
  @RequirePlatformPermission('support:manage')
  resolveTicket(@CurrentPrincipal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string) {
    return this.support.resolveTicket(p.userId, id);
  }

  @Post('handovers')
  @RequirePlatformPermission('support:manage')
  @HttpCode(HttpStatus.CREATED)
  createHandover(
    @CurrentPrincipal() p: AuthPrincipal,
    @Body() body: { team: SupportTeam; toUserId?: string | null; handoverNote: string },
  ) {
    return this.support.createHandover(p.userId, body);
  }
}
