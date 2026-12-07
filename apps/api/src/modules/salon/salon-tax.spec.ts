import { SalonService } from './salon.service';

describe('salon booking business GST', () => {
  const dto = { customerName: 'Client', customerPhone: '9876543210', serviceId: 'service-1', serviceName: 'Haircut', amount: 1, bookingDate: '2026-12-10', bookingTime: '10:00 AM' };
  function setup() {
    const db = { $queryRawUnsafe: jest.fn(), businessTaxProfile: { findFirst: jest.fn().mockResolvedValue({ registration: 'REGULAR' }) }, businessIndustryPack: { findUnique: jest.fn().mockResolvedValue({ settings: { serviceTax: { defaultGstRate: 18, priceIncludesTax: false } } }) } };
    Object.assign(db, { $transaction: jest.fn(async work => work(db)), $executeRaw: jest.fn().mockResolvedValue(1) });
    const salon = new SalonService(db as any);
    jest.spyOn(salon, 'createCustomerNotification').mockResolvedValue(undefined);
    return { db, salon };
  }
  it('uses the stored service price, derives its business, and persists GST-inclusive booking amount', async () => {
    const { db, salon } = setup();
    db.$queryRawUnsafe.mockResolvedValueOnce([{ business_id: 'business-a', price: 1000, offer_price: 800, status: 'AVAILABLE' }]).mockResolvedValueOnce([{ cnt: 0 }]).mockImplementationOnce(async (_query, ...values) => [{ id: 'booking-1', amount: values[9] }]);
    const booking = await salon.createBooking(dto);
    expect(booking.amount).toBe(1180);
    expect(booking.gstAmount).toBe(180);
    expect(db.businessTaxProfile.findFirst.mock.calls[0][0].where.businessId).toBe('business-a');
    expect(db.$queryRawUnsafe.mock.calls[2][3]).toBe('business-a');
  });
  it('rejects cross-business services before charging', async () => {
    const { db, salon } = setup();
    db.$queryRawUnsafe.mockResolvedValueOnce([{ business_id: 'business-a', price: 1000, status: 'AVAILABLE' }]);
    await expect(salon.createBooking({ ...dto, businessId: 'business-b' })).rejects.toThrow('different salon');
    expect(db.$queryRawUnsafe).toHaveBeenCalledTimes(1);
  });
  it('returns updated tax-aware prices for every service without modifying stored catalogue prices', async () => {
    const { db, salon } = setup();
    db.$queryRawUnsafe.mockResolvedValue([{ id: 'service-1', price: 1000, offerPrice: null, includedItems: [] }]);
    expect((await salon.listServices('business-a', true))[0]).toMatchObject({ price: 1180, payableAmount: 1180, basePrice: 1000 });
    expect(db.$queryRawUnsafe.mock.calls[0]).toHaveLength(2);
  });
});
