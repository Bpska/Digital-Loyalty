import test from 'node:test';
import assert from 'node:assert/strict';
import { allocationPayload, needsAllocation, roomAllocationState } from './roomAllocation.js';

test('hourly room allocation includes the cleaning buffer and permits its exact end', () => {
  const room = { id: 'room-hourly', status: 'ACTIVE', housekeepingStatus: 'CLEAN' };
  const hourly = {
    id: 'first', status: 'CONFIRMED', stayMode: 'HOURLY', checkIn: '2026-12-20', checkOut: '2026-12-20',
    scheduledCheckIn: '2026-12-20T04:30:00Z', scheduledCheckOut: '2026-12-20T07:30:00Z', hourlyBufferMinutes: 30,
    rooms: [{ assignment: { roomId: room.id, status: 'ACTIVE' } }],
  };
  const next = { ...hourly, id: 'next', scheduledCheckIn: '2026-12-20T07:59:00Z', scheduledCheckOut: '2026-12-20T10:59:00Z' };
  assert.equal(roomAllocationState(room, [hourly], next).assignable, false);
  assert.equal(roomAllocationState(room, [hourly], { ...next, scheduledCheckIn: '2026-12-20T08:00:00Z' }).assignable, true);
});

const room = { id: '101', number: '101', status: 'ACTIVE', housekeepingStatus: 'CLEAN', roomTypeId: 'double' };
const booking = { id: 'guest', status: 'CONFIRMED', checkIn: '2027-01-02', checkOut: '2027-01-04', rooms: [{ id: 'slot', roomTypeId: 'double', adults: 2, childAges: [] }] };
const assigned = (status, assignmentStatus = 'ACTIVE', overrides = {}) => ({ ...booking, id: 'other', status, rooms: [{ ...booking.rooms[0], assignment: { roomId: '101', status: assignmentStatus } }], ...overrides });

test('room state distinguishes green availability/occupancy, cleaning and pending arrival', () => {
  assert.equal(roomAllocationState(room, [], booking).key, 'available');
  assert.equal(roomAllocationState({ ...room, housekeepingStatus: 'INSPECTED' }, [], booking).key, 'available');
  assert.equal(roomAllocationState(room, [assigned('CHECKED_IN')], booking).key, 'occupied');
  assert.equal(roomAllocationState(room, [assigned('CONFIRMED')], booking).key, 'pending');
  assert.equal(roomAllocationState({ ...room, housekeepingStatus: 'DIRTY' }, [], booking).key, 'cleaning');
  assert.equal(roomAllocationState({ ...room, status: 'OUT_OF_ORDER' }, [], booking).key, 'maintenance');
});
test('availability respects stay dates and ignores released assignments and cancelled stays', () => {
  const earlier = assigned('CONFIRMED', 'ACTIVE', { checkIn: '2027-01-01', checkOut: '2027-01-02' });
  assert.equal(roomAllocationState(room, [earlier], booking).assignable, true);
  assert.equal(roomAllocationState(room, [assigned('CONFIRMED', 'RELEASED')], booking).assignable, true);
  assert.equal(roomAllocationState(room, [assigned('CANCELLED')], booking).assignable, true);
});
test('existing guest room remains selectable and physical assignment fallback blocks conflicts', () => {
  const own = assigned('CHECKED_IN', 'ACTIVE', { id: 'guest' });
  assert.equal(roomAllocationState(room, [own], own).current, true);
  assert.equal(roomAllocationState({ ...room, assignments: [{ bookingId: 'other', status: 'ACTIVE', checkIn: booking.checkIn, checkOut: booking.checkOut }] }, [], booking).assignable, false);
});
test('pending allocation requires a missing active room assignment', () => {
  assert.equal(needsAllocation(booking), true);
  assert.equal(needsAllocation(assigned('CONFIRMED')), false);
  assert.equal(needsAllocation(assigned('CONFIRMED', 'RELEASED')), true);
  assert.equal(needsAllocation({ ...booking, status: 'CHECKED_OUT' }), false);
});
test('multi-room allocation requires complete, unique, clean and unoccupied rooms', () => {
  const multi = { ...booking, rooms: [...booking.rooms, { ...booking.rooms[0], id: 'slot2' }] };
  const second = { ...room, id: '102', number: '102' };
  assert.equal(allocationPayload(multi, { slot: '101', slot2: '102' }, [room, second], []).length, 2);
  assert.throws(() => allocationPayload(multi, { slot: '101' }, [room, second], []), /every room/);
  assert.throws(() => allocationPayload(multi, { slot: '101', slot2: '101' }, [room], []), /different physical room/);
  assert.throws(() => allocationPayload(booking, { slot: '101' }, [{ ...room, housekeepingStatus: 'DIRTY' }], []), /Housekeeping/);
  assert.throws(() => allocationPayload(booking, { slot: '101' }, [room], [assigned('CONFIRMED')]), /Reserved/);
});
test('category changes require explicit owner choice and occupancy must fit', () => {
  const upgrade = { ...room, roomTypeId: 'suite' };
  assert.throws(() => allocationPayload(booking, { slot: '101' }, [upgrade], []), /different category/);
  assert.equal(allocationPayload(booking, { slot: '101' }, [upgrade], [], true)[0].roomId, '101');
  assert.throws(() => allocationPayload(booking, { slot: '101' }, [{ ...room, roomType: { maxAdults: 1 } }], []), /cannot accommodate/);
});
