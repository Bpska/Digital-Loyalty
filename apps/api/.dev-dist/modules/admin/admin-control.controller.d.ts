import type { AuthPrincipal } from '../../common/http/request-context';
import { CreateAgentDto, RevokeAgentDto, UpdateAccessDto } from './admin-control.dto';
import { AdminControlService } from './admin-control.service';
export declare class AdminControlController {
    private readonly control;
    constructor(control: AdminControlService);
    overview(): Promise<{
        health: import("../health/health.service").ReadinessStatus;
        checkedAt: string;
        uptimeSeconds: number;
        adminCount: number;
        sessionCount: number;
        mcp: {
            endpoint: string;
            transport: string;
            enabledAgents: number;
            lastActivityAt: Date | null;
        };
    }>;
    access(search?: string): Promise<{
        roles: {
            id: string;
            name: string;
            description: string;
        }[];
        items: {
            id: string;
            createdAt: Date;
            email: string | null;
            name: string;
            platformRole: import(".prisma/client").$Enums.PlatformRole;
            isActive: boolean;
        }[];
    }>;
    accessUpdate(p: AuthPrincipal, id: string, dto: UpdateAccessDto): Promise<{
        id: string;
        email: string | null;
        name: string;
        platformRole: import(".prisma/client").$Enums.PlatformRole;
        isActive: boolean;
    }>;
    agents(): Promise<{
        items: {
            id: string;
            name: any;
            scopes: any;
            expiresAt: any;
            createdAt: Date;
            lastUsedAt: Date | null;
            status: string;
        }[];
        activity: {
            id: string;
            agentId: string | null;
            createdAt: Date;
        }[];
    }>;
    createAgent(p: AuthPrincipal, dto: CreateAgentDto): Promise<{
        id: `${string}-${string}-${string}-${string}-${string}`;
        token: string;
        name: string;
        scopes: string[];
        expiresAt: string;
    }>;
    revokeAgent(p: AuthPrincipal, id: string, dto: RevokeAgentDto): Promise<{
        revoked: boolean;
    }>;
}
