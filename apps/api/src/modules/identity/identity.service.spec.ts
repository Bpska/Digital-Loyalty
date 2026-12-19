jest.mock('uuid', () => ({ v7: () => '0199f04c-9b7a-7000-8000-000000000001' }));
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { ClientPlatform } from '@prisma/client';
import * as argon2 from 'argon2';
import type { Environment } from '../../config/environment';
import type { PrismaService } from '../../database/prisma.service';
import type { SetupService } from '../setup/setup.service';
import { IdentityService } from './identity.service';
import type { AuthenticationResult } from './identity.types';

describe('IdentityService password authentication', () => {
  const createSession = jest.fn().mockResolvedValue({});
  const findUser = jest.fn();
  const findFirstUser = jest.fn();
  const createOtpChallenge = jest.fn().mockResolvedValue({});
  const updateManyOtpChallenge = jest.fn().mockResolvedValue({ count: 1 });
  const jwt = { signAsync: jest.fn().mockResolvedValue('test-access-token') };
  const config = new ConfigService<Environment, true>({
    JWT_ACCESS_SECRET: 'isolated-unit-test-secret-at-least-32-characters',
    JWT_ISSUER: 'test', JWT_AUDIENCE: 'test', ACCESS_TOKEN_TTL_SECONDS: 900,
    WEB_REFRESH_TTL_DAYS: 7, MOBILE_REFRESH_TTL_DAYS: 30,
  });
  const service = new IdentityService(
    {
      user: { findUnique: findUser, findFirst: findFirstUser },
      authSession: { create: createSession },
      otpChallenge: { create: createOtpChallenge, updateMany: updateManyOtpChallenge },
    } as unknown as PrismaService,
    jwt as unknown as JwtService, config, {} as SetupService,
  );
  let passwordHash: string;
  const login = (password: string): Promise<AuthenticationResult> => service.login({
    email: 'audit@example.test', password, deviceId: 'test-device', platform: ClientPlatform.WEB,
  }, {});

  beforeAll(async () => { passwordHash = await argon2.hash('Unique-account-password-9384'); });
  beforeEach(() => {
    jest.clearAllMocks();
    findUser.mockResolvedValue({
      id: 'test-user', name: 'Audit user', email: 'audit@example.test', phone: null,
      passwordHash, isActive: true, deletedAt: null, platformRole: 'NONE', memberships: [],
    });
  });

  it.each(['Password123!', 'Restaurant@123', 'Kirana@123', 'Pharmacy@123', 'Owner@123', 'subra@09', 'Other-wrong-password'])('rejects an incorrect password (case %#)', async password => {
    await expect(login(password)).rejects.toMatchObject({ code: 'AUTH_INVALID_CREDENTIALS' });
    expect(createSession).not.toHaveBeenCalled();
    expect(jwt.signAsync).not.toHaveBeenCalled();
  });

  it('accepts the password verified against the stored Argon2 hash', async () => {
    await expect(login('Unique-account-password-9384')).resolves.toMatchObject({
      user: { id: 'test-user' }, tokens: { accessToken: 'test-access-token' },
    });
    expect(createSession).toHaveBeenCalledTimes(1);
  });

  it('authenticates an existing legacy test account with a short password', async () => {
    const storedPassword = 'old123';
    const legacyHash = await argon2.hash(storedPassword);
    findUser.mockResolvedValueOnce({
      id: 'legacy-test-user', name: 'Legacy dummy user', email: 'audit@example.test',
      phone: null, passwordHash: legacyHash, isActive: true, deletedAt: null,
      platformRole: 'NONE', memberships: [],
    });
    const result = await login(storedPassword);
    expect(result.user.id).toBe('legacy-test-user');
    expect(createSession).toHaveBeenCalledTimes(1);
  });

  it('rejects a malformed stored password hash without creating a session', async () => {
    findUser.mockResolvedValueOnce({ passwordHash: 'invalid-hash', isActive: true, memberships: [] });
    await expect(login('Password123!')).rejects.toMatchObject({ code: 'AUTH_INVALID_CREDENTIALS' });
    expect(createSession).not.toHaveBeenCalled();
  });
});

