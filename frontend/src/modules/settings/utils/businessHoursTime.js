export function normalizeTimeFormat(mode) {
  return String(mode || '').trim().toLowerCase() === '24h' ? '24h' : '12h';
}

export function to12HourParts(hhmm = '09:00') {
  const [rawH, rawM] = String(hhmm || '09:00').split(':');
  const h24 = Math.max(0, Math.min(23, Number.parseInt(rawH, 10) || 0));
  const minute = String(Math.max(0, Math.min(59, Number.parseInt(rawM, 10) || 0))).padStart(2, '0');
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return {
    hour12: String(h12).padStart(2, '0'),
    minute,
    period,
  };
}

export function from12HourParts({ hour12 = '09', minute = '00', period = 'AM' }) {
  const hNum = Math.max(1, Math.min(12, Number.parseInt(hour12, 10) || 12));
  const minStr = String(Math.max(0, Math.min(59, Number.parseInt(minute, 10) || 0))).padStart(2, '0');
  let h24 = hNum % 12;
  if (String(period).toUpperCase() === 'PM') {
    h24 += 12;
  }
  return `${String(h24).padStart(2, '0')}:${minStr}`;
}

export function formatTimeByMode(rawTime = '09:00', mode = '12h') {
  const match = /^\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\s*$/i.exec(String(rawTime || ''));
  if (!match) return String(rawTime || '');
  let hour = Number.parseInt(match[1], 10);
  const minute = Number.parseInt(match[2] ?? '0', 10);
  const period = match[3]?.toUpperCase();
  if (Number.isNaN(hour) || Number.isNaN(minute) || minute < 0 || minute > 59) return String(rawTime || '');
  if (period) {
    if (hour < 1 || hour > 12) return String(rawTime || '');
    hour = (hour % 12) + (period === 'PM' ? 12 : 0);
  } else if (hour < 0 || hour > 23) {
    return String(rawTime || '');
  }
  const minStr = String(minute).padStart(2, '0');
  if (normalizeTimeFormat(mode) === '24h') {
    return `${String(hour).padStart(2, '0')}:${minStr}`;
  }
  const outPeriod = hour >= 12 ? 'PM' : 'AM';
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12}:${minStr} ${outPeriod}`;
}

export function formatHoursRangeByMode(entry, mode = '12h') {
  if (!entry) return 'Hours not set';
  if (entry.closed) return 'Closed today';
  return `${formatTimeByMode(entry.open || '07:00', mode)} – ${formatTimeByMode(entry.close || '23:00', mode)}`;
}
