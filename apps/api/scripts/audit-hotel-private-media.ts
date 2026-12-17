import 'reflect-metadata';
import { config } from 'dotenv';
import { PrismaClient } from '@prisma/client';
import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import { HotelPrivateMediaService } from '../src/modules/hotel/hotel-private-media.service';

config({ path: '.env', quiet: true });
assert(['localhost', '127.0.0.1', '[::1]'].includes(new URL(process.env['DATABASE_URL'] ?? '').hostname));
const db = new PrismaClient();
async function run() {
  const current = await db.propertyMediaAsset.findMany({ select: { id: true, url: true, roomId: true, property: { select: { businessId: true } } } });
  const legacy = await db.hotelPropertyMedia.findMany({ select: { id: true, key: true, property: { select: { businessId: true } } } });
  const rows = [...current, ...legacy.map(row => ({ ...row, url: row.key, roomId: null }))].filter(row => {
    try { return new URL(row.url, 'http://local.invalid').pathname.startsWith('/uploads/hotel/'); } catch { return false; }
  });
  const tenant = { forTenant: async (_id: string, work: (client: typeof db) => unknown) => work(db) };
  const service = new HotelPrivateMediaService(tenant as never);
  let readable = 0, missing = 0, foreignDenied = 0;
  for (const row of rows) {
    try { await service.file(row.property.businessId, row.id); readable++; } catch { missing++; }
    await assert.rejects(service.file(randomUUID(), row.id), /Hotel media not found/);
    foreignDenied++;
  }
  console.log(JSON.stringify({ localReadOnly: true, savedPrivateAssets: rows.length, roomPhotosOrVideos: rows.filter(row => row.roomId).length, ownedFilesReadable: readable, missingOrUnusable: missing, foreignBusinessDenied: foreignDenied }));
}
run().catch(error => { console.error(JSON.stringify({ audit: 'failed', errorType: error?.constructor?.name })); process.exitCode = 1; }).finally(() => db.$disconnect());
