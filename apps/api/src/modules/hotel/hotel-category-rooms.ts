import { HttpStatus } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';

export type CategoryStay = { checkIn?: string; checkOut?: string; adults?: number; roomsCount?: number; branchId?: string };
export function categoryStay(query: CategoryStay) {
  if (!query.checkIn && !query.checkOut) return null;
  const start = new Date(`${query.checkIn}T00:00:00Z`), end = new Date(`${query.checkOut}T00:00:00Z`);
  if (!query.checkIn || !query.checkOut || !Number.isFinite(+start) || !Number.isFinite(+end) || end <= start
    || start.toISOString().slice(0, 10) !== query.checkIn || end.toISOString().slice(0, 10) !== query.checkOut
    || (+end - +start) / 86400000 > 365) {
    throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Choose valid check-in and check-out dates (up to 365 nights).', HttpStatus.BAD_REQUEST);
  }
  return { start, end };
}

/** Physical rooms are browsed; the existing booking still reserves a category. */
export async function categoryRooms(db: Pick<Prisma.TransactionClient, 'hotelRoom' | 'hotelBookingRoom' | 'hotelInventoryDay'>,
  propertyId: string, types: Array<{ id: string; maxAdults: number; maxOccupancy: number }>, query: CategoryStay) {
  const stay = categoryStay(query);
  const rooms = await db.hotelRoom.findMany({ where: { propertyId, roomTypeId: { in: types.map(t => t.id) }, status: 'ACTIVE' },
    orderBy: [{ number: 'asc' }, { id: 'asc' }],
    select: { id: true, propertyId: true, roomTypeId: true, number: true, floor: true, usesOwnMedia: true, amenityCodes: true,
      mediaAssets: { orderBy: { sortOrder: 'asc' }, select: { url: true, tag: true, caption: true } } } });
  const bookings = stay ? await db.hotelBookingRoom.findMany({ where: { roomTypeId: { in: types.map(t => t.id) },
    booking: { propertyId, status: { in: ['PENDING_PAYMENT', 'CONFIRMED', 'CHECKED_IN'] }, checkIn: { lt: stay.end }, checkOut: { gt: stay.start } } },
    select: { roomTypeId: true, booking: { select: { checkIn: true, checkOut: true } }, assignment: { select: { roomId: true, status: true } } } }) : [];
  const inventory = stay ? await db.hotelInventoryDay.findMany({ where: { propertyId, roomTypeId: { in: types.map(t => t.id) }, date: { gte: stay.start, lt: stay.end } } }) : [];
  return new Map(types.map(type => {
    const own = rooms.filter(r => r.propertyId === propertyId && r.roomTypeId === type.id);
    let count = own.length;
    if (stay) for (let day = +stay.start; day < +stay.end; day += 86400000) {
      const sold = bookings.filter(b => b.roomTypeId === type.id && +b.booking.checkIn <= day && +b.booking.checkOut > day).length;
      const row = inventory.find(i => i.roomTypeId === type.id && +i.date === day);
      count = Math.min(count, own.length - sold, row ? (row.stopSell ? 0 : row.total - row.sold - row.held - row.blocked - row.outOfOrder) : own.length);
    }
    const needed = query.roomsCount ?? 1;
    if ((query.adults ?? 1) > Math.min(type.maxAdults, type.maxOccupancy) * needed) count = 0;
    const assigned = new Set(bookings.filter(b => b.roomTypeId === type.id && b.assignment?.status === 'ACTIVE').map(b => b.assignment!.roomId));
    const availableCount = Math.max(0, count);
    return [type.id, { availableCount, canBook: availableCount >= needed,
      rooms: availableCount >= needed ? own.filter(r => !assigned.has(r.id)) : [] }] as const;
  }));
}
