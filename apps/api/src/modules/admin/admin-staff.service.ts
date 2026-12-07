import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PlatformRole, Prisma } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import * as argon2 from 'argon2';
import { PrismaService } from '../../database/prisma.service';
import type { AuthPrincipal } from '../../common/http/request-context';
import {
  PLATFORM_PERMISSIONS,
  PLATFORM_ROLE_DESCRIPTIONS,
  PLATFORM_ROLE_PERMISSIONS,
  PLATFORM_STAFF_ROLES,
  normalizePlatformPermissions,
  type PlatformPermission,
  type PlatformStaffRole,
} from '../../common/auth/platform-permissions';
import {
  CreateStaffDto,
  StaffOptionsDto,
  StaffQueryDto,
  UpdateStaffDto,
} from './admin-staff.dto';

const userSelect = {
  id: true,
  name: true,
  email: true,
  phone: true,
  isActive: true,
  platformRole: true,
} as const;

const staffInclude = {
  user: { select: userSelect },
  invitedBy: { select: { id: true, name: true, email: true } },
} as const;

type StaffItem = {
  id: string;
  userId: string;
  role: string;
  permissions: PlatformPermission[];
  isActive: boolean;
  notes: string | null;
  invitedAt: Date | null;
  deactivatedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  user: Prisma.PlatformStaffGetPayload<{ include: typeof staffInclude }>['user'];
  invitedBy: Prisma.PlatformStaffGetPayload<{ include: typeof staffInclude }>['invitedBy'];
};

type RoleDescriptor = {
  id: PlatformStaffRole;
  name: string;
  description: string;
  permissions: PlatformPermission[];
};

@Injectable()
export class AdminStaffService {
  constructor(private readonly prisma: PrismaService) {}

  roles(): RoleDescriptor[] {
    return PLATFORM_STAFF_ROLES.map((id) => ({
      id,
      name: id
        .split('_')
        .map((w) => w.charAt(0) + w.slice(1).toLowerCase())
        .join(' '),
      description: PLATFORM_ROLE_DESCRIPTIONS[id],
      permissions: [...PLATFORM_ROLE_PERMISSIONS[id]],
    }));
  }

  private assertCanAssign(
    actor: AuthPrincipal,
    targetRole: PlatformStaffRole,
    targetPermissions: PlatformPermission[],
  ): void {
    const isSuperAdmin =
      actor.platformRole === 'SUPER_ADMIN' || actor.platformStaffRole === 'SUPER_ADMIN';
    if (isSuperAdmin) return;

    if (targetRole === 'SUPER_ADMIN') {
      throw new ForbiddenException('Only a Super Admin can assign the Super Admin role');
    }
    const actorPerms = new Set(actor.platformPermissions ?? []);
    const unauthorized = targetPermissions.filter((p) => !actorPerms.has(p));
    if (unauthorized.length > 0) {
      throw new ForbiddenException(
        `Cannot grant permissions beyond your own authority: ${unauthorized.join(', ')}`,
      );
    }
  }

  private async assertNotLastSuperAdmin(
    tx: Prisma.TransactionClient,
    staff: { id: string; role: string; isActive: boolean },
    nextRole: string,
    nextActive: boolean,
  ): Promise<void> {
    if (staff.role === 'SUPER_ADMIN' && staff.isActive && (nextRole !== 'SUPER_ADMIN' || !nextActive)) {
      const otherSuperAdmins = await tx.platformStaff.count({
        where: {
          id: { not: staff.id },
          role: 'SUPER_ADMIN',
          isActive: true,
          user: { deletedAt: null, isActive: true },
        },
      });
      if (otherSuperAdmins === 0) {
        throw new BadRequestException(
          'Cannot deactivate or demote the last active Super Admin',
        );
      }
    }
  }

