import { Module, Global } from '@nestjs/common';
import { PushNotificationService } from './push-notification.service';

/**
 * Global push notification module — import once in AppModule,
 * available everywhere via injection.
 */
@Global()
@Module({
  providers: [PushNotificationService],
  exports: [PushNotificationService],
})
export class PushNotificationModule {}
