import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/auth/public.decorator';
import { HttpTelemetryService } from './http-telemetry.service';

@ApiTags('telemetry')
@Controller('telemetry')
export class ClientTelemetryController {
  constructor(private readonly httpTelemetry: HttpTelemetryService) {}

  @Public()
  @Post('client-errors')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: 'Ingest privacy-safe web/PWA/mobile error telemetry (no PII/tokens)' })
  recordClientError(
    @Body()
    body: {
      environment?: string;
      appSurface?: string;
      releaseVersion?: string;
      routeTemplate?: string;
      statusCode?: number;
      errorCode?: string;
      requestId?: string;
    },
  ) {
    return this.httpTelemetry.recordClientError({
      environment: body.environment,
      appSurface: body.appSurface || 'WEB',
      releaseVersion: body.releaseVersion || this.httpTelemetry.releaseVersion,
      routeTemplate: body.routeTemplate || '/',
      statusCode: body.statusCode,
      errorCode: body.errorCode,
      requestId: body.requestId,
    });
  }
}
