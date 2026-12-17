jest.mock('uuid', () => ({ v7: () => '0199f04c-9b7a-7000-8000-000000000001' }));
import { categoryRooms, categoryStay } from './hotel-category-rooms';
import { HotelPricingService } from './hotel-pricing.service';

describe('Saved hotel category rooms', () => {
  const stay = { checkIn: '2030-01-01', checkOut: '2030-01-03', adults: 2, roomsCount: 1 };
  const types = [{ id: 'a', maxAdults: 2, maxOccupancy: 2 }, { id: 'b', maxAdults: 4, maxOccupancy: 4 }];
  const setup = () => ({
    hotelRoom: { findMany: jest.fn(async () => [
      { id: '101', propertyId: 'hotel-a', roomTypeId: 'a', number: '101' },
      { id: '102', propertyId: 'hotel-a', roomTypeId: 'a', number: '102' },
      { id: '201', propertyId: 'hotel-a', roomTypeId: 'b', number: '201' },
      { id: 'foreign', propertyId: 'hotel-b', roomTypeId: 'a', number: 'FOREIGN' },
    ]) },
    hotelBookingRoom: { findMany: jest.fn<Promise<any[]>, any[]>(async () => []) },
    hotelInventoryDay: { findMany: jest.fn<Promise<any[]>, any[]>(async () => []) },
  });
  it('uses saved IDs and scopes numbered rooms to the selected hotel/category', async () => {
    const db = setup();
    const result = await categoryRooms(db as never, 'hotel-a', types, stay);
    expect(result.get('a')?.rooms.map(r => r.id)).toEqual(['101', '102']);
    expect(result.get('b')?.rooms.map(r => r.id)).toEqual(['201']);
    expect(db.hotelRoom.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { propertyId: 'hotel-a', roomTypeId: { in: ['a', 'b'] }, status: 'ACTIVE' } }));
  });
  it('does not silently substitute another hotel for an unknown reference', async () => {
    const prisma = { hotelProperty: { findFirst: jest.fn(async () => null) } };
    const service = new HotelPricingService(prisma as never, {} as never, {} as never, {} as never);
    expect(await service.publicPropertyRooms('missing-hotel', stay)).toBeNull();
    expect(prisma.hotelProperty.findFirst).toHaveBeenCalledTimes(1);
  });
  it('does not silently substitute a category on booking', async () => {
    const prisma = { hotelProperty: { findFirst: jest.fn(async () => ({ businessId: 'b', roomTypes: [{ id: 'saved', ratePlans: [] }], policies: [] })) } };
    const service = new HotelPricingService(prisma as never, {} as never, {} as never, {} as never);
    await expect(service.publicBook('hotel-a', 'key', { ...stay, guestName: 'Dummy', guestPhone: '9999999999', roomTypeId: 'foreign' })).rejects.toThrow('Room category not found');
  });
  it('accounts for unassigned saved bookings while leaving allocation to the hotel', async () => {
    const db = setup();
    db.hotelBookingRoom.findMany.mockResolvedValue([{ roomTypeId: 'b', booking: { checkIn: new Date(stay.checkIn), checkOut: new Date(stay.checkOut) }, assignment: null }]);
    const result = await categoryRooms(db as never, 'hotel-a', types, stay);
    expect(result.get('b')).toMatchObject({ availableCount: 0, canBook: false, rooms: [] });
    expect(result.get('a')?.canBook).toBe(true);
  });
  it('respects sold/held/blocked inventory and guest capacity', async () => {
    const db = setup();
    db.hotelInventoryDay.findMany.mockResolvedValue([{ roomTypeId: 'a', date: new Date(stay.checkIn), total: 2, sold: 0, held: 1, blocked: 1, outOfOrder: 0, stopSell: false }]);
    expect((await categoryRooms(db as never, 'hotel-a', types, stay)).get('a')?.canBook).toBe(false);
    db.hotelInventoryDay.findMany.mockResolvedValue([]);
    expect((await categoryRooms(db as never, 'hotel-a', types, { ...stay, adults: 3 })).get('a')?.canBook).toBe(false);
    expect((await categoryRooms(db as never, 'hotel-a', types, { ...stay, adults: 3, roomsCount: 2 })).get('a')?.canBook).toBe(true);
  });
  it('preserves the no-category empty result', async () => {
    expect((await categoryRooms(setup() as never, 'hotel-a', [], stay)).size).toBe(0);
  });
  it.each([{ checkIn: '2030-02-30', checkOut: '2030-03-02' }, { checkIn: '2030-02-01' }, { checkIn: '2030-02-02', checkOut: '2030-02-01' }])('rejects invalid stay dates %j', query => {
    expect(() => categoryStay(query)).toThrow('Choose valid');
  });
});
