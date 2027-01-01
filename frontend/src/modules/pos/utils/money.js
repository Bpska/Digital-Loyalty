/** Rupees as shown to people: ₹120, ₹117.60, ₹1,410.17. Added-up amounts never show long decimals. */
export function money(value) {
  const amount = Math.round((Number(value) || 0) * 100) / 100;
  return `₹${amount.toLocaleString('en-IN', { minimumFractionDigits: Number.isInteger(amount) ? 0 : 2, maximumFractionDigits: 2 })}`;
}