describe('IdentityService OTP authentication & unvalidated phone lookup', () => {
  const createSession = jest.fn().mockResolvedValue({});
  const findFirstUser = jest.fn();
  const createOtpChallenge = jest.fn().mockResolvedValue({});
  const updateManyOtpChallenge = jest.fn().mockResolvedValue({ count: 1 });
  const jwt = { signAsync: jest.fn().mockResolvedValue('otp-access-token') };
  const config = new ConfigService<Environment, true>({
    JWT_ACCESS_SECRET: 'isolated-unit-test-secret-at-least-32-characters',
    JWT_ISSUER: 'test', JWT_AUDIENCE: 'test', ACCESS_TOKEN_TTL_SECONDS: 900,
    WEB_REFRESH_TTL_DAYS: 7, MOBILE_REFRESH_TTL_DAYS: 30,
  });
  const service = new IdentityService(
    {
      user: { findUnique: jest.fn(), findFirst: findFirstUser },
      authSession: { create: createSession },
      otpChallenge: { create: createOtpChallenge, updateMany: updateManyOtpChallenge },
    } as unknown as PrismaService,
    jwt as unknown as JwtService, config, {} as SetupService,
  );

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('sends OTP for an arbitrary non-10-digit phone registered to a business', async () => {
    findFirstUser.mockResolvedValueOnce({
      id: 'u1',
      name: 'Owner',
      email: 'owner@test.in',
      phone: '12345',
      platformRole: 'NONE',
      memberships: [{ role: 'OWNER', businessId: 'b1', business: { id: 'b1', name: 'Sample Cafe', category: 'CAFE' } }],
    });

    await expect(service.sendOtp({ phone: '12345' })).resolves.toEqual({ sent: true, phone: '12345' });
    expect(createOtpChallenge).toHaveBeenCalledTimes(1);
  });

  it('rejects sendOtp with RESOURCE_NOT_FOUND when no business account matches', async () => {
    findFirstUser.mockResolvedValueOnce(null);
    await expect(service.sendOtp({ phone: '9999999999' })).rejects.toMatchObject({ code: 'RESOURCE_NOT_FOUND' });
  });

  it('verifies static OTP 123456 and creates an authenticated business session', async () => {
    findFirstUser.mockResolvedValueOnce({
      id: 'u1',
      name: 'Owner',
      email: 'owner@test.in',
      phone: '12345',
      platformRole: 'NONE',
      memberships: [{ role: 'OWNER', businessId: 'b1', business: { id: 'b1', name: 'Sample Cafe', category: 'CAFE' } }],
    });

    await expect(
      service.verifyOtp({ phone: '12345', otp: '123456', deviceId: 'web-1', platform: ClientPlatform.WEB }, {}),
    ).resolves.toMatchObject({
      user: {
        id: 'u1',
        business: { id: 'b1', name: 'Sample Cafe', category: 'CAFE' },
        businesses: [{ id: 'b1', name: 'Sample Cafe', category: 'CAFE' }],
      },
      tokens: { accessToken: 'otp-access-token' },
    });
    expect(createSession).toHaveBeenCalledTimes(1);
    expect(updateManyOtpChallenge).toHaveBeenCalledTimes(1);
  });

  it('rejects any OTP other than 123456', async () => {
    await expect(
      service.verifyOtp({ phone: '12345', otp: '654321', deviceId: 'web-1', platform: ClientPlatform.WEB }, {}),
    ).rejects.toMatchObject({ code: 'AUTH_INVALID_CREDENTIALS' });
    expect(createSession).not.toHaveBeenCalled();
  });
});

