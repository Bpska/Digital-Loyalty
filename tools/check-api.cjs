/* Full application HTTP smoke audit. Run after building apps/api and migrating
 * a disposable localhost database whose name includes api_audit.
 * DATABASE_URL, DIRECT_URL and both Redis URLs must point to isolated services.
 * Results contain route/status evidence, never credentials or response tokens.
 */
require('reflect-metadata');
const { randomUUID } = require('node:crypto');
const { mkdirSync, readFileSync, writeFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { ModulesContainer, Reflector } = require('@nestjs/core');
const { PATH_METADATA, METHOD_METADATA } = require('@nestjs/common/constants');
const { RequestMethod } = require('@nestjs/common');
const { SwaggerModule, DocumentBuilder } = require('@nestjs/swagger');

async function main() {
  const database = new URL(process.env.DATABASE_URL || 'file:missing');
  if (!['127.0.0.1', 'localhost'].includes(database.hostname) || !database.pathname.includes('api_audit')) {
    throw new Error('Use an isolated localhost database with api_audit in its name');
  }
  for (const name of ['REDIS_CACHE_URL', 'REDIS_QUEUE_URL']) {
    const redis = new URL(process.env[name] || 'file:missing');
    if (!['127.0.0.1', 'localhost'].includes(redis.hostname) || !redis.port || redis.port === '6379') {
      throw new Error(`${name} must use an isolated localhost Redis port`);
    }
  }
  process.env.NODE_ENV = 'test';
  process.env.JWT_ACCESS_SECRET = 'isolated-api-audit-secret-at-least-32-characters';
  process.env.FCM_SERVICE_ACCOUNT_JSON = '';
  const { createApplication } = require('../apps/api/dist/bootstrap');
  const { PrismaService } = require('../apps/api/dist/database/prisma.service');
  const app = await createApplication();
  const results = [];
  const reflector = new Reflector();
  const fallbackId = randomUUID();
  const stamp = `${Date.now()}-${randomUUID().slice(0, 8)}`;
  const record = (phase, method, path, response, expected) => {
    const pass = expected.includes(response.statusCode);
    let error;
    if (!pass) {
      try { error = response.json().error; } catch { error = response.body.slice(0, 200); }
    }
    results.push({ phase, method, path, status: response.statusCode, expected, pass, ...(error ? { error } : {}) });
    return response;
  };
  const request = (method, url, token, payload, extraHeaders = {}) => app.inject({
    method, url, headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...extraHeaders },
    ...(payload === undefined ? {} : { payload }),
  });
  const check = async (phase, method, path, expected, token, payload, headers) =>
    record(phase, method, path, await request(method, path, token, payload, headers), expected);
  try {
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
    const prisma = app.get(PrismaService);
    const routes = [];
    const array = value => Array.isArray(value) ? value : [value];
    for (const module of app.get(ModulesContainer).values()) {
      for (const wrapper of module.controllers.values()) {
        const type = wrapper.metatype;
        if (!type) continue;
        for (const name of Object.getOwnPropertyNames(type.prototype)) {
          const handler = type.prototype[name];
          if (typeof handler !== 'function' || !Reflect.hasMetadata(METHOD_METADATA, handler)) continue;
          const method = RequestMethod[Reflect.getMetadata(METHOD_METADATA, handler)];
          for (const base of array(Reflect.getMetadata(PATH_METADATA, type) || '')) {
            for (const suffix of array(Reflect.getMetadata(PATH_METADATA, handler) || '')) {
              const path = `/api/v1/${base}/${suffix}`.replace(/\/+/g, '/').replace(/\/$/, '');
              routes.push({ method, path, public: reflector.getAllAndOverride('isPublicRoute', [handler, type]) === true });
            }
          }
        }
      }
    }
    const document = SwaggerModule.createDocument(app, new DocumentBuilder().setTitle('API audit').setVersion('1').build());
    mkdirSync(resolve('.local'), { recursive: true });
    writeFileSync(resolve('.local/api-audit-openapi.json'), JSON.stringify(document, null, 2));
    // Every registered application route is checked without credentials; protected
    // routes are also checked with an invalid JWT, across every HTTP method.
    for (const route of routes) {
      const path = route.path.replace(/:[A-Za-z0-9_]+/g, fallbackId);
      await check('anonymous', route.method, path, route.public ? [200, 201, 202, 400, 401, 403, 404] : [401], undefined,
        ['POST', 'PUT', 'PATCH'].includes(route.method) ? {} : undefined);
      if (!route.public) await check('invalid-jwt', route.method, path, [401], 'invalid.audit.token',
        ['POST', 'PUT', 'PATCH'].includes(route.method) ? {} : undefined);
    }
    const password = `Audit-only-${randomUUID()}!`;
    const register = async (kind, category, index) => {
      const payload = {
        name: `API audit ${kind} ${index}`, email: `audit-${stamp}-${index}@example.test`,
        phone: `+9190${String(Date.now()).slice(-7)}${index}`, password,
        deviceId: `audit-${stamp}-${index}`, platform: 'WEB',
        ...(kind === 'business' ? { businessName: `Audit ${category} ${stamp}`, category } : {}),
      };
      const response = await check('registration', 'POST', `/api/v1/auth/register/${kind}`, [201], undefined, payload);
      if (response.statusCode !== 201) throw new Error(`Audit fixture registration failed: ${response.body}`);
      return { ...response.json(), email: payload.email };
    };
    const customer = await register('customer', undefined, 1);
    const cafe = await register('business', 'CAFE', 2);
    const hotel = await register('business', 'HOTEL', 3);
    const token = fixture => fixture.tokens.accessToken;
    // Exercise every privileged HTTP method with a customer session. Anonymous
    // probes alone do not establish realm/role authorization for mutations.
    for (const route of routes.filter(r => !r.public && (
      r.path.startsWith('/api/v1/business') || r.path.startsWith('/api/v1/admin') ||
      r.path.startsWith('/api/v1/branches') || /^\/api\/v1\/tenancy\/(staff|modules|audit-logs)/.test(r.path)
    ))) {
      await check('customer-privileged-denial', route.method,
        route.path.replace(/:[A-Za-z0-9_]+/g, fallbackId), [403], token(customer),
        /^(POST|PUT|PATCH)$/.test(route.method) ? {} : undefined,
        { 'idempotency-key': randomUUID() });
    }
    // These routes are called by the checked-in web authentication clients.
    // An invalid body should reach validation, rather than an absent route.
    for (const path of ['/auth/otp/send', '/auth/otp/verify', '/auth/forgot-password', '/auth/reset-password', '/auth/google']) {
      await check('web-auth-contract', 'POST', `/api/v1${path}`, [400, 401, 422], undefined, {});
    }
    const loginBody = (fixture, value = password) => ({ email: fixture.email, password: value, deviceId: `audit-${stamp}`, platform: 'WEB' });
    await check('login', 'POST', '/api/v1/auth/login', [201], undefined, loginBody(customer));
    for (const wrong of ['Password123!', 'Restaurant@123', 'Kirana@123', 'Pharmacy@123', 'Owner@123', 'subra@09']) {
      await check('wrong-password', 'POST', '/api/v1/auth/login', [401], undefined, loginBody(customer, wrong));
    }
    const branches = await request('GET', '/api/v1/branches', token(cafe));
    const branchId = branches.json()[0]?.id || fallbackId;
    const setup = await check('setup', 'POST', '/api/v1/business/setup', [201], token(cafe), {
      branch: { name: 'Audit branch', addressLine1: '12 Audit Road', city: 'Bhubaneswar', state: 'Odisha', postalCode: '751001' },
      tax: { stateCode: '21', registration: 'UNREGISTERED' }, tables: { count: 1, capacity: 4 },
    });
    const activeBranchId = setup.json().branch?.id || branchId;
    const propertyResponse = await check('hotel-setup', 'POST', '/api/v1/business/hotel/properties', [201], token(hotel), {
      name: 'Audit hotel', slug: `audit-${stamp}`, addressLine1: '12 Audit Road', city: 'Bhubaneswar', state: 'Odisha', postalCode: '751001',
    }, { 'idempotency-key': randomUUID() });
    const propertyId = propertyResponse.json().id || fallbackId;
    await check('night-audit-readiness', 'POST', `/api/v1/business/hotel/operations/night-audit/execute?propertyId=${propertyId}`,
      [200, 201, 202], token(hotel), { businessDate: new Date().toISOString().slice(0, 10) },
      { 'idempotency-key': randomUUID() });
    const media = await check('hotel-media-create', 'POST', `/api/v1/business/hotel/storefront/media?propertyId=${propertyId}`, [201], token(hotel), { url: 'https://example.test/audit.jpg' });
    const mediaPath = `/api/v1/business/hotel/storefront/media/${media.json().id}`;
    await check('foreign-hotel-media-denial', 'DELETE', mediaPath, [404], token(cafe));
    await check('hotel-media-delete', 'DELETE', mediaPath, [200], token(hotel));
    const maintenance = await check('hotel-maintenance-create', 'POST', `/api/v1/business/hotel/operations/maintenance?propertyId=${propertyId}`, [201], token(hotel), { roomNumber: '101', issueDescription: 'Audit fixture' });
    const maintenancePath = `/api/v1/business/hotel/operations/maintenance/${maintenance.json().id}`;
    await check('foreign-hotel-maintenance-denial', 'PATCH', maintenancePath, [404], token(cafe), { status: 'RESOLVED' });
    await check('hotel-maintenance-update', 'PATCH', maintenancePath, [200], token(hotel), { status: 'RESOLVED' });
    const thread = await prisma.hotelInboxThread.create({ data: { id: randomUUID(), propertyId, guestName: 'Audit guest' } });
    await check('foreign-hotel-inbox-denial', 'POST', '/api/v1/business/hotel/inbox/messages', [404], token(cafe), { threadId: thread.id, message: 'Audit message' });
    await check('hotel-inbox-message', 'POST', '/api/v1/business/hotel/inbox/messages', [201], token(hotel), { threadId: thread.id, message: 'Audit message' });
    const grcBookingId = randomUUID();
    await prisma.hotelDigitalGrcRecord.create({ data: { id: randomUUID(), propertyId, bookingId: grcBookingId, guestName: 'Audit guest' } });
    await check('hotel-grc-read', 'GET', `/api/v1/business/hotel/grc/${grcBookingId}`, [200], token(hotel));
    const foreignGrcPath = `/api/v1/business/hotel/grc/${grcBookingId}`;
    const foreignGrc = await request('GET', foreignGrcPath, token(cafe));
    record('foreign-hotel-grc-denial', 'GET', foreignGrcPath, foreignGrc, !foreignGrc.body || foreignGrc.body === 'null' ? [200] : [404]);
    await check('missing-grc-booking', 'POST', `/api/v1/business/hotel/grc?propertyId=${propertyId}`, [404], token(hotel), { bookingId: fallbackId, guestName: 'Audit guest' });
    for (const route of routes.filter(r => r.method === 'GET' && !r.public)) {
      const base = route.path.replace(/:propertyId\b/g, propertyId).replace(/:businessId\b/g, cafe.user.business.id).replace(/:branchId\b/g, activeBranchId).replace(/:[A-Za-z0-9_]+/g, fallbackId);
      if (route.path.startsWith('/api/v1/admin')) {
        await check('customer-admin-denial', 'GET', base, [403], token(customer));
        continue;
      }
      if (route.path.startsWith('/api/v1/business') || /^\/api\/v1\/tenancy\/(staff|modules|audit-logs)$/.test(route.path) || route.path.startsWith('/api/v1/branches')) {
        await check('customer-business-denial', 'GET', base, [403], token(customer));
      }
      const isHotel = route.path.startsWith('/api/v1/business/hotel');
      const principal = route.path.startsWith('/api/v1/customer') ? customer : isHotel ? hotel : cafe;
      const parameters = document.paths[route.path.replace(/:([A-Za-z0-9_]+)/g, '{$1}')]?.get?.parameters || [];
      const query = new URLSearchParams();
      for (const param of parameters) {
        if (param.in === 'query' && param.name === 'propertyId') query.set('propertyId', propertyId);
        if (param.in === 'query' && param.name === 'branchId') query.set('branchId', activeBranchId);
      }
      const path = `${base}${query.size ? `?${query}` : ''}`;
      await check('authenticated-read', 'GET', path, [200, 400, 404], token(principal));
      // Only substitute UUID identifiers; reconciliation keys and slugs may be
      // arbitrary strings. Malformed IDs must never reach a database 500.
      if (/:(?:id|[A-Za-z]+Id)\b/.test(route.path)) {
        const invalid = route.path.replace(/:(?:id|[A-Za-z]+Id)\b/g, 'not-a-uuid');
        await check('malformed-read-id', 'GET', `${invalid}${query.size ? `?${query}` : ''}`,
          [400, 403, 404], token(principal));
      }
      if (isHotel && query.has('propertyId')) {
        const foreign = await request('GET', path, token(cafe));
        // Tenant-scoped collection queries may safely return an empty array.
        const emptyCollection = foreign.statusCode === 200 && Array.isArray(foreign.json()) && foreign.json().length === 0;
        record('foreign-hotel-property-denial', 'GET', path, foreign, emptyCollection ? [200] : [403, 404]);
      }
    }
    for (const route of routes.filter(r => /^(POST|PUT|PATCH)$/.test(r.method) && r.path.startsWith('/api/v1/business'))) {
      const path = route.path.replace(/:propertyId\b/g, propertyId).replace(/:[A-Za-z0-9_]+/g, fallbackId);
      await check('empty-business-body', route.method, path, [200, 201, 202, 400, 404, 409, 422],
        token(route.path.startsWith('/api/v1/business/hotel') ? hotel : cafe), {}, { 'idempotency-key': randomUUID() });
    }
    await check('staff-valid-body', 'POST', '/api/v1/tenancy/staff/invite', [201], token(cafe), {
      name: 'Audit staff', email: `staff-${stamp}@example.test`, role: 'STAFF',
    });
    await check('module-valid-body', 'POST', '/api/v1/tenancy/modules', [201], token(cafe), { moduleKey: 'clinic', enabled: false });
    await check('missing-staff', 'DELETE', `/api/v1/tenancy/staff/${fallbackId}`, [404], token(cafe));
    for (const route of routes.filter(r => /^(POST|PUT|PATCH)$/.test(r.method) && r.path.startsWith('/api/v1/customer'))) {
      await check('empty-customer-body', route.method, route.path.replace(/:[A-Za-z0-9_]+/g, fallbackId), [200, 201, 202, 400, 404, 409, 422], token(customer), {}, { 'idempotency-key': randomUUID() });
    }
    // The guard must use the current database role, even when the JWT was issued
    // while the membership was an owner.
    await prisma.membership.updateMany({ where: { businessId: cafe.user.business.id }, data: { role: 'STAFF' } });
    await check('staff-permission-denial', 'POST', '/api/v1/tenancy/staff/invite', [403], token(cafe), {});
    await check('staff-permission-denial', 'POST', '/api/v1/tenancy/modules', [403], token(cafe), {});
    await prisma.user.update({ where: { id: customer.user.id }, data: { platformRole: 'SUPER_ADMIN' } });
    for (const route of routes.filter(r => r.method === 'GET' && r.path.startsWith('/api/v1/admin'))) {
      await check('admin-read', 'GET', route.path.replace(/:[A-Za-z0-9_]+/g, fallbackId), [200, 400, 404], token(customer));
    }
    for (const path of ['/admin/businesses', '/admin/users', '/admin/transactions', '/admin/audit-logs']) {
      for (const query of ['page=invalid', 'page=-1', 'limit=invalid', 'limit=-1', 'limit=1000000']) {
        await check('admin-invalid-pagination', 'GET', `/api/v1${path}?${query}`, [400], token(customer));
      }
    }
    for (const [method, path, payload] of [
      ['POST', '/admin/businesses', {}],
      ['POST', '/admin/subscriptions/plans', {}],
      ['PATCH', `/admin/businesses/${fallbackId}/status`, { status: 'INVALID' }],
      ['PATCH', `/admin/users/${fallbackId}/status`, { isActive: 'yes' }],
    ]) {
      await check('admin-invalid-body', method, `/api/v1${path}`, [400], token(customer), payload);
    }
    const refresh = await check('refresh', 'POST', '/api/v1/auth/refresh', [201], undefined, { refreshToken: hotel.tokens.refreshToken });
    await check('refresh-reuse', 'POST', '/api/v1/auth/refresh', [401], undefined, { refreshToken: hotel.tokens.refreshToken });
    if (refresh.statusCode === 201) await check('revoked-session', 'GET', '/api/v1/auth/me', [401], refresh.json().accessToken);
    const committedContract = JSON.parse(readFileSync(resolve('packages/contracts/openapi.json'), 'utf8'));
    const operations = contract => Object.entries(contract.paths).flatMap(([path, item]) =>
      Object.keys(item).filter(method => /^(get|post|put|patch|delete|options|head)$/.test(method))
        .map(method => `${method.toUpperCase()} ${path}`));
    const committedOperations = new Set(operations(committedContract));
    const currentOperations = new Set(operations(document));
    const report = {
      executedAt: new Date().toISOString(), routeCount: routes.length, probeCount: results.length,
      passed: results.filter(r => r.pass).length, failed: results.filter(r => !r.pass).length, routes, results,
      contractDrift: {
        committedPathCount: Object.keys(committedContract.paths).length,
        currentPathCount: Object.keys(document.paths).length,
        undocumentedOperations: [...currentOperations].filter(operation => !committedOperations.has(operation)),
        removedOperations: [...committedOperations].filter(operation => !currentOperations.has(operation)),
      },
      limitations: ['Smoke checks verify routing, guards and basic validation; they do not prove every business workflow.', 'Payment provider, SMTP, push delivery and production Nginx/TLS are not exercised.'],
    };
    mkdirSync(resolve('docs/integration'), { recursive: true });
    writeFileSync(resolve('docs/integration/api-audit-results.json'), `${JSON.stringify(report, null, 2)}\n`);
    console.log(JSON.stringify({ routeCount: report.routeCount, probeCount: report.probeCount, passed: report.passed, failed: report.failed, failures: results.filter(r => !r.pass) }, null, 2));
    if (report.failed) process.exitCode = 1;
  } finally {
    await app.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
