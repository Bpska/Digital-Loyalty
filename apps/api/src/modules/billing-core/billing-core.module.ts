import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { DatabaseModule } from '../../database/database.module';
import { SubscriptionBillingService } from './subscription-billing.service';
import { DunningService } from './dunning.service';
import { PlanLimitGuardService } from './plan-limit-guard.service';

@Module({
  imports: [ScheduleModule.forRoot(), DatabaseModule],
  providers: [SubscriptionBillingService, DunningService, PlanLimitGuardService],
  exports: [PlanLimitGuardService],
})
export class BillingCoreModule {}
