import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentPrincipal } from '../../common/auth/current-principal.decorator';
import type { AuthPrincipal } from '../../common/http/request-context';
import { TenancyService } from './tenancy.service';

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
}
