jest.mock('uuid', () => ({ v7: () => '0199f04c-9b7a-7000-8000-000000000001' }));
import 'reflect-metadata';
import { unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { BranchesService } from './branches.service';
import { BranchesController } from './branches.controller';
import { CustomerService } from '../customer/customer.service';
import { REQUIRED_PERMISSIONS } from '../../common/auth/require-permission.decorator';
import type { PrismaService } from '../../database/prisma.service';
import type { RedisCacheService } from '../../infrastructure/redis/redis-cache.service';

describe('Cafe listing photo publishing', () => {
  const business = { id: 'business-a', businessCode: 'DUMMY', name: 'Dummy Cafe', category: 'CAFE', timezone: 'Asia/Kolkata', industryPacks: [] };
  const branch = { id: 'branch-a', businessId: business.id, name: 'Main', business, city: 'Dummy', latitude: 20, longitude: 85 };
  let metadata: Record<string, any>;
  const tx = {
    branch: {
      findFirst: jest.fn(async ({ where }) => where.businessId === business.id ? { ...branch, metadata } : null),
      findMany: jest.fn(async () => [{ ...branch, metadata }]),
      update: jest.fn(async ({ data }) => { metadata = data.metadata; return { ...branch, metadata }; }),
    },
    business: { findMany: jest.fn(async () => []) },
    outboxEvent: { create: jest.fn(async () => ({})) },
  };
  const tenant = { forTenant: async (_businessId: string, action: (client: typeof tx) => unknown) => action(tx) };
  const editor = () => new BranchesService(tenant as never);
  const nearby = () => new CustomerService(tx as unknown as PrismaService, {} as RedisCacheService);
  beforeEach(() => { business.category = 'CAFE'; metadata = { coverPhotos: ['/legacy-cover.jpg'], logoUrl: '/legacy-logo.png', unrelated: true }; });

  it('persists/reopens the photo, displays it as the cafe thumbnail and replaces it without touching old images', async () => {
    await editor().update(business.id, branch.id, { metadata: { cafePhotoUrl: '/uploads/branches/first.jpg' } });
    expect((await editor().get(business.id, branch.id)).metadata).toMatchObject({ cafePhotoUrl: '/uploads/branches/first.jpg', unrelated: true, logoUrl: '/legacy-logo.png' });
    expect((await nearby().nearby({ limit: 50 })).items[0]?.coverUrl).toBe('/uploads/branches/first.jpg');
    await editor().update(business.id, branch.id, { metadata: { cafePhotoUrl: '/uploads/branches/replaced.jpg' } });
    expect((await editor().get(business.id, branch.id)).metadata).toMatchObject({ cafePhotoUrl: '/uploads/branches/replaced.jpg' });
    expect((await nearby().nearby({ limit: 50 })).items[0]?.coverUrl).toBe('/uploads/branches/replaced.jpg');
    expect(metadata.coverPhotos).toEqual(['/legacy-cover.jpg']);
  });

  it('keeps legacy cafe cover/logo data and returns null when no image is saved', async () => {
    expect((await nearby().nearby({ limit: 50 })).items[0]?.coverUrl).toBe('/legacy-cover.jpg');
    metadata = {};
    const item = (await nearby().nearby({ limit: 50 })).items[0];
    expect(item?.coverUrl).toBeNull();
    expect(item?.logoUrl).toBeNull();
  });

  it.each(['HOTEL', 'SALON', 'RESTAURANT'])('does not change %s listing media', async category => {
    business.category = category;
    metadata.cafePhotoUrl = '/cafe-only.jpg';
    expect((await nearby().nearby({ limit: 50 })).items[0]?.coverUrl).toBe('/legacy-cover.jpg');
  });

  it('keeps settings permission checks on both upload and publish and rejects another tenant branch', async () => {
    for (const method of [BranchesController.prototype.uploadMedia, BranchesController.prototype.update]) {
      expect(Reflect.getMetadata(REQUIRED_PERMISSIONS, method)).toContain('settings:manage');
    }
    await expect(editor().update('other-business', branch.id, { metadata: { cafePhotoUrl: '/wrong.jpg' } })).rejects.toThrow('Branch not found');
  });

  it('reuses strict image validation for cafe uploads', async () => {
    for (const invalid of ['not-an-image', 'data:image/png;base64,YmFk', 'data:image/svg+xml;base64,PHN2Zz4=']) {
      await expect(editor().uploadMedia(business.id, invalid, 'cafe-photo')).rejects.toThrow();
    }
    const oversized = Buffer.alloc(5 * 1024 * 1024 + 1); oversized[0] = 0xff; oversized[1] = 0xd8;
    await expect(editor().uploadMedia(business.id, `data:image/jpeg;base64,${oversized.toString('base64')}`, 'cafe-photo')).rejects.toThrow('5 MB');
  });

  it('uploads a valid photo with a new storage URL for each replacement', async () => {
    const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aX1kAAAAASUVORK5CYII=';
    const urls: string[] = [];
    try {
      urls.push((await editor().uploadMedia(business.id, png, 'cafe-photo')).url);
      urls.push((await editor().uploadMedia(business.id, png, 'cafe-photo')).url);
      expect(urls[0]).not.toBe(urls[1]);
      expect(urls.every(url => /^\/uploads\/branches\/[a-f\d-]+\.png$/.test(url))).toBe(true);
    } finally {
      for (const url of urls) await unlink(join(process.cwd(), url.replace(/^\//, '')));
    }
  });
});

