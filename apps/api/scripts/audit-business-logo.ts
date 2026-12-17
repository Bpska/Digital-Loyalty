import 'reflect-metadata';
import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import { unlink, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { config } from 'dotenv';
import { PrismaClient } from '@prisma/client';
import { BranchesService } from '../src/modules/branches/branches.service';
import { CustomerService } from '../src/modules/customer/customer.service';
import type { PrismaService } from '../src/database/prisma.service';
import type { RedisCacheService } from '../src/infrastructure/redis/redis-cache.service';

config({ path: '.env', quiet: true });
assert(['localhost', '127.0.0.1', '[::1]'].includes(new URL(process.env['DATABASE_URL'] ?? '').hostname));
const prisma = new PrismaClient();
const businessId = randomUUID();
const branchId = randomUUID();
const rollback = new Error('ROLLBACK_DUMMY_LOGO_AUDIT');
const urls: string[] = [];
const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aX1kAAAAASUVORK5CYII=';

async function run() {
  // Check already saved local logos without changing their records/files.
  const existing = await prisma.branch.findMany({ select: { metadata: true } });
  const stored = existing.flatMap(row => {
    const meta = row.metadata as Record<string, unknown> | null;
    return typeof meta?.['logoUrl'] === 'string' && meta['logoUrl'].trim() ? [meta['logoUrl'].trim()] : [];
  });
  const existingStatuses: number[] = [];
  for (const url of stored) {
    if (!url.startsWith('/uploads/')) continue;
    const result = await fetch(`http://127.0.0.1:4000${url}`, { signal: AbortSignal.timeout(5000) });
    existingStatuses.push(result.status);
  }
  console.log(JSON.stringify({ existingSavedLogos: stored.length, localImageHttpStatuses: existingStatuses }));
  try {
    await prisma.$transaction(async tx => {
      await tx.business.create({ data: { id: businessId, slug: `dummy-logo-${businessId}`, name: 'Dummy Logo Business', category: 'SALON', status: 'ACTIVE' } });
      await tx.branch.create({ data: { id: branchId, businessId, code: 'MAIN', name: 'Dummy Logo Branch', isPrimary: true,
        addressLine1: 'Dummy', city: 'Dummy', state: 'Dummy', postalCode: '000000', phone: '+919999999999', metadata: {} } });
      const tenant = { forTenant: async (_id: string, action: (db: typeof tx) => unknown) => action(tx) };
      const editor = new BranchesService(tenant as never);
      const cache = { wrap: async () => ({ wallets: [{ businessId, businessName: 'Dummy Logo Business' }] }) };
      const customer = () => new CustomerService(tx as unknown as PrismaService, cache as unknown as RedisCacheService);
      for (let index = 0; index < 3; index++) {
        const upload = await editor.uploadMedia(businessId, png);
        urls.push(upload.url);
        const disk = await readFile(join(process.cwd(), upload.url.replace(/^\//, '')));
        const response = await fetch(`http://127.0.0.1:4000${upload.url}`, { signal: AbortSignal.timeout(5000) });
        assert.equal(response.status, 200);
        assert.match(response.headers.get('content-type') ?? '', /^image\/png/);
        assert.deepEqual(Buffer.from(await response.arrayBuffer()), disk);
        await editor.update(businessId, branchId, { metadata: { logoUrl: upload.url } });
        assert.equal((await editor.get(businessId, branchId)).metadata && ((await editor.get(businessId, branchId)).metadata as Record<string, unknown>)['logoUrl'], upload.url);
        assert.equal((await customer().nearby({ limit: 100 })).items.find(item => item.id === branchId)?.logoUrl, upload.url);
        assert.equal((await customer().getPlaceProfile(businessId, branchId)).logoUrl, upload.url);
        assert.equal((await customer().dashboard('dummy')).wallets[0]?.logoUrl, upload.url);
      }
      assert.equal(new Set(urls).size, 3);
      await tx.business.update({ where: { id: businessId }, data: { category: 'CAFE' } });
      const photo = await editor.uploadMedia(businessId, png, 'cafe-photo'); urls.push(photo.url);
      await editor.update(businessId, branchId, { metadata: { cafePhotoUrl: photo.url } });
      const cafe = (await customer().nearby({ limit: 100 })).items.find(item => item.id === branchId);
      assert.equal(cafe?.coverUrl, photo.url);
      assert.equal(cafe?.logoUrl, urls[2]);
      await tx.branch.update({ where: { id: branchId }, data: { metadata: {} } });
      assert.equal((await customer().getPlaceProfile(businessId, branchId)).logoUrl, null);
      assert.equal((await customer().dashboard('dummy')).wallets[0]?.logoUrl, null);
      throw rollback;
    }, { timeout: 25000 });
  } catch (error) { if (error !== rollback) throw error; }
  assert.equal(await prisma.business.count({ where: { id: businessId } }), 0);
  console.log(JSON.stringify({ dummyBusinessAudit: 'passed', uploadStorageAndHttpBytes: true, savedAndReopened: true,
    nearbyAndProfileAndCachedDashboard: true, replacement: true, cafePhotoSeparateFromLogo: true, emptyFallback: true, allDatabaseWritesRolledBack: true }));
}
run().catch(error => {
  console.error(JSON.stringify({ audit: 'failed', errorType: error?.constructor?.name,
    message: error instanceof assert.AssertionError ? error.message : undefined }));
  process.exitCode = 1;
}).finally(async () => {
  for (const url of urls) await unlink(join(process.cwd(), url.replace(/^\//, '')));
  await prisma.$disconnect();
});
