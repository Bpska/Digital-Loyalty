import { Controller, Get } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/auth/public.decorator';
import type { Environment } from '../../config/environment';

@ApiTags('app')
@Controller('app')
export class AppConfigController {
  constructor(private readonly config: ConfigService<Environment, true>) {}

  @Public()
  @Get('config')
  @ApiOperation({ summary: 'Return minimum supported mobile versions' })
  getConfig() {
    return {
      minimumSupportedVersion: {
        android: this.config.get('MIN_ANDROID_VERSION', { infer: true }),
        ios: this.config.get('MIN_IOS_VERSION', { infer: true }),
      },
    };
  }
}

