// Empty count indicators should not leave behind a zero or an empty pill.
export function hasVisibleCount(value) {
  if (value == null || value === false || value === '') return false;
  if (typeof value === 'number') return Number.isFinite(value) && value > 0;
  const text = String(value).trim();
  if (!text) return false;
  const numeric = text.match(/^(-?\d+(?:\.\d+)?)(?:\+|\s+.*)?$/);
  return numeric ? Number(numeric[1]) > 0 : true;
}

export function countSuffix(value, unit = '') {
  return Number.isFinite(Number(value)) && Number(value) > 0 ? `(${value}${unit ? ` ${unit}` : ''})` : '';
}
