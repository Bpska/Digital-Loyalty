import { Module } from "@nestjs/common";
import { ScheduleModule } from "@nestjs/schedule";
import { DatabaseModule } from "../../database/database.module";
import { SubscriptionBillingService } from "./subscription-billing.service";
import { DunningService } from "./dunning.service";
import { PlanLimitGuardService } from "./plan-limit-guard.service";
import { SoftwareBillingService } from "./software-billing.service";
import { SoftwareGatewayService } from "./software-gateway.service";
import {
  AdminSoftwarePaymentsController,
  SoftwareCheckoutController,
} from "./software-billing.controller";
import { PlatformBillingService } from "./platform-billing.service";
import {
  AdminPlatformBillingController,
  BusinessPlatformInvoicesController,
  PublicPricingController,
} from "./platform-billing.controller";

@Module({
  imports: [ScheduleModule.forRoot(), DatabaseModule],
  controllers: [
    AdminSoftwarePaymentsController,
    SoftwareCheckoutController,
    PublicPricingController,
    BusinessPlatformInvoicesController,
    AdminPlatformBillingController,
  ],
  providers: [
    SubscriptionBillingService,
    DunningService,
    PlanLimitGuardService,
    SoftwareBillingService,
    SoftwareGatewayService,
    PlatformBillingService,
  ],
  exports: [PlanLimitGuardService, PlatformBillingService],
})
export class BillingCoreModule {}
