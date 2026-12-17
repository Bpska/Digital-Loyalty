import 'reflect-metadata';
import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import { config } from 'dotenv';
import { PrismaClient, Prisma } from '@prisma/client';
import { DiningService } from '../src/modules/restaurant/dining.service';
import { RestaurantService } from '../src/modules/restaurant/restaurant.service';

// Local-only integration audit: all fixtures, receipts and notifications roll back.
config({ path: '.env', quiet: true });
assert(['localhost', '127.0.0.1', '[::1]'].includes(new URL(process.env['DATABASE_URL'] ?? '').hostname));
const prisma = new PrismaClient();
const businessId = randomUUID();
const rollback = new Error('ROLLBACK_ADDITION_AUDIT');

async function run() {
  try {
    await prisma.$transaction(async tx => {
      const userId = randomUUID(), branchId = randomUUID(), tableId = randomUUID(), stationId = randomUUID(), unitId = randomUUID(), itemId = randomUUID(), variantId = randomUUID();
      await tx.business.create({ data: { id: businessId, slug: `addition-audit-${businessId}`, name: 'Dummy Addition Cafe', category: 'CAFE', status: 'ACTIVE' } });
      await tx.user.create({ data: { id: userId, name: 'Dummy Customer', email: `${userId}@example.invalid` } });
      await tx.branch.create({ data: { id: branchId, businessId, name: 'Dummy Branch', code: 'MAIN', addressLine1: 'Dummy', city: 'Dummy', state: 'Odisha', postalCode: '000000', isPrimary: true } });
      await tx.businessIndustryPack.create({ data: { id: randomUUID(), businessId, pack: 'CAFE', enabled: true } });
      await tx.kitchenStation.create({ data: { id: stationId, businessId, branchId, name: 'Dummy Kitchen' } });
      await tx.diningTable.create({ data: { id: tableId, businessId, branchId, code: 'DUMMY', name: 'Dummy Table' } });
      await tx.unit.create({ data: { id: unitId, businessId, code: 'EA', name: 'Each' } });
      await tx.item.create({ data: { id: itemId, businessId, name: 'Dummy Coffee', kind: 'RECIPE', baseUnitId: unitId, kitchenStationId: stationId, mrp: 100, tracksStock: false } });
      await tx.itemVariant.create({ data: { id: variantId, businessId, itemId, name: 'Regular', sku: 'DUMMY', attributes: { menu: { sellingPrice: '100', availableChannels: ['Dine-in'] } } } });
      let step = 0;
      const transaction = async (_id: string, work: (db: typeof tx) => unknown) => {
        const name = `audit_addition_step_${++step}`;
        await tx.$executeRawUnsafe(`SAVEPOINT ${name}`);
        try {
          const result = await work(tx);
          await tx.$executeRawUnsafe(`RELEASE SAVEPOINT ${name}`);
          return result;
        } catch (error) {
          await tx.$executeRawUnsafe(`ROLLBACK TO SAVEPOINT ${name}`);
          await tx.$executeRawUnsafe(`RELEASE SAVEPOINT ${name}`);
          throw error;
        }
      };
      const scoped = { forTenant: transaction, forCustomer: transaction };
      const restaurant = new RestaurantService(scoped as never);
      const dining = new DiningService(tx as never, scoped as never, restaurant);
      const order = await dining.submit(userId, 'initial', { businessId, branchId, tableId, items: [{ variantId, quantity: 1 }] });
      assert.equal(order.canAddItems, true);
      const items = [{ variantId, quantity: 2 }];
      const quote = await dining.quoteAddition(userId, order.id, { items });
      assert.equal(quote.additionTotal, '200.00'); assert.equal(quote.updatedTotal, '300.00');
      const request = { items, quoteHash: quote.quoteHash };
      const updated = await dining.addItems(userId, order.id, 'same-attempt', request);
      assert.equal(updated.id, order.id); assert.equal(updated.grandTotal, 300); assert.equal(updated.items.length, 2);
      assert.equal(updated.items[0]?.quantity, 1); assert.equal(updated.items[1]?.quantity, 2);
      const replay = await dining.addItems(userId, order.id, 'same-attempt', request);
      assert.equal(replay.grandTotal, 300);
      assert.equal(await tx.outboxEvent.count({ where: { businessId, eventType: 'restaurant.order.items_added' } }), 1);
      const tickets = await tx.kitchenOrderTicket.findMany({ where: { documentId: order.id }, orderBy: { sequence: 'asc' } });
      assert.deepEqual(tickets.map(t => t.sequence), [1, 2]);
      const kitchen = await restaurant.kitchen(businessId, branchId);
      assert.equal(kitchen.filter(k => k.documentId === order.id).length, 2);
      const tables = await restaurant.listTables(businessId, branchId);
      const active = tables.find(t => t.id === tableId)?.activeOrder;
      assert.equal(active?.total, 300); assert.deepEqual(active?.documentIds, [order.id]);
      const brokenRestaurant = new RestaurantService(scoped as never);
      brokenRestaurant.sendToKitchenWithin = async () => { throw new Error('Dummy kitchen failure'); };
      const failing = new DiningService(tx as never, scoped as never, brokenRestaurant);
      const failureQuote = await failing.quoteAddition(userId, order.id, { items });
      await assert.rejects(failing.addItems(userId, order.id, 'failed-kitchen', { items, quoteHash: failureQuote.quoteHash }), /Dummy kitchen failure/);
      assert.equal((await dining.order(userId, order.id)).grandTotal, 300);
      assert.equal(await tx.salesLine.count({ where: { documentId: order.id } }), 2);
      assert.equal(await tx.outboxEvent.count({ where: { businessId, eventType: 'restaurant.order.items_added' } }), 1);
      const taxRateId = randomUUID();
      await tx.businessTaxProfile.create({ data: { id: randomUUID(), businessId, stateCode: '21', registration: 'REGULAR', defaultPlaceOfSupply: '21', effectiveFrom: new Date('2020-01-01') } });
      await tx.taxRate.create({ data: { id: taxRateId, businessId, name: 'GST18', rate: 18, effectiveFrom: new Date('2020-01-01') } });
      await tx.item.update({ where: { id: itemId }, data: { taxRateId } });
      const withTax = await dining.quoteAddition(userId, order.id, { items });
      assert.equal(withTax.additionTax, '36.00'); assert.equal(withTax.additionTotal, '236.00'); assert.equal(withTax.updatedTotal, '536.00');
      await tx.item.update({ where: { id: itemId }, data: { taxRateId: null } });
      await assert.rejects(dining.addItems(userId, order.id, 'same-attempt', { items: [{ variantId, quantity: 3 }], quoteHash: quote.quoteHash }), /different additions/);
      await assert.rejects(dining.quoteAddition(randomUUID(), order.id, { items }), /Order not found/);
      await assert.rejects(dining.quoteAddition(userId, order.id, { items: [{ variantId: randomUUID(), quantity: 1 }] }), /no longer available/);
      // A state change after the preview must not silently accept an old quote.
      const beforeStatus = await dining.quoteAddition(userId, order.id, { items });
      await restaurant.updateTicket(businessId, tickets[0]!.id, { status: 'ACCEPTED' });
      await assert.rejects(dining.addItems(userId, order.id, 'changed-status', { items, quoteHash: beforeStatus.quoteHash }), /changed/);
      assert.equal((await dining.order(userId, order.id)).grandTotal, 300);
      await restaurant.updateTicket(businessId, tickets[0]!.id, { status: 'PREPARING' });
      assert.equal((await dining.order(userId, order.id)).canAddItems, true);
      const beforePrice = await dining.quoteAddition(userId, order.id, { items });
      await tx.item.update({ where: { id: itemId }, data: { mrp: 150 } });
      await tx.itemVariant.update({ where: { id: variantId }, data: { attributes: { menu: { sellingPrice: '150' } } } });
      await assert.rejects(dining.addItems(userId, order.id, 'changed-price', { items, quoteHash: beforePrice.quoteHash }), /changed/);
      const changedQuote = await dining.quoteAddition(userId, order.id, { items });
      assert.equal(changedQuote.additionTotal, '300.00'); assert.equal(changedQuote.updatedTotal, '600.00');
      await tx.itemVariant.update({ where: { id: variantId }, data: { attributes: { menu: { available: false } } } });
      await assert.rejects(dining.quoteAddition(userId, order.id, { items }), /no longer available/);
      await tx.itemVariant.update({ where: { id: variantId }, data: { attributes: { menu: { sellingPrice: '100' } } } });
      for (const status of ['READY', 'SERVED', 'CANCELLED'] as const) {
        await tx.kitchenOrderTicket.update({ where: { id: tickets[0]!.id }, data: { status } });
        assert.equal((await dining.order(userId, order.id)).canAddItems, false);
        await assert.rejects(dining.quoteAddition(userId, order.id, { items }), /only be added/);
      }
      // Successful retries still return their receipt after the order closes.
      assert.equal((await dining.addItems(userId, order.id, 'same-attempt', request)).grandTotal, 300);
      await tx.kitchenOrderTicket.update({ where: { id: tickets[0]!.id }, data: { status: 'PREPARING' } });
      await tx.salesDocument.update({ where: { id: order.id }, data: { paidTotal: new Prisma.Decimal(10), balanceDue: new Prisma.Decimal(290) } });
      await assert.rejects(dining.quoteAddition(userId, order.id, { items }), /prepaid/);
      await tx.salesDocument.update({ where: { id: order.id }, data: { paidTotal: 0, balanceDue: 300 } });
      const doc = await tx.salesDocument.findUniqueOrThrow({ where: { id: order.id } });
      await tx.tableSession.update({ where: { id: doc.tableSessionId! }, data: { status: 'CLOSED' } });
      await assert.rejects(dining.quoteAddition(userId, order.id, { items }), /closed or settled/);
      assert.equal((await dining.order(userId, order.id)).grandTotal, 300);
      await tx.tableSession.update({ where: { id: doc.tableSessionId! }, data: { status: 'OPEN' } });
      await assert.rejects(restaurant.settleBill(businessId, userId, { tableId, branchId, grandTotal: 100, paymentMode: 'CASH', invoiceNo: 'DUMMY' }), /total changed/);
      assert.equal((await dining.order(userId, order.id)).grandTotal, 300);
      await restaurant.settleBill(businessId, userId, { tableId, branchId, grandTotal: 300, paymentMode: 'CASH', invoiceNo: 'DUMMY' });
      assert.equal((await dining.order(userId, order.id)).canAddItems, false);
      await assert.rejects(dining.quoteAddition(userId, order.id, { items }), /prepaid/);
      throw rollback;
    }, { timeout: 30000 });
  } catch (error) { if (error !== rollback) throw error; }
  assert.equal(await prisma.business.count({ where: { id: businessId } }), 0);
  console.log(JSON.stringify({ audit: 'passed', sameOrder: true, currentPrices: true, newKitchenBatch: true,
    businessAndCustomerTotalsMatch: true, retryOnce: true, changedRequestRejected: true,
    ownership: true, availability: true, stateAndPriceChangesRejected: true, prepaidAndClosedBlocked: true,
    allFixtureWritesRolledBack: true }));
}
run().catch(error => { console.error(JSON.stringify({ audit: 'failed', errorType: error?.constructor?.name,
  message: error instanceof Error ? error.message : undefined })); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
