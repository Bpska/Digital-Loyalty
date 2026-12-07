import { Module } from '@nestjs/common';
import { SalonController } from './salon.controller';
import { SalonService } from './salon.service';
import { BusinessWeeklyReportService } from '../reports/business-weekly-report.service';

@Module({
  controllers: [SalonController],
  providers: [SalonService, BusinessWeeklyReportService],
  exports: [SalonService],
})
export class SalonModule {}

