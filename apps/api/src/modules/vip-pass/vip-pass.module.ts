import { Module } from '@nestjs/common';
import { BusinessVipPassController, CustomerVipPassController } from './vip-pass.controller';
import { VipPassService } from './vip-pass.service';

@Module({
  controllers: [BusinessVipPassController, CustomerVipPassController],
  providers: [VipPassService],
  exports: [VipPassService],
})
export class VipPassModule {}
