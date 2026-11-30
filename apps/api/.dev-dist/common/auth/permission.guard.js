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
exports.PermissionGuard = void 0;
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const client_1 = require("@prisma/client");
const domain_exception_1 = require("../errors/domain.exception");
const error_codes_1 = require("../errors/error-codes");
const permissions_1 = require("./permissions");
const require_permission_decorator_1 = require("./require-permission.decorator");
let PermissionGuard = class PermissionGuard {
    reflector;
    constructor(reflector) {
        this.reflector = reflector;
    }
    canActivate(context) {
        const required = this.reflector.getAllAndOverride(require_permission_decorator_1.REQUIRED_PERMISSIONS, [context.getHandler(), context.getClass()]) ?? [];
        if (required.length === 0)
            return true;
        const req = context.switchToHttp().getRequest();
        const principal = req.context.principal;
        if (!principal)
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.AUTH_FORBIDDEN, 'Authentication required', common_1.HttpStatus.FORBIDDEN);
        if (principal.platformRole === 'SUPER_ADMIN')
            return true;
        if (!principal.businessId || !principal.membershipRole || !Object.values(client_1.MembershipRole).includes(principal.membershipRole) || !required.every((permission) => (0, permissions_1.roleHasPermission)(principal.membershipRole, permission))) {
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.AUTH_FORBIDDEN, 'Permission denied', common_1.HttpStatus.FORBIDDEN);
        }
        return true;
    }
};
exports.PermissionGuard = PermissionGuard;
exports.PermissionGuard = PermissionGuard = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [core_1.Reflector])
], PermissionGuard);
//# sourceMappingURL=permission.guard.js.map