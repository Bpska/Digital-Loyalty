export const shiftReportDate = (key, days) => new Date(Date.parse(`${key}T12:00:00Z`) + days * 86400000).toISOString().slice(0, 10);
export function reportWeek(key) {
  const start = shiftReportDate(key, -((new Date(`${key}T12:00:00Z`).getUTCDay() + 6) % 7));
  return { start, end: shiftReportDate(start, 6) };
}
export const reportDate = (key, short = false) => new Date(`${key}T12:00:00Z`).toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata', ...(short ? { weekday: 'short' } : { day: '2-digit', month: 'short', year: 'numeric' }) });
export const reportMoney = value => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(value || 0));
export const reportNotes = [
  'Revenue means payments recorded in guest folios during the week, including advances for other stay dates. Billed charges and reservation values are shown separately; they are not additional collections.',
  'Expenses use their recorded expense date. Only saved hotel expense entries are included; unrecorded bills, payroll and other costs are not estimated.',
  'Rooms booked counts each room in confirmed, checked-in or checked-out reservations created during the week. Cancelled and pending-payment reservations are excluded. This is not occupied room-nights.',
  'Net cash balance is revenue collected minus processed refunds and recorded expenses. It is a cash overview, not accounting profit. Outstanding balances reflect the latest saved records.',
  'Weeks run Monday through Sunday in India time (IST). Current-week figures are partial, and upcoming days have no recorded activity yet.',
];
