import { Global, Module } from '@nestjs/common';
import { DatabaseModule } from '../../database/database.module';
import { AuditService } from './audit.service';
import { BusinessAuditInterceptor } from './business-audit.interceptor';

@Global()
@Module({
  imports: [DatabaseModule],
  providers: [AuditService, BusinessAuditInterceptor],
  exports: [AuditService, BusinessAuditInterceptor],
})
export class AuditModule {}
