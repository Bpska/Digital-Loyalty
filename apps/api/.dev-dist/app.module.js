"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const config_1 = require("@nestjs/config");
const nestjs_pino_1 = require("nestjs-pino");
const auth_guard_1 = require("./common/auth/auth.guard");
const permission_guard_1 = require("./common/auth/permission.guard");
const pack_guard_1 = require("./common/auth/pack.guard");
const global_exception_filter_1 = require("./common/http/global-exception.filter");
const environment_1 = require("./config/environment");
const database_module_1 = require("./database/database.module");
const redis_module_1 = require("./infrastructure/redis/redis.module");
const outbox_module_1 = require("./infrastructure/outbox/outbox.module");
const app_config_module_1 = require("./modules/app-config/app-config.module");
const branches_module_1 = require("./modules/branches/branches.module");
const billing_reports_module_1 = require("./modules/billing-reports/billing-reports.module");
const catalogue_module_1 = require("./modules/catalogue/catalogue.module");
const sales_module_1 = require("./modules/sales/sales.module");
const restaurant_module_1 = require("./modules/restaurant/restaurant.module");
const setup_module_1 = require("./modules/setup/setup.module");
const health_module_1 = require("./modules/health/health.module");
const identity_module_1 = require("./modules/identity/identity.module");
const tenancy_module_1 = require("./modules/tenancy/tenancy.module");
const customer_module_1 = require("./modules/customer/customer.module");
const hotel_module_1 = require("./modules/hotel/hotel.module");
const phase7_module_1 = require("./modules/phase7/phase7.module");
const billing_core_module_1 = require("./modules/billing-core/billing-core.module");
const inventory_module_1 = require("./modules/inventory/inventory.module");
const push_notification_module_1 = require("./infrastructure/push/push-notification.module");
const admin_module_1 = require("./modules/admin/admin.module");
const salon_module_1 = require("./modules/salon/salon.module");
const product_switch_module_1 = require("./modules/product-switch/product-switch.module");
let AppModule = class AppModule {
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [
            config_1.ConfigModule.forRoot({
                isGlobal: true,
                cache: true,
                envFilePath: ['.env', 'apps/api/.env', '../.env'],
                validate: environment_1.validateEnvironment,
            }),
            nestjs_pino_1.LoggerModule.forRoot({
                pinoHttp: {
                    level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
                    redact: {
                        paths: [
                            'req.headers.authorization',
                            'req.headers.cookie',
                            'res.headers.set-cookie',
                            'password',
                            'refreshToken',
                        ],
                        censor: '[REDACTED]',
                    },
                },
            }),
            database_module_1.DatabaseModule,
            redis_module_1.RedisModule,
            outbox_module_1.OutboxModule,
            identity_module_1.IdentityModule,
            tenancy_module_1.TenancyModule,
            health_module_1.HealthModule,
            app_config_module_1.AppConfigModule,
            branches_module_1.BranchesModule,
            catalogue_module_1.CatalogueModule,
            inventory_module_1.InventoryModule,
            sales_module_1.SalesModule,
            billing_reports_module_1.BillingReportsModule,
            restaurant_module_1.RestaurantModule,
            setup_module_1.SetupModule,
            customer_module_1.CustomerModule,
            hotel_module_1.HotelModule,
            phase7_module_1.Phase7Module,
            billing_core_module_1.BillingCoreModule,
            push_notification_module_1.PushNotificationModule,
            admin_module_1.AdminModule,
            salon_module_1.SalonModule,
            product_switch_module_1.ProductSwitchModule,
        ],
        providers: [
            { provide: core_1.APP_GUARD, useClass: auth_guard_1.AuthGuard },
            { provide: core_1.APP_GUARD, useClass: permission_guard_1.PermissionGuard },
            { provide: core_1.APP_GUARD, useClass: pack_guard_1.PackGuard },
            { provide: core_1.APP_FILTER, useClass: global_exception_filter_1.GlobalExceptionFilter },
        ],
    })
], AppModule);
//# sourceMappingURL=app.module.js.map