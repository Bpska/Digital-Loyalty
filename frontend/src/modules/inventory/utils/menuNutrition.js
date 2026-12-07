export const NUTRIENTS = [
  ['calories', 'Calories', 'kcal'], ['protein', 'Protein', 'g'], ['carbohydrates', 'Carbohydrates', 'g'],
  ['totalFat', 'Total Fat', 'g'], ['saturatedFat', 'Saturated Fat', 'g'], ['transFat', 'Trans Fat', 'g'],
  ['dietaryFiber', 'Dietary Fiber', 'g'], ['sugar', 'Sugar', 'g'], ['addedSugar', 'Added Sugar', 'g'],
  ['cholesterol', 'Cholesterol', 'mg'], ['sodium', 'Sodium', 'mg'], ['vitamins', 'Vitamins', 'mg'], ['minerals', 'Minerals', 'mg'],
];
export const emptyNutrition = () => ({ basis: 'PER_SERVING', nutrients: [] });
export function editNutrition(value) {
  if (!value || !Array.isArray(value.nutrients)) return emptyNutrition();
  return { basis: value.basis || 'PER_SERVING', nutrients: value.nutrients.filter(row => NUTRIENTS.some(([key]) => key === row.key)).map(row => ({ key: row.key, amount: String(row.amount ?? ''), unit: row.unit || '', ...(row.name ? { name: row.name } : {}) })) };
}
export function saveNutrition(value) {
  if (!['PER_SERVING', 'PER_100_G', 'PER_100_ML'].includes(value.basis)) throw new Error('Choose a nutrition measurement basis.');
  if (value.nutrients.length > 40) throw new Error('Add up to 40 nutrition entries.');
  const seen = new Set();
  return { basis: value.basis, nutrients: value.nutrients.map(row => {
    const label = NUTRIENTS.find(([key]) => key === row.key)?.[1];
    const amount = Number(row.amount);
    if (!label || !/^\d+(\.\d{1,4})?$/.test(String(row.amount).trim()) || !Number.isFinite(amount) || amount < 0 || amount > 10000000) throw new Error(`Enter a valid amount for ${label || 'each selected nutrient'} (up to four decimal places).`);
    const unit = row.unit.trim();
    if (!unit || unit.length > 16) throw new Error(`Enter a unit for ${label} (up to 16 characters).`);
    const named = ['vitamins', 'minerals'].includes(row.key);
    const name = row.name?.trim() || '';
    if (named && (!name || name.length > 60)) throw new Error(`Enter the ${row.key === 'vitamins' ? 'vitamin' : 'mineral'} name (up to 60 characters).`);
    const identity = `${row.key}:${named ? name.toLowerCase() : ''}`;
    if (seen.has(identity)) throw new Error(`Remove the duplicate ${name || label} entry.`);
    seen.add(identity);
    return { key: row.key, amount, unit, ...(named ? { name } : {}) };
  }) };
}
