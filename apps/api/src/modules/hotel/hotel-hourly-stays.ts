import { HttpStatus } from '@nestjs/common';
import type { HotelHourlyStayConfig, Prisma } from '@prisma/client';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';
import { dateOnly } from './hotel-ari.rules';
import { hotelDateKey, hotelLocalMidnight, shiftHotelDateKey } from './hotel-local-dates';
import { hotelRoomReadiness } from './hotel-room-readiness';

export type StayInterval = { startsAt: Date; endsAt: Date; blocksUntil: Date };
export type HourlySchedule = StayInterval & { packHours: number; bufferMinutes: number; checkInTime: string; checkOutLocal?: string };
type PropertyClock = { timeZone: string; checkInTime: string; checkOutTime: string };

const minuteMs = 60_000;
const timePattern = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

function minuteOfDay(time: string): number {
  if (!timePattern.test(time)) invalidHourly('Enter a valid check-in time in HH:mm format.');
  const [hours, minutes] = time.split(':').map(Number);
  return hours! * 60 + minutes!;
}

function clockLabel(instant: Date, timeZone: string) {
  return new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(instant);
}

export function propertyLocalTime(day: string, time: string, timeZone: string) {
  const minute = minuteOfDay(time);
  try { dateOnly(day); } catch { return invalidHourly('Select a valid stay date.'); }
  let instant = new Date(hotelLocalMidnight(day, timeZone).getTime() + minute * minuteMs);
  // Correct the offset when it changes between local midnight and the requested time.
  for (let attempt = 0; attempt < 3; attempt++) {
    const localDay = hotelDateKey(instant, timeZone);
    const actualMinute = minuteOfDay(clockLabel(instant, timeZone));
    const dayDelta = (Date.parse(day) - Date.parse(localDay)) / 86_400_000;
    const adjustment = dayDelta * 1440 + minute - actualMinute;
    if (!adjustment) return instant;
    instant = new Date(instant.getTime() + adjustment * minuteMs);
  }
  return invalidHourly('That local time is unavailable. Choose a different start time.');
}

export function invalidHourly(message: string): never {
  throw new DomainException(ErrorCode.VALIDATION_FAILED, message, HttpStatus.BAD_REQUEST);
}

export function soldOutHourly(message = 'No room is available for the selected time.'): never {
  throw new DomainException(ErrorCode.SOLD_OUT, message, HttpStatus.CONFLICT);
}

export function hourlySchedule(config: HotelHourlyStayConfig | null, day: string, checkInTime: string, timeZone: string, packHours?: number): HourlySchedule {
  if (!config?.enabled) return invalidHourly('Hourly stays are disabled for this property.');
  if (!Number.isInteger(config.packHours) || config.packHours < 1 || config.packHours > 24 || Number(config.tariffRate) <= 0) return invalidHourly('Configure an hourly pack and tariff first.');
  if (packHours !== undefined && packHours !== config.packHours) return invalidHourly('The hourly pack changed. Select the current pack and try again.');
  const checkInMinute = minuteOfDay(checkInTime);
  if (checkInMinute < minuteOfDay(config.checkInWindowStart) || checkInMinute > minuteOfDay(config.checkInWindowEnd)) {
    return invalidHourly('Choose a time inside the property hourly check-in window.');
  }
  const startsAt = propertyLocalTime(day, checkInTime, timeZone);
  const endsAt = new Date(startsAt.getTime() + config.packHours * 60 * minuteMs);
  return {
    startsAt, endsAt, blocksUntil: new Date(endsAt.getTime() + config.turnaroundBufferMin * minuteMs),
    packHours: config.packHours, bufferMinutes: config.turnaroundBufferMin, checkInTime,
    checkOutLocal: `${hotelDateKey(endsAt, timeZone)} ${clockLabel(endsAt, timeZone)}`,
  };
}

