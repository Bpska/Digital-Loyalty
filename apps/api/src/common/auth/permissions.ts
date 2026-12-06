import { MembershipRole } from '@prisma/client';
export const PERMISSIONS = [
  'orders:read',
  'orders:update',
  'orders:cancel',
  'billing:read',
  'billing:create',
  'billing:void',
  'billing:refund',
  'billing:discount',
  'billing:discount_over_limit',
  'catalogue:read',
  'catalogue:manage',
  'inventory:create',
  'inventory:adjust',
  'loyalty:approve',
  'reports:view',
  'settings:manage',
  'kyc:read',
  'kyc:manage',
] as const;
export type Permission = (typeof PERMISSIONS)[number];
const all = new Set<Permission>(PERMISSIONS);
export const ROLE_PERMISSIONS: Readonly<Record<MembershipRole, ReadonlySet<Permission>>> = {
  [MembershipRole.OWNER]: all,
  [MembershipRole.ADMIN]: all,
  [MembershipRole.MANAGER]: new Set([
    'orders:read',
    'orders:update',
    'orders:cancel',
    'billing:read',
    'billing:create',
    'billing:void',
    'billing:refund',
    'billing:discount',
    'billing:discount_over_limit',
    'catalogue:read',
    'catalogue:manage',
    'inventory:create',
    'inventory:adjust',
    'loyalty:approve',
    'reports:view',
    'kyc:read',
    'kyc:manage',
  ]),
  [MembershipRole.CASHIER]: new Set(['orders:read', 'orders:update', 'billing:read', 'billing:create', 'billing:discount', 'catalogue:read']),
  [MembershipRole.KITCHEN]: new Set(['orders:read', 'orders:update']),
  [MembershipRole.STAFF]: new Set(['orders:read', 'billing:read', 'catalogue:read']),
};
export function roleHasPermission(role: MembershipRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.has(permission) ?? false;
}

