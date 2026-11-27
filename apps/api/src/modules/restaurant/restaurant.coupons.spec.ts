jest.mock('uuid', () => ({ v7: () => '0199f04c-9b7a-7000-8000-000000000001' }));
import { Prisma } from '@prisma/client';
import { RestaurantService } from './restaurant.service';
import { allocateCouponDiscount, couponDiscount, activeCoupons } from '../phase7/coupon.rules';
import { couponActivity } from '../phase7/coupon.activity';
import { CustomerService } from '../customer/customer.service';

const decimal = (n: number) => new Prisma.Decimal(n);
const offer = { id: 'coupon-a', code: 'COFFEE10', discountType: 'PERCENT' as const, discountValue: 10, minSpend: 100, expiry: '', desc: 'Saved offer' };

describe('Business promo codes at customer checkout', () => {
  let tx: any;
  const service = new RestaurantService({} as any);
  const dto = { branchId: 'branch-a', tableSessionId: 'session-a', placeOfSupply: '21', couponCode: ' coffee10 ', lines: [{ variantId: 'coffee', unitId: 'unit', quantity: '1' }, { variantId: 'snack', unitId: 'unit', quantity: '1' }] };
  beforeEach(() => {
    tx = {
      $executeRaw: jest.fn(),
      salesDocument: { findUnique: jest.fn(async () => null), create: jest.fn(async ({ data }) => data) },
      tableSession: { findFirst: jest.fn(async () => ({ id: 'session-a', tableId: 'table-a' })) },
      businessTaxProfile: { findFirst: jest.fn(async () => ({ registration: 'REGULAR', stateCode: '21' })) },
      branch: { findFirst: jest.fn(async () => ({ state: '21' })) },
      itemVariant: { findMany: jest.fn(async () => [125, 75].map((price, index) => ({ id: index ? 'snack' : 'coffee', attributes: {}, item: { name: 'Saved menu item', baseUnitId: 'unit', mrp: decimal(price), priceIncludesTax: false, taxRate: { rate: decimal(5), cess: decimal(0), isExempt: false }, category: { details: {} } }, conversions: [], prices: [{ unitId: 'unit', price: decimal(price) }] }))) },
      modifier: { findMany: jest.fn(async () => []) },
      loyaltyProgram: { findFirst: jest.fn(async () => ({ config: { coupons: [offer] } })) },
      outboxEvent: { create: jest.fn() },
    };
  });

  it('discounts trusted menu prices, recalculates GST and persists the shared coupon record', async () => {
    const result = await service.createOrderWithin(tx, 'business-a', 'customer-a', 'order-key', dto, 'customer-a');
    expect(result.subtotal.toFixed(2)).toBe('200.00');
    expect(result.discountTotal.toFixed(2)).toBe('20.00');
    expect(result.taxableTotal.toFixed(2)).toBe('180.00');
    // The shared tax calculator rounds each line's GST before summing the order.
    expect(result.cgst.toFixed(2)).toBe('4.51');
    expect(result.sgst.toFixed(2)).toBe('4.50');
    expect(result.grandTotal.toFixed(2)).toBe('189.01');
    const saved = tx.salesDocument.create.mock.calls[0][0].data;
    expect(saved.discounts.create).toEqual([expect.objectContaining({ businessId: 'business-a', source: 'COUPON', sourceRef: 'COFFEE10', amount: decimal(20) })]);
    expect(saved.lines.create.map((line: any) => line.discount.toFixed(2))).toEqual(['12.50', '7.50']);
    expect(tx.loyaltyProgram.findFirst).toHaveBeenCalledWith({ where: { businessId: 'business-a', isActive: true } });
  });

  it.each([
    ['paused', { ...offer, status: 'PAUSED' }],
    ['expired', { ...offer, expiry: '2000-01-01' }],
    ['another business', { ...offer, code: 'OTHER' }],
    ['below minimum spend', { ...offer, minSpend: 201 }],
  ])('rejects a %s coupon without creating an order', async (_reason, coupon) => {
    tx.loyaltyProgram.findFirst.mockResolvedValue({ config: { coupons: [coupon] } });
    await expect(service.createOrderWithin(tx, 'business-a', 'customer-a', 'order-key', dto, 'customer-a')).rejects.toThrow();
    expect(tx.salesDocument.create).not.toHaveBeenCalled();
  });

  it('caps fixed discounts at the cart value and allocates rounding exactly', () => {
    const discount = couponDiscount({ ...offer, discountType: 'FIXED', discountValue: 500, minSpend: 0 }, decimal(3));
    expect(discount.toFixed(2)).toBe('3.00');
    const parts = allocateCouponDiscount([decimal(1), decimal(1), decimal(1)], decimal(1));
    expect(parts.map((part) => part.toFixed(2))).toEqual(['0.34', '0.33', '0.33']);
    expect(parts.reduce((sum, part) => sum.plus(part), decimal(0)).toFixed(2)).toBe('1.00');
  });

  it('uses end of day in the business timezone for expiry', () => {
    const config = { coupons: [{ ...offer, expiry: '2026-11-27' }] };
    expect(activeCoupons(config, new Date('2026-11-27T18:29:59Z'))).toHaveLength(1);
    expect(activeCoupons(config, new Date('2026-11-27T18:30:00Z'))).toHaveLength(0);
  });
});

describe('Customer and business coupon activity stay in sync', () => {
  it('persists one claim, reloads it, and reflects applied/paid orders in both panels', async () => {
    const claims: any[] = [];
    const applications: any[] = [];
    const db: any = {
      $executeRaw: jest.fn(),
      loyaltyProgram: { findMany: jest.fn(async () => [{ id: 'program-a', businessId: 'business-a', config: { coupons: [offer] } }]), findFirst: jest.fn(async () => ({ config: { coupons: [offer] } })) },
      business: { findMany: jest.fn(async () => [{ id: 'business-a', name: 'Actual Cafe' }]) },
      auditLog: {
        findMany: jest.fn(async () => claims),
        findFirst: jest.fn(async () => claims[0] ?? null),
        create: jest.fn(async ({ data }) => { const row = { ...data, createdAt: new Date() }; claims.push(row); return row; }),
      },
      discountApplication: { findMany: jest.fn(async () => applications) },
    };
    db.$transaction = (work: any) => work(db);
    const customer = new CustomerService(db, { delPattern: jest.fn() } as any);
    const id = 'business-a:coupon-a';
    await expect(customer.claimCoupon('customer-a', id)).resolves.toMatchObject({ status: 'claimed' });
    await customer.claimCoupon('customer-a', id);
    expect(claims).toHaveLength(1);
    expect((await customer.getCustomerCoupons('customer-a', 'business-a')).items[0]).toMatchObject({ status: 'claimed', redemptionCode: 'COFFEE10' });
    applications.push({ businessId: 'business-a', sourceRef: 'COFFEE10', amount: decimal(20), createdAt: new Date(), document: { id: 'order-a', docNo: 'ORD-1', customerId: 'customer-a', status: 'OPEN' } });
    expect((await couponActivity(db, 'business-a')).items[0]).toMatchObject({ code: 'COFFEE10', claimedCount: 1, appliedCount: 1, paidCount: 0, discountTotal: 20 });
    applications[0].document.status = 'PAID';
    expect((await couponActivity(db, 'business-a')).items[0]).toMatchObject({ paidCount: 1 });
    expect((await customer.getCustomerCoupons('customer-a', 'business-a')).items[0]).toMatchObject({ status: 'redeemed', appliedCount: 1 });
    expect(db.auditLog.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ actorId: 'customer-a' }) }));
  });
});