export function hourlyStartTimes(config: HotelHourlyStayConfig, day: string, timeZone: string, now = new Date()) {
  try { dateOnly(day); } catch { return invalidHourly('Select a valid stay date.'); }
  const start = minuteOfDay(config.checkInWindowStart);
  const end = minuteOfDay(config.checkInWindowEnd);
  const times = new Set<string>();
  const label = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
  for (let minute = start; minute <= end; minute += 30) times.add(label(minute));
  times.add(label(end));
  if (day === hotelDateKey(now, timeZone)) {
    const current = clockLabel(now, timeZone);
    const minute = minuteOfDay(current);
    if (minute >= start && minute <= end) times.add(current);
  }
  return [...times].sort().filter(time => {
    try {
      return propertyLocalTime(day, time, timeZone).getTime() >= now.getTime() - 5 * minuteMs;
    } catch (error) {
      if (error instanceof DomainException) return false;
      throw error;
    }
  });
}

export function overnightInterval(clock: PropertyClock, checkIn: string, checkOut: string): StayInterval {
  const startsAt = propertyLocalTime(checkIn, clock.checkInTime, clock.timeZone);
  const endsAt = propertyLocalTime(checkOut, clock.checkOutTime, clock.timeZone);
  return { startsAt, endsAt, blocksUntil: endsAt };
}

export function stayOverlaps(first: Pick<StayInterval, 'startsAt' | 'blocksUntil'>, second: Pick<StayInterval, 'startsAt' | 'blocksUntil'>) {
  return first.startsAt < second.blocksUntil && second.startsAt < first.blocksUntil;
}

type BookingSchedule = { stayMode: string; checkIn: Date; checkOut: Date; scheduledCheckIn: Date | null; scheduledCheckOut: Date | null; hourlyBufferMinutes: number | null };

export function bookingInterval(booking: BookingSchedule, clock: PropertyClock): StayInterval {
  if (booking.scheduledCheckIn && booking.scheduledCheckOut) {
    return { startsAt: booking.scheduledCheckIn, endsAt: booking.scheduledCheckOut, blocksUntil: new Date(booking.scheduledCheckOut.getTime() + (booking.hourlyBufferMinutes ?? 0) * minuteMs) };
  }
  const checkIn = booking.checkIn.toISOString().slice(0, 10);
  const checkOut = booking.checkOut.toISOString().slice(0, 10);
  if (checkOut <= checkIn || booking.stayMode === 'HOURLY') {
    const startsAt = hotelLocalMidnight(checkIn, clock.timeZone);
    const endsAt = hotelLocalMidnight(shiftHotelDateKey(checkIn, 1), clock.timeZone);
    return { startsAt, endsAt, blocksUntil: endsAt };
  }
  return overnightInterval(clock, checkIn, checkOut);
}

