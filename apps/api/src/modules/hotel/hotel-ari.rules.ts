export const DAY_MS = 86_400_000;
export function dateOnly(value: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('Date must use YYYY-MM-DD');
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.valueOf()) || date.toISOString().slice(0, 10) !== value) throw new Error('Invalid calendar date');
  return date;
}
export function datesInRange(from: string, to: string, weekdays?: number[], maxDays = 400): Date[] {
  const start = dateOnly(from); const end = dateOnly(to);
  const span = Math.floor((end.valueOf() - start.valueOf()) / DAY_MS) + 1;
  if (span < 1 || span > maxDays) throw new Error(`Date range must contain 1-${maxDays} days`);
  const allowed = weekdays?.length ? new Set(weekdays) : null;
  return Array.from({ length: span }, (_, index) => new Date(start.valueOf() + index * DAY_MS)).filter((date) => !allowed || allowed.has(date.getUTCDay() === 0 ? 7 : date.getUTCDay()));
}
export function available(total: number, sold: number, held: number, blocked: number, outOfOrder: number): number { return total - sold - held - blocked - outOfOrder; }
