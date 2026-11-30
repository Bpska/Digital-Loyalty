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
exports.DiningController = void 0;
const common_1 = require("@nestjs/common");
const current_principal_decorator_1 = require("../../common/auth/current-principal.decorator");
const public_decorator_1 = require("../../common/auth/public.decorator");
const dining_service_1 = require("./dining.service");
const dining_dto_1 = require("./dining.dto");
let DiningController = class DiningController {
    service;
    constructor(service) {
        this.service = service;
    }
    list() { return this.service.list(); }
    menu(businessId, branchId) { return this.service.menu(businessId, branchId); }
    resolve(q) { return this.service.menu(q.businessId, q.branchId, q); }
    quoteCoupon(dto) { return this.service.quoteCoupon(dto); }
    submit(p, key, dto) { return this.service.submit(p.userId, key, dto); }
    order(p, id) { return this.service.order(p.userId, id); }
};
exports.DiningController = DiningController;
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('businesses'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], DiningController.prototype, "list", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('businesses/:businessId/menu'),
    __param(0, (0, common_1.Param)('businessId')),
    __param(1, (0, common_1.Query)('branchId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], DiningController.prototype, "menu", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('resolve'),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [dining_dto_1.DiningTableQuery]),
    __metadata("design:returntype", void 0)
], DiningController.prototype, "resolve", null);
__decorate([
    (0, common_1.Post)('coupon-quote'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [dining_dto_1.SubmitDiningOrder]),
    __metadata("design:returntype", void 0)
], DiningController.prototype, "quoteCoupon", null);
__decorate([
    (0, common_1.Post)('orders'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Headers)('idempotency-key')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, dining_dto_1.SubmitDiningOrder]),
    __metadata("design:returntype", void 0)
], DiningController.prototype, "submit", null);
__decorate([
    (0, common_1.Get)('orders/:id'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('id', new common_1.ParseUUIDPipe())),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], DiningController.prototype, "order", null);
exports.DiningController = DiningController = __decorate([
    (0, common_1.Controller)('customer/dining'),
    __metadata("design:paramtypes", [dining_service_1.DiningService])
], DiningController);
//# sourceMappingURL=dining.controller.js.map