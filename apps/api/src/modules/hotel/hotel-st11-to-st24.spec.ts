jest.mock('uuid', () => ({
  v7: () => '00000000-0000-4000-8000-000000000099',
}));

import { Prisma } from '@prisma/client';
import { HotelBookingService } from './hotel-booking.service';
import { HotelExtranetService } from './hotel-extranet.service';
import { HotelOperationsService } from './hotel-operations.service';
import { staffPanelCatalog } from '../staff-panels/staff-panel-catalog';
import { staffRolePresets } from '../staff-panels/staff-role-presets';

describe('ST-11 to ST-24 Regression Suite', () => {
  const businessId = '11111111-1111-4111-8111-111111111111';
  const propertyId = '22222222-2222-4222-8222-222222222222';
  const bookingId = '33333333-3333-4333-8333-333333333333';

  function createExtranetService(mockTx: any) {
    const db = {
      forTenant: jest.fn(async (_bizId: string, fn: (tx: any) => Promise<any>) => fn(mockTx)),
    };
    return new HotelExtranetService(db as any);
  }

  function createOpsService(mockTx: any) {
    const tenants = {
      forTenant: jest.fn(async (_bizId: string, fn: (tx: any) => Promise<any>) => fn(mockTx)),
    };
    return new HotelOperationsService(tenants as any);
  }

  it('ST-11: rejects invalid media URL schemes when creating media assets', async () => {
    const service = createExtranetService({});
    await expect(
      service.addMediaAsset(businessId, propertyId, {
        url: 'javascript:alert(1)',
        tag: 'ROOM',
      } as any),
    ).rejects.toThrow('Media URL must reference an uploaded asset or valid http(s) URL.');
  });

  it('ST-12: resolving maintenance ticket decrements outOfOrder and restores ACTIVE while preserving DIRTY housekeeping status', async () => {
    const tx = {
      hotelRoomMaintenanceTicket: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'tkt-1',
          propertyId,
          roomNumber: '101',
          status: 'IN_PROGRESS',
          isOutOfOrder: true,
          oooStartDate: new Date('2026-12-12T00:00:00Z'),
          oooEndDate: new Date('2026-12-14T00:00:00Z'),
          property: { businessId, timeZone: 'Asia/Kolkata' },
        }),
        count: jest.fn().mockResolvedValue(0),
        update: jest.fn().mockResolvedValue({
          id: 'tkt-1',
          propertyId,
          roomNumber: '101',
          status: 'RESOLVED',
          isOutOfOrder: true,
        }),
      },
      $queryRaw: jest.fn().mockResolvedValue([{ id: 'room-1' }]),
      $executeRaw: jest.fn().mockResolvedValue(2),
      hotelRoom: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'room-1',
          propertyId,
          number: '101',
          roomTypeId: 'rt-1',
          status: 'OUT_OF_ORDER',
          housekeepingStatus: 'DIRTY',
        }),
        update: jest.fn().mockResolvedValue({ id: 'room-1', status: 'ACTIVE' }),
      },
      hotelInventoryDay: {
        updateMany: jest.fn().mockResolvedValue({ count: 2 }),
      },
      outboxEvent: {
        create: jest.fn().mockResolvedValue({ id: 'ev-1' }),
      },
      hotelSystemAuditLog: {
        create: jest.fn().mockResolvedValue({ id: 'aud-1' }),
      },
    };
    const service = createExtranetService(tx);
    await service.updateMaintenanceTicket(businessId, 'tkt-1', { status: 'RESOLVED' });

    expect(tx.$executeRaw).toHaveBeenCalled();
    expect(tx.hotelRoom.update).toHaveBeenCalledWith({
      where: { id: 'room-1' },
      data: { status: 'ACTIVE' },
    });
    expect(tx.hotelRoom.update).not.toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ housekeepingStatus: 'CLEAN' }) }),
    );
  });

  it('ST-13: deleteSeasonalPricing verifies property ownership before deleting', async () => {
    const tx = {
      hotelSeasonalPricingRule: {
        findFirst: jest.fn().mockResolvedValue(null),
      },
    };
    const service = createExtranetService(tx);
    await expect(service.deleteSeasonalPricing(businessId, 'rule-missing')).rejects.toThrow(
      'Seasonal pricing rule not found',
    );
    expect(tx.hotelSeasonalPricingRule.findFirst).toHaveBeenCalledWith({
      where: { id: 'rule-missing', property: { businessId } },
    });
  });

  it('ST-14: createPackage validates pricing and date order, and supports idempotent draft saving', async () => {
    const tx = {
      hotelProperty: { findFirst: jest.fn().mockResolvedValue({ id: propertyId }) },
      idempotencyKey: {
        findUnique: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockResolvedValue({ id: 'idk-1' }),
      },
      hotelRoomType: {
        findFirst: jest.fn().mockResolvedValue({ id: 'rt-1' }),
      },
      hotelPackage: {
        create: jest.fn().mockResolvedValue({
          id: 'pkg-1',
          name: 'Weekend Getaway',
          price: 4999,
          durationNights: 2,
          isActive: false,
        }),
      },
    };
    const service = createExtranetService(tx);
    await expect(
      service.createPackage(businessId, propertyId, {
        name: 'Bad Date Package',
        price: 3000,
        durationNights: 2,
        validFrom: '2026-12-20',
        validTo: '2026-12-10',
      } as any),
    ).rejects.toThrow('Package end date must be on or after the start date.');

    const pkg = await service.createPackage(
      businessId,
      propertyId,
      {
        name: 'Weekend Getaway',
        price: 4999,
        durationNights: 2,
        roomTypeId: 'rt-1',
        includedItems: ['Breakfast'],
        isActive: false,
      } as any,
      'idem-pkg-1',
    );
    expect(pkg.isActive).toBe(false);
    expect(tx.hotelPackage.create).toHaveBeenCalled();
  });

  it('ST-15: createExpense validates positive amount and rejects invalid calendar dates', async () => {
    const tx = {
      hotelProperty: { findFirst: jest.fn().mockResolvedValue({ id: propertyId }) },
      idempotencyKey: { findUnique: jest.fn().mockResolvedValue(null) },
    };
    const service = createExtranetService(tx);
    await expect(
      service.createExpense(
        businessId,
        propertyId,
        {
          title: 'Linen Laundry',
          category: 'LAUNDRY',
          amount: 0,
          paymentMethod: 'CASH',
          expenseDate: '2026-12-12',
        } as any,
        'user-1',
      ),
    ).rejects.toThrow('Expense amount must be greater than zero');

    await expect(
      service.createExpense(
        businessId,
        propertyId,
        {
          title: 'Linen Laundry',
          category: 'LAUNDRY',
          amount: 550,
          paymentMethod: 'CASH',
          expenseDate: '2026-02-30',
        } as any,
        'user-1',
      ),
    ).rejects.toThrow('Expense date must be a valid calendar date.');
  });

  it('ST-16: getRevenueAnalytics reports 0 ADR and 0 occupiedRooms on empty/un-checked-in property', async () => {
    const tx = {
      hotelProperty: {
        findFirst: jest.fn().mockResolvedValue({ id: propertyId, timeZone: 'Asia/Kolkata' }),
      },
      hotelBooking: { findMany: jest.fn().mockResolvedValue([]) },
      hotelFolio: { findMany: jest.fn().mockResolvedValue([]) },
      hotelFolioCharge: { findMany: jest.fn().mockResolvedValue([]) },
      hotelFolioPayment: { findMany: jest.fn().mockResolvedValue([]) },
      hotelPropertyExpense: { findMany: jest.fn().mockResolvedValue([]) },
      hotelRoom: {
        findMany: jest.fn().mockResolvedValue([
          { id: 'r1', roomTypeId: 'rt1', assignments: [], roomType: { name: 'Deluxe' } },
          { id: 'r2', roomTypeId: 'rt1', assignments: [], roomType: { name: 'Deluxe' } },
        ]),
      },
      hotelRoomType: { findMany: jest.fn().mockResolvedValue([{ id: 'rt1', name: 'Deluxe', totalRooms: 2 }]) },
    };
    const service = createExtranetService(tx);
    const analytics: any = await service.getRevenueAnalytics(businessId, propertyId);
    expect(analytics.summary.todayRevenue).toBe(0);
    expect(analytics.summary.adr).toBe(0);
    expect(analytics.summary.occupiedRooms).toBe(0);
  });

  it('ST-17: getPayoutLedger excludes direct WALK_IN/DIRECT/PHONE commission and only counts current-month SETTLED payouts', async () => {
    const now = new Date();
    const lastMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 15));
    const tx = {
      hotelProperty: {
        findFirst: jest.fn().mockResolvedValue({ id: propertyId, timeZone: 'Asia/Kolkata' }),
      },
      hotelPayoutLedger: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 'l-direct',
            propertyId,
            bookingId: 'b-direct',
            bookingNumber: 'BK-DIRECT',
            guestName: 'Direct WalkIn',
            channel: 'WALK_IN',
            paymentMode: 'PREPAID',
            grossAmount: 4000,
            discountAmount: 0,
            commissionRate: 15,
            commissionGst: 108,
            taxDeduction: 0,
            netPayable: 3292,
            status: 'PENDING',
            createdAt: now,
          },
          {
            id: 'l-ota',
            propertyId,
            bookingId: 'b-ota',
            bookingNumber: 'HTL-OTA',
            guestName: 'App Guest',
            channel: 'APP',
            paymentMode: 'PARTIAL_ADVANCE',
            grossAmount: 5000,
            discountAmount: 500,
            commissionRate: 12,
            commissionGst: 97.2,
            taxDeduction: 45,
            netPayable: 4317.8,
            status: 'PENDING',
            createdAt: now,
          },
          {
            id: 'l-old-settled',
            propertyId,
            bookingId: 'b-old',
            bookingNumber: 'HTL-OLD',
            guestName: 'Past Settled',
            channel: 'APP',
            paymentMode: 'PREPAID',
            grossAmount: 3000,
            discountAmount: 0,
            commissionRate: 12,
            commissionGst: 64.8,
            taxDeduction: 30,
            netPayable: 2545.2,
            status: 'SETTLED',
            settledAt: lastMonth,
            createdAt: lastMonth,
          },
        ]),
      },
      hotelBooking: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 'b-direct',
            bookingNumber: 'BK-DIRECT',
            channel: 'WALK_IN',
            status: 'CHECKED_IN',
            paymentMode: 'PAY_AT_HOTEL',
            paidAmount: 0,
            grandTotal: 4000,
          },
          {
            id: 'b-ota',
            bookingNumber: 'HTL-OTA',
            channel: 'APP',
            status: 'CONFIRMED',
            paymentMode: 'PARTIAL_ADVANCE',
            paidAmount: 1000,
            grandTotal: 5000,
          },
        ]),
      },
      hotelPayoutSettlementBatch: { findMany: jest.fn().mockResolvedValue([]) },
    };
    const service = createExtranetService(tx);
    const ledger = await service.getPayoutLedger(businessId, propertyId);

    const directRow = ledger.ledgers.find((l: any) => l.id === 'l-direct');
    const otaRow = ledger.ledgers.find((l: any) => l.id === 'l-ota');
    expect(directRow.commissionEligible).toBe(false);
    expect(directRow.commissionRate).toBe(0);
    expect(directRow.paymentMode).toBe('PAY_AT_HOTEL');
    expect(otaRow.commissionEligible).toBe(true);
    expect(otaRow.commissionAmount).toBe(540);
    expect(ledger.walletSummary.commissionRetained).toBe(900); // 540 + 360 (both OTA rows), excluding WALK_IN
    expect(ledger.walletSummary.settledThisMonth).toBe(0); // lastMonth row excluded
  });

  it('ST-20 & ST-18: places Hotel Dashboard ahead of Lane Map and keeps Chef/Staff presets safe without admin grants', () => {
    expect(staffPanelCatalog.HOTEL[0].id).toBe('hotel-overview');
    expect(staffPanelCatalog.HOTEL[0].items[0].id).toBe('hotel-dashboard');
    expect(staffPanelCatalog.CAFE[0].id).toBe('cafe-overview');
    expect(staffPanelCatalog.SALON[0].id).toBe('salon-overview');

    const hotelPresets = staffRolePresets('HOTEL').presets;
    expect(hotelPresets.CHEF).toEqual([]);
    expect(hotelPresets.STAFF).toEqual([]);
  });

  it('ST-22: addCharge rejects CONFIRMED future bookings and checkIn reuses existing pre-created folio', async () => {
    const tx = {
      $queryRaw: jest.fn().mockResolvedValue([{ id: bookingId }]),
      hotelFolio: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'fol-1',
          bookingId,
          status: 'OPEN',
        }),
      },
      hotelBooking: {
        findUniqueOrThrow: jest.fn().mockResolvedValue({ status: 'CONFIRMED' }),
      },
      idempotencyKey: {
        findUnique: jest.fn().mockResolvedValue(null),
      },
    };
    const ops = createOpsService(tx);
    await expect(
      ops.addCharge(businessId, 'actor-1', 'idem-chg-1', bookingId, {
        type: 'FOOD',
        description: 'Room Service',
        quantity: 1,
        unitPrice: 200,
      } as any),
    ).rejects.toThrow('Additional charges can only be posted for checked-in in-house guest');

    // checkIn reuses existing folio instead of colliding on unique booking_id
    const checkInTx = {
      $executeRaw: jest.fn().mockResolvedValue(0),
      $queryRaw: jest.fn().mockResolvedValue([{ id: 'r1' }]),
      hotelHourlyStayConfig: { findFirst: jest.fn().mockResolvedValue(null) },
      hotelBookingHold: { findFirst: jest.fn().mockResolvedValue(null) },
      hotelBooking: {
        findFirst: jest.fn().mockResolvedValue(null).mockResolvedValueOnce({ propertyId }).mockResolvedValueOnce({
          id: bookingId,
          propertyId,
          bookingNumber: 'BK-2026-1234',
          status: 'CONFIRMED',
          grandTotal: new Prisma.Decimal(4000),
          taxTotal: new Prisma.Decimal(0),
          paidAmount: new Prisma.Decimal(1000),
          rooms: [{ assignment: { roomId: 'r1', status: 'ACTIVE', room: { id: 'r1' } } }],
          payments: [],
        }),
        update: jest.fn().mockResolvedValue({ id: bookingId }),
      },
      hotelRoom: {
        findMany: jest.fn().mockResolvedValue([
          { id: 'r1', propertyId, status: 'ACTIVE', housekeepingStatus: 'CLEAN' },
        ]),
      },
      hotelStay: { create: jest.fn().mockResolvedValue({ id: 'stay-1' }) },
      hotelFolio: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'fol-existing',
          bookingId,
          status: 'OPEN',
          charges: [],
          payments: [],
          booking: { bookingNumber: 'BK-2026-1234', guestName: 'Guest', status: 'CHECKED_IN' },
          property: { name: 'Hotel', gstin: null },
        }),
        create: jest.fn(),
        update: jest.fn().mockResolvedValue({ id: 'fol-existing' }),
      },
      hotelFolioCharge: { findMany: jest.fn().mockResolvedValue([]) },
      hotelFolioPayment: { findMany: jest.fn().mockResolvedValue([]) },
      hotelBookingHistory: { create: jest.fn().mockResolvedValue({ id: 'h-1' }) },
      outboxEvent: { create: jest.fn().mockResolvedValue({ id: 'o-1' }) },
      idempotencyKey: {
        findUnique: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockResolvedValue({ id: 'ik-1' }),
      },
    };
    const checkInOps = createOpsService(checkInTx);
    await checkInOps.checkIn(businessId, 'actor-1', 'idem-ci-1', bookingId, {
      identityVerified: true,
    });
    expect(checkInTx.hotelFolio.create).not.toHaveBeenCalled();
  });

  it.each([['PHONE', 'PHONE'], [undefined, 'WALK_IN']] as const)('ST-01 & ST-09: desk bookings with channel %s use %s, require a ready room for instant check-in, and allow zero advance', async (channel, expectedChannel) => {
    const createTx: any = {
      idempotencyKey: {
        findUnique: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockResolvedValue({ id: 'ik-create' }),
        update: jest.fn().mockResolvedValue({ id: 'ik-create' }),
      },
      outboxEvent: { create: jest.fn().mockResolvedValue({ id: 'out-1' }) },
      auditLog: { create: jest.fn().mockResolvedValue({ id: 'aud-1' }) },
      hotelProperty: { findFirst: jest.fn().mockResolvedValue({ id: propertyId, businessId }) },
      hotelRoomType: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'rt-1',
          propertyId,
          name: 'Deluxe',
          maxAdults: 2,
          maxChildren: 1,
          maxOccupancy: 3,
          description: '<!--PRICING_CONFIG:{"baseRate":2400}-->',
        }),
      },
      hotelRoomTypeRatePlan: {
        findFirst: jest.fn().mockResolvedValue({
          ratePlan: { id: 'rp-1', isActive: true },
        }),
      },
      hotelRoom: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'room-102',
          number: '102',
          propertyId,
          roomTypeId: 'rt-1',
          status: 'ACTIVE',
          housekeepingStatus: 'DIRTY',
        }),
        findUniqueOrThrow: jest.fn().mockResolvedValue({
          id: 'room-102',
          number: '102',
          propertyId,
          roomTypeId: 'rt-1',
          status: 'ACTIVE',
          housekeepingStatus: 'DIRTY',
        }),
      },
      $executeRaw: jest.fn().mockResolvedValue(0),
      $queryRaw: jest.fn().mockResolvedValue([{ id: 'room-102' }]),
      hotelHourlyStayConfig: { findFirst: jest.fn().mockResolvedValue(null) },
      hotelBookingHold: { findFirst: jest.fn().mockResolvedValue(null) },
      hotelRoomAssignment: {
        findFirst: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockResolvedValue({ id: 'assign-1' }),
      },
      hotelRateDay: { findMany: jest.fn().mockResolvedValue([]) },
      hotelSeasonalPricingRule: { findMany: jest.fn().mockResolvedValue([]) },
      hotelBooking: {
        findFirst: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockResolvedValue({ id: bookingId }),
        findUnique: jest.fn().mockResolvedValue({ id: bookingId, status: 'CONFIRMED', paidAmount: 0 }),
      },
      hotelBookingRoom: { create: jest.fn().mockResolvedValue({ id: 'br-1' }) },
      hotelFolio: { create: jest.fn().mockResolvedValue({ id: 'fol-1' }) },
      hotelFolioCharge: { create: jest.fn().mockResolvedValue({ id: 'fc-1' }) },
      hotelFolioPayment: { create: jest.fn() },
      hotelBookingHistory: { create: jest.fn().mockResolvedValue({ id: 'bh-1' }) },
    };
    const tenants = {
      forTenant: jest.fn(async (_bizId: string, fn: (tx: any) => Promise<any>) => fn(createTx)),
    };
    const bookingService = new HotelBookingService({} as any, tenants as any, {} as any);

    await expect(
      bookingService.createBusinessBooking(businessId, 'actor-1', 'idem-dirty-ci', {
        propertyId,
        roomTypeId: 'rt-1',
        roomId: 'room-102',
        guestName: 'Walk In Guest',
        guestPhone: '9876543210',
        checkIn: '2026-12-20',
        checkOut: '2026-12-21',
        totalAmount: 2400,
        advanceAmount: 0,
        autoCheckIn: true,
        identityVerified: true,
      } as any),
    ).rejects.toThrow('Room #102 must be clean/inspected before instant check-in');

    await expect(
      bookingService.createBusinessBooking(businessId, 'actor-1', 'idem-unverified-ci', {
        propertyId,
        roomTypeId: 'rt-1',
        roomId: 'room-102',
        guestName: 'Walk In Guest',
        guestPhone: '9876543210',
        checkIn: '2026-12-20',
        checkOut: '2026-12-21',
        totalAmount: 2400,
        advanceAmount: 0,
        autoCheckIn: true,
        identityVerified: false,
      } as any),
    ).rejects.toThrow('Confirm guest ID / KYC verification before instant check-in.');

    // Future Desk reservation with explicit DIRTY room + zero advance succeeds without creating payment
    await bookingService.createBusinessBooking(businessId, 'actor-1', 'idem-future-manual', {
      propertyId,
      roomTypeId: 'rt-1',
      roomId: 'room-102',
      guestName: 'Future Guest',
      guestPhone: '9876543210',
      checkIn: '2026-12-20',
      checkOut: '2026-12-21',
      totalAmount: 2400,
      advanceAmount: 0,
      autoCheckIn: false,
      channel,
    } as any);

    expect(createTx.hotelBooking.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          paidAmount: new Prisma.Decimal(0),
          balanceAmount: new Prisma.Decimal(2400),
          paymentMode: 'PAY_AT_HOTEL',
          channel: expectedChannel,
        }),
      }),
    );
    expect(createTx.hotelFolioPayment.create).not.toHaveBeenCalled();
  });

  it('ST-04: cancelling a reservation releases active room assignments and zeroes unpaid folio balance', async () => {
    const cancelTx: any = {
      idempotencyKey: {
        findUnique: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockResolvedValue({ id: 'ik-c1' }),
        update: jest.fn().mockResolvedValue({ id: 'ik-c1' }),
      },
      outboxEvent: { create: jest.fn().mockResolvedValue({ id: 'out-c1' }) },
      auditLog: { create: jest.fn().mockResolvedValue({ id: 'aud-c1' }) },
      $executeRaw: jest.fn().mockResolvedValue(0),
      $queryRaw: jest.fn().mockResolvedValue([{ id: bookingId, status: 'CONFIRMED' }]),
      hotelBooking: {
        findFirst: jest.fn().mockResolvedValue({ propertyId, paidAmount: new Prisma.Decimal(0) }),
        update: jest.fn().mockResolvedValue({ id: bookingId, status: 'CANCELLED' }),
      },
      hotelFolio: {
        findFirst: jest.fn().mockResolvedValue({ id: 'fol-1', bookingId, status: 'OPEN' }),
        update: jest.fn().mockResolvedValue({ id: 'fol-1', status: 'VOID' }),
      },
      hotelFolioPayment: { findMany: jest.fn().mockResolvedValue([]) },
      hotelFolioCharge: {
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        findMany: jest.fn().mockResolvedValue([]),
      },
      hotelBookingNight: { findMany: jest.fn().mockResolvedValue([]) },
      hotelRoomAssignment: { updateMany: jest.fn().mockResolvedValue({ count: 1 }) },
      hotelBookingHistory: { create: jest.fn().mockResolvedValue({ id: 'bh-c1' }) },
    };
    const tenants = {
      forTenant: jest.fn(async (_bizId: string, fn: (tx: any) => Promise<any>) => fn(cancelTx)),
    };
    const bookingService = new HotelBookingService({} as any, tenants as any, {} as any);
    await bookingService.changeStatus(businessId, 'actor-1', 'idem-cancel-1', bookingId, {
      status: 'CANCELLED' as any,
      reason: 'Guest cancelled',
    });
    expect(cancelTx.hotelRoomAssignment.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { businessId, bookingId, status: 'ACTIVE' },
        data: expect.objectContaining({ status: 'RELEASED' }),
      }),
    );
    expect(cancelTx.hotelFolio.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ balance: new Prisma.Decimal(0), status: 'VOID' }),
      }),
    );
  });
});
