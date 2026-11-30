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
exports.RedeemLoyaltyDto = exports.AdjustLoyaltyDto = exports.ConfigureLoyaltyDto = exports.GenerateGstExportDto = exports.SyncOfflineDto = exports.OfflineOperationDto = exports.RegisterOfflineTerminalDto = void 0;
const class_transformer_1 = require("class-transformer");
const swagger_1 = require("@nestjs/swagger");
const client_1 = require("@prisma/client");
const class_validator_1 = require("class-validator");
const finalize_sale_dto_1 = require("../sales/dto/finalize-sale.dto");
class RegisterOfflineTerminalDto {
    branchId;
    terminalId;
    deviceId;
    label;
}
exports.RegisterOfflineTerminalDto = RegisterOfflineTerminalDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], RegisterOfflineTerminalDto.prototype, "branchId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], RegisterOfflineTerminalDto.prototype, "terminalId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(1, 160),
    __metadata("design:type", String)
], RegisterOfflineTerminalDto.prototype, "deviceId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(1, 160),
    __metadata("design:type", String)
], RegisterOfflineTerminalDto.prototype, "label", void 0);
class OfflineOperationDto {
    clientOperationId;
    operationType;
    occurredAt;
    payload;
}
exports.OfflineOperationDto = OfflineOperationDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], OfflineOperationDto.prototype, "clientOperationId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'FINALIZE_SALE' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], OfflineOperationDto.prototype, "operationType", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsISO8601)(),
    __metadata("design:type", String)
], OfflineOperationDto.prototype, "occurredAt", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: finalize_sale_dto_1.FinalizeSaleDto }),
    (0, class_validator_1.IsObject)(),
    (0, class_validator_1.ValidateNested)(),
    (0, class_transformer_1.Type)(() => finalize_sale_dto_1.FinalizeSaleDto),
    __metadata("design:type", finalize_sale_dto_1.FinalizeSaleDto)
], OfflineOperationDto.prototype, "payload", void 0);
class SyncOfflineDto {
    offlineTerminalId;
    terminalSecret;
    operations;
}
exports.SyncOfflineDto = SyncOfflineDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], SyncOfflineDto.prototype, "offlineTerminalId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(32, 200),
    __metadata("design:type", String)
], SyncOfflineDto.prototype, "terminalSecret", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: [OfflineOperationDto] }),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMinSize)(1),
    (0, class_validator_1.ArrayMaxSize)(100),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => OfflineOperationDto),
    __metadata("design:type", Array)
], SyncOfflineDto.prototype, "operations", void 0);
class GenerateGstExportDto {
    type;
    from;
    to;
}
exports.GenerateGstExportDto = GenerateGstExportDto;
__decorate([
    (0, swagger_1.ApiProperty)({ enum: client_1.GstExportType }),
    (0, class_validator_1.IsEnum)(client_1.GstExportType),
    __metadata("design:type", String)
], GenerateGstExportDto.prototype, "type", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '2026-10-01' }),
    (0, class_validator_1.Matches)(/^\d{4}-\d{2}-\d{2}$/),
    __metadata("design:type", String)
], GenerateGstExportDto.prototype, "from", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '2026-10-31' }),
    (0, class_validator_1.Matches)(/^\d{4}-\d{2}-\d{2}$/),
    __metadata("design:type", String)
], GenerateGstExportDto.prototype, "to", void 0);
class ConfigureLoyaltyDto {
    name;
    earnPointsPerRupee;
    redemptionValuePerPoint;
    minRedeemPoints;
    maxRedeemPercent;
    pointsValidityDays;
    config;
}
exports.ConfigureLoyaltyDto = ConfigureLoyaltyDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(1, 120),
    __metadata("design:type", String)
], ConfigureLoyaltyDto.prototype, "name", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: '1.0000' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.Matches)(/^\d+(\.\d{1,4})?$/),
    __metadata("design:type", String)
], ConfigureLoyaltyDto.prototype, "earnPointsPerRupee", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: '0.2500' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.Matches)(/^\d+(\.\d{1,4})?$/),
    __metadata("design:type", String)
], ConfigureLoyaltyDto.prototype, "redemptionValuePerPoint", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], ConfigureLoyaltyDto.prototype, "minRedeemPoints", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.Matches)(/^\d+(\.\d{1,2})?$/),
    __metadata("design:type", String)
], ConfigureLoyaltyDto.prototype, "maxRedeemPercent", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    (0, class_validator_1.Max)(3650),
    __metadata("design:type", Number)
], ConfigureLoyaltyDto.prototype, "pointsValidityDays", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'Extended loyalty config: rewards, coupons, stampCard, tiers' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsObject)(),
    __metadata("design:type", Object)
], ConfigureLoyaltyDto.prototype, "config", void 0);
class AdjustLoyaltyDto {
    customerId;
    points;
    reason;
}
exports.AdjustLoyaltyDto = AdjustLoyaltyDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], AdjustLoyaltyDto.prototype, "customerId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsInt)(),
    __metadata("design:type", Number)
], AdjustLoyaltyDto.prototype, "points", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(3, 300),
    __metadata("design:type", String)
], AdjustLoyaltyDto.prototype, "reason", void 0);
class RedeemLoyaltyDto {
    customerId;
    points;
    sourceId;
    invoiceTotal;
}
exports.RedeemLoyaltyDto = RedeemLoyaltyDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], RedeemLoyaltyDto.prototype, "customerId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], RedeemLoyaltyDto.prototype, "points", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], RedeemLoyaltyDto.prototype, "sourceId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '500.00' }),
    (0, class_validator_1.Matches)(/^\d+(\.\d{1,2})?$/),
    __metadata("design:type", String)
], RedeemLoyaltyDto.prototype, "invoiceTotal", void 0);
//# sourceMappingURL=phase7.dto.js.map