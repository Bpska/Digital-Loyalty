import { Module } from '@nestjs/common';
import { RestaurantController } from './restaurant.controller';
import { RestaurantService } from './restaurant.service';
import { DiningController } from './dining.controller';
import { DiningService } from './dining.service';
@Module({ controllers:[RestaurantController, DiningController], providers:[RestaurantService, DiningService] })
export class RestaurantModule {}
