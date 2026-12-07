export function dashboardDayKey(value = new Date()) {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
}
export const dashboardCalendarDate = key => new Date(`${key}T12:00:00`);
export const formatDashboardDate = key => dashboardCalendarDate(key).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
export function dashboardPeriodContains(value, selected, scope = 'today') {
  if (value === undefined || value === null || value === '') return false;
  const key = dashboardDayKey(value);
  if (!key) return false;
  if (scope === 'allTime') return true;
  if (scope === 'today') return key === selected;
  const monday = dashboardCalendarDate(selected);
  monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
  const sunday = new Date(monday); sunday.setDate(sunday.getDate() + 6);
  const localKey = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  return key >= localKey(monday) && key <= localKey(sunday);
}
