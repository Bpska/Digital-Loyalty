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
exports.CreateSoftwarePlanDto = exports.SoftwareManualPaymentDto = exports.SoftwarePaymentQuery = exports.SoftwareVerifyDto = exports.SoftwareOrderDto = void 0;
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
class SoftwareOrderDto {
    businessId;
    planId;
    billingCycle;
}
exports.SoftwareOrderDto = SoftwareOrderDto;
__decorate([
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], SoftwareOrderDto.prototype, "businessId", void 0);
__decorate([
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], SoftwareOrderDto.prototype, "planId", void 0);
__decorate([
    (0, class_validator_1.IsIn)(["MONTHLY", "YEARLY"]),
    __metadata("design:type", String)
], SoftwareOrderDto.prototype, "billingCycle", void 0);
class SoftwareVerifyDto {
    businessId;
    razorpayOrderId;
    razorpayPaymentId;
    razorpaySignature;
}
exports.SoftwareVerifyDto = SoftwareVerifyDto;
__decorate([
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], SoftwareVerifyDto.prototype, "businessId", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Matches)(/^order_[a-zA-Z0-9]+$/),
    __metadata("design:type", String)
], SoftwareVerifyDto.prototype, "razorpayOrderId", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Matches)(/^pay_[a-zA-Z0-9]+$/),
    __metadata("design:type", String)
], SoftwareVerifyDto.prototype, "razorpayPaymentId", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Matches)(/^[a-f0-9]{64}$/i),
    __metadata("design:type", String)
], SoftwareVerifyDto.prototype, "razorpaySignature", void 0);
class SoftwarePaymentQuery {
    page = 1;
    limit = 20;
    search;
    status;
    businessId;
}
exports.SoftwarePaymentQuery = SoftwarePaymentQuery;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Object)
], SoftwarePaymentQuery.prototype, "page", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    (0, class_validator_1.Max)(100),
    __metadata("design:type", Object)
], SoftwarePaymentQuery.prototype, "limit", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(0, 160),
    __metadata("design:type", String)
], SoftwarePaymentQuery.prototype, "search", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(["PENDING", "CAPTURED", "FAILED", "REFUNDED"]),
    __metadata("design:type", String)
], SoftwarePaymentQuery.prototype, "status", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], SoftwarePaymentQuery.prototype, "businessId", void 0);
class SoftwareManualPaymentDto extends SoftwareOrderDto {
    reference;
    method;
    note;
}
exports.SoftwareManualPaymentDto = SoftwareManualPaymentDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(6, 160),
    __metadata("design:type", String)
], SoftwareManualPaymentDto.prototype, "reference", void 0);
__decorate([
    (0, class_validator_1.IsIn)(["BANK_TRANSFER", "UPI", "CASH", "CHEQUE", "OTHER"]),
    __metadata("design:type", String)
], SoftwareManualPaymentDto.prototype, "method", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(10, 500),
    __metadata("design:type", String)
], SoftwareManualPaymentDto.prototype, "note", void 0);
class CreateSoftwarePlanDto {
    name;
    priceMonthly;
    priceYearly;
    features;
}
exports.CreateSoftwarePlanDto = CreateSoftwarePlanDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(2, 100),
    __metadata("design:type", String)
], CreateSoftwarePlanDto.prototype, "name", void 0);
__decorate([
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }),
    (0, class_validator_1.Min)(0),
    (0, class_validator_1.Max)(21474836),
    __metadata("design:type", Number)
], CreateSoftwarePlanDto.prototype, "priceMonthly", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }),
    (0, class_validator_1.Min)(0),
    (0, class_validator_1.Max)(21474836),
    __metadata("design:type", Number)
], CreateSoftwarePlanDto.prototype, "priceYearly", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.IsString)({ each: true }),
    __metadata("design:type", Array)
], CreateSoftwarePlanDto.prototype, "features", void 0);
//# sourceMappingURL=software-billing.dto.js.map