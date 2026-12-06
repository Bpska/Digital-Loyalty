jest.mock('uuid', () => ({ v7: () => '0199f04c-9b7a-7000-8000-000000000001' }));
import { Prisma } from '@prisma/client';
import type { TenantPrismaService } from '../../database/tenant-prisma.service';
import type { PrismaService } from '../../database/prisma.service';
import type { RedisCacheService } from '../../infrastructure/redis/redis-cache.service';
import type { SalesService } from '../sales/sales.service';
import { CustomerService } from '../customer/customer.service';
import { Phase7Service } from './phase7.service';
import { loadLoyaltyAnalytics } from './loyalty.analytics';

describe('Admin loyalty data used by customer APIs', () => {
  let program: any;
  const tx = {
    loyaltyProgram: {
      findUnique: jest.fn(async () => program),
      upsert: jest.fn(async ({ create, update }: any) => { program = program ? { ...program, ...update } : create; return program; }),
    },
  };
  const forTenant = jest.fn(async (_id, fn) => fn(tx));
  const admin = new Phase7Service({ forTenant } as unknown as TenantPrismaService, {} as SalesService);
  const prisma = {
    loyaltyWallet: { findMany: jest.fn(async () => [{ id: 'wallet', businessId: 'business-a', pointsBalance: 500 }]) },
    business: { findMany: jest.fn(async () => [{ id: 'business-a', name: 'Actual Business' }]) },
    loyaltyProgram: { findMany: jest.fn(async () => program ? [program] : []) },
    salesDocument: { findMany: jest.fn(async () => []) },
    auditLog: { findMany: jest.fn(async () => []) },
    discountApplication: { findMany: jest.fn(async () => []) },
  };
  const customer = new CustomerService(prisma as unknown as PrismaService, {} as RedisCacheService);

  beforeEach(() => { program = null; jest.clearAllMocks(); });

  it('does not create or advertise a program just by reading an empty account', async () => {
    await expect(admin.getLoyaltyProgram('business-a')).resolves.toBeNull();
    expect(tx.loyaltyProgram.upsert).not.toHaveBeenCalled();
    await expect(customer.getCustomerRewardsList('customer')).resolves.toEqual([]);
  });

  it('publishes admin rewards and removes them from customer APIs when deleted', async () => {
    await admin.configureLoyalty('business-a', { name: 'Actual Rewards', config: { rewards: [{ id: 'reward-a', title: 'Coffee', points: 100 }] } });
    const rewards = await customer.getCustomerRewardsList('customer');
    expect(rewards).toEqual([expect.objectContaining({ businessName: 'Actual Business', title: 'Coffee (100 pts)', status: 'unlocked' })]);
    expect(rewards[0]?.code).toBeUndefined();
    await admin.configureLoyalty('business-a', { config: { rewards: [] } });
    await expect(customer.getCustomerRewardsList('customer')).resolves.toEqual([]);
    expect(program.name).toBe('Actual Rewards');
    expect(forTenant).toHaveBeenCalledWith('business-a', expect.any(Function));
  });

  it('uses visits rather than point balance to unlock an admin stamp reward', async () => {
    await admin.configureLoyalty('business-a', { config: { stampCard: { enabled: true, stampsRequired: 6, reward: 'Coffee' } } });
    await expect(customer.getCustomerRewardsList('customer')).resolves.toEqual([expect.objectContaining({ status: 'locked' })]);
  });

  it('only advertises current admin coupons and rejects fabricated claims', async () => {
    await admin.configureLoyalty('business-a', { config: { coupons: [
      { id: 'active', code: 'ACTIVE', discountType: 'PERCENT', discountValue: 10, minSpend: 0, expiry: '' },
      { id: 'old', code: 'OLD', discountType: 'FIXED', discountValue: 20, minSpend: 0, expiry: '2000-01-01' },
      { id: 'paused', code: 'PAUSED', discountType: 'FIXED', discountValue: 20, minSpend: 0, status: 'PAUSED' },
    ] } });
    await expect(customer.getCustomerCoupons('customer')).resolves.toEqual({ items: [expect.objectContaining({ redemptionCode: 'ACTIVE' })] });
    await expect(customer.claimCoupon('customer', 'unknown')).rejects.toThrow('Coupon not found or expired');
  });

  it('rejects invalid configuration without writing it', async () => {
    expect(() => admin.configureLoyalty('business-a', { config: { coupons: [{ id: 'a', code: 'A', discountType: 'PERCENT', discountValue: 150, minSpend: 0 }] } })).toThrow('100');
    expect(tx.loyaltyProgram.upsert).not.toHaveBeenCalled();
  });

  it('generates a branch QR using the authenticated business and stores its verification hash', async () => {
    const branch = { findFirst: jest.fn(async () => ({ id: 'branch-a', name: 'Counter' })) };
    const auditLog = { create: jest.fn(async () => ({})) };
    let credential: any;
    const $queryRaw = jest.fn(async () => credential ? [credential] : []);
    const $executeRaw = jest.fn(async (_sql, _branch, _business, payload) => { credential = { qr_payload: payload }; return 1; });
    forTenant.mockImplementationOnce(async (_id, fn) => fn({ ...tx, branch, auditLog, $queryRaw, $executeRaw }));
    const qr = await admin.loyaltyQr('business-a', 'owner-a', 'branch-a');
    const payload = JSON.parse(qr.qrPayload);
    expect(payload).toEqual({ businessId: 'business-a', branchId: 'branch-a', token: expect.any(String) });
    expect(auditLog.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ businessId: 'business-a', actorId: 'owner-a', after: { branchId: 'branch-a' } }) }));
    expect(branch.findFirst).toHaveBeenCalledWith({ where: { id: 'branch-a', businessId: 'business-a', isActive: true, deletedAt: null } });
  });

  it('rejects a forged QR before any wallet is credited', async () => {
    const db = { branch: { findFirst: jest.fn(async () => ({ id: 'branch-a' })) }, $queryRaw: jest.fn(async () => []), loyaltyWallet: { upsert: jest.fn() } };
    const service = new CustomerService(db as any, {} as RedisCacheService);
    await expect(service.checkIn('customer', { businessId: 'business-a', branchId: 'branch-a', token: 'forged' })).rejects.toThrow('Invalid branch check-in QR code');
    expect(db.loyaltyWallet.upsert).not.toHaveBeenCalled();
  });
});

