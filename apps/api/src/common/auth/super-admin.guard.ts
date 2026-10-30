import { CanActivate, ExecutionContext, HttpStatus, Injectable } from '@nestjs/common';
import { DomainException } from '../errors/domain.exception';
import { ErrorCode } from '../errors/error-codes';
import type { ContextualRequest } from '../http/request-context';

@Injectable()
export class SuperAdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const principal = context.switchToHttp().getRequest<ContextualRequest>().context?.principal;
    if (!principal || principal.platformRole !== 'SUPER_ADMIN') {
      throw new DomainException(
        ErrorCode.AUTH_FORBIDDEN,
        'Super administrator access required',
        HttpStatus.FORBIDDEN,
      );
    }
    return true;
  }
}

