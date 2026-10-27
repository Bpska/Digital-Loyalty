/**
 * Unified Permissions & Feature Guards for Business Tenant
 */

export const ROLES = {
  OWNER: 'OWNER',
  ADMIN: 'ADMIN',
  MANAGER: 'MANAGER',
  CASHIER: 'CASHIER',
  KITCHEN: 'KITCHEN',
  STAFF: 'STAFF',
};

export const PERMISSIONS = {
  ORDERS_READ: 'orders:read',
  ORDERS_UPDATE: 'orders:update',
  ORDERS_CANCEL: 'orders:cancel',
  BILLING_READ: 'billing:read',
  BILLING_CREATE: 'billing:create',
  BILLING_VOID: 'billing:void',
  BILLING_REFUND: 'billing:refund',
  BILLING_DISCOUNT: 'billing:discount',
  BILLING_DISCOUNT_OVER_LIMIT: 'billing:discount_over_limit',
  CATALOGUE_READ: 'catalogue:read',
  CATALOGUE_MANAGE: 'catalogue:manage',
  INVENTORY_CREATE: 'inventory:create',
  INVENTORY_ADJUST: 'inventory:adjust',
  LOYALTY_APPROVE: 'loyalty:approve',
  REPORTS_VIEW: 'reports:view',
  SETTINGS_MANAGE: 'settings:manage',
};

const ALL_PERMISSIONS = new Set(Object.values(PERMISSIONS));

export const ROLE_PERMISSIONS = {
  [ROLES.OWNER]: ALL_PERMISSIONS,
  [ROLES.ADMIN]: ALL_PERMISSIONS,
  [ROLES.MANAGER]: new Set([
    PERMISSIONS.ORDERS_READ,
    PERMISSIONS.ORDERS_UPDATE,
    PERMISSIONS.ORDERS_CANCEL,
    PERMISSIONS.BILLING_READ,
    PERMISSIONS.BILLING_CREATE,
    PERMISSIONS.BILLING_VOID,
    PERMISSIONS.BILLING_REFUND,
    PERMISSIONS.BILLING_DISCOUNT,
    PERMISSIONS.BILLING_DISCOUNT_OVER_LIMIT,
    PERMISSIONS.CATALOGUE_READ,
    PERMISSIONS.CATALOGUE_MANAGE,
    PERMISSIONS.INVENTORY_CREATE,
    PERMISSIONS.INVENTORY_ADJUST,
    PERMISSIONS.LOYALTY_APPROVE,
    PERMISSIONS.REPORTS_VIEW,
  ]),
  [ROLES.CASHIER]: new Set([
    PERMISSIONS.ORDERS_READ,
    PERMISSIONS.ORDERS_UPDATE,
    PERMISSIONS.BILLING_READ,
    PERMISSIONS.BILLING_CREATE,
    PERMISSIONS.BILLING_DISCOUNT,
    PERMISSIONS.CATALOGUE_READ,
  ]),
  [ROLES.KITCHEN]: new Set([
    PERMISSIONS.ORDERS_READ,
    PERMISSIONS.ORDERS_UPDATE,
  ]),
  [ROLES.STAFF]: new Set([
    PERMISSIONS.ORDERS_READ,
    PERMISSIONS.BILLING_READ,
    PERMISSIONS.CATALOGUE_READ,
  ]),
};

/**
 * Check if the user's role has the specified permission
 * @param {string|object} userOrRole - The role string or user object with role / membership
 * @param {string} permission - The permission string
 * @returns {boolean}
 */
export function hasPermission(userOrRole, permission) {
  if (!userOrRole) return false;
  const role = typeof userOrRole === 'string'
    ? userOrRole
    : userOrRole.membershipRole || userOrRole.membership?.role || userOrRole.business?.role || userOrRole.role;
  if (!role) return false;
  const rawRole = String(role).toUpperCase();
  // Older cached sessions used BUSINESS_ADMIN instead of the membership role.
  // The API still performs the authoritative permission check.
  const upperRole = rawRole === 'BUSINESS_ADMIN' ? ROLES.OWNER : rawRole;
  return ROLE_PERMISSIONS[upperRole]?.has(permission) ?? false;
}

/**
 * Check if a business has a specific module enabled
 * @param {object} business - The business object
 * @param {string} moduleKey - e.g. 'INVENTORY', 'BILLING', 'LOYALTY'
 * @returns {boolean}
 */
export function isModuleEnabled(business, moduleKey) {
  if (!business) return true; // Default permissive if not loaded
  const settings = business.moduleSettings || business.modules || [];
  if (Array.isArray(settings)) {
    const found = settings.find((m) => (m.module || m.key || '').toUpperCase() === moduleKey.toUpperCase());
    if (found) return found.isEnabled ?? found.active ?? true;
  }
  return true;
}

/**
 * Check if a business has a specific industry pack enabled
 * @param {object} business - The business object
 * @param {string} packKey - 'RETAIL' | 'RESTAURANT' | 'CAFE' | 'PHARMACY' | 'CLINIC' | 'HOTEL'
 * @returns {boolean}
 */
export function isPackEnabled(business, packKey) {
  if (!business) return true;
  const packs = business.industryPacks || business.packs || [];
  if (!packs || packs.length === 0) return true;
  return packs.some((p) => {
    const key = typeof p === 'string' ? p : p.pack || p.code || '';
    return key.toUpperCase() === packKey.toUpperCase();
  });
}

/**
 * Helper to get user-facing reason if action is restricted
 */
export function getActionRestrictionReason(userOrRole, business, permission, moduleKey) {
  if (moduleKey && !isModuleEnabled(business, moduleKey)) {
    return `${moduleKey} module is turned off — enable it in Settings → Modules.`;
  }
  if (permission && !hasPermission(userOrRole, permission)) {
    return `You do not have permission (${permission}) to perform this action. Contact an admin.`;
  }
  return null;
}
