import { MembershipRole } from '@prisma/client';
import { roleHasPermission } from './permissions';

describe('membership permission map', () => {
  it('allows owners to manage settings', () => {
    expect(roleHasPermission(MembershipRole.OWNER, 'settings:manage')).toBe(true);
    expect(roleHasPermission(MembershipRole.OWNER, 'inventory:create')).toBe(true);
    expect(roleHasPermission(MembershipRole.ADMIN, 'inventory:create')).toBe(true);
  });
  it('prevents cashiers from privileged writes but allows billing and discount', () => {
    expect(roleHasPermission(MembershipRole.CASHIER, 'billing:refund')).toBe(false);
    expect(roleHasPermission(MembershipRole.CASHIER, 'inventory:adjust')).toBe(false);
    expect(roleHasPermission(MembershipRole.CASHIER, 'billing:create')).toBe(true);
    expect(roleHasPermission(MembershipRole.CASHIER, 'billing:discount')).toBe(true);
    expect(roleHasPermission(MembershipRole.CASHIER, 'inventory:create')).toBe(false);
    expect(roleHasPermission(MembershipRole.CASHIER, 'catalogue:manage')).toBe(false);
  });
  it('allows managers to create items and adjust inventory', () => {
    expect(roleHasPermission(MembershipRole.MANAGER, 'inventory:create')).toBe(true);
    expect(roleHasPermission(MembershipRole.MANAGER, 'inventory:adjust')).toBe(true);
    expect(roleHasPermission(MembershipRole.MANAGER, 'billing:create')).toBe(true);
    expect(roleHasPermission(MembershipRole.MANAGER, 'billing:void')).toBe(true);
    expect(roleHasPermission(MembershipRole.MANAGER, 'reports:view')).toBe(true);
  });
  it('limits kitchen users to order work', () => {
    expect(roleHasPermission(MembershipRole.KITCHEN, 'orders:update')).toBe(true);
    expect(roleHasPermission(MembershipRole.KITCHEN, 'reports:view')).toBe(false);
  });
});
