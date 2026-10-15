import { HttpStatus, Injectable } from '@nestjs/common';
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
}
