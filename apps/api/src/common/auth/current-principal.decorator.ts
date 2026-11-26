import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { AuthPrincipal, ContextualRequest } from '../http/request-context';

export const CurrentPrincipal = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthPrincipal => {
    const request = context.switchToHttp().getRequest<ContextualRequest>();
    if (!request.context.principal) throw new Error('Authenticated principal is unavailable');
    return request.context.principal;
  },
);

export const OptionalPrincipal = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthPrincipal | undefined => {
    const request = context.switchToHttp().getRequest<ContextualRequest>();
    return request.context?.principal;
  },
);
