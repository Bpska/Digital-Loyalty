export const bedTypePresets = [
  ['KING', 'King bed'], ['QUEEN', 'Queen bed'], ['TWIN', 'Twin beds'],
  ['SINGLE', 'Single bed'], ['DOUBLE', 'Double bed'],
];

export function normalizeBedType(value) {
  const bedType = typeof value === 'string' ? value.trim() : '';
  if (!bedType) throw new Error('Enter a custom bed type or choose a preset bed type.');
  if (bedType.length > 80) throw new Error('Bed type must be 80 characters or fewer.');
  return bedType;
}
