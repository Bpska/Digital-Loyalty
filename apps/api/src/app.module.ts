import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { LoggerModule } from 'nestjs-pino';
import { AuthGuard } from './common/auth/auth.guard';
import { PermissionGuard } from './common/auth/permission.guard';
import { PackGuard } from './common/auth/pack.guard';
import { GlobalExceptionFilter } from './common/http/global-exception.filter';
import { validateEnvironment } from './config/environment';
import { DatabaseModule } from './database/database.module';
import { RedisModule } from './infrastructure/redis/redis.module';
import { OutboxModule } from './infrastructure/outbox/outbox.module';
import { AppConfigModule } from './modules/app-config/app-config.module';
import { BranchesModule } from './modules/branches/branches.module';
import { BillingReportsModule } from './modules/billing-reports/billing-reports.module';
import { CatalogueModule } from './modules/catalogue/catalogue.module';
import { SalesModule } from './modules/sales/sales.module';
import { RestaurantModule } from './modules/restaurant/restaurant.module';
import { SetupModule } from './modules/setup/setup.module';
import { HealthModule } from './modules/health/health.module';
import { IdentityModule } from './modules/identity/identity.module';
import { TenancyModule } from './modules/tenancy/tenancy.module';
import { CustomerModule } from './modules/customer/customer.module';
import { HotelModule } from './modules/hotel/hotel.module';
import { Phase7Module } from './modules/phase7/phase7.module';
import { BillingCoreModule } from './modules/billing-core/billing-core.module';
import { InventoryModule } from './modules/inventory/inventory.module';
import { PushNotificationModule } from './infrastructure/push/push-notification.module';
import { AdminModule } from './modules/admin/admin.module';
import { SalonModule } from './modules/salon/salon.module';
import { ProductSwitchModule } from './modules/product-switch/product-switch.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      envFilePath: ['.env', 'apps/api/.env', '../.env'],
      validate: validateEnvironment,
    }),
    LoggerModule.forRoot({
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
    DatabaseModule,
    RedisModule,
    OutboxModule,
    IdentityModule,
    TenancyModule,
    HealthModule,
    AppConfigModule,
    BranchesModule,
    CatalogueModule,
    InventoryModule,
    SalesModule,
    BillingReportsModule,
    RestaurantModule,
    SetupModule,
    CustomerModule,
    HotelModule,
    Phase7Module,
    BillingCoreModule,
    PushNotificationModule,
    AdminModule,
    SalonModule,
    ProductSwitchModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: AuthGuard },
    { provide: APP_GUARD, useClass: PermissionGuard },
    { provide: APP_GUARD, useClass: PackGuard },
    { provide: APP_FILTER, useClass: GlobalExceptionFilter },
  ],
})
export class AppModule {}
