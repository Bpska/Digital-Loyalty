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
exports.SalesController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const current_principal_decorator_1 = require("../../common/auth/current-principal.decorator");
const require_permission_decorator_1 = require("../../common/auth/require-permission.decorator");
const finalize_sale_dto_1 = require("./dto/finalize-sale.dto");
const cash_drawer_dto_1 = require("./dto/cash-drawer.dto");
const sales_service_1 = require("./sales.service");
let SalesController = class SalesController {
    service;
    constructor(service) {
        this.service = service;
    }
    customerLoyalty(p, phone) {
        return this.service.getCustomerLoyalty(p.businessId, phone);
    }
    list(p) {
        return this.service.list(p.businessId);
    }
    reconcile(p, key) {
        return this.service.reconcile(p.businessId, key);
    }
    get(p, documentId) {
        return this.service.getInvoice(p.businessId, documentId);
    }
    createSale(p, key, dto) {
        return this.service.createQuickSale(p.businessId, p.userId, dto, key);
    }
    finalize(p, key, dto) {
        return this.service.finalize(p.businessId, p.userId, key, dto);
    }
    openDrawer(p, dto) {
        return this.service.openDrawer(p.businessId, p.userId, dto);
    }
    closeDrawer(p, drawerId, dto) {
        return this.service.closeDrawer(p.businessId, p.userId, drawerId, dto);
    }
};
exports.SalesController = SalesController;
__decorate([
    (0, common_1.Get)('customer-loyalty'),
    (0, require_permission_decorator_1.RequirePermission)('billing:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)('phone')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], SalesController.prototype, "customerLoyalty", null);
__decorate([
    (0, common_1.Get)(),
    (0, require_permission_decorator_1.RequirePermission)('billing:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], SalesController.prototype, "list", null);
__decorate([
    (0, common_1.Get)('reconcile/:key'),
    (0, require_permission_decorator_1.RequirePermission)('billing:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('key')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], SalesController.prototype, "reconcile", null);
__decorate([
    (0, common_1.Get)(':documentId'),
    (0, require_permission_decorator_1.RequirePermission)('billing:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('documentId', new common_1.ParseUUIDPipe())),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], SalesController.prototype, "get", null);
__decorate([
    (0, common_1.Post)(),
    (0, require_permission_decorator_1.RequirePermission)('billing:create'),
    (0, swagger_1.ApiHeader)({ name: 'Idempotency-Key', required: false }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Headers)('idempotency-key')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object, Object]),
    __metadata("design:returntype", void 0)
], SalesController.prototype, "createSale", null);
__decorate([
    (0, common_1.Post)('finalize'),
    (0, require_permission_decorator_1.RequirePermission)('billing:create'),
    (0, swagger_1.ApiHeader)({ name: 'Idempotency-Key', required: true }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Headers)('idempotency-key')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, finalize_sale_dto_1.FinalizeSaleDto]),
    __metadata("design:returntype", void 0)
], SalesController.prototype, "finalize", null);
__decorate([
    (0, common_1.Post)('cash-drawers/open'),
    (0, require_permission_decorator_1.RequirePermission)('billing:create'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, cash_drawer_dto_1.OpenCashDrawerDto]),
    __metadata("design:returntype", void 0)
], SalesController.prototype, "openDrawer", null);
__decorate([
    (0, common_1.Post)('cash-drawers/:drawerId/close'),
    (0, require_permission_decorator_1.RequirePermission)('billing:create'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('drawerId', new common_1.ParseUUIDPipe())),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, cash_drawer_dto_1.CloseCashDrawerDto]),
    __metadata("design:returntype", void 0)
], SalesController.prototype, "closeDrawer", null);
exports.SalesController = SalesController = __decorate([
    (0, swagger_1.ApiTags)('business-sales'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('business/sales'),
    __metadata("design:paramtypes", [sales_service_1.SalesService])
], SalesController);
//# sourceMappingURL=sales.controller.js.map