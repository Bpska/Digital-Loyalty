import { calculateTax } from './tax-calculator';

describe('calculateTax', () => {
  it('splits exclusive intra-state GST', () => {
    const result = calculateTax({ quantity: '2', unitPrice: '100', taxRate: '18', priceIncludesTax: false, intraState: true });
    expect(result.taxableValue.toFixed(2)).toBe('200.00');
    expect(result.cgst.toFixed(2)).toBe('18.00');
    expect(result.sgst.toFixed(2)).toBe('18.00');
    expect(result.lineTotal.toFixed(2)).toBe('236.00');
  });

  it('extracts inter-state GST from inclusive price', () => {
    const result = calculateTax({ quantity: '1', unitPrice: '118', taxRate: '18', priceIncludesTax: true, intraState: false });
    expect(result.taxableValue.toFixed(2)).toBe('100.00');
    expect(result.igst.toFixed(2)).toBe('18.00');
    expect(result.lineTotal.toFixed(2)).toBe('118.00');
  });

  it('does not collect tax for exempt supply', () => {
    const result = calculateTax({ quantity: '1.25', unitPrice: '80', taxRate: '18', cessRate: '5', priceIncludesTax: false, intraState: true, exempt: true });
    expect(result.taxableValue.toFixed(2)).toBe('100.00');
    expect(result.lineTotal.toFixed(2)).toBe('100.00');
  });

  it('rejects a discount above gross', () => {
    expect(() => calculateTax({ quantity: '1', unitPrice: '10', discount: '10.01', taxRate: '0', priceIncludesTax: false, intraState: true })).toThrow();
  });
});
