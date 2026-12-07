const DAY = 86400000;
const key = value => value.toISOString().slice(0, 10);
const date = value => new Date(`${value}T12:00:00Z`);
export function financePeriod(period, anchor, customEnd = anchor) {
  const start = date(anchor);
  if (!Number.isFinite(start.getTime())) return null;
  let end = new Date(start);
  if (period === 'week') {
    start.setUTCDate(start.getUTCDate() - (start.getUTCDay() + 6) % 7);
    end = new Date(start.getTime() + 6 * DAY);
  } else if (period === 'month') {
    start.setUTCDate(1);
    end = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 0, 12));
  } else if (period === 'custom') end = date(customEnd);
  if (!Number.isFinite(end.getTime()) || end < start) return null;
  let previousStart = new Date(start.getTime() - (end.getTime() - start.getTime() + DAY));
  let previousEnd = new Date(start.getTime() - DAY);
  if (period === 'month') previousStart = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() - 1, 1, 12));
  return { start: key(start), end: key(end), compareStart: key(previousStart), compareEnd: key(previousEnd) };
}
