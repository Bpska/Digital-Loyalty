import { createHash } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

function deterministicUuid(seed: string): string {
  const hash = createHash('md5').update(seed).digest('hex');
  // Format as standard UUID: 8-4-4-4-12
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-a${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
}

async function main() {
  console.log('🌱 Starting comprehensive database seed for Logisaar API...');

  const defaultPasswordHash = await argon2.hash('Password123!', { type: argon2.argon2id });

  const businessId = 'b0000000-0000-4000-8000-000000000001';
  const branchId = 'b0000000-0000-4000-8000-000000000002';
  const cafeBusinessId = 'b0000000-0000-4000-8000-000000000003';
  const cafeBranchId = 'b0000000-0000-4000-8000-000000000004';
  const userId = 'c0000000-0000-4000-8000-000000000001';
  const customerId = 'c0000000-0000-4000-8000-000000000002';

  // 1. Super Admin / Owner User
  await prisma.user.upsert({
    where: { id: userId },
    create: {
      id: userId,
      email: 'owner@kalingaresidency.com',
      phone: '+919876500001',
      name: 'Vikramaditya Mohapatra',
      platformRole: 'NONE',
      personRole: 'CUSTOMER',
      passwordHash: defaultPasswordHash,
    },
    update: {
      email: 'owner@kalingaresidency.com',
      name: 'Vikramaditya Mohapatra',
      passwordHash: defaultPasswordHash,
    },
  });

  // 2. Demo Customer User
  await prisma.user.upsert({
    where: { id: customerId },
    create: {
      id: customerId,
      email: 'rajesh.m@gmail.com',
      phone: '+919876543210',
      name: 'Rajesh Mohapatra',
      platformRole: 'NONE',
      personRole: 'CUSTOMER',
    },
    update: {
      name: 'Rajesh Mohapatra',
      email: 'rajesh.m@gmail.com',
    },
  });

  // 3. Hotel Business
  await prisma.business.upsert({
    where: { id: businessId },
    create: {
      id: businessId,
      name: 'Hotel Kalinga Residency & Palace',
      slug: 'hotel-kalinga-residency',
      category: 'HOTEL',
      timezone: 'Asia/Kolkata',
      currency: 'INR',
      status: 'ACTIVE',
      gstin: '21AAAAA0000A1Z5',
    },
    update: {
      name: 'Hotel Kalinga Residency & Palace',
      category: 'HOTEL',
      status: 'ACTIVE',
    },
  });

  // Business Industry Pack
  await prisma.businessIndustryPack.upsert({
    where: { businessId_pack: { businessId, pack: 'HOTEL' } },
    create: {
      id: deterministicUuid('pack-hotel'),
      businessId,
      pack: 'HOTEL',
      enabled: true,
      settings: { paymentModel: 'PAY_AT_HOTEL', advancePercent: 20 },
    },
    update: { enabled: true },
  });

  // Hotel Branch
  await prisma.branch.upsert({
    where: { id: branchId },
    create: {
      id: branchId,
      businessId,
      name: 'Puri Sea Beach Resort',
      code: 'KR-PURI',
      phone: '+916752223456',
      addressLine1: 'VIP Road, Near Golden Beach',
      city: 'Puri',
      state: 'Odisha',
      postalCode: '752001',
      isPrimary: true,
      isActive: true,
    },
    update: {
      name: 'Puri Sea Beach Resort',
      isActive: true,
    },
  });

  // Membership
  await prisma.membership.upsert({
    where: { businessId_userId: { businessId, userId } },
    create: {
      id: deterministicUuid('membership-owner'),
      businessId,
      userId,
      role: 'OWNER',
      isActive: true,
    },
    update: { role: 'OWNER', isActive: true },
  });

  // 4. Cafe Business
  await prisma.business.upsert({
    where: { id: cafeBusinessId },
    create: {
      id: cafeBusinessId,
      name: 'Masala Brew Café',
      slug: 'masala-brew-cafe',
      category: 'RESTAURANT',
      timezone: 'Asia/Kolkata',
      currency: 'INR',
      status: 'ACTIVE',
      gstin: '29AAAAA1111A1Z8',
    },
    update: {
      name: 'Masala Brew Café',
      status: 'ACTIVE',
    },
  });

  await prisma.branch.upsert({
    where: { id: cafeBranchId },
    create: {
      id: cafeBranchId,
      businessId: cafeBusinessId,
      name: 'Indiranagar Flagship',
      code: 'MBC-IND',
      phone: '+918025250001',
      addressLine1: '100ft Road, Indiranagar',
      city: 'Bengaluru',
      state: 'Karnataka',
      postalCode: '560038',
      isPrimary: true,
      isActive: true,
    },
    update: {
      name: 'Indiranagar Flagship',
      isActive: true,
    },
  });

  // 5. Hotel Amenities
  const amenitiesList = [
    { code: 'WIFI', name: 'Free High-Speed Wi-Fi', category: 'CONNECTIVITY' },
    { code: 'POOL', name: 'Infinity Swimming Pool', category: 'LEISURE' },
    { code: 'SPA', name: 'Ayurvedic Wellness Spa', category: 'WELLNESS' },
    { code: 'BEACH', name: 'Private Beach Access', category: 'LOCATION' },
    { code: 'ROOM_SERVICE', name: '24/7 Room Service & Butler', category: 'SERVICE' },
    { code: 'PARKING', name: 'Complimentary Valet Parking', category: 'TRANSPORT' },
    { code: 'DINING', name: 'Fine-Dining Multi-Cuisine Restaurant', category: 'DINING' },
    { code: 'AC', name: 'Central Air Conditioning', category: 'ROOM' },
  ];

  const amenityMap = new Map<string, string>();
  for (const a of amenitiesList) {
    const id = deterministicUuid(`amenity-${a.code}`);
    const record = await prisma.hotelAmenity.upsert({
      where: { code: a.code },
      create: {
        id,
        code: a.code,
        name: a.name,
        category: a.category,
        isActive: true,
      },
      update: { name: a.name, isActive: true },
    });
    amenityMap.set(a.code, record.id);
  }

  // 6. Hotel Property (The exact property used in mobile app and public API)
  const propertyId = '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d';
  await prisma.hotelProperty.upsert({
    where: { id: propertyId },
    create: {
      id: propertyId,
      businessId,
      branchId,
      name: 'Hotel Kalinga Residency, Puri',
      slug: 'hotel-kalinga-residency',
      starRating: 5,
      description: 'Luxury beachfront sanctuary along the pristine Puri coastline, overlooking the Bay of Bengal.',
      addressLine1: 'VIP Road, Near Golden Beach',
      city: 'Puri',
      locality: 'Sea Beach',
      state: 'Odisha',
      postalCode: '752001',
      latitude: 19.7983,
      longitude: 85.8249,
      timeZone: 'Asia/Kolkata',
      checkInTime: '14:00',
      checkOutTime: '11:00',
      contactPhone: '+91-6752-223456',
      contactEmail: 'stay@kalingaresidency.com',
      status: 'LIVE',
      listedOnMarketplace: true,
      minGuestAge: 18,
      coupleFriendly: true,
      localIdAllowed: true,
      houseRules: 'Valid government ID mandatory at check-in. Non-smoking property.',
    },
    update: {
      status: 'LIVE',
      listedOnMarketplace: true,
      starRating: 5,
    },
  });

  // Link Amenities to Property
  for (const a of amenitiesList) {
    const amenityId = amenityMap.get(a.code)!;
    await prisma.hotelPropertyAmenity.upsert({
      where: { propertyId_amenityId: { propertyId, amenityId } },
      create: { propertyId, amenityId },
      update: {},
    });
  }

  // 7. Policy
  const policyId = deterministicUuid('policy-standard-1');
  await prisma.hotelPropertyPolicy.upsert({
    where: { propertyId_version: { propertyId, version: 1 } },
    create: {
      id: policyId,
      propertyId,
      version: 1,
      name: 'Standard Flexible Policy',
      cancellation: { freeUntilHours: 24, latePenalty: 'FIRST_NIGHT' },
      childPolicy: { freeAgeMax: 5 },
      extraBedPolicy: { available: true, maxExtraBeds: 1, pricePerNight: 800 },
      paymentPolicy: { model: 'PAY_AT_HOTEL', advancePercent: 20 },
      idRequirements: { localIdAllowed: true, acceptedTypes: ['Aadhaar', 'Passport', 'Voter ID'] },
      isActive: true,
    },
    update: { isActive: true },
  });

  // 8. Room Types
  const deluxeRoomTypeId = 'd1111111-1111-4111-8111-111111111111';
  const suiteRoomTypeId = 'd2222222-2222-4222-8222-222222222222';

  await prisma.hotelRoomType.upsert({
    where: { id: deluxeRoomTypeId },
    create: {
      id: deluxeRoomTypeId,
      propertyId,
      name: 'Deluxe Heritage Room',
      description: 'Elegant room with private sea-facing balcony, premium king bedding, and luxury rain shower.',
      maxAdults: 3,
      maxChildren: 2,
      maxOccupancy: 4,
      baseOccupancy: 2,
      bedType: 'King Bed',
      sizeSqft: 380,
      view: 'Ocean View',
      smoking: false,
      totalRooms: 15,
      sort: 1,
      isActive: true,
    },
    update: { totalRooms: 15, isActive: true },
  });

  await prisma.hotelRoomType.upsert({
    where: { id: suiteRoomTypeId },
    create: {
      id: suiteRoomTypeId,
      propertyId,
      name: 'Executive Ocean Suite',
      description: 'Palatial master suite with separate living parlor, oceanfront sun terrace, and jacuzzi.',
      maxAdults: 4,
      maxChildren: 2,
      maxOccupancy: 5,
      baseOccupancy: 2,
      bedType: 'King Bed + Sofa Bed',
      sizeSqft: 650,
      view: 'Panoramic Bay View',
      smoking: false,
      totalRooms: 8,
      sort: 2,
      isActive: true,
    },
    update: { totalRooms: 8, isActive: true },
  });

  // 9. Rate Plans
  const epRatePlanId = 'e1111111-1111-4111-8111-111111111111';
  const cpRatePlanId = 'e2222222-2222-4222-8222-222222222222';

  await prisma.hotelRatePlan.upsert({
    where: { id: epRatePlanId },
    create: {
      id: epRatePlanId,
      propertyId,
      name: 'Best Flexible Rate (Room Only)',
      mealPlan: 'EP',
      cancellationPolicyId: policyId,
      refundable: true,
      prepaymentRequired: false,
      advancePercent: 0,
      channelVisibility: 'ALL',
      minStayDefault: 1,
      isActive: true,
    },
    update: { isActive: true },
  });

  await prisma.hotelRatePlan.upsert({
    where: { id: cpRatePlanId },
    create: {
      id: cpRatePlanId,
      propertyId,
      name: 'Bed & Breakfast Package',
      mealPlan: 'CP',
      cancellationPolicyId: policyId,
      refundable: true,
      prepaymentRequired: true,
      advancePercent: 20,
      channelVisibility: 'ALL',
      minStayDefault: 1,
      isActive: true,
    },
    update: { isActive: true },
  });

  // Link Room Types to Rate Plans
  for (const rtId of [deluxeRoomTypeId, suiteRoomTypeId]) {
    for (const rpId of [epRatePlanId, cpRatePlanId]) {
      await prisma.hotelRoomTypeRatePlan.upsert({
        where: { roomTypeId_ratePlanId: { roomTypeId: rtId, ratePlanId: rpId } },
        create: { roomTypeId: rtId, ratePlanId: rpId },
        update: {},
      });
    }
  }

  // 10. Tax Slabs
  const taxSlabId = 'f1111111-1111-4111-8111-111111111111';
  await prisma.hotelAccommodationTaxSlab.upsert({
    where: { id: taxSlabId },
    create: {
      id: taxSlabId,
      businessId,
      propertyId,
      name: 'GST 12% Standard Hospitality',
      minTariff: 0,
      maxTariff: 7500,
      taxRate: 12,
      cessRate: 0,
      priceIncludesTax: false,
      effectiveFrom: new Date('2024-01-01'),
    },
    update: { taxRate: 12 },
  });

  // 11. Seed 60 Days of Inventory, Rates, and Restrictions
  console.log('📅 Seeding 60 days of hotel inventory, rates, and restrictions...');
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let i = 0; i < 60; i++) {
    const d = new Date(today.getTime() + i * 86400000);
    const dateStr = d.toISOString().slice(0, 10);
    const dateObj = new Date(dateStr);

    // Deluxe Inventory
    await prisma.hotelInventoryDay.upsert({
      where: { roomTypeId_date: { roomTypeId: deluxeRoomTypeId, date: dateObj } },
      create: {
        id: deterministicUuid(`inv-deluxe-${dateStr}`),
        businessId,
        propertyId,
        roomTypeId: deluxeRoomTypeId,
        date: dateObj,
        total: 15,
        sold: 0,
        held: 0,
        blocked: 0,
        outOfOrder: 0,
        stopSell: false,
      },
      update: { total: 15, stopSell: false },
    });

    // Suite Inventory
    await prisma.hotelInventoryDay.upsert({
      where: { roomTypeId_date: { roomTypeId: suiteRoomTypeId, date: dateObj } },
      create: {
        id: deterministicUuid(`inv-suite-${dateStr}`),
        businessId,
        propertyId,
        roomTypeId: suiteRoomTypeId,
        date: dateObj,
        total: 8,
        sold: 0,
        held: 0,
        blocked: 0,
        outOfOrder: 0,
        stopSell: false,
      },
      update: { total: 8, stopSell: false },
    });

    // Rates
    // Deluxe EP
    await prisma.hotelRateDay.upsert({
      where: { roomTypeId_ratePlanId_date: { roomTypeId: deluxeRoomTypeId, ratePlanId: epRatePlanId, date: dateObj } },
      create: {
        id: deterministicUuid(`rate-d-ep-${dateStr}`),
        businessId,
        propertyId,
        roomTypeId: deluxeRoomTypeId,
        ratePlanId: epRatePlanId,
        date: dateObj,
        basePrice: 2499,
        extraAdultPrice: 800,
        extraChildPrice: 400,
        singleOccupancyPrice: 2199,
      },
      update: { basePrice: 2499 },
    });

    // Deluxe CP
    await prisma.hotelRateDay.upsert({
      where: { roomTypeId_ratePlanId_date: { roomTypeId: deluxeRoomTypeId, ratePlanId: cpRatePlanId, date: dateObj } },
      create: {
        id: deterministicUuid(`rate-d-cp-${dateStr}`),
        businessId,
        propertyId,
        roomTypeId: deluxeRoomTypeId,
        ratePlanId: cpRatePlanId,
        date: dateObj,
        basePrice: 2999,
        extraAdultPrice: 1000,
        extraChildPrice: 500,
        singleOccupancyPrice: 2699,
      },
      update: { basePrice: 2999 },
    });

    // Suite EP
    await prisma.hotelRateDay.upsert({
      where: { roomTypeId_ratePlanId_date: { roomTypeId: suiteRoomTypeId, ratePlanId: epRatePlanId, date: dateObj } },
      create: {
        id: deterministicUuid(`rate-s-ep-${dateStr}`),
        businessId,
        propertyId,
        roomTypeId: suiteRoomTypeId,
        ratePlanId: epRatePlanId,
        date: dateObj,
        basePrice: 4899,
        extraAdultPrice: 1200,
        extraChildPrice: 600,
        singleOccupancyPrice: 4499,
      },
      update: { basePrice: 4899 },
    });

    // Suite CP
    await prisma.hotelRateDay.upsert({
      where: { roomTypeId_ratePlanId_date: { roomTypeId: suiteRoomTypeId, ratePlanId: cpRatePlanId, date: dateObj } },
      create: {
        id: deterministicUuid(`rate-s-cp-${dateStr}`),
        businessId,
        propertyId,
        roomTypeId: suiteRoomTypeId,
        ratePlanId: cpRatePlanId,
        date: dateObj,
        basePrice: 5499,
        extraAdultPrice: 1400,
        extraChildPrice: 700,
        singleOccupancyPrice: 5099,
      },
      update: { basePrice: 5499 },
    });

    // Restrictions
    for (const rtId of [deluxeRoomTypeId, suiteRoomTypeId]) {
      for (const rpId of [epRatePlanId, cpRatePlanId]) {
        await prisma.hotelRestrictionDay.upsert({
          where: { roomTypeId_ratePlanId_date: { roomTypeId: rtId, ratePlanId: rpId, date: dateObj } },
          create: {
            id: deterministicUuid(`rest-${rtId.slice(0, 4)}-${rpId.slice(0, 4)}-${dateStr}`),
            businessId,
            propertyId,
            roomTypeId: rtId,
            ratePlanId: rpId,
            date: dateObj,
            stopSell: false,
            closedToArrival: false,
            closedToDeparture: false,
            minStay: 1,
          },
          update: { stopSell: false, closedToArrival: false, closedToDeparture: false },
        });
      }
    }
  }

  // 12. Seed Loyalty Wallet for Demo Customer
  await prisma.loyaltyWallet.upsert({
    where: { businessId_customerId: { businessId, customerId } },
    create: {
      id: deterministicUuid('loyalty-wallet-customer'),
      businessId,
      customerId,
      pointsBalance: 1250,
      lifetimeEarned: 2400,
      lifetimeRedeemed: 1150,
    },
    update: { pointsBalance: 1250 },
  });

  console.log('✅ Seeding completed successfully!');
  console.log(`🏨 Property: "Hotel Kalinga Residency, Puri" (ID: ${propertyId})`);
  console.log(`🛏️ Rooms: Deluxe Heritage Room (${deluxeRoomTypeId}), Executive Ocean Suite (${suiteRoomTypeId})`);
  console.log(`🏷️ Rate Plans: EP (${epRatePlanId}), CP (${cpRatePlanId})`);
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
