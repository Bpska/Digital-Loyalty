import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentPrincipal } from '../../common/auth/current-principal.decorator';
import { RequirePermission } from '../../common/auth/require-permission.decorator';
import type { AuthPrincipal } from '../../common/http/request-context';
import { CafeStockService } from './cafe-stock.service';
import { CountDto, CreateMaterialDto, RecipeDto, StockEntryDto, UpdateMaterialDto } from './dto/cafe-stock.dto';

@ApiTags('cafe-stock') @ApiBearerAuth() @Controller('business/cafe-stock')
export class CafeStockController {
  constructor(private readonly service: CafeStockService) {}

  @Get() @RequirePermission('inventory:adjust')
  overview(@CurrentPrincipal() p: AuthPrincipal, @Query('branchId') branchId?: string) { return this.service.overview(p.businessId!, branchId); }

  @Post('materials') @RequirePermission('inventory:create')
  createMaterial(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: CreateMaterialDto) { return this.service.createMaterial(p.businessId!, p.userId, dto); }

  @Patch('materials/:id') @RequirePermission('inventory:create')
  updateMaterial(@CurrentPrincipal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateMaterialDto) { return this.service.updateMaterial(p.businessId!, id, dto); }

  @Post('materials/:id/entries') @RequirePermission('inventory:adjust')
  addEntry(@CurrentPrincipal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string, @Body() dto: StockEntryDto) { return this.service.addEntry(p.businessId!, p.userId, id, dto); }

  @Get('recipes') @RequirePermission('inventory:adjust')
  recipes(@CurrentPrincipal() p: AuthPrincipal) { return this.service.recipes(p.businessId!); }

  @Put('recipes/:itemId') @RequirePermission('inventory:create')
  saveRecipe(@CurrentPrincipal() p: AuthPrincipal, @Param('itemId', ParseUUIDPipe) itemId: string, @Body() dto: RecipeDto) { return this.service.saveRecipe(p.businessId!, itemId, dto); }

  @Get('counts') @RequirePermission('inventory:adjust')
  counts(@CurrentPrincipal() p: AuthPrincipal, @Query('branchId') branchId?: string) { return this.service.counts(p.businessId!, branchId); }

  @Post('counts') @RequirePermission('inventory:adjust')
  submitCount(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: CountDto) { return this.service.submitCount(p.businessId!, p.userId, dto); }
}
