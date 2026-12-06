export const PLATFORM_PERMISSIONS = [
  'leads:read',
  'leads:create',
  'leads:edit',
  'leads:assign',
  'leads:call',
  'leads:overview',
  'overview:read',
  'businesses:read',
  'businesses:manage',
  'users:read',
  'user_activity:read',
  'staff:read',
  'staff:manage',
  'billing:read',
  'billing:manage',
  'analytics:read',
  'notifications:send',
  'audit_logs:read',
  'health:read',
  'health:manage',
  'privacy:read',
  'privacy:manage',
  'support:read',
  'support:manage',
  'support:shifts',
  'support:escalate',
  'moderation:manage',
  'access:manage',
  'agents:manage',
  'settings:manage',
] as const;

export type PlatformPermission = (typeof PLATFORM_PERMISSIONS)[number];

export const PLATFORM_STAFF_ROLES = [
  'SUPER_ADMIN',
  'OPERATIONS_ADMIN',
  'SUPPORT',
  'ANALYST',
  'AUDITOR',
  'MARKETING',
  'CEO',
] as const;

export type PlatformStaffRole = (typeof PLATFORM_STAFF_ROLES)[number];

export const PLATFORM_ROLE_DESCRIPTIONS: Readonly<Record<PlatformStaffRole, string>> = {
  MARKETING: 'View and maintain leads, and record calls. Assignment requires a separate permission.',
  CEO: 'Read lead performance and shared lead records without changing them.',
  SUPER_ADMIN: 'Full platform authority including internal staff, roles, billing, and system settings.',
  OPERATIONS_ADMIN: 'Manage businesses, subscriptions, switch moderation, and customer activity.',
  SUPPORT: 'Read businesses, customers, user activity, and audit logs to assist users.',
  ANALYST: 'Read platform overview, analytics, user activity, and transactions.',
  AUDITOR: 'Read-only access to audit logs, user activity, and business records.',
};

export const PLATFORM_ROLE_PERMISSIONS: Readonly<Record<PlatformStaffRole, readonly PlatformPermission[]>> = {
  MARKETING: ['leads:read', 'leads:create', 'leads:edit', 'leads:call'],
  CEO: ['leads:read', 'leads:overview'],
  SUPER_ADMIN: [...PLATFORM_PERMISSIONS],
  OPERATIONS_ADMIN: [
    'overview:read',
    'businesses:read',
    'businesses:manage',
    'users:read',
    'user_activity:read',
    'health:read',
    'privacy:read',
    'support:read',
    'support:manage',
    'support:shifts',
    'support:escalate',
    'billing:read',
    'analytics:read',
    'notifications:send',
    'audit_logs:read',
    'moderation:manage',
  ],
  SUPPORT: [
    'overview:read',
    'businesses:read',
    'users:read',
    'user_activity:read',
    'health:read',
    'privacy:read',
    'support:read',
    'support:manage',
    'audit_logs:read',
  ],
  ANALYST: [
    'overview:read',
    'businesses:read',
    'users:read',
    'user_activity:read',
    'billing:read',
    'analytics:read',
  ],
  AUDITOR: [
    'overview:read',
    'businesses:read',
    'user_activity:read',
    'health:read',
    'privacy:read',
    'support:read',
    'support:manage',
    'audit_logs:read',
  ],
};

export function normalizePlatformPermissions(
  role: string,
  explicit?: unknown,
): PlatformPermission[] {
  if (role === 'SUPER_ADMIN') {
    return [...PLATFORM_PERMISSIONS];
  }
  const valid = new Set<string>(PLATFORM_PERMISSIONS);
  if (Array.isArray(explicit)) {
    return [...new Set(explicit.map((p) => String(p)).filter((p): p is PlatformPermission => valid.has(p)))];
  }
  const defaults = PLATFORM_ROLE_PERMISSIONS[role as PlatformStaffRole];
  return defaults ? [...defaults] : [];
}
