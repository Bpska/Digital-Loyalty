import { staffRolePresets } from './staff-role-presets';
import { staffPanelCatalog } from './staff-panel-catalog';
import { normalizeStaffItems } from './staff-panel-access';
import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { StaffPanelGuard, staffCanCall } from '../../common/auth/staff-panel.guard';
import { AuthGuard } from '../../common/auth/auth.guard';
import { PermissionGuard } from '../../common/auth/permission.guard';
import { StaffPanelsService } from './staff-panels.service';
import { SaveStaffPanelDto } from './staff-panels.dto';

describe('staff panel permissions', () => {
  it('places hotel housekeeping and maintenance in Front Desk with their existing paths and grants', () => {
    const frontDesk = staffPanelCatalog.HOTEL.find(group => group.id === 'front-office')!;
    const roomManagement = staffPanelCatalog.HOTEL.find(group => group.id === 'rooms-inventory')!;
    for (const id of ['hotel-housekeeping', 'hotel-maintenance']) {
      expect(frontDesk.items.some(item => item.id === id)).toBe(true);
      expect(roomManagement.items.some(item => item.id === id)).toBe(false);
    }
    expect(frontDesk.items.find(item => item.id === 'hotel-housekeeping')?.path).toBe('/hotel/housekeeping');
    expect(frontDesk.items.find(item => item.id === 'hotel-maintenance')?.path).toBe('/hotel/room-maintenance');
  });
  it('combines legacy hotel guest grants and exposes a single booking and guest section', () => {
    expect(normalizeStaffItems(['hotel-frontdesk-guests', 'hotel-frontdesk-checkin', 'hotel-frontdesk-bookings'], 'HOTEL')).toEqual(['hotel-frontdesk-bookings']);
    const items = staffPanelCatalog.HOTEL.flatMap(group => group.items.map(item => ({ id: item.id as string, label: item.label as string })));
    expect(items.some(item => item.id === 'hotel-frontdesk-guests')).toBe(false);
    expect(items.some(item => item.id === 'hotel-frontdesk-checkin')).toBe(false);
    expect(items.find(item => item.id === 'hotel-frontdesk-bookings')?.label).toBe('Bookings & Guests');
  });
  it.each(['SALON', 'CAFE', 'HOTEL'] as const)('provides only relevant roles and valid feature presets for %s', category => {
    const options = staffRolePresets(category);
    const ids = new Set(staffPanelCatalog[category].flatMap(group => group.items.map(item => item.id as string)));
    for (const grants of Object.values(options.presets)) for (const id of grants) expect(ids.has(id)).toBe(true);
    if (category !== 'SALON') expect(options.presets.STYLIST).toBeUndefined();
    if (category === 'SALON') expect(options.presets.BARISTA).toBeUndefined();
    const staffGroup = staffPanelCatalog[category].find(group => group.items.some(item => item.id === 'create-staff-panel'))!;
    expect(staffGroup.items).toHaveLength(5);
    expect(staffGroup.items.map(item => item.label)).toContain('Staff Login Panels');
  });

  it.each([
    [['salon-payments-all'], 'GET', '/api/v1/business/salon/payments', true],
    [['cafe-staff-add'], 'POST', '/business/workforce/staff', true],
    [['hotel-staff-all'], 'POST', '/business/workforce/staff', false],
    [['cafe-staff-attendance'], 'POST', '/business/workforce/attendance', true],
    [['hotel-staff-salary'], 'GET', '/business/workforce/attendance', true],
    [['hotel-staff-salary'], 'POST', '/business/workforce/attendance', false],
    [['hotel-staff-salary'], 'DELETE', '/business/workforce/salaries/staff-1/2026-12', true],
    [['hotel-staff-all'], 'DELETE', '/business/workforce/salaries/staff-1/2026-12', false],
    [['cafe-staff-salary'], 'GET', '/business/restaurant/bills', false],
    [['hotel-housekeeping'], 'PUT', '/business/hotel/operations/housekeeping/task-1', true],
    [['hotel-housekeeping'], 'POST', '/business/hotel/operations/housekeeping', true],
    [['hotel-housekeeping'], 'POST', '/business/hotel/bookings', false],
    [['hotel-frontdesk-checkin'], 'POST', '/business/hotel/operations/bookings/id/check-in', true],
    [['hotel-frontdesk-bookings'], 'POST', '/business/hotel/operations/bookings/id/check-in', true],
    [['hotel-frontdesk-bookings'], 'POST', '/business/hotel/operations/bookings/id/assign-rooms', true],
    [['hotel-frontdesk-bookings'], 'POST', '/business/hotel/operations/bookings/id/folio/payments', true],
    [['hotel-frontdesk-bookings'], 'POST', '/business/hotel/grc', true],
    [['hotel-frontdesk-bookings'], 'POST', '/business/hotel/operations/bookings/id/check-out', false],
    [['hotel-frontdesk-bookings'], 'POST', '/business/hotel/operations/bookings/id/folio/charges', false],
    [['hotel-frontdesk-checkin'], 'POST', '/business/hotel/operations/bookings/id/check-out', false],
    [['billing-history'], 'POST', '/business/restaurant/bills/settle', false],
    [['billing-bill'], 'POST', '/business/restaurant/bills/settle', true],
    [['tables-floor'], 'GET', '/business/setup', true],
    [['tables-floor'], 'GET', '/business/catalogue/items', true],
    [['tables-floor'], 'POST', '/business/catalogue/items', false],
    [['hotel-rooms'], 'GET', '/business/hotel/properties/p1/maintenance', true],
    [['hotel-rooms'], 'POST', '/business/hotel/properties/p1/maintenance', false],
    [['hotel-frontdesk-bookings'], 'GET', '/business/hotel/properties/p1/packages', true],
    [['hotel-frontdesk-bookings'], 'POST', '/business/hotel/properties/p1/packages', false],
    [['cafe-finance-revenue'], 'GET', '/business/restaurant/finance', true],
    [['cafe-finance-aov'], 'GET', '/business/restaurant/finance', true],
    [['cafe-dashboard'], 'GET', '/business/restaurant/finance', false],
    [['cafe-finance-revenue'], 'POST', '/business/restaurant/bills/settle', false],
    [['billing-tables'], 'GET', '/business/setup/tax', true],
    [['billing-items'], 'GET', '/business/setup/tax', true],
    [['billing-tables'], 'PATCH', '/business/setup/tax', false],
    [['billing-items'], 'PATCH', '/business/setup/tax', false],
    [['salon-payments-all'], 'GET', '/api/v1/business/salon/bookings', false],
    [['salon-payments-all'], 'POST', '/api/v1/auth/change-password', false],
    [['create-staff-panel'], 'POST', '/identity/change-password', false],
    [['salon-payments-all'], 'POST', '/auth/logout-everywhere', true],
    [['salon-payments-all'], 'PATCH', '/auth/me', true],
    [['salon-bookings-all'], 'PATCH', '/business/salon/bookings/booking-1/status', true],
    [['salon-bookings-new'], 'PATCH', '/business/salon/bookings/booking-1/status', false],
    [['salon-bookings-new'], 'POST', '/business/salon/bookings', true],
    [['salon-bookings-all'], 'POST', '/business/salon/bookings', false],
    [['salon-bookings-new'], 'POST', '/business/salon/payments', true],
    [['salon-bookings-new'], 'GET', '/business/salon/payments', false],
    [['salon-services-all'], 'PATCH', '/business/salon/services/service-1', true],
    [['salon-services-all'], 'POST', '/business/salon/services', false],
    [['salon-services-add'], 'POST', '/business/salon/services', true],
    [['salon-services-add'], 'DELETE', '/business/salon/services/service-1', false],
    [['salon-staff-all'], 'GET', '/business/salon/staff', true],
    [['salon-staff-all'], 'POST', '/business/salon/staff', false],
    [['salon-dashboard'], 'GET', '/business/salon/payments', true],
    [['salon-dashboard'], 'POST', '/business/salon/payments', false],
    [['salon-loyalty-members'], 'POST', '/business/phase7/loyalty/program', false],
    [['salon-loyalty-rules'], 'POST', '/business/phase7/loyalty/program', true],
    [['salon-payments-all'], 'DELETE', '/business/salon/all-data', false],
    [['create-staff-panel'], 'POST', '/tenancy/staff-panels', true],
    [['salon-payments-all'], 'POST', '/tenancy/staff/invite', false],
  ] as const)('grants only the assigned operation: %s %s %s', (items, method, url, expected) => {
    expect(staffCanCall([...items], method, url)).toBe(expected);
  });
  it('allows inspection staff to pass only a cleaned room inspection', () => {
    const url = '/business/hotel/rooms/room-id';
    expect(staffCanCall(['hotel-inspection'], 'PATCH', url, { housekeepingStatus: 'INSPECTED' })).toBe(true);
    expect(staffCanCall(['hotel-inspection'], 'PATCH', url, { housekeepingStatus: 'DIRTY' })).toBe(false);
    expect(staffCanCall(['hotel-inspection'], 'PATCH', url, { housekeepingStatus: 'INSPECTED', status: 'OUT_OF_ORDER' })).toBe(false);
  });
  it('ST-07: allows housekeeping staff to mark a room CLEAN or DIRTY without granting inspection or edits', () => {
    const url = '/business/hotel/rooms/room-id';
    expect(staffCanCall(['hotel-housekeeping'], 'PATCH', url, { housekeepingStatus: 'CLEAN' })).toBe(true);
    expect(staffCanCall(['hotel-housekeeping'], 'PATCH', url, { housekeepingStatus: 'DIRTY' })).toBe(true);
    expect(staffCanCall(['hotel-housekeeping'], 'PATCH', url, { housekeepingStatus: 'INSPECTED' })).toBe(false);
    expect(staffCanCall(['hotel-housekeeping'], 'PATCH', url, { housekeepingStatus: 'CLEAN', status: 'OUT_OF_ORDER' })).toBe(false);
  });
  it('lets payroll staff adjust salary without changing unassigned employee details', () => {
    expect(staffCanCall(['hotel-staff-salary'], 'PATCH', '/business/workforce/staff/id', { baseSalary: 0 })).toBe(true);
    expect(staffCanCall(['hotel-staff-salary'], 'PATCH', '/business/workforce/staff/id', { role: 'Manager', baseSalary: 100 })).toBe(false);
  });
  it('rejects invalid and empty grants and short passwords', async () => {
    const valid = { panelName: 'Cashier', staffName: 'Staff One', email: 'staff@example.test', password: 'long-password', roleTag: 'CASHIER', allowedItems: ['salon-payments-all'] };
    expect(await validate(plainToInstance(SaveStaffPanelDto, valid))).toHaveLength(0);
    for (const patch of [{ allowedItems: [] }, { allowedItems: ['same', 'same'] }, { email: 'invalid' }, { password: 'short' }, { roleTag: 'OWNER' }]) {
      expect((await validate(plainToInstance(SaveStaffPanelDto, { ...valid, ...patch }))).length).toBeGreaterThan(0);
    }
  });
  it('lets coupon staff update coupons without changing unassigned program rules', () => {
    const url = '/business/phase7/loyalty/program';
    expect(staffCanCall(['salon-loyalty-coupons'], 'POST', url, { config: { coupons: [] } })).toBe(true);
    expect(staffCanCall(['salon-loyalty-coupons'], 'POST', url, { earnPointsPerRupee: '999', config: { coupons: [] } })).toBe(false);
    expect(staffCanCall(['salon-loyalty-coupons'], 'POST', url, { config: { tiers: [] } })).toBe(false);
    expect(staffCanCall(['salon-loyalty-rules'], 'POST', url, { config: { coupons: [] } })).toBe(false);
    expect(staffCanCall(['salon-loyalty-rules'], 'POST', url, { config: { tiers: [] } })).toBe(true);
    expect(staffCanCall(['salon-loyalty-members'], 'GET', '/business/sales')).toBe(true);
    expect(staffCanCall(['salon-loyalty-members'], 'POST', '/business/sales')).toBe(false);
  });
  it('does not authorize panel administration for unassigned staff', async () => {
    const service = new StaffPanelsService({} as any);
    await expect(service.list({ userId: 'staff', businessId: 'business', membershipRole: 'STAFF' } as any)).rejects.toThrow('not assigned');
  });
  it('checks business IDs even on an otherwise assigned API', async () => {
    const db = { $queryRawUnsafe: jest.fn().mockResolvedValue([{ id: 'panel', category: 'SALON', allowedItems: ['salon-payments-all'] }]) };
    const req = { context: { principal: { userId: 'staff', businessId: 'own', membershipRole: 'STAFF' } }, method: 'GET', url: '/business/salon/payments', query: { businessId: 'other' } };
    await expect(new StaffPanelGuard(db as any).canActivate({ switchToHttp: () => ({ getRequest: () => req }) } as any)).rejects.toThrow('another business');
  });
});

