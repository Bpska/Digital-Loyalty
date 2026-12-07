import { Body, Controller, Get, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentPrincipal } from '../../common/auth/current-principal.decorator';
import { RequirePermission } from '../../common/auth/require-permission.decorator';
import type { AuthPrincipal } from '../../common/http/request-context';
import { CompleteSetupDto } from './dto/complete-setup.dto';
import { SetupService } from './setup.service';
import { BusinessTaxDto } from './dto/business-tax.dto';

@ApiTags('business-setup')
@ApiBearerAuth()
@Controller('business/setup')
export class SetupController {
  constructor(private readonly setup: SetupService) {}

  @Get('tax')
  @RequirePermission('settings:manage')
  tax(@CurrentPrincipal() p: AuthPrincipal) {
    return this.setup.taxSettings(p.businessId!);
  }

  @Patch('tax')
  @RequirePermission('settings:manage')
  saveTax(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: BusinessTaxDto) {
    return this.setup.saveTaxSettings(p.businessId!, dto);
  }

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
