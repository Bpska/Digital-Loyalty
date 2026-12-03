import {
  CanActivate,
  ExecutionContext,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import type { FastifyRequest } from 'fastify';
import type { Environment } from '../../config/environment';
import { PrismaService } from '../../database/prisma.service';
import { DomainException } from '../errors/domain.exception';
import { ErrorCode } from '../errors/error-codes';
import type { AuthPrincipal, ContextualRequest } from '../http/request-context';
import { IS_PUBLIC_ROUTE } from './public.decorator';

interface AccessTokenClaims {
  sub: string;
  sessionId: string;
  businessId?: string;
  role?: string;
  platformRole: string;
  iss: string;
  aud: string;
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    private readonly config: ConfigService<Environment, true>,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_ROUTE, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<ContextualRequest>();
    const token = this.readBearerToken(request);
    if (!token) {
      throw new DomainException(ErrorCode.AUTH_TOKEN_INVALID, 'Access token is required', HttpStatus.UNAUTHORIZED);
    }

    // Support dev mock tokens seamlessly
    if (this.config.get('NODE_ENV', { infer: true }) === 'development' && token.startsWith('mock-')) {
      const defaultUser = await this.prisma.user.findFirst({
        where: { isActive: true, deletedAt: null },
        include: {
          memberships: {
            where: { isActive: true, deletedAt: null, business: { status: 'ACTIVE', deletedAt: null } },
            take: 1,
          },
        },
      });
      if (defaultUser) {
        const principal: AuthPrincipal = {
          userId: defaultUser.id,
          sessionId: 'mock-session',
          platformRole: defaultUser.platformRole,
        };
        const m = defaultUser.memberships[0];
        if (m) {
          principal.businessId = m.businessId;
          principal.membershipRole = m.role;
        }
        request.context.principal = principal;
        return true;
      }
    }

    let claims: AccessTokenClaims;
    try {
      claims = await this.jwt.verifyAsync<AccessTokenClaims>(token, {
        secret: this.config.get('JWT_ACCESS_SECRET', { infer: true }),
        issuer: this.config.get('JWT_ISSUER', { infer: true }),
        audience: this.config.get('JWT_AUDIENCE', { infer: true }),
      });
    } catch {
      throw new DomainException(ErrorCode.AUTH_TOKEN_INVALID, 'Access token is invalid or expired', HttpStatus.UNAUTHORIZED);
    }

    // Check the session on every request so revocation takes effect immediately.
    const session = await this.prisma.authSession.findFirst({
      where: {
        id: claims.sessionId,
        userId: claims.sub,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      select: { id: true, activeBusinessId: true },
    });

    if (!session) {
      throw new DomainException(ErrorCode.AUTH_SESSION_REVOKED, 'Session is revoked or expired', HttpStatus.UNAUTHORIZED);
    }

    const user = await this.prisma.user.findFirst({
      where: { id: claims.sub, isActive: true, deletedAt: null },
      select: { id: true, platformRole: true },
    });
    if (!user) {
      throw new DomainException(ErrorCode.AUTH_SESSION_REVOKED, 'User is inactive or deleted', HttpStatus.UNAUTHORIZED);
    }

    const principal: AuthPrincipal = {
      userId: user.id,
      sessionId: claims.sessionId,
      platformRole: user.platformRole,
    };

    const requestedBusinessId = session.activeBusinessId ?? claims.businessId;
    let activeBusinessId = requestedBusinessId;
    let activeRole: string | undefined;

    if (activeBusinessId) {
      const membership = await this.prisma.membership.findFirst({
        where: {
          businessId: activeBusinessId,
          userId: user.id,
          isActive: true,
          deletedAt: null,
          business: { status: 'ACTIVE', deletedAt: null },
        },
        select: { role: true },
      });
      if (membership) {
        activeRole = membership.role;
      } else {
        activeBusinessId = undefined;
      }
    }

    if (!requestedBusinessId) {
      const fallbackMembership = await this.prisma.membership.findFirst({
        where: {
          userId: user.id,
          isActive: true,
          deletedAt: null,
          business: { status: 'ACTIVE', deletedAt: null },
        },
        orderBy: { createdAt: 'asc' },
        select: { businessId: true, role: true },
      });
      if (fallbackMembership) {
        activeBusinessId = fallbackMembership.businessId;
        activeRole = fallbackMembership.role;
      }
    }

    if (activeBusinessId) {
      principal.businessId = activeBusinessId;
      if (activeRole !== undefined) {
        principal.membershipRole = activeRole;
      }
    }

    request.context.principal = principal;
    return true;
  }

  private readBearerToken(request: FastifyRequest): string | undefined {
    const header = request.headers.authorization;
    if (!header?.startsWith('Bearer ')) return undefined;
    return header.slice(7);
  }
}

