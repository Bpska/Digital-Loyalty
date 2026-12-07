import type { PricingTaxSlab } from './hotel-pricing.engine';

export function withBusinessTaxDefault(slabs: PricingTaxSlab[], settings: unknown, registration?: string): PricingTaxSlab[] {
  const config = (settings as { serviceTax?: { defaultGstRate?: number; priceIncludesTax?: boolean } } | null)?.serviceTax;
  if (config?.defaultGstRate == null) return slabs;
  if (registration !== 'REGULAR') {
    return [{ id: 'business-gst-exempt', minTariff: 0, rate: 0, cessRate: 0, priceIncludesTax: false }];
  }
  // Keep explicitly configured accommodation slabs first, using the business rate for uncovered tariffs/dates.
  return [...slabs, { id: 'business-gst-default', minTariff: 0, rate: config.defaultGstRate, priceIncludesTax: config.priceIncludesTax ?? false }];
}
