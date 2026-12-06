import { Global, Module } from '@nestjs/common';
import { BackupRestoreService } from './backup-restore.service';
import { ClientTelemetryController } from './client-telemetry.controller';
import { HttpTelemetryService } from './http-telemetry.service';
import { SystemHealthCollectorService } from './system-health-collector.service';
import { SystemHealthQueryService } from './system-health-query.service';
import { SystemHealthController } from './system-health.controller';

@Global()
@Module({
  controllers: [SystemHealthController, ClientTelemetryController],
  providers: [
    HttpTelemetryService,
    BackupRestoreService,
    SystemHealthCollectorService,
    SystemHealthQueryService,
  ],
  exports: [
    HttpTelemetryService,
    BackupRestoreService,
    SystemHealthCollectorService,
    SystemHealthQueryService,
  ],
})
export class SystemHealthModule {}
