import { withBusinessTaxDefault } from './business-tax-default';
import { calculateHotelPrice } from './hotel-pricing.engine';

describe('hotel business GST defaults', () => {
  const night = { key: 'room', date: '2026-12-10', roomTypeId: 'type', ratePlanId: 'plan', basePrice: 1000, extraAdultPrice: 0, extraChildPrice: 0, adults: 1, childAges: [], baseOccupancy: 1, childFreeAge: 5 };
  const config = { serviceTax: { defaultGstRate: 18, priceIncludesTax: false } };
  it('uses the business default when no specific room slab is configured', () => {
    const price = calculateHotelPrice({ nights: [night], taxSlabs: withBusinessTaxDefault([], config, 'REGULAR') });
    expect(price.grandTotal).toBe('1180.00');
  });
  it('keeps specific accommodation slabs ahead of business defaults', () => {
    const slabs = [{ id: 'specific', minTariff: 0, rate: 12 }];
    expect(calculateHotelPrice({ nights: [night], taxSlabs: withBusinessTaxDefault(slabs, config, 'REGULAR') }).grandTotal).toBe('1120.00');
    expect(slabs).toHaveLength(1);
  });
  it('extracts GST from inclusive prices without increasing the quoted total', () => {
    expect(calculateHotelPrice({ nights: [{ ...night, basePrice: 1180 }], taxSlabs: withBusinessTaxDefault([], { serviceTax: { ...config.serviceTax, priceIncludesTax: true } }, 'REGULAR') }).grandTotal).toBe('1180.00');
  });
  it('sums inclusive and exclusive room nights correctly after a discount', () => {
    const result = calculateHotelPrice({ nights: [{ ...night, date: '2026-12-10', basePrice: 1180 }, { ...night, date: '2026-12-11', basePrice: 1000 }], coupon: { code: 'SAVE', type: 'FLAT', value: 100 }, taxSlabs: [{ id: 'inclusive', minTariff: 0, rate: 18, priceIncludesTax: true, effectiveFrom: '2026-12-10', effectiveTo: '2026-12-10' }, { id: 'exclusive', minTariff: 0, rate: 18, effectiveFrom: '2026-12-11', effectiveTo: '2026-12-11' }] });
    expect(Number(result.grandTotal)).toBeCloseTo(result.nightly.reduce((sum, row) => sum + Number(row.total), 0), 2);
    expect(Number(result.grandTotal)).toBeLessThan(2360);
  });
  it.each(['UNREGISTERED', 'COMPOSITION'])('does not charge guest GST for %s', (registration) => {
    expect(calculateHotelPrice({ nights: [night], taxSlabs: withBusinessTaxDefault([{ id: 'old', minTariff: 0, rate: 18 }], config, registration) }).taxTotal).toBe('0.00');
  });
  it('preserves existing tax configuration until business defaults have been saved', () => {
    const slabs = [{ id: 'specific', minTariff: 0, rate: 12 }];
    expect(withBusinessTaxDefault(slabs, {}, 'REGULAR')).toBe(slabs);
  });
});
