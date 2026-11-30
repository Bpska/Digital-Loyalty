"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ROLE_PERMISSIONS = exports.PERMISSIONS = void 0;
exports.roleHasPermission = roleHasPermission;
const client_1 = require("@prisma/client");
exports.PERMISSIONS = [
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
];
const all = new Set(exports.PERMISSIONS);
exports.ROLE_PERMISSIONS = {
    [client_1.MembershipRole.OWNER]: all,
    [client_1.MembershipRole.ADMIN]: all,
    [client_1.MembershipRole.MANAGER]: new Set([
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
    ]),
    [client_1.MembershipRole.CASHIER]: new Set(['orders:read', 'orders:update', 'billing:read', 'billing:create', 'billing:discount', 'catalogue:read']),
    [client_1.MembershipRole.KITCHEN]: new Set(['orders:read', 'orders:update']),
    [client_1.MembershipRole.STAFF]: new Set(['orders:read', 'billing:read', 'catalogue:read']),
};
function roleHasPermission(role, permission) {
    return exports.ROLE_PERMISSIONS[role]?.has(permission) ?? false;
}
//# sourceMappingURL=permissions.js.map