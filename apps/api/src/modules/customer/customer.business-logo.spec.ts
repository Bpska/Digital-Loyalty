jest.mock('uuid', () => ({ v7: () => '0199f04c-9b7a-7000-8000-000000000001' }));
import { CustomerService } from './customer.service';
import type { PrismaService } from '../../database/prisma.service';
import type { RedisCacheService } from '../../infrastructure/redis/redis-cache.service';

describe('Saved business logos in customer responses', () => {
  const business = { id: 'dummy-business', name: 'Dummy Business', category: 'SALON', industryPacks: [] };
  let metadata: Record<string, unknown>;
  const db = { branch: {
    findFirst: jest.fn(async () => ({ id: 'dummy-branch', businessId: business.id, business, phone: '+919999999999', metadata })),
    findMany: jest.fn(async () => [{ id: 'dummy-branch', businessId: business.id, business, metadata }]),
  } };
  // Simulate a dashboard cache hit, including its stale media payload.
  const cached = { customerName: 'Dummy', wallets: [{ businessId: business.id, businessName: business.name, logoUrl: '/old-cached.jpg' }] };
  const cache = { wrap: jest.fn(async () => cached) };
  const service = () => new CustomerService(db as unknown as PrismaService, cache as unknown as RedisCacheService);
  beforeEach(() => { metadata = { logoUrl: '/uploads/branches/existing.png' }; });

  it('returns the saved logo on profile reads and fresh reads after replacement', async () => {
    expect((await service().getPlaceProfile(business.id, 'dummy-branch')).logoUrl).toBe('/uploads/branches/existing.png');
    metadata.logoUrl = '/uploads/branches/replaced.png';
    expect((await service().getPlaceProfile(business.id, 'dummy-branch')).logoUrl).toBe('/uploads/branches/replaced.png');
  });

  it('refreshes dashboard logos even when the loyalty payload is cached', async () => {
    expect((await service().dashboard('dummy-user')).wallets[0]?.logoUrl).toBe('/uploads/branches/existing.png');
    metadata.logoUrl = '/uploads/branches/replaced.png';
    expect((await service().dashboard('dummy-user')).wallets[0]?.logoUrl).toBe('/uploads/branches/replaced.png');
    expect(cached.wallets[0]?.logoUrl).toBe('/old-cached.jpg');
    expect(db.branch.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { businessId: { in: [business.id] }, deletedAt: null, isActive: true },
      orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }, { id: 'asc' }],
    }));
  });

  it.each([undefined, '', '   ', 42])('returns no logo for unusable saved metadata: %s', async logoUrl => {
    metadata = { logoUrl };
    expect((await service().getPlaceProfile(business.id, 'dummy-branch')).logoUrl).toBeNull();
    expect((await service().dashboard('dummy-user')).wallets[0]?.logoUrl).toBeNull();
  });

  it('returns current saved branding in chat status logo slots', async () => {
    metadata.laneChat = { statuses: [{ id: 'dummy-status', createdAt: new Date().toISOString(), caption: 'Dummy' }] };
    expect((await service().getCustomerChatFeed()).statuses[0]?.businessLogo).toBe('/uploads/branches/existing.png');
    metadata.logoUrl = '/uploads/branches/replaced.png';
    expect((await service().getCustomerChatFeed()).statuses[0]?.businessLogo).toBe('/uploads/branches/replaced.png');
  });
});
