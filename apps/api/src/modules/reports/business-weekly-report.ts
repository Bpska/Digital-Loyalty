import { hotelReportWeek, reportDay } from '../hotel/hotel-weekly-report';

export type ReportKind = 'CAFE' | 'SALON';
type Amount = number | string | { toString(): string };
export const reportCents = (value: Amount) => Math.round(Number(value || 0) * 100);
export const reportSum = (rows: { amount: Amount }[]) => rows.reduce((n, row) => n + reportCents(row.amount), 0) / 100;
export type ReportExpense = { id: string; date: string; title: string; category: string; method: string; amount: number };
export type ReportCollection = { id: string; date: string; number: string; customer: string; method: string; amount: number; service?: string; staff?: string };
export function reportGroups<T>(rows: T[], name: (row: T) => string, amount: (row: T) => Amount) {
  const groups = new Map<string, { name: string; count: number; amount: number }>();
  for (const row of rows) { const key = name(row) || 'Unspecified'; const old = groups.get(key); groups.set(key, { name: key, count: (old?.count || 0) + 1, amount: ((old ? reportCents(old.amount) : 0) + reportCents(amount(row))) / 100 }); }
  return [...groups.values()].sort((a, b) => b.amount - a.amount);
}
export function reportBase(kind: ReportKind, week: ReturnType<typeof hotelReportWeek>, payments: ReportCollection[], expenses: ReportExpense[]) {
  const daily = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(week.start.getTime() + i * 86400000 + 19800000).toISOString().slice(0, 10);
    const revenue = reportSum(payments.filter(row => row.date === date)); const costs = reportSum(expenses.filter(row => row.date === date));
    return { date, revenue, expenses: costs, netCash: (reportCents(revenue) - reportCents(costs)) / 100, activity: 0, completed: 0, future: date > week.today };
  });
  const revenue = reportSum(payments); const costs = reportSum(expenses);
  return { kind, systemName: 'HeyLane', period: { startDate: week.startDate, endDate: week.endDate, isCurrentWeek: week.isCurrentWeek, timeZone: 'Asia/Kolkata' }, daily,
    summary: { revenue, expenses: costs, netCash: (reportCents(revenue) - reportCents(costs)) / 100, activity: 0 }, payments, expenses,
    paymentMethods: reportGroups(payments, row => row.method, row => row.amount), expenseCategories: reportGroups(expenses, row => row.category, row => row.amount) };
}

export interface CafeReportBill {
  id: string; docNo: string | null; docType: string; status: string; channel: string; createdAt: Date; grandTotal: Amount; balanceDue: Amount;
  discountTotal: Amount; cgst: Amount; sgst: Amount; igst: Amount; cess: Amount; branchId: string;
  lines: { qty: Amount; lineTotal: Amount; variant: { name: string; item: { name: string; category: { name: string } | null } } }[];
}
export const cafeBillIsRecognized = (row: CafeReportBill) => row.docType === 'INVOICE' ? ['FINALIZED', 'PARTIALLY_PAID', 'PAID'].includes(row.status) : row.docType === 'ORDER' && row.status === 'PAID';
export function cafeWeeklyReport(week: ReturnType<typeof hotelReportWeek>, bills: CafeReportBill[], payments: ReportCollection[], expenses: ReportExpense[]) {
  const report = reportBase('CAFE', week, payments, expenses);
  const valid = bills.filter(cafeBillIsRecognized);
  for (const day of report.daily) { day.activity = valid.filter(row => reportDay(row.createdAt) === day.date).length; day.completed = day.activity; }
  const lines = valid.flatMap(bill => bill.lines);
  const topItems = reportGroups(lines, row => row.variant.item.name, row => row.lineTotal).map(row => ({ ...row, quantity: lines.filter(line => line.variant.item.name === row.name).reduce((n, line) => n + Number(line.qty), 0) }));
  const sales = reportSum(valid.map(row => ({ amount: row.grandTotal })));
  return { ...report,
    summary: { ...report.summary, activity: valid.length, sales, averageOrderValue: valid.length ? Math.round(reportCents(sales) / valid.length) / 100 : 0, outstanding: reportSum(valid.map(row => ({ amount: row.balanceDue }))), discounts: reportSum(valid.map(row => ({ amount: row.discountTotal }))), taxBilled: valid.reduce((n, row) => n + reportCents(row.cgst) + reportCents(row.sgst) + reportCents(row.igst) + reportCents(row.cess), 0) / 100, pending: bills.filter(row => ['OPEN', 'DRAFT', 'PARTIALLY_PAID'].includes(row.status)).length, cancelled: bills.filter(row => ['VOID', 'CANCELLED'].includes(row.status)).length, itemsSold: lines.reduce((n, row) => n + Number(row.qty), 0) },
    activity: bills.map(row => ({ id: row.id, date: reportDay(row.createdAt), number: row.docNo || row.id, description: row.channel, status: row.status, amount: Number(row.grandTotal), outstanding: Number(row.balanceDue), recognized: cafeBillIsRecognized(row) })),
    channels: reportGroups(valid, row => row.channel, row => row.grandTotal), topItems,
    categories: reportGroups(lines, row => row.variant.item.category?.name || 'Uncategorized', row => row.lineTotal),
  };
}

