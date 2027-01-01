import { BusinessNotificationsModule } from './modules/business-notifications/business-notifications.module';
import { StaffPanelsModule } from './modules/staff-panels/staff-panels.module';
import { StaffPanelGuard } from './common/auth/staff-panel.guard';
import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import type Redis from 'ioredis';
import { DistributedThrottlerGuard } from './common/throttling/distributed-throttler.guard';
import { RedisThrottlerStorage } from './common/throttling/redis-throttler.storage';
import { REDIS_CACHE } from './infrastructure/redis/redis.tokens';
import { LeadsModule } from './modules/leads/leads.controller';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { LoggerModule } from 'nestjs-pino';
import { AuditModule } from './common/audit/audit.module';
import { BusinessAuditInterceptor } from './common/audit/business-audit.interceptor';
import { AuthGuard } from './common/auth/auth.guard';
import { PermissionGuard } from './common/auth/permission.guard';
import { PackGuard } from './common/auth/pack.guard';
import { GlobalExceptionFilter } from './common/http/global-exception.filter';
import { validateEnvironment } from './config/environment';
import { DatabaseModule } from './database/database.module';
import { RedisModule } from './infrastructure/redis/redis.module';
import { AsyncJobsModule } from './infrastructure/queues/async-jobs.module';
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
import { SearchModule } from './modules/search/search.module';
import { PushNotificationModule } from './infrastructure/push/push-notification.module';
import { AdminModule } from './modules/admin/admin.module';
import { SalonModule } from './modules/salon/salon.module';
import { ProductSwitchModule } from './modules/product-switch/product-switch.module';
import { ActivityModule } from './modules/activity/activity.module';
import { PrivacyModule } from './modules/privacy/privacy.module';
import { SupportModule } from './modules/support/support.module';
import { SystemHealthModule } from './modules/system-health/system-health.module';
import { PublicDirectoryModule } from './modules/public-directory/public-directory.module';
import { VipPassModule } from './modules/vip-pass/vip-pass.module';

@Module({
  imports: [
    LeadsModule,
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
            'req.headers["x-razorpay-signature"]',
            'res.headers.set-cookie',
            'password',
            'refreshToken',
            'req.body.password',
            'req.body.currentPassword',
            'req.body.newPassword',
            'req.body.otp',
            'req.body.code',
            'req.body.emailCode',
            'req.body.refreshToken',
            'req.body.fcmToken',
            'req.body.token',
            'req.body.razorpaySignature',
          ],
          censor: '[REDACTED]',
        },
      },
    }),
    DatabaseModule,
    AuditModule,
    BusinessNotificationsModule,
    RedisModule,
    AsyncJobsModule,
    ThrottlerModule.forRootAsync({
      inject: [REDIS_CACHE],
      useFactory: (redis: Redis) => ({
        throttlers: [{ name: 'default', ttl: 60_000, limit: 120 }],
        storage: new RedisThrottlerStorage(redis),
      }),
    }),
    OutboxModule,
    IdentityModule,
    StaffPanelsModule,
    TenancyModule,
    HealthModule,
    AppConfigModule,
    BranchesModule,
    CatalogueModule,
    InventoryModule,
    SearchModule,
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
    ActivityModule,
    PrivacyModule,
    SupportModule,
    SystemHealthModule,
    PublicDirectoryModule,
    VipPassModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: DistributedThrottlerGuard },
    { provide: APP_GUARD, useClass: AuthGuard },
    { provide: APP_GUARD, useClass: StaffPanelGuard },
    { provide: APP_GUARD, useClass: PermissionGuard },
    { provide: APP_GUARD, useClass: PackGuard },
    { provide: APP_INTERCEPTOR, useClass: BusinessAuditInterceptor },
    { provide: APP_FILTER, useClass: GlobalExceptionFilter },
  ],
})
export class AppModule {}
