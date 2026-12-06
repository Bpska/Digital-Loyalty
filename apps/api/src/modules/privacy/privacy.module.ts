import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../database/database.module';
import { AdminPrivacyController, CustomerPrivacyController } from './privacy.controller';
import { PrivacyService } from './privacy.service';

@Module({
  imports: [DatabaseModule],
  controllers: [CustomerPrivacyController, AdminPrivacyController],
  providers: [PrivacyService],
  exports: [PrivacyService],
})
export class PrivacyModule {}
