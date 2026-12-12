import { resolveBusinessTaxForStay } from './business-tax-default';
import { calculateHotelPrice } from './hotel-pricing.engine';

describe('hotel business GST defaults', () => {
  const night = { key: 'room', date: '2026-12-10', roomTypeId: 'type', ratePlanId: 'plan', basePrice: 1000, extraAdultPrice: 0, extraChildPrice: 0, adults: 1, childAges: [], baseOccupancy: 1, childFreeAge: 5 };
  const config = { serviceTax: { defaultGstRate: 18, priceIncludesTax: false } };
  const registered = [{ registration: 'REGULAR', effectiveFrom: '2026-01-01', effectiveTo: null }];
  it('uses the business default when no specific room slab is configured', () => {
    const { taxSlabs, exemptDates } = resolveBusinessTaxForStay([], config, registered, [night.date]);
    const price = calculateHotelPrice({ nights: [{ ...night, taxExempt: exemptDates.has(night.date) }], taxSlabs });
    expect(price.grandTotal).toBe('1180.00');
  });
  it('keeps specific accommodation slabs ahead of business defaults', () => {
    const slabs = [{ id: 'specific', minTariff: 0, rate: 12 }];
    const { taxSlabs, exemptDates } = resolveBusinessTaxForStay(slabs, config, registered, [night.date]);
    expect(calculateHotelPrice({ nights: [{ ...night, taxExempt: exemptDates.has(night.date) }], taxSlabs }).grandTotal).toBe('1120.00');
    expect(slabs).toHaveLength(1);
  });
  it('extracts GST from inclusive prices without increasing the quoted total', () => {
    const { taxSlabs, exemptDates } = resolveBusinessTaxForStay([], { serviceTax: { ...config.serviceTax, priceIncludesTax: true } }, registered, [night.date]);
    expect(calculateHotelPrice({ nights: [{ ...night, basePrice: 1180, taxExempt: exemptDates.has(night.date) }], taxSlabs }).grandTotal).toBe('1180.00');
  });
  it('sums inclusive and exclusive room nights correctly after a discount', () => {
    const result = calculateHotelPrice({ nights: [{ ...night, date: '2026-12-10', basePrice: 1180 }, { ...night, date: '2026-12-11', basePrice: 1000 }], coupon: { code: 'SAVE', type: 'FLAT', value: 100 }, taxSlabs: [{ id: 'inclusive', minTariff: 0, rate: 18, priceIncludesTax: true, effectiveFrom: '2026-12-10', effectiveTo: '2026-12-10' }, { id: 'exclusive', minTariff: 0, rate: 18, effectiveFrom: '2026-12-11', effectiveTo: '2026-12-11' }] });
    expect(Number(result.grandTotal)).toBeCloseTo(result.nightly.reduce((sum, row) => sum + Number(row.total), 0), 2);
    expect(Number(result.grandTotal)).toBeLessThan(2360);
  });
  it.each(['UNREGISTERED', 'COMPOSITION'])('does not charge guest GST for %s', (registration) => {
    const { taxSlabs, exemptDates } = resolveBusinessTaxForStay([{ id: 'old', minTariff: 0, rate: 18 }], config, [
      { registration, effectiveFrom: '2026-01-01', effectiveTo: null },
    ], [night.date]);
    expect(calculateHotelPrice({ nights: [{ ...night, taxExempt: exemptDates.has(night.date) }], taxSlabs }).taxTotal).toBe('0.00');
  });
  it('preserves existing tax configuration until business defaults have been saved', () => {
    const slabs = [{ id: 'specific', minTariff: 0, rate: 12 }];
    expect(resolveBusinessTaxForStay(slabs, {}, registered, [night.date])).toMatchObject({ taxSlabs: slabs, exemptDates: new Set() });
  });
  it('quotes non-GST stays without requiring an accommodation GST slab or saved default rate', () => {
    const { taxSlabs, exemptDates } = resolveBusinessTaxForStay([], {}, [
      { registration: 'UNREGISTERED', effectiveFrom: '2026-01-01', effectiveTo: null },
    ], ['2026-12-10']);
    const result = calculateHotelPrice({ nights: [{ ...night, taxExempt: exemptDates.has(night.date) }], taxSlabs });
    expect(result.taxTotal).toBe('0.00');
    expect(result.grandTotal).toBe('1000.00');
  });
  it('uses registration profiles effective on each night and retains explicit dated slabs for registered nights', () => {
    const { taxSlabs, exemptDates } = resolveBusinessTaxForStay(
      [{ id: 'hotel-tax', minTariff: 0, rate: 5, effectiveFrom: '2026-12-11', effectiveTo: null }],
      { serviceTax: { defaultGstRate: 18 } },
      [
        { registration: 'UNREGISTERED', effectiveFrom: '2026-12-10', effectiveTo: '2026-12-10' },
        { registration: 'REGULAR', effectiveFrom: '2026-12-11', effectiveTo: null },
      ],
      ['2026-12-10', '2026-12-11'],
    );
    const result = calculateHotelPrice({ nights: [night, { ...night, date: '2026-12-11' }].map(item => ({ ...item, taxExempt: exemptDates.has(item.date) })), taxSlabs });
    expect(result.nightly.map(item => item.taxRate)).toEqual(['0.000', '5.000']);
    expect(result.taxTotal).toBe('50.00');
  });
  it('does not treat a missing tax registration profile as tax exempt', () => {
    expect(resolveBusinessTaxForStay([], {}, [], ['2026-12-10'])).toEqual({ taxSlabs: [], exemptDates: new Set() });
  });
});
