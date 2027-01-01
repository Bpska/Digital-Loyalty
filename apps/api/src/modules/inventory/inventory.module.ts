import { Module } from '@nestjs/common';
import { CafeStockController } from './cafe-stock.controller';
import { CafeStockService } from './cafe-stock.service';
import { InventoryController } from './inventory.controller';
import { CafeVendorsController } from './cafe-vendors.controller';
import { CafeVendorsService } from './cafe-vendors.service';
import { InventoryService } from './inventory.service';

@Module({
  controllers: [InventoryController, CafeStockController, CafeVendorsController],
  providers: [InventoryService, CafeStockService, CafeVendorsService],
  exports: [InventoryService],
})
export class InventoryModule {}
