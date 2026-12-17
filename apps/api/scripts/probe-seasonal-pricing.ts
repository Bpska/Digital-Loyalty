import 'reflect-metadata';
import { config } from 'dotenv';
import { PrismaClient } from '@prisma/client';
import { strict as assert } from 'node:assert';
import { HotelExtranetService } from '../src/modules/hotel/hotel-extranet.service';

config({ path: '.env', quiet: true });
assert(['localhost', '127.0.0.1', '[::1]'].includes(new URL(process.env['DATABASE_URL'] ?? '').hostname));
const db = new PrismaClient();
async function run() {
  console.log(JSON.stringify({ delegateAvailable: typeof db.hotelSeasonalPricingRule !== 'undefined' }));
  const columns = await db.$queryRaw`SELECT column_name FROM information_schema.columns WHERE table_schema='public' AND table_name='seasonal_pricing_rules' ORDER BY ordinal_position`;
  console.log(JSON.stringify({ seasonalColumns: columns }));
  const property = await db.hotelProperty.findFirst({ select: { id: true, businessId: true } });
  if (!property) { console.log('No local property'); return; }
  const tenant = { forTenant: async (_id: string, work: (tx: typeof db) => unknown) => work(db) };
  try {
    const rows = await new HotelExtranetService(tenant as never).getSeasonalPricing(property.businessId, property.id);
    console.log(JSON.stringify({ baseline: 'success', rows: rows.length }));
  } catch (error: any) {
    console.log(JSON.stringify({ baseline: 'failed', errorType: error.constructor.name, code: error.code, model: error.meta?.modelName, table: error.meta?.table }));
  }
}
run().catch(error => { console.error(error.constructor.name); process.exitCode = 1; }).finally(() => db.$disconnect());
