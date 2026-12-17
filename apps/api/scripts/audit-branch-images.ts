import { config } from 'dotenv';
import { PrismaClient } from '@prisma/client';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { strict as assert } from 'node:assert';

config({ path: '.env', quiet: true });
assert(['localhost', '127.0.0.1', '[::1]'].includes(new URL(process.env['DATABASE_URL'] ?? '').hostname));
const db = new PrismaClient();
async function run() {
  const branches = await db.branch.findMany({ where: { deletedAt: null }, select: { metadata: true } });
  const paths = new Set<string>();
  for (const branch of branches) {
    const metadata = (branch.metadata || {}) as Record<string, unknown>;
    const values = [metadata.logoUrl, metadata.cafePhotoUrl, ...(['coverPhotos', 'highlightPhotos'].flatMap(key => Array.isArray(metadata[key]) ? metadata[key] as unknown[] : []))];
    for (const value of values) {
      if (typeof value !== 'string') continue;
      let path;
      try { path = new URL(value, 'http://local.invalid').pathname; } catch { continue; }
      if (/^\/uploads\/branches\/[A-Za-z0-9_.-]+$/.test(path)) paths.add(path);
    }
  }
  const roots = [resolve(process.cwd(), 'uploads'), resolve(process.cwd(), '..', '..', 'uploads')];
  const available = [...paths].filter(path => roots.some(root => existsSync(resolve(root, path.slice('/uploads/'.length)))));
  console.log(JSON.stringify({ localOnly: true, branchesInspected: branches.length, uniqueSavedBranchImages: paths.size, availableInApiUploadRoots: available.length, missingLocally: paths.size - available.length }));
}
run().catch(error => { console.error(JSON.stringify({ audit: 'failed', errorType: error?.constructor?.name })); process.exitCode = 1; }).finally(() => db.$disconnect());
