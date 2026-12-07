import { Module } from '@nestjs/common';
import { RestaurantController } from './restaurant.controller';
import { RestaurantService } from './restaurant.service';
import { DiningController } from './dining.controller';
import { DiningService } from './dining.service';
import { BusinessWeeklyReportService } from '../reports/business-weekly-report.service';
@Module({ controllers:[RestaurantController, DiningController], providers:[RestaurantService, DiningService, BusinessWeeklyReportService] })
export class RestaurantModule {}
