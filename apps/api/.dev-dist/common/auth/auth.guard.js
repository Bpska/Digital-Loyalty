"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthGuard = void 0;
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const jwt_1 = require("@nestjs/jwt");
const config_1 = require("@nestjs/config");
const prisma_service_1 = require("../../database/prisma.service");
const domain_exception_1 = require("../errors/domain.exception");
const error_codes_1 = require("../errors/error-codes");
const public_decorator_1 = require("./public.decorator");
let AuthGuard = class AuthGuard {
    reflector;
    jwt;
    config;
    prisma;
    constructor(reflector, jwt, config, prisma) {
        this.reflector = reflector;
        this.jwt = jwt;
        this.config = config;
        this.prisma = prisma;
    }
    async canActivate(context) {
        const isPublic = this.reflector.getAllAndOverride(public_decorator_1.IS_PUBLIC_ROUTE, [
            context.getHandler(),
            context.getClass(),
        ]);
        if (isPublic)
            return true;
        const request = context.switchToHttp().getRequest();
        const token = this.readBearerToken(request);
        if (!token) {
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.AUTH_TOKEN_INVALID, 'Access token is required', common_1.HttpStatus.UNAUTHORIZED);
        }
        let claims;
        try {
            claims = await this.jwt.verifyAsync(token, {
                secret: this.config.get('JWT_ACCESS_SECRET', { infer: true }),
                issuer: this.config.get('JWT_ISSUER', { infer: true }),
                audience: this.config.get('JWT_AUDIENCE', { infer: true }),
            });
        }
        catch {
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.AUTH_TOKEN_INVALID, 'Access token is invalid or expired', common_1.HttpStatus.UNAUTHORIZED);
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
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.AUTH_SESSION_REVOKED, 'Session is revoked or expired', common_1.HttpStatus.UNAUTHORIZED);
        }
        const user = await this.prisma.user.findFirst({
            where: { id: claims.sub, isActive: true, deletedAt: null },
            select: { id: true, platformRole: true },
        });
        if (!user) {
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.AUTH_SESSION_REVOKED, 'User is inactive or deleted', common_1.HttpStatus.UNAUTHORIZED);
        }
        const principal = {
            userId: user.id,
            sessionId: claims.sessionId,
            platformRole: user.platformRole,
        };
        let activeBusinessId = claims.businessId;
        let activeRole;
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
            }
            else {
                activeBusinessId = undefined;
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
    readBearerToken(request) {
        const header = request.headers.authorization;
        if (!header?.startsWith('Bearer '))
            return undefined;
        return header.slice(7);
    }
};
exports.AuthGuard = AuthGuard;
exports.AuthGuard = AuthGuard = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [core_1.Reflector,
        jwt_1.JwtService,
        config_1.ConfigService,
        prisma_service_1.PrismaService])
], AuthGuard);
//# sourceMappingURL=auth.guard.js.map