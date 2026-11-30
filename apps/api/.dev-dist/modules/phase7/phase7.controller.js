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
exports.Phase7Controller = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const current_principal_decorator_1 = require("../../common/auth/current-principal.decorator");
const require_permission_decorator_1 = require("../../common/auth/require-permission.decorator");
const phase7_dto_1 = require("./phase7.dto");
const phase7_service_1 = require("./phase7.service");
let Phase7Controller = class Phase7Controller {
    service;
    constructor(service) {
        this.service = service;
    }
    register(p, dto) { return this.service.registerTerminal(p.businessId, dto); }
    sync(p, dto) { return this.service.sync(p.businessId, p.userId, dto); }
    changes(p, cursor) { return this.service.changes(p.businessId, cursor); }
    gst(p, dto) { return this.service.generateGst(p.businessId, p.userId, dto); }
    gstList(p) { return this.service.listGst(p.businessId); }
    getLoyaltyProgram(p) { return this.service.getLoyaltyProgram(p.businessId); }
    loyalty(p, dto) { return this.service.configureLoyalty(p.businessId, dto); }
    loyaltyQr(p, branchId) { return this.service.loyaltyQr(p.businessId, p.userId, branchId); }
    couponActivity(p) { return this.service.couponActivity(p.businessId); }
    loyaltyAnalytics(p, timeRange) { return this.service.loyaltyAnalytics(p.businessId, timeRange); }
    listLoyaltyWallets(p) { return this.service.listLoyaltyWallets(p.businessId); }
    wallet(p, id) { return this.service.wallet(p.businessId, id); }
    adjust(p, key, dto) { return this.service.adjust(p.businessId, p.userId, key, dto); }
    redeem(p, key, dto) { return this.service.redeem(p.businessId, key, dto); }
};
exports.Phase7Controller = Phase7Controller;
__decorate([
    (0, common_1.Post)('offline/terminals'),
    (0, require_permission_decorator_1.RequirePermission)('settings:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, phase7_dto_1.RegisterOfflineTerminalDto]),
    __metadata("design:returntype", void 0)
], Phase7Controller.prototype, "register", null);
__decorate([
    (0, common_1.Post)('offline/sync'),
    (0, require_permission_decorator_1.RequirePermission)('billing:create'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, phase7_dto_1.SyncOfflineDto]),
    __metadata("design:returntype", void 0)
], Phase7Controller.prototype, "sync", null);
__decorate([
    (0, common_1.Get)('offline/changes'),
    (0, require_permission_decorator_1.RequirePermission)('billing:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)('cursor')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], Phase7Controller.prototype, "changes", null);
__decorate([
    (0, common_1.Post)('gst/exports'),
    (0, require_permission_decorator_1.RequirePermission)('reports:view'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, phase7_dto_1.GenerateGstExportDto]),
    __metadata("design:returntype", void 0)
], Phase7Controller.prototype, "gst", null);
__decorate([
    (0, common_1.Get)('gst/exports'),
    (0, require_permission_decorator_1.RequirePermission)('reports:view'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], Phase7Controller.prototype, "gstList", null);
__decorate([
    (0, common_1.Get)('loyalty/program'),
    (0, require_permission_decorator_1.RequirePermission)('settings:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], Phase7Controller.prototype, "getLoyaltyProgram", null);
__decorate([
    (0, common_1.Post)('loyalty/program'),
    (0, require_permission_decorator_1.RequirePermission)('settings:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, phase7_dto_1.ConfigureLoyaltyDto]),
    __metadata("design:returntype", void 0)
], Phase7Controller.prototype, "loyalty", null);
__decorate([
    (0, common_1.Post)('loyalty/qr/:branchId'),
    (0, require_permission_decorator_1.RequirePermission)('settings:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('branchId', new common_1.ParseUUIDPipe())),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], Phase7Controller.prototype, "loyaltyQr", null);
__decorate([
    (0, common_1.Get)('loyalty/coupons/activity'),
    (0, require_permission_decorator_1.RequirePermission)('settings:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], Phase7Controller.prototype, "couponActivity", null);
__decorate([
    (0, common_1.Get)('loyalty/analytics'),
    (0, require_permission_decorator_1.RequirePermission)('reports:view'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)('timeRange')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], Phase7Controller.prototype, "loyaltyAnalytics", null);
__decorate([
    (0, common_1.Get)('loyalty/wallets'),
    (0, require_permission_decorator_1.RequirePermission)('billing:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], Phase7Controller.prototype, "listLoyaltyWallets", null);
__decorate([
    (0, common_1.Get)('loyalty/wallets/:customerId'),
    (0, require_permission_decorator_1.RequirePermission)('billing:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('customerId', new common_1.ParseUUIDPipe())),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], Phase7Controller.prototype, "wallet", null);
__decorate([
    (0, common_1.Post)('loyalty/adjust'),
    (0, require_permission_decorator_1.RequirePermission)('loyalty:approve'),
    (0, swagger_1.ApiHeader)({ name: 'Idempotency-Key', required: true }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Headers)('idempotency-key')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, phase7_dto_1.AdjustLoyaltyDto]),
    __metadata("design:returntype", void 0)
], Phase7Controller.prototype, "adjust", null);
__decorate([
    (0, common_1.Post)('loyalty/redeem'),
    (0, require_permission_decorator_1.RequirePermission)('billing:create'),
    (0, swagger_1.ApiHeader)({ name: 'Idempotency-Key', required: true }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Headers)('idempotency-key')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, phase7_dto_1.RedeemLoyaltyDto]),
    __metadata("design:returntype", void 0)
], Phase7Controller.prototype, "redeem", null);
exports.Phase7Controller = Phase7Controller = __decorate([
    (0, swagger_1.ApiTags)('phase7-offline-gst-loyalty'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('business/phase7'),
    __metadata("design:paramtypes", [phase7_service_1.Phase7Service])
], Phase7Controller);
//# sourceMappingURL=phase7.controller.js.map