import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { mkdtempSync, mkdirSync, writeFileSync, unlinkSync, rmdirSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { AuthGuard } from '../../common/auth/auth.guard';
import { PermissionGuard } from '../../common/auth/permission.guard';
import { StaffPanelGuard } from '../../common/auth/staff-panel.guard';
import { TenantPrismaService } from '../../database/tenant-prisma.service';
import { HotelPrivateMediaController } from './hotel-private-media.controller';
import { HotelPrivateMediaService } from './hotel-private-media.service';

describe('private room and category media HTTP delivery', () => {
  const ids = ['10000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000003'];
  const secret = 'qa04-dummy-test-secret-at-least-32-characters';
  const jwt = new JwtService({ secret, signOptions: { issuer: 'qa04', audience: 'qa04-web', expiresIn: '1h' } });
  const rows = ids.map((id, index) => ({ id, businessId: 'hotel-a', url: `/uploads/hotel/${index}.png` }));
  let app: NestFastifyApplication;
  let directory: string;
  let cwd: jest.SpyInstance;
  let revoked: boolean;
  const tokens: Record<string, string> = {};
  const findAsset = jest.fn(async ({ where }) => {
    const row = rows.find(item => item.id === where.id && item.businessId === where.property.businessId);
    return row ? { url: row.url } : null;
  });
  const tx = { propertyMediaAsset: { findFirst: findAsset }, hotelPropertyMedia: { findFirst: jest.fn(async () => null) } };
  const bytes = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9ZfWQAAAAASUVORK5CYII=', 'base64');

  beforeAll(async () => {
    directory = mkdtempSync(join(tmpdir(), 'heylane-qa04-'));
    mkdirSync(join(directory, 'uploads', 'hotel'), { recursive: true });
    for (let i = 0; i < 3; i++) writeFileSync(join(directory, 'uploads', 'hotel', `${i}.png`), bytes);
    cwd = jest.spyOn(process, 'cwd').mockReturnValue(directory);
    const module = await Test.createTestingModule({ controllers: [HotelPrivateMediaController], providers: [HotelPrivateMediaService, { provide: TenantPrismaService, useValue: { forTenant: async (_id: string, work: (client: typeof tx) => unknown) => work(tx) } }] }).compile();
    app = module.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    app.setGlobalPrefix('api/v1');
    app.getHttpAdapter().getInstance().addHook('onRequest', (req: any, _reply: any, done: () => void) => { req.context = { requestId: 'qa04' }; done(); });
    const db = {
      authSession: { findFirst: async () => revoked ? null : { id: 'session' } },
      user: { findFirst: async ({ where }: any) => ({ id: where.id, platformRole: 'NONE' }) },
      membership: { findFirst: async ({ where }: any) => ({ role: where.userId.startsWith('staff') ? 'STAFF' : 'OWNER' }) },
      $queryRawUnsafe: async (_sql: string, userId: string) => [{ id: 'panel', panelName: 'Dummy panel', roleTag: 'STAFF', category: 'HOTEL', allowedItems: userId === 'staff-allowed' ? ['hotel-rooms'] : ['hotel-expenses'] }],
    };
    const config = { get: (key: string) => ({ JWT_ACCESS_SECRET: secret, JWT_ISSUER: 'qa04', JWT_AUDIENCE: 'qa04-web' } as Record<string, string>)[key] };
    const reflector = new Reflector();
    app.useGlobalGuards(new AuthGuard(reflector, jwt, config as never, db as never), new StaffPanelGuard(db as never), new PermissionGuard(reflector));
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
    for (const [name, businessId] of Object.entries({ owner: 'hotel-a', foreign: 'hotel-b', 'staff-allowed': 'hotel-a', 'staff-blocked': 'hotel-a' })) tokens[name] = await jwt.signAsync({ sub: name, sessionId: name, businessId, platformRole: 'NONE' });
  });
  beforeEach(() => { revoked = false; });
  afterAll(async () => {
    await app?.close(); cwd?.mockRestore();
    for (let i = 0; i < 3; i++) unlinkSync(join(directory, 'uploads', 'hotel', `${i}.png`));
    rmdirSync(join(directory, 'uploads', 'hotel')); rmdirSync(join(directory, 'uploads')); rmdirSync(directory);
  });
  const read = (id: string, account?: string, headers = {}) => app.inject({ method: 'GET', url: `/api/v1/business/hotel/private-media/${id}`, headers: { ...(account ? { authorization: `Bearer ${tokens[account]}` } : {}), ...headers } });

  it.each(ids)('serves a saved room/category photo to its owner after repeated requests %s', async id => {
    for (let visit = 0; visit < 2; visit++) {
      const result = await read(id, 'owner');
      expect(result.statusCode).toBe(200);
      expect(result.rawPayload).toEqual(bytes);
      expect(result.headers['content-type']).toContain('image/png');
      expect(result.headers['cache-control']).toBe('private, no-store');
    }
  });
  it('reproduces a plain image request without a bearer and rejects invalid tokens', async () => {
    expect((await read(ids[0]!)).statusCode).toBe(401);
    expect((await read(ids[0]!, undefined, { authorization: 'Bearer invalid' })).statusCode).toBe(401);
  });
  it.each(ids)('blocks another hotel from reading saved photo %s', async id => {
    const result = await read(id, 'foreign');
    expect(result.statusCode).toBe(404);
    expect(result.rawPayload).not.toEqual(bytes);
  });
  it('allows an assigned hotel staff panel and denies an unrelated staff panel', async () => {
    expect((await read(ids[0]!, 'staff-allowed')).statusCode).toBe(200);
    expect((await read(ids[0]!, 'staff-blocked')).statusCode).toBe(403);
  });
  it('denies a session immediately after sign-out/revocation', async () => {
    revoked = true;
    expect((await read(ids[0]!, 'owner')).statusCode).toBe(401);
  });
  it('uses a 404 for missing assets and missing files, not an auth failure', async () => {
    expect((await read('10000000-0000-4000-8000-000000000099', 'owner')).statusCode).toBe(404);
    const row = rows[0]!; const before = row.url; row.url = '/uploads/hotel/missing.png';
    try { expect((await read(row.id, 'owner')).statusCode).toBe(404); } finally { row.url = before; }
  });
  it('supports saved legacy property media with the same ownership filter', async () => {
    const legacyId = '10000000-0000-4000-8000-000000000088';
    tx.hotelPropertyMedia.findFirst.mockResolvedValueOnce({ key: '/uploads/hotel/0.png' } as never);
    expect((await read(legacyId, 'owner')).statusCode).toBe(200);
    expect(tx.hotelPropertyMedia.findFirst).toHaveBeenLastCalledWith({ where: { id: legacyId, property: { businessId: 'hotel-a' } }, select: { key: true } });
    expect((await read(legacyId, 'foreign')).statusCode).toBe(404);
  });
  it('refuses stored traversal and serves an authenticated byte range', async () => {
    const row = rows[0]!; const before = row.url; row.url = '/uploads/hotel/%2e%2e%2fsecret.png';
    try { expect((await read(row.id, 'owner')).statusCode).toBe(404); } finally { row.url = before; }
    const range = await read(row.id, 'owner', { range: 'bytes=0-7' });
    expect(range.statusCode).toBe(206); expect(range.rawPayload).toEqual(bytes.subarray(0, 8));
  });
});
