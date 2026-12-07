import { dashboardDateRange, indiaDayKey, indiaHour } from './dashboard-date';
import { RestaurantService } from './restaurant.service';
jest.mock('uuid', () => ({ v7: () => 'test-id' }));

describe('dashboard date boundaries', () => {
  it('uses India midnight boundaries independently of server timezone', () => {
    const range = dashboardDateRange('2026-12-02');
    expect(range.start.toISOString()).toBe('2026-12-01T18:30:00.000Z');
    expect(range.end.toISOString()).toBe('2026-12-02T18:30:00.000Z');
    expect(indiaDayKey(new Date('2026-12-01T20:00:00Z'))).toBe('2026-12-02');
    expect(indiaHour(new Date('2026-12-01T20:00:00Z'))).toBe(1);
  });
  it('rejects impossible or malformed dates', () => {
    for (const date of ['2026-02-30', '2026-13-01', 'not-a-date']) expect(() => dashboardDateRange(date)).toThrow('valid dashboard date');
  });
});

describe('cafe dashboard selected-date analytics', () => {
  const documents = [
    { id: 'first', createdAt: new Date('2026-12-01T20:00:00Z'), grandTotal: 100 },
    { id: 'last-minute', createdAt: new Date('2026-12-02T18:29:59Z'), grandTotal: 200 },
    { id: 'next-day', createdAt: new Date('2026-12-02T18:30:00Z'), grandTotal: 400 },
  ].map(doc => ({ ...doc, lines: [], status: 'PAID', docNo: doc.id }));
  const findMany = jest.fn(async (args: any) => documents.filter(doc => doc.createdAt < args.where.createdAt.lt));
  const tx: any = Object.fromEntries(['diningTable', 'tableSession', 'item', 'itemCategory', 'loyaltyWallet', 'kitchenOrderTicket', 'purchaseOrder', 'supplierPayment', 'stockLedger'].map(key => [key, { findMany: async () => [] }]));
  tx.business = { findUnique: async () => ({ id: 'business', name: 'Cafe', category: 'CAFE' }) };
  tx.branch = { findFirst: async () => ({ id: 'branch', name: 'Branch' }) };
  tx.salesDocument = { findMany };
  const service = new RestaurantService({ forTenant: (_id: string, fn: any) => fn(tx) } as any);
  it('isolates the selected day and does not include the next midnight', async () => {
    const result = await service.getDashboardAnalytics('business', 'branch', '2026-12-02');
    expect(result.kpis.todaySales).toBe(300);
    expect(result.kpis.todayOrders).toBe(2);
    expect(result.recentOrders.map(row => row.id)).toEqual(['first', 'last-minute']);
    expect(findMany.mock.calls.at(-1)![0].take).toBeUndefined();
  });
  it('updates when another day is chosen and keeps empty days empty', async () => {
    expect((await service.getDashboardAnalytics('business', 'branch', '2026-12-03')).kpis.todaySales).toBe(400);
    const empty = await service.getDashboardAnalytics('business', 'branch', '2026-12-04');
    expect(empty.kpis.todaySales).toBe(0);
    expect(empty.recentOrders).toHaveLength(0);
    expect(empty.kpis.allTimeSales).toBe(700);
    const all = await service.getDashboardAnalytics('business', 'branch', '2026-12-04', 'allTime');
    expect(all.recentOrders).toHaveLength(3);
  });
});
