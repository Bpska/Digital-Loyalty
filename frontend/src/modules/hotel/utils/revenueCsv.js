const cell = value => {
  if (typeof value === 'number') return String(value);
  let text = String(value ?? '');
  if (/^[=+@\-\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
};
export function hotelRevenueCsv({ propertyName, period, startDate, endDate, kind, categories = [], daily = [], sources = [], ledger = [] }) {
  const rows = [['Hotel Revenue Report'], ['Property', propertyName], ['Period', period], ['From', startDate], ['To', endDate], []];
  if (kind === 'categories') {
    rows.push(['Room category', 'Units', 'Max guests', 'Bookings', 'Collections (INR)', 'Share (%)']);
    for (const row of categories) rows.push([row.name, row.totalRooms || 0, row.maxOccupancy || 0, row.bookingsCount || 0, row.revenue || 0, row.sharePct || 0]);
  } else if (kind === 'daily') {
    rows.push(['Date', 'Day', 'Bookings created', 'Room charges (INR)', 'Other charges (INR)', 'Collections (INR)']);
    for (const row of daily) rows.push([row.date, row.day || row.dayLabel, row.bookingsCount || row.bookings || 0, row.roomRevenue || 0, row.otherRevenue || 0, row.revenue || 0]);
  } else if (kind === 'sources') {
    rows.push(['Booking source', 'Bookings created', 'Booking value (INR)', 'Collected (INR)', 'Cancelled', 'Share (%)']);
    for (const row of sources) rows.push([row.source, row.count || 0, row.totalValue || 0, row.collected || 0, row.cancelled || 0, row.sharePct || 0]);
  } else {
    rows.push(['Date', 'Time', 'Booking reference', 'Guest', 'Category', 'Room', 'Channel', 'Payment method', 'Amount (INR)', 'Status']);
    for (const row of ledger) rows.push([row.date, row.time, row.bookingNumber, row.guestName, row.roomCategory, row.roomNumber, row.channel, row.method, row.amount || 0, row.status]);
  }
  return rows.map(row => row.map(cell).join(',')).join('\r\n');
}
