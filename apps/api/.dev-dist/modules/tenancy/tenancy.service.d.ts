import { MembershipRole } from '@prisma/client';
import type { AuthPrincipal } from '../../common/http/request-context';
import { PrismaService } from '../../database/prisma.service';
import { TenantPrismaService } from '../../database/tenant-prisma.service';
export declare class TenancyService {
    private readonly prisma;
    private readonly tenantPrisma;
    constructor(prisma: PrismaService, tenantPrisma: TenantPrismaService);
    listMemberships(userId: string): import(".prisma/client").Prisma.PrismaPromise<{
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
    currentTenant(principal: AuthPrincipal): Promise<{
        id: string;
        name: string;
        slug: string;
        category: string | null;
        timezone: string;
        currency: string;
        status: import(".prisma/client").$Enums.BusinessStatus;
    }>;
    updateCurrentTenant(principal: AuthPrincipal, name: string): Promise<{
        id: string;
        name: string;
        slug: string;
        category: string | null;
        timezone: string;
        currency: string;
        status: import(".prisma/client").$Enums.BusinessStatus;
    }>;
    listStaff(businessId: string): Promise<{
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
    inviteStaff(businessId: string, invitedById: string, data: {
        name: string;
        email: string;
        phone?: string;
        role: MembershipRole;
    }): Promise<{
        id: string;
        userId: string;
        name: string;
        email: string | null;
        phone: string | null;
        role: import(".prisma/client").$Enums.MembershipRole;
        isActive: boolean;
    }>;
    removeStaff(businessId: string, membershipId: string): Promise<{
        success: boolean;
    }>;
    getModules(businessId: string): Promise<Record<string, boolean>>;
    toggleModule(businessId: string, moduleKey: string, enabled: boolean): Promise<{
        moduleKey: string;
        enabled: boolean;
    }>;
    getAuditLogs(businessId: string, limit?: number): Promise<{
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
