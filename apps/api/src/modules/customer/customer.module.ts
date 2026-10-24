/* eslint-disable @typescript-eslint/no-extraneous-class */
import { Module } from '@nestjs/common';
import { RedisModule } from '../../infrastructure/redis/redis.module';
import { CustomerCheckInController, CustomerController } from './customer.controller';
import { CustomerService } from './customer.service';

@Module({ imports: [RedisModule], controllers: [CustomerController, CustomerCheckInController], providers: [CustomerService] })
export class CustomerModule {}
