import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentPrincipal } from '../../common/auth/current-principal.decorator';
import { RequirePermission } from '../../common/auth/require-permission.decorator';
import type { AuthPrincipal } from '../../common/http/request-context';
import { CompleteSetupDto } from './dto/complete-setup.dto';
import { SetupService } from './setup.service';

@ApiTags('business-setup')
@ApiBearerAuth()
@Controller('business/setup')
export class SetupController {
  constructor(private readonly setup: SetupService) {}

  @Get()
  @RequirePermission('catalogue:read')
  @ApiOperation({ summary: 'Setup progress for the authenticated business (branch, tax, terminal, tables, items)' })
  status(@CurrentPrincipal() p: AuthPrincipal) {
    return this.setup.status(p.businessId!);
  }

  @Post('defaults')
  @RequirePermission('settings:manage')
  @ApiOperation({ summary: 'Create missing defaults (branch, stock location, terminal, unit, industry pack). Idempotent.' })
  async defaults(@CurrentPrincipal() p: AuthPrincipal) {
    await this.setup.provisionDefaults(p.businessId!);
    return this.setup.status(p.businessId!);
  }

  @Post()
  @RequirePermission('settings:manage')
  @ApiOperation({ summary: 'Complete business setup: branch address, GST profile and (food service) tables. Idempotent.' })
  complete(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: CompleteSetupDto) {
    return this.setup.complete(p.businessId!, dto);
  }
}
