export const isHourlyStay = booking => booking?.stayMode === 'HOURLY';

export function stayDateLabel(booking, kind, timeZone = 'Asia/Kolkata') {
  const instant = kind === 'checkIn' ? booking?.scheduledCheckIn : booking?.scheduledCheckOut;
  if (isHourlyStay(booking) && instant && !Number.isNaN(Date.parse(instant))) {
    return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone }).format(new Date(instant));
  }
  return String(booking?.[kind] || '').slice(0, 10) || '—';
}

export function stayDurationLabel(booking) {
  return isHourlyStay(booking)
    ? booking.hourlyPackHours ? `${booking.hourlyPackHours}h hourly stay` : 'Hourly stay'
    : `${booking.nightsCount ?? 0} night(s)`;
}

export function stayIsOverdue(booking, today, now = Date.now()) {
  if (isHourlyStay(booking) && booking.scheduledCheckOut) return Date.parse(booking.scheduledCheckOut) < now;
  return String(booking.checkOut || '').slice(0, 10) < today;
}
