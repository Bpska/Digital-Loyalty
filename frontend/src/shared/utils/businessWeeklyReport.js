import { reportDate, reportMoney } from '../../modules/hotel/utils/weeklyReport.js';

export function businessWeeklyReportLayout(report) {
  const cafe = report.kind === 'CAFE'; const s = report.summary;
  const kindLabel = cafe ? 'Café' : 'Salon';
  const activityLabel = cafe ? 'Billed orders' : 'Scheduled appointments';
  const overviewHeaders = ['Date', 'Revenue collected', 'Recorded expenses', 'Net cash', activityLabel, ...(!cafe ? ['Completed visits'] : [])];
  const overviewRows = [...report.daily.map(row => [reportDate(row.date), reportMoney(row.revenue), reportMoney(row.expenses), reportMoney(row.netCash), row.activity, ...(!cafe ? [row.completed] : [])]), ['Weekly total', reportMoney(s.revenue), reportMoney(s.expenses), reportMoney(s.netCash), s.activity, ...(!cafe ? [s.completed] : [])]];
  const summary = cafe ? [
    ['Billed sales value', reportMoney(s.sales)], ['Average order value', reportMoney(s.averageOrderValue)], ['Items sold', s.itemsSold], ['Discounts on billed orders', reportMoney(s.discounts)], ['Tax included in billed orders', reportMoney(s.taxBilled)], ['Outstanding on this week’s bills', reportMoney(s.outstanding)], ['Open / partially paid documents', s.pending], ['Cancelled / void documents', s.cancelled],
  ] : [
    ['Appointments scheduled this week', s.activity], ['Completed visits this week', s.completed], ['New bookings created this week', s.newBookings], ['Pending / confirmed / in progress', s.pending], ['Cancelled / rejected appointments', s.cancelled], ['Average payment receipt', reportMoney(s.averageReceipt)],
  ];
  const notes = [
    `${cafe ? 'Café' : 'Salon'} revenue is successful payment collections recorded during the selected week, including collections for orders or appointments from other dates. Failed ${cafe ? 'and refunded' : ''} payments are excluded. This is separate from billed sales or booking values.`,
    cafe ? 'Recorded expenses include saved supplier payments and paid staff salaries across this business. Purchase bill values and estimated payroll are not added again. Other unrecorded operating costs are not estimated.' : 'Recorded expenses include saved staff salary payments for this salon. Unrecorded rent, supplies, utilities and other costs are not estimated.',
    cafe ? 'Billed orders counts finalized/partially paid/paid invoices and paid orders created this week. Open, draft, void and cancelled documents are excluded from billed sales. Top items use their billed line quantities and values.' : 'Scheduled appointments counts visits dated in this week, including cancelled appointments. Completed visits use the completion timestamp (or the appointment date for older records without one). New bookings use their creation date.',
    'Net cash balance is collections minus the recorded expenses shown here. It is not accounting profit. All saved statuses and outstanding amounts reflect the latest records.',
    'Weeks run Monday to Sunday in India time (IST). This report covers the entire business across its branches. Current-week results are partial.',
  ];
  const details = cafe ? [
    { title: 'Top-selling items', headers: ['Item', 'Quantity sold', 'Billed line value'], rows: report.topItems.map(row => [row.name, row.quantity, reportMoney(row.amount)]) },
    { title: 'Sales by item category', headers: ['Category', 'Line entries', 'Billed line value'], rows: report.categories.map(row => [row.name, row.count, reportMoney(row.amount)]) },
    { title: 'Order types', headers: ['Channel', 'Billed orders', 'Billed sales'], rows: report.channels.map(row => [row.name, row.count, reportMoney(row.amount)]) },
    { title: 'Order and bill details', headers: ['Date', 'Bill / Order', 'Order type', 'Status', 'Billed?', 'Value', 'Outstanding'], rows: report.activity.map(row => [reportDate(row.date), row.number, row.description, row.status, row.recognized ? 'Yes' : 'No', reportMoney(row.amount), reportMoney(row.outstanding)]) },
  ] : [
    { title: 'Service collections', headers: ['Service', 'Payment receipts', 'Revenue collected'], rows: report.topServices.map(row => [row.name, row.count, reportMoney(row.amount)]) },
    { title: 'Stylist activity', headers: ['Stylist', 'Completed visits', 'Receipts', 'Revenue collected'], rows: report.staff.map(row => [row.name, row.completed, row.count, reportMoney(row.amount)]) },
    { title: 'Appointment sources', headers: ['Source', 'Scheduled appointments', 'Booking value'], rows: report.channels.map(row => [row.name, row.count, reportMoney(row.amount)]) },
    { title: 'Appointment details · scheduled, created or completed this week', headers: ['Appointment date', 'Created on', 'Booking / Client', 'Service', 'Stylist', 'Status', 'Booked value'], rows: report.activity.map(row => [reportDate(row.date), reportDate(row.createdDate), `${row.number} / ${row.customer}`, row.description, row.staff, row.status, reportMoney(row.amount)]) },
  ];
  return {
    kindLabel, activityLabel, summary, notes, details,
    cards: [['Revenue collected', reportMoney(s.revenue), '#fff1e4'], ['Recorded expenses', reportMoney(s.expenses), '#fff0f1'], [activityLabel, String(s.activity), '#f0ebff'], ['Net cash balance', reportMoney(s.netCash), '#e7f7ef']],
    overviewHeaders, overviewRows,
    tables: [
      { title: 'Daily performance', headers: overviewHeaders, rows: overviewRows },
      { title: `${kindLabel} weekly activity`, headers: ['Measure', 'Total'], rows: summary },
      { title: 'Payment methods', headers: ['Method', 'Receipts', 'Collected amount'], rows: report.paymentMethods.map(row => [row.name, row.count, reportMoney(row.amount)]) },
      { title: 'Recorded expense sources', headers: ['Source', 'Entries', 'Paid amount'], rows: report.expenseCategories.map(row => [row.name, row.count, reportMoney(row.amount)]) },
      ...details,
      { title: 'Expense ledger', headers: ['Date', 'Payment', 'Source', 'Method', 'Amount'], rows: report.expenses.map(row => [reportDate(row.date), row.title, row.category, row.method, reportMoney(row.amount)]) },
      { title: 'Collection ledger', headers: ['Date', 'Receipt / Bill', ...(!cafe ? ['Client', 'Service'] : []), 'Method', 'Amount'], rows: report.payments.map(row => [reportDate(row.date), row.number, ...(!cafe ? [row.customer, row.service] : []), row.method, reportMoney(row.amount)]) },
    ],
  };
}
