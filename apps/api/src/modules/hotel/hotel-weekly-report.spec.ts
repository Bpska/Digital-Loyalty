jest.mock('uuid', () => ({ v7: jest.fn(() => 'test-id') }));
import { buildHotelWeeklyReport, hotelReportWeek, WeeklyReportInput } from './hotel-weekly-report';
import { HotelExtranetService } from './hotel-extranet.service';
import { staffCanCall } from '../../common/auth/staff-panel.guard';

const at = (value: string) => new Date(value);
const week = () => hotelReportWeek('2026-12-03', at('2026-12-06T12:00:00Z'));
const base = (): WeeklyReportInput => ({ bookings: [], payments: [], expenses: [], refunds: [], charges: [] });
const booking = (id: string, status = 'CONFIRMED', roomCount = 1) => ({ id, bookingNumber: `HTL-${id}`, guestName: 'Guest', status, channel: 'APP', createdAt: at('2026-12-02T12:00:00Z'), checkIn: at('2027-01-01'), checkOut: at('2027-01-03'), grandTotal: '500.25', balanceAmount: '100.10', rooms: Array.from({ length: roomCount }, (_, i) => ({ id: `${id}-${i}` })) });
const payment = (id: string, date: string, amount: number, method = 'CASH') => ({ id, createdAt: at(date), amount, method, folio: { booking: { bookingNumber: 'HTL-1', guestName: 'Guest' } } });