describe('real staff authentication', () => {
  const context = (request: any) => ({ getHandler: () => () => {}, getClass: () => class Controller {}, switchToHttp: () => ({ getRequest: () => request }) }) as any;
  const reflector = { getAllAndOverride: jest.fn().mockReturnValue(false) };
  const config = { get: jest.fn().mockReturnValue('test') };
  it.each(['mock-owner', 'expired-token'])('does not accept development or expired tokens: %s', async token => {
    const jwt = { verifyAsync: jest.fn().mockRejectedValue(new Error('Invalid token')) };
    const db = { user: { findFirst: jest.fn() } };
    const guard = new AuthGuard(reflector as any, jwt as any, config as any, db as any);
    await expect(guard.canActivate(context({ headers: { authorization: `Bearer ${token}` }, context: {} }))).rejects.toThrow('invalid or expired');
    expect(jwt.verifyAsync).toHaveBeenCalledTimes(1);
    expect(db.user.findFirst).not.toHaveBeenCalled();
  });
  it('never reactivates a revoked session', async () => {
    const jwt = { verifyAsync: jest.fn().mockResolvedValue({ sub: 'staff', sessionId: 'revoked', platformRole: 'NONE' }) };
    const db = { authSession: { findFirst: jest.fn().mockResolvedValue(null), update: jest.fn(), create: jest.fn() } };
    await expect(new AuthGuard(reflector as any, jwt as any, config as any, db as any).canActivate(context({ headers: { authorization: 'Bearer token' }, context: {} }))).rejects.toThrow('revoked or expired');
    expect(db.authSession.update).not.toHaveBeenCalled(); expect(db.authSession.create).not.toHaveBeenCalled();
  });
  it('does not promote removed business memberships to an owner', async () => {
    const jwt = { verifyAsync: jest.fn().mockResolvedValue({ sub: 'staff', sessionId: 'active', businessId: 'business', platformRole: 'NONE', role: 'OWNER' }) };
    const db = { authSession: { findFirst: jest.fn().mockResolvedValue({ id: 'active' }) }, user: { findFirst: jest.fn().mockResolvedValue({ id: 'staff', platformRole: 'NONE' }) }, membership: { findFirst: jest.fn().mockResolvedValue(null) } };
    await expect(new AuthGuard(reflector as any, jwt as any, config as any, db as any).canActivate(context({ headers: { authorization: 'Bearer token' }, context: {} }))).rejects.toThrow('access has been removed');
  });
  it('requires a real business principal for permission-protected APIs', () => {
    const guard = new PermissionGuard({ getAllAndOverride: () => ['settings:manage'] } as any);
    expect(() => guard.canActivate(context({ context: {} }))).toThrow('Authentication required');
    expect(() => guard.canActivate(context({ context: { principal: { userId: 'staff', platformRole: 'NONE' } } }))).toThrow('membership is required');
  });
  it('preserves platform administrator access without inventing a business membership', () => {
    const guard = new PermissionGuard({ getAllAndOverride: () => ['settings:manage'] } as any);
    expect(guard.canActivate(context({ context: { principal: { platformRole: 'SUPER_ADMIN' } } }))).toBe(true);
  });
});
