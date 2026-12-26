jest.mock('uuid', () => ({
  v7: () => '01950000-0000-7000-8000-000000000001',
}));

import { Prisma } from '@prisma/client';
import {
  computeVipPassDiscount,
  evaluateVipPassState,
  generateVipPassNumber,
  hashVipOtp,
  maskEmail,
  maskPhone,
  normalizePassNumber,
  verifyVipOtpHash,
} from './vip-pass.rules';
import { VipPassService } from './vip-pass.service';

describe('VIP Pass Rules & Security', () => {
  it('generates formatted pass numbers HLP-YY-XXXXXX', () => {
    const passNo = generateVipPassNumber(new Date('2026-12-25T00:00:00Z'));
    expect(passNo).toMatch(/^HLP-26-\d{6}$/);
    expect(normalizePassNumber('  hlp-26-123456 ')).toBe('HLP-26-123456');
  });

  it('computes PERCENT discount with max cap and min bill enforcement', () => {
    const belowMin = computeVipPassDiscount({
      billAmount: 800,
      discountType: 'PERCENT',
      discountValue: 15,
      maxDiscountPerVisit: 1000,
      minBillAmount: 1000,
    });
    expect(belowMin.eligible).toBe(false);
    expect(belowMin.discountAmount).toBe(0);

    const capped = computeVipPassDiscount({
      billAmount: 12000,
      discountType: 'PERCENT',
      discountValue: 15,
      maxDiscountPerVisit: 1000,
      minBillAmount: 1000,
    });
    expect(capped.eligible).toBe(true);
    expect(capped.discountAmount).toBe(1000);
    expect(capped.netBillAmount).toBe(11000);
  });

  it('computes FLAT discount capped at bill amount', () => {
    const res = computeVipPassDiscount({
      billAmount: 350,
      discountType: 'FLAT',
      discountValue: 500,
    });
    expect(res.eligible).toBe(true);
    expect(res.discountAmount).toBe(350);
    expect(res.netBillAmount).toBe(0);
  });

  it('evaluates ACTIVE, EXPIRED, REVOKED, and EXHAUSTED pass states', () => {
    const now = new Date('2026-12-25T12:00:00Z');
    expect(
      evaluateVipPassState({ status: 'ACTIVE', validUntil: new Date('2027-06-01T00:00:00Z'), visitsUsed: 1, maxVisits: 5 }, now),
    ).toEqual({ usable: true, effectiveStatus: 'ACTIVE', remainingVisits: 4 });

    expect(
      evaluateVipPassState({ status: 'ACTIVE', validUntil: new Date('2026-01-01T00:00:00Z'), visitsUsed: 0, maxVisits: null }, now).effectiveStatus,
    ).toBe('EXPIRED');

    expect(
      evaluateVipPassState({ status: 'REVOKED', validUntil: new Date('2027-06-01T00:00:00Z'), visitsUsed: 0, maxVisits: null }, now).effectiveStatus,
    ).toBe('REVOKED');

    expect(
      evaluateVipPassState({ status: 'ACTIVE', validUntil: new Date('2027-06-01T00:00:00Z'), visitsUsed: 3, maxVisits: 3 }, now).effectiveStatus,
    ).toBe('EXHAUSTED');
  });

  it('hashes and verifies OTPs securely tied to passId', () => {
    const hash = hashVipOtp('pass-uuid-1', '482910');
    expect(verifyVipOtpHash('pass-uuid-1', '482910', hash)).toBe(true);
    expect(verifyVipOtpHash('pass-uuid-1', '999999', hash)).toBe(false);
    expect(verifyVipOtpHash('pass-uuid-2', '482910', hash)).toBe(false);
    expect(maskPhone('+91 9876543210')).toBe('91******3210');
    expect(maskEmail('guest@example.com')).toBe('gu***@example.com');
  });
});

describe('VipPassService spend qualification', () => {
  it('does not issue a VIP pass when cumulative spend is below threshold', async () => {
    const service = new VipPassService({} as never, {} as never);
    const tx = {
      vipPassConfig: {
        findUnique: jest.fn().mockResolvedValue({
          enabled: true,
          passName: 'Royal VIP Pass',
          minSpendThreshold: new Prisma.Decimal(10000),
          validityDays: 365,
          discountType: 'PERCENT',
          discountValue: new Prisma.Decimal(10),
          maxDiscountPerVisit: new Prisma.Decimal(1500),
          minBillAmount: new Prisma.Decimal(0),
          maxVisitsPerPass: null,
        }),
      },
      customerVipPass: {
        findFirst: jest.fn().mockResolvedValue(null),
        create: jest.fn(),
      },
      hotelBooking: {
        aggregate: jest.fn().mockResolvedValue({ _sum: { paidAmount: new Prisma.Decimal(6000), grandTotal: new Prisma.Decimal(6000) } }),
      },
      salesDocument: {
        aggregate: jest.fn().mockResolvedValue({ _sum: { grandTotal: new Prisma.Decimal(1500) } }),
      },
      user: {
        findUnique: jest.fn().mockResolvedValue({ name: 'Aarav', phone: '+919876543210', email: 'aarav@test.in' }),
      },
    };

    const result = await service.evaluateSpendQualificationTx(tx as never, {
      businessId: 'biz-1',
      customerId: 'cust-1',
    });

    expect(result).toBeNull();
    expect(tx.customerVipPass.create).not.toHaveBeenCalled();
  });

  it('auto-issues a unique VIP pass when cumulative spend reaches threshold', async () => {
    const service = new VipPassService({} as never, {} as never);
    const tx = {
      vipPassConfig: {
        findUnique: jest.fn().mockResolvedValue({
          enabled: true,
          passName: 'Royal VIP Pass',
          minSpendThreshold: new Prisma.Decimal(10000),
          validityDays: 180,
          discountType: 'FLAT',
          discountValue: new Prisma.Decimal(500),
          maxDiscountPerVisit: null,
          minBillAmount: new Prisma.Decimal(1500),
          maxVisitsPerPass: 10,
        }),
      },
      customerVipPass: {
        findFirst: jest.fn().mockResolvedValue(null),
        findUnique: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockImplementation(async ({ data }) => ({ ...data })),
      },
      hotelBooking: {
        aggregate: jest.fn().mockResolvedValue({ _sum: { paidAmount: new Prisma.Decimal(12000), grandTotal: new Prisma.Decimal(12000) } }),
      },
      salesDocument: {
        aggregate: jest.fn().mockResolvedValue({ _sum: { grandTotal: new Prisma.Decimal(0) } }),
      },
      user: {
        findUnique: jest.fn().mockResolvedValue({ name: 'Aarav', phone: '+919876543210', email: 'aarav@test.in' }),
      },
      outboxEvent: {
        create: jest.fn().mockResolvedValue({}),
      },
    };

    const result = await service.evaluateSpendQualificationTx(tx as never, {
      businessId: 'biz-1',
      customerId: 'cust-1',
    });

    expect(result).not.toBeNull();
    expect(result?.unlocked).toBe(true);
    expect(result?.passNumber).toMatch(/^HLP-\d{2}-\d{6}$/);
    expect(result?.holderName).toBe('Aarav');
    expect(result?.qualifyingSpend).toBe(12000);
    expect(tx.customerVipPass.create).toHaveBeenCalledTimes(1);
    expect(tx.outboxEvent.create).toHaveBeenCalledTimes(1);
  });
});
