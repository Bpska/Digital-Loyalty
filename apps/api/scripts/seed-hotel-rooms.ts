import { PrismaClient } from '@prisma/client';
import { createHash } from 'node:crypto';

const prisma = new PrismaClient();

function deterministicUuid(seed: string): string {
  const hash = createHash('md5').update(seed).digest('hex');
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-a${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
}

async function main() {
  console.log('🏨 Seeding Physical Hotel Rooms and Live Bookings...');

  const propertyId = '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d';
  const businessId = 'b0000000-0000-4000-8000-000000000001';
  const customerUserId = 'c0000000-0000-4000-8000-000000000002';
  const staffUserId = 'c0000000-0000-4000-8000-000000000001';

  const deluxeRoomTypeId = 'd1111111-1111-4111-8111-111111111111';
  const suiteRoomTypeId = 'd2222222-2222-4222-8222-222222222222';
  const epRatePlanId = 'e1111111-1111-4111-8111-111111111111';
  const cpRatePlanId = 'e2222222-2222-4222-8222-222222222222';

  // 1. Create 15 Deluxe Rooms
  const deluxeRooms = [
    { number: '101', floor: '1' },
    { number: '102', floor: '1' },
    { number: '103', floor: '1' },
    { number: '104', floor: '1' },
    { number: '105', floor: '1' },
    { number: '106', floor: '1' },
    { number: '107', floor: '1' },
    { number: '108', floor: '1' },
    { number: '201', floor: '2' },
    { number: '202', floor: '2' },
    { number: '203', floor: '2' },
    { number: '204', floor: '2' },
    { number: '205', floor: '2' },
    { number: '206', floor: '2' },
    { number: '207', floor: '2' },
  ];

  const createdDeluxeRooms = [];
  for (const r of deluxeRooms) {
    const id = deterministicUuid(`room-deluxe-${r.number}`);
    const room = await prisma.hotelRoom.upsert({
      where: { propertyId_number: { propertyId, number: r.number } },
      create: {
        id,
        propertyId,
        roomTypeId: deluxeRoomTypeId,
        number: r.number,
        floor: r.floor,
        status: 'ACTIVE',
        housekeepingStatus: 'CLEAN',
      },
      update: {
        status: 'ACTIVE',
        housekeepingStatus: 'CLEAN',
      },
    });
    createdDeluxeRooms.push(room);
  }
  console.log(`✅ Seeded ${createdDeluxeRooms.length} Deluxe Heritage Rooms`);

  // 2. Create 8 Executive Suite Rooms
  const suiteRooms = [
    { number: '301', floor: '3' },
    { number: '302', floor: '3' },
    { number: '303', floor: '3' },
    { number: '304', floor: '3' },
    { number: '401', floor: '4' },
    { number: '402', floor: '4' },
    { number: '403', floor: '4' },
    { number: '404', floor: '4' },
  ];

  const createdSuiteRooms = [];
  for (const r of suiteRooms) {
    const id = deterministicUuid(`room-suite-${r.number}`);
    const room = await prisma.hotelRoom.upsert({
      where: { propertyId_number: { propertyId, number: r.number } },
      create: {
        id,
        propertyId,
        roomTypeId: suiteRoomTypeId,
        number: r.number,
        floor: r.floor,
        status: 'ACTIVE',
        housekeepingStatus: 'CLEAN',
      },
      update: {
        status: 'ACTIVE',
        housekeepingStatus: 'CLEAN',
      },
    });
    createdSuiteRooms.push(room);
  }
  console.log(`✅ Seeded ${createdSuiteRooms.length} Executive Ocean Suites`);

  // 3. Mark Room 103 and 302 as Dirty with Housekeeping Tasks
  await prisma.hotelRoom.update({
    where: { id: createdDeluxeRooms[2]!.id }, // 103
    data: { housekeepingStatus: 'DIRTY' },
  });

  await prisma.hotelHousekeepingTask.upsert({
    where: { id: deterministicUuid('hk-task-103') },
    create: {
      id: deterministicUuid('hk-task-103'),
      businessId,
      propertyId,
      roomId: createdDeluxeRooms[2]!.id,
      priority: 'HIGH',
      taskType: 'CHECKOUT_CLEAN',
      status: 'TODO',
      notes: 'Prepare room for VIP guest check-in at 2 PM',
    },
    update: { status: 'TODO' },
  });

  await prisma.hotelRoom.update({
    where: { id: createdSuiteRooms[1]!.id }, // 302
    data: { housekeepingStatus: 'DIRTY' },
  });

  await prisma.hotelHousekeepingTask.upsert({
    where: { id: deterministicUuid('hk-task-302') },
    create: {
      id: deterministicUuid('hk-task-302'),
      businessId,
      propertyId,
      roomId: createdSuiteRooms[1]!.id,
      priority: 'NORMAL',
      taskType: 'STAYOVER_CLEAN',
      status: 'IN_PROGRESS',
      notes: 'Guest requested fresh linen and extra bath towels',
    },
    update: { status: 'IN_PROGRESS' },
  });

  // 4. Seed Live Bookings
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const tomorrow = new Date(today.getTime() + 86400000);
  const dayAfter = new Date(today.getTime() + 2 * 86400000);
  const threeDaysLater = new Date(today.getTime() + 3 * 86400000);

  // Booking 1: Checked-In (In-house guest in Room 101, 2 adults)
  const booking1Id = deterministicUuid('booking-inhouse-101');
  const bookingRoom1Id = deterministicUuid('booking-room-101');
  const folio1Id = deterministicUuid('folio-101');

  await prisma.hotelBooking.upsert({
    where: { id: booking1Id },
    create: {
      id: booking1Id,
      businessId,
      propertyId,
      customerUserId,
      quoteId: deterministicUuid('quote-101'),
      bookingNumber: 'BK-2026-101',
      status: 'CHECKED_IN',
      channel: 'APP',
      paymentMode: 'PAY_AT_HOTEL',
      checkIn: today,
      checkOut: dayAfter,
      nightsCount: 2,
      guestName: 'Rajesh Sharma',
      guestEmail: 'rajesh.sharma@example.com',
      guestPhone: '+919876543210',
      arrivalTime: '14:00',
      policySnapshot: { name: 'Standard Flexible Policy', cancellationHours: 24 },
      priceSnapshot: { nightlyRate: 2499, nights: 2, taxRate: 12 },
      roomTotal: 4998,
      discountTotal: 0,
      taxTotal: 599.76,
      feeTotal: 0,
      grandTotal: 5597.76,
      paidAmount: 1120.00,
      balanceAmount: 4477.76,
      advanceAmount: 1120.00,
    },
    update: {
      status: 'CHECKED_IN',
    },
  });

  await prisma.hotelBookingRoom.upsert({
    where: { id: bookingRoom1Id },
    create: {
      id: bookingRoom1Id,
      businessId,
      bookingId: booking1Id,
      roomTypeId: deluxeRoomTypeId,
      ratePlanId: epRatePlanId,
      adults: 2,
      childAges: [],
      nightlyBreakdown: [{ date: today.toISOString().slice(0, 10), price: 2499 }, { date: tomorrow.toISOString().slice(0, 10), price: 2499 }],
      assignedRoomId: createdDeluxeRooms[0]!.id, // 101
    },
    update: {
      assignedRoomId: createdDeluxeRooms[0]!.id,
      adults: 2,
    },
  });

  await prisma.hotelRoomAssignment.upsert({
    where: { bookingRoomId: bookingRoom1Id },
    create: {
      id: deterministicUuid('assign-101'),
      businessId,
      propertyId,
      bookingId: booking1Id,
      bookingRoomId: bookingRoom1Id,
      roomId: createdDeluxeRooms[0]!.id,
      checkIn: today,
      checkOut: dayAfter,
      status: 'ACTIVE',
      assignedBy: staffUserId,
    },
    update: {
      status: 'ACTIVE',
    },
  });

  await prisma.hotelStay.upsert({
    where: { bookingId: booking1Id },
    create: {
      id: deterministicUuid('stay-101'),
      businessId,
      propertyId,
      bookingId: booking1Id,
      checkedInBy: staffUserId,
      identityVerified: true,
      guestNotes: 'Early arrival accommodated. VIP Gold guest.',
    },
    update: { identityVerified: true },
  });

  await prisma.hotelFolio.upsert({
    where: { id: folio1Id },
    create: {
      id: folio1Id,
      businessId,
      propertyId,
      bookingId: booking1Id,
      folioNumber: 'FOL-2026-101',
      chargeTotal: 5597.76,
      paymentTotal: 1120.00,
      balance: 4477.76,
      status: 'OPEN',
    },
    update: {
      chargeTotal: 5597.76,
      paymentTotal: 1120.00,
      balance: 4477.76,
      status: 'OPEN',
    },
  });

  // Booking 2: Confirmed Arrival Today (Room 102, 2 adults, 1 child)
  const booking2Id = deterministicUuid('booking-arrival-102');
  const bookingRoom2Id = deterministicUuid('booking-room-102');

  await prisma.hotelBooking.upsert({
    where: { id: booking2Id },
    create: {
      id: booking2Id,
      businessId,
      propertyId,
      customerUserId,
      quoteId: deterministicUuid('quote-102'),
      bookingNumber: 'BK-2026-102',
      status: 'CONFIRMED',
      channel: 'APP',
      paymentMode: 'PAY_AT_HOTEL',
      checkIn: today,
      checkOut: tomorrow,
      nightsCount: 1,
      guestName: 'Ananya Sen',
      guestEmail: 'ananya.sen@example.com',
      guestPhone: '+919876543211',
      arrivalTime: '15:30',
      policySnapshot: { name: 'Standard Flexible Policy', cancellationHours: 24 },
      priceSnapshot: { nightlyRate: 2999, nights: 1, taxRate: 12 },
      roomTotal: 2999,
      discountTotal: 0,
      taxTotal: 359.88,
      feeTotal: 0,
      grandTotal: 3358.88,
      paidAmount: 672.00,
      balanceAmount: 2686.88,
      advanceAmount: 672.00,
    },
    update: { status: 'CONFIRMED' },
  });

  await prisma.hotelBookingRoom.upsert({
    where: { id: bookingRoom2Id },
    create: {
      id: bookingRoom2Id,
      businessId,
      bookingId: booking2Id,
      roomTypeId: deluxeRoomTypeId,
      ratePlanId: cpRatePlanId,
      adults: 2,
      childAges: [6],
      nightlyBreakdown: [{ date: today.toISOString().slice(0, 10), price: 2999 }],
      assignedRoomId: createdDeluxeRooms[1]!.id, // 102
    },
    update: {
      assignedRoomId: createdDeluxeRooms[1]!.id,
      adults: 2,
    },
  });

  await prisma.hotelRoomAssignment.upsert({
    where: { bookingRoomId: bookingRoom2Id },
    create: {
      id: deterministicUuid('assign-102'),
      businessId,
      propertyId,
      bookingId: booking2Id,
      bookingRoomId: bookingRoom2Id,
      roomId: createdDeluxeRooms[1]!.id,
      checkIn: today,
      checkOut: tomorrow,
      status: 'ACTIVE',
      assignedBy: staffUserId,
    },
    update: { status: 'ACTIVE' },
  });

  // Booking 3: Confirmed Upcoming (Room 301 Executive Ocean Suite, 3 adults)
  const booking3Id = deterministicUuid('booking-suite-301');
  const bookingRoom3Id = deterministicUuid('booking-room-301');

  await prisma.hotelBooking.upsert({
    where: { id: booking3Id },
    create: {
      id: booking3Id,
      businessId,
      propertyId,
      customerUserId,
      quoteId: deterministicUuid('quote-301'),
      bookingNumber: 'BK-2026-301',
      status: 'CONFIRMED',
      channel: 'APP',
      paymentMode: 'PAY_AT_HOTEL',
      checkIn: tomorrow,
      checkOut: threeDaysLater,
      nightsCount: 2,
      guestName: 'Vikram Malhotra',
      guestEmail: 'vikram.m@example.com',
      guestPhone: '+919876543212',
      arrivalTime: '13:00',
      policySnapshot: { name: 'Standard Flexible Policy', cancellationHours: 24 },
      priceSnapshot: { nightlyRate: 5499, nights: 2, taxRate: 12 },
      roomTotal: 10998,
      discountTotal: 0,
      taxTotal: 1319.76,
      feeTotal: 0,
      grandTotal: 12317.76,
      paidAmount: 2500.00,
      balanceAmount: 9817.76,
      advanceAmount: 2500.00,
    },
    update: { status: 'CONFIRMED' },
  });

  await prisma.hotelBookingRoom.upsert({
    where: { id: bookingRoom3Id },
    create: {
      id: bookingRoom3Id,
      businessId,
      bookingId: booking3Id,
      roomTypeId: suiteRoomTypeId,
      ratePlanId: cpRatePlanId,
      adults: 3,
      childAges: [],
      nightlyBreakdown: [{ date: tomorrow.toISOString().slice(0, 10), price: 5499 }, { date: dayAfter.toISOString().slice(0, 10), price: 5499 }],
      assignedRoomId: createdSuiteRooms[0]!.id, // 301
    },
    update: {
      assignedRoomId: createdSuiteRooms[0]!.id,
      adults: 3,
    },
  });

  await prisma.hotelRoomAssignment.upsert({
    where: { bookingRoomId: bookingRoom3Id },
    create: {
      id: deterministicUuid('assign-301'),
      businessId,
      propertyId,
      bookingId: booking3Id,
      bookingRoomId: bookingRoom3Id,
      roomId: createdSuiteRooms[0]!.id,
      checkIn: tomorrow,
      checkOut: threeDaysLater,
      status: 'ACTIVE',
      assignedBy: staffUserId,
    },
    update: { status: 'ACTIVE' },
  });

  console.log('✅ Seeded 3 active hotel bookings with occupancy and room assignments!');
  console.log('🎉 Hotel database initialization complete.');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding hotel rooms:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
