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
exports.ProvisionRetailDto = void 0;
const swagger_1 = require("@nestjs/swagger");
const client_1 = require("@prisma/client");
const class_validator_1 = require("class-validator");
class ProvisionRetailDto {
    branchId;
    stateCode;
    registration;
    gstin;
    terminalName;
    invoicePrefix;
}
exports.ProvisionRetailDto = ProvisionRetailDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], ProvisionRetailDto.prototype, "branchId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '29' }),
    (0, class_validator_1.Matches)(/^\d{2}$/),
    __metadata("design:type", String)
], ProvisionRetailDto.prototype, "stateCode", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: client_1.TaxRegistration }),
    (0, class_validator_1.IsEnum)(client_1.TaxRegistration),
    __metadata("design:type", String)
], ProvisionRetailDto.prototype, "registration", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.Matches)(/^[0-9A-Z]{15}$/),
    __metadata("design:type", String)
], ProvisionRetailDto.prototype, "gstin", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ default: 'Counter 1' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(1, 120),
    __metadata("design:type", String)
], ProvisionRetailDto.prototype, "terminalName", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ default: 'INV' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(1, 24),
    __metadata("design:type", String)
], ProvisionRetailDto.prototype, "invoicePrefix", void 0);
//# sourceMappingURL=provision-retail.dto.js.map