describe('IdentityService Restro Hotel dual registration and business switching', () => {
  it('provisions both HOTEL and RESTRO_CAFE businesses for RESTRO_HOTEL registration and opens HOTEL first', async () => {
    const createSession = jest.fn().mockResolvedValue({});
    const provisionDefaults = jest.fn().mockResolvedValue(undefined);
    let codeSeq = 100000001;
    const queryRaw = jest.fn().mockImplementation(async (strings: TemplateStringsArray) => {
      const sql = strings.join(' ');
      if (sql.includes('INSERT INTO "allocated_business_codes"')) {
        return [{ business_code: String(codeSeq++) }];
      }
      return [];
    });
    const businessCreate = jest.fn().mockResolvedValue({});
    const membershipCreate = jest.fn().mockResolvedValue({});
    const tx = {
      user: { create: jest.fn().mockResolvedValue({ id: 'u-dual', name: 'Owner', email: 'dual@example.test', phone: '+919999999999', platformRole: 'NONE' }) },
      business: { create: businessCreate },
      membership: { create: membershipCreate },
      outboxEvent: { create: jest.fn().mockResolvedValue({}) },
      $queryRaw: queryRaw,
    };
    const prisma = {
      user: { findUnique: jest.fn().mockResolvedValue(null), findFirst: jest.fn().mockResolvedValue(null) },
      authSession: { create: createSession },
      $transaction: jest.fn().mockImplementation(async (cb: (t: typeof tx) => Promise<unknown>) => cb(tx)),
    } as unknown as PrismaService;
    const jwt = { signAsync: jest.fn().mockResolvedValue('dual-access-token') } as unknown as JwtService;
    const config = new ConfigService<Environment, true>({
      JWT_ACCESS_SECRET: 'isolated-unit-test-secret-at-least-32-characters',
      JWT_ISSUER: 'test',
      JWT_AUDIENCE: 'test',
      ACCESS_TOKEN_TTL_SECONDS: 900,
      WEB_REFRESH_TTL_DAYS: 7,
      MOBILE_REFRESH_TTL_DAYS: 30,
    });
    const service = new IdentityService(prisma, jwt, config, { provisionDefaults } as unknown as SetupService);

    const res = await service.registerBusiness(
      {
        name: 'Owner',
        email: 'dual@example.test',
        phone: '+919999999999',
        password: 'Password123!',
        businessName: 'Grand Horizon',
        category: 'RESTRO_HOTEL',
        deviceId: 'web-dual',
        platform: ClientPlatform.WEB,
      },
      {},
    );

    expect(businessCreate).toHaveBeenCalledTimes(2);
    expect(businessCreate.mock.calls[0][0].data.category).toBe('HOTEL');
    expect(businessCreate.mock.calls[1][0].data.category).toBe('RESTRO_CAFE');
    expect(membershipCreate).toHaveBeenCalledTimes(2);
    expect(provisionDefaults).toHaveBeenCalledTimes(2);
    expect(res.user.business?.category).toBe('HOTEL');
    expect(res.user.businesses?.map((b) => b.category)).toEqual(['HOTEL', 'RESTRO_CAFE']);
    expect(createSession.mock.calls[0][0].data.activeBusinessId).toBe(res.user.business?.id);
  });

  it('switches active business on session, keeps it across token refresh, and rejects unauthorized businesses', async () => {
    const hotelBiz = { id: 'biz-hotel', businessCode: '100000001', name: 'Grand Horizon', category: 'HOTEL' };
    const cafeBiz = { id: 'biz-cafe', businessCode: '100000002', name: 'Grand Horizon', category: 'RESTRO_CAFE' };
    const memberships = [
      { id: 'm-1', userId: 'u-dual', businessId: hotelBiz.id, role: 'OWNER', business: hotelBiz },
      { id: 'm-2', userId: 'u-dual', businessId: cafeBiz.id, role: 'OWNER', business: cafeBiz },
    ];
    const authSessionUpdate = jest.fn().mockResolvedValue({});
    const authSessionFindFirst = jest.fn().mockResolvedValue({
      id: 'sess-1',
      userId: 'u-dual',
      familyId: 'fam-1',
      platform: ClientPlatform.WEB,
      refreshTokenHash: 'old-hash',
      previousTokenHash: null,
      activeBusinessId: cafeBiz.id,
      revokedAt: null,
      expiresAt: new Date(Date.now() + 60_000),
      user: { id: 'u-dual', isActive: true, deletedAt: null, platformRole: 'NONE', memberships },
    });
    const prisma = {
      user: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'u-dual',
          name: 'Owner',
          email: 'dual@example.test',
          phone: '+919999999999',
          isActive: true,
          deletedAt: null,
          platformRole: 'NONE',
          avatarKey: null,
          platformStaff: null,
          memberships,
        }),
      },
      authSession: {
        findFirst: authSessionFindFirst,
        update: authSessionUpdate,
      },
    } as unknown as PrismaService;
    const jwt = { signAsync: jest.fn().mockResolvedValue('switched-access-token') } as unknown as JwtService;
    const config = new ConfigService<Environment, true>({
      JWT_ACCESS_SECRET: 'isolated-unit-test-secret-at-least-32-characters',
      JWT_ISSUER: 'test',
      JWT_AUDIENCE: 'test',
      ACCESS_TOKEN_TTL_SECONDS: 900,
      WEB_REFRESH_TTL_DAYS: 7,
      MOBILE_REFRESH_TTL_DAYS: 30,
    });
    const service = new IdentityService(prisma, jwt, config, {} as SetupService);

    await expect(service.switchBusiness('u-dual', 'sess-1', 'biz-stranger', {})).rejects.toMatchObject({
      code: 'AUTH_FORBIDDEN',
    });

    const switched = await service.switchBusiness('u-dual', 'sess-1', cafeBiz.id, {});
    expect(switched.user.business).toMatchObject({ id: cafeBiz.id, category: 'RESTRO_CAFE', businessCode: '100000002' });
    expect(authSessionUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'sess-1' },
        data: expect.objectContaining({ activeBusinessId: cafeBiz.id }),
      }),
    );

    await service.refresh({ refreshToken: switched.tokens.refreshToken });
    expect(jwt.signAsync).toHaveBeenLastCalledWith(
      expect.objectContaining({ businessId: cafeBiz.id, sub: 'u-dual', sessionId: 'sess-1' }),
      expect.any(Object),
    );
  });
});
