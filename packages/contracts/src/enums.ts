export const MEMBERSHIP_ROLES = ['OWNER', 'ADMIN', 'MANAGER', 'CASHIER', 'KITCHEN', 'STAFF'] as const;
export const PLATFORM_ROLES = ['NONE', 'SUPER_ADMIN', 'SUPPORT'] as const;
export const PERSON_ROLES = ['CUSTOMER', 'CREATOR'] as const;

export type MembershipRole = (typeof MEMBERSHIP_ROLES)[number];
export type PlatformRole = (typeof PLATFORM_ROLES)[number];
export type PersonRole = (typeof PERSON_ROLES)[number];
