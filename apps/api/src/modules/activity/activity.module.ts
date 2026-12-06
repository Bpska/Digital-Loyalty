import { Global, Module } from '@nestjs/common';
import { ActivityService } from './activity.service';
import { CustomerActivityController } from './customer-activity.controller';
import { AdminActivityController } from './admin-activity.controller';
import { PrivacyModule } from '../privacy/privacy.module';

@Global()
@Module({
  imports: [PrivacyModule],
  controllers: [CustomerActivityController, AdminActivityController],
  providers: [ActivityService],
  exports: [ActivityService],
})
export class ActivityModule {}
