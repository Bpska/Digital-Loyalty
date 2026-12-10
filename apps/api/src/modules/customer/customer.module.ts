/* eslint-disable @typescript-eslint/no-extraneous-class */
import { Module } from '@nestjs/common';
import { SupportModule } from '../support/support.module';
import { RedisModule } from '../../infrastructure/redis/redis.module';
import { CustomerCheckInController, CustomerController } from './customer.controller';
import { CustomerService } from './customer.service';
import { CustomerOrdersRepository } from './repositories/customer-orders.repository';

@Module({
  imports: [RedisModule, SupportModule],
  controllers: [CustomerController, CustomerCheckInController],
  providers: [CustomerOrdersRepository, CustomerService],
})
export class CustomerModule {}