describe('hotel weekly report', () => {
  it('uses Monday–Sunday calendar weeks across month and year boundaries', () => {
    const result = hotelReportWeek('2026-01-01', at('2026-12-06T12:00:00Z'));
    expect(result.startDate).toBe('2025-12-29'); expect(result.endDate).toBe('2026-01-04');
    expect(result.start.toISOString()).toBe('2025-12-28T18:30:00.000Z');
    expect(result.until.toISOString()).toBe('2026-01-04T18:30:00.000Z');
  });
  it.each(['2026-02-30', '2026-2-3', 'not-a-date', '2026-12-07'])('rejects invalid or future selection %s', date => {
    expect(() => hotelReportWeek(date, at('2026-12-06T12:00:00Z'))).toThrow('valid report date');
  });
  it('includes exact IST boundaries, sums cents and fills all seven days', () => {
    const data = base();
    data.payments = [payment('before', '2026-11-29T18:29:59Z', 90), payment('start', '2026-11-29T18:30:00Z', 0.1), payment('same', '2026-11-29T19:00:00Z', 0.2), payment('end', '2026-12-06T18:29:59Z', 10), payment('after', '2026-12-06T18:30:00Z', 80)];
    const report = buildHotelWeeklyReport(data, week());
    expect(report.daily).toHaveLength(7); expect(report.daily[0]!.revenue).toBe(0.3);
    expect(report.daily[6]!.revenue).toBe(10); expect(report.summary.revenue).toBe(10.3);
    expect(report.payments.map(row => row.id)).toEqual(['start', 'same', 'end']);
    expect(report.daily.reduce((sum, row) => sum + Math.round(row.revenue * 100), 0)).toBe(1030);
  });
  it('counts rooms separately from reservations, excluding cancelled and pending bookings', () => {
    const data = base(); data.bookings = [booking('a', 'CONFIRMED', 4), booking('b', 'CHECKED_OUT', 2), booking('c', 'CANCELLED', 5), booking('d', 'PENDING_PAYMENT', 3)];
    const report = buildHotelWeeklyReport(data, week());
    expect(report.summary.roomsBooked).toBe(6); expect(report.summary.reservations).toBe(2);
    expect(report.summary.cancelledReservations).toBe(1); expect(report.summary.pendingReservations).toBe(1);
    expect(report.daily[2]!.roomsBooked).toBe(6); expect(report.bookings).toHaveLength(4);
    expect(report.summary.bookingValue).toBe(1000.5); expect(report.summary.outstanding).toBe(200.2);
  });
  it('separates cash collections, expenses, refunds, billed charges and future stay dates', () => {
    const data = base(); data.bookings = [booking('advance')];
    data.payments = [payment('a', '2026-12-01T10:00:00Z', 500, 'UPI')];
    data.expenses = [{ id: 'e', title: 'Cleaning', category: 'HOUSEKEEPING', amount: 200.25, paymentMethod: 'CASH', vendorName: null, expenseDate: at('2026-12-01') }];
    data.refunds = [{ id: 'r', amount: 50.1, processedAt: at('2026-12-02T10:00:00Z'), reason: 'Refund', booking: { bookingNumber: 'older' } }];
    data.charges = [{ total: 1120, taxAmount: 120, type: 'ACCOMMODATION', createdAt: at('2026-12-03T08:00:00Z') }];
    const report = buildHotelWeeklyReport(data, week());
    expect(report.summary).toMatchObject({ revenue: 500, expenses: 200.25, refunds: 50.1, netCash: 249.65, billed: 1120, taxBilled: 120 });
    expect(report.expenseCategories).toEqual([{ name: 'HOUSEKEEPING', count: 1, amount: 200.25 }]);
    expect(report.paymentMethods).toEqual([{ name: 'UPI', count: 1, amount: 500 }]);
    expect(report.daily[1]!.expenses).toBe(200.25);
    expect(report.summary.roomsBooked).toBe(1);
  });
  it('returns genuine empty results for an empty week', () => {
    const report = buildHotelWeeklyReport(base(), week());
    expect(report.summary.revenue).toBe(0); expect(report.summary.roomsBooked).toBe(0);
    expect(report.daily.every(row => row.revenue === 0 && row.expenses === 0 && row.roomsBooked === 0)).toBe(true);
    expect(report.payments).toEqual([]);
  });
  it('rejects a foreign hotel before querying report records', async () => {
    const tx = { hotelProperty: { findFirst: jest.fn(async () => null) }, hotelBooking: { findMany: jest.fn() } };
    const service = new HotelExtranetService({ forTenant: (_id: string, run: any) => run(tx) } as any);
    await expect(service.getWeeklyReport('owner', 'foreign', '2026-01-01')).rejects.toThrow('Property not found');
    expect(tx.hotelBooking.findMany).not.toHaveBeenCalled();
  });
  it('scopes every report ledger to the selected business and property', async () => {
    const reader = () => ({ findMany: jest.fn(async () => []) });
    const tx = { hotelProperty: { findFirst: jest.fn(async () => ({ id: 'owned' })), findFirstOrThrow: jest.fn(async () => ({ id: 'owned', name: 'Owned Hotel', business: { name: 'Owner' } })) }, hotelBooking: reader(), hotelFolioPayment: reader(), hotelPropertyExpense: reader(), hotelRefund: reader(), hotelFolioCharge: reader() };
    const service = new HotelExtranetService({ forTenant: (_id: string, run: any) => run(tx) } as any);
    const report = await service.getWeeklyReport('owner', 'owned', '2026-01-01');
    expect(report.property.name).toBe('Owned Hotel'); expect(report.systemName).toBe('HeyLane');
    expect(tx.hotelProperty.findFirst).toHaveBeenCalledWith({ where: { businessId: 'owner', id: 'owned' } });
    expect(tx.hotelBooking.findMany.mock.calls[0]).toBeDefined();
    for (const model of [tx.hotelFolioPayment, tx.hotelFolioCharge]) expect((model.findMany.mock.calls as any)[0][0].where).toMatchObject({ businessId: 'owner', folio: { propertyId: 'owned' } });
    expect((tx.hotelRefund.findMany.mock.calls as any)[0][0].where).toMatchObject({ businessId: 'owner', status: 'PROCESSED', booking: { propertyId: 'owned' } });
    expect((tx.hotelPropertyExpense.findMany.mock.calls as any)[0][0].where.propertyId).toBe('owned');
  });
  it('does not expose the owner report through unrelated staff grants', () => {
    expect(staffCanCall(['hotel-dashboard', 'hotel-revenue-dashboard', 'hotel-frontdesk-bookings'], 'GET', '/business/hotel/weekly-report')).toBe(false);
    expect(staffCanCall(['hotel-dashboard'], 'GET', '/business/hotel/weekly-report/?date=2026-12-03')).toBe(false);
  });
});
