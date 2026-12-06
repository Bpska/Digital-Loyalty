import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../database/database.module';
import { AdminSupportController, CustomerSupportController } from './support.controller';
import { SupportService } from './support.service';

@Module({
  imports: [DatabaseModule],
  controllers: [CustomerSupportController, AdminSupportController],
  providers: [SupportService],
  exports: [SupportService],
})
export class SupportModule {}
