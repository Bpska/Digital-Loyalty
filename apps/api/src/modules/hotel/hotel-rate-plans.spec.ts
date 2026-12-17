import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { AuthGuard } from '../../common/auth/auth.guard';
import { PermissionGuard } from '../../common/auth/permission.guard';
import { StaffPanelGuard } from '../../common/auth/staff-panel.guard';
import { PackGuard } from '../../common/auth/pack.guard';
import { HotelController } from './hotel.controller';
import { HotelService } from './hotel.service';

jest.mock('uuid', () => ({ v7: () => '10000000-0000-4000-8000-000000000099' }));
const ids = ['10000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000004'];

describe('property rate-plan GET route', () => {
  let app: NestFastifyApplication;
  let ownerToken: string, foreignToken: string;
  let packEnabled = true;
  const properties = ids.map((id, i) => ({ id, businessId: i === 3 ? 'business-b' : 'business-a' }));
  const plans = [{ id: 'plan-a', propertyId: ids[0], name: 'Saved Flexible', roomTypes: [], isActive: true }, { id: 'plan-b', propertyId: ids[1], name: 'Saved Breakfast', roomTypes: [], isActive: true }, { id: 'plan-foreign', propertyId: ids[3], name: 'Foreign plan', roomTypes: [] }];
  const findPlans = jest.fn(async ({ where }) => plans.filter(plan => plan.propertyId === where.propertyId));
  const tx = {
    hotelProperty: { findFirst: async ({ where }: any) => properties.find(p => p.id === where.id && p.businessId === where.businessId) || null },
    hotelRatePlan: { findMany: findPlans },
    businessIndustryPack: { count: async () => packEnabled ? 1 : 0 },
  };
  const tenant = { forTenant: async (_id: string, work: (client: typeof tx) => unknown) => work(tx) };
  beforeAll(async () => {
    const service = new HotelService(tenant as never);
    const module = await Test.createTestingModule({ controllers: [HotelController], providers: [{ provide: HotelService, useValue: service }] }).compile();
    app = module.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    app.setGlobalPrefix('api/v1');
    app.getHttpAdapter().getInstance().addHook('onRequest', (req: any, _reply: any, done: () => void) => { req.context = { requestId: 'qa05' }; done(); });
    const secret = 'qa05-local-dummy-jwt-secret-at-least-32-chars';
    const jwt = new JwtService({ secret, signOptions: { issuer: 'qa05', audience: 'qa05-web', expiresIn: '1h' } });
    const db = {
      authSession: { findFirst: async () => ({ id: 'dummy-session' }) },
      user: { findFirst: async ({ where }: any) => ({ id: where.id, platformRole: 'NONE' }) },
      membership: { findFirst: async () => ({ role: 'OWNER' }) },
    };
    const config = { get: (key: string) => ({ JWT_ACCESS_SECRET: secret, JWT_ISSUER: 'qa05', JWT_AUDIENCE: 'qa05-web' } as Record<string, string>)[key] };
    const reflector = new Reflector();
    app.useGlobalGuards(new AuthGuard(reflector, jwt, config as never, db as never), new StaffPanelGuard(db as never), new PermissionGuard(reflector), new PackGuard(reflector, tenant as never));
    await app.init(); await app.getHttpAdapter().getInstance().ready();
    ownerToken = await jwt.signAsync({ sub: 'dummy-owner-a', sessionId: 'session-a', businessId: 'business-a', platformRole: 'NONE' });
    foreignToken = await jwt.signAsync({ sub: 'dummy-owner-b', sessionId: 'session-b', businessId: 'business-b', platformRole: 'NONE' });
  });
  beforeEach(() => { packEnabled = true; findPlans.mockClear(); });
  afterAll(async () => { await app?.close(); });
  const read = (id: string, token = ownerToken) => app.inject({ method: 'GET', url: `/api/v1/business/hotel/properties/${id}/rate-plans`, headers: token ? { authorization: `Bearer ${token}` } : {} });

  it('the original GET succeeds and returns saved linked plans for the selected property', async () => {
    const result = await read(ids[0]!);
    expect(result.statusCode).toBe(200); expect(result.json()).toEqual([plans[0]]);
    expect(findPlans).toHaveBeenCalledWith({ where: { propertyId: ids[0] }, include: { roomTypes: true }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] });
  });
  it('returns successful empty data for an accessible property without plans', async () => {
    const result = await read(ids[2]!);
    expect(result.statusCode).toBe(200); expect(result.json()).toEqual([]);
  });
  it('switching properties and back returns each selected property’s own saved plans', async () => {
    for (const [id, name] of [[ids[0], 'Saved Flexible'], [ids[1], 'Saved Breakfast'], [ids[0], 'Saved Flexible']]) {
      const result = await read(id!);
      expect(result.statusCode).toBe(200); expect(result.json().map((plan: any) => plan.name)).toEqual([name]);
    }
  });
  it('distinguishes property lookup 404 from an absent route and never replaces it with empty data', async () => {
    for (const id of [ids[3], '10000000-0000-4000-8000-000000000098']) {
      const result = await read(id!);
      expect(result.statusCode).toBe(404); expect(result.json().message).toBe('Property not found');
    }
    expect(findPlans).not.toHaveBeenCalled();
  });
  it('preserves tenant isolation, authentication, pack access, and UUID validation', async () => {
    expect((await read(ids[0]!, foreignToken)).statusCode).toBe(404);
    expect((await read(ids[0]!, '')).statusCode).toBe(401);
    expect((await read('bad-property-id')).statusCode).toBe(400);
    packEnabled = false;
    expect((await read(ids[0]!)).statusCode).toBe(403);
  });
});
