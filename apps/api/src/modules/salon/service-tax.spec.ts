import { serviceTax, serviceWithTax } from './service-tax';

describe('business GST on salon services', () => {
  const config = { registration: 'REGULAR', defaultGstRate: 18, priceIncludesTax: false };

  it('adds the business rate to exclusive prices', () => {
    expect(serviceTax(1000, config)).toMatchObject({ taxableAmount: 1000, gstAmount: 180, payableAmount: 1180 });
  });
  it('extracts GST from inclusive prices without adding it twice', () => {
    expect(serviceTax(1180, { ...config, priceIncludesTax: true })).toMatchObject({ taxableAmount: 1000, gstAmount: 180, payableAmount: 1180 });
    expect(serviceTax('0.03', { ...config, priceIncludesTax: true }).payableAmount).toBe(0.03);
  });
  it.each(['UNREGISTERED', 'COMPOSITION'])('does not charge customer GST for %s registration', (registration) => {
    expect(serviceTax(1000, { ...config, registration })).toMatchObject({ gstRate: 0, gstAmount: 0, payableAmount: 1000 });
  });
  it('ignores legacy offer prices and always uses the standard price', () => {
    expect(serviceWithTax({ price: 1000, offerPrice: 800 }, config).payableAmount).toBe(1180);
    expect(serviceWithTax({ price: 1000, offerPrice: 0 }, config).payableAmount).toBe(1180);
  });
  it('keeps editable prices unchanged and supplies totals for the mobile app', () => {
    const service = { price: 1000, offerPrice: 800 };
    expect(serviceWithTax(service, config)).toMatchObject({ price: 1000, offerPrice: null, customerPrice: 1180, customerOfferPrice: null });
    expect(serviceWithTax(service, config, true)).toMatchObject({ price: 1180, offerPrice: null, basePrice: 1000 });
    expect(service).toEqual({ price: 1000, offerPrice: 800 });
  });
  it('calculates whole-paise totals for fractional prices and rates', () => {
    expect(serviceTax('99.99', { ...config, defaultGstRate: 7.5 }).payableAmount).toBe(107.49);
  });
});
