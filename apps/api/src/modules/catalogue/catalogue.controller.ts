import { CategoryDto } from './dto/category.dto';
import { withStoredPhotos } from './menu-photos';
import { MenuHighlightDto } from './dto/menu-details.dto';
import { ForbiddenException, Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ItemKind } from '@prisma/client';
import { CurrentPrincipal } from '../../common/auth/current-principal.decorator';
import { RequirePermission } from '../../common/auth/require-permission.decorator';
import type { AuthPrincipal } from '../../common/http/request-context';
import { CatalogueService } from './catalogue.service';
import { CreateItemDto } from './dto/create-item.dto';
import { ProvisionRetailDto } from './dto/provision-retail.dto';
import { StockAdjustmentDto } from './dto/stock-adjustment.dto';
import { StockReceiveDto } from './dto/stock-receive.dto';
import { UpdateItemDto } from './dto/update-item.dto';
import { BulkImportItemsDto } from './dto/bulk-import-items.dto';

@ApiTags('business-catalogue')
@ApiBearerAuth()
@Controller('business/catalogue')
export class CatalogueController {
  constructor(private readonly service: CatalogueService) {}

  @Get('items')
  @RequirePermission('catalogue:read')
  list(
    @CurrentPrincipal() p: AuthPrincipal,
    @Query('search') search?: string,
    @Query('kind') kind?: ItemKind,
    @Query('categoryId') categoryId?: string,
    @Query('isActive') isActive?: string,
  ) {
    return this.service.list(
      p.businessId!,
      search?.trim(),
      kind,
      categoryId,
      isActive === 'all' ? 'all' : isActive === undefined ? true : isActive === 'true',
    );
  }

  @Get('setup')
  @RequirePermission('catalogue:read')
  setup(@CurrentPrincipal() p: AuthPrincipal) {
    return this.service.setup(p.businessId!);
  }

  @Get('categories')
  @RequirePermission('catalogue:read')
  listCategories(@CurrentPrincipal() p: AuthPrincipal, @Query('includeInactive') includeInactive?: string) {
    return this.service.listCategories(p.businessId!, includeInactive === 'true');
  }

  @Post('categories')
  @RequirePermission('catalogue:manage')
  createCategory(@CurrentPrincipal() p: AuthPrincipal, @Body() body: CategoryDto) {
    return this.service.createCategory(p.businessId!, body.name, body.parentId ?? undefined, body);
  }

  @Put('categories/:id')
  @RequirePermission('catalogue:manage')
  updateCategory(
    @CurrentPrincipal() p: AuthPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: CategoryDto,
  ) {
    return this.service.updateCategory(p.businessId!, id, body.name, body.parentId, body);
  }

  @Delete('categories/:id')
  @RequirePermission('catalogue:manage')
  deleteCategory(@CurrentPrincipal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.deleteCategory(p.businessId!, id);
  }

  @Post('setup/retail')
  @RequirePermission('settings:manage')
  provision(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: ProvisionRetailDto) {
    // Business-wide setup (tax profile included) is not a staff-panel action.
    if (p.staffPanel) throw new ForbiddenException('Only the owner or a manager can run business setup.');
    return this.service.provisionRetail(p.businessId!, dto);
  }

  @Post('items')
  @RequirePermission('inventory:create')
  async create(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: CreateItemDto) {
    return this.service.create(p.businessId!, await withStoredPhotos(dto));
  }

  @Put('items/:id')
  @RequirePermission('catalogue:manage')
  async update(
    @CurrentPrincipal() p: AuthPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateItemDto,
  ) {
    return this.service.update(p.businessId!, id, await withStoredPhotos(dto));
  }

  @Put('items/:id/menu-highlight')
  @RequirePermission('catalogue:manage')
  menuHighlight(@CurrentPrincipal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string, @Body() dto: MenuHighlightDto) {
    return this.service.setMenuHighlight(p.businessId!, id, dto.highlight);
  }

  @Delete('items/:id')
  @RequirePermission('catalogue:manage')
  archive(@CurrentPrincipal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.archive(p.businessId!, id);
  }

  @Post('items/:id/duplicate')
  @RequirePermission('inventory:create')
  duplicate(@CurrentPrincipal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.duplicate(p.businessId!, id);
  }

  @Post('stock/adjust')
  @RequirePermission('inventory:adjust')
  adjustStock(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: StockAdjustmentDto) {
    return this.service.adjustStock(p.businessId!, p.userId, dto);
  }

  @Post('stock/receive')
  @RequirePermission('inventory:create')
  receiveStock(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: StockReceiveDto) {
    return this.service.receiveStock(p.businessId!, p.userId, dto);
  }

  @Get('stock/balances')
  @RequirePermission('catalogue:read')
  listBalances(@CurrentPrincipal() p: AuthPrincipal, @Query('locationId') locationId?: string) {
    return this.service.listBalances(p.businessId!, locationId);
  }

  @Post('items/bulk-import')
  @RequirePermission('inventory:create')
  bulkImport(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: BulkImportItemsDto) {
    return this.service.bulkImportItems(p.businessId!, p.userId, dto.csvContent, dto.defaultLocationId);
  }

  @Get('items/export-csv')
  @RequirePermission('catalogue:read')
  async exportCsv(@CurrentPrincipal() p: AuthPrincipal) {
    const csv = await this.service.exportItemsCsv(p.businessId!);
    return { csv };
  }
}
