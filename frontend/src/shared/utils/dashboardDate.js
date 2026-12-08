export function dashboardDayKey(value = new Date()) {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
}
export const dashboardCalendarDate = key => new Date(`${key}T12:00:00`);
export const formatDashboardDate = key => dashboardCalendarDate(key).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
export function shiftDashboardDay(key, deltaDays = 0) {
  const dt = dashboardCalendarDate(key || dashboardDayKey());
  if (!Number.isFinite(dt.getTime())) return dashboardDayKey();
  dt.setDate(dt.getDate() + deltaDays);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}
export function dashboardPeriodContains(value, selected, scope = 'today') {
  if (value === undefined || value === null || value === '') return false;
  const key = dashboardDayKey(value);
  if (!key) return false;
  if (scope === 'allTime') return true;
  if (scope === 'today' || scope === 'custom') return key === selected;
  if (scope === 'yesterday') return key === shiftDashboardDay(selected, -1);
  if (scope === 'thisMonth') return key.slice(0, 7) === String(selected || '').slice(0, 7);
  const monday = dashboardCalendarDate(selected);
  monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
  const sunday = new Date(monday); sunday.setDate(sunday.getDate() + 6);
  const localKey = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  return key >= localKey(monday) && key <= localKey(sunday);
}
export function formatDashboardPeriodLabel(period, customDate, dayLabel = 'Today') {
  if (period === 'yesterday') return 'Previous Day';
  if (period === 'thisWeek') return 'This Week';
  if (period === 'thisMonth') return 'This Month';
  if (period === 'allTime') return 'All Time';
  if (period === 'custom' && customDate) return formatDashboardDate(customDate);
  return dayLabel;
}
