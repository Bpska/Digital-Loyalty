import { dashboardDayKey } from '../../../shared/utils/dashboardDate.js';
const shift = (key, days) => { const date = new Date(`${key}T12:00:00Z`); date.setUTCDate(date.getUTCDate() + days); return date.toISOString().slice(0, 10); };
export function revenuePeriod(scope, customStart = '', customEnd = '', today = dashboardDayKey()) {
  let start = today; let end = today;
  const date = new Date(`${today}T12:00:00Z`);
  if (scope === 'this-week') start = shift(today, -(date.getUTCDay() + 6) % 7);
  if (scope === 'this-month') start = `${today.slice(0, 7)}-01`;
  if (scope === 'last-month') { end = shift(`${today.slice(0, 7)}-01`, -1); start = `${end.slice(0, 7)}-01`; }
  if (scope === 'this-year') start = `${today.slice(0, 4)}-01-01`;
  if (scope === 'custom') { start = customStart; end = customEnd; }
  const valid = key => /^\d{4}-\d{2}-\d{2}$/.test(key) && !Number.isNaN(Date.parse(`${key}T12:00:00Z`)) && new Date(`${key}T12:00:00Z`).toISOString().slice(0, 10) === key;
  if (!valid(start) || !valid(end) || end < start) return { error: 'Choose a valid start and end date.' };
  if ((Date.parse(end) - Date.parse(start)) / 86400000 > 3659) return { error: 'Choose a date range of 10 years or less.' };
  return { start, end };
}

export const frontDeskRevenueBounds = (today = dashboardDayKey()) => ({ start: shift(today, -6), end: today });
export function frontDeskRevenuePeriod(scope, customStart = '', customEnd = '', today = dashboardDayKey()) {
  if (!['today', 'this-week', 'custom'].includes(scope)) return { error: 'Front Desk revenue is limited to the latest seven days.' };
  const period = revenuePeriod(scope, customStart, customEnd, today);
  if (period.error) return period;
  const bounds = frontDeskRevenueBounds(today);
  if (period.start < bounds.start || period.end > bounds.end) return { error: 'Choose dates within the latest seven days, including today.' };
  return period;
}
