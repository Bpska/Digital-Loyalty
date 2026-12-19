import { Prisma } from '@prisma/client';
import { availableScheduledRoomIntervals, availableScheduledRooms, hourlySchedule, hourlyStartTimes, overnightInterval, stayOverlaps } from './hotel-hourly-stays';

const clock = { timeZone: 'Asia/Kolkata', checkInTime: '14:00', checkOutTime: '11:00' };
const day = '2026-12-20';
const config = {
  id: 'hourly', propertyId: 'hotel', enabled: true, packHours: 3, checkInWindowStart: '10:00',
  checkInWindowEnd: '22:30', turnaroundBufferMin: 30, tariffRate: new Prisma.Decimal(999),
  createdAt: new Date(), updatedAt: new Date(),
};
const schedule = (start: string) => hourlySchedule(config, day, start, clock.timeZone);

describe('hotel hourly scheduling', () => {
  it('computes checkout and an exclusive turnover boundary using local time', () => {
    const morning = schedule('10:00');
    expect(morning.startsAt.toISOString()).toBe('2026-12-20T04:30:00.000Z');
    expect(morning.endsAt.toISOString()).toBe('2026-12-20T07:30:00.000Z');
    expect(morning.blocksUntil.toISOString()).toBe('2026-12-20T08:00:00.000Z');
    expect(stayOverlaps(morning, schedule('13:00'))).toBe(true);
    expect(stayOverlaps(morning, schedule('13:30'))).toBe(false);
    expect(stayOverlaps(schedule('13:30'), overnightInterval(clock, day, '2026-12-21'))).toBe(true);
  });

  it('supports crossing property midnight and rejects disabled or changed settings', () => {
    expect(schedule('22:30').endsAt.toISOString()).toBe('2026-12-20T20:00:00.000Z');
    expect(() => hourlySchedule(null, day, '10:00', clock.timeZone)).toThrow(/disabled/i);
    expect(() => hourlySchedule(config, day, '10:00', clock.timeZone, 6)).toThrow(/pack changed/i);
    expect(() => schedule('09:00')).toThrow(/check-in window/i);
    expect(hourlyStartTimes(config, day, clock.timeZone, new Date('2026-12-20T07:40:00Z'))).not.toContain('13:00');
  });

  it('excludes a held room and prevents immediate check-in to a dirty room', async () => {
    const findMany = jest.fn().mockResolvedValue([
      { id: 'held', housekeepingStatus: 'CLEAN', status: 'ACTIVE', assignments: [], hourlyHolds: [{ holdId: 'active', ...hourlySchedule(config, '2099-12-20', '10:00', clock.timeZone) }] },
      { id: 'dirty', housekeepingStatus: 'DIRTY', status: 'ACTIVE', assignments: [], hourlyHolds: [] },
      { id: 'ready', housekeepingStatus: 'CLEAN', status: 'ACTIVE', assignments: [], hourlyHolds: [] },
    ]);
    const empty = { findMany: jest.fn().mockResolvedValue([]) };
    const db = { hotelRoom: { findMany }, hotelBookingRoom: empty, hotelHoldNight: empty, hotelInventoryDay: empty } as unknown as Prisma.TransactionClient;
    const future = hourlySchedule(config, '2099-12-20', '10:00', clock.timeZone);
    const request = { propertyId: 'hotel', roomTypeId: 'category', interval: future, clock };
    const result = await availableScheduledRooms(db, { ...request, requireReady: true });
    expect(result.rooms.map(room => room.id)).toEqual(['ready']);
    expect(findMany.mock.calls[0][0].include.hourlyHolds.where.hold).toMatchObject({ status: 'ACTIVE', expiresAt: { gt: expect.any(Date) } });
    expect((await availableScheduledRooms(db, request)).rooms.map(room => room.id)).toEqual(['dirty', 'ready']);
  });

  it('reads inventory once and applies room holds and stop-sell dates to each slot', async () => {
    const morning = hourlySchedule(config, '2099-12-20', '10:00', clock.timeZone);
    const afternoon = hourlySchedule(config, '2099-12-20', '14:00', clock.timeZone);
    const late = hourlySchedule(config, '2099-12-20', '22:30', clock.timeZone);
    const findRooms = jest.fn().mockResolvedValue([
      { id: 'room', housekeepingStatus: 'CLEAN', status: 'ACTIVE', assignments: [], hourlyHolds: [morning] },
    ]);
    const findInventory = jest.fn().mockResolvedValue([
      { date: new Date('2099-12-21'), total: 1, blocked: 0, outOfOrder: 0, stopSell: true },
    ]);
    const empty = { findMany: jest.fn().mockResolvedValue([]) };
    const db = {
      hotelRoom: { findMany: findRooms }, hotelInventoryDay: { findMany: findInventory },
      hotelBookingRoom: empty, hotelHoldNight: empty,
    } as unknown as Prisma.TransactionClient;

    const slots = await availableScheduledRoomIntervals(db, { propertyId: 'hotel', roomTypeId: 'category', clock }, [morning, afternoon, late]);
    expect(slots.map(slot => slot.count)).toEqual([0, 1, 0]);
    expect(findRooms).toHaveBeenCalledTimes(1);
    expect(findInventory).toHaveBeenCalledTimes(1);
  });
});
