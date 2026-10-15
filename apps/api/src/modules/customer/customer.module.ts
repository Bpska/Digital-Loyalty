/* eslint-disable @typescript-eslint/no-extraneous-class */
import { Module } from '@nestjs/common';
import { CustomerCheckInController, CustomerController } from './customer.controller';
import { CustomerService } from './customer.service';

@Module({ controllers: [CustomerController, CustomerCheckInController], providers: [CustomerService] })
export class CustomerModule {}
