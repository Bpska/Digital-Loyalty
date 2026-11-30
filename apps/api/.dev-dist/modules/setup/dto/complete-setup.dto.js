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
exports.CompleteSetupDto = exports.SetupTablesDto = exports.SetupTaxDto = exports.SetupBranchDto = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
const client_1 = require("@prisma/client");
class SetupBranchDto {
    name;
    phone;
    addressLine1;
    addressLine2;
    city;
    state;
    postalCode;
}
exports.SetupBranchDto = SetupBranchDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'Main Branch' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(2, 160),
    __metadata("design:type", String)
], SetupBranchDto.prototype, "name", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: '+919876543210' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.Matches)(/^\+?[0-9]{8,15}$/),
    __metadata("design:type", String)
], SetupBranchDto.prototype, "phone", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '12 MG Road' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(2, 240),
    __metadata("design:type", String)
], SetupBranchDto.prototype, "addressLine1", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(0, 240),
    __metadata("design:type", String)
], SetupBranchDto.prototype, "addressLine2", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'Bhubaneswar' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(2, 100),
    __metadata("design:type", String)
], SetupBranchDto.prototype, "city", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'Odisha' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(2, 100),
    __metadata("design:type", String)
], SetupBranchDto.prototype, "state", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '751001' }),
    (0, class_validator_1.Matches)(/^[0-9]{6}$/),
    __metadata("design:type", String)
], SetupBranchDto.prototype, "postalCode", void 0);
class SetupTaxDto {
    stateCode;
    registration;
    gstin;
}
exports.SetupTaxDto = SetupTaxDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: '21', description: 'Two-digit GST state code' }),
    (0, class_validator_1.Matches)(/^\d{2}$/),
    __metadata("design:type", String)
], SetupTaxDto.prototype, "stateCode", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: client_1.TaxRegistration }),
    (0, class_validator_1.IsEnum)(client_1.TaxRegistration),
    __metadata("design:type", String)
], SetupTaxDto.prototype, "registration", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.Matches)(/^[0-9A-Z]{15}$/),
    __metadata("design:type", String)
], SetupTaxDto.prototype, "gstin", void 0);
class SetupTablesDto {
    count;
    area;
    capacity;
}
exports.SetupTablesDto = SetupTablesDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: 10 }),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    (0, class_validator_1.Max)(200),
    __metadata("design:type", Number)
], SetupTablesDto.prototype, "count", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'Main Hall' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(1, 100),
    __metadata("design:type", String)
], SetupTablesDto.prototype, "area", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 4 }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    (0, class_validator_1.Max)(50),
    __metadata("design:type", Number)
], SetupTablesDto.prototype, "capacity", void 0);
class CompleteSetupDto {
    branch;
    tax;
    tables;
    stations;
    invoicePrefix;
}
exports.CompleteSetupDto = CompleteSetupDto;
__decorate([
    (0, swagger_1.ApiProperty)({ type: SetupBranchDto }),
    (0, class_validator_1.IsDefined)(),
    (0, class_validator_1.ValidateNested)(),
    (0, class_transformer_1.Type)(() => SetupBranchDto),
    __metadata("design:type", SetupBranchDto)
], CompleteSetupDto.prototype, "branch", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: SetupTaxDto }),
    (0, class_validator_1.IsDefined)(),
    (0, class_validator_1.ValidateNested)(),
    (0, class_transformer_1.Type)(() => SetupTaxDto),
    __metadata("design:type", SetupTaxDto)
], CompleteSetupDto.prototype, "tax", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ type: SetupTablesDto, description: 'Restaurant / cafe only' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.ValidateNested)(),
    (0, class_transformer_1.Type)(() => SetupTablesDto),
    __metadata("design:type", SetupTablesDto)
], CompleteSetupDto.prototype, "tables", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ type: [String], example: ['Kitchen'], description: 'Restaurant / cafe kitchen stations' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.IsString)({ each: true }),
    (0, class_validator_1.Length)(1, 80, { each: true }),
    __metadata("design:type", Array)
], CompleteSetupDto.prototype, "stations", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'INV' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(1, 24),
    __metadata("design:type", String)
], CompleteSetupDto.prototype, "invoicePrefix", void 0);
//# sourceMappingURL=complete-setup.dto.js.map