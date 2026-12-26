import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { IdentityController } from './identity.controller';
import { IdentityService } from './identity.service';
import { SetupModule } from '../setup/setup.module';
import { BillingCoreModule } from '../billing-core/billing-core.module';

@Module({
  imports: [JwtModule.register({}), SetupModule, BillingCoreModule],
  controllers: [IdentityController],
  providers: [IdentityService],
  exports: [IdentityService, JwtModule],
})
export class IdentityModule {}
