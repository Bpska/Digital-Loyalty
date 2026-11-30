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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SetupController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const current_principal_decorator_1 = require("../../common/auth/current-principal.decorator");
const require_permission_decorator_1 = require("../../common/auth/require-permission.decorator");
const complete_setup_dto_1 = require("./dto/complete-setup.dto");
const setup_service_1 = require("./setup.service");
let SetupController = class SetupController {
    setup;
    constructor(setup) {
        this.setup = setup;
    }
    status(p) {
        return this.setup.status(p.businessId);
    }
    async defaults(p) {
        await this.setup.provisionDefaults(p.businessId);
        return this.setup.status(p.businessId);
    }
    complete(p, dto) {
        return this.setup.complete(p.businessId, dto);
    }
};
exports.SetupController = SetupController;
__decorate([
    (0, common_1.Get)(),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:read'),
    (0, swagger_1.ApiOperation)({ summary: 'Setup progress for the authenticated business (branch, tax, terminal, tables, items)' }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], SetupController.prototype, "status", null);
__decorate([
    (0, common_1.Post)('defaults'),
    (0, require_permission_decorator_1.RequirePermission)('settings:manage'),
    (0, swagger_1.ApiOperation)({ summary: 'Create missing defaults (branch, stock location, terminal, unit, industry pack). Idempotent.' }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], SetupController.prototype, "defaults", null);
__decorate([
    (0, common_1.Post)(),
    (0, require_permission_decorator_1.RequirePermission)('settings:manage'),
    (0, swagger_1.ApiOperation)({ summary: 'Complete business setup: branch address, GST profile and (food service) tables. Idempotent.' }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, complete_setup_dto_1.CompleteSetupDto]),
    __metadata("design:returntype", void 0)
], SetupController.prototype, "complete", null);
exports.SetupController = SetupController = __decorate([
    (0, swagger_1.ApiTags)('business-setup'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('business/setup'),
    __metadata("design:paramtypes", [setup_service_1.SetupService])
], SetupController);
//# sourceMappingURL=setup.controller.js.map