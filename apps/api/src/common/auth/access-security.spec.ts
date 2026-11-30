import { AuthGuard } from './auth.guard';
import { PermissionGuard } from './permission.guard';
import { PackGuard } from './pack.guard';
import { SuperAdminGuard } from './super-admin.guard';

const context = (request: any): any => ({
  getHandler: () => ({}),
  getClass: () => ({}),
  switchToHttp: () => ({ getRequest: () => request }),
});
describe('Access controls', () => {
  const reflector: any = { getAllAndOverride: jest.fn() };
  const jwt: any = { verifyAsync: jest.fn() };
  const prisma: any = {
    authSession: { findFirst: jest.fn() },
    user: { findFirst: jest.fn() },
    membership: { findFirst: jest.fn() },
  };
  const config: any = { get: () => 'test-configuration' };
  beforeEach(() => jest.resetAllMocks());
  it('rejects mock tokens and expired signatures without a fallback verification', async () => {
    jwt.verifyAsync.mockRejectedValue(new Error('invalid signature'));
    const guard = new AuthGuard(reflector, jwt, config, prisma);
    await expect(
      guard.canActivate(
        context({
          headers: { authorization: 'Bearer mock-admin' },
          context: {},
        })
      )
    ).rejects.toThrow('invalid or expired');
    expect(jwt.verifyAsync).toHaveBeenCalledTimes(1);
    expect(prisma.user.findFirst).not.toHaveBeenCalled();
  });
  it('rejects revoked sessions without recreating or restoring them', async () => {
    jwt.verifyAsync.mockResolvedValue({
      sub: 'user',
      sessionId: 'revoked-session',
    });
    prisma.authSession.findFirst.mockResolvedValue(null);
    await expect(
      new AuthGuard(reflector, jwt, config, prisma).canActivate(
        context({
          headers: { authorization: 'Bearer signed-token' },
          context: {},
        })
      )
    ).rejects.toThrow('revoked or expired');
    expect(prisma.user.findFirst).not.toHaveBeenCalled();
  });
  it('keeps a customer without business membership outside every tenant', async () => {
    jwt.verifyAsync.mockResolvedValue({
      sub: 'customer',
      sessionId: 'session',
    });
    prisma.authSession.findFirst.mockResolvedValue({ id: 'session' });
    prisma.user.findFirst.mockResolvedValue({
      id: 'customer',
      platformRole: 'NONE',
    });
    prisma.membership.findFirst.mockResolvedValue(null);
    const request = {
      headers: { authorization: 'Bearer signed-token' },
      context: {} as any,
    };
    expect(
      await new AuthGuard(reflector, jwt, config, prisma).canActivate(
        context(request)
      )
    ).toBe(true);
    expect(request.context.principal.businessId).toBeUndefined();
    expect(request.context.principal.membershipRole).toBeUndefined();
  });
  it('never fabricates an authenticated owner for a protected permission', () => {
    reflector.getAllAndOverride.mockReturnValue(['settings:manage']);
    const request = { context: {} as any };
    expect(() =>
      new PermissionGuard(reflector).canActivate(context(request))
    ).toThrow('Authentication required');
    expect(request.context.principal).toBeUndefined();
  });
  it('rejects insufficient permissions and accepts an actual super administrator', () => {
    reflector.getAllAndOverride.mockReturnValue(['settings:manage']);
    const guard = new PermissionGuard(reflector);
    expect(() =>
      guard.canActivate(
        context({
          context: {
            principal: {
              platformRole: 'NONE',
              businessId: 'business',
              membershipRole: 'CASHIER',
            },
          },
        })
      )
    ).toThrow('Permission denied');
    expect(
      guard.canActivate(
        context({ context: { principal: { platformRole: 'SUPER_ADMIN' } } })
      )
    ).toBe(true);
    expect(() =>
      new SuperAdminGuard().canActivate(
        context({ context: { principal: { platformRole: 'SUPPORT' } } })
      )
    ).toThrow('Super administrator');
  });
  it('does not silently enable a product pack when access is absent', async () => {
    reflector.getAllAndOverride.mockReturnValue(['HOTEL']);
    const count = jest.fn().mockResolvedValue(0);
    const db: any = {
      forTenant: (_id: string, operation: any) =>
        operation({ businessIndustryPack: { count } }),
    };
    await expect(
      new PackGuard(reflector, db).canActivate(
        context({ context: { principal: { businessId: 'business' } } })
      )
    ).rejects.toThrow('Requires an enabled');
  });
});
