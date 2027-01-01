// Stock is stored in g, ml or pieces; people may type kg or litres.
export const UNIT_OPTIONS = { G: ['G', 'KG'], ML: ['ML', 'L'], PCS: ['PCS'] };
export const UNIT_LABELS = { G: 'g', KG: 'kg', ML: 'ml', L: 'L', PCS: 'pcs' };
export const UNIT_FACTORS = { G: 1, KG: 1000, ML: 1, L: 1000, PCS: 1 };

const number = (value) => new Intl.NumberFormat('en-IN', { maximumFractionDigits: 3 }).format(value);

/** 1500 G -> "1.5 kg", 200 ML -> "200 ml". */
export function formatQty(value, baseUnit) {
  const amount = Number(value) || 0;
  if (baseUnit === 'G' && Math.abs(amount) >= 1000) return `${number(amount / 1000)} kg`;
  if (baseUnit === 'ML' && Math.abs(amount) >= 1000) return `${number(amount / 1000)} L`;
  return `${number(amount)} ${UNIT_LABELS[baseUnit] || String(baseUnit).toLowerCase()}`;
}

export const toBase = (value, unit) => Number(value) * (UNIT_FACTORS[unit] || 1);
