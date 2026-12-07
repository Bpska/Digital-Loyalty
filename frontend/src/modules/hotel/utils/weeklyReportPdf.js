import { reportDate, reportMoney, reportNotes } from './weeklyReport';
import { renderWeeklyReportPdf } from '@/shared/utils/weeklyReportPdf';

export function downloadWeeklyReport(report, options) {
  const s = report.summary;
  return renderWeeklyReportPdf(report, {
    kindLabel: 'Hotel', notes: reportNotes,
    cards: [['Revenue collected', reportMoney(s.revenue), '#fff1e4'], ['Recorded expenses', reportMoney(s.expenses), '#fff0f1'], ['Rooms booked', `${s.roomsBooked} rooms / ${s.reservations} reservations`, '#f0ebff'], ['Net cash balance', reportMoney(s.netCash), '#e7f7ef']],
    tables: [
      { title: 'Daily performance', headers: ['Date', 'Revenue', 'Expenses', 'Refunds', 'Net cash', 'Reservations', 'Rooms'], rows: [
        ...report.daily.map(row => [reportDate(row.date), reportMoney(row.revenue), reportMoney(row.expenses), reportMoney(row.refunds), reportMoney(row.netCash), row.reservations, row.roomsBooked]),
        ['Weekly total', reportMoney(s.revenue), reportMoney(s.expenses), reportMoney(s.refunds), reportMoney(s.netCash), s.reservations, s.roomsBooked],
      ] },
      { title: 'Booking & billing summary', headers: ['Measure', 'Total'], rows: [
        ['Value of new confirmed reservations', reportMoney(s.bookingValue)], ['Latest outstanding on these reservations', reportMoney(s.outstanding)], ['Pending-payment reservations created', s.pendingReservations], ['Cancelled reservations created', s.cancelledReservations], ['Charges billed this week (including tax)', reportMoney(s.billed)], ['Tax included in billed charges', reportMoney(s.taxBilled)], ['Processed refunds', reportMoney(s.refunds)], ['Daily average revenue (7 calendar days)', reportMoney(s.averageDailyRevenue)],
      ] },
      { title: 'Collections by payment method', headers: ['Payment method', 'Entries', 'Amount'], rows: report.paymentMethods.map(row => [row.name, row.count, reportMoney(row.amount)]) },
      { title: 'Expenses by category', headers: ['Expense category', 'Entries', 'Amount'], rows: report.expenseCategories.map(row => [row.name, row.count, reportMoney(row.amount)]) },
      { title: 'Reservation channels', headers: ['Channel', 'Reservations', 'Rooms booked'], rows: report.bookingChannels.map(row => [row.name, row.reservations, row.roomsBooked]) },
      { title: 'Reservation details', headers: ['Booked on', 'Reservation / Guest', 'Stay dates', 'Rooms', 'Channel / Status', 'Value', 'Outstanding'], rows: report.bookings.map(row => [reportDate(row.date), `${row.number} / ${row.guest}`, `${reportDate(row.checkIn)} to ${reportDate(row.checkOut)}`, row.rooms, `${row.channel} / ${row.status}`, reportMoney(row.value), reportMoney(row.outstanding)]) },
      { title: 'Expense ledger', headers: ['Date', 'Expense', 'Category / Vendor', 'Method', 'Amount'], rows: report.expenses.map(row => [reportDate(row.date), row.title, `${row.category} / ${row.vendor}`, row.method, reportMoney(row.amount)]) },
      { title: 'Payment ledger', headers: ['Date', 'Reservation', 'Guest', 'Method', 'Amount'], rows: report.payments.map(row => [reportDate(row.date), row.number, row.guest, row.method, reportMoney(row.amount)]) },
      ...(report.refunds.length ? [{ title: 'Processed refund ledger', headers: ['Date', 'Reservation', 'Reason', 'Amount'], rows: report.refunds.map(row => [reportDate(row.date), row.number, row.reason, reportMoney(row.amount)]) }] : []),
    ],
  }, options);
}
