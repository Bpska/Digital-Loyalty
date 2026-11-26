import { Module } from '@nestjs/common';
import {
  BusinessAdminSwitchController,
  PublicCategorySwitchController,
  PublicProductSwitchController,
  SuperAdminSwitchController,
} from './product-switch.controller';
import { ProductSwitchService } from './product-switch.service';

@Module({
  controllers: [
    PublicProductSwitchController,
    PublicCategorySwitchController,
    BusinessAdminSwitchController,
    SuperAdminSwitchController,
  ],
  providers: [ProductSwitchService],
  exports: [ProductSwitchService],
})
export class ProductSwitchModule {}
