/* eslint-disable @typescript-eslint/no-extraneous-class */
import { Module } from '@nestjs/common';
import { SupportModule } from '../support/support.module';
import { RedisModule } from '../../infrastructure/redis/redis.module';
import { CustomerCheckInController, CustomerController } from './customer.controller';
import { CustomerService } from './customer.service';
import { CustomerOrdersRepository } from './repositories/customer-orders.repository';
import { IdentityModule } from '../identity/identity.module';

@Module({
  imports: [RedisModule, SupportModule, IdentityModule],
  controllers: [CustomerController, CustomerCheckInController],
  providers: [CustomerOrdersRepository, CustomerService],
})
export class CustomerModule {}
