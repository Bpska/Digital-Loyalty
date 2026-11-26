import { HttpStatus } from '@nestjs/common';
import { DomainException } from '../../common/errors/domain.exception';
import { ProductSwitchService, switchCacheKey, SWITCH_CACHE_TTL_SECONDS } from './product-switch.service';

describe('ProductSwitchService', () => {
  const bizId = '11111111-1111-4111-8111-111111111111';
  const prodId = '22222222-2222-4222-8222-222222222222';
  const altId = '33333333-3333-4333-8333-333333333333';
  const actorId = '44444444-4444-4444-8444-444444444444';

  const makeMocks = () => {
    const tx = {
      item: {
        findFirst: jest.fn(),
        findMany: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
      },
      productSwitchAlternative: {
        deleteMany: jest.fn(),
        createMany: jest.fn(),
      },
      auditLog: {
        create: jest.fn(),
      },
    };
    const prisma = {
      item: {
        findFirst: jest.fn(),
        findUnique: jest.fn(),
        findMany: jest.fn(),
        count: jest.fn(),
        update: jest.fn(),
      },
      business: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      auditLog: {
        create: jest.fn(),
      },
    };
    const tenantDb = {
      forTenant: jest.fn((_bId: string, fn: (t: typeof tx) => unknown) => fn(tx)),
    };
    const cache = {
      get: jest.fn().mockResolvedValue(null),
      set: jest.fn().mockResolvedValue(undefined),
      del: jest.fn().mockResolvedValue(undefined),
    };
    const service = new ProductSwitchService(prisma as any, tenantDb as any, cache as any);
    return { service, prisma, tx, cache };
  };

  it('returns cached response when present in Redis', async () => {
    const { service, prisma, cache } = makeMocks();
    const cached = { product: { id: prodId }, switchStory: { headline: 'TO BETTER', cons: ['a', 'b'], pros: ['c', 'd'] }, alternatives: [] };
    cache.get.mockResolvedValueOnce(cached);

    const res = await service.getProductSwitch(prodId);
    expect(res).toEqual(cached);
    expect(prisma.item.findFirst).not.toHaveBeenCalled();
  });

  it('returns switchStory: null when product is not approved or not eligible, and caches for 300s', async () => {
    const { service, prisma, cache } = makeMocks();
    prisma.item.findFirst.mockResolvedValueOnce({
      id: prodId,
      businessId: bizId,
      categoryId: null,
      name: 'Oat Latte',
      mrp: 180,
      isSwitchEligible: true,
      switchApproved: false,
      switchHeadline: 'TO CLEAN ENERGY',
      switchCons: ['Refined sugar', 'Syrups'],
      switchPros: ['Real oats', 'Zero refined sugar'],
      business: { id: bizId, name: 'Test Cafe', category: 'CAFE' },
      category: { id: 'c1', name: 'Coffee' },
      baseUnit: { id: 'u1', code: 'CUP', name: 'Cup' },
      variants: [{ id: 'v1', attributes: { menu: { image: '/uploads/latte.jpg', sellingPrice: '160' } }, prices: [] }],
      switchAlternatives: [],
    });

    const res = await service.getProductSwitch(prodId);
    expect(res.switchStory).toBeNull();
    expect(res.alternatives).toEqual([]);
    expect(cache.set).toHaveBeenCalledWith(switchCacheKey(prodId), res, SWITCH_CACHE_TTL_SECONDS);
  });

  it('returns approved switchStory and active alternatives', async () => {
    const { service, prisma } = makeMocks();
    prisma.item.findFirst.mockResolvedValueOnce({
      id: prodId,
      businessId: bizId,
      categoryId: 'cat-1',
      name: 'Millet Cookies',
      mrp: 150,
      isSwitchEligible: true,
      switchApproved: true,
      switchHeadline: 'TO HEALTHIER MUNCHIES',
      switchCons: ['Maida', 'Palm oil'],
      switchPros: ['100% Ragi', 'Cold-pressed coconut oil'],
      business: { id: bizId, name: 'Test Cafe', category: 'CAFE' },
      category: { id: 'cat-1', name: 'Bakery' },
      baseUnit: { id: 'u1', code: 'PKT', name: 'Pack' },
      variants: [{ id: 'v1', attributes: { menu: { image: '/uploads/a.jpg', sellingPrice: '120' } }, prices: [] }],
      switchAlternatives: [
        {
          sortOrder: 0,
          alternativeProduct: {
            id: altId,
            name: 'Oats Granola',
            isActive: true,
            mrp: 200,
            baseUnit: { code: 'PKT', name: 'Pack' },
            variants: [{ attributes: { menu: { image: '/uploads/b.jpg', sellingPrice: '180' } }, prices: [] }],
          },
        },
      ],
    });

    const res = await service.getProductSwitch(prodId);
    expect(res.switchStory).toEqual({
      headline: 'TO HEALTHIER MUNCHIES',
      cons: ['Maida', 'Palm oil'],
      pros: ['100% Ragi', 'Cold-pressed coconut oil'],
    });
    expect(res.alternatives).toHaveLength(1);
    expect((res.alternatives as Array<{ id: string }>)[0]?.id).toBe(altId);
  });

  it('validates 2-5 cons/pros and self-exclusion in updateProductSwitch', async () => {
    const { service } = makeMocks();
    await expect(
      service.updateProductSwitch(bizId, actorId, 'req-1', prodId, {
        enabled: true,
        headline: 'Test',
        cons: ['Only one'],
        pros: ['P1', 'P2'],
      }),
    ).rejects.toBeInstanceOf(DomainException);

    await expect(
      service.updateProductSwitch(bizId, actorId, 'req-2', prodId, {
        enabled: true,
        headline: 'Test',
        cons: ['C1', 'C2'],
        pros: ['P1', 'P2'],
        alternativeProductIds: [prodId],
      }),
    ).rejects.toMatchObject({ status: HttpStatus.BAD_REQUEST });
  });

  it('sets switchApproved=false for normal business and true for auto-approve business, invalidating cache', async () => {
    const { service, tx, cache } = makeMocks();
    tx.item.findFirst.mockResolvedValue({
      id: prodId,
      businessId: bizId,
      isSwitchEligible: false,
      switchApproved: false,
      switchHeadline: null,
      business: { switchAutoApprove: false },
    });
    tx.item.findMany.mockResolvedValue([{ id: altId }]);
    tx.item.update.mockResolvedValue({
      id: prodId,
      isSwitchEligible: true,
      switchApproved: false,
      switchHeadline: 'TO CLEAN',
    });

    const reviewRes = await service.updateProductSwitch(bizId, actorId, 'req-3', prodId, {
      enabled: true,
      headline: 'TO CLEAN',
      cons: ['C1', 'C2'],
      pros: ['P1', 'P2'],
      alternativeProductIds: [altId],
    });
    expect(reviewRes.status).toBe('IN_REVIEW');
    expect(reviewRes.approved).toBe(false);
    expect(cache.del).toHaveBeenCalledWith(switchCacheKey(prodId));

    tx.item.findFirst.mockResolvedValueOnce({
      id: prodId,
      businessId: bizId,
      isSwitchEligible: false,
      switchApproved: false,
      switchHeadline: null,
      business: { switchAutoApprove: true },
    });
    tx.item.update.mockResolvedValueOnce({
      id: prodId,
      isSwitchEligible: true,
      switchApproved: true,
      switchHeadline: 'TO CLEAN',
    });

    const autoRes = await service.updateProductSwitch(bizId, actorId, 'req-4', prodId, {
      enabled: true,
      headline: 'TO CLEAN',
      cons: ['C1', 'C2'],
      pros: ['P1', 'P2'],
      alternativeProductIds: [altId],
    });
    expect(autoRes.status).toBe('LIVE');
    expect(autoRes.approved).toBe(true);
  });

  it('bulkSwitchTemplate sets copy and requires moderation, and super admin approve/reject invalidates cache', async () => {
    const { service, tx, prisma, cache } = makeMocks();
    tx.item.findMany.mockResolvedValue([{ id: prodId }, { id: altId }]);
    const bulkRes = await service.bulkSwitchTemplate(bizId, actorId, 'req-5', {
      productIds: [prodId, altId],
      headline: 'TO REAL FOOD',
      cons: ['Preservatives', 'Artificial flavours'],
      pros: ['Fresh ingredients', 'Locally roasted'],
    });
    expect(bulkRes.updatedCount).toBe(2);
    expect(bulkRes.switchApproved).toBe(false);
    expect(cache.del).toHaveBeenCalledWith(switchCacheKey(prodId));
    expect(cache.del).toHaveBeenCalledWith(switchCacheKey(altId));

    prisma.item.findUnique.mockResolvedValue({ id: prodId, businessId: bizId });
    prisma.item.update.mockResolvedValue({ id: prodId, switchApproved: true });
    const appRes = await service.approve(actorId, 'req-6', prodId);
    expect(appRes.approved).toBe(true);
    expect(cache.del).toHaveBeenCalledWith(switchCacheKey(prodId));

    prisma.item.update.mockResolvedValue({ id: prodId, switchApproved: false });
    const rejRes = await service.reject(actorId, 'req-7', prodId, 'Need clearer claim');
    expect(rejRes.approved).toBe(false);
    expect(rejRes.reason).toBe('Need clearer claim');
  });
});
