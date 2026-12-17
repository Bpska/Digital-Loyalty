import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { AuthGuard } from '../../common/auth/auth.guard';
import { PermissionGuard } from '../../common/auth/permission.guard';
import { StaffPanelGuard } from '../../common/auth/staff-panel.guard';
import { HotelExtranetController } from './hotel-extranet.controller';
import { HotelExtranetService } from './hotel-extranet.service';
import { CreatePackageDto } from './dto/hotel-extranet.dto';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

jest.mock('uuid', () => ({ v7: () => '10000000-0000-4000-8000-000000000099' }));
const ids = ['10000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000004'];

describe('packages workspace/property HTTP reads', () => {
  let app: NestFastifyApplication;
  let ownerToken: string, foreignToken: string;
  let databaseFailure = false;
  const properties = ids.map((id, i) => ({ id, businessId: i === 3 ? 'business-b' : 'business-a' }));
  const packages = [
    { id: 'package-a', propertyId: ids[0], name: 'Saved stay package', price: 4200, durationNights: 2, description: null, roomTypeId: null, includedServices: null, validFrom: null, validTo: null, isActive: true },
    { id: 'package-a2', propertyId: ids[0], name: 'Saved breakfast package', price: 3200, durationNights: 1, description: null, roomTypeId: null, includedServices: ['Breakfast', { legacy: 'invalid entry' }], validFrom: null, validTo: null, isActive: false },
    { id: 'package-b', propertyId: ids[1], name: 'Saved alternate hotel package', price: 5000, durationNights: 3, description: null, roomTypeId: null, includedServices: [], validFrom: null, validTo: null, isActive: true },
  ];
  const findPackages = jest.fn(async ({ where }) => {
    if (databaseFailure) throw Object.assign(new Error('Fixture database query failed'), { code: 'P2021' });
    return packages.filter(pkg => pkg.propertyId === where.propertyId);
  });
  const tx = {
    hotelProperty: { findFirst: async ({ where }: any) => properties.find(p => (!where.id || p.id === where.id) && p.businessId === where.businessId) || null },
    hotelPackage: {
      findMany: findPackages,
      findFirst: async ({ where }: any) => packages.find(pkg => pkg.id === where.id && properties.find(property => property.id === pkg.propertyId)?.businessId === where.property.businessId) || null,
      delete: jest.fn(), update: jest.fn(),
    },
  };
  const tenant = { forTenant: async (_id: string, work: (client: typeof tx) => unknown) => work(tx) };
  const service = new HotelExtranetService(tenant as never);
  beforeAll(async () => {
    const module = await Test.createTestingModule({ controllers: [HotelExtranetController], providers: [{ provide: HotelExtranetService, useValue: service }] }).compile();
    app = module.createNestApplication<NestFastifyApplication>(new FastifyAdapter(), { logger: false });
    app.setGlobalPrefix('api/v1');
    app.getHttpAdapter().getInstance().addHook('onRequest', (req: any, _reply: any, done: () => void) => { req.context = { requestId: 'qa07' }; done(); });
    const secret = 'qa07-local-dummy-jwt-secret-at-least-32-chars';
    const jwt = new JwtService({ secret, signOptions: { issuer: 'qa07', audience: 'qa07-web', expiresIn: '1h' } });
    const db = {
      authSession: { findFirst: async () => ({ id: 'dummy-session' }) },
      user: { findFirst: async ({ where }: any) => ({ id: where.id, platformRole: 'NONE' }) },
      membership: { findFirst: async () => ({ role: 'OWNER' }) },
    };
    const config = { get: (key: string) => ({ JWT_ACCESS_SECRET: secret, JWT_ISSUER: 'qa07', JWT_AUDIENCE: 'qa07-web' } as Record<string, string>)[key] };
    const reflector = new Reflector();
    app.useGlobalGuards(new AuthGuard(reflector, jwt, config as never, db as never), new StaffPanelGuard(db as never), new PermissionGuard(reflector));
    await app.init(); await app.getHttpAdapter().getInstance().ready();
    ownerToken = await jwt.signAsync({ sub: 'dummy-owner-a', sessionId: 'session-a', businessId: 'business-a', platformRole: 'NONE' });
    foreignToken = await jwt.signAsync({ sub: 'dummy-owner-b', sessionId: 'session-b', businessId: 'business-b', platformRole: 'NONE' });
  });
  beforeEach(() => { databaseFailure = false; findPackages.mockClear(); });
  afterAll(async () => { await app?.close(); });
  const read = (id?: string, token = ownerToken) => app.inject({ method: 'GET', url: '/api/v1/business/hotel/packages' + (id ? `?propertyId=${id}` : ''), headers: token ? { authorization: `Bearer ${token}` } : {} });

  it('returns saved canonical prices/durations with safe optional services', async () => {
    const result = await read(ids[0]); expect(result.statusCode).toBe(200);
    expect(result.json()).toEqual(expect.arrayContaining([
      expect.objectContaining({ name: 'Saved stay package', price: 4200, durationNights: 2, description: null, includedServices: [], validFrom: null, validTo: null }),
      expect.objectContaining({ name: 'Saved breakfast package', includedServices: ['Breakfast'], isActive: false }),
    ]));
    expect(findPackages).toHaveBeenCalledWith({ where: { propertyId: ids[0] }, orderBy: [{ createdAt: 'desc' }, { id: 'asc' }] });
  });
  it('returns 200 and an empty list for an accessible property without packages', async () => {
    const result = await read(ids[2]); expect(result.statusCode).toBe(200); expect(result.json()).toEqual([]);
  });
  it('switching properties returns only each selected property?s saved packages', async () => {
    for (const [id, count] of [[ids[0], 2], [ids[1], 1], [ids[2], 0], [ids[0], 2]] as const) {
      const result = await read(id); expect(result.statusCode).toBe(200);
      expect(result.json()).toHaveLength(count); expect(result.json().every((pkg: any) => pkg.propertyId === id)).toBe(true);
    }
  });
  it('retains owned default-property behavior for the original URL without query params', async () => {
    expect((await read()).statusCode).toBe(200);
    expect(findPackages).toHaveBeenCalledWith(expect.objectContaining({ where: { propertyId: ids[0] } }));
  });
  it('preserves workspace isolation/authentication and validates selected property ids', async () => {
    expect((await read(ids[0], '')).statusCode).toBe(401);
    expect((await read(ids[0], foreignToken)).statusCode).toBe(404);
    expect((await read(ids[3])).statusCode).toBe(404);
    expect((await read('bad-property-id')).statusCode).toBe(400);
    await expect(service.getPackages('')).rejects.toThrow('Business membership is required');
  });
  it('returns a genuine query failure as 500 instead of empty packages', async () => {
    databaseFailure = true;
    const result = await read(ids[0]); expect(result.statusCode).toBe(500); expect(result.json()).not.toEqual([]);
  });
  it('retains scoped toggle and delete access rules', async () => {
    await expect(service.togglePackage('business-b', 'package-a', false)).rejects.toThrow('Package not found');
    await expect(service.deletePackage('business-b', 'package-a')).rejects.toThrow('Package not found');
    expect(tx.hotelPackage.update).not.toHaveBeenCalled(); expect(tx.hotelPackage.delete).not.toHaveBeenCalled();
  });
  it('accepts canonical form fields and rejects non-text services for new packages', async () => {
    expect(await validate(plainToInstance(CreatePackageDto, { name: 'Dummy stay', price: 4200, durationNights: 2, includedServices: ['Breakfast'] }))).toHaveLength(0);
    expect((await validate(plainToInstance(CreatePackageDto, { name: 'Dummy stay', price: 4200, includedServices: [{ unsupported: true }] }))).length).toBeGreaterThan(0);
  });
});
