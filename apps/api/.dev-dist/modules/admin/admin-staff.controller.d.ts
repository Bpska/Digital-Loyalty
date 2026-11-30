import type { AuthPrincipal } from "../../common/http/request-context";
import { AdminStaffService } from "./admin-staff.service";
import { CreateStaffDto, StaffOptionsDto, StaffQueryDto, UpdateStaffDto } from "./admin-staff.dto";
export declare class AdminStaffController {
    private readonly staff;
    constructor(staff: AdminStaffService);
    list(query: StaffQueryDto): Promise<{
        items: ({
            user: {
                id: string;
                email: string | null;
                phone: string | null;
                name: string;
                platformRole: import(".prisma/client").$Enums.PlatformRole;
                isActive: boolean;
            };
            business: {
                id: string;
                name: string;
                status: import(".prisma/client").$Enums.BusinessStatus;
            };
        } & {
            id: string;
            userId: string;
            createdAt: Date;
            updatedAt: Date;
            isActive: boolean;
            deletedAt: Date | null;
            businessId: string;
            role: import(".prisma/client").$Enums.MembershipRole;
        })[];
        total: number;
        page: number;
        limit: number;
        summary: {
            assignments: number;
            active: number;
            inactive: number;
            businesses: number;
        };
        roles: {
            id: "OWNER" | "ADMIN" | "MANAGER" | "CASHIER" | "KITCHEN" | "STAFF";
            name: string;
            description: string;
            editable: boolean;
            permissions: ("orders:read" | "orders:update" | "orders:cancel" | "billing:read" | "billing:create" | "billing:void" | "billing:refund" | "billing:discount" | "billing:discount_over_limit" | "catalogue:read" | "catalogue:manage" | "inventory:create" | "inventory:adjust" | "loyalty:approve" | "reports:view" | "settings:manage")[];
        }[];
    }>;
    options(query: StaffOptionsDto): Promise<{
        businesses: {
            id: string;
            name: string;
            status: import(".prisma/client").$Enums.BusinessStatus;
        }[];
        users: never[] | {
            id: string;
            email: string | null;
            phone: string | null;
            name: string;
            platformRole: import(".prisma/client").$Enums.PlatformRole;
            isActive: boolean;
        }[];
        roles: {
            id: "OWNER" | "ADMIN" | "MANAGER" | "CASHIER" | "KITCHEN" | "STAFF";
            name: string;
            description: string;
            editable: boolean;
            permissions: ("orders:read" | "orders:update" | "orders:cancel" | "billing:read" | "billing:create" | "billing:void" | "billing:refund" | "billing:discount" | "billing:discount_over_limit" | "catalogue:read" | "catalogue:manage" | "inventory:create" | "inventory:adjust" | "loyalty:approve" | "reports:view" | "settings:manage")[];
        }[];
    }>;
    detail(id: string): Promise<{
        membership: {
            user: {
                id: string;
                email: string | null;
                phone: string | null;
                name: string;
                platformRole: import(".prisma/client").$Enums.PlatformRole;
                isActive: boolean;
            };
            business: {
                id: string;
                name: string;
                status: import(".prisma/client").$Enums.BusinessStatus;
            };
        } & {
            id: string;
            userId: string;
            createdAt: Date;
            updatedAt: Date;
            isActive: boolean;
            deletedAt: Date | null;
            businessId: string;
            role: import(".prisma/client").$Enums.MembershipRole;
        };
        permissions: ("orders:read" | "orders:update" | "orders:cancel" | "billing:read" | "billing:create" | "billing:void" | "billing:refund" | "billing:discount" | "billing:discount_over_limit" | "catalogue:read" | "catalogue:manage" | "inventory:create" | "inventory:adjust" | "loyalty:approve" | "reports:view" | "settings:manage")[];
        history: {
            id: string;
            createdAt: Date;
            actorId: string | null;
            action: string;
            before: import("@prisma/client/runtime/library").JsonValue;
            after: import("@prisma/client/runtime/library").JsonValue;
        }[];
    }>;
    create(p: AuthPrincipal, dto: CreateStaffDto): Promise<{
        user: {
            id: string;
            email: string | null;
            phone: string | null;
            name: string;
            platformRole: import(".prisma/client").$Enums.PlatformRole;
            isActive: boolean;
        };
        business: {
            id: string;
            name: string;
            status: import(".prisma/client").$Enums.BusinessStatus;
        };
    } & {
        id: string;
        userId: string;
        createdAt: Date;
        updatedAt: Date;
        isActive: boolean;
        deletedAt: Date | null;
        businessId: string;
        role: import(".prisma/client").$Enums.MembershipRole;
    }>;
    update(p: AuthPrincipal, id: string, dto: UpdateStaffDto): Promise<{
        user: {
            id: string;
            email: string | null;
            phone: string | null;
            name: string;
            platformRole: import(".prisma/client").$Enums.PlatformRole;
            isActive: boolean;
        };
        business: {
            id: string;
            name: string;
            status: import(".prisma/client").$Enums.BusinessStatus;
        };
    } & {
        id: string;
        userId: string;
        createdAt: Date;
        updatedAt: Date;
        isActive: boolean;
        deletedAt: Date | null;
        businessId: string;
        role: import(".prisma/client").$Enums.MembershipRole;
    }>;
}
