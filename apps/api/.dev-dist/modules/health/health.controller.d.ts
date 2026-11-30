import { HealthService } from './health.service';
export declare class HealthController {
    private readonly health;
    constructor(health: HealthService);
    status(): {
        status: 'ok';
        timestamp: string;
    };
    live(): {
        status: 'ok';
        timestamp: string;
    };
    ready(): Promise<import("./health.service").ReadinessStatus>;
}
