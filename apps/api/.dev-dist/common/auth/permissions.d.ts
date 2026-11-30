import { MembershipRole } from '@prisma/client';
export declare const PERMISSIONS: readonly ["orders:read", "orders:update", "orders:cancel", "billing:read", "billing:create", "billing:void", "billing:refund", "billing:discount", "billing:discount_over_limit", "catalogue:read", "catalogue:manage", "inventory:create", "inventory:adjust", "loyalty:approve", "reports:view", "settings:manage"];
export type Permission = (typeof PERMISSIONS)[number];
export declare const ROLE_PERMISSIONS: Readonly<Record<MembershipRole, ReadonlySet<Permission>>>;
export declare function roleHasPermission(role: MembershipRole, permission: Permission): boolean;
