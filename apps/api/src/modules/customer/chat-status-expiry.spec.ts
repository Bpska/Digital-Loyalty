jest.mock('uuid', () => ({ v7: () => '0199f04c-9b7a-7000-8000-000000000099' }));
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { CustomerService } from './customer.service';
import { deleteMediaImage, saveMediaImage } from '../../common/media-image';
import type { PrismaService } from '../../database/prisma.service';
import type { RedisCacheService } from '../../infrastructure/redis/redis-cache.service';

const ONE_PIXEL_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

describe('Lane Chat 24-hour status upload and auto-expiry cleanup', () => {
  let tmpRoot: string;

  beforeEach(() => {
    tmpRoot = join(tmpdir(), `loyal-status-test-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
    mkdirSync(tmpRoot, { recursive: true });
  });

  afterEach(() => {
    rmSync(tmpRoot, { recursive: true, force: true });
  });

  it('saves status photos strictly into uploads/statuses and safely deletes only status files', async () => {
    const url = await saveMediaImage(ONE_PIXEL_PNG, 'statuses', tmpRoot);
    expect(url).toMatch(/^\/uploads\/statuses\/[a-f\d-]+\.png$/);

    const statusFile = join(tmpRoot, url.replace(/^\/uploads\//, ''));
    expect(existsSync(statusFile)).toBe(true);

    // Non-status upload files must NEVER be deleted by status cleanup
    const branchDir = join(tmpRoot, 'branches');
    mkdirSync(branchDir, { recursive: true });
    const branchFile = join(branchDir, 'menu-highlight.png');
    writeFileSync(branchFile, 'keep-me');

    const ignored = await deleteMediaImage('/uploads/branches/menu-highlight.png', 'statuses', [tmpRoot]);
    expect(ignored).toBe(false);
    expect(existsSync(branchFile)).toBe(true);

    const deleted = await deleteMediaImage(url, 'statuses', [tmpRoot]);
    expect(deleted).toBe(true);
    expect(existsSync(statusFile)).toBe(false);
  });

  it('expires statuses after 24 hours across app feed, database metadata, and server disk', async () => {
    const statusRelUrl = await saveMediaImage(ONE_PIXEL_PNG, 'statuses', join(process.cwd(), 'uploads'));
    const diskPath = join(process.cwd(), statusRelUrl.replace(/^\//, ''));
    expect(existsSync(diskPath)).toBe(true);

    try {
      const createdAt = new Date('2026-12-08T10:00:00.000Z');
      const expiresAt = new Date(createdAt.getTime() + 24 * 60 * 60 * 1000).toISOString();
      const storedStatus = {
        id: 'status-24h-1',
        businessId: 'biz-1',
        businessName: 'Urban Salon',
        title: 'Flash Cut Offer',
        caption: 'Today only',
        mediaUrl: statusRelUrl,
        bgColor: 'from-emerald-600 to-teal-700',
        category: 'OFFER',
        createdAt: createdAt.toISOString(),
        expiresAt,
        active: true,
      };

      const branchRow: any = {
        id: 'branch-1',
        businessId: 'biz-1',
        metadata: { laneChat: { threads: [], statuses: [storedStatus], campaigns: [] } },
        business: { id: 'biz-1', name: 'Urban Salon', category: 'SALON' },
      };

      const prisma = {
        branch: {
          findFirst: jest.fn(async () => branchRow),
          findMany: jest.fn(async () => [branchRow]),
          update: jest.fn(async ({ data }: any) => {
            branchRow.metadata = data.metadata;
            return branchRow;
          }),
        },
        business: { findUnique: jest.fn(async () => ({ name: 'Urban Salon' })) },
        hotelBooking: { findMany: jest.fn(async () => []) },
      };

      const service = new CustomerService(prisma as unknown as PrismaService, {} as RedisCacheService);

      // Before 24 hours: visible in both owner overview and mobile customer feed
      jest.spyOn(Date, 'now').mockReturnValue(createdAt.getTime() + 23 * 60 * 60 * 1000);
      const beforeOverview = await service.getLaneChatOverview('biz-1');
      expect(beforeOverview.statuses).toHaveLength(1);
      expect(beforeOverview.statuses[0].mediaUrl).toBe(statusRelUrl);

      const beforeFeed = await service.getCustomerChatFeed('cust-1');
      expect(beforeFeed.statuses).toHaveLength(1);
      expect(existsSync(diskPath)).toBe(true);

      // Exactly at / after 24 hours: purged from DB, app feed, and server uploads/statuses folder
      jest.spyOn(Date, 'now').mockReturnValue(createdAt.getTime() + 24 * 60 * 60 * 1000 + 1000);
      const afterFeed = await service.getCustomerChatFeed('cust-1');
      expect(afterFeed.statuses).toHaveLength(0);
      expect(branchRow.metadata.laneChat.statuses).toHaveLength(0);
      expect(prisma.branch.update).toHaveBeenCalled();
      expect(existsSync(diskPath)).toBe(false);
    } finally {
      jest.restoreAllMocks();
      rmSync(diskPath, { force: true });
    }
  });
});
