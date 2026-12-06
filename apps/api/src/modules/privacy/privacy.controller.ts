import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { FastifyRequest } from 'fastify';
import { CurrentPrincipal } from '../../common/auth/current-principal.decorator';
import { RequirePlatformPermission } from '../../common/auth/require-platform-permission.decorator';
import { SuperAdminGuard } from '../../common/auth/super-admin.guard';
import type { AuthPrincipal } from '../../common/http/request-context';
import { PrivacyService } from './privacy.service';

@ApiTags('customer-privacy')
@ApiBearerAuth()
@Controller('customer/privacy')
export class CustomerPrivacyController {
  constructor(private readonly privacy: PrivacyService) {}

  @Get('center')
  getCenter(@CurrentPrincipal() p: AuthPrincipal) {
    return this.privacy.getCustomerPrivacyCenter(p.userId);
  }

  @Put('consents')
  updateConsents(
    @CurrentPrincipal() p: AuthPrincipal,
    @Req() req: FastifyRequest,
    @Body()
    body: {
      consents: Record<string, boolean>;
      source?: string;
      policyVersion?: string;
    },
  ) {
    return this.privacy.updateCustomerConsents(p.userId, body.consents ?? {}, {
      source: body.source || 'MOBILE',
      ...(body.policyVersion ? { policyVersion: body.policyVersion } : {}),
      ipAddress: req.ip,
      ...(typeof req.headers['user-agent'] === 'string' ? { userAgent: req.headers['user-agent'] } : {}),
    });
  }

  @Get('export')
  exportData(@CurrentPrincipal() p: AuthPrincipal) {
    return this.privacy.exportCustomerData(p.userId);
  }

  @Delete('erasure')
  requestErasure(
    @CurrentPrincipal() p: AuthPrincipal,
    @Body() body?: { reason?: string },
  ) {
    return this.privacy.eraseCustomerAccount(p.userId, body?.reason);
  }

  @Post('grievance')
  submitGrievance(
    @CurrentPrincipal() p: AuthPrincipal,
    @Body() body: { details: string; requestType?: 'GRIEVANCE' | 'CORRECTION' },
  ) {
    return this.privacy.submitGrievance(p.userId, body.details || '', body.requestType || 'GRIEVANCE');
  }
}

@ApiTags('admin-privacy-compliance')
@ApiBearerAuth()
@UseGuards(SuperAdminGuard)
@Controller('admin/privacy')
export class AdminPrivacyController {
  constructor(private readonly privacy: PrivacyService) {}

  @Get('overview')
  @RequirePlatformPermission('privacy:read')
  getOverview() {
    return this.privacy.getAdminComplianceOverview();
  }

  @Get('requests')
  @RequirePlatformPermission('privacy:read')
  listRequests(@Query('status') status?: string, @Query('requestType') requestType?: string) {
    return this.privacy.listPrivacyRequests(status, requestType);
  }

  @Patch('requests/:id')
  @RequirePlatformPermission('privacy:manage')
  processRequest(
    @CurrentPrincipal() p: AuthPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { status: 'IN_PROGRESS' | 'COMPLETED' | 'REJECTED'; resolutionNote?: string },
  ) {
    return this.privacy.processPrivacyRequest(p.userId, id, body);
  }

  @Post('retention/sweep')
  @RequirePlatformPermission('privacy:manage')
  runRetentionSweep() {
    return this.privacy.runRetentionSweep();
  }

  @Get('incidents')
  @RequirePlatformPermission('privacy:read')
  listIncidents(@Query('regime') regime?: string, @Query('status') status?: string) {
    return this.privacy.listComplianceIncidents(regime, status);
  }

  @Post('incidents')
  @RequirePlatformPermission('privacy:manage')
  createIncident(
    @CurrentPrincipal() p: AuthPrincipal,
    @Body()
    body: {
      environment?: string;
      regime: 'CERT_IN' | 'DPDP_BREACH';
      category: string;
      severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
      title: string;
      description: string;
      affectedServices?: string[];
      affectedUserCount?: number;
      personalDataAffected?: boolean;
      remediationSteps?: string;
    },
  ) {
    return this.privacy.createComplianceIncident(p.userId, body);
  }

  @Patch('incidents/:id')
  @RequirePlatformPermission('privacy:manage')
  advanceIncident(
    @CurrentPrincipal() p: AuthPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body()
    body: {
      status: 'ACKNOWLEDGED' | 'REPORTED' | 'USER_NOTIFIED' | 'RESOLVED';
      regulatorReference?: string;
      remediationSteps?: string;
    },
  ) {
    return this.privacy.advanceComplianceIncident(p.userId, id, body);
  }
}
