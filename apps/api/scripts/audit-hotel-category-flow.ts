import 'reflect-metadata';
import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import { config } from 'dotenv';
import { PrismaClient } from '@prisma/client';
import { HotelService } from '../src/modules/hotel/hotel.service';
import { HotelPricingService } from '../src/modules/hotel/hotel-pricing.service';

config({ path: '.env', quiet: true });
assert(['localhost', '127.0.0.1', '[::1]'].includes(new URL(process.env['DATABASE_URL'] ?? '').hostname));
const db = new PrismaClient();
const businessId = randomUUID();
const rollback = new Error('ROLLBACK_CATEGORY_AUDIT');
async function run() {
  const orphan = await db.$queryRaw<Array<{ count: bigint }>>`SELECT count(*) AS count FROM hotel_rooms r LEFT JOIN hotel_room_types t ON t.id=r.room_type_id WHERE r.room_type_id IS NULL OR t.id IS NULL OR t.property_id<>r.property_id`;
  console.log(JSON.stringify({ legacyRoomsMissingMatchingCategory: Number(orphan[0]?.count ?? 0) }));
  try {
    await db.$transaction(async tx => {
      const actorId = randomUUID(), propertyId = randomUUID(), otherId = randomUUID();
      await tx.user.create({ data: { id: actorId, name: 'Dummy Hotel Owner', email: `${actorId}@example.invalid` } });
      await tx.business.create({ data: { id: businessId, slug: `category-audit-${businessId}`, name: 'Dummy Hotel Business', category: 'HOTEL', status: 'ACTIVE' } });
      for (const id of [propertyId, otherId]) await tx.hotelProperty.create({ data: { id, businessId, slug: `dummy-${id}`, name: `Dummy Hotel ${id}`, addressLine1: 'Dummy', city: 'Dummy', state: 'Dummy', postalCode: '000000', status: 'LIVE' } });
      const tenant = { forTenant: async (_id: string, work: (client: typeof tx) => unknown) => work(tx) };
      const panel = new HotelService(tenant as never);
      const app = new HotelPricingService(tx as never, tenant as never, {} as never, {} as never);
      const categories = [];
      for (const [index, name] of ['Garden Stay', 'Ocean Stay', 'Empty Stay'].entries()) {
        const saved = await panel.saveCategorySetup(businessId, actorId, `category-${index}`, propertyId,
          { details: { name, bedType: 'King', maxAdults: 2, maxChildren: 0, maxOccupancy: 2, baseOccupancy: 2 }, media: [] });
        categories.push(saved.id);
        if (index < 2) await panel.saveRoomSetup(businessId, actorId, `rooms-${index}`, propertyId,
          { mode: 'CREATE_ROOMS', roomTypeId: saved.id, floor: '1', numbers: index === 0 ? ['101', '102'] : ['201'], amenityCodes: [], media: [] });
      }
      const foreign = await panel.saveCategorySetup(businessId, actorId, 'foreign-category', otherId,
        { details: { name: 'Foreign Stay', bedType: 'Twin', maxAdults: 2, maxOccupancy: 2, baseOccupancy: 2 }, media: [] });
      await panel.saveRoomSetup(businessId, actorId, 'foreign-room', otherId,
        { mode: 'CREATE_ROOMS', roomTypeId: foreign.id, floor: '2', numbers: ['999'], amenityCodes: [], media: [] });
      const stay = { checkIn: '2030-01-01', checkOut: '2030-01-03', adults: 2, roomsCount: 1 };
      const result = await app.publicPropertyRooms(propertyId, stay);
      assert(result); assert.deepEqual(result.roomTypes.map(t => t.name), ['Garden Stay', 'Ocean Stay', 'Empty Stay']);
      assert.deepEqual(result.roomTypes.map(t => t.id), categories);
      assert.deepEqual(result.roomTypes[0]?.rooms?.map(r => r.number), ['101', '102']);
      assert.deepEqual(result.roomTypes[1]?.rooms?.map(r => r.number), ['201']);
      assert.equal(result.roomTypes[2]?.canBook, false);
      assert(result.roomTypes.every(type => type.rooms?.every(room => room.propertyId === propertyId && room.roomTypeId === type.id)));
      assert.equal(await app.publicPropertyRooms(randomUUID(), stay), null);
      await assert.rejects(app.publicBook(propertyId, 'wrong-category', { ...stay, roomTypeId: foreign.id, guestName: 'Dummy Guest', guestPhone: '9999999999' }), /category not found/);
      const request = { ...stay, roomTypeId: categories[1]!, guestName: 'Dummy Guest', guestPhone: '9999999999', tariff: 4000 };
      const booking = await app.publicBook(propertyId, 'book-ocean', request);
      assert.equal(booking.propertyId, propertyId); assert.equal(booking.rooms[0]?.roomTypeId, categories[1]);
      assert.equal(booking.rooms[0]?.assignedRoomId, null);
      assert.equal((await app.publicBook(propertyId, 'book-ocean', request)).id, booking.id);
      const sold = await app.publicPropertyRooms(propertyId, stay);
      assert.equal(sold?.roomTypes[1]?.canBook, false); assert.equal(sold?.roomTypes[0]?.canBook, true);
      await assert.rejects(app.publicBook(propertyId, 'sold-ocean', request), /No rooms are available/);
      for (const day of ['2030-01-01', '2030-01-02']) await tx.hotelInventoryDay.create({ data: { id: randomUUID(), businessId, propertyId, roomTypeId: categories[0]!, date: new Date(day), total: 2 } });
      const group = await app.publicBook(propertyId, 'book-garden', { ...request, roomTypeId: categories[0]!, adults: 3, roomsCount: 2 });
      assert.equal(group.rooms.length, 2); assert.equal(group.rooms.reduce((sum, room) => sum + room.adults, 0), 3);
      assert.equal((await app.publicPropertyRooms(propertyId, stay))?.roomTypes[0]?.canBook, false);
      assert.equal(await tx.hotelBookingNight.count({ where: { bookingId: group.id } }), 2);
      throw rollback;
    }, { timeout: 30000 });
  } catch (error) { if (error !== rollback) throw error; }
  assert.equal(await db.business.count({ where: { id: businessId } }), 0);
  console.log(JSON.stringify({ audit: 'passed', panelToAppSavedNamesAndIds: true, hotelAndCategoryIsolation: true,
    roomBrowseAndAvailability: true, categoryBookingCompleted: true, allocationLeftToHotel: true,
    repeatedBookingReused: true, guestsAndRoomCountPreserved: true, inventoryTracked: true, allWritesRolledBack: true }));
}
run().catch(error => { console.error(JSON.stringify({ audit: 'failed', errorType: error?.constructor?.name,
  message: error instanceof Error ? error.message : undefined })); process.exitCode = 1; }).finally(() => db.$disconnect());
