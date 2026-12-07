import { financeAnalytics, financeRanges } from './finance-analytics';
import { RestaurantService } from './restaurant.service';
jest.mock('uuid', () => ({ v7: () => 'test-id' }));

describe('café finance', () => {
  it('uses IST midnight, includes the last instant and excludes the next day', () => {
    const ranges = financeRanges('2026-12-04', '2026-12-04');
    const result = financeAnalytics([
      { createdAt: new Date('2026-12-03T18:29:59Z'), grandTotal: 50, channel: 'COUNTER' },
      { createdAt: new Date('2026-12-03T18:30:00Z'), grandTotal: 100.1, channel: 'COUNTER' },
      { createdAt: new Date('2026-12-04T18:29:59Z'), grandTotal: 200.2, channel: 'DINE_IN' },
      { createdAt: new Date('2026-12-04T18:30:00Z'), grandTotal: 900, channel: 'COUNTER' },
    ], ranges);
    expect(result.current.revenue).toBe(300.3);
    expect(result.current.orders).toBe(2);
    expect(result.current.averageOrderValue).toBe(150.15);
    expect(result.previous.revenue).toBe(50);
    expect(result.current.series[0]!.revenue).toBe(100.1);
    expect(result.current.series[23]!.revenue).toBe(200.2);
  });
  it('computes weighted order value and zero-fills days without orders', () => {
    const bills = [100, 100, 400].map((value, index) => ({ createdAt: new Date(`2026-12-0${index === 2 ? 2 : 1}T10:00:00Z`), grandTotal: value, channel: 'COUNTER' }));
    const result = financeAnalytics(bills, financeRanges('2026-12-01', '2026-12-03'));
    expect(result.current.averageOrderValue).toBe(200);
    expect(result.current.series.map(day => day.averageOrderValue)).toEqual([100, 400, 0]);
    expect(result.current.channels[0]!.averageOrderValue).toBe(200);
    expect(result.changes.revenue.percent).toBeNull();
    expect(result.previous.orders).toBe(0);
  });
  it('supports an independent comparison range and rejects invalid dates', () => {
    const ranges = financeRanges('2026-12-01', '2026-12-07', '2026-11-01', '2026-11-30');
    expect(ranges.current.days).toBe(7);
    expect(ranges.previous.days).toBe(30);
    for (const args of [['2026-02-30'], ['2026-12-04', '2026-12-01'], ['2026-12-01', '2026-12-02', '2026-11-01']]) expect(() => financeRanges(...args)).toThrow();
  });
  it('uses daily buckets for both periods when comparing one day with multiple days', () => {
    const result = financeAnalytics([], financeRanges('2026-12-01', '2026-12-02', '2026-11-24', '2026-11-24'));
    expect(result.current.series).toHaveLength(2);
    expect(result.previous.series).toHaveLength(1);
    expect(result.previous.series[0]!.date).toBe('2026-11-24');
  });
  it('scopes reports to the tenant and validated branch and only billed documents', async () => {
    const tx = { branch: { findFirst: jest.fn().mockResolvedValue({ id: 'branch' }) }, salesDocument: { findMany: jest.fn().mockResolvedValue([]) } };
    const db = { forTenant: jest.fn((businessId, callback) => callback(tx)) };
    const service = new RestaurantService(db as any);
    const result = await service.getFinanceAnalytics('business', 'branch', '2026-12-01', '2026-12-01');
    expect(db.forTenant).toHaveBeenCalledWith('business', expect.any(Function));
    expect(tx.branch.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ id: 'branch', businessId: 'business' }) }));
    expect(tx.salesDocument.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ businessId: 'business', branchId: 'branch', AND: expect.arrayContaining([expect.objectContaining({ OR: [ { docType: 'INVOICE', status: { in: ['FINALIZED', 'PARTIALLY_PAID', 'PAID'] } }, { docType: 'ORDER', status: 'PAID' } ] })]) }) }));
    expect(result.current.revenue).toBe(0);
    tx.branch.findFirst.mockResolvedValue(null);
    await expect(service.getFinanceAnalytics('business', 'foreign-branch')).rejects.toThrow('Active branch not found');
  });
});
