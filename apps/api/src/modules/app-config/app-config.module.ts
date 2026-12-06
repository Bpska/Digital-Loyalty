import { Module } from '@nestjs/common';
import { AppConfigController } from './app-config.controller';
import { AdminCategoryBannersController, CategoryBannersController } from './category-banners.controller';
import { CategoryBannersService } from './category-banners.service';

@Module({
  controllers: [AppConfigController, AdminCategoryBannersController, CategoryBannersController],
  providers: [CategoryBannersService],
})
export class AppConfigModule {}
