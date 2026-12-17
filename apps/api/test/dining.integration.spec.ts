jest.mock('uuid', () => ({ v7: () => require('node:crypto').randomUUID() }));
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Test } from '@nestjs/testing';
import { ValidationPipe } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { PrismaService } from '../src/database/prisma.service';
import { TenantPrismaService } from '../src/database/tenant-prisma.service';
import { AuthGuard } from '../src/common/auth/auth.guard';
import { PermissionGuard } from '../src/common/auth/permission.guard';
import { PackGuard } from '../src/common/auth/pack.guard';
import { RestaurantService } from '../src/modules/restaurant/restaurant.service';
import { RestaurantController } from '../src/modules/restaurant/restaurant.controller';
import { DiningService } from '../src/modules/restaurant/dining.service';
import { DiningController } from '../src/modules/restaurant/dining.controller';
import { CatalogueService } from '../src/modules/catalogue/catalogue.service';
import { CatalogueController } from '../src/modules/catalogue/catalogue.controller';
import { SetupService } from '../src/modules/setup/setup.service';
import { SetupController } from '../src/modules/setup/setup.controller';
import { BranchesService } from '../src/modules/branches/branches.service';
import { BranchesController } from '../src/modules/branches/branches.controller';
import { BusinessWeeklyReportService } from '../src/modules/reports/business-weekly-report.service';

const database = process.env.DINING_TEST_DATABASE_URL;
const integration = database ? describe : describe.skip;

