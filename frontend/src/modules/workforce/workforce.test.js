import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { workforceConfig } from './workforceConfig.js';

function createService() {
  let user = { id: 'owner', businessId: 'cafe-one' };
  let failWrites = false;
  const calls = [];
  const events = [];
  const http = {
    get: async url => ({ data: url.endsWith('/staff') ? [{ id: 'employee', name: 'Employee', baseSalary: 0 }] : url.endsWith('/salaries') ? [{ staffId: 'employee', monthKey: '2026-12', paymentDate: '2026-12-03', paymentMethod: 'CASH' }] : { employee: { 1: 'PRESENT' } } }),
    post: async (url, body) => { calls.push({ url, body }); if (failWrites) throw new Error('Database unavailable'); return { data: { ...body, id: 'employee', paymentDate: '2026-12-03' } }; },
    patch: async (url, body) => { if (failWrites) throw new Error('Database unavailable'); return { data: { ...body, id: 'employee' } }; },
    delete: async () => { if (failWrites) throw new Error('Database unavailable'); },
  };
  const source = readFileSync(new URL('../salon/services/salonStaffService.js', import.meta.url), 'utf8').replace(/^import .*;\r?\n/gm, '').replace(/export /g, '');
  const service = new Function('httpClient', 'useAuthStore', 'window', source + ';return salonStaffService;')(http, { getState: () => ({ user }) }, { dispatchEvent: event => events.push(event.type) });
  return { service, calls, events, switchBusiness: businessId => { user = { ...user, businessId }; }, fail: () => { failWrites = true; } };
}

test('business role suggestions and staff routes match each panel', () => {
  assert.equal(workforceConfig('HOTEL').basePath, '/hotel/staff');
  assert.equal(workforceConfig('CAFE').basePath, '/restaurant/staff');
  assert.equal(workforceConfig('SALON').basePath, '/salon/staff');
  assert.ok(workforceConfig('CAFE').roles.includes('Barista'));
  assert.ok(workforceConfig('HOTEL').roles.includes('Housekeeper'));
  assert.ok(!workforceConfig('HOTEL').roles.includes('Senior Hair Stylist'));
});

test('staff reads cannot trigger recursive dashboard refreshes; only writes notify listeners', async () => {
  const { service, events } = createService();
  const first = await service.fetchLiveStaff();
  const second = await service.fetchLiveStaff();
  assert.equal(first, second);
  assert.deepEqual(events, []);
  await service.updateStaff('employee', { baseSalary: 5000 });
  assert.deepEqual(events, ['salon_staff_changed']);
});

test('employee and payroll caches cannot leak between businesses', async () => {
  const { service, switchBusiness } = createService();
  await service.fetchLiveStaff();
  await service.fetchLiveAttendance('2026-12');
  await service.fetchLiveSalaryPayments();
  assert.equal(service.getSalaryRecord('employee', '2026-12').status, 'PAID');
  assert.equal(service.getSalaryRecord('employee', '2026-12').baseSalary, 0);
  switchBusiness('hotel-two');
  assert.deepEqual(service.getAllStaff(), []);
  assert.deepEqual(service.getAllAttendance(), {});
  assert.deepEqual(service.getAllSalaryPayments(), {});
});

test('failed saves do not create fake staff or paid payroll records', async () => {
  const { service, fail } = createService();
  await service.fetchLiveStaff(); fail();
  await assert.rejects(service.addStaff({ name: 'New employee', phone: '', role: 'Barista', baseSalary: 100 }), /Database unavailable/);
  assert.equal(service.getAllStaff().length, 1);
  await assert.rejects(service.recordPayment('employee', '2026-12'), /Database unavailable/);
  assert.equal(service.getSalaryRecord('employee', '2026-12').status, 'PENDING');
});

test('queued attendance writes preserve every selected day', async () => {
  const { service, calls } = createService();
  await service.fetchLiveStaff();
  await service.fetchLiveAttendance('2026-12');
  await Promise.all([service.setDayAttendance('employee', '2026-12', 2, 'PRESENT'), service.setDayAttendance('employee', '2026-12', 3, 'ABSENT')]);
  assert.deepEqual(calls.at(-1).body.daysData, { 1: 'PRESENT', 2: 'PRESENT', 3: 'ABSENT' });
});
