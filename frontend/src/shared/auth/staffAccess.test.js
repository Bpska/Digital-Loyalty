import { test } from 'node:test';
import assert from 'node:assert/strict';
import { filterStaffMenus, staffCanNavigate, staffLanding, staffSidebarGroups } from './staffAccess.js';

test('legacy check-in grants open the combined page without granting checkout', () => {
  const item = { id: 'hotel-frontdesk-bookings', path: '/hotel/front-desk/bookings' };
  const access = { allowedItems: ['hotel-frontdesk-checkin'], routeCatalog: [item, { id: 'hotel-frontdesk-checkout', path: '/hotel/front-desk/check-out' }] };
  assert.equal(staffCanNavigate(access, '/hotel/front-desk/check-in'), true);
  assert.equal(staffCanNavigate(access, `${item.path}#hotel-guest-check-in`), true);
  assert.equal(staffCanNavigate(access, '/hotel/front-desk/check-out'), false);
  assert.deepEqual(filterStaffMenus([{ id: 'front-desk', items: [item] }], access)[0].items, [item]);
});

test('legacy guest access opens the combined bookings page and menu without unrelated access', () => {
  const booking = { id: 'hotel-frontdesk-bookings', path: '/hotel/front-desk/bookings' };
  const access = { allowedItems: ['hotel-frontdesk-guests'], routeCatalog: [booking, { id: 'hotel-frontdesk-checkout', path: '/hotel/front-desk/check-out' }] };
  assert.equal(staffCanNavigate(access, booking.path), true);
  assert.equal(staffCanNavigate(access, `${booking.path}#hotel-guest-directory`), true);
  assert.equal(staffCanNavigate(access, '/hotel/front-desk/guests'), true);
  assert.equal(staffCanNavigate(access, '/hotel/front-desk/check-out'), false);
  assert.deepEqual(filterStaffMenus([{ id: 'front-desk', items: [booking] }], access)[0].items, [booking]);
});

const items = [{ id: 'directory', path: '/salon/staff', label: 'Directory' }, { id: 'add', path: '/salon/staff/new', label: 'Add staff' }, { id: 'salary', path: '/salon/staff/salary', label: 'Salary' }];
const groups = [{ id: 'staff', label: 'Staff & Payroll', items }];
const panel = { allowedItems: ['directory'], allowedPaths: ['/salon/staff'], routeCatalog: items, navigation: [{ ...groups[0], items: [items[0]] }] };

test('allows assigned routes while rejecting more specific unassigned subsections', () => {
  assert.equal(staffCanNavigate(panel, '/salon/staff'), true);
  assert.equal(staffCanNavigate(panel, '/salon/staff/new'), false);
  assert.equal(staffCanNavigate(panel, '/salon/staff/salary/staff-1'), false);
  assert.equal(staffCanNavigate(panel, '/settings/business'), false);
  assert.equal(staffCanNavigate(panel, '/account/profile'), true);
});
test('filters menus and sidebar items to exact grants', () => {
  assert.deepEqual(filterStaffMenus(groups, panel)[0].items.map(item => item.id), ['directory']);
  assert.deepEqual(filterStaffMenus(groups, { allowedItems: [] }), []);
  assert.equal(staffSidebarGroups(panel, 'icon')[0].title, 'Staff & Payroll');
  assert.equal(staffSidebarGroups(panel, 'icon')[0].items.length, 1);
});
test('uses an assigned landing page and preserves owner navigation', () => {
  assert.equal(staffLanding(panel), '/salon/staff');
  assert.equal(staffCanNavigate(null, '/settings/business'), true);
  assert.equal(filterStaffMenus(groups, null), groups);
});

test('hotel manager lands on a dashboard route that is explicitly permitted', () => {
  const manager = { roleTag: 'MANAGER', allowedItems: ['hotel-dashboard'], allowedPaths: ['/discovery/lane-map', '/hotel/dashboard'] };
  assert.equal(staffLanding(manager), '/hotel/dashboard');
});

test('configured staff landing route is honored only when permitted', () => {
  const manager = { roleTag: 'MANAGER', allowedItems: ['hotel-dashboard'], preferredPath: '/hotel/dashboard', allowedPaths: ['/discovery/lane-map'] };
  assert.equal(staffLanding(manager), '/discovery/lane-map');
});
test('permits nested salary details only when salary is assigned', () => {
  assert.equal(staffCanNavigate({ ...panel, allowedItems: ['salary'] }, '/salon/staff/salary/staff-1'), true);
});

test('legacy hotel report grants continue to open the combined revenue page',()=>{const revenue={id:'hotel-frontdesk-revenue-dash',path:'/hotel/front-desk/revenue-dashboard'};const legacy={allowedItems:['hotel-frontdesk-revenue-reports'],routeCatalog:[revenue]};assert.equal(staffCanNavigate(legacy,'/hotel/front-desk/revenue-dashboard'),true);assert.equal(staffCanNavigate(legacy,'/hotel/front-desk/revenue-reports'),true);assert.deepEqual(filterStaffMenus([{id:'front-desk',items:[revenue]}],legacy)[0].items,[revenue]);});

test('Hotel full-history and Front Desk revenue pages require their own grants',()=>{const catalog=[{id:'hotel-dashboard',path:'/hotel/dashboard'},{id:'hotel-revenue-dashboard',path:'/hotel/dashboard/revenue'},{id:'hotel-frontdesk-revenue-dash',path:'/hotel/front-desk/revenue-dashboard'}];const front={allowedItems:['hotel-frontdesk-revenue-dash'],routeCatalog:catalog};const full={allowedItems:['hotel-revenue-dashboard'],routeCatalog:catalog};assert.equal(staffCanNavigate(front,'/hotel/dashboard/revenue'),false);assert.equal(staffCanNavigate(full,'/hotel/dashboard/revenue'),true);assert.equal(staffCanNavigate(full,'/hotel/revenue'),true);assert.equal(staffCanNavigate({allowedItems:['hotel-dashboard'],routeCatalog:catalog},'/hotel/dashboard/revenue'),false);});

test('cafe and restaurant addresses grant the same pages and nothing more', () => {
  const panel = { allowedItems: ['tables-floor'], routeCatalog: [{ id: 'tables-floor', path: '/restaurant/tables' }, { id: 'kds', path: '/restaurant/kds' }] };
  assert.equal(staffCanNavigate(panel, '/cafe/tables'), true);
  assert.equal(staffCanNavigate(panel, '/cafe/kds'), false);
});
