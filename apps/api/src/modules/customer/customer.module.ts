/* eslint-disable @typescript-eslint/no-extraneous-class */
import { Module } from '@nestjs/common';
import { SupportModule } from '../support/support.module';
import { RedisModule } from '../../infrastructure/redis/redis.module';
import { CustomerCheckInController, CustomerController } from './customer.controller';
import { CustomerService } from './customer.service';
import { LaneMapSearchController } from './lane-map-search.controller';
import { LaneMapSearchService } from './lane-map-search.service';
import { CustomerOrdersRepository } from './repositories/customer-orders.repository';
import { IdentityModule } from '../identity/identity.module';

@Module({
  imports: [RedisModule, SupportModule, IdentityModule],
  controllers: [CustomerController, CustomerCheckInController, LaneMapSearchController],
  providers: [CustomerOrdersRepository, CustomerService, LaneMapSearchService],
})
export class CustomerModule {}