describe('Real loyalty analytics', () => {
  it('returns zero metrics without fabricated customers on an empty business', async () => {
    const db = { salesDocument: { findMany: jest.fn(async () => []) }, user: { findMany: jest.fn() } };
    const result = await loadLoyaltyAnalytics(db as any, 'business-a');
    expect(result.summary).toEqual({ totalCustomers: 0, repeatCustomers: 0, repeatCustomerRate: 0, totalVisits: 0, avgVisitsPerCustomer: 0, avgDaysBetweenVisits: 0 });
    expect(result.distribution.every((b) => b.count === 0 && b.percentage === 0)).toBe(true);
    expect(result.topLoyalCustomers).toEqual([]);
    expect(db.salesDocument.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ businessId: 'business-a', status: { in: ['FINALIZED', 'PARTIALLY_PAID', 'PAID'] } }) }));
  });

  it('calculates visits, spend and repeat rate from finalized business invoices', async () => {
    const date = new Date();
    const db = { salesDocument: { findMany: jest.fn(async () => [
      { customerId: 'a', finalizedAt: date, grandTotal: new Prisma.Decimal(100) },
      { customerId: 'a', finalizedAt: date, grandTotal: new Prisma.Decimal(200) },
      { customerId: 'b', finalizedAt: date, grandTotal: new Prisma.Decimal(300) },
    ]) }, user: { findMany: jest.fn(async () => [{ id: 'a', name: 'Member A', phone: '' }]) } };
    const result = await loadLoyaltyAnalytics(db as any, 'business-a', '7D');
    expect(result.summary).toEqual(expect.objectContaining({ totalCustomers: 2, repeatCustomers: 1, repeatCustomerRate: 50, totalVisits: 3, avgVisitsPerCustomer: 1.5 }));
    expect(result.topLoyalCustomers[0]).toEqual(expect.objectContaining({ id: 'a', name: 'Member A', totalSpend: 300, visitsCount: 2 }));
  });
});
