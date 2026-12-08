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
