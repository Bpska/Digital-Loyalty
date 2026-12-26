import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { IdentityController } from './identity.controller';
import { IdentityService } from './identity.service';
import { SetupModule } from '../setup/setup.module';
import { BillingCoreModule } from '../billing-core/billing-core.module';
import { AsyncJobsModule } from '../../infrastructure/queues/async-jobs.module';
import { EmailOtpService } from './email-otp.service';
import { EmailOtpController } from './email-otp.controller';

@Module({
  imports: [JwtModule.register({}), SetupModule, BillingCoreModule, AsyncJobsModule],
  controllers: [IdentityController, EmailOtpController],
  providers: [IdentityService, EmailOtpService],
  exports: [IdentityService, EmailOtpService, JwtModule],
})
export class IdentityModule {}
