import { BadRequestException, ConflictException, ForbiddenException, HttpStatus, Injectable } from '@nestjs/common';
import * as argon2 from 'argon2';
import { MembershipRole, Prisma } from '@prisma/client';
import { v7 as uuidv7 } from 'uuid';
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
  ) {}

  listMemberships(userId: string) {
    return this.prisma.membership.findMany({
      where: { userId, isActive: true, deletedAt: null, business: { deletedAt: null } },
      select: {
        id: true,
        role: true,
        business: { select: { id: true, name: true, slug: true, category: true, status: true } },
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
        select: { id: true, name: true, slug: true, category: true, status: true, timezone: true, currency: true, isOpen: true },
      }),
    );
  }

  updateOpenStatus(activeBusinessId: string, businessId: string, isOpen: boolean) {
    if (activeBusinessId !== businessId) {
      throw new ForbiddenException('Switch to this business before updating its status.');
    }
    return this.tenantPrisma.forTenant(activeBusinessId, (transaction) =>
      transaction.business.update({
        where: { id: activeBusinessId, deletedAt: null },
        data: { isOpen },
        select: { id: true, isOpen: true },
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
    return this.tenantPrisma.forTenant(businessId, (transaction) =>
      transaction.business.update({
        where: { id: businessId },
        data: { name: trimmedName },
        select: { id: true, name: true, slug: true, category: true, status: true, timezone: true, currency: true },
      }),
    );
  }

  async listStaff(businessId: string) {
    const members = await this.prisma.membership.findMany({
      where: { businessId, deletedAt: null },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true, passwordHash: true } },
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
        hasPassword: Boolean(m.user.passwordHash),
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
    principal: AuthPrincipal,
    data: { name: string; email: string; phone?: string; role: MembershipRole; password?: string },
  ) {
    this.checkStaffRole(principal, data.role);
    const name = data.name.trim();
    if (name.length < 2) throw new BadRequestException('Enter the staff member’s full name.');
    const email = data.email.toLowerCase().trim();
    const passwordHash = data.password
      ? await argon2.hash(data.password, { type: argon2.argon2id })
      : undefined;

    try {
      return await this.prisma.$transaction(async (tx) => {
        let user = await tx.user.findUnique({
          where: { email },
          include: { memberships: { select: { businessId: true, role: true } } },
        });
        if (!user) {
          if (!passwordHash) throw new BadRequestException('Set an initial password for this new account.');
          user = await tx.user.create({
            data: { id: uuidv7(), email, name, phone: data.phone || null, passwordHash },
            include: { memberships: { select: { businessId: true, role: true } } },
          });
        } else {
          if (!user.isActive || user.deletedAt) throw new ConflictException('This staff account is inactive.');
          const existing = user.memberships.find((member) => member.businessId === businessId);
          if (existing) this.checkStaffRole(principal, existing.role);
          if (!user.passwordHash) {
            // Only establish a password for a legacy account owned solely by this business.
            if (!existing || user.memberships.length !== 1 || user.platformRole !== 'NONE' ||
                user.personRole || user.emailVerifiedAt || user.phoneVerifiedAt) {
              throw new ConflictException('This account needs to set a password through its own account recovery.');
            }
            if (!passwordHash) throw new BadRequestException('Set an initial password for this staff account.');
            await tx.user.updateMany({ where: { id: user.id, passwordHash: null }, data: { passwordHash } });
          }
        }

        const membership = await tx.membership.upsert({
          where: { businessId_userId: { businessId, userId: user.id } },
          create: { id: uuidv7(), businessId, userId: user.id, role: data.role },
          update: { role: data.role, isActive: true, deletedAt: null },
          include: { user: { select: { name: true, email: true, phone: true, passwordHash: true } } },
        });
        return {
          id: membership.id,
          userId: membership.userId,
          name: membership.user.name,
          email: membership.user.email,
          phone: membership.user.phone,
          role: membership.role,
          isActive: membership.isActive,
          hasPassword: Boolean(membership.user.passwordHash),
        };
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('This email or phone is already in use. Check the staff details and try again.');
      }
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034') {
        throw new ConflictException('Staff details changed while saving. Try again.');
      }
      throw error;
    }
  }

  private checkStaffRole(principal: AuthPrincipal, role: MembershipRole) {
    if (role === 'OWNER' || (role === 'ADMIN' && principal.membershipRole !== 'OWNER' && principal.platformRole !== 'SUPER_ADMIN')) {
      throw new ForbiddenException('You cannot assign or change this role.');
    }
  }

  async updateStaffRole(businessId: string, principal: AuthPrincipal, membershipId: string, role: MembershipRole) {
    this.checkStaffRole(principal, role);
    const target = await this.getManageableStaff(businessId, principal, membershipId);
    const result = await this.prisma.membership.updateMany({
      where: { id: membershipId, businessId, deletedAt: null, role: target.role },
      data: { role },
    });
    if (!result.count) throw new ConflictException('Staff details changed while saving. Try again.');
    return { id: membershipId, role };
  }

  async removeStaff(businessId: string, principal: AuthPrincipal, membershipId: string) {
    const target = await this.getManageableStaff(businessId, principal, membershipId);
    const result = await this.prisma.membership.updateMany({
      where: { id: membershipId, businessId, deletedAt: null, role: target.role },
      data: { isActive: false, deletedAt: new Date() },
    });
    if (!result.count) throw new ConflictException('Staff details changed while saving. Try again.');
    return { success: true };
  }

  private async getManageableStaff(businessId: string, principal: AuthPrincipal, membershipId: string) {
    const target = await this.prisma.membership.findFirst({
      where: { id: membershipId, businessId, deletedAt: null },
      select: { userId: true, role: true },
    });
    if (!target) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Staff membership not found', HttpStatus.NOT_FOUND);
    if (target.userId === principal.userId) throw new ForbiddenException('You cannot change your own staff access.');
    this.checkStaffRole(principal, target.role);
    return target;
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
    await this.prisma.moduleSetting.upsert({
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
    return { moduleKey, enabled };
  }

  async getAuditLogs(businessId: string, limit = 50) {
    return this.prisma.auditLog.findMany({
      where: { businessId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }
}
