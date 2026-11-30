import { Module } from '@nestjs/common';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { PushNotificationModule } from '../../infrastructure/push/push-notification.module';
import { HealthModule } from '../health/health.module';
import { AdminControlService } from './admin-control.service';
import { AdminControlController } from './admin-control.controller';
import { AdminMcpController } from './admin-mcp.controller';
import { AdminStaffService } from './admin-staff.service';
import { AdminStaffController } from './admin-staff.controller';

@Module({
  imports: [PushNotificationModule, HealthModule],
  controllers: [AdminController, AdminControlController, AdminMcpController, AdminStaffController],
  providers: [AdminService, AdminControlService, AdminStaffService],
  exports: [AdminService],
})
export class AdminModule {}
