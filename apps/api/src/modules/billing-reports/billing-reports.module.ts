import { Module } from '@nestjs/common';
import { BillingReportsController } from './billing-reports.controller';
@Module({ controllers: [BillingReportsController] })
export class BillingReportsModule {}
