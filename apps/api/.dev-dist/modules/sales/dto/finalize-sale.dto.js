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
exports.FinalizeSaleDto = exports.FinalizePaymentDto = exports.FinalizeSalesLineDto = void 0;
const class_transformer_1 = require("class-transformer");
const swagger_1 = require("@nestjs/swagger");
const client_1 = require("@prisma/client");
const class_validator_1 = require("class-validator");
class FinalizeSalesLineDto {
    variantId;
    unitId;
    batchId;
    quantity;
    unitPrice;
    discount;
}
exports.FinalizeSalesLineDto = FinalizeSalesLineDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], FinalizeSalesLineDto.prototype, "variantId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], FinalizeSalesLineDto.prototype, "unitId", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], FinalizeSalesLineDto.prototype, "batchId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '1.0000' }),
    (0, class_validator_1.Matches)(/^\d+(\.\d{1,4})?$/),
    __metadata("design:type", String)
], FinalizeSalesLineDto.prototype, "quantity", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '100.00' }),
    (0, class_validator_1.Matches)(/^\d+(\.\d{1,2})?$/),
    __metadata("design:type", String)
], FinalizeSalesLineDto.prototype, "unitPrice", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: '0.00' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.Matches)(/^\d+(\.\d{1,2})?$/),
    __metadata("design:type", String)
], FinalizeSalesLineDto.prototype, "discount", void 0);
class FinalizePaymentDto {
    method;
    amount;
    reference;
}
exports.FinalizePaymentDto = FinalizePaymentDto;
__decorate([
    (0, swagger_1.ApiProperty)({ enum: client_1.PaymentMethod }),
    (0, class_validator_1.IsEnum)(client_1.PaymentMethod),
    __metadata("design:type", String)
], FinalizePaymentDto.prototype, "method", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.Matches)(/^-?\d+(\.\d{1,2})?$/),
    __metadata("design:type", String)
], FinalizePaymentDto.prototype, "amount", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(1, 160),
    __metadata("design:type", String)
], FinalizePaymentDto.prototype, "reference", void 0);
class FinalizeSaleDto {
    branchId;
    terminalId;
    customerId;
    channel;
    placeOfSupply;
    lines;
    payments;
}
exports.FinalizeSaleDto = FinalizeSaleDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], FinalizeSaleDto.prototype, "branchId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], FinalizeSaleDto.prototype, "terminalId", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], FinalizeSaleDto.prototype, "customerId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: client_1.SalesChannel }),
    (0, class_validator_1.IsEnum)(client_1.SalesChannel),
    __metadata("design:type", String)
], FinalizeSaleDto.prototype, "channel", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '29' }),
    (0, class_validator_1.Matches)(/^\d{2}$/),
    __metadata("design:type", String)
], FinalizeSaleDto.prototype, "placeOfSupply", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: [FinalizeSalesLineDto] }),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMinSize)(1),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => FinalizeSalesLineDto),
    __metadata("design:type", Array)
], FinalizeSaleDto.prototype, "lines", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: [FinalizePaymentDto] }),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => FinalizePaymentDto),
    __metadata("design:type", Array)
], FinalizeSaleDto.prototype, "payments", void 0);
//# sourceMappingURL=finalize-sale.dto.js.map