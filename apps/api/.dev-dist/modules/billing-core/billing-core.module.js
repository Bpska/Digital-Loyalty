"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BillingCoreModule = void 0;
const common_1 = require("@nestjs/common");
const schedule_1 = require("@nestjs/schedule");
const database_module_1 = require("../../database/database.module");
const subscription_billing_service_1 = require("./subscription-billing.service");
const dunning_service_1 = require("./dunning.service");
const plan_limit_guard_service_1 = require("./plan-limit-guard.service");
const software_billing_service_1 = require("./software-billing.service");
const software_gateway_service_1 = require("./software-gateway.service");
const software_billing_controller_1 = require("./software-billing.controller");
let BillingCoreModule = class BillingCoreModule {
};
exports.BillingCoreModule = BillingCoreModule;
exports.BillingCoreModule = BillingCoreModule = __decorate([
    (0, common_1.Module)({
        imports: [schedule_1.ScheduleModule.forRoot(), database_module_1.DatabaseModule],
        controllers: [software_billing_controller_1.AdminSoftwarePaymentsController, software_billing_controller_1.SoftwareCheckoutController],
        providers: [
            subscription_billing_service_1.SubscriptionBillingService,
            dunning_service_1.DunningService,
            plan_limit_guard_service_1.PlanLimitGuardService,
            software_billing_service_1.SoftwareBillingService,
            software_gateway_service_1.SoftwareGatewayService,
        ],
        exports: [plan_limit_guard_service_1.PlanLimitGuardService],
    })
], BillingCoreModule);
//# sourceMappingURL=billing-core.module.js.map