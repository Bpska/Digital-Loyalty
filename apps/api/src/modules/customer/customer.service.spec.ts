jest.mock('uuid', () => ({ v7: () => '0199f04c-9b7a-7000-8000-000000000001' }));
import type { PrismaService } from '../../database/prisma.service';
import type { RedisCacheService } from '../../infrastructure/redis/redis-cache.service';
import { CustomerService } from './customer.service';

describe('CustomerService mobile query isolation', () => {
  const walletFindMany = jest.fn();
  const transactionFindMany = jest.fn();
  const businessFindMany = jest.fn();
  const orderFindFirst = jest.fn();
  const prisma = {
    loyaltyWallet: { findMany: walletFindMany },
    loyaltyTransaction: { findMany: transactionFindMany },
    business: { findMany: businessFindMany },
    salesDocument: { findFirst: orderFindFirst },
  } as unknown as PrismaService;
  const cache = {
    wrap: jest.fn((_key: string, _ttl: number, fetcher: () => unknown) => fetcher()),
  } as unknown as RedisCacheService;
  const service = new CustomerService(prisma, cache);

  beforeEach(() => jest.clearAllMocks());

  it('scopes loyalty history to both authenticated customer and requested business', async () => {
    walletFindMany.mockResolvedValue([{ id: 'wallet-1', businessId: '10000000-0000-4000-8000-000000000001' }]);
    transactionFindMany.mockResolvedValue([]);

    await service.loyaltyHistory('20000000-0000-4000-8000-000000000002', {
      business: '10000000-0000-4000-8000-000000000001', limit: 25,
    });

    expect(walletFindMany).toHaveBeenCalledWith(expect.objectContaining({
      where: {
        customerId: '20000000-0000-4000-8000-000000000002',
        businessId: '10000000-0000-4000-8000-000000000001',
      },
    }));
    expect(transactionFindMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { walletId: { in: ['wallet-1'] } }, take: 26,
    }));
  });

  it('does not query transactions when the customer owns no matching wallet', async () => {
    walletFindMany.mockResolvedValue([]);
    await expect(service.loyaltyHistory('customer-b', { limit: 50 })).resolves.toEqual({ items: [], nextCursor: null });
    expect(transactionFindMany).not.toHaveBeenCalled();
  });

  it('authorizes an order snapshot by the authenticated creator', async () => {
    orderFindFirst.mockResolvedValue({
      id: 'order-1', docNo: 'ORD-1', status: 'OPEN', version: 2,
      subtotal: { toJSON: () => '100.00' },
      grandTotal: { minus: () => '5.00', toJSON: () => '105.00' },
      diningTableId: null, createdAt: new Date('2026-10-16T00:00:00Z'), lines: [],
    });
    await service.order('customer-a', 'order-1');
    expect(orderFindFirst).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 'order-1', createdBy: 'customer-a', docType: 'ORDER' },
    }));
  });
});
