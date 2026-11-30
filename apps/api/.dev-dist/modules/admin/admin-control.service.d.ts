import { PrismaService } from '../../database/prisma.service';
import { HealthService } from '../health/health.service';
import type { CreateAgentDto, UpdateAccessDto } from './admin-control.dto';
export declare const keyAction = "ADMIN_AGENT_KEY_CREATED";
export declare const revokeAction = "ADMIN_AGENT_KEY_REVOKED";
export declare const callAction = "ADMIN_AGENT_CALL";
export declare class AdminControlService {
    private readonly prisma;
    private readonly health;
    constructor(prisma: PrismaService, health: HealthService);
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
    updateAccess(actorId: string, userId: string, dto: UpdateAccessDto): Promise<{
        id: string;
        email: string | null;
        name: string;
        platformRole: import(".prisma/client").$Enums.PlatformRole;
        isActive: boolean;
    }>;
    updateStatus(actorId: string, userId: string, isActive: boolean, reason: string): Promise<{
        id: string;
        email: string | null;
        name: string;
        platformRole: import(".prisma/client").$Enums.PlatformRole;
        isActive: boolean;
    }>;
    createAgent(actorId: string, dto: CreateAgentDto): Promise<{
        id: `${string}-${string}-${string}-${string}-${string}`;
        token: string;
        name: string;
        scopes: string[];
        expiresAt: string;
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
    revokeAgent(actorId: string, id: string, reason: string): Promise<{
        revoked: boolean;
    }>;
    authenticateAgent(token: string): Promise<{
        id: string;
        ownerId: string;
        name: string;
        scopes: string[];
    }>;
    recordCall(agent: {
        id: string;
        ownerId: string;
    }, method: string, tool: string | null, success: boolean): Promise<void>;
}