export interface SalonReportBooking {
  id: string; bookingNumber: string; customerName: string; serviceName: string; staffName: string | null; source: string | null;
  status: string; bookingDate: string; createdAt: Date; completedAt: Date | null; amount: Amount;
}
export function salonWeeklyReport(week: ReturnType<typeof hotelReportWeek>, bookings: SalonReportBooking[], payments: ReportCollection[], expenses: ReportExpense[]) {
  const report = reportBase('SALON', week, payments, expenses);
  const within = (date: string) => date >= week.startDate && date <= week.endDate;
  const scheduled = bookings.filter(row => within(row.bookingDate));
  const completed = bookings.filter(row => row.status === 'COMPLETED' && within(row.completedAt ? reportDay(row.completedAt) : row.bookingDate));
  for (const day of report.daily) { day.activity = scheduled.filter(row => row.bookingDate === day.date).length; day.completed = completed.filter(row => (row.completedAt ? reportDay(row.completedAt) : row.bookingDate) === day.date).length; }
  const uniqueClients = new Set(payments.map(row => row.customer).filter(Boolean)).size;
  return { ...report,
    summary: { ...report.summary, activity: scheduled.length, completed: completed.length, newBookings: bookings.filter(row => within(reportDay(row.createdAt))).length, cancelled: scheduled.filter(row => ['CANCELLED', 'REJECTED'].includes(row.status)).length, pending: scheduled.filter(row => ['PENDING', 'CONFIRMED', 'IN_PROGRESS'].includes(row.status)).length, averageReceipt: payments.length ? Math.round(reportCents(report.summary.revenue) / payments.length) / 100 : 0, uniqueClients },
    activity: bookings.map(row => ({ id: row.id, date: row.bookingDate, createdDate: reportDay(row.createdAt), number: row.bookingNumber, customer: row.customerName, description: row.serviceName, staff: row.staffName || 'Unassigned', status: row.status, source: row.source || 'Unspecified', amount: Number(row.amount) })),
    topServices: reportGroups(payments, row => row.service || 'Service', row => row.amount),
    staff: [...new Set([...payments.map(row => row.staff || 'Unassigned'), ...completed.map(row => row.staffName || 'Unassigned')])].map(name => { const rows = payments.filter(row => (row.staff || 'Unassigned') === name); return { name, count: rows.length, amount: reportSum(rows), completed: completed.filter(visit => (visit.staffName || 'Unassigned') === name).length }; }).sort((a, b) => b.amount - a.amount),
    channels: reportGroups(scheduled, row => row.source || 'Unspecified', row => row.amount),
  };
}
