import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SuperAdminGuard } from '../../common/auth/super-admin.guard';
import { RequirePlatformPermission } from '../../common/auth/require-platform-permission.decorator';
import { CurrentPrincipal } from '../../common/auth/current-principal.decorator';
import type { AuthPrincipal } from '../../common/http/request-context';
import { SystemHealthQueryService } from './system-health-query.service';

@ApiTags('super-admin-system-health')
@ApiBearerAuth()
@UseGuards(SuperAdminGuard)
@Controller('admin/system-health')
export class SystemHealthController {
  constructor(private readonly query: SystemHealthQueryService) {}

  @Get('overview')
  @RequirePlatformPermission('health:read')
  @ApiOperation({ summary: 'Master Panel System Health overview' })
  overview(@Query('environment') environment?: string, @Query('range') range?: string) {
    return this.query.getOverview(environment, range);
  }

  @Get('infrastructure')
  @RequirePlatformPermission('health:read')
  @ApiOperation({ summary: 'Host, container, cache, queue, and dependency health' })
  infrastructure(@Query('environment') environment?: string) {
    return this.query.getInfrastructure(environment);
  }

  @Get('apis')
  @RequirePlatformPermission('health:read')
  @ApiOperation({ summary: 'Per-route HTTP metrics, 1s/60s/avg RPS, regressions, and synthetic probes' })
  apis(@Query('environment') environment?: string, @Query('range') range?: string) {
    return this.query.getApis(environment, range);
  }

  @Get('database')
  @RequirePlatformPermission('health:read')
  @ApiOperation({ summary: 'PostgreSQL pool, latency, locks, deadlocks, and storage metrics' })
  database(@Query('environment') environment?: string) {
    return this.query.getDatabase(environment);
  }

  @Get('backups')
  @RequirePlatformPermission('health:read')
  @ApiOperation({ summary: 'Backup policy, restorable point, RPO/RTO, and isolated restore drills' })
  backups(@Query('environment') environment?: string) {
    return this.query.getBackups(environment);
  }

  @Get('security')
  @RequirePlatformPermission('health:read')
  @ApiOperation({ summary: 'Security signal coverage and active findings' })
  security(@Query('environment') environment?: string) {
    return this.query.getSecurity(environment);
  }

  @Get('incidents')
  @RequirePlatformPermission('health:read')
  @ApiOperation({ summary: 'Deduplicated system incidents and alert history' })
  incidents(@Query('environment') environment?: string) {
    return this.query.getIncidents(environment);
  }

  @Post('collect')
  @RequirePlatformPermission('health:manage')
  @ApiOperation({ summary: 'Trigger immediate infrastructure, DB, and security telemetry collection' })
  collect() {
    return this.query.triggerCollect();
  }

  @Post('probes/run')
  @RequirePlatformPermission('health:manage')
  @ApiOperation({ summary: 'Run safe synthetic uptime and journey probes' })
  runProbes() {
    return this.query.triggerProbes();
  }

  @Post('backups/run')
  @RequirePlatformPermission('health:manage')
  @ApiOperation({ summary: 'Trigger PostgreSQL backup snapshot' })
  runBackup(@CurrentPrincipal() principal: AuthPrincipal, @Query('environment') environment?: string) {
    return this.query.triggerBackup(principal, environment);
  }

  @Post('restore-drill')
  @RequirePlatformPermission('health:manage')
  @ApiOperation({ summary: 'Run automated isolated restore & invariant validation drill' })
  runRestoreDrill(@CurrentPrincipal() principal: AuthPrincipal, @Query('environment') environment?: string) {
    return this.query.triggerRestoreDrill(principal, environment);
  }

  @Patch('incidents/:id')
  @RequirePlatformPermission('health:manage')
  @ApiOperation({ summary: 'Acknowledge or resolve a system incident (audited)' })
  updateIncident(
    @CurrentPrincipal() principal: AuthPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { status: 'ACKNOWLEDGED' | 'RESOLVED'; note?: string },
  ) {
    return this.query.updateIncidentStatus(principal, id, body);
  }
}
