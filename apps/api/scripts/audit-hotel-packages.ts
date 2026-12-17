import 'reflect-metadata';
import { config } from 'dotenv';
import { Prisma, PrismaClient } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { strict as assert } from 'node:assert';
import { HotelExtranetService } from '../src/modules/hotel/hotel-extranet.service';

config({ path: '.env', quiet: true });
assert(['localhost', '127.0.0.1', '[::1]'].includes(new URL(process.env['DATABASE_URL'] ?? '').hostname));
const db = new PrismaClient();
const businessId = randomUUID(), rollback = new Error('ROLLBACK_PACKAGES_AUDIT');
async function run() {
  const sql = await readFile('prisma/migrations/20261212000300_hotel_packages/migration.sql', 'utf8');
  const statements = sql.split(';').map(part => part.trim()).filter(Boolean);
  let missingTableCode = '';
  try {
    await db.$transaction(async tx => {
      await tx.$executeRawUnsafe("SET LOCAL lock_timeout = '2s'");
      await tx.business.create({ data: { id: businessId, slug: `qa07-${businessId}`, name: 'Dummy Packages Business', category: 'HOTEL', status: 'ACTIVE' } });
      const properties: string[] = [];
      for (let i = 0; i < 3; i++) {
        const id = randomUUID(); properties.push(id);
        await tx.hotelProperty.create({ data: { id, businessId, slug: `qa07-${id}`, name: `Dummy ${id}`, addressLine1: 'Dummy', city: 'Dummy', state: 'Dummy', postalCode: '000000', createdAt: new Date(`2026-01-0${i + 1}`) } });
      }
      const tenant = { forTenant: async (_id: string, work: (client: typeof tx) => unknown) => work(tx) };
      const service = new HotelExtranetService(tenant as never);

      const temporaryName = `qa07_${randomUUID().replaceAll('-', '')}`;
      await tx.$executeRawUnsafe('SAVEPOINT qa07_missing_table');
      await tx.$executeRawUnsafe(`ALTER TABLE public.hotel_packages RENAME TO "${temporaryName}"`);
      try { await service.getPackages(businessId, properties[0]); }
      catch (error: any) { missingTableCode = error.code; }
      await tx.$executeRawUnsafe('ROLLBACK TO SAVEPOINT qa07_missing_table');
      assert.equal(missingTableCode, 'P2021');

      const first = await service.createPackage(businessId, properties[0], { name: 'Dummy two-night stay', price: 4200, durationNights: 2 });
      const second = await service.createPackage(businessId, properties[0], { name: 'Dummy breakfast stay', price: 3200, includedServices: ['Breakfast'] });
      await service.createPackage(businessId, properties[2], { name: 'Dummy alternate property stay', price: 5000, durationNights: 3 });
      for (const index of [0, 1, 2, 0]) {
        const packages = await service.getPackages(businessId, properties[index]);
        assert.equal(packages.length, index === 0 ? 2 : index === 1 ? 0 : 1);
        assert(packages.every(pkg => pkg.propertyId === properties[index] && pkg.description === null && pkg.validFrom === null && pkg.validTo === null));
      }
      const saved = (await service.getPackages(businessId, properties[0])).find(pkg => pkg.id === first.id)!;
      assert.equal(Number(saved.price), 4200); assert.equal(saved.durationNights, 2);
      for (const value of [Prisma.JsonNull, { legacy: true }, ['Breakfast', { legacy: true }]]) {
        await tx.hotelPackage.update({ where: { id: second.id }, data: { includedServices: value } });
        const pkg = (await service.getPackages(businessId, properties[0])).find(item => item.id === second.id)!;
        assert.deepEqual(pkg.includedServices, Array.isArray(value) ? ['Breakfast'] : []);
      }
      assert((await service.getPackages(businessId)).every(pkg => pkg.propertyId === properties[0]));
      await assert.rejects(service.getPackages(randomUUID(), properties[0]), /Property not found/);
      await assert.rejects(service.togglePackage(randomUUID(), first.id, false), /Package not found/);
      await assert.rejects(service.deletePackage(randomUUID(), first.id), /Package not found/);

      for (const legacy of [false, true]) {
        const schema = `qa07_${randomUUID().replaceAll('-', '')}`;
        assert(/^qa07_[a-f0-9]+$/.test(schema));
        await tx.$executeRawUnsafe(`CREATE SCHEMA "${schema}"`);
        await tx.$executeRawUnsafe(`SET LOCAL search_path TO "${schema}"`);
        await tx.$executeRawUnsafe('CREATE TABLE hotel_properties (id UUID PRIMARY KEY)');
        const propertyId = randomUUID(), packageId = randomUUID();
        await tx.$executeRawUnsafe('INSERT INTO hotel_properties(id) VALUES ($1::uuid)', propertyId);
        if (legacy) {
          const oldCreate = statements[0]!.replace(/^\s*"(?:description|room_type_id|included_services|valid_from|valid_to)"[^\n]*,\n/gm, '');
          await tx.$executeRawUnsafe(oldCreate);
          await tx.$executeRawUnsafe("INSERT INTO hotel_packages(id,property_id,name,price,updated_at) VALUES ($1::uuid,$2::uuid,'Preserved legacy package',4200,CURRENT_TIMESTAMP)", packageId, propertyId);
        }
        for (let repeat = 0; repeat < 2; repeat++) for (const statement of statements) await tx.$executeRawUnsafe(statement);
        const columns = await tx.$queryRawUnsafe<Array<{ column_name: string }>>('SELECT column_name FROM information_schema.columns WHERE table_schema=$1 AND table_name=\'hotel_packages\'', schema);
        for (const name of ['description', 'room_type_id', 'included_services', 'valid_from', 'valid_to']) assert(columns.some(column => column.column_name === name));
        if (legacy) {
          const result = await tx.$queryRawUnsafe<Array<{ name: string; price: Prisma.Decimal; description: string | null; included_services: unknown }>>('SELECT name,price,description,included_services FROM hotel_packages WHERE id=$1::uuid', packageId);
          assert.equal(result[0]?.name, 'Preserved legacy package'); assert.equal(Number(result[0]?.price), 4200);
          assert.equal(result[0]?.description, null); assert.deepEqual(result[0]?.included_services, []);
        }
      }
      throw rollback;
    }, { timeout: 30000 });
  } catch (error) { if (error !== rollback) throw error; }
  assert.equal(await db.business.count({ where: { id: businessId } }), 0);
  console.log(JSON.stringify({ audit: 'passed', missingTableReproduced: missingTableCode, cleanAndLegacyMigration: true, migrationRepeatSafe: true, existingDataPreserved: true, savedAndEmptyProperties: true, optionalFieldsSafe: true, workspaceIsolation: true, propertySwitching: true, allWritesRolledBack: true }));
}
run().catch(error => { console.error(JSON.stringify({ audit: 'failed', errorType: error?.constructor?.name, code: error?.code })); process.exitCode = 1; }).finally(() => db.$disconnect());
