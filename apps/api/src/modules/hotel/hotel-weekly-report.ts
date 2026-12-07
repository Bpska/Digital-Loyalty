import { BadRequestException } from '@nestjs/common';

type Money = number | string | { toString(): string };
const DAY = 86_400_000;
const cents = (value: Money) => Math.round(Number(value || 0) * 100);
const sum = (rows: { amount: Money }[]) => rows.reduce((total, row) => total + cents(row.amount), 0) / 100;
export const reportDay = (date: Date) => new Date(date.getTime() + 19_800_000).toISOString().slice(0, 10);
const shift = (key: string, days: number) => new Date(Date.parse(`${key}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10);

export function hotelReportWeek(date?: string, now = new Date()) {
  const today = reportDay(now);
  const selected = date || today;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(selected) || !Number.isFinite(Date.parse(`${selected}T00:00:00Z`)) || new Date(`${selected}T00:00:00Z`).toISOString().slice(0, 10) !== selected || selected > today) {
    throw new BadRequestException('Choose a valid report date on or before today.');
  }
  const startDate = shift(selected, -((new Date(`${selected}T00:00:00Z`).getUTCDay() + 6) % 7));
  const endDate = shift(startDate, 6);
  return { startDate, endDate, start: new Date(`${startDate}T00:00:00+05:30`), until: new Date(`${shift(endDate, 1)}T00:00:00+05:30`), today, isCurrentWeek: endDate >= today };
}

interface Booking {
  id: string; bookingNumber: string; guestName: string; status: string; channel: string;
  createdAt: Date; checkIn: Date; checkOut: Date; grandTotal: Money; balanceAmount: Money;
  rooms: { id: string }[];
}
interface Payment { id: string; amount: Money; method: string; createdAt: Date; folio: { booking: { bookingNumber: string; guestName: string } } }
interface Expense { id: string; title: string; category: string; amount: Money; paymentMethod: string; vendorName: string | null; expenseDate: Date }
interface Refund { id: string; amount: Money; processedAt: Date | null; reason: string | null; booking: { bookingNumber: string } }
interface Charge { total: Money; taxAmount: Money; type: string; createdAt: Date }
export interface WeeklyReportInput { bookings: Booking[]; payments: Payment[]; expenses: Expense[]; refunds: Refund[]; charges: Charge[] }

export function buildHotelWeeklyReport(input: WeeklyReportInput, week: ReturnType<typeof hotelReportWeek>) {
  const within = (key: string) => key >= week.startDate && key <= week.endDate;
  const bookings = input.bookings.filter(row => within(reportDay(row.createdAt)));
  const confirmed = bookings.filter(row => ['CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT'].includes(row.status));
  const payments = input.payments.filter(row => within(reportDay(row.createdAt)));
  // Expenses are SQL DATE values, unlike timestamped payments and bookings.
  const expenses = input.expenses.filter(row => within(row.expenseDate.toISOString().slice(0, 10)));
  const refunds = input.refunds.filter(row => row.processedAt && within(reportDay(row.processedAt)));
  const charges = input.charges.filter(row => within(reportDay(row.createdAt)));
  const daily = Array.from({ length: 7 }, (_, index) => {
    const date = shift(week.startDate, index);
    const dayBookings = confirmed.filter(row => reportDay(row.createdAt) === date);
    const revenue = sum(payments.filter(row => reportDay(row.createdAt) === date));
    const expense = sum(expenses.filter(row => row.expenseDate.toISOString().slice(0, 10) === date));
    const refunded = sum(refunds.filter(row => reportDay(row.processedAt!) === date));
    return { date, revenue, expenses: expense, refunds: refunded, netCash: (cents(revenue) - cents(expense) - cents(refunded)) / 100, reservations: dayBookings.length, roomsBooked: dayBookings.reduce((n, row) => n + row.rooms.length, 0), future: date > week.today };
  });
  const groupMoney = (rows: { amount: Money }[], key: (row: any) => string) => {
    const result = new Map<string, { name: string; amount: number; count: number }>();
    for (const row of rows) {
      const name = key(row); const before = result.get(name);
      result.set(name, { name, amount: ((before ? cents(before.amount) : 0) + cents(row.amount)) / 100, count: (before?.count || 0) + 1 });
    }
    return [...result.values()].sort((a, b) => b.amount - a.amount);
  };
  const revenue = sum(payments); const totalExpenses = sum(expenses); const totalRefunds = sum(refunds);
  return {
    period: { startDate: week.startDate, endDate: week.endDate, timeZone: 'Asia/Kolkata', isCurrentWeek: week.isCurrentWeek },
    summary: {
      revenue, expenses: totalExpenses, refunds: totalRefunds, netCash: (cents(revenue) - cents(totalExpenses) - cents(totalRefunds)) / 100,
      roomsBooked: confirmed.reduce((n, row) => n + row.rooms.length, 0), reservations: confirmed.length,
      cancelledReservations: bookings.filter(row => row.status === 'CANCELLED').length,
      pendingReservations: bookings.filter(row => row.status === 'PENDING_PAYMENT').length,
      bookingValue: sum(confirmed.map(row => ({ amount: row.grandTotal }))),
      outstanding: sum(confirmed.map(row => ({ amount: row.balanceAmount }))),
      billed: sum(charges.map(row => ({ amount: row.total }))), taxBilled: sum(charges.map(row => ({ amount: row.taxAmount }))),
      averageDailyRevenue: Math.round(cents(revenue) / 7) / 100,
    },
    daily, paymentMethods: groupMoney(payments, row => row.method), expenseCategories: groupMoney(expenses, row => row.category),
    bookingChannels: [...new Set(confirmed.map(row => row.channel))].map(name => { const rows = confirmed.filter(row => row.channel === name); return { name, reservations: rows.length, roomsBooked: rows.reduce((n, row) => n + row.rooms.length, 0) }; }),
    bookings: bookings.map(row => ({ id: row.id, date: reportDay(row.createdAt), number: row.bookingNumber, guest: row.guestName, status: row.status, channel: row.channel, checkIn: row.checkIn.toISOString().slice(0, 10), checkOut: row.checkOut.toISOString().slice(0, 10), rooms: row.rooms.length, value: Number(row.grandTotal), outstanding: Number(row.balanceAmount) })),
    expenses: expenses.map(row => ({ id: row.id, date: row.expenseDate.toISOString().slice(0, 10), title: row.title, category: row.category, amount: Number(row.amount), method: row.paymentMethod, vendor: row.vendorName || '' })),
    payments: payments.map(row => ({ id: row.id, date: reportDay(row.createdAt), number: row.folio.booking.bookingNumber, guest: row.folio.booking.guestName, method: row.method, amount: Number(row.amount) })),
    refunds: refunds.map(row => ({ id: row.id, date: reportDay(row.processedAt!), number: row.booking.bookingNumber, amount: Number(row.amount), reason: row.reason || '' })),
  };
}
