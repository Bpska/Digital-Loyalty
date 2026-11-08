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
  const jwt = { signAsync: jest.fn().mockResolvedValue('test-access-token') };
  const config = new ConfigService<Environment, true>({
    JWT_ACCESS_SECRET: 'isolated-unit-test-secret-at-least-32-characters',
    JWT_ISSUER: 'test', JWT_AUDIENCE: 'test', ACCESS_TOKEN_TTL_SECONDS: 900,
    WEB_REFRESH_TTL_DAYS: 7, MOBILE_REFRESH_TTL_DAYS: 30,
  });
  const service = new IdentityService(
    { user: { findUnique: findUser }, authSession: { create: createSession } } as unknown as PrismaService,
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

  it.each(['Password123!', 'Restaurant@123', 'Kirana@123', 'Pharmacy@123', 'Owner@123', 'subra@09', 'Other-wrong-password'])('rejects an incorrect password: %s', async password => {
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

  it('rejects a malformed stored password hash without creating a session', async () => {
    findUser.mockResolvedValueOnce({ passwordHash: 'invalid-hash', isActive: true, memberships: [] });
    await expect(login('Password123!')).rejects.toMatchObject({ code: 'AUTH_INVALID_CREDENTIALS' });
    expect(createSession).not.toHaveBeenCalled();
  });
});
