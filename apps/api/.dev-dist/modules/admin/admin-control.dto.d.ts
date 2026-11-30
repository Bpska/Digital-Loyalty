import { PlatformRole } from '@prisma/client';
export declare const AGENT_SCOPES: readonly ["health:read", "stats:read", "businesses:read", "users:read", "audit:read"];
export declare class UpdateAccessDto {
    role: PlatformRole;
    isActive?: boolean;
    reason: string;
}
export declare class CreateAgentDto {
    name: string;
    scopes: string[];
    expiresInDays: number;
}
export declare class RevokeAgentDto {
    reason: string;
}
