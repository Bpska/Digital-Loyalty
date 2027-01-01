import { Controller, Get, Module, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentPrincipal } from '../../common/auth/current-principal.decorator';
import { RequirePermission } from '../../common/auth/require-permission.decorator';
import type { AuthPrincipal } from '../../common/http/request-context';
import { SearchService } from './search.service';

@ApiTags('business-search') @ApiBearerAuth() @Controller('business/search')
class SearchController {
  constructor(private readonly service: SearchService) {}

  // Every group is checked again in the service against what this person may open.
  @Get() @RequirePermission('orders:read')
  search(@CurrentPrincipal() p: AuthPrincipal, @Query('q') q?: string, @Query('type') type?: string) {
    return this.service.search(p, q, type);
  }
}

@Module({ controllers: [SearchController], providers: [SearchService] })
export class SearchModule {}
