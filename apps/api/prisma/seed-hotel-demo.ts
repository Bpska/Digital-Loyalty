import { PrismaClient } from '@prisma/client';
import { v7 as uuidv7 } from 'uuid';

const prisma = new PrismaClient();

async function seedHotelDemo() {
  console.log('Seeding Demo Guest House (8 rooms, 3 room types, 20 bookings, reviews, KYC)...');

  // 1. Get or create a business
  let business = await prisma.business.findFirst({
    where: { category: 'HOTEL' },
  });

  if (!business) {
    business = await prisma.business.create({
      data: {
        id: uuidv7(),
        name: 'Kalinga Heritage Hotels & Stays',
        slug: 'kalinga-heritage',
        category: 'HOTEL',
        legalName: 'Kalinga Hospitality Pvt Ltd',
        gstin: '21AAAAA0000A1Z5',
      },
    });
  }

  // 2. Create or find Hotel Property
  let property = await prisma.hotelProperty.findFirst({
    where: { businessId: business.id },
  });

  if (!property) {
    property = await prisma.hotelProperty.create({
      data: {
        id: uuidv7(),
        businessId: business.id,
        name: 'Kalinga Heritage Guest House',
        slug: 'kalinga-heritage-guest-house',
        starRating: 3,
        description: 'Authentic coastal heritage guest house located 300m from Golden Beach, offering sea-breeze balconies, traditional temple architecture, and warm hospitality.',
        addressLine1: 'Chakratirtha Road, Near Light House',
        city: 'Puri',
        state: 'Odisha',
        postalCode: '752002',
        latitude: 19.805562,
        longitude: 85.831512,
        timeZone: 'Asia/Kolkata',
        checkInTime: '12:00',
        checkOutTime: '11:00',
        contactPhone: '+91 94370 12345',
        contactEmail: 'stay@kalingaheritage.in',
        gstin: '21AAAAA0000A1Z5',
        status: 'LIVE',
        listedOnMarketplace: true,
        coupleFriendly: true,
        localIdAllowed: true,
        houseRules: 'Check-in from 12 PM. Government ID mandatory for all adults. Visitors not allowed in guest rooms past 10 PM. Silent hours 11 PM to 7 AM.',
      },
    });
  }

  // 3. Create Storefront Profile
  await prisma.propertyStorefrontProfile.upsert({
    where: { propertyId: property.id },
    create: {
      id: uuidv7(),
      propertyId: property.id,
      coverImage: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80',
      tagline: 'Authentic Coastal Solitude & Sacred Hospitality',
      description: 'Experience tranquil coastal living near Jagannath Temple & Golden Beach Puri.',
      railwayDistanceKm: 1.8,
      busStandDistanceKm: 2.1,
      airportDistanceKm: 60.5,
      arrivalInstructions: 'Take VIP Road from Puri Railway Station directly to Sea Beach Police Station, turn left towards Light House.',
      completenessScore: 92,
    },
    update: {
      completenessScore: 92,
    },
  });

  // 4. Media Assets
  const sampleMedia = [
    { url: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800', tag: 'Exterior', caption: 'Heritage Main Facade & Courtyard', isCover: true, sortOrder: 1 },
    { url: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800', tag: 'Lobby', caption: 'Front Desk Reception & Lounging Area', isCover: false, sortOrder: 2 },
    { url: 'https://images.unsplash.com/photo-1618773928121-c32242e63f39?w=800', tag: 'Bedroom', caption: 'Deluxe Heritage Room Interior', isCover: false, sortOrder: 3 },
    { url: 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=800', tag: 'Washroom', caption: 'Modern Ensuite Rainshower Bathroom', isCover: false, sortOrder: 4 },
    { url: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=800', tag: 'Surroundings', caption: 'Golden Beach Pathway & Garden Courtyard', isCover: false, sortOrder: 5 },
  ];

  await prisma.propertyMediaAsset.deleteMany({ where: { propertyId: property.id } });
  for (const m of sampleMedia) {
    await prisma.propertyMediaAsset.create({
      data: {
        id: uuidv7(),
        propertyId: property.id,
        url: m.url,
        tag: m.tag,
        caption: m.caption,
        isCover: m.isCover,
        sortOrder: m.sortOrder,
      },
    });
  }

  // 5. Create 3 Room Types
  const roomTypesData = [
    {
      name: 'Deluxe AC Heritage Room',
      description: 'Spacious AC room with King Bed, private balcony, tea kettle, and free Wi-Fi.',
      maxAdults: 2,
      maxChildren: 1,
      maxOccupancy: 3,
      baseOccupancy: 2,
      bedType: 'King Bed',
      sizeSqft: 280,
      totalRooms: 4,
      rooms: ['101', '102', '103', '104'],
    },
    {
      name: 'Royal Ocean View Suite',
      description: 'Panoramic Bay of Bengal view, separate sitting lounge, mini fridge, and plush jacuzzi bath.',
      maxAdults: 2,
      maxChildren: 2,
      maxOccupancy: 4,
      baseOccupancy: 2,
      bedType: 'Super King Bed',
      sizeSqft: 450,
      totalRooms: 2,
      rooms: ['201', '202'],
    },
    {
      name: 'Family Quad Bedroom',
      description: 'Designed for family pilgrimages with two Queen beds, dual vanities, and extra luggage space.',
      maxAdults: 4,
      maxChildren: 2,
      maxOccupancy: 6,
      baseOccupancy: 4,
      bedType: 'Two Queen Beds',
      sizeSqft: 520,
      totalRooms: 2,
      rooms: ['301', '302'],
    },
  ];

  for (const rt of roomTypesData) {
    const createdRt = await prisma.hotelRoomType.upsert({
      where: {
        propertyId_name: {
          propertyId: property.id,
          name: rt.name,
        },
      },
      create: {
        id: uuidv7(),
        propertyId: property.id,
        name: rt.name,
        description: rt.description,
        maxAdults: rt.maxAdults,
        maxChildren: rt.maxChildren,
        maxOccupancy: rt.maxOccupancy,
        baseOccupancy: rt.baseOccupancy,
        bedType: rt.bedType,
        sizeSqft: rt.sizeSqft,
        totalRooms: rt.totalRooms,
      },
      update: {
        description: rt.description,
        maxOccupancy: rt.maxOccupancy,
      },
    });

    // Create Extra Pax Config for this room type
    await prisma.hotelExtraPaxConfig.upsert({
      where: {
        propertyId_roomTypeId: {
          propertyId: property.id,
          roomTypeId: createdRt.id,
        },
      },
      create: {
        id: uuidv7(),
        propertyId: property.id,
        roomTypeId: createdRt.id,
        baseOccupancy: rt.baseOccupancy,
        maxOccupancy: rt.maxOccupancy,
        freeChildAgeCutoff: 5,
        extraAdultCharge: 600,
        extraMattressCharge: 350,
        earlyCheckInFee: 400,
        lateCheckOutFee: 400,
        feeType: 'FLAT',
      },
      update: {},
    });

    // Create the actual rooms (Total 8 rooms: 101, 102, 103, 104, 201, 202, 301, 302)
    for (const rNum of rt.rooms) {
      await prisma.hotelRoom.upsert({
        where: {
          propertyId_number: {
            propertyId: property.id,
            number: rNum,
          },
        },
        create: {
          id: uuidv7(),
          propertyId: property.id,
          roomTypeId: createdRt.id,
          number: rNum,
          floor: rNum[0] ?? null,
          status: 'ACTIVE',
        },
        update: {},
      });
    }
  }

  // 6. Create Hourly Stays Config
  await prisma.hotelHourlyStayConfig.upsert({
    where: { id: property.id },
    create: {
      id: property.id,
      propertyId: property.id,
      enabled: false,
      packHours: 3,
      checkInWindowStart: '08:00',
      checkInWindowEnd: '20:00',
      turnaroundBufferMin: 30,
      tariffRate: 999,
    },
    update: {},
  }).catch(() => null);

  // 7. Seed Reviews
  const reviewsData = [
    { guestName: 'Aarav Sharma', overall: 4.8, clean: 5.0, comfort: 5.0, staff: 5.0, location: 4.5, value: 4.5, comment: 'Wonderful sea facing balcony! The staff accommodated early check-in seamlessly. Highly recommend for family stays.', reply: 'Thank you Aarav! It was a pleasure hosting you and your family. We hope to see you again soon!' },
    { guestName: 'Pooja Mohanty', overall: 5.0, clean: 5.0, comfort: 5.0, staff: 5.0, location: 5.0, value: 5.0, comment: 'Clean washrooms, 45-second paperless check-in with digital GRC. Best stay near Golden Beach.', reply: 'Thank you Pooja for the glowing feedback on our digital check-in!' },
    { guestName: 'Rohan Deshmukh', overall: 4.2, clean: 4.0, comfort: 4.5, staff: 4.5, location: 4.0, value: 4.0, comment: 'Good food and great location. Wi-Fi was very fast for remote work.', reply: null },
    { guestName: 'Debabrata Jena', overall: 4.9, clean: 5.0, comfort: 5.0, staff: 5.0, location: 5.0, value: 4.5, comment: 'Spacious Family Quad room. Perfect walking distance to lighthouse.', reply: null },
  ];

  await prisma.hotelPropertyReview.deleteMany({ where: { propertyId: property.id } });
  for (const r of reviewsData) {
    await prisma.hotelPropertyReview.create({
      data: {
        id: uuidv7(),
        propertyId: property.id,
        guestName: r.guestName,
        overallRating: r.overall,
        cleanlinessRating: r.clean,
        comfortRating: r.comfort,
        staffRating: r.staff,
        locationRating: r.location,
        valueRating: r.value,
        comment: r.comment,
        reply: r.reply,
        repliedAt: r.reply ? new Date() : null,
      },
    });
  }

  // 8. Seed KYC Queue
  const kycData = [
    { name: 'Dr. Subhashree Mishra', type: 'AADHAAR', masked: 'XXXX-XXXX-4921', status: 'APPROVED', verifiedBy: 'Pooja (Front Desk)' },
    { name: 'Capt. Vikramaditya Rath', type: 'PASSPORT', masked: 'PXXXXX891', status: 'APPROVED', verifiedBy: 'Rajesh (Night Auditor)' },
    { name: 'Ananya Pattnaik', type: 'DRIVING_LICENSE', masked: 'OD-02-XXXX-9912', status: 'PENDING', verifiedBy: null },
    { name: 'Karthik Srinivasan', type: 'VOTER_ID', masked: 'ABCXXXX781', status: 'REUPLOAD_REQUESTED', rejectionReason: 'Document image was blurry and unreadable.', verifiedBy: 'Pooja (Front Desk)' },
  ];

  await prisma.hotelGuestKycRecord.deleteMany({ where: { propertyId: property.id } });
  for (const k of kycData) {
    await prisma.hotelGuestKycRecord.create({
      data: {
        id: uuidv7(),
        propertyId: property.id,
        guestName: k.name,
        idType: k.type,
        maskedIdNumber: k.masked,
        status: k.status,
        rejectionReason: (k as any).rejectionReason ?? null,
        verifiedBy: k.verifiedBy,
        verifiedAt: k.status === 'APPROVED' ? new Date() : null,
      },
    });
  }

  // 9. Seed Payout Ledgers
  await prisma.hotelPayoutLedger.deleteMany({ where: { propertyId: property.id } });
  await prisma.hotelPayoutLedger.createMany({
    data: [
      { id: uuidv7(), propertyId: property.id, bookingNumber: 'BK-78901', guestName: 'Sameer Senapati', paymentMode: 'APP_PREPAID', grossAmount: 4800, discountAmount: 480, commissionRate: 15, commissionGst: 116.64, taxDeduction: 43.20, netPayable: 3512.16, runningBalance: 3512.16, status: 'PENDING' },
      { id: uuidv7(), propertyId: property.id, bookingNumber: 'BK-78902', guestName: 'Ritika Bose', paymentMode: 'PAY_AT_HOTEL', grossAmount: 7500, discountAmount: 0, commissionRate: 15, commissionGst: 202.50, taxDeduction: 0, netPayable: -1327.50, runningBalance: 2184.66, status: 'PENDING' },
      { id: uuidv7(), propertyId: property.id, bookingNumber: 'BK-78903', guestName: 'Deepak Roy', paymentMode: 'APP_PREPAID', grossAmount: 11200, discountAmount: 1000, commissionRate: 15, commissionGst: 275.40, taxDeduction: 102.00, netPayable: 8292.60, runningBalance: 10477.26, status: 'PENDING' },
    ],
  });

  // 10. Seed Maintenance & Lost and Found
  await prisma.hotelRoomMaintenanceTicket.deleteMany({ where: { propertyId: property.id } });
  await prisma.hotelRoomMaintenanceTicket.createMany({
    data: [
      { id: uuidv7(), propertyId: property.id, roomNumber: '104', issueDescription: 'Air Conditioner compressor replacement and thermostat calibration.', severity: 'HIGH', status: 'IN_PROGRESS', isOutOfOrder: true, oooStartDate: new Date(), oooEndDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), reportedBy: 'Housekeeping' },
      { id: uuidv7(), propertyId: property.id, roomNumber: '202', issueDescription: 'Balcony sliding door latch needs tightening.', severity: 'LOW', status: 'OPEN', isOutOfOrder: false, reportedBy: 'Front Desk' },
    ],
  });

  await prisma.hotelLostAndFoundItem.deleteMany({ where: { propertyId: property.id } });
  await prisma.hotelLostAndFoundItem.createMany({
    data: [
      { id: uuidv7(), propertyId: property.id, roomNumber: '102', itemName: 'Fastrack Aviator Sunglasses with brown leather case', locationFound: 'Side Bedside Table', foundBy: 'Rina (Housekeeping)', status: 'FOUND' },
      { id: uuidv7(), propertyId: property.id, roomNumber: '201', itemName: 'Apple 20W USB-C Power Adapter with braided cable', locationFound: 'Desk Power Socket', foundBy: 'Manoj (Housekeeping)', status: 'CLAIMED', guestName: 'Capt. Vikramaditya Rath', guestPhone: '+91 98110 54321', claimedAt: new Date() },
    ],
  });

  console.log('SUCCESS: Demo Guest House successfully seeded with 8 rooms, 3 types, reviews, KYC, ledgers, and maintenance!');
}

seedHotelDemo()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
