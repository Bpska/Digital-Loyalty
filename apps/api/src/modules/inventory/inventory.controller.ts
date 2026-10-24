import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PurchaseOrderStatus } from '@prisma/client';
import { CurrentPrincipal } from '../../common/auth/current-principal.decorator';
import { RequirePermission } from '../../common/auth/require-permission.decorator';
import type { AuthPrincipal } from '../../common/http/request-context';
import { CreateGoodsReceiptDto } from './dto/create-goods-receipt.dto';
import { CreatePurchaseOrderDto } from './dto/create-purchase-order.dto';
import { CreateSupplierDto } from './dto/create-supplier.dto';
import { RecordSupplierPaymentDto } from './dto/record-supplier-payment.dto';
import { UpdatePurchaseOrderStatusDto } from './dto/update-purchase-order-status.dto';
import { UpdateSupplierDto } from './dto/update-supplier.dto';
import { InventoryService } from './inventory.service';

@ApiTags('business-inventory')
@ApiBearerAuth()
@Controller('business/inventory')
export class InventoryController {
  constructor(private readonly service: InventoryService) {}

  // ==========================================
  // Suppliers
  // ==========================================

  @Get('suppliers')
  @RequirePermission('catalogue:read')
  listSuppliers(
    @CurrentPrincipal() p: AuthPrincipal,
    @Query('search') search?: string,
    @Query('category') category?: string,
    @Query('isActive') isActive?: string,
  ) {
    return this.service.listSuppliers(
      p.businessId!,
      search?.trim(),
      category?.trim(),
      isActive === undefined ? true : isActive === 'true',
    );
  }

  @Post('suppliers')
  @RequirePermission('inventory:create')
  createSupplier(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: CreateSupplierDto) {
    return this.service.createSupplier(p.businessId!, dto);
  }

  @Get('suppliers/:id')
  @RequirePermission('catalogue:read')
  getSupplier(@CurrentPrincipal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.getSupplier(p.businessId!, id);
  }

  @Put('suppliers/:id')
  @RequirePermission('catalogue:manage')
  updateSupplier(
    @CurrentPrincipal() p: AuthPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateSupplierDto,
  ) {
    return this.service.updateSupplier(p.businessId!, id, dto);
  }

  @Delete('suppliers/:id')
  @RequirePermission('catalogue:manage')
  deleteSupplier(@CurrentPrincipal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.deleteSupplier(p.businessId!, id);
  }

  @Post('suppliers/:id/payments')
  @RequirePermission('inventory:create')
  recordPayment(
    @CurrentPrincipal() p: AuthPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RecordSupplierPaymentDto,
  ) {
    return this.service.recordSupplierPayment(p.businessId!, p.userId, id, dto);
  }

  @Get('suppliers/:id/payments')
  @RequirePermission('catalogue:read')
  listPayments(@CurrentPrincipal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.listSupplierPayments(p.businessId!, id);
  }

  // ==========================================
  // Purchase Orders
  // ==========================================

  @Get('purchase-orders')
  @RequirePermission('catalogue:read')
  listPurchaseOrders(
    @CurrentPrincipal() p: AuthPrincipal,
    @Query('status') status?: PurchaseOrderStatus,
    @Query('search') search?: string,
  ) {
    return this.service.listPurchaseOrders(p.businessId!, status, search?.trim());
  }

  @Post('purchase-orders')
  @RequirePermission('inventory:create')
  createPurchaseOrder(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: CreatePurchaseOrderDto) {
    return this.service.createPurchaseOrder(p.businessId!, p.userId, dto);
  }

  @Get('purchase-orders/:id')
  @RequirePermission('catalogue:read')
  getPurchaseOrder(@CurrentPrincipal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.getPurchaseOrder(p.businessId!, id);
  }

  @Put('purchase-orders/:id/status')
  @RequirePermission('inventory:adjust')
  updatePurchaseOrderStatus(
    @CurrentPrincipal() p: AuthPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePurchaseOrderStatusDto,
  ) {
    return this.service.updatePurchaseOrderStatus(p.businessId!, id, dto);
  }

  // ==========================================
  // Goods Receipts (GRN)
  // ==========================================

  @Get('goods-receipts')
  @RequirePermission('catalogue:read')
  listGoodsReceipts(@CurrentPrincipal() p: AuthPrincipal, @Query('supplierId') supplierId?: string) {
    return this.service.listGoodsReceipts(p.businessId!, supplierId);
  }

  @Post('goods-receipts')
  @RequirePermission('inventory:create')
  createGoodsReceipt(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: CreateGoodsReceiptDto) {
    return this.service.createGoodsReceipt(p.businessId!, p.userId, dto);
  }

  // ==========================================
  // Batches & Expiry Management
  // ==========================================

  @Get('batches')
  @RequirePermission('catalogue:read')
  listBatches(@CurrentPrincipal() p: AuthPrincipal) {
    return this.service.listBatches(p.businessId!);
  }

  @Post('batches/:id/quarantine')
  @RequirePermission('inventory:adjust')
  quarantineBatch(@CurrentPrincipal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.quarantineBatch(p.businessId!, id);
  }

  @Post('batches/:id/rtv')
  @RequirePermission('inventory:adjust')
  rtvBatch(
    @CurrentPrincipal() p: AuthPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { qty: number; reason: string },
  ) {
    return this.service.rtvBatch(p.businessId!, p.userId, id, body.qty, body.reason || 'Return to vendor');
  }
}
