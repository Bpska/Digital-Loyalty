import { ConfigService } from '@nestjs/config';
import type { Environment } from '../../config/environment';
export declare class AppConfigController {
    private readonly config;
    constructor(config: ConfigService<Environment, true>);
    getConfig(): {
        minimumSupportedVersion: {
            android: string;
            ios: string;
        };
    };
}
