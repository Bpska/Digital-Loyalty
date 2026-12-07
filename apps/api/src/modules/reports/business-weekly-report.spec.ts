jest.mock('uuid', () => ({ v7: jest.fn(() => 'test-id') }));
import { cafeWeeklyReport, salonWeeklyReport, CafeReportBill, SalonReportBooking } from './business-weekly-report';
import { hotelReportWeek } from '../hotel/hotel-weekly-report';
import { BusinessWeeklyReportService } from './business-weekly-report.service';
import { staffCanCall } from '../../common/auth/staff-panel.guard';

const week = hotelReportWeek('2026-12-03', new Date('2026-12-06T12:00:00Z'));
const collections = [{ id: 'p', date: '2026-12-02', number: 'REC-1', customer: 'Client', method: 'UPI', amount: 450.25, service: 'Haircut', staff: 'Riya' }];
const expenses = [{ id: 'salary', date: '2026-12-01', title: 'Paid salary', category: 'PAID PAYROLL', method: 'CASH', amount: 100.1 }];
const bill = (id: string, status: string, docType = 'INVOICE'): CafeReportBill => ({ id, docNo: id, status, docType, channel: 'TAKEAWAY', createdAt: new Date('2026-12-02T05:00:00Z'), grandTotal: 250.25, balanceDue: 25, discountTotal: 10, cgst: 5, sgst: 5, igst: 0, cess: 0, branchId: 'b', lines: [{ qty: 2, lineTotal: 250.25, variant: { name: 'Regular', item: { name: 'Cappuccino', category: { name: 'Coffee' } } } }] });
const appointment = (id: string, bookingDate: string, status: string): SalonReportBooking => ({ id, bookingNumber: id, customerName: 'Client', serviceName: 'Haircut', staffName: 'Riya', source: 'APP', status, bookingDate, createdAt: new Date('2026-12-01T05:00:00Z'), completedAt: null, amount: 450.25 });

describe('business-specific weekly reports', () => {
  it('café counts recognized bills, items and collections without counting draft/void sales', () => {
    const report = cafeWeeklyReport(week, [bill('a', 'PAID', 'ORDER'), bill('b', 'FINALIZED'), bill('draft', 'DRAFT'), bill('void', 'VOID')], collections, expenses);
    expect(report.summary).toMatchObject({ activity: 2, sales: 500.5, averageOrderValue: 250.25, revenue: 450.25, expenses: 100.1, netCash: 350.15, itemsSold: 4, taxBilled: 20, cancelled: 1, pending: 1 });
    expect(report.daily[2]!.activity).toBe(2); expect(report.daily).toHaveLength(7);
    expect(report.topItems[0]).toMatchObject({ name: 'Cappuccino', quantity: 4, amount: 500.5 });
    expect(report.categories[0]!.amount).toBe(500.5); expect(report.activity).toHaveLength(4);
  });
  it('salon distinguishes scheduled visits, new bookings and actual completions', () => {
    const completed = { ...appointment('done', '2026-11-29', 'COMPLETED'), staffName: 'No payment stylist', completedAt: new Date('2026-12-03T05:00:00Z') };
    const report = salonWeeklyReport(week, [appointment('pending', '2026-12-02', 'PENDING'), appointment('cancelled', '2026-12-02', 'CANCELLED'), appointment('future', '2027-01-02', 'CONFIRMED'), completed], collections, expenses);
    expect(report.summary).toMatchObject({ activity: 2, completed: 1, newBookings: 4, cancelled: 1, pending: 1, revenue: 450.25 });
    expect(report.daily[2]!.activity).toBe(2); expect(report.daily[3]!.completed).toBe(1);
    expect(report.topServices[0]).toMatchObject({ name: 'Haircut', amount: 450.25 });
    expect(report.staff.find(row => row.name === 'No payment stylist')).toMatchObject({ completed: 1, count: 0, amount: 0 });
  });
  it.each(['CAFE', 'SALON'] as const)('returns real empty totals and seven days for %s', kind => {
    const report = kind === 'CAFE' ? cafeWeeklyReport(week, [], [], []) : salonWeeklyReport(week, [], [], []);
    expect(report.summary).toMatchObject({ activity: 0, revenue: 0, expenses: 0, netCash: 0 });
    expect(report.daily).toHaveLength(7); expect(report.activity).toEqual([]);
  });
  it('keeps cash totals exact to paise and counts each expense entry once', () => {
    const report = cafeWeeklyReport(week, [], [{ ...collections[0]!, amount: 0.1 }, { ...collections[0]!, id: 'other', amount: 0.2 }], [{ ...expenses[0]!, amount: 0.15 }]);
    expect(report.summary.revenue).toBe(0.3); expect(report.summary.netCash).toBe(0.15);
    expect(report.daily[1]!.expenses).toBe(0.15);
  });
  it('rejects an absent or wrong-kind business before querying its ledgers', async () => {
    const tx = { business: { findFirst: jest.fn(async () => null) }, $queryRawUnsafe: jest.fn() };
    const service = new BusinessWeeklyReportService({ forTenant: (_id: string, run: any) => run(tx) } as any);
    await expect(service.get('foreign', 'SALON', '2026-12-03')).rejects.toThrow('Business not found');
    expect(tx.$queryRawUnsafe).not.toHaveBeenCalled();
  });
  it('scopes café documents, collections, supplier expenses and payroll to the business', async () => {
    const reader = () => ({ findMany: jest.fn(async (_args: any) => []) });
    const tx = { business: { findFirst: jest.fn(async () => ({ id: 'owned', name: 'Owned Cafe' })) }, branch: reader(), salesDocument: reader(), billingPayment: reader(), supplierPayment: reader(), $queryRawUnsafe: jest.fn(async (..._args: any[]) => []) };
    const service = new BusinessWeeklyReportService({ forTenant: (_id: string, run: any) => run(tx) } as any);
    const report = await service.get('owned', 'CAFE', '2026-12-03');
    expect(report.business.id).toBe('owned'); expect(report.kind).toBe('CAFE');
    for (const model of [tx.salesDocument, tx.billingPayment, tx.supplierPayment]) expect(model.findMany.mock.calls[0]![0].where.businessId).toBe('owned');
    expect(tx.billingPayment.findMany.mock.calls[0]![0].where.status).toBe('CAPTURED');
    expect(tx.$queryRawUnsafe.mock.calls[0]![1]).toBe('owned');
  });
  it('scopes salon appointments, successful receipts and salaries to the business', async () => {
    const tx = { business: { findFirst: jest.fn(async () => ({ id: 'owned', name: 'Owned Salon' })) }, branch: { findMany: jest.fn(async () => []) }, $queryRawUnsafe: jest.fn(async (..._args: any[]) => []) };
    const service = new BusinessWeeklyReportService({ forTenant: (_id: string, run: any) => run(tx) } as any);
    const report = await service.get('owned', 'SALON', '2026-12-03');
    expect(report.kind).toBe('SALON');
    expect(tx.$queryRawUnsafe.mock.calls).toHaveLength(3);
    for (const call of tx.$queryRawUnsafe.mock.calls) expect(call[1]).toBe('owned');
    expect(tx.$queryRawUnsafe.mock.calls.some(call => String(call[0]).includes("status='SUCCESS'"))).toBe(true);
  });
  it.each(['/business/salon/weekly-report', '/business/restaurant/weekly-report/'])('keeps %s owner-only despite broad dashboard staff grants', path => {
    expect(staffCanCall(['salon-dashboard', 'cafe-dashboard', 'cafe-finance-revenue'], 'GET', path)).toBe(false);
  });
});
