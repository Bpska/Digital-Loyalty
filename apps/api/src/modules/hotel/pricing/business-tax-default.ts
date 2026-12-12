import type { PricingTaxSlab } from './hotel-pricing.engine';

type EffectiveTaxProfile = { registration: string; effectiveFrom: Date | string; effectiveTo: Date | string | null };

/** Apply the saved registration and hotel tax defaults to each actual stay date. */
export function resolveBusinessTaxForStay(
  slabs: PricingTaxSlab[],
  settings: unknown,
  profiles: EffectiveTaxProfile[],
  stayDates: string[],
): { taxSlabs: PricingTaxSlab[]; exemptDates: Set<string> } {
  const config = (settings as { serviceTax?: { defaultGstRate?: number; priceIncludesTax?: boolean } } | null)?.serviceTax;
  const defaults: PricingTaxSlab[] = [];
  const exemptDates = new Set<string>();
  const day = (date: Date | string) => typeof date === 'string' ? date.slice(0, 10) : date.toISOString().slice(0, 10);

  for (const date of stayDates) {
    const profile = profiles
      .filter(item => day(item.effectiveFrom) <= date && (!item.effectiveTo || day(item.effectiveTo) >= date))
      .sort((a, b) => day(b.effectiveFrom).localeCompare(day(a.effectiveFrom)))[0];
    if (!profile) continue;
    if (profile.registration !== 'REGULAR') {
      exemptDates.add(date);
    } else if (config?.defaultGstRate != null) {
      defaults.push({ id: `business-tax-default-${date}`, minTariff: 0, rate: config.defaultGstRate, priceIncludesTax: config.priceIncludesTax ?? false, effectiveFrom: date, effectiveTo: date });
    }
  }

  // An active non-GST registration is represented as an exemption, not as a
  // fabricated tax slab. Explicit dated slabs take precedence over business defaults.
  return { taxSlabs: [...slabs, ...defaults], exemptDates };
}
