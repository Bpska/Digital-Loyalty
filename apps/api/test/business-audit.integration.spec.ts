jest.mock('uuid', () => ({ v7: () => require('node:crypto').randomUUID() }));
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../src/database/prisma.service';
import { TenantPrismaService } from '../src/database/tenant-prisma.service';
import { AuditService } from '../src/common/audit/audit.service';
import { requestAuditStorage } from '../src/common/audit/audit-context';
import { allocateBusinessCode } from '../src/common/utils/business-code';
import { AdminService } from '../src/modules/admin/admin.service';
import { TenancyService } from '../src/modules/tenancy/tenancy.service';
import { SuperAdminGuard } from '../src/common/auth/super-admin.guard';
import { Test } from '@nestjs/testing';
import { Reflector } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Body, Controller, Post, ValidationPipe } from '@nestjs/common';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { AuthGuard } from '../src/common/auth/auth.guard';
import { PermissionGuard } from '../src/common/auth/permission.guard';
import { BusinessAuditInterceptor } from '../src/common/audit/business-audit.interceptor';
import { IdentityController } from '../src/modules/identity/identity.controller';
import { IdentityService } from '../src/modules/identity/identity.service';
import { SetupService } from '../src/modules/setup/setup.service';
import { AdminController } from '../src/modules/admin/admin.controller';
import { AdminControlService } from '../src/modules/admin/admin-control.service';
import { TenancyController } from '../src/modules/tenancy/tenancy.controller';
import { Phase7Controller } from '../src/modules/phase7/phase7.controller';
import { Phase7Service } from '../src/modules/phase7/phase7.service';
import { SalesService } from '../src/modules/sales/sales.service';

