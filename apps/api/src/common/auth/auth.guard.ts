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
import { PLATFORM_PERMISSIONS, normalizePlatformPermissions } from './platform-permissions';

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
      select: { id: true },
    });

    if (!session) {
      throw new DomainException(ErrorCode.AUTH_SESSION_REVOKED, 'Session is revoked or expired', HttpStatus.UNAUTHORIZED);
    }

    const user = await this.prisma.user.findFirst({
      where: { id: claims.sub, isActive: true, deletedAt: null },
      select: {
        id: true,
        platformRole: true,
        platformStaff: {
          select: { role: true, permissions: true, isActive: true },
        },
      },
    });
    if (!user) {
      throw new DomainException(ErrorCode.AUTH_SESSION_REVOKED, 'User is inactive or deleted', HttpStatus.UNAUTHORIZED);
    }

    let effectivePlatformRole = user.platformRole;
    let platformStaffRole: string | undefined;
    let platformPermissions: string[] = [];

    if (user.platformStaff) {
      if (user.platformStaff.isActive) {
        platformStaffRole = user.platformStaff.role;
        platformPermissions = normalizePlatformPermissions(
          user.platformStaff.role,
          user.platformStaff.permissions,
        );
        if (user.platformStaff.role === 'SUPER_ADMIN') {
          effectivePlatformRole = 'SUPER_ADMIN';
        }
      } else {
        // Deactivated internal staff loses platform access immediately even if user.platformRole was stale.
        effectivePlatformRole = 'NONE';
      }
    } else if (user.platformRole === 'SUPER_ADMIN') {
      platformStaffRole = 'SUPER_ADMIN';
      platformPermissions = [...PLATFORM_PERMISSIONS];
    }

    const principal: AuthPrincipal = {
      userId: user.id,
      sessionId: claims.sessionId,
      platformRole: effectivePlatformRole,
      ...(platformStaffRole ? { platformStaffRole } : {}),
      ...(platformPermissions.length ? { platformPermissions } : {}),
    };

    let activeBusinessId = claims.businessId;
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
        throw new DomainException(ErrorCode.AUTH_SESSION_REVOKED, 'Business access has been removed', HttpStatus.UNAUTHORIZED);
      }
    }

    if (!activeBusinessId) {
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

