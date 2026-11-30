import { CanActivate, ExecutionContext, HttpStatus, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { IndustryPack } from '@prisma/client';
import { DomainException } from '../errors/domain.exception';
import { ErrorCode } from '../errors/error-codes';
import type { ContextualRequest } from '../http/request-context';
import { TenantPrismaService } from '../../database/tenant-prisma.service';
import { REQUIRED_PACKS } from './require-pack.decorator';

@Injectable()
export class PackGuard implements CanActivate {
  constructor(private readonly reflector: Reflector, private readonly db: TenantPrismaService) { }
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const required = this.reflector.getAllAndOverride<IndustryPack[] | undefined>(REQUIRED_PACKS, [context.getHandler(), context.getClass()]) ?? [];
    if (!required.length) return true;
    const principal = context.switchToHttp().getRequest<ContextualRequest>().context.principal;
    if (!principal?.businessId) throw new DomainException(ErrorCode.TENANT_MEMBERSHIP_REQUIRED, 'Business membership is required', HttpStatus.FORBIDDEN);
    const businessId = principal.businessId;
    const enabled = await this.db.forTenant(businessId, async tx =>
      (await tx.businessIndustryPack.count({ where: { businessId, enabled: true, pack: { in: required } } })) > 0,
    );
    if (!enabled) throw new DomainException(ErrorCode.AUTH_FORBIDDEN, `Requires an enabled ${required.join(' or ')} pack`, HttpStatus.FORBIDDEN);
    return true;
  }
}