integration('Dining HTTP integration with real PostgreSQL and authentication', () => {
  let app: NestFastifyApplication;
  let prisma: PrismaService;
  let runtime: PrismaService;
  const secret = 'isolated-dining-integration-secret-123456';
  const jwt = new JwtService({ secret, signOptions: { issuer: 'dining-test', audience: 'dining-client' } });
  const fixtures: Array<{ type: 'CAFE' | 'RESTAURANT'; businessId: string; token: string; branchId: string; tableId: string; stationId: string; itemId: string; variantId: string; categoryId: string; unitId: string; orderId?: string }> = [];
  let customer: string;
  let otherCustomer: string;
  const users: string[] = [];
  const businessIds: string[] = [];
  const request = async (method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE', url: string, token?: string, payload?: unknown, key?: string) => {
    const response = await app.inject({ method, url: `/api/v1${url}`, headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...(key ? { 'idempotency-key': key } : {}) }, ...(payload === undefined ? {} : { payload: payload as Record<string, unknown> }) });
    return { status: response.statusCode, body: response.body ? response.json() : null };
  };
  const tokenFor = async (businessId?: string) => {
    const userId = randomUUID(); users.push(userId);
    await prisma.user.create({ data: { id: userId, name: 'Dining integration user' } });
    if (businessId) await prisma.membership.create({ data: { id: randomUUID(), userId, businessId, role: 'OWNER' } });
    const sessionId = randomUUID();
    await prisma.authSession.create({ data: { id: sessionId, userId, familyId: randomUUID(), refreshTokenHash: randomUUID().replace(/-/g, '').padEnd(64, '0'), deviceId: randomUUID(), platform: 'WEB', expiresAt: new Date(Date.now() + 3600000) } });
    return jwt.sign({ sub: userId, sessionId, platformRole: 'NONE', ...(businessId ? { businessId } : {}) });
  };

  beforeAll(async () => {
    if (!database || !new URL(database).pathname.includes('dining_integration')) throw new Error('Use a dedicated dining_integration database');
    process.env.DATABASE_URL = database;
    prisma = new PrismaService(); await prisma.$connect();
    if (process.env.DINING_TEST_RLS === 'true') {
      const billing = readFileSync(join(__dirname, '../prisma/migrations/20261008000100_phase1_billing_core/migration.sql'), 'utf8');
      const block = billing.match(/DO \$rls\$[\s\S]*?END \$rls\$;/)?.[0];
      if (!block) throw new Error('Tenant RLS migration not found');
      // Reapply just the policy block on this dedicated schema, idempotently.
      const names = ['business_industry_packs', 'business_tax_profiles', 'stock_locations', 'billing_terminals', 'number_series', 'units', 'item_categories', 'items', 'item_variants', 'item_unit_conversions', 'price_lists', 'price_list_items', 'stock_batches', 'stock_balances', 'stock_ledger', 'sales_documents', 'sales_lines', 'discount_applications', 'billing_payments', 'cash_drawer_sessions'];
      for (const name of names) await prisma.$executeRawUnsafe(`DROP POLICY IF EXISTS ${name}_tenant_policy ON ${name}`);
      await prisma.$executeRawUnsafe(block);
      const policy = readFileSync(join(__dirname, '../prisma/migrations/20261106000100_customer_dining_reads/migration.sql'), 'utf8');
      await prisma.$executeRawUnsafe('DROP POLICY IF EXISTS business_industry_packs_published_select ON business_industry_packs');
      await prisma.$executeRawUnsafe('DROP POLICY IF EXISTS sales_documents_customer_select ON sales_documents');
      for (const statement of policy.split(';').map(s => s.trim()).filter(Boolean)) await prisma.$executeRawUnsafe(statement);
      await prisma.$executeRawUnsafe("DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'dining_runtime') THEN CREATE ROLE dining_runtime LOGIN; END IF; END $$");
      await prisma.$executeRawUnsafe('GRANT USAGE ON SCHEMA public TO dining_runtime');
      await prisma.$executeRawUnsafe('GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO dining_runtime');
      const runtimeUrl = new URL(database); runtimeUrl.username = 'dining_runtime'; runtimeUrl.password = '';
      process.env.DATABASE_URL = runtimeUrl.toString();
      runtime = new PrismaService(); await runtime.$connect();
      process.env.DATABASE_URL = database;
    } else runtime = prisma;
    const tenant = new TenantPrismaService(runtime);
    const restaurant = new RestaurantService(tenant);
    const module = await Test.createTestingModule({
      controllers: [DiningController, RestaurantController, CatalogueController, SetupController, BranchesController],
      providers: [
        { provide: DiningService, useValue: new DiningService(runtime, tenant, restaurant) },
        { provide: RestaurantService, useValue: restaurant },
        { provide: BusinessWeeklyReportService, useValue: new BusinessWeeklyReportService(tenant) },
        { provide: CatalogueService, useValue: new CatalogueService(tenant) },
        { provide: SetupService, useValue: new SetupService(tenant) },
        { provide: BranchesService, useValue: new BranchesService(tenant) },
      ],
    }).compile();
    app = module.createNestApplication<NestFastifyApplication>(new FastifyAdapter(), { logger: false });
    app.setGlobalPrefix('api/v1');
    app.getHttpAdapter().getInstance().addHook('onRequest', async (req: any) => { req.context = { requestId: randomUUID() }; });
    const reflector = new Reflector();
    const config = new ConfigService({ JWT_ACCESS_SECRET: secret, JWT_ISSUER: 'dining-test', JWT_AUDIENCE: 'dining-client' });
    app.useGlobalGuards(new AuthGuard(reflector, jwt, config as any, runtime), new PermissionGuard(reflector), new PackGuard(reflector, tenant));
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init(); await app.getHttpAdapter().getInstance().ready();
    customer = await tokenFor(); otherCustomer = await tokenFor();
    for (const type of ['CAFE', 'RESTAURANT'] as const) {
      const businessId = randomUUID(); businessIds.push(businessId);
      const businessCode = String(100_000_000 + Math.floor(Math.random() * 900_000_000));
      await prisma.business.create({ data: { id: businessId, businessCode, slug: `dining-${businessId}`, name: `Test ${type}`, category: type, status: 'ACTIVE' } });
      const token = await tokenFor(businessId);
      expect((await request('POST', '/business/setup/defaults', token)).status).toBe(201);
      const setup = await request('POST', '/business/setup', token, { branch: { name: `${type} Branch`, addressLine1: '12 Test Road', addressLine2: `${type} Lane`, city: 'Bhubaneswar', state: 'Odisha', postalCode: '751001' }, tax: { stateCode: '21', registration: 'UNREGISTERED' }, tables: { count: 1, capacity: 4 } });
      expect(setup.status).toBe(201);
      const branchId = setup.body.branch.id;
      const floor = (await request('GET', `/business/restaurant/setup?branchId=${branchId}`, token)).body;
      const catalogue = (await request('GET', '/business/catalogue/setup', token)).body;
      const category = await request('POST', '/business/catalogue/categories', token, { name: `${type} Drinks` });
      const item = await request('POST', '/business/catalogue/items', token, { name: `${type} Coffee`, kind: 'RECIPE', baseUnitId: catalogue.units[0].id, categoryId: category.body.id, kitchenStationId: floor.stations[0].id, sellingPrice: '100.00', tracksStock: false, isVeg: true, menuDetails: { description: 'Fresh coffee', availableChannels: ['Dine-in'] } });
      expect(item.status).toBe(201);
      fixtures.push({ type, businessId, token, branchId, stationId: floor.stations[0].id, tableId: floor.tables[0].id, itemId: item.body.id, variantId: item.body.variants[0].id, categoryId: category.body.id, unitId: catalogue.units[0].id });
    }
  }, 60000);

  afterAll(async () => {
    if (app) await app.close();
    if (runtime && runtime !== prisma) await runtime.$disconnect();
    // Only delete fixtures owned by this run on the isolated dining_integration DB.
    if (prisma && database && new URL(database).pathname.includes('dining_integration')) {
      try {
        await prisma.$executeRawUnsafe('ALTER TABLE billing_payments DISABLE TRIGGER USER');
        await prisma.$executeRawUnsafe('ALTER TABLE sales_lines DISABLE TRIGGER USER');
        await prisma.$executeRawUnsafe('ALTER TABLE sales_documents DISABLE TRIGGER USER');
        for (const businessId of businessIds) {
          await prisma.kitchenOrderTicketLine.deleteMany({ where: { businessId } });
          await prisma.kitchenOrderTicket.deleteMany({ where: { businessId } });
          await prisma.billingPayment.deleteMany({ where: { businessId } });
          await prisma.salesLine.deleteMany({ where: { businessId } });
          await prisma.salesDocument.deleteMany({ where: { businessId } });
          await prisma.tableSession.deleteMany({ where: { businessId } });
          await prisma.diningTable.deleteMany({ where: { businessId } });
          await prisma.kitchenStation.deleteMany({ where: { businessId } });
          await prisma.priceListItem.deleteMany({ where: { businessId } });
          await prisma.item.deleteMany({ where: { businessId } });
          await prisma.itemCategory.deleteMany({ where: { businessId } });
          await prisma.billingTerminal.deleteMany({ where: { businessId } });
          await prisma.stockLocation.deleteMany({ where: { businessId } });
          await prisma.business.delete({ where: { id: businessId } });
        }
        await prisma.user.deleteMany({ where: { id: { in: users } } });
      } finally {
        await prisma.$executeRawUnsafe('ALTER TABLE billing_payments ENABLE TRIGGER USER').catch(() => {});
        await prisma.$executeRawUnsafe('ALTER TABLE sales_lines ENABLE TRIGGER USER').catch(() => {});
        await prisma.$executeRawUnsafe('ALTER TABLE sales_documents ENABLE TRIGGER USER').catch(() => {});
        await prisma.$disconnect();
      }
    }
  });

  it.each(['CAFE', 'RESTAURANT'] as const)('%s: listing, location/profile update, menu update, QR, order, replay, panel receipt and customer status', async type => {
    const f = fixtures.find(row => row.type === type)!;
    const listing = await request('GET', '/customer/dining/businesses');
    const row = listing.body.items.find((b: any) => b.businessId === f.businessId);
    expect(row).toMatchObject({ businessType: type, lane: `${type} Lane`, latitude: null });
    const extraTable = await request('POST', '/business/restaurant/tables', f.token, { branchId: f.branchId, name: 'Terrace table', code: 'EXTRA', capacity: 2, area: 'Terrace' });
    expect(extraTable.status).toBe(201);
    expect((await request('PATCH', `/business/restaurant/tables/${extraTable.body.id}`, f.token, { name: 'Updated terrace', capacity: 6, area: 'Garden' })).status).toBe(200);
    expect((await request('GET', `/business/restaurant/tables?branchId=${f.branchId}`, f.token)).body).toEqual(expect.arrayContaining([expect.objectContaining({ name: 'Updated terrace', capacity: 6, area: 'Garden' })]));
    expect((await request('DELETE', `/business/restaurant/tables/${extraTable.body.id}`, f.token)).status).toBe(200);
    expect((await request('GET', `/business/restaurant/tables/${extraTable.body.id}/qr`, f.token)).status).toBe(404);
    expect((await request('PATCH', `/branches/${f.branchId}`, f.token, { latitude: 20.3, longitude: 85.8, addressLine2: `${type} Updated Lane` })).status).toBe(200);
    expect((await request('GET', '/customer/dining/businesses')).body.items.find((b: any) => b.businessId === f.businessId)).toMatchObject({ lane: `${type} Updated Lane`, latitude: 20.3, longitude: 85.8 });
    expect((await request('PUT', `/business/catalogue/items/${f.itemId}`, f.token, { name: `${type} Updated Coffee`, sellingPrice: '125.00', menuDetails: { description: 'Updated from panel', availableChannels: ['Dine-in'] } })).status).toBe(200);
    expect((await request('PUT', `/business/catalogue/categories/${f.categoryId}`, f.token, { name: `${type} Updated Drinks`, details: { description: 'Saved category description', code: 'DRINKS', displayOrder: 2, availableChannels: ['Dine-in'] } })).status).toBe(200);
    expect((await request('GET', '/business/catalogue/categories', f.token)).body.find((c: any) => c.id === f.categoryId).details).toMatchObject({ description: 'Saved category description', code: 'DRINKS', displayOrder: 2 });
    const menu = await request('GET', `/customer/dining/businesses/${f.businessId}/menu?branchId=${f.branchId}`);
    expect(menu.body.items).toEqual(expect.arrayContaining([expect.objectContaining({ id: f.variantId, name: `${type} Updated Coffee`, category: `${type} Updated Drinks`, price: 125, description: 'Updated from panel' })]));
    const qr = await request('GET', `/business/restaurant/tables/${f.tableId}/qr`, f.token);
    expect(qr.status).toBe(200);
    const params = new URL(qr.body.qrPayload).searchParams;
    expect(params.get('tableId')).toBe(f.tableId);
    const resolved = await request('GET', `/customer/dining/resolve?${params}`);
    expect(resolved.body).toMatchObject({ businessId: f.businessId, branchId: f.branchId, tableId: f.tableId });
    const payload = { businessId: f.businessId, branchId: f.branchId, tableId: f.tableId, items: [{ variantId: f.variantId, quantity: 2 }] };
    const [order, replay] = await Promise.all([request('POST', '/customer/dining/orders', customer, payload, `test-${type}`), request('POST', '/customer/dining/orders', customer, payload, `test-${type}`)]);
    expect(order.status).toBe(201); expect(replay.status).toBe(201);
    expect(order.body.id).toBe(replay.body.id); f.orderId = order.body.id;
    expect(order.body).toMatchObject({ grandTotal: 250, tableNumber: resolved.body.tableNumber, status: 'NEW' });
    expect((await request('POST', '/customer/dining/orders', customer, { ...payload, items: [{ variantId: f.variantId, quantity: 3 }] }, `test-${type}`)).status).toBe(409);
    expect(await prisma.salesDocument.count({ where: { businessId: f.businessId } })).toBe(1);
    const kitchen = await request('GET', `/business/restaurant/kitchen?branchId=${f.branchId}`, f.token);
    expect(kitchen.body).toHaveLength(1);
    const ticket = kitchen.body[0];
    expect(ticket).toMatchObject({ businessId: f.businessId, documentId: order.body.id, tableNumber: resolved.body.tableNumber, total: '250' });
    expect(ticket.lines[0]).toMatchObject({ itemName: `${type} Updated Coffee`, quantity: '2' });
    for (const status of ['ACCEPTED', 'PREPARING', 'READY', 'SERVED']) {
      expect((await request('POST', `/business/restaurant/kitchen/${ticket.id}/status`, f.token, { status })).status).toBe(201);
      expect((await request('GET', `/customer/dining/orders/${order.body.id}`, customer)).body.status).toBe(status);
    }
    expect((await request('GET', `/customer/dining/orders/${order.body.id}`, otherCustomer)).status).toBe(404);
    const foreign = fixtures.find(row => row.type !== type)!;
    expect((await request('GET', `/business/restaurant/tables/${f.tableId}/qr`, foreign.token)).status).toBe(404);
    expect((await request('PATCH', `/business/restaurant/tables/${f.tableId}`, foreign.token, { name: 'Hijacked' })).status).toBe(404);
    expect((await request('POST', `/business/restaurant/kitchen/${ticket.id}/status`, foreign.token, { status: 'SERVED' })).status).toBe(404);
    expect((await request('GET', `/business/restaurant/kitchen?branchId=${f.branchId}`, foreign.token)).status).toBe(404);
  });

  it('uses current branch/channel prices and server tax, hides inactive categories, and rolls back failed checkout', async () => {
    const f = fixtures[1]!;
    const taxId = randomUUID();
    await prisma.taxRate.create({ data: { id: taxId, businessId: f.businessId, name: 'Dining GST', rate: 5, effectiveFrom: new Date() } });
    await prisma.businessTaxProfile.updateMany({ where: { businessId: f.businessId }, data: { registration: 'REGULAR' } });
    expect((await request('PUT', `/business/catalogue/items/${f.itemId}`, f.token, { taxRateId: taxId })).status).toBe(200);
    const priceList = await prisma.priceList.findFirstOrThrow({ where: { businessId: f.businessId, isDefault: true } });
    for (const [channel, price] of [['DINE_IN', '150'], [null, '200']] as const) await prisma.priceListItem.create({ data: { id: randomUUID(), businessId: f.businessId, priceListId: priceList.id, variantId: f.variantId, unitId: f.unitId, branchId: f.branchId, channel, price, validFrom: new Date() } });
    const url = `/customer/dining/businesses/${f.businessId}/menu?branchId=${f.branchId}`;
    expect((await request('GET', url)).body.items[0].price).toBe(157.5);
    const payload = { businessId: f.businessId, branchId: f.branchId, tableId: f.tableId, items: [{ variantId: f.variantId, quantity: 2 }] };
    const order = await request('POST', '/customer/dining/orders', customer, payload, 'tax-order');
    expect(order.status).toBe(201); expect(order.body).toMatchObject({ subtotal: 300, tax: 15, grandTotal: 315 });
    expect((await request('DELETE', `/business/catalogue/categories/${f.categoryId}`, f.token)).status).toBe(200);
    expect((await request('GET', url)).body.items).toHaveLength(0);
    const before = await prisma.salesDocument.count({ where: { businessId: f.businessId } });
    expect((await request('POST', '/customer/dining/orders', customer, payload, 'inactive-category')).status).toBe(404);
    expect(await prisma.salesDocument.count({ where: { businessId: f.businessId } })).toBe(before);
  });

  it('rejects invalid/inactive QR, unavailable/foreign items, unpublished business, bad quantity, forged prices and unauthenticated writes', async () => {
    const f = fixtures[0]!; const foreign = fixtures[1]!;
    const payload = { businessId: f.businessId, branchId: f.branchId, tableId: f.tableId, items: [{ variantId: f.variantId, quantity: 1 }] };
    expect((await request('GET', `/customer/dining/resolve?businessId=${f.businessId}&branchId=${f.branchId}&tableId=${foreign.tableId}`)).status).toBe(404);
    expect((await request('POST', '/customer/dining/orders', undefined, payload, 'no-auth')).status).toBe(401);
    expect((await request('POST', '/customer/dining/orders', customer, payload)).status).toBe(400);
    expect((await request('POST', '/customer/dining/orders', customer, { ...payload, total: 1 }, 'forged-price')).status).toBe(400);
    expect((await request('POST', '/customer/dining/orders', customer, { ...payload, items: [{ variantId: f.variantId, quantity: -1 }] }, 'bad-qty')).status).toBe(400);
    expect((await request('POST', '/customer/dining/orders', customer, { ...payload, items: [{ variantId: foreign.variantId, quantity: 1 }] }, 'foreign-item')).status).toBe(409);
    expect((await request('PUT', `/business/catalogue/items/${f.itemId}`, f.token, { isActive: false })).status).toBe(200);
    expect((await request('POST', '/customer/dining/orders', customer, payload, 'unavailable')).status).toBe(409);
    expect((await request('PUT', `/business/catalogue/items/${f.itemId}`, foreign.token, { sellingPrice: '1' })).status).toBe(404);
    expect((await request('PUT', `/business/catalogue/items/${f.itemId}`, f.token, { categoryId: foreign.categoryId })).status).toBe(404);
    expect((await request('PATCH', `/branches/${f.branchId}`, foreign.token, { latitude: 1 })).status).toBe(404);
    expect((await request('PATCH', `/branches/${f.branchId}`, f.token, { latitude: 95 })).status).toBe(400);
    await prisma.diningTable.update({ where: { id: f.tableId }, data: { isActive: false } });
    expect((await request('GET', `/customer/dining/resolve?businessId=${f.businessId}&branchId=${f.branchId}&tableId=${f.tableId}`)).status).toBe(404);
    await prisma.business.update({ where: { id: f.businessId }, data: { status: 'SUSPENDED' } });
    expect((await request('GET', '/customer/dining/businesses')).body.items.some((b: any) => b.businessId === f.businessId)).toBe(false);
    expect((await request('GET', `/customer/dining/businesses/${f.businessId}/menu?branchId=${f.branchId}`)).status).toBe(404);
  });

  it('settles multiple unpaid orders at a table atomically, settles takeaway orders, and frees tables when cancelled', async () => {
    const f = fixtures[1]!;
    const table2 = await request('POST', '/business/restaurant/tables', f.token, { branchId: f.branchId, name: 'Multi-order Table', code: 'M2', capacity: 4 });
    expect(table2.status).toBe(201);
    // Reactivate table + item/category if needed via fresh category & item for CAFE fixture[0]? Let's use f (RESTAURANT, still active) after creating a fresh category/item since previous test deactivated categoryId.
    const cat = await request('POST', '/business/catalogue/categories', f.token, { name: 'Integration Mains' });
    expect(cat.status).toBe(201);
    const item = await request('POST', '/business/catalogue/items', f.token, { name: 'Masala Chai', kind: 'RECIPE', baseUnitId: f.unitId, categoryId: cat.body.id, kitchenStationId: f.stationId, sellingPrice: '100.00', tracksStock: false, isVeg: true, menuDetails: { description: 'Hot chai', availableChannels: ['Dine-in', 'Takeaway'] } });
    expect(item.status).toBe(201);
    const variantId = item.body.variants[0].id;

    // Two consecutive QR orders on the same table (CF-03)
    const o1 = await request('POST', '/customer/dining/orders', customer, { businessId: f.businessId, branchId: f.branchId, tableId: table2.body.id, items: [{ variantId, quantity: 1 }] }, 'multi-1');
    const o2 = await request('POST', '/customer/dining/orders', customer, { businessId: f.businessId, branchId: f.branchId, tableId: table2.body.id, items: [{ variantId, quantity: 2 }] }, 'multi-2');
    expect(o1.status).toBe(201);
    expect(o2.status).toBe(201);

    const tables = await request('GET', `/business/restaurant/tables?branchId=${f.branchId}`, f.token);
    const activeTable = tables.body.find((t: any) => t.id === table2.body.id);
    expect(activeTable.activeOrder).toMatchObject({ orderCount: 2, total: 300 });
    const tablePreview = await request('POST', '/business/restaurant/bills/preview', f.token, { branchId: f.branchId, tableId: table2.body.id });
    expect(tablePreview.status).toBe(201);
    expect(tablePreview.body).toMatchObject({ grandTotal: 300, paidTotal: 0 });
    expect(tablePreview.body.items).toHaveLength(2);

    // Insufficient cash tender must be rejected (CF-01)
    expect((await request('POST', '/business/restaurant/bills/settle', f.token, { branchId: f.branchId, tableId: table2.body.id, paymentMode: 'CASH', cashTendered: 200 }, 'underpay')).status).toBe(400);

    // Full multi-order table settlement (CF-03)
    const settleTable = await request('POST', '/business/restaurant/bills/settle', f.token, { branchId: f.branchId, tableId: table2.body.id, expectedTotal: 300, paymentMode: 'CASH', cashTendered: 300 }, 'settle-multi');
    expect(settleTable.status).toBe(201);
    expect(settleTable.body.documentIds).toHaveLength(2);
    expect(Number(settleTable.body.grandTotal)).toBe(300);

    // Cancel a ticket and verify table frees back to AVAILABLE (CF-07)
    const o3 = await request('POST', '/customer/dining/orders', customer, { businessId: f.businessId, branchId: f.branchId, tableId: table2.body.id, items: [{ variantId, quantity: 1 }] }, 'cancel-sync');
    expect(o3.status).toBe(201);
    const kdsAfter = await request('GET', `/business/restaurant/kitchen?branchId=${f.branchId}`, f.token);
    const openTicket = kdsAfter.body.find((t: any) => t.documentId === o3.body.id);
    expect(openTicket).toBeDefined();
    expect((await request('POST', `/business/restaurant/kitchen/${openTicket.id}/status`, f.token, { status: 'CANCELLED' })).status).toBe(201);
    const tablesAfterCancel = await request('GET', `/business/restaurant/tables?branchId=${f.branchId}`, f.token);
    const freedTable = tablesAfterCancel.body.find((t: any) => t.id === table2.body.id);
    expect(freedTable.status).toBe('AVAILABLE');
    expect(freedTable.activeOrder).toBeNull();

    // Takeaway settlement (CF-02)
    const takeawayItems = { branchId: f.branchId, discountPercent: 10, items: [{ variantId, qty: 2 }] };
    const takeawayPreview = await request('POST', '/business/restaurant/bills/preview', f.token, takeawayItems);
    expect(takeawayPreview.status).toBe(201);
    expect(takeawayPreview.body).toMatchObject({ subtotal: 200, discountAmount: 20, grandTotal: 180 });
    const cashSettlement = { ...takeawayItems, paymentMode: 'CASH', cashTendered: 200, extraDiscountAmount: 20 };
    const stale = await request('POST', '/business/restaurant/bills/settle', f.token, { ...cashSettlement, expectedTotal: 170 }, 'takeaway-1');
    expect(stale.status).toBe(409);
    const takeaway = await request('POST', '/business/restaurant/bills/settle', f.token, { ...cashSettlement, expectedTotal: 180 }, 'takeaway-1');
    expect(takeaway.status).toBe(201);
    expect(takeaway.body).toMatchObject({ grandTotal: 180, changeDue: 20 });
    const replay = await request('POST', '/business/restaurant/bills/settle', f.token, { ...cashSettlement, expectedTotal: 180 }, 'takeaway-1');
    expect(replay.body.invoiceNo).toBe(takeaway.body.invoiceNo);
    const bills = await request('GET', `/business/restaurant/bills?branchId=${f.branchId}`, f.token);
    expect(bills.status).toBe(200);
    expect(Array.isArray(bills.body)).toBe(true);
    expect(bills.body.some((b: any) => b.id === takeaway.body.documentId)).toBe(true);
  });
});
