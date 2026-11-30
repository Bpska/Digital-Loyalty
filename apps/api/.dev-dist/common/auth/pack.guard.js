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
exports.PackGuard = void 0;
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const domain_exception_1 = require("../errors/domain.exception");
const error_codes_1 = require("../errors/error-codes");
const tenant_prisma_service_1 = require("../../database/tenant-prisma.service");
const require_pack_decorator_1 = require("./require-pack.decorator");
let PackGuard = class PackGuard {
    reflector;
    db;
    constructor(reflector, db) {
        this.reflector = reflector;
        this.db = db;
    }
    async canActivate(context) {
        const required = this.reflector.getAllAndOverride(require_pack_decorator_1.REQUIRED_PACKS, [context.getHandler(), context.getClass()]) ?? [];
        if (!required.length)
            return true;
        const principal = context.switchToHttp().getRequest().context.principal;
        if (!principal?.businessId)
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.TENANT_MEMBERSHIP_REQUIRED, 'Business membership is required', common_1.HttpStatus.FORBIDDEN);
        const businessId = principal.businessId;
        const enabled = await this.db.forTenant(businessId, async (tx) => (await tx.businessIndustryPack.count({ where: { businessId, enabled: true, pack: { in: required } } })) > 0);
        if (!enabled)
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.AUTH_FORBIDDEN, `Requires an enabled ${required.join(' or ')} pack`, common_1.HttpStatus.FORBIDDEN);
        return true;
    }
};
exports.PackGuard = PackGuard;
exports.PackGuard = PackGuard = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [core_1.Reflector, tenant_prisma_service_1.TenantPrismaService])
], PackGuard);
//# sourceMappingURL=pack.guard.js.map