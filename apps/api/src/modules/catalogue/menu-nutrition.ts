export const NUTRIENTS = {
  calories: 'Calories', protein: 'Protein', carbohydrates: 'Carbohydrates', totalFat: 'Total Fat',
  saturatedFat: 'Saturated Fat', transFat: 'Trans Fat', dietaryFiber: 'Dietary Fiber', sugar: 'Sugar',
  addedSugar: 'Added Sugar', cholesterol: 'Cholesterol', sodium: 'Sodium', vitamins: 'Vitamins', minerals: 'Minerals',
} as const;
export const NUTRITION_BASES = ['PER_SERVING', 'PER_100_G', 'PER_100_ML'] as const;
export type PublicNutrient = { key: keyof typeof NUTRIENTS; label: string; name?: string; amount: number; unit: string };

/** Only publish complete, explicitly supplied values; missing data is never zero. */
export function publicNutrition(value: unknown): { basis: string; nutrients: PublicNutrient[] } | null {
  const data = value as any;
  if (!data || !NUTRITION_BASES.includes(data.basis) || !Array.isArray(data.nutrients)) return null;
  const seen = new Set<string>();
  const nutrients = data.nutrients.slice(0, 40).flatMap((entry: any) => {
    if (!entry || !Object.hasOwn(NUTRIENTS, entry.key) || typeof entry.amount !== 'number' || !Number.isFinite(entry.amount) || entry.amount < 0 || entry.amount > 10000000) return [];
    const unit = typeof entry.unit === 'string' ? entry.unit.trim() : '';
    const name = ['vitamins', 'minerals'].includes(entry.key) && typeof entry.name === 'string' ? entry.name.trim() : '';
    if (!unit || unit.length > 16 || (['vitamins', 'minerals'].includes(entry.key) && (!name || name.length > 60))) return [];
    const identity = `${entry.key}:${name.toLowerCase()}`;
    if (seen.has(identity)) return [];
    seen.add(identity);
    return [{ key: entry.key, label: NUTRIENTS[entry.key as keyof typeof NUTRIENTS], ...(name ? { name } : {}), amount: entry.amount, unit }];
  });
  return nutrients.length ? { basis: data.basis as string, nutrients } : null;
}
