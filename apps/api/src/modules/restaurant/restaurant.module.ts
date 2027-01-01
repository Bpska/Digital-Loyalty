import { Module } from '@nestjs/common';
import { RestaurantController } from './restaurant.controller';
import { RestaurantService } from './restaurant.service';
import { DiningController } from './dining.controller';
import { DiningService } from './dining.service';
import { BusinessWeeklyReportService } from '../reports/business-weekly-report.service';
import { VipPassModule } from '../vip-pass/vip-pass.module';
import { LoyaltyExpiryService } from './loyalty-expiry.service';
@Module({ imports:[VipPassModule], controllers:[RestaurantController, DiningController], providers:[RestaurantService, DiningService, BusinessWeeklyReportService, LoyaltyExpiryService] })
export class RestaurantModule {}