export async function lockHotelSchedule(tx: Prisma.TransactionClient, propertyId: string) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${propertyId}, 0))`;
}

export async function requireUncommittedHourlyRoom(tx: Prisma.TransactionClient, roomId: string) {
  const now = new Date();
  const [assignment, hold] = await Promise.all([
    tx.hotelRoomAssignment.findFirst({ where: { roomId, hourly: true, status: 'ACTIVE', booking: { OR: [
      { status: 'CHECKED_IN' },
      { status: { in: ['CONFIRMED', 'PENDING_PAYMENT'] }, OR: [{ scheduledCheckOut: { gt: now } }, { scheduledCheckOut: null }] },
    ] } }, select: { id: true } }),
    tx.hotelHourlyHoldRoom.findFirst({ where: { roomId, hold: { status: 'ACTIVE', expiresAt: { gt: now } } }, select: { roomId: true } }),
  ]);
  if (assignment || hold) soldOutHourly('This room is committed to an hourly reservation. Reallocate the booking or wait for the hold to expire before blocking it.');
}

export async function hourlySchedulingInUse(db: Prisma.TransactionClient, propertyId: string) {
  return Boolean(await db.hotelHourlyStayConfig.findFirst({ where: { propertyId, enabled: true }, select: { id: true } })
    || await db.hotelBooking.findFirst({ where: { propertyId, stayMode: 'HOURLY', OR: [
      { status: { in: ['PENDING_PAYMENT', 'CONFIRMED', 'CHECKED_IN'] } },
      { status: { in: ['CHECKED_OUT', 'CLOSED'] }, updatedAt: { gte: new Date(Date.now() - 1440 * minuteMs) } },
    ] }, select: { id: true } })
    || await db.hotelBookingHold.findFirst({ where: { propertyId, status: 'ACTIVE', hourlyRooms: { some: {} } }, select: { id: true } }));
}

type AvailabilityInput = {
  propertyId: string; roomTypeId: string; interval: StayInterval; clock: PropertyClock;
  roomId?: string; ignoreBookingId?: string; ignoreHoldId?: string;
  requireReady?: boolean; includeUnassigned?: boolean;
};

export async function availableScheduledRooms(db: Prisma.TransactionClient, input: AvailabilityInput) {
  const [availability] = await availableScheduledRoomIntervals(db, input, [input.interval]);
  return availability!;
}

export async function availableScheduledRoomIntervals(
  db: Prisma.TransactionClient,
  input: Omit<AvailabilityInput, 'interval'>,
  intervals: StayInterval[],
) {
  if (!intervals.length) return [];
  const { propertyId, roomTypeId, clock } = input;
  const now = new Date();
  const firstStart = new Date(Math.min(...intervals.map(interval => interval.startsAt.getTime())));
  const lastEnd = new Date(Math.max(...intervals.map(interval => interval.blocksUntil.getTime())));
  const firstDate = hotelDateKey(firstStart, clock.timeZone);
  const firstDay = dateOnly(firstDate);
  const priorDay = dateOnly(shiftHotelDateKey(firstDate, -1));
  const lastDay = dateOnly(hotelDateKey(new Date(lastEnd.getTime() - 1), clock.timeZone));
  const [rooms, unassigned, nightlyHolds, inventory] = await Promise.all([
    db.hotelRoom.findMany({
      where: { propertyId, roomTypeId, status: 'ACTIVE', housekeepingStatus: { not: 'OUT_OF_SERVICE' } },
      orderBy: [{ number: 'asc' }, { id: 'asc' }],
      include: {
        assignments: { where: {
          ...(input.ignoreBookingId ? { bookingId: { not: input.ignoreBookingId } } : {}),
          OR: [
            { status: 'ACTIVE', booking: { status: 'CHECKED_IN' } },
            { status: 'ACTIVE', checkIn: { lte: lastDay }, checkOut: { gte: priorDay }, booking: { status: { in: ['PENDING_PAYMENT', 'CONFIRMED'] } } },
            { status: 'RELEASED', releasedAt: { gt: new Date(firstStart.getTime() - 1440 * minuteMs) }, booking: { status: { in: ['CHECKED_OUT', 'CLOSED'] }, stayMode: 'HOURLY' } },
          ],
        }, include: { booking: true } },
        hourlyHolds: { where: { ...(input.ignoreHoldId ? { holdId: { not: input.ignoreHoldId } } : {}), startsAt: { lt: lastEnd }, blocksUntil: { gt: firstStart }, hold: { status: 'ACTIVE', expiresAt: { gt: now } } } },
      },
    }),
    input.includeUnassigned === false ? [] : db.hotelBookingRoom.findMany({ where: {
      roomTypeId, OR: [{ assignment: null }, { assignment: { status: 'RELEASED' } }],
      booking: { propertyId, ...(input.ignoreBookingId ? { id: { not: input.ignoreBookingId } } : {}), status: { in: ['PENDING_PAYMENT', 'CONFIRMED'] }, checkIn: { lte: lastDay }, checkOut: { gte: firstDay } },
    }, select: { booking: true } }),
    input.includeUnassigned === false ? [] : db.hotelHoldNight.findMany({ where: {
      roomTypeId, date: { gte: firstDay, lte: lastDay }, hold: { propertyId, status: 'ACTIVE', expiresAt: { gt: now }, hourlyRooms: { none: {} } },
      ...(input.ignoreHoldId ? { holdId: { not: input.ignoreHoldId } } : {}),
    }, select: { date: true, hold: { select: { quoteId: true } } } }),
    db.hotelInventoryDay.findMany({ where: { propertyId, roomTypeId, date: { gte: firstDay, lte: lastDay } }, select: { date: true, total: true, blocked: true, outOfOrder: true, stopSell: true } }),
  ]);
  const quoteIds = [...new Set(nightlyHolds.map(item => item.hold.quoteId))];
  const quotes = quoteIds.length ? await db.hotelQuote.findMany({ where: { id: { in: quoteIds } }, select: { id: true, request: true } }) : [];
  const heldStays = quotes.map(quote => {
    const request = quote.request as { checkIn: string; checkOut: string; rooms: { roomTypeId: string; count: number }[] };
    const slot = request.checkOut > request.checkIn
      ? overnightInterval(clock, request.checkIn, request.checkOut)
      : bookingInterval({ stayMode: 'HOURLY', checkIn: dateOnly(request.checkIn), checkOut: dateOnly(request.checkIn), scheduledCheckIn: null, scheduledCheckOut: null, hourlyBufferMinutes: null }, clock);
    return { id: quote.id, slot, count: request.rooms.filter(room => room.roomTypeId === roomTypeId).reduce((sum, room) => sum + room.count, 0) };
  });
  const unassignedStays = unassigned.map(row => bookingInterval(row.booking, clock));
  const schedules = rooms.map(room => ({ room, bookings: room.assignments.map(assignment => {
    const booked = assignment.booking;
    return {
      checkedIn: booked.status === 'CHECKED_IN',
      slot: assignment.status === 'RELEASED' && assignment.releasedAt
        ? { startsAt: assignment.releasedAt, blocksUntil: new Date(assignment.releasedAt.getTime() + (booked.hourlyBufferMinutes ?? 0) * minuteMs) }
        : bookingInterval(booked, clock),
    };
  }) }));

  return intervals.map(interval => {
    const startDay = dateOnly(hotelDateKey(interval.startsAt, clock.timeZone));
    const endDay = dateOnly(hotelDateKey(new Date(interval.blocksUntil.getTime() - 1), clock.timeZone));
    const inventoryDays = inventory.filter(day => day.date >= startDay && day.date <= endDay);
    if (inventoryDays.some(day => day.stopSell)) return { rooms: [], count: 0 };

    const immediate = interval.startsAt <= now;
    const free = schedules.filter(({ room, bookings }) => {
      if ((input.requireReady || immediate) && hotelRoomReadiness(room) !== 'READY') return false;
      if (room.hourlyHolds.some(hold => stayOverlaps(hold, interval))) return false;
      return !bookings.some(({ checkedIn, slot }) => (checkedIn && (slot.blocksUntil <= now || immediate)) || stayOverlaps(slot, interval));
    }).map(({ room }) => room);

    const holdsForInterval = new Set(nightlyHolds.filter(hold => hold.date >= startDay && hold.date <= endDay).map(hold => hold.hold.quoteId));
    const heldCount = heldStays.reduce((count, hold) => holdsForInterval.has(hold.id) && stayOverlaps(hold.slot, interval) ? count + hold.count : count, 0);
    const reserved = unassignedStays.filter(slot => stayOverlaps(slot, interval)).length + heldCount;
    // Physical out-of-order rooms are already filtered. Any extra inventory block is still enforced.
    const blocked = inventoryDays.reduce((max, day) => Math.max(max, day.blocked, rooms.length - (day.total - day.blocked - day.outOfOrder)), 0);
    const count = Math.max(0, free.length - reserved - blocked);
    return { rooms: count ? free.filter(room => !input.roomId || room.id === input.roomId) : [], count };
  });
}
