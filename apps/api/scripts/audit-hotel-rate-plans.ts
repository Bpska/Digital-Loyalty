import 'reflect-metadata';
import { config } from 'dotenv';
import { PrismaClient } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { strict as assert } from 'node:assert';
import { HotelService } from '../src/modules/hotel/hotel.service';

config({ path: '.env', quiet: true });
assert(['localhost', '127.0.0.1', '[::1]'].includes(new URL(process.env['DATABASE_URL'] ?? '').hostname));
const db = new PrismaClient();
const businessId = randomUUID(), rollback = new Error('ROLLBACK_RATE_PLAN_AUDIT');
async function run() {
  try {
    await db.$transaction(async tx => {
      const actorId = randomUUID();
      await tx.user.create({ data: { id: actorId, name: 'Dummy Plan Owner', email: `${actorId}@example.invalid` } });
      await tx.business.create({ data: { id: businessId, slug: `qa05-${businessId}`, name: 'Dummy Rate Plan Business', category: 'HOTEL', status: 'ACTIVE' } });
      const properties: string[] = [];
      const tenant = { forTenant: async (_id: string, work: (client: typeof tx) => unknown) => work(tx) };
      const service = new HotelService(tenant as never);
      for (let i = 0; i < 3; i++) {
        const propertyId = randomUUID(); properties.push(propertyId);
        await tx.hotelProperty.create({ data: { id: propertyId, businessId, slug: `qa05-${propertyId}`, name: `Dummy Property ${propertyId}`, addressLine1: 'Dummy', city: 'Dummy', state: 'Dummy', postalCode: '000000' } });
        if (i < 2) {
          const policy = await tx.hotelPropertyPolicy.create({ data: { id: randomUUID(), propertyId, version: 1, name: 'Dummy policy', cancellation: {}, childPolicy: {}, extraBedPolicy: {}, paymentPolicy: {}, idRequirements: {} } });
          await service.createRatePlan(businessId, actorId, `qa05-plan-${i}`, propertyId, { name: `Dummy saved plan ${i}`, mealPlan: 'EP', cancellationPolicyId: policy.id, roomTypeIds: [] });
        }
      }
      for (const index of [0, 1, 2, 0]) {
        const plans = await service.listRatePlans(businessId, properties[index]!);
        assert.equal(plans.length, index === 2 ? 0 : 1);
        assert(plans.every(plan => plan.propertyId === properties[index]));
        if (index !== 2) assert.equal(plans[0]?.name, `Dummy saved plan ${index}`);
      }
      await assert.rejects(service.listRatePlans(randomUUID(), properties[0]!), /Property not found/);
      await assert.rejects(service.listRatePlans(businessId, randomUUID()), /Property not found/);
      throw rollback;
    }, { timeout: 30000 });
  } catch (error) { if (error !== rollback) throw error; }
  assert.equal(await db.business.count({ where: { id: businessId } }), 0);
  console.log(JSON.stringify({ audit: 'passed', savedPlans: true, emptyProperty: true, propertySwitching: true, unavailableAndForeignDenied: true, allWritesRolledBack: true }));
}
run().catch(error => { console.error(JSON.stringify({ audit: 'failed', errorType: error?.constructor?.name })); process.exitCode = 1; }).finally(() => db.$disconnect());
