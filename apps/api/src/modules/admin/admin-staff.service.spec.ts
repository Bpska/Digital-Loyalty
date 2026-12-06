import { randomUUID } from 'node:crypto';
import { BadRequestException, ExecutionContext, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../../database/prisma.service';
import { DomainException } from '../../common/errors/domain.exception';
import { SuperAdminGuard } from '../../common/auth/super-admin.guard';
import { PLATFORM_PERMISSIONS_KEY } from '../../common/auth/require-platform-permission.decorator';
import type { AuthPrincipal } from '../../common/http/request-context';
import { AdminStaffService } from './admin-staff.service';

describe('AdminStaffService & Platform RBAC (Integration)', () => {
  let prisma: PrismaService;
  let staffService: AdminStaffService;

  let superAdminUserId: string;
  let superAdminStaffId: string;
  let bizOwnerUserId: string;
  let bizId: string;
  let bizMembershipId: string;
  let createdStaffId: string | null = null;
  let createdStaffUserId: string | null = null;

  beforeAll(async () => {
    prisma = new PrismaService();
    await prisma.$connect();
    staffService = new AdminStaffService(prisma);

    superAdminUserId = randomUUID();
    superAdminStaffId = randomUUID();
    bizOwnerUserId = randomUUID();
    bizId = randomUUID();
    bizMembershipId = randomUUID();

    await prisma.user.create({
      data: {
        id: superAdminUserId,
        name: 'Test Super Admin',
        email: `sa-${superAdminUserId.slice(0, 8)}@heylane.test`,
        platformRole: 'SUPER_ADMIN',
        isActive: true,
      },
    });
    await prisma.platformStaff.create({
      data: {
        id: superAdminStaffId,
        userId: superAdminUserId,
        role: 'SUPER_ADMIN',
        permissions: ['staff:read', 'staff:manage', 'user_activity:read', 'audit_logs:read'],
        isActive: true,
      },
    });

    // Business owner account with active business membership (MUST NOT appear in internal staff!)
    await prisma.user.create({
      data: {
        id: bizOwnerUserId,
        name: 'Cafe Business Owner',
        email: `owner-${bizOwnerUserId.slice(0, 8)}@cafe.test`,
        platformRole: 'NONE',
        isActive: true,
      },
    });
    const code = String(Math.floor(100000000 + Math.random() * 899999999));
    await prisma.business.create({
      data: {
        id: bizId,
        businessCode: code,
        name: 'Owner Test Cafe',
        slug: `owner-test-cafe-${code}`,
        status: 'ACTIVE',
      },
    });
    await prisma.membership.create({
      data: {
        id: bizMembershipId,
        businessId: bizId,
        userId: bizOwnerUserId,
        role: 'OWNER',
        isActive: true,
      },
    });
  });

  afterAll(async () => {
    const staffIds = [superAdminStaffId, createdStaffId].filter((v): v is string => Boolean(v));
    await prisma.auditLog.deleteMany({
      where: { entityType: 'PLATFORM_STAFF', entityId: { in: staffIds } },
    });
    const userIds = [superAdminUserId, bizOwnerUserId, createdStaffUserId].filter((v): v is string => Boolean(v));
    await prisma.authSession.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.platformStaff.deleteMany({ where: { id: { in: staffIds } } });
    await prisma.membership.deleteMany({ where: { id: bizMembershipId } });
    await prisma.business.deleteMany({ where: { id: bizId } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await prisma.$disconnect();
  });

  const superPrincipal = (): AuthPrincipal => ({
    userId: superAdminUserId,
    sessionId: randomUUID(),
    platformRole: 'SUPER_ADMIN',
    platformStaffRole: 'SUPER_ADMIN',
    platformPermissions: ['staff:read', 'staff:manage', 'user_activity:read', 'audit_logs:read'],
  });

  it('excludes business owners/employees from list and rejects business membership IDs', async () => {
    const listed = await staffService.list({ search: 'Cafe Business Owner', page: 1, limit: 20 });
    expect(listed.items).toHaveLength(0);

    await expect(staffService.detail(bizMembershipId)).rejects.toThrow(NotFoundException);
    await expect(
      staffService.update(superPrincipal(), bizMembershipId, { role: 'SUPPORT', reason: 'Attempt cross-domain edit' }),
    ).rejects.toThrow(NotFoundException);

    // Business membership remains completely untouched
    const mem = await prisma.membership.findUniqueOrThrow({ where: { id: bizMembershipId } });
    expect(mem.role).toBe('OWNER');
    expect(mem.isActive).toBe(true);
  });

  it('onboards, updates role/permissions, deactivates (revoking only Master Panel session), reactivates, and writes AuditLog', async () => {
    const created = await staffService.create(superPrincipal(), {
      mode: 'EXISTING',
      userId: bizOwnerUserId, // Account with BOTH business membership AND new internal staff access
      role: 'SUPPORT',
      permissions: ['overview:read', 'user_activity:read'],
      reason: 'Grant dual-role support access',
    });
    createdStaffId = created.id;
    createdStaffUserId = created.userId;

    expect(created.role).toBe('SUPPORT');
    expect(created.isActive).toBe(true);

    // Create a Master Panel session AND a Business session for the same user
    const masterSessId = randomUUID();
    const bizSessId = randomUUID();
    await prisma.authSession.createMany({
      data: [
        {
          id: masterSessId,
          userId: bizOwnerUserId,
          familyId: randomUUID(),
          refreshTokenHash: randomUUID().replace(/-/g, '').padEnd(64, '0').slice(0, 64),
          deviceId: 'heylane-master-panel',
          platform: 'WEB',
          expiresAt: new Date(Date.now() + 3600_000),
        },
        {
          id: bizSessId,
          userId: bizOwnerUserId,
          familyId: randomUUID(),
          refreshTokenHash: randomUUID().replace(/-/g, '').padEnd(64, '1').slice(0, 64),
          deviceId: 'business-panel-web',
          platform: 'WEB',
          expiresAt: new Date(Date.now() + 3600_000),
        },
      ],
    });

    // Deactivate internal access
    const deactivated = await staffService.update(superPrincipal(), created.id, {
      isActive: false,
      reason: 'End of support rotation',
    });
    expect(deactivated.isActive).toBe(false);

    // Master Panel session revoked; Business session + Business Membership preserved!
    const masterSess = await prisma.authSession.findUniqueOrThrow({ where: { id: masterSessId } });
    const bizSess = await prisma.authSession.findUniqueOrThrow({ where: { id: bizSessId } });
    const mem = await prisma.membership.findUniqueOrThrow({ where: { id: bizMembershipId } });
    expect(masterSess.revokedAt).not.toBeNull();
    expect(bizSess.revokedAt).toBeNull();
    expect(mem.isActive).toBe(true);

    // Reactivate & update role
    const reactivated = await staffService.update(superPrincipal(), created.id, {
      isActive: true,
      role: 'ANALYST',
      permissions: ['overview:read', 'user_activity:read', 'analytics:read'],
      reason: 'Reassigned to analytics',
    });
    expect(reactivated.isActive).toBe(true);
    expect(reactivated.role).toBe('ANALYST');

    const detail = await staffService.detail(created.id);
    expect(detail.history.map((h) => h.action)).toEqual([
      'STAFF_REACTIVATED',
      'STAFF_DEACTIVATED',
      'STAFF_INVITED',
    ]);
  });

  it('prevents privilege escalation and protects the last active Super Admin', async () => {
    const restrictedPrincipal: AuthPrincipal = {
      userId: bizOwnerUserId,
      sessionId: randomUUID(),
      platformRole: 'SUPPORT',
      platformStaffRole: 'OPERATIONS_ADMIN',
      platformPermissions: ['staff:read', 'staff:manage', 'user_activity:read'],
    };

    // Cannot grant SUPER_ADMIN or permissions outside own authority
    await expect(
      staffService.create(restrictedPrincipal, {
        mode: 'NEW',
        name: 'Escalation Test',
        email: `esc-${randomUUID().slice(0, 8)}@heylane.test`,
        password: 'Password1234',
        role: 'SUPER_ADMIN',
        reason: 'Attempt escalation',
      }),
    ).rejects.toThrow(ForbiddenException);

    await expect(
      staffService.create(restrictedPrincipal, {
        mode: 'NEW',
        name: 'Perm Escalation',
        email: `perm-${randomUUID().slice(0, 8)}@heylane.test`,
        password: 'Password1234',
        role: 'SUPPORT',
        permissions: ['settings:manage'],
        reason: 'Attempt perm escalation',
      }),
    ).rejects.toThrow(ForbiddenException);

    // Last active Super Admin cannot be deactivated or demoted if no other active SUPER_ADMIN exists
    const activeSupers = await prisma.platformStaff.count({
      where: { role: 'SUPER_ADMIN', isActive: true, id: { not: superAdminStaffId }, user: { deletedAt: null } },
    });
    if (activeSupers === 0) {
      await expect(
        staffService.update(superPrincipal(), superAdminStaffId, {
          isActive: false,
          reason: 'Should fail if last super admin',
        }),
      ).rejects.toThrow(BadRequestException);
    }
  });

  it('enforces module permissions in SuperAdminGuard and rejects business accounts', () => {
    const reflector = new Reflector();
    jest.spyOn(reflector, 'getAllAndOverride').mockImplementation((key) => {
      if (key === PLATFORM_PERMISSIONS_KEY) return ['user_activity:read'];
      return undefined;
    });
    const guard = new SuperAdminGuard(reflector);

    const makeCtx = (principal: AuthPrincipal): ExecutionContext =>
      ({
        getHandler: () => ({}),
        getClass: () => ({}),
        switchToHttp: () => ({ getRequest: () => ({ context: { principal } }) }),
      }) as never;

    // Business owner (no platformStaffRole) is rejected
    expect(() =>
      guard.canActivate(makeCtx({ userId: bizOwnerUserId, sessionId: 's1', platformRole: 'NONE' })),
    ).toThrow(DomainException);

    // Restricted staff WITH user_activity:read succeeds
    expect(
      guard.canActivate(
        makeCtx({
          userId: 'st-1',
          sessionId: 's2',
          platformRole: 'SUPPORT',
          platformStaffRole: 'SUPPORT',
          platformPermissions: ['user_activity:read'],
        }),
      ),
    ).toBe(true);

    // Restricted staff WITHOUT user_activity:read is rejected
    expect(() =>
      guard.canActivate(
        makeCtx({
          userId: 'st-2',
          sessionId: 's3',
          platformRole: 'SUPPORT',
          platformStaffRole: 'AUDITOR',
          platformPermissions: ['audit_logs:read'],
        }),
      ),
    ).toThrow(DomainException);
  });

  it('deletes internal staff cleanly while preserving business memberships and recording AuditLog', async () => {
    expect(createdStaffId).toBeTruthy();
    await expect(staffService.remove(superPrincipal(), superAdminStaffId, 'Self delete')).rejects.toThrow(
      BadRequestException,
    );
    await expect(staffService.remove(superPrincipal(), bizMembershipId, 'Biz id')).rejects.toThrow(
      NotFoundException,
    );

    const res = await staffService.remove(superPrincipal(), createdStaffId!, 'Offboarding test staff');
    expect(res).toEqual({ deleted: true, id: createdStaffId });

    const staffRow = await prisma.platformStaff.findUnique({ where: { id: createdStaffId! } });
    expect(staffRow).toBeNull();

    // Business membership remains active!
    const mem = await prisma.membership.findUniqueOrThrow({ where: { id: bizMembershipId } });
    expect(mem.isActive).toBe(true);

    const delLog = await prisma.auditLog.findFirst({
      where: { entityType: 'PLATFORM_STAFF', entityId: createdStaffId!, action: 'STAFF_DELETED' },
    });
    expect(delLog).not.toBeNull();
  });
});
