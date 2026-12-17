import 'reflect-metadata';
import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import { config } from 'dotenv';
import { PrismaClient, type Prisma } from '@prisma/client';
import { CustomerService } from '../src/modules/customer/customer.service';
import type { PrismaService } from '../src/database/prisma.service';
import type { RedisCacheService } from '../src/infrastructure/redis/redis-cache.service';

// An explicitly local audit. All dummy account/review writes are rolled back.
config({ path: '.env', quiet: true });
const url = new URL(process.env['DATABASE_URL'] ?? '');
assert(['localhost', '127.0.0.1', '[::1]'].includes(url.hostname), 'Audit requires a local database');
const prisma = new PrismaClient();
const ids = [randomUUID(), randomUUID()];
const rollback = new Error('ROLLBACK_DUMMY_REVIEW_AUDIT');

async function run(): Promise<void> {
  const existing = await prisma.branch.findFirst({ where: { deletedAt: null }, select: { businessId: true } });
  assert(existing, 'A local business is required');
  try {
    await prisma.$transaction(async tx => {
      for (const [index, id] of ids.entries()) {
        await tx.user.create({ data: { id, name: `Dummy review account ${index}`, email: `review-audit-${id}@example.test` } });
      }
      const earlier = Date.now() - 86400000;
      const branch = await tx.branch.create({ data: {
        id: randomUUID(), businessId: existing.businessId, code: `AUDIT-${randomUUID().slice(0, 12)}`,
        name: 'Dummy review audit', addressLine1: 'Dummy', city: 'Dummy', state: 'Dummy', postalCode: '000000',
        metadata: { vibeReviews: [
          { id: `vibe-${earlier}-a`, userId: ids[0], rating: 4, comment: 'Earlier A', photos: ['/uploads/vibes/dummy.png'] },
          { id: `vibe-${earlier + 1}-b`, userId: ids[1], rating: 3, comment: 'Account B' },
          { id: `vibe-${earlier + 2}-guest`, guestName: 'Dummy review account 0', rating: 5, comment: 'Guest' },
        ] },
      } });
      const db = { branch: tx.branch, user: tx.user, $transaction: (callback: (client: Prisma.TransactionClient) => Promise<unknown>) => callback(tx) };
      const service = () => new CustomerService(db as unknown as PrismaService, {} as RedisCacheService);
      const a = await service().getMyVibeReviews(ids[0]!);
      const b = await service().getMyVibeReviews(ids[1]!);
      assert.equal(a.reviews.length, 1);
      assert.equal(b.reviews.length, 1);
      assert(a.reviews.every(review => review['userId'] === ids[0]));
      assert(b.reviews.every(review => review['userId'] === ids[1]));
      assert.deepEqual(a.reviews[0]?.['photos'], ['/uploads/vibes/dummy.png']);
      await service().submitVibeReview({ branchId: branch.id, businessId: existing.businessId, guestName: 'Dummy A', rating: 3, comment: 'New A' }, ids[0]);
      // A fresh service instance reads the new review from PostgreSQL, not memory.
      const reloaded = await service().getMyVibeReviews(ids[0]!);
      assert.equal(reloaded.reviews.length, 2);
      assert.equal(reloaded.reviews[0]?.['comment'], 'New A');
      assert.equal((await service().getMyVibeReviews(ids[1]!)).reviews.length, 1);
      throw rollback;
    }, { timeout: 15000 });
  } catch (error) {
    if (error !== rollback) throw error;
  }
  assert.equal(await prisma.user.count({ where: { id: { in: ids } } }), 0);
  console.log(JSON.stringify({ localPostgresAudit: 'passed', dummyAccounts: 2, isolation: true, persistedPhotos: true, newReviewReload: true, newestFirst: true, allWritesRolledBack: true }));
}

run().catch(error => {
  console.error(JSON.stringify({ localPostgresAudit: 'failed', errorType: error?.constructor?.name }));
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
