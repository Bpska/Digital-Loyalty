import { BadRequestException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { SalonService, SALON_STANDARD_TIME_SLOTS } from './salon.service';
import { CreateSalonBookingDto } from './salon.dto';
import { staffCanCall } from '../../common/auth/staff-panel.guard';

describe('Salon multi-service bookings & live slot seat capacity', () => {
  it('computes live seat availability excluding COMPLETED and CANCELLED bookings', async () => {
    const queryRawUnsafe = jest
      .fn()
      .mockResolvedValueOnce([{ slot_capacity: 5 }])
      .mockResolvedValueOnce([
        { bookingTime: '09:00 AM', cnt: 3 },
        { bookingTime: '10:00 AM', cnt: 5 },
      ]);
    const prisma = {
      $queryRawUnsafe: queryRawUnsafe,
      $executeRawUnsafe: jest.fn(),
    } as any;

    const service = new SalonService(prisma);
    const result = await service.getSlotAvailability('biz-1', '2026-12-08');

    expect(result.slotCapacity).toBe(5);
    expect(result.slots).toHaveLength(SALON_STANDARD_TIME_SLOTS.length);
    const nineAm = result.slots.find((s) => s.slot === '09:00 AM')!;
    expect(nineAm).toEqual({
      slot: '09:00 AM',
      maxCapacity: 5,
      bookedCount: 3,
      remainingSeats: 2,
      isFull: false,
    });
    const tenAm = result.slots.find((s) => s.slot === '10:00 AM')!;
    expect(tenAm).toEqual({
      slot: '10:00 AM',
      maxCapacity: 5,
      bookedCount: 5,
      remainingSeats: 0,
      isFull: true,
    });
    expect(queryRawUnsafe.mock.calls[1][0]).toContain("status IN ('PENDING', 'CONFIRMED', 'IN_PROGRESS')");
  });

  it('combines multiple selected services on server and decrements available slot seats', async () => {
    const tx = {
      $executeRawUnsafe: jest.fn().mockResolvedValue(undefined),
      $queryRawUnsafe: jest
        .fn()
        // combined slot_capacity + slot_booked_count + total cnt
        .mockResolvedValueOnce([{ slot_capacity: 5, slot_booked_count: 2, cnt: 10 }])
        // INSERT returning
        .mockResolvedValueOnce([
          {
            id: 'BK-1',
            bookingNumber: 'SLN-BK-1011-ABCD',
            businessId: 'biz-1',
            customerName: 'Aarav',
            customerPhone: '9876543210',
            serviceId: 'srv-1',
            serviceName: 'Signature Haircut, Beard Trim',
            serviceCategory: 'Hair, Beard',
            durationMinutes: 65,
            amount: 700,
            services: [
              { id: 'srv-1', name: 'Signature Haircut', category: 'Hair', durationMinutes: 45, price: 500 },
              { id: 'srv-2', name: 'Beard Trim', category: 'Beard', durationMinutes: 20, price: 200 },
            ],
            bookingDate: '2026-12-08',
            bookingTime: '09:00 AM',
            status: 'PENDING',
            paymentMethod: 'CASH_ON_SHOP',
            paymentStatus: 'PENDING',
          },
        ]),
    };

    const prisma = {
      businessTaxProfile: { findFirst: jest.fn().mockResolvedValue(null) },
      businessIndustryPack: { findUnique: jest.fn().mockResolvedValue(null) },
      $queryRawUnsafe: jest
        .fn()
        // fetch selected services
        .mockResolvedValueOnce([
          { id: 'srv-1', business_id: 'biz-1', name: 'Signature Haircut', category: 'Hair', duration_minutes: 45, price: 500, offer_price: null, status: 'AVAILABLE' },
          { id: 'srv-2', business_id: 'biz-1', name: 'Beard Trim', category: 'Beard', duration_minutes: 20, price: 200, offer_price: null, status: 'AVAILABLE' },
        ])
        // resolveBusinessName
        .mockResolvedValueOnce([{ name: 'Royal Studio' }]),
      $executeRawUnsafe: jest.fn().mockResolvedValue(undefined),
      $transaction: (fn: any) => fn(tx),
    } as any;

    const service = new SalonService(prisma);
    const created = await service.createBooking(
      {
        businessId: 'biz-1',
        customerName: 'Aarav',
        customerPhone: '9876543210',
        serviceIds: ['srv-1', 'srv-2'],
        bookingDate: '2026-12-08',
        bookingTime: '09:00 AM',
      },
      'WALK_IN',
    );

    expect(created.serviceName).toBe('Signature Haircut, Beard Trim');
    expect(created.durationMinutes).toBe(65);
    expect(created.amount).toBe(700);
    expect(created.services).toHaveLength(2);
    expect(tx.$executeRawUnsafe).toHaveBeenCalledWith(
      expect.stringContaining('pg_advisory_xact_lock'),
      'salon-slot:biz-1:2026-12-08:09:00 AM',
    );
  });

  it('rejects booking when all owner-configured seats in the slot are already taken', async () => {
    const tx = {
      $executeRawUnsafe: jest.fn().mockResolvedValue(undefined),
      $queryRawUnsafe: jest
        .fn()
        .mockResolvedValueOnce([{ slot_capacity: 5, slot_booked_count: 5, cnt: 12 }]),
    };

    const prisma = {
      businessTaxProfile: { findFirst: jest.fn().mockResolvedValue(null) },
      businessIndustryPack: { findUnique: jest.fn().mockResolvedValue(null) },
      $queryRawUnsafe: jest
        .fn()
        .mockResolvedValueOnce([
          { id: 'srv-1', business_id: 'biz-1', name: 'Signature Haircut', category: 'Hair', duration_minutes: 45, price: 500, offer_price: null, status: 'AVAILABLE' },
        ])
        .mockResolvedValueOnce([{ name: 'Royal Studio' }]),
      $executeRawUnsafe: jest.fn(),
      $transaction: (fn: any) => fn(tx),
    } as any;

    const service = new SalonService(prisma);
    await expect(
      service.createBooking(
        {
          businessId: 'biz-1',
          customerName: 'Guest',
          customerPhone: '9876543210',
          serviceIds: ['srv-1'],
          bookingDate: '2026-12-08',
          bookingTime: '09:00 AM',
        },
        'MOBILE_APP',
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('authorizes salon slot reads and settings updates only for booking staff', () => {
    expect(staffCanCall(['salon-bookings-new'], 'GET', '/business/salon/slots?date=2026-12-08')).toBe(true);
    expect(staffCanCall(['salon-bookings-all'], 'PATCH', '/business/salon/slots/settings')).toBe(true);
    expect(staffCanCall(['salon-services-all'], 'PATCH', '/business/salon/slots/settings')).toBe(false);
  });

  it('rejects digits in customer names and enforces 10 to 11 digit phone numbers in DTO and service', async () => {
    const prisma = { $queryRawUnsafe: jest.fn() } as any;
    const service = new SalonService(prisma);

    await expect(
      service.createBooking({
        customerName: 'Aarav 123',
        customerPhone: '9876543210',
        serviceIds: ['srv-1'],
        bookingDate: '2026-12-08',
        bookingTime: '09:00 AM',
      }),
    ).rejects.toThrow('cannot contain numbers');

    await expect(
      service.createBooking({
        customerName: 'Aarav Sharma',
        customerPhone: '5646564545647654',
        serviceIds: ['srv-1'],
        bookingDate: '2026-12-08',
        bookingTime: '09:00 AM',
      }),
    ).rejects.toThrow('10 or 11 digits');

    const badNameDto = await validate(
      plainToInstance(CreateSalonBookingDto, {
        customerName: 'Test 99',
        customerPhone: '9876543210',
        bookingDate: '2026-12-08',
        bookingTime: '09:00 AM',
      }),
    );
    expect(badNameDto.some((e) => e.property === 'customerName')).toBe(true);

    const badPhoneDto = await validate(
      plainToInstance(CreateSalonBookingDto, {
        customerName: 'Aarav Sharma',
        customerPhone: '5646564545647654',
        bookingDate: '2026-12-08',
        bookingTime: '09:00 AM',
      }),
    );
    expect(badPhoneDto.some((e) => e.property === 'customerPhone')).toBe(true);

    const valid11DigitDto = await validate(
      plainToInstance(CreateSalonBookingDto, {
        customerName: 'Aarav Sharma',
        customerPhone: '09876543210',
        bookingDate: '2026-12-08',
        bookingTime: '09:00 AM',
      }),
    );
    expect(valid11DigitDto).toHaveLength(0);
  });
});
