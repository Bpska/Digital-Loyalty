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
exports.AdminSoftwarePaymentsController = exports.SoftwareCheckoutController = void 0;
const common_1 = require("@nestjs/common");
const current_principal_decorator_1 = require("../../common/auth/current-principal.decorator");
const public_decorator_1 = require("../../common/auth/public.decorator");
const super_admin_guard_1 = require("../../common/auth/super-admin.guard");
const software_billing_service_1 = require("./software-billing.service");
const software_billing_dto_1 = require("./software-billing.dto");
let SoftwareCheckoutController = class SoftwareCheckoutController {
    billing;
    constructor(billing) {
        this.billing = billing;
    }
    pricing() {
        return this.billing.pricing();
    }
    current(p, businessId) {
        return this.billing.current(p, businessId);
    }
    order(p, dto) {
        return this.billing.createOrder(p, dto);
    }
    verify(p, dto) {
        return this.billing.verify(p, dto);
    }
    webhook(req, signature) {
        if (!Buffer.isBuffer(req.rawBody))
            throw new common_1.UnauthorizedException("Raw webhook body is required.");
        return this.billing.webhook(req.rawBody, signature);
    }
};
exports.SoftwareCheckoutController = SoftwareCheckoutController;
__decorate([
    (0, common_1.Get)("pricing"),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], SoftwareCheckoutController.prototype, "pricing", null);
__decorate([
    (0, common_1.Get)("current"),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)("businessId", common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], SoftwareCheckoutController.prototype, "current", null);
__decorate([
    (0, common_1.Post)("create-order"),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, software_billing_dto_1.SoftwareOrderDto]),
    __metadata("design:returntype", void 0)
], SoftwareCheckoutController.prototype, "order", null);
__decorate([
    (0, common_1.Post)("verify-payment"),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, software_billing_dto_1.SoftwareVerifyDto]),
    __metadata("design:returntype", void 0)
], SoftwareCheckoutController.prototype, "verify", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)("razorpay/webhook"),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Headers)("x-razorpay-signature")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], SoftwareCheckoutController.prototype, "webhook", null);
exports.SoftwareCheckoutController = SoftwareCheckoutController = __decorate([
    (0, common_1.Controller)("subscriptions"),
    __metadata("design:paramtypes", [software_billing_service_1.SoftwareBillingService])
], SoftwareCheckoutController);
let AdminSoftwarePaymentsController = class AdminSoftwarePaymentsController {
    billing;
    constructor(billing) {
        this.billing = billing;
    }
    list(query) {
        return this.billing.list(query);
    }
    options(search) {
        return this.billing.options(search);
    }
    manual(p, dto) {
        return this.billing.manual(p.userId, dto);
    }
    detail(id) {
        return this.billing.detail(id);
    }
    sync(p, id) {
        return this.billing.sync(id, p.userId);
    }
};
exports.AdminSoftwarePaymentsController = AdminSoftwarePaymentsController;
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [software_billing_dto_1.SoftwarePaymentQuery]),
    __metadata("design:returntype", void 0)
], AdminSoftwarePaymentsController.prototype, "list", null);
__decorate([
    (0, common_1.Get)("options"),
    __param(0, (0, common_1.Query)("search")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], AdminSoftwarePaymentsController.prototype, "options", null);
__decorate([
    (0, common_1.Post)("manual"),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, software_billing_dto_1.SoftwareManualPaymentDto]),
    __metadata("design:returntype", void 0)
], AdminSoftwarePaymentsController.prototype, "manual", null);
__decorate([
    (0, common_1.Get)(":id"),
    __param(0, (0, common_1.Param)("id", common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], AdminSoftwarePaymentsController.prototype, "detail", null);
__decorate([
    (0, common_1.Post)(":id/sync"),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)("id", common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], AdminSoftwarePaymentsController.prototype, "sync", null);
exports.AdminSoftwarePaymentsController = AdminSoftwarePaymentsController = __decorate([
    (0, common_1.Controller)("admin/software-payments"),
    (0, common_1.UseGuards)(super_admin_guard_1.SuperAdminGuard),
    __metadata("design:paramtypes", [software_billing_service_1.SoftwareBillingService])
], AdminSoftwarePaymentsController);
//# sourceMappingURL=software-billing.controller.js.map