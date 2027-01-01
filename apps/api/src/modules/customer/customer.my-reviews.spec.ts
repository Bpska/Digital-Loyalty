jest.mock('uuid', () => ({ v7: () => '0199f04c-9b7a-7000-8000-000000000001' }));
import 'reflect-metadata';
import { CustomerService } from './customer.service';
import { CustomerController } from './customer.controller';
import type { PrismaService } from '../../database/prisma.service';
import type { RedisCacheService } from '../../infrastructure/redis/redis-cache.service';
import { IS_PUBLIC_ROUTE } from '../../common/auth/public.decorator';

describe('Authenticated submitted review history', () => {
  const older = { id: 'vibe-1700000000000-a', userId: 'account-a', comment: 'Earlier review', rating: 4, photos: [] };
  const newer = { id: 'new-id', createdAt: '2026-12-12T10:00:00Z', userId: 'account-a', comment: 'Newer review', rating: 5, photos: ['/uploads/vibes/a.png'] };
  const other = { id: 'vibe-1800000000000-b', userId: 'account-b', guestName: 'Same display name', comment: 'Other account', rating: 2 };
  const guest = { id: 'vibe-1900000000000-g', guestName: 'Same display name', comment: 'Guest review', rating: 5 };
  const place = { businessId: 'business-a', branchId: 'branch-a', businessName: 'Dummy Cafe' };
  const stored = [newer, other, { ...older, createdAt: new Date(1700000000000).toISOString() }, guest].map((review) => ({ ...place, ...review }));
  const reviewsBy = jest.fn();
  const service = () => {
    const instance = new CustomerService({} as PrismaService, {} as RedisCacheService);
    (instance as unknown as { laneStore: unknown }).laneStore = { reviewsBy };
    return instance;
  };

  beforeEach(() => { jest.resetAllMocks(); reviewsBy.mockImplementation(async (userId: string) => stored.filter((review) => (review as { userId?: string }).userId === userId)); });

  it('returns only each of two accounts own reviews, excluding anonymous or name-matched reviews', async () => {
    expect((await service().getMyVibeReviews('account-a')).reviews.map(r => r['id'])).toEqual(['new-id', older.id]);
    expect((await service().getMyVibeReviews('account-b')).reviews.map(r => r['id'])).toEqual([other.id]);
    expect((await service().getMyVibeReviews('account-c')).reviews).toEqual([]);
  });

  it('asks for reviews by identity only', async () => {
    await service().getMyVibeReviews('account-a');
    expect(reviewsBy).toHaveBeenCalledWith('account-a');
  });

  it('includes persisted photos, business details, and a real timestamp for legacy IDs', async () => {
    const result = await service().getMyVibeReviews('account-a');
    expect(result.reviews[0]).toMatchObject({ photos: ['/uploads/vibes/a.png'], businessName: 'Dummy Cafe', branchId: 'branch-a', rating: 5 });
    expect(result.reviews[1]?.['createdAt']).toBe(new Date(1700000000000).toISOString());
  });

  it('returns an empty history when none is stored and propagates database errors', async () => {
    reviewsBy.mockResolvedValueOnce([]);
    expect((await service().getMyVibeReviews('account-a')).reviews).toEqual([]);
    reviewsBy.mockRejectedValueOnce(new Error('Database unavailable'));
    await expect(service().getMyVibeReviews('account-a')).rejects.toThrow('Database unavailable');
  });

  it('keeps the personal GET endpoint protected and uses only the authenticated principal', async () => {
    expect(Reflect.getMetadata(IS_PUBLIC_ROUTE, CustomerController.prototype.myVibeReviews)).not.toBe(true);
    const getMyVibeReviews = jest.fn().mockResolvedValue({ reviews: [] });
    const controller = new CustomerController({ getMyVibeReviews } as unknown as CustomerService);
    await controller.myVibeReviews({ userId: 'account-a' } as never);
    expect(getMyVibeReviews).toHaveBeenCalledWith('account-a');
  });

  it('does not acknowledge an authenticated review that cannot be persisted to a real branch', async () => {
    const submit = new CustomerService({ branch: { findFirst: jest.fn().mockResolvedValue(null) }, user: { findUnique: jest.fn().mockResolvedValue(null) } } as unknown as PrismaService, {} as RedisCacheService);
    await expect(submit.submitVibeReview({ businessId: 'missing', guestName: 'Dummy', rating: 5 }, 'account-a')).rejects.toThrow('Choose a valid place');
  });
});
