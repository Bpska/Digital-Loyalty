import { MembershipRole } from "@prisma/client";
export declare const STAFF_ROLES: readonly ["ADMIN", "MANAGER", "CASHIER", "KITCHEN", "STAFF"];
export declare class StaffQueryDto {
    page: number;
    limit: number;
    search?: string;
    businessId?: string;
    role?: MembershipRole;
    status?: "ACTIVE" | "INACTIVE";
}
export declare class StaffOptionsDto {
    search?: string;
    businessSearch?: string;
}
export declare class CreateStaffDto {
    mode: "EXISTING" | "NEW";
    businessId: string;
    role: Exclude<MembershipRole, "OWNER">;
    userId?: string;
    name?: string;
    email?: string;
    password?: string;
    reason: string;
}
export declare class UpdateStaffDto {
    role?: Exclude<MembershipRole, "OWNER">;
    isActive?: boolean;
    reason: string;
}
