jest.mock('uuid', () => ({ v7: () => '0199f04c-9b7a-7000-8000-000000000001' }));
jest.mock('../../common/media-image');

import { saveMediaImage } from '../../common/media-image';
import type { PrismaService } from '../../database/prisma.service';
import type { RedisCacheService } from '../../infrastructure/redis/redis-cache.service';
import { CustomerService } from './customer.service';

describe('Lane Vibe photos', () => {
  it('stores the uploaded photo with the review for the selected business', async () => {
    const save = jest.mocked(saveMediaImage).mockResolvedValue('/uploads/vibes/review.png');
    let metadata: Record<string, unknown> = {};
    const branch = { id: 'branch-a', businessId: 'business-a' };
    const prisma = {
      branch: {
        findFirst: jest.fn().mockResolvedValue(branch),
        findMany: jest.fn(async ({ where }: { where: { businessId: string } }) =>
          where.businessId === branch.businessId ? [{ ...branch, metadata }] : []),
        update: jest.fn(async ({ data }: { data: { metadata: Record<string, unknown> } }) => {
          metadata = data.metadata;
        }),
      },
      $queryRaw: jest.fn(async () => [{ metadata }]),
    };
    const db = {
      ...prisma,
      $transaction: async (run: (tx: typeof prisma) => Promise<void>) => run(prisma),
    };
    const service = () => new CustomerService(db as unknown as PrismaService, {} as RedisCacheService);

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
