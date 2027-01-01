jest.mock('uuid', () => ({ v7: () => '0199f04c-9b7a-7000-8000-000000000001' }));
jest.mock('../../common/media-image');
jest.mock('../business-notifications/publish-business-notification', () => ({ publishBusinessNotification: jest.fn() }), { virtual: false });

import { saveMediaImage } from '../../common/media-image';
import type { PrismaService } from '../../database/prisma.service';
import type { RedisCacheService } from '../../infrastructure/redis/redis-cache.service';
import { CustomerService } from './customer.service';

describe('Lane Vibe photos', () => {
  it('stores the uploaded photo with the review for the selected business', async () => {
    const save = jest.mocked(saveMediaImage).mockResolvedValue('/uploads/vibes/review.png');
    const stored: Array<Record<string, unknown>> = [];
    const branch = { id: 'branch-a', businessId: 'business-a' };
    const tx = { businessNotification: { upsert: jest.fn(), create: jest.fn(), findFirst: jest.fn() }, $executeRaw: jest.fn(), $queryRaw: jest.fn(async () => []) };
    const db = {
      branch: { findFirst: jest.fn().mockResolvedValue(branch) },
      customerVibeReaction: { groupBy: jest.fn(async () => []) },
      customerVibeComment: { groupBy: jest.fn(async () => []) },
      $transaction: async (run: (client: typeof tx) => Promise<void>) => run(tx),
    };
    const service = () => {
      const instance = new CustomerService(db as unknown as PrismaService, {} as RedisCacheService);
      (instance as unknown as { laneStore: unknown }).laneStore = {
        addReview: async (_tx: unknown, _branch: unknown, review: Record<string, unknown>) => { stored.push(review); },
        reviews: async (businessId: string) => stored.filter((review) => review.businessId === businessId),
      };
      return instance;
    };

    await service().submitVibeReview({ branchId: branch.id, businessId: branch.businessId, rating: 5, comment: 'Good coffee', image: 'data:image/png;base64,example' });
    await service().submitVibeReview({ branchId: branch.id, businessId: branch.businessId, rating: 4, comment: 'Text only' });

    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledWith('data:image/png;base64,example', 'vibes');
    expect((await service().getVibeOverview(branch.businessId)).reviews).toEqual(expect.arrayContaining([
      expect.objectContaining({ businessId: branch.businessId, comment: 'Good coffee', photos: ['/uploads/vibes/review.png'] }),
      expect.objectContaining({ businessId: branch.businessId, comment: 'Text only', photos: [] }),
    ]));
    expect((await service().getVibeOverview('business-b')).reviews).toEqual([]);
  });
});
