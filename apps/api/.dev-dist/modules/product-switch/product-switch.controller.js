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
exports.SuperAdminSwitchController = exports.BusinessAdminSwitchController = exports.PublicCategorySwitchController = exports.PublicProductSwitchController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const current_principal_decorator_1 = require("../../common/auth/current-principal.decorator");
const public_decorator_1 = require("../../common/auth/public.decorator");
const require_permission_decorator_1 = require("../../common/auth/require-permission.decorator");
const super_admin_guard_1 = require("../../common/auth/super-admin.guard");
const domain_exception_1 = require("../../common/errors/domain.exception");
const error_codes_1 = require("../../common/errors/error-codes");
const product_switch_dto_1 = require("./product-switch.dto");
const product_switch_service_1 = require("./product-switch.service");
let PublicProductSwitchController = class PublicProductSwitchController {
    service;
    constructor(service) {
        this.service = service;
    }
    getProductSwitch(id) {
        return this.service.getProductSwitch(id);
    }
};
exports.PublicProductSwitchController = PublicProductSwitchController;
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)(':id/switch'),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], PublicProductSwitchController.prototype, "getProductSwitch", null);
exports.PublicProductSwitchController = PublicProductSwitchController = __decorate([
    (0, swagger_1.ApiTags)('product-switch'),
    (0, common_1.Controller)('products'),
    __metadata("design:paramtypes", [product_switch_service_1.ProductSwitchService])
], PublicProductSwitchController);
let PublicCategorySwitchController = class PublicCategorySwitchController {
    service;
    constructor(service) {
        this.service = service;
    }
    getCategorySwitchItems(categoryId, query) {
        if (categoryId.toLowerCase() !== 'all' &&
            !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(categoryId)) {
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'Category id must be a UUID or "all"', common_1.HttpStatus.BAD_REQUEST);
        }
        return this.service.getCategorySwitchItems(categoryId, query.page, query.pageSize);
    }
};
exports.PublicCategorySwitchController = PublicCategorySwitchController;
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)(':id/switch-items'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, product_switch_dto_1.SwitchCategoryQueryDto]),
    __metadata("design:returntype", void 0)
], PublicCategorySwitchController.prototype, "getCategorySwitchItems", null);
exports.PublicCategorySwitchController = PublicCategorySwitchController = __decorate([
    (0, swagger_1.ApiTags)('product-switch'),
    (0, common_1.Controller)('categories'),
    __metadata("design:paramtypes", [product_switch_service_1.ProductSwitchService])
], PublicCategorySwitchController);
let BusinessAdminSwitchController = class BusinessAdminSwitchController {
    service;
    constructor(service) {
        this.service = service;
    }
    requireBusinessId(p) {
        if (!p.businessId) {
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.AUTH_FORBIDDEN, 'Business scope required', common_1.HttpStatus.FORBIDDEN);
        }
        return p.businessId;
    }
    updateProductSwitch(p, req, id, dto) {
        return this.service.updateProductSwitch(this.requireBusinessId(p), p.userId, req.context?.requestId, id, dto);
    }
    bulkSwitchTemplate(p, req, dto) {
        return this.service.bulkSwitchTemplate(this.requireBusinessId(p), p.userId, req.context?.requestId, dto);
    }
};
exports.BusinessAdminSwitchController = BusinessAdminSwitchController;
__decorate([
    (0, common_1.Put)(':id/switch'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Req)()),
    __param(2, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(3, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object, String, product_switch_dto_1.UpdateProductSwitchDto]),
    __metadata("design:returntype", void 0)
], BusinessAdminSwitchController.prototype, "updateProductSwitch", null);
__decorate([
    (0, common_1.Post)('bulk-switch-template'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Req)()),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object, product_switch_dto_1.BulkSwitchTemplateDto]),
    __metadata("design:returntype", void 0)
], BusinessAdminSwitchController.prototype, "bulkSwitchTemplate", null);
exports.BusinessAdminSwitchController = BusinessAdminSwitchController = __decorate([
    (0, swagger_1.ApiTags)('business-admin-switch'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('admin/products'),
    __metadata("design:paramtypes", [product_switch_service_1.ProductSwitchService])
], BusinessAdminSwitchController);
let SuperAdminSwitchController = class SuperAdminSwitchController {
    service;
    constructor(service) {
        this.service = service;
    }
    listPending() {
        return this.service.listPending();
    }
    approve(p, req, id) {
        return this.service.approve(p.userId, req.context?.requestId, id);
    }
    reject(p, req, id, dto) {
        return this.service.reject(p.userId, req.context?.requestId, id, dto.reason);
    }
    toggleAutoApprove(p, req, businessId, dto) {
        return this.service.toggleBusinessAutoApprove(p.userId, req.context?.requestId, businessId, dto.enabled);
    }
};
exports.SuperAdminSwitchController = SuperAdminSwitchController;
__decorate([
    (0, common_1.Get)('switch/pending'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], SuperAdminSwitchController.prototype, "listPending", null);
__decorate([
    (0, common_1.Post)('switch/:id/approve'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Req)()),
    __param(2, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object, String]),
    __metadata("design:returntype", void 0)
], SuperAdminSwitchController.prototype, "approve", null);
__decorate([
    (0, common_1.Post)('switch/:id/reject'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Req)()),
    __param(2, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(3, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object, String, product_switch_dto_1.RejectSwitchDto]),
    __metadata("design:returntype", void 0)
], SuperAdminSwitchController.prototype, "reject", null);
__decorate([
    (0, common_1.Put)('businesses/:id/switch-auto-approve'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Req)()),
    __param(2, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(3, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object, String, product_switch_dto_1.ToggleSwitchAutoApproveDto]),
    __metadata("design:returntype", void 0)
], SuperAdminSwitchController.prototype, "toggleAutoApprove", null);
exports.SuperAdminSwitchController = SuperAdminSwitchController = __decorate([
    (0, swagger_1.ApiTags)('super-admin-switch'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(super_admin_guard_1.SuperAdminGuard),
    (0, common_1.Controller)('super-admin'),
    __metadata("design:paramtypes", [product_switch_service_1.ProductSwitchService])
], SuperAdminSwitchController);
//# sourceMappingURL=product-switch.controller.js.map