  private mapPlatformRoleColumn(role: PlatformStaffRole, isActive: boolean): PlatformRole {
    if (!isActive) return PlatformRole.NONE;
    return role === 'SUPER_ADMIN' ? PlatformRole.SUPER_ADMIN : PlatformRole.SUPPORT;
  }

  private formatStaffItem(
    row: Prisma.PlatformStaffGetPayload<{ include: typeof staffInclude }>,
  ): StaffItem {
    return {
      id: row.id,
      userId: row.userId,
      role: row.role,
      permissions: normalizePlatformPermissions(row.role, row.permissions),
      isActive: row.isActive,
      notes: row.notes,
      invitedAt: row.invitedAt,
      deactivatedAt: row.deactivatedAt,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      user: row.user,
      invitedBy: row.invitedBy,
    };
  }

  async list(query: StaffQueryDto): Promise<{
    items: StaffItem[];
    total: number;
    page: number;
    limit: number;
    summary: { total: number; active: number; inactive: number; superAdmins: number };
    roles: RoleDescriptor[];
    permissionsCatalog: PlatformPermission[];
  }> {
    const { page, limit } = query;
    const search = query.search?.trim();

    const where: Prisma.PlatformStaffWhereInput = {
      user: { deletedAt: null },
      ...(query.role ? { role: query.role } : {}),
      ...(query.status ? { isActive: query.status === 'ACTIVE' } : {}),
      ...(search
        ? {
            OR: [
              { user: { name: { contains: search, mode: 'insensitive' } } },
              { user: { email: { contains: search, mode: 'insensitive' } } },
              { user: { phone: { contains: search, mode: 'insensitive' } } },
              { role: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [rows, total, active, superAdmins] = await Promise.all([
      this.prisma.platformStaff.findMany({
        where,
        include: staffInclude,
        orderBy: [{ isActive: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.platformStaff.count({ where }),
      this.prisma.platformStaff.count({ where: { AND: [where, { isActive: true }] } }),
      this.prisma.platformStaff.count({
        where: { role: 'SUPER_ADMIN', isActive: true, user: { deletedAt: null } },
      }),
    ]);

    return {
      items: rows.map((r) => this.formatStaffItem(r)),
      total,
      page,
      limit,
      summary: {
        total,
        active,
        inactive: total - active,
        superAdmins,
      },
      roles: this.roles(),
      permissionsCatalog: [...PLATFORM_PERMISSIONS],
    };
  }

  async options(query: StaffOptionsDto): Promise<{
    users: Array<{ id: string; name: string; email: string | null; phone: string | null; isActive: boolean }>;
    roles: RoleDescriptor[];
    permissionsCatalog: PlatformPermission[];
  }> {
    const search = query.search?.trim();
    const users = await this.prisma.user.findMany({
      where: {
        deletedAt: null,
        platformStaff: null,
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: 'insensitive' } },
                { email: { contains: search, mode: 'insensitive' } },
                { phone: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      select: { id: true, name: true, email: true, phone: true, isActive: true },
      orderBy: { name: 'asc' },
      take: 50,
    });

    return {
      users,
      roles: this.roles(),
      permissionsCatalog: [...PLATFORM_PERMISSIONS],
    };
  }

  async detail(id: string): Promise<
    StaffItem & {
      history: Array<
        Prisma.AuditLogGetPayload<Record<string, never>> & {
          actor: { id: string; name: string; email: string | null } | null;
        }
      >;
      roles: RoleDescriptor[];
      permissionsCatalog: PlatformPermission[];
    }
  > {
    const row = await this.prisma.platformStaff.findUnique({
      where: { id },
      include: staffInclude,
    });
    if (!row) {
      throw new NotFoundException('Internal staff record not found');
    }

    const historyRows = await this.prisma.auditLog.findMany({
      where: { entityType: 'PLATFORM_STAFF', entityId: id },
      orderBy: { createdAt: 'desc' },
      take: 25,
    });
    const actorIds = [...new Set(historyRows.map((h) => h.actorId).filter((v): v is string => Boolean(v)))];
    const actors = actorIds.length
      ? await this.prisma.user.findMany({
          where: { id: { in: actorIds } },
          select: { id: true, name: true, email: true },
        })
      : [];
    const actorMap = new Map(actors.map((a) => [a.id, a]));
    const history = historyRows.map((h) => ({
      ...h,
      actor: h.actorId ? actorMap.get(h.actorId) ?? null : null,
    }));

    return {
      ...this.formatStaffItem(row),
      history,
      roles: this.roles(),
      permissionsCatalog: [...PLATFORM_PERMISSIONS],
    };
  }

  async create(actor: AuthPrincipal, dto: CreateStaffDto): Promise<StaffItem> {
    const permissions = normalizePlatformPermissions(dto.role, dto.permissions);
    this.assertCanAssign(actor, dto.role, permissions);

    return this.prisma.$transaction(async (tx) => {
      let userId: string;
      let emailForAudit: string | null = null;

      if (dto.mode === 'NEW') {
        if (!dto.email || !dto.password || !dto.name) {
          throw new BadRequestException('Name, email, and password are required for new staff');
        }
        const email = dto.email.trim().toLowerCase();
        const trimmedName = dto.name.trim();
        const rawPassword = dto.password;
        const existingUser = await tx.user.findUnique({
          where: { email },
          include: {
            platformStaff: true,
            memberships: { where: { deletedAt: null }, select: { id: true }, take: 1 },
          },
        });
        if (existingUser) {
          if (existingUser.platformStaff) {
            throw new ConflictException(`An internal staff account with email ${email} already exists`);
          }
          if (existingUser.memberships.length > 0) {
            throw new ConflictException(
              `This email belongs to an existing business account. Use "Grant to Existing User" to add internal staff access.`,
            );
          }
          // Re-onboard previously removed internal staff user with the new name & temporary password
          userId = existingUser.id;
          emailForAudit = email;
          const passwordHash = await argon2.hash(rawPassword, { type: argon2.argon2id });
          await tx.user.update({
            where: { id: userId },
            data: {
              name: trimmedName,
              passwordHash,
              isActive: true,
              deletedAt: null,
              platformRole: this.mapPlatformRoleColumn(dto.role, true),
            },
          });
        } else {
          userId = randomUUID();
          emailForAudit = email;
          const passwordHash = await argon2.hash(rawPassword, { type: argon2.argon2id });
          await tx.user.create({
            data: {
              id: userId,
              name: trimmedName,
              email,
              passwordHash,
              isActive: true,
              platformRole: this.mapPlatformRoleColumn(dto.role, true),
              emailVerifiedAt: new Date(),
            },
          });
        }
      } else {
        if (!dto.userId) {
          throw new BadRequestException('Target user ID is required');
        }
        const existingUser = await tx.user.findFirst({
          where: { id: dto.userId, deletedAt: null },
          include: { platformStaff: true },
        });
        if (!existingUser) {
          throw new NotFoundException('Target user account not found');
        }
        if (existingUser.platformStaff) {
          throw new ConflictException('This user already has an internal staff record');
        }
        userId = existingUser.id;
        emailForAudit = existingUser.email;
        const existingPasswordHash = dto.password
          ? await argon2.hash(dto.password, { type: argon2.argon2id })
          : undefined;
        await tx.user.update({
          where: { id: userId },
          data: {
            platformRole: this.mapPlatformRoleColumn(dto.role, true),
            ...(existingPasswordHash ? { passwordHash: existingPasswordHash, isActive: true } : {}),
          },
        });
      }

      const staffId = randomUUID();
      const created = await tx.platformStaff.create({
        data: {
          id: staffId,
          userId,
          role: dto.role,
          permissions,
          isActive: true,
          mustChangePassword: dto.mode === 'NEW' || Boolean(dto.password),
          ...(dto.notes ? { notes: dto.notes } : {}),
          invitedById: actor.userId,
          invitedAt: new Date(),
        },
        include: staffInclude,
      });

      await tx.auditLog.create({
        data: {
          id: randomUUID(),
          businessId: null,
          actorId: actor.userId,
          actorRole: actor.platformStaffRole ?? actor.platformRole,
          sourcePanel: 'MASTER_PANEL',
          action: 'STAFF_INVITED',
          entityType: 'PLATFORM_STAFF',
          entityId: staffId,
          recordId: staffId,
          outcome: 'SUCCESS',
          changedFields: ['role', 'permissions', 'isActive'],
          after: {
            mode: dto.mode,
            staffUserId: userId,
            email: emailForAudit,
            role: dto.role,
            permissions,
            isActive: true,
            reason: dto.reason,
          },
          requestId: randomUUID(),
        },
      });

      return this.formatStaffItem(created);
    });
  }

  async update(actor: AuthPrincipal, id: string, dto: UpdateStaffDto): Promise<StaffItem> {
    const existing = await this.prisma.platformStaff.findUnique({
      where: { id },
      include: staffInclude,
    });
    if (!existing) {
      throw new NotFoundException('Internal staff record not found');
    }

    const nextRole = (dto.role ?? existing.role) as PlatformStaffRole;
    const nextPermissions =
      dto.permissions !== undefined
        ? normalizePlatformPermissions(nextRole, dto.permissions)
        : dto.role && dto.role !== existing.role
          ? normalizePlatformPermissions(nextRole)
          : normalizePlatformPermissions(nextRole, existing.permissions);
    const nextActive = dto.isActive ?? existing.isActive;

    if (dto.role !== undefined || dto.permissions !== undefined) {
      this.assertCanAssign(actor, nextRole, nextPermissions);
    }

    return this.prisma.$transaction(async (tx) => {
      await this.assertNotLastSuperAdmin(tx, existing, nextRole, nextActive);

      await tx.platformStaff.update({
        where: { id },
        data: {
          role: nextRole,
          permissions: nextPermissions,
          isActive: nextActive,
          ...(dto.notes !== undefined ? { notes: dto.notes || null } : {}),
          ...(dto.isActive === false && existing.isActive
            ? { deactivatedAt: new Date(), deactivatedById: actor.userId }
            : {}),
          ...(dto.isActive === true && !existing.isActive
            ? { deactivatedAt: null, deactivatedById: null }
            : {}),
        },
        include: staffInclude,
      });

      if (dto.name !== undefined || dto.isActive !== undefined || dto.role !== undefined || dto.password !== undefined) {
        const nextHash = dto.password
          ? await argon2.hash(dto.password, { type: argon2.argon2id })
          : undefined;
        await tx.user.update({
          where: { id: existing.userId },
          data: {
            ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
            ...(nextHash ? { passwordHash: nextHash } : {}),
            platformRole: this.mapPlatformRoleColumn(nextRole, nextActive),
          },
        });
        if (nextHash) {
          await tx.platformStaff.update({
            where: { id },
            data: { mustChangePassword: true },
          });
        }
      }

      // Scoped session revocation: revoke Master Panel sessions on deactivation,
      // while preserving any business-scoped sessions and business memberships.
      if (dto.isActive === false && existing.isActive) {
        await tx.authSession.updateMany({
          where: {
            userId: existing.userId,
            deviceId: 'heylane-master-panel',
            revokedAt: null,
          },
          data: {
            revokedAt: new Date(),
            revokeReason: 'INTERNAL_STAFF_DEACTIVATED',
          },
        });
      }

      const actions: string[] = [];
      if (dto.isActive === false && existing.isActive) actions.push('STAFF_DEACTIVATED');
      else if (dto.isActive === true && !existing.isActive) actions.push('STAFF_REACTIVATED');
      if (dto.role !== undefined && dto.role !== existing.role) actions.push('STAFF_ROLE_UPDATED');
      if (dto.permissions !== undefined) actions.push('STAFF_PERMISSIONS_UPDATED');
      if (actions.length === 0) actions.push('STAFF_PROFILE_UPDATED');

      const changedFields: string[] = [];
      if (dto.name !== undefined && dto.name !== existing.user.name) changedFields.push('name');
      if (dto.role !== undefined && dto.role !== existing.role) changedFields.push('role');
      if (dto.permissions !== undefined) changedFields.push('permissions');
      if (dto.isActive !== undefined && dto.isActive !== existing.isActive) changedFields.push('isActive');
      if (dto.notes !== undefined && dto.notes !== existing.notes) changedFields.push('notes');

      await tx.auditLog.create({
        data: {
          id: randomUUID(),
          businessId: null,
          actorId: actor.userId,
          actorRole: actor.platformStaffRole ?? actor.platformRole,
          sourcePanel: 'MASTER_PANEL',
          action: actions[0] ?? 'STAFF_PROFILE_UPDATED',
          entityType: 'PLATFORM_STAFF',
          entityId: id,
          recordId: id,
          outcome: 'SUCCESS',
          changedFields,
          before: {
            name: existing.user.name,
            role: existing.role,
            permissions: existing.permissions,
            isActive: existing.isActive,
          },
          after: {
            actions,
            staffUserId: existing.userId,
            email: existing.user.email,
            name: dto.name ?? existing.user.name,
            role: nextRole,
            permissions: nextPermissions,
            isActive: nextActive,
            reason: dto.reason,
          },
          requestId: randomUUID(),
        },
      });

      const refreshed = await tx.platformStaff.findUniqueOrThrow({
        where: { id },
        include: staffInclude,
      });
      return this.formatStaffItem(refreshed);
    });
  }

  async remove(
    actor: AuthPrincipal,
    id: string,
    rawReason?: string,
  ): Promise<{ deleted: boolean; id: string }> {
    const existing = await this.prisma.platformStaff.findUnique({
      where: { id },
      include: staffInclude,
    });
    if (!existing) {
      throw new NotFoundException('Internal staff record not found');
    }
    if (existing.userId === actor.userId) {
      throw new BadRequestException('You cannot delete your own internal staff account');
    }

    const reason = (rawReason || 'Removed internal staff access from Master Panel').trim().slice(0, 500);
    if (reason.length < 3) {
      throw new BadRequestException('Please provide a valid audit reason');
    }

    return this.prisma.$transaction(async (tx) => {
      await this.assertNotLastSuperAdmin(tx, existing, 'NONE', false);

      await tx.platformStaff.delete({ where: { id } });

      await tx.user.update({
        where: { id: existing.userId },
        data: { platformRole: PlatformRole.NONE },
      });

      await tx.authSession.updateMany({
        where: {
          userId: existing.userId,
          revokedAt: null,
        },
        data: {
          revokedAt: new Date(),
          revokeReason: 'INTERNAL_STAFF_DELETED',
        },
      });

      await tx.auditLog.create({
        data: {
          id: randomUUID(),
          businessId: null,
          actorId: actor.userId,
          actorRole: actor.platformStaffRole ?? actor.platformRole,
          sourcePanel: 'MASTER_PANEL',
          action: 'STAFF_DELETED',
          entityType: 'PLATFORM_STAFF',
          entityId: id,
          recordId: id,
          outcome: 'SUCCESS',
          changedFields: ['deleted'],
          before: {
            staffUserId: existing.userId,
            email: existing.user.email,
            name: existing.user.name,
            role: existing.role,
            permissions: existing.permissions,
            isActive: existing.isActive,
          },
          after: {
            deleted: true,
            reason,
          },
          requestId: randomUUID(),
        },
      });

      return { deleted: true, id };
    });
  }
}
