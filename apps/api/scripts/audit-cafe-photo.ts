import 'reflect-metadata';
import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import { unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { config } from 'dotenv';
import { PrismaClient } from '@prisma/client';
import { BranchesService } from '../src/modules/branches/branches.service';
import { CustomerService } from '../src/modules/customer/customer.service';
import type { PrismaService } from '../src/database/prisma.service';
import type { RedisCacheService } from '../src/infrastructure/redis/redis-cache.service';

// Local database only; dummy branches and outbox events always roll back.
config({ path: '.env', quiet: true });
assert(['localhost', '127.0.0.1', '[::1]'].includes(new URL(process.env['DATABASE_URL'] ?? '').hostname));
const prisma = new PrismaClient();
const id = randomUUID();
const rollback = new Error('ROLLBACK_CAFE_PHOTO_AUDIT');
const urls: string[] = [];
const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aX1kAAAAASUVORK5CYII=';

async function run() {
  const business = await prisma.business.findFirst({ where: { category: 'CAFE', deletedAt: null }, select: { id: true } });
  assert(business, 'A local cafe business is required');
  try {
    await prisma.$transaction(async tx => {
      await tx.branch.create({ data: {
        id, businessId: business.id, code: `PHOTO-${id.slice(0, 12)}`,
        name: 'Dummy Cafe Photo Audit', addressLine1: 'Dummy', city: 'Dummy', state: 'Dummy', postalCode: '000000',
        metadata: { coverPhotos: ['/dummy-old-cover.jpg'], logoUrl: '/dummy-logo.png' },
      } });
      const tenant = { forTenant: async (_businessId: string, action: (db: typeof tx) => unknown) => action(tx) };
      const editor = new BranchesService(tenant as never);
      const customer = () => new CustomerService(tx as unknown as PrismaService, {} as RedisCacheService);
      for (let replacement = 0; replacement < 2; replacement++) {
        const uploaded = await editor.uploadMedia(business.id, png, 'cafe-photo');
        urls.push(uploaded.url);
        await editor.update(business.id, id, { metadata: { cafePhotoUrl: uploaded.url } });
        const reloaded = await editor.get(business.id, id);
        assert.equal((reloaded.metadata as Record<string, unknown>)['cafePhotoUrl'], uploaded.url);
        const listing = (await customer().nearby({ limit: 100 })).items.find(item => item.id === id);
        assert.equal(listing?.coverUrl, uploaded.url);
        assert.equal(listing?.logoUrl, '/dummy-logo.png');
      }
      assert.notEqual(urls[0], urls[1]);
      await tx.branch.update({ where: { id }, data: { metadata: {} } });
      const empty = (await customer().nearby({ limit: 100 })).items.find(item => item.id === id);
      assert.equal(empty?.coverUrl, null);
      assert.equal(empty?.logoUrl, null);
      throw rollback;
    }, { timeout: 15000 });
  } catch (error) { if (error !== rollback) throw error; }
  assert.equal(await prisma.branch.count({ where: { id } }), 0);
  console.log(JSON.stringify({ localPostgresAudit: 'passed', upload: true, reopen: true, listingPhoto: true, replacement: true, noImage: true, allWritesRolledBack: true }));
}

run().catch(error => {
  console.error(JSON.stringify({ localPostgresAudit: 'failed', errorType: error?.constructor?.name, message: error instanceof assert.AssertionError ? error.message : undefined }));
  process.exitCode = 1;
}).finally(async () => {
  for (const url of urls) await unlink(join(process.cwd(), url.replace(/^\//, '')));
  await prisma.$disconnect();
});
