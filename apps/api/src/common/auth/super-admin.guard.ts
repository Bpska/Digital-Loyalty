import { CanActivate, ExecutionContext, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { DomainException } from '../errors/domain.exception';
import { ErrorCode } from '../errors/error-codes';
import type { ContextualRequest } from '../http/request-context';
import type { PlatformPermission } from './platform-permissions';
import { PLATFORM_PERMISSIONS_KEY } from './require-platform-permission.decorator';

@Injectable()
export class SuperAdminGuard implements CanActivate {
  constructor(@Optional() private readonly reflector?: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const principal = context.switchToHttp().getRequest<ContextualRequest>().context?.principal;
    if (!principal) {
      throw new DomainException(
        ErrorCode.AUTH_FORBIDDEN,
        'Super administrator access required',
        HttpStatus.FORBIDDEN,
      );
    }

    const isSuperAdmin =
      principal.platformRole === 'SUPER_ADMIN' || principal.platformStaffRole === 'SUPER_ADMIN';

    if (isSuperAdmin) {
      return true;
    }

    const required = this.reflector?.getAllAndOverride<PlatformPermission[]>(
      PLATFORM_PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (required && required.length > 0 && principal.platformStaffRole) {
      const granted = new Set(principal.platformPermissions ?? []);
      if (required.every((perm) => granted.has(perm))) {
        return true;
      }
    }

    throw new DomainException(
      ErrorCode.AUTH_FORBIDDEN,
      required?.length
        ? `Missing required Master Panel permission: ${required.join(', ')}`
        : 'Super administrator access required',
      HttpStatus.FORBIDDEN,
    );
  }
}
