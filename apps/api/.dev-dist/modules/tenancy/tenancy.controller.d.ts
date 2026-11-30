import { MembershipRole } from '@prisma/client';
import type { AuthPrincipal } from '../../common/http/request-context';
import { TenancyService } from './tenancy.service';
export declare class UpdateTenantDto {
    name: string;
}
export declare class InviteStaffDto {
    name: string;
    email: string;
    phone?: string;
    role: MembershipRole;
}
export declare class ToggleModuleDto {
    moduleKey: string;
    enabled: boolean;
}
export declare class TenancyController {
    private readonly tenancy;
    constructor(tenancy: TenancyService);
    memberships(principal: AuthPrincipal): import(".prisma/client").Prisma.PrismaPromise<{
        business: {
            id: string;
            name: string;
            slug: string;
            category: string | null;
            status: import(".prisma/client").$Enums.BusinessStatus;
        };
        id: string;
        role: import(".prisma/client").$Enums.MembershipRole;
    }[]>;
    current(principal: AuthPrincipal): Promise<{
        id: string;
        name: string;
        slug: string;
        category: string | null;
        timezone: string;
        currency: string;
        status: import(".prisma/client").$Enums.BusinessStatus;
    }>;
    updateCurrent(principal: AuthPrincipal, dto: UpdateTenantDto): Promise<{
        id: string;
        name: string;
        slug: string;
        category: string | null;
        timezone: string;
        currency: string;
        status: import(".prisma/client").$Enums.BusinessStatus;
    }>;
    listStaff(principal: AuthPrincipal): Promise<{
        members: {
            id: string;
            userId: string;
            name: string;
            email: string | null;
            phone: string | null;
            role: import(".prisma/client").$Enums.MembershipRole;
            isActive: boolean;
            createdAt: Date;
        }[];
        invites: {
            id: string;
            email: string | null;
            phone: string | null;
            role: import(".prisma/client").$Enums.MembershipRole;
            status: string;
            expiresAt: Date;
            createdAt: Date;
        }[];
    }>;
    inviteStaff(principal: AuthPrincipal, dto: InviteStaffDto): Promise<{
        id: string;
        userId: string;
        name: string;
        email: string | null;
        phone: string | null;
        role: import(".prisma/client").$Enums.MembershipRole;
        isActive: boolean;
    }>;
    removeStaff(principal: AuthPrincipal, membershipId: string): Promise<{
        success: boolean;
    }>;
    getModules(principal: AuthPrincipal): Promise<Record<string, boolean>>;
    toggleModule(principal: AuthPrincipal, dto: ToggleModuleDto): Promise<{
        moduleKey: string;
        enabled: boolean;
    }>;
    getAuditLogs(principal: AuthPrincipal, limit?: string): Promise<{
        id: string;
        ipAddress: string | null;
        createdAt: Date;
        businessId: string | null;
        actorId: string | null;
        action: string;
        entityType: string;
        entityId: string | null;
        before: import("@prisma/client/runtime/library").JsonValue | null;
        after: import("@prisma/client/runtime/library").JsonValue | null;
        requestId: string;
    }[]>;
}
