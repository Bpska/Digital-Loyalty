import 'reflect-metadata';
import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import { config } from 'dotenv';
import { PrismaClient } from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import { validateOrReject } from 'class-validator';
import { SaveHotelCategorySetupDto } from '../src/modules/hotel/dto/room-setup.dto';
import { HotelService } from '../src/modules/hotel/hotel.service';

config({ path: '.env', quiet: true });
assert(['localhost', '127.0.0.1', '[::1]'].includes(new URL(process.env['DATABASE_URL'] ?? '').hostname));
const db = new PrismaClient();
const businessId = randomUUID();
const rollback = new Error('ROLLBACK_CUSTOM_BED_AUDIT');
async function run() {
  const stored = await db.$queryRaw<Array<{ total: bigint; custom: bigint }>>`SELECT count(*) AS total, count(*) FILTER (WHERE bed_type NOT IN ('KING','QUEEN','TWIN','SINGLE','DOUBLE')) AS custom FROM hotel_room_types`;
  console.log(JSON.stringify({ storedCategories: Number(stored[0]?.total ?? 0), nonPresetBedTypes: Number(stored[0]?.custom ?? 0) }));
  try {
    await db.$transaction(async tx => {
      const actorId = randomUUID(), propertyId = randomUUID();
      await tx.user.create({ data: { id: actorId, name: 'Dummy Bed Owner', email: `${actorId}@example.invalid` } });
      await tx.business.create({ data: { id: businessId, slug: `bed-audit-${businessId}`, name: 'Dummy Bed Business', category: 'HOTEL', status: 'ACTIVE' } });
      await tx.hotelProperty.create({ data: { id: propertyId, businessId, slug: `bed-${propertyId}`, name: `Dummy Bed Hotel ${propertyId}`, addressLine1: 'Dummy', city: 'Dummy', state: 'Dummy', postalCode: '000000', status: 'LIVE' } });
      const tenant = { forTenant: async (_id: string, work: (client: typeof tx) => unknown) => work(tx) };
      const service = new HotelService(tenant as never);
      const body = (bedType: string, roomTypeId?: string) => plainToInstance(SaveHotelCategorySetupDto, {
        roomTypeId, details: { name: 'Dummy Category', bedType, maxAdults: 2, maxOccupancy: 2, baseOccupancy: 2 }, media: [],
      });
      const create = body('  Bunk Bed  ');
      await validateOrReject(create);
      const saved = await service.saveCategorySetup(businessId, actorId, 'create-custom', propertyId, create);
      const read = async () => (await service.get(businessId, propertyId)).roomTypes.find(type => type.id === saved.id)?.bedType;
      assert.equal(await read(), 'Bunk Bed');
      const edit = body('  Triple Bunk Bed  ', saved.id);
      await validateOrReject(edit);
      await service.saveCategorySetup(businessId, actorId, 'edit-custom', propertyId, edit);
      assert.equal(await read(), 'Triple Bunk Bed');
      const preset = body('QUEEN', saved.id);
      await validateOrReject(preset);
      await service.saveCategorySetup(businessId, actorId, 'switch-preset', propertyId, preset);
      assert.equal(await read(), 'QUEEN');
      await assert.rejects(validateOrReject(body('   ', saved.id)));
      assert.equal(await read(), 'QUEEN');
      throw rollback;
    }, { timeout: 30000 });
  } catch (error) { if (error !== rollback) throw error; }
  assert.equal(await db.business.count({ where: { id: businessId } }), 0);
  console.log(JSON.stringify({ audit: 'passed', customCreateReloadEdit: true, presetSwitch: true, blankRejected: true, allWritesRolledBack: true }));
}
run().catch(error => { console.error(JSON.stringify({ audit: 'failed', errorType: error?.constructor?.name })); process.exitCode = 1; }).finally(() => db.$disconnect());
