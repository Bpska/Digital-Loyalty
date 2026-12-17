import 'reflect-metadata';
import { config } from 'dotenv';
import { PrismaClient } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { strict as assert } from 'node:assert';
import { HotelExtranetService } from '../src/modules/hotel/hotel-extranet.service';

config({ path: '.env', quiet: true });
assert(['localhost', '127.0.0.1', '[::1]'].includes(new URL(process.env['DATABASE_URL'] ?? '').hostname));
const db = new PrismaClient();
const businessId = randomUUID(), rollback = new Error('ROLLBACK_SEASONAL_AUDIT');
async function run() {
  const sql = await readFile('prisma/migrations/20261212000200_hotel_seasonal_pricing/migration.sql', 'utf8');
  const statements = sql.split(';').map(part => part.trim()).filter(Boolean);
  let missingTableCode = '';
  try {
    await db.$transaction(async tx => {
      await tx.$executeRawUnsafe("SET LOCAL lock_timeout = '2s'");
      await tx.business.create({ data: { id: businessId, slug: `qa06-${businessId}`, name: 'Dummy Seasonal Business', category: 'HOTEL', status: 'ACTIVE' } });
      const properties: string[] = [];
      for (let i = 0; i < 3; i++) {
        const id = randomUUID(); properties.push(id);
        await tx.hotelProperty.create({ data: { id, businessId, slug: `qa06-${id}`, name: `Dummy ${id}`, addressLine1: 'Dummy', city: 'Dummy', state: 'Dummy', postalCode: '000000', createdAt: new Date(`2026-01-0${i + 1}`) } });
      }
      const tenant = { forTenant: async (_id: string, work: (client: typeof tx) => unknown) => work(tx) };
      const service = new HotelExtranetService(tenant as never);

      // Reproduce the missing-deployment-table error without permanently changing
      // any local table. Release the rename/error with a savepoint rollback.
      const temporaryName = `qa06_${randomUUID().replaceAll('-', '')}`;
      await tx.$executeRawUnsafe('SAVEPOINT qa06_missing_table');
      await tx.$executeRawUnsafe(`ALTER TABLE public.seasonal_pricing_rules RENAME TO "${temporaryName}"`);
      try { await service.getSeasonalPricing(businessId, properties[0]); }
      catch (error: any) { missingTableCode = error.code; }
      await tx.$executeRawUnsafe('ROLLBACK TO SAVEPOINT qa06_missing_table');
      assert.equal(missingTableCode, 'P2021');

      const categoryId = randomUUID();
      await tx.hotelRoomType.create({ data: { id: categoryId, propertyId: properties[0]!, name: 'Dummy Deluxe', bedType: 'KING', maxAdults: 2, maxOccupancy: 2, description: '<!--PRICING_CONFIG:null-->' } });
      const stay = { startDate: '2030-12-01', endDate: '2030-12-10', adjustmentValue: 4200 };
      await service.createSeasonalPricing(businessId, properties[0], { ...stay, name: 'Dummy all categories', adjustmentType: 'FIXED_PRICE' });
      await service.createSeasonalPricing(businessId, properties[0], { ...stay, name: 'Dummy category price', roomTypeId: categoryId, adjustmentValue: 15 });
      await service.createSeasonalPricing(businessId, properties[2], { ...stay, name: 'Dummy alternate hotel price' });
      for (const index of [0, 1, 2, 0]) {
        const rules = await service.getSeasonalPricing(businessId, properties[index]);
        assert.equal(rules.length, index === 0 ? 2 : index === 1 ? 0 : 1);
        assert(rules.every(rule => rule.propertyId === properties[index] && rule.categoryBaseRate === 0));
        assert(rules.every(rule => rule.description === null));
      }
      assert((await service.getSeasonalPricing(businessId)).every(rule => rule.propertyId === properties[0]));
      await assert.rejects(service.getSeasonalPricing(randomUUID(), properties[0]), /Property not found/);
      const own = (await service.getSeasonalPricing(businessId, properties[0]))[0]!;
      await assert.rejects(service.toggleSeasonalPricing(randomUUID(), own.id, false), /Rule not found/);
      await assert.rejects(service.deleteSeasonalPricing(randomUUID(), own.id), /Rule not found/);

      // Validate the actual migration on clean and legacy-shaped scratch schemas.
      // All schema names are generated locally, and every DDL write is rolled back.
      for (const legacy of [false, true]) {
        const schema = `qa06_${randomUUID().replaceAll('-', '')}`;
        assert(/^qa06_[a-f0-9]+$/.test(schema));
        await tx.$executeRawUnsafe(`CREATE SCHEMA "${schema}"`);
        await tx.$executeRawUnsafe(`SET LOCAL search_path TO "${schema}"`);
        await tx.$executeRawUnsafe('CREATE TABLE hotel_properties (id UUID PRIMARY KEY)');
        const propertyId = randomUUID(), ruleId = randomUUID();
        await tx.$executeRawUnsafe('INSERT INTO hotel_properties(id) VALUES ($1::uuid)', propertyId);
        if (legacy) {
          const oldCreate = statements[0]!.replace('  "description" TEXT,\n', '').replace('  "room_type_id" UUID,\n', '');
          await tx.$executeRawUnsafe(oldCreate);
          await tx.$executeRawUnsafe("INSERT INTO seasonal_pricing_rules(id,property_id,name,start_date,end_date,adjustment_value,updated_at) VALUES ($1::uuid,$2::uuid,'Preserved legacy rule','2030-01-01','2030-01-02',1200,CURRENT_TIMESTAMP)", ruleId, propertyId);
        }
        for (let repeat = 0; repeat < 2; repeat++) for (const statement of statements) await tx.$executeRawUnsafe(statement);
        const columns = await tx.$queryRawUnsafe<Array<{ column_name: string }>>('SELECT column_name FROM information_schema.columns WHERE table_schema=$1 AND table_name=\'seasonal_pricing_rules\'', schema);
        assert(columns.some(column => column.column_name === 'description'));
        assert(columns.some(column => column.column_name === 'room_type_id'));
        if (legacy) {
          const saved = await tx.$queryRawUnsafe<Array<{ name: string; description: string | null; room_type_id: string | null }>>('SELECT name,description,room_type_id FROM seasonal_pricing_rules WHERE id=$1::uuid', ruleId);
          assert.deepEqual(saved[0], { name: 'Preserved legacy rule', description: null, room_type_id: null });
        }
      }
      throw rollback;
    }, { timeout: 30000 });
  } catch (error) { if (error !== rollback) throw error; }
  assert.equal(await db.business.count({ where: { id: businessId } }), 0);
  console.log(JSON.stringify({ audit: 'passed', missingTableReproduced: missingTableCode, cleanAndLegacyMigration: true, migrationRepeatSafe: true, savedAndEmptyProperties: true, optionalFieldsSafe: true, workspaceIsolation: true, propertySwitching: true, allWritesRolledBack: true }));
}
run().catch(error => { console.error(JSON.stringify({ audit: 'failed', errorType: error?.constructor?.name, code: error?.code })); process.exitCode = 1; }).finally(() => db.$disconnect());