const database = process.env.DINING_TEST_DATABASE_URL;
@Controller('business/audit-test')
class InMemoryActivityController {
  private readonly records = new Map<string, unknown>();
  @Post()
  create(@Body() value: Record<string, unknown>): { id: string } {
    const id = randomUUID();
    this.records.set(id, value);
    return { id };
  }
}
(database ? describe : describe.skip)('durable business audit in PostgreSQL', () => {
  let prisma: PrismaService;
  let admin: AdminService;
  let tenancy: TenancyService;
  let app: NestFastifyApplication;
  const actorId = randomUUID();
  const requestId = randomUUID();
  let business: { id: string; businessCode: string };
  const context = (work: () => Promise<any>) => requestAuditStorage.run({
    actorId, requestId, actorRole: 'OWNER', sourcePanel: 'BUSINESS_PANEL',
    auditRecordedCount: 0,
  }, work);

  beforeAll(async () => {
    if (!database || !new URL(database).pathname.includes('dining_integration')) throw new Error('Use an isolated integration database');
    process.env.DATABASE_URL = database;
    prisma = new PrismaService();
    await prisma.$connect();
    const audit = new AuditService(prisma);
    admin = new AdminService(prisma, {} as any, audit);
    tenancy = new TenancyService(prisma, new TenantPrismaService(prisma), audit);
    await prisma.user.create({ data: { id: actorId, name: 'Audit integration actor' } });
    const tenant = new TenantPrismaService(prisma);
    const config = new ConfigService({ JWT_ACCESS_SECRET: 'business-audit-isolated-test-secret',
      JWT_ISSUER: 'audit-test', JWT_AUDIENCE: 'audit-client', ACCESS_TOKEN_TTL_SECONDS: 3600,
      WEB_REFRESH_TTL_DAYS: 1, MOBILE_REFRESH_TTL_DAYS: 1 });
    const jwt = new JwtService();
    const module = await Test.createTestingModule({
      controllers: [IdentityController, AdminController, TenancyController, Phase7Controller, InMemoryActivityController],
      providers: [
        { provide: IdentityService, useValue: new IdentityService(prisma, jwt, config as any, new SetupService(tenant), audit) },
        { provide: AdminService, useValue: admin },
        { provide: TenancyService, useValue: tenancy },
        { provide: AdminControlService, useValue: {} },
        { provide: Phase7Service, useValue: new Phase7Service(tenant, new SalesService(tenant, audit)) },
      ],
    }).compile();
    app = module.createNestApplication<NestFastifyApplication>(new FastifyAdapter(), { logger: false });
    app.setGlobalPrefix('api/v1');
    app.getHttpAdapter().getInstance().addHook('onRequest', async (req: any) => { req.context = { requestId: randomUUID() }; });
    const reflector = new Reflector();
    app.useGlobalGuards(new AuthGuard(reflector, jwt, config as any, prisma), new PermissionGuard(reflector));
    app.useGlobalInterceptors(new BusinessAuditInterceptor(audit));
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
  });
  afterAll(async () => { await app?.close(); await prisma?.$disconnect(); });

  it('allocates permanent unique nine-digit IDs during simultaneous master registrations', async () => {
    const businesses = await context(() => Promise.all(Array.from({ length: 8 }, (_, i) =>
      admin.createBusiness({ name: `Concurrent audit ${randomUUID()} ${i}`, category: 'Retail' },
        { userId: actorId, platformRole: 'SUPER_ADMIN', sessionId: randomUUID() }))));
    expect(new Set(businesses.map((b: any) => b.businessCode)).size).toBe(8);
    for (const b of businesses) expect(b.businessCode).toMatch(/^[1-9][0-9]{8}$/);
    business = businesses[0];
    expect(await allocateBusinessCode(prisma, business.id)).toBe(business.businessCode);
  });

  it('captures standalone, batch and transactional writes with the verified actor', async () => {
    await context(() => prisma.business.update({ where: { id: business.id }, data: { name: 'Renamed audited business' } }));
    await context(() => prisma.$transaction([
      prisma.business.update({ where: { id: business.id }, data: { legalName: 'Batch legal name' } }),
    ]));
    const principal = { userId: actorId, sessionId: randomUUID(), businessId: business.id, membershipRole: 'OWNER', platformRole: 'NONE' };
    const updated = await context(() => tenancy.updateCurrentTenant(principal, 'Permanent ID after rename'));
    expect(updated.businessCode).toBe(business.businessCode);
    const events = await prisma.auditLog.findMany({ where: { businessId: business.id, action: 'BUSINESSES_UPDATE' } });
    expect(events.length).toBeGreaterThanOrEqual(3);
    expect(events.every(e => e.actorId === actorId && e.requestId === requestId)).toBe(true);
    expect(events.some(e => e.changedFields.includes('legal_name'))).toBe(true);
  });

  it('rolls back both the record and its event', async () => {
    const before = await prisma.auditLog.count({ where: { businessId: business.id } });
    await expect(context(() => prisma.$transaction(async tx => {
      await tx.business.update({ where: { id: business.id }, data: { name: 'Rolled back name' } });
      throw new Error('Rollback audit fixture');
    }))).rejects.toThrow('Rollback audit fixture');
    expect(await prisma.auditLog.count({ where: { businessId: business.id } })).toBe(before);
    expect((await prisma.business.findUniqueOrThrow({ where: { id: business.id } })).name).toBe('Permanent ID after rename');
  });

  it('captures record creation and deletion, scopes exact search and paginates', async () => {
    const unit = await context(() => prisma.unit.create({ data: { id: randomUUID(), businessId: business.id, name: 'Audit test unit', code: randomUUID().slice(0, 8) } }));
    await context(() => prisma.unit.delete({ where: { id: unit.id } }));
    const result = await admin.getBusinessAuditLogsByCode(business.businessCode, { limit: 2 });
    expect(result.business.name).toBe('Permanent ID after rename');
    expect(result.items).toHaveLength(2);
    expect(result.items.every(e => e.businessId === business.id)).toBe(true);
    expect(result.items[0]?.action).toBe('UNITS_DELETE');
    expect(result.items[0]?.before).toMatchObject({ name: 'Audit test unit' });
    const next = await admin.getBusinessAuditLogsByCode(business.businessCode, { limit: 2, page: 2 });
    expect(next.items.every(e => !result.items.some(first => first.id === e.id))).toBe(true);
    await expect(admin.getBusinessAuditLogsByCode('123')).rejects.toThrow('Invalid Business ID');
    const allocated = await prisma.business.findUnique({ where: { businessCode: '100000001' } });
    if (!allocated) await expect(admin.getBusinessAuditLogsByCode('100000001')).rejects.toThrow('No business found');
  });

  it('rejects Business ID mutation and audit tampering', async () => {
    await expect(prisma.business.update({ where: { id: business.id }, data: { businessCode: '100000002' } })).rejects.toThrow('permanent');
    const event = await prisma.auditLog.findFirstOrThrow({ where: { businessId: business.id } });
    await expect(prisma.auditLog.update({ where: { id: event.id }, data: { businessId: null, actorRole: 'FORGED' } })).rejects.toThrow('append-only');
    await expect(prisma.auditLog.delete({ where: { id: event.id } })).rejects.toThrow('append-only');
    await expect(prisma.allocatedBusinessCode.delete({ where: { businessCode: business.businessCode } })).rejects.toThrow('permanent');
  });

  it('allocates at the database boundary for scripts that omit a Business ID', async () => {
    const id = randomUUID();
    const created = await prisma.business.create({ data: { id, name: 'Database allocated business', slug: `db-allocated-${id}` } });
    expect(created.businessCode).toMatch(/^[1-9][0-9]{8}$/);
    expect(await allocateBusinessCode(prisma, id)).toBe(created.businessCode);
    await requestAuditStorage.run({ actorId, actorRole: 'OWNER', requestId: 'client-correlation-id',
      sourcePanel: 'BUSINESS_PANEL', auditRecordedCount: 0 }, () =>
      prisma.business.update({ where: { id }, data: { name: 'Non-UUID correlation ID is supported' } }));
  });

  it('denies business users the master audit route', () => {
    const guard = new SuperAdminGuard();
    expect(() => guard.canActivate({ switchToHttp: () => ({ getRequest: () => ({ context: { principal: { userId: actorId, businessId: business.id, platformRole: 'NONE' } } }) }) } as any)).toThrow('Super administrator access required');
  });

  it('audits legacy SQL tables and child records with no business_id', async () => {
    await prisma.$executeRawUnsafe('CREATE TABLE IF NOT EXISTS audit_legacy_records_test (id text PRIMARY KEY, business_id text NOT NULL, value text)');
    await prisma.$executeRawUnsafe('CREATE TABLE IF NOT EXISTS audit_legacy_children_test (id text PRIMARY KEY, parent_id text REFERENCES audit_legacy_records_test(id), value text)');
    await prisma.$executeRaw`SELECT install_business_audit_triggers()`;
    const id = randomUUID();
    await context(() => prisma.$executeRaw`INSERT INTO audit_legacy_records_test(id,business_id,value) VALUES(${id},${business.id},'Before')`);
    await context(() => prisma.$queryRaw`INSERT INTO audit_legacy_children_test(id,parent_id,value) VALUES(${id},${id},'Child') RETURNING id`);
    await context(() => prisma.$executeRaw`UPDATE audit_legacy_records_test SET value='After' WHERE id=${id}`);
    await context(() => prisma.$executeRaw`DELETE FROM audit_legacy_children_test WHERE id=${id}`);
    await context(() => prisma.$executeRaw`DELETE FROM audit_legacy_records_test WHERE id=${id}`);
    const events = await prisma.auditLog.findMany({ where: { businessId: business.id, recordId: id,
      entityType: { in: ['audit_legacy_records_test', 'audit_legacy_children_test'] } } });
    expect(events).toHaveLength(5);
    expect(events.every(e => e.actorId === actorId && e.businessCode === business.businessCode)).toBe(true);
    expect(events.find(e => e.action === 'AUDIT_LEGACY_RECORDS_TEST_UPDATE')?.before).toMatchObject({ value: 'Before' });
    await prisma.$executeRawUnsafe('DROP TABLE audit_legacy_children_test');
    await prisma.$executeRawUnsafe('DROP TABLE audit_legacy_records_test');
  });

  it('registers concurrently over HTTP, isolates tenants, and audits offline acceptance once', async () => {
    const registration = (index: number) => ({ name: 'Audit owner', email: `${randomUUID()}@audit.example`,
      phone: `+91${String(Date.now()).slice(-8)}${index}`, password: 'Audit-pass-4391',
      businessName: `HTTP audit ${randomUUID()}`, category: 'Retail', deviceId: randomUUID(), platform: 'WEB' });
    const dto = registration(1);
    const responses = await Promise.all([dto, registration(2)].map(payload =>
      app.inject({ method: 'POST', url: '/api/v1/auth/register/business', payload })));
    for (const response of responses) expect(response.statusCode).toBe(201);
    const first = responses[0]!.json();
    const other = responses[1]!.json();
    expect(first.user.business.businessCode).toMatch(/^[1-9][0-9]{8}$/);
    expect(first.user.business.businessCode).not.toBe(other.user.business.businessCode);
    const token = first.tokens.accessToken;
    const otherToken = other.tokens.accessToken;
    const headers = { authorization: `Bearer ${token}` };
    const tenantId = first.user.business.id;
    const code = first.user.business.businessCode;
    expect((await app.inject({ method: 'POST', url: '/api/v1/auth/register/business', payload: dto })).statusCode).toBe(409);
    expect((await app.inject({ method: 'GET', url: `/api/v1/admin/businesses/${code}/audit-logs`, headers: { authorization: `Bearer ${otherToken}` } })).statusCode).toBe(403);
    expect((await app.inject({ method: 'GET', url: `/api/v1/admin/businesses/${code}/audit-logs` })).statusCode).toBe(401);
    const current = await app.inject({ method: 'GET', url: `/api/v1/tenancy/current?businessId=${tenantId}`, headers: { authorization: `Bearer ${otherToken}` } });
    expect(current.json().businessCode).toBe(other.user.business.businessCode);
    const rename = await app.inject({ method: 'PATCH', url: '/api/v1/tenancy/current', headers, payload: { name: 'Renamed over HTTP' } });
    expect(rename.statusCode).toBe(200);
    expect(rename.json().businessCode).toBe(code);
    const memory = await app.inject({ method: 'POST', url: '/api/v1/business/audit-test', headers,
      payload: { name: 'In-memory action', password: 'Never-store-this-password' } });
    expect(memory.statusCode).toBe(201);
    const memoryEvent = await prisma.auditLog.findFirstOrThrow({ where: { businessId: tenantId, recordId: memory.json().id } });
    expect(memoryEvent.actorId).toBe(first.user.id);
    expect(memoryEvent.after).toMatchObject({ name: 'In-memory action', password: '[REDACTED]' });

    const branch = await prisma.branch.findFirstOrThrow({ where: { businessId: tenantId } });
    const terminal = await prisma.billingTerminal.findFirstOrThrow({ where: { businessId: tenantId } });
    const unit = await prisma.unit.findFirstOrThrow({ where: { businessId: tenantId } });
    await prisma.businessTaxProfile.create({ data: { id: randomUUID(), businessId: tenantId,
      stateCode: '21', defaultPlaceOfSupply: '21', registration: 'UNREGISTERED', effectiveFrom: new Date('2020-01-01') } });
    const item = await prisma.item.create({ data: { id: randomUUID(), businessId: tenantId, baseUnitId: unit.id, name: 'Offline service', kind: 'SERVICE', tracksStock: false } });
    const variant = await prisma.itemVariant.create({ data: { id: randomUUID(), businessId: tenantId, itemId: item.id, name: 'Standard', sku: randomUUID() } });
    const terminalResponse = await app.inject({ method: 'POST', url: '/api/v1/business/phase7/offline/terminals', headers,
      payload: { branchId: branch.id, terminalId: terminal.id, deviceId: randomUUID(), label: 'Audit offline' } });
    expect(terminalResponse.statusCode).toBe(201);
    const offline = terminalResponse.json();
    const operationId = randomUUID();
    const payload = { offlineTerminalId: offline.id, terminalSecret: offline.terminalSecret, operations: [{ clientOperationId: operationId,
      operationType: 'FINALIZE_SALE', occurredAt: new Date().toISOString(), payload: { branchId: branch.id, terminalId: terminal.id,
        channel: 'COUNTER', placeOfSupply: '21', lines: [{ variantId: variant.id, unitId: unit.id, quantity: '1', unitPrice: '10' }], payments: [{ method: 'CASH', amount: '10' }] } }] };
    const accepted = await app.inject({ method: 'POST', url: '/api/v1/business/phase7/offline/sync', headers, payload });
    expect(accepted.json().results[0].status).toBe('APPLIED');
    const count = await prisma.auditLog.count({ where: { businessId: tenantId } });
    const replay = await app.inject({ method: 'POST', url: '/api/v1/business/phase7/offline/sync', headers, payload });
    expect(replay.json().results[0].status).toBe('APPLIED');
    expect(await prisma.auditLog.count({ where: { businessId: tenantId } })).toBe(count);
    expect(await prisma.salesDocument.count({ where: { businessId: tenantId, idempotencyKey: `offline:${operationId}` } })).toBe(1);
    await prisma.user.update({ where: { id: first.user.id }, data: { platformRole: 'SUPER_ADMIN' } });
    const search = await app.inject({ method: 'GET', url: `/api/v1/admin/businesses/${code}/audit-logs?limit=100`, headers });
    expect(search.statusCode).toBe(200);
    expect(search.json().business.name).toBe('Renamed over HTTP');
    expect(search.json().items.every((e: any) => e.businessCode === code)).toBe(true);
    expect(search.json().items.some((e: any) => e.actorId === first.user.id && e.action === 'BUSINESS_PROFILE_UPDATED')).toBe(true);
    const serialized = JSON.stringify(search.json());
    expect(serialized).not.toContain(dto.password);
    expect(serialized).not.toContain(offline.terminalSecret);
  }, 30000);
});
