import type { FastifyReply, FastifyRequest } from 'fastify';
import { AdminControlService } from './admin-control.service';
import { AdminService } from './admin.service';
import { HealthService } from '../health/health.service';
export declare class AdminMcpController {
    private readonly control;
    private readonly admin;
    private readonly health;
    constructor(control: AdminControlService, admin: AdminService, health: HealthService);
    private authorize;
    stream(request: FastifyRequest, reply: FastifyReply): Promise<never>;
    rpc(request: FastifyRequest, body: unknown, reply: FastifyReply): Promise<never>;
}
