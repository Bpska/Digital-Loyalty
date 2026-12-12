export interface WalkInRate { date: Date; basePrice: number }

export function calculateWalkInNightlyRates(input: {
  checkIn: Date;
  checkOut: Date;
  description: string | null;
  dateRates: WalkInRate[];
}): Array<{ date: string; amount: number }> {
  if (input.checkOut <= input.checkIn) throw new Error('Check-out date must be after check-in date');
  let config: { baseRate?: number; weekendRate?: number } = {};
  const serialized = input.description?.match(/<!--PRICING_CONFIG:(.*?)-->/s)?.[1];
  if (serialized) {
    try {
      const parsed: unknown = JSON.parse(serialized);
      if (parsed && typeof parsed === 'object') {
        const value = parsed as { baseRate?: unknown; weekendRate?: unknown };
        config = {
          ...(typeof value.baseRate === 'number' ? { baseRate: value.baseRate } : {}),
          ...(typeof value.weekendRate === 'number' ? { weekendRate: value.weekendRate } : {})
        };
      }
    } catch { /* Missing or malformed config is rejected as an unavailable rate. */ }
  }
  const dateRates = new Map(input.dateRates.map((rate) => [rate.date.toISOString().slice(0, 10), rate.basePrice]));
  const useDateRates = input.dateRates.some((rate) => rate.basePrice > 0);
  const nights: Array<{ date: string; amount: number }> = [];
  for (const date = new Date(input.checkIn); date < input.checkOut; date.setUTCDate(date.getUTCDate() + 1)) {
    const dateKey = date.toISOString().slice(0, 10);
    const weekend = date.getUTCDay() === 0 || date.getUTCDay() === 6;
    const weekendRate = config.weekendRate ?? 0;
    const legacyRate = weekend && weekendRate > 0 ? weekendRate : config.baseRate ?? 0;
    const dated = dateRates.get(dateKey) ?? 0;
    const amount = useDateRates ? dated : legacyRate;
    if (!Number.isFinite(amount) || amount <= 0) throw new Error(`No valid room rate is available for ${dateKey}`);
    nights.push({ date: dateKey, amount });
  }
  return nights;
}
