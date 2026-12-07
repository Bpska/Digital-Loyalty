export function businessGstSettings(profile) {
  const rate = Number(profile?.defaultGstRate);
  return {
    gstRate: profile?.registration === 'REGULAR' && Number.isFinite(rate) && rate >= 0 && rate <= 100 ? rate : 0,
    priceIncludesTax: profile?.priceIncludesTax === true,
  };
}

const money = value => Math.round((value + Number.EPSILON) * 100) / 100;

// The amount is the entered price after discounts. Inclusive prices must not be taxed twice.
export function calculateBusinessGst(amount, { gstRate = 0, priceIncludesTax = false } = {}) {
  const value = Math.max(0, Number(amount) || 0);
  const base = priceIncludesTax ? money(value / (1 + gstRate / 100)) : money(value);
  const tax = priceIncludesTax ? money(value - base) : money(base * gstRate / 100);
  return { base, tax, total: priceIncludesTax ? money(value) : money(base + tax) };
}
