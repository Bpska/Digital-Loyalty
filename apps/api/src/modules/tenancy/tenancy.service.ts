import { HttpStatus, Injectable, Optional } from '@nestjs/common';
import { MembershipRole } from '@prisma/client';
import { v7 as uuidv7 } from 'uuid';
import { AuditService } from '../../common/audit/audit.service';
import { sanitizeAuditValue } from '../../common/audit/audit-sanitizer';
import type { AuthPrincipal } from '../../common/http/request-context';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';
import { PrismaService } from '../../database/prisma.service';
import { TenantPrismaService } from '../../database/tenant-prisma.service';

@Injectable()
export class TenancyService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantPrisma: TenantPrismaService,
    @Optional() private readonly audit?: AuditService,
  ) {}

  listMemberships(userId: string) {
    return this.prisma.membership.findMany({
      where: { userId, isActive: true, deletedAt: null, business: { deletedAt: null } },
      select: {
        id: true,
        role: true,
        business: { select: { id: true, businessCode: true, name: true, slug: true, category: true, status: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  currentTenant(principal: AuthPrincipal) {
    if (!principal.businessId) {
      throw new DomainException(
        ErrorCode.TENANT_MEMBERSHIP_REQUIRED,
        'The current session is not associated with a business',
        HttpStatus.FORBIDDEN,
      );
    }
    const businessId = principal.businessId;
    return this.tenantPrisma.forTenant(businessId, (transaction) =>
      transaction.business.findUniqueOrThrow({
        where: { id: businessId },
        select: {
          id: true,
          businessCode: true,
          name: true,
          slug: true,
          category: true,
          status: true,
          timezone: true,
          currency: true,
        },
      }),
    );
  }

  updateCurrentTenant(principal: AuthPrincipal, name: string) {
    if (!principal.businessId) {
      throw new DomainException(
        ErrorCode.TENANT_MEMBERSHIP_REQUIRED,
        'The current session is not associated with a business',
        HttpStatus.FORBIDDEN,
      );
    }
    const businessId = principal.businessId;
    const trimmedName = name.trim();
    return this.tenantPrisma.forTenant(businessId, async (transaction) => {
      const existing = await transaction.business.findUniqueOrThrow({
        where: { id: businessId },
        select: { id: true, businessCode: true, name: true },
      });
      const updated = await transaction.business.update({
        where: { id: businessId },
        data: { name: trimmedName },
        select: {
          id: true,
          businessCode: true,
          name: true,
          slug: true,
          category: true,
          status: true,
          timezone: true,
          currency: true,
        },
      });
      await this.audit?.record(
        {
          businessId,
          businessCode: updated.businessCode,
          actorId: principal.userId,
          actorRole: principal.membershipRole || principal.platformRole,
          action: 'BUSINESS_PROFILE_UPDATED',
          entityType: 'Business',
          entityId: businessId,
          recordId: businessId,
          before: { name: existing.name },
          after: { name: updated.name },
        },
        transaction,
      );
      return updated;
    });
  }

  async listStaff(businessId: string) {
    const members = await this.prisma.membership.findMany({
      where: { businessId, deletedAt: null },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
      },
      orderBy: { createdAt: 'asc' },
    });

    const invites = await this.prisma.staffInvite.findMany({
      where: { businessId, acceptedAt: null, revokedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' },
    });

    return {
      members: members.map((m) => ({
        id: m.id,
        userId: m.userId,
        name: m.user.name,
        email: m.user.email,
        phone: m.user.phone,
        role: m.role,
        isActive: m.isActive,
        createdAt: m.createdAt,
      })),
      invites: invites.map((inv) => ({
        id: inv.id,
        email: inv.email,
        phone: inv.phone,
        role: inv.role,
        status: 'PENDING',
        expiresAt: inv.expiresAt,
        createdAt: inv.createdAt,
      })),
    };
  }

  async inviteStaff(
    businessId: string,
    invitedById: string,
    data: { name: string; email: string; phone?: string; role: MembershipRole },
    actorRole?: string,
  ) {
    if (!businessId) {
      throw new DomainException(ErrorCode.TENANT_MEMBERSHIP_REQUIRED, 'Business context is required', HttpStatus.FORBIDDEN);
    }
    // An owner is only created when the business is set up; owners cannot be removed afterwards.
    if (data.role === 'OWNER') {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Nobody can be invited as the business owner', HttpStatus.FORBIDDEN);
    }
    if (data.role === 'ADMIN' && actorRole !== 'OWNER') {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Only the owner can add an admin', HttpStatus.FORBIDDEN);
    }
    return this.prisma.$transaction(async (tx) => {
      let user = await tx.user.findFirst({
        where: { email: data.email.toLowerCase().trim() },
      });

      const existingAccount = Boolean(user);
      if (user && !await tx.membership.findUnique({ where: { businessId_userId: { businessId, userId: user.id } }, select: { id: true } })) {
        throw new DomainException(ErrorCode.VALIDATION_FAILED, 'This email already has a HeyLane account. Use a different email for the staff login.', HttpStatus.CONFLICT);
      }
      if (!user) {
        user = await tx.user.create({
          data: {
            id: uuidv7(),
            email: data.email.toLowerCase().trim(),
            phone: data.phone || null,
            name: data.name.trim(),
          },
        });
      }

      const existingMembership = await tx.membership.findUnique({
        where: { businessId_userId: { businessId, userId: user.id } },
        select: { role: true, isActive: true },
      });
      // Inviting an existing owner or admin with another role would quietly remove them.
      if (existingMembership?.isActive && existingMembership.role !== data.role) {
        this.assertMayChange(existingMembership.role, actorRole);
      }

      const membership = await tx.membership.upsert({
        where: {
          businessId_userId: {
            businessId,
            userId: user.id,
          },
        },
        create: {
          id: uuidv7(),
          businessId,
          userId: user.id,
          role: data.role,
          isActive: true,
        },
        update: {
          role: data.role,
          isActive: true,
          deletedAt: null,
        },
        include: {
          user: { select: { id: true, name: true, email: true, phone: true } },
        },
      });

      await this.audit?.record(
        {
          businessId,
          actorId: invitedById,
          action: existingMembership ? 'STAFF_ROLE_UPDATED' : 'STAFF_INVITED',
          entityType: 'Membership',
          entityId: membership.id,
          recordId: membership.id,
          before: existingMembership ? { role: existingMembership.role, isActive: existingMembership.isActive } : null,
          after: {
            userId: membership.userId,
            email: membership.user.email,
            role: membership.role,
            isActive: membership.isActive,
          },
        },
        tx,
      );

      return {
        id: membership.id,
        userId: membership.userId,
        name: existingAccount ? data.name.trim() : membership.user.name,
        email: membership.user.email,
        phone: existingAccount ? null : membership.user.phone,
        role: membership.role,
        isActive: membership.isActive,
      };
    });
  }

  /** The owner can never be removed or demoted, and only the owner may change an admin. */
  private assertMayChange(targetRole: MembershipRole, actorRole?: string) {
    if (targetRole === 'OWNER') {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, 'The business owner cannot be removed or given another role', HttpStatus.FORBIDDEN);
    }
    if (targetRole === 'ADMIN' && actorRole !== 'OWNER') {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Only the owner can remove or change an admin', HttpStatus.FORBIDDEN);
    }
  }

  async removeStaff(businessId: string, membershipId: string, actorRole?: string) {
    if (!businessId) {
      throw new DomainException(ErrorCode.TENANT_MEMBERSHIP_REQUIRED, 'Business context is required', HttpStatus.FORBIDDEN);
    }
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.membership.findFirst({
        where: { id: membershipId, businessId, deletedAt: null },
        select: { id: true, userId: true, role: true, isActive: true },
      });
      if (!existing) {
        throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Staff membership not found', HttpStatus.NOT_FOUND);
      }
      this.assertMayChange(existing.role, actorRole);
      await tx.membership.update({
        where: { id: membershipId },
        data: { isActive: false, deletedAt: new Date() },
      });
      await this.audit?.record(
        {
          businessId,
          action: 'STAFF_REMOVED',
          entityType: 'Membership',
          entityId: membershipId,
          recordId: membershipId,
          before: { role: existing.role, isActive: existing.isActive },
          after: { role: existing.role, isActive: false },
        },
        tx,
      );
      return { success: true };
    });
  }

  async getModules(businessId: string) {
    const settings = await this.prisma.moduleSetting.findMany({
      where: { businessId },
    });
    const map: Record<string, boolean> = {
      restaurant: true,
      hotel: true,
      retail: true,
      pharmacy: true,
      clinic: false,
    };
    for (const s of settings) {
      map[s.moduleKey] = s.enabled;
    }
    return map;
  }

  async toggleModule(businessId: string, moduleKey: string, enabled: boolean) {
    if (!businessId) {
      throw new DomainException(ErrorCode.TENANT_MEMBERSHIP_REQUIRED, 'Business context is required', HttpStatus.FORBIDDEN);
    }
    await this.prisma.$transaction(async (tx) => {
      const prior = await tx.moduleSetting.findUnique({
        where: { businessId_moduleKey: { businessId, moduleKey } },
        select: { id: true, enabled: true },
      });
      const setting = await tx.moduleSetting.upsert({
        where: {
          businessId_moduleKey: {
            businessId,
            moduleKey,
          },
        },
        create: {
          id: uuidv7(),
          businessId,
          moduleKey,
          enabled,
        },
        update: {
          enabled,
        },
      });
      await this.audit?.record(
        {
          businessId,
          action: 'BUSINESS_MODULE_TOGGLED',
          entityType: 'ModuleSetting',
          entityId: setting.id,
          recordId: setting.id,
          before: prior ? { moduleKey, enabled: prior.enabled } : null,
          after: { moduleKey, enabled },
        },
        tx,
      );
    });
    return { moduleKey, enabled };
  }

  async getAuditLogs(businessId: string | undefined, limit = 50) {
    if (!businessId) {
      throw new DomainException(
        ErrorCode.TENANT_MEMBERSHIP_REQUIRED,
        'The current session is not associated with a business',
        HttpStatus.FORBIDDEN,
      );
    }
    const safeLimit = Math.min(Math.max(1, Number(limit) || 50), 200);
    const logs = await this.prisma.auditLog.findMany({
      where: { businessId },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: safeLimit,
    });
    return logs.map((l) => ({
      ...l,
      before: sanitizeAuditValue(l.before),
      after: sanitizeAuditValue(l.after),
    }));
  }
}
