import { CanActivate, ExecutionContext, HttpStatus, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { MembershipRole } from '@prisma/client';
import { DomainException } from '../errors/domain.exception';
import { ErrorCode } from '../errors/error-codes';
import type { ContextualRequest } from '../http/request-context';
import { roleHasPermission, type Permission } from './permissions';
import { REQUIRED_PERMISSIONS } from './require-permission.decorator';
@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}
  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<Permission[] | undefined>(REQUIRED_PERMISSIONS, [context.getHandler(), context.getClass()]) ?? [];
    if (required.length === 0) return true;
    const principal = context.switchToHttp().getRequest<ContextualRequest>().context.principal;
    if (!principal?.businessId) {
      throw new DomainException(ErrorCode.TENANT_MEMBERSHIP_REQUIRED, 'Business membership is required', HttpStatus.FORBIDDEN);
    }
    if (principal.platformRole === 'SUPER_ADMIN') return true;
    if (!principal.membershipRole || !Object.values(MembershipRole).includes(principal.membershipRole as MembershipRole) || !required.every((permission) => roleHasPermission(principal.membershipRole as MembershipRole, permission))) {
      throw new DomainException(ErrorCode.AUTH_FORBIDDEN, 'Permission denied', HttpStatus.FORBIDDEN);
    }
    return true;
  }
}
