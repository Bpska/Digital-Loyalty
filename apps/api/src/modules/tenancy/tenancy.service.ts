import { HttpStatus, Injectable } from '@nestjs/common';
import { MembershipRole } from '@prisma/client';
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
        select: { id: true, name: true, slug: true, category: true, status: true, timezone: true, currency: true },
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
  ) {
    let user = await this.prisma.user.findFirst({
      where: { email: data.email.toLowerCase().trim() },
    });

    if (!user) {
      user = await this.prisma.user.create({
        data: {
          id: uuidv7(),
          email: data.email.toLowerCase().trim(),
          phone: data.phone || null,
          name: data.name.trim(),
        },
      });
    }

    const membership = await this.prisma.membership.upsert({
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

    return {
      id: membership.id,
      userId: membership.userId,
      name: membership.user.name,
      email: membership.user.email,
      phone: membership.user.phone,
      role: membership.role,
      isActive: membership.isActive,
    };
  }

  async removeStaff(businessId: string, membershipId: string) {
    const result = await this.prisma.membership.updateMany({
      where: { id: membershipId, businessId },
      data: { isActive: false, deletedAt: new Date() },
    });
    if (result.count === 0) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Staff membership not found', HttpStatus.NOT_FOUND);
    }
    return { success: true };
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
