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
exports.MergeSessionDto = exports.TransferTableDto = exports.AttachModifierGroupDto = exports.UpsertRecipeDto = exports.CreateModifierGroupDto = void 0;
const class_transformer_1 = require("class-transformer");
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
class ModifierDto {
    name;
    priceDelta;
    ingredientVariantId;
    ingredientQty;
}
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(1, 120),
    __metadata("design:type", String)
], ModifierDto.prototype, "name", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.Matches)(/^-?\d+(\.\d{1,2})?$/),
    __metadata("design:type", String)
], ModifierDto.prototype, "priceDelta", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], ModifierDto.prototype, "ingredientVariantId", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.Matches)(/^\d+(\.\d{1,4})?$/),
    __metadata("design:type", String)
], ModifierDto.prototype, "ingredientQty", void 0);
class CreateModifierGroupDto {
    name;
    selectionMode;
    minSelections;
    maxSelections;
    isRequired;
    modifiers;
}
exports.CreateModifierGroupDto = CreateModifierGroupDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(1, 120),
    __metadata("design:type", String)
], CreateModifierGroupDto.prototype, "name", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsIn)(['SINGLE', 'MULTIPLE']),
    __metadata("design:type", String)
], CreateModifierGroupDto.prototype, "selectionMode", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], CreateModifierGroupDto.prototype, "minSelections", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], CreateModifierGroupDto.prototype, "maxSelections", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], CreateModifierGroupDto.prototype, "isRequired", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: [ModifierDto] }),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMinSize)(1),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => ModifierDto),
    __metadata("design:type", Array)
], CreateModifierGroupDto.prototype, "modifiers", void 0);
class RecipeLineDto {
    ingredientVariantId;
    unitId;
    quantity;
    wastagePct;
}
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], RecipeLineDto.prototype, "ingredientVariantId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], RecipeLineDto.prototype, "unitId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.Matches)(/^\d+(\.\d{1,4})?$/),
    __metadata("design:type", String)
], RecipeLineDto.prototype, "quantity", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.Matches)(/^\d+(\.\d{1,4})?$/),
    __metadata("design:type", String)
], RecipeLineDto.prototype, "wastagePct", void 0);
class UpsertRecipeDto {
    itemId;
    yieldQuantity;
    lines;
}
exports.UpsertRecipeDto = UpsertRecipeDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], UpsertRecipeDto.prototype, "itemId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.Matches)(/^\d+(\.\d{1,4})?$/),
    __metadata("design:type", String)
], UpsertRecipeDto.prototype, "yieldQuantity", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: [RecipeLineDto] }),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMinSize)(1),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => RecipeLineDto),
    __metadata("design:type", Array)
], UpsertRecipeDto.prototype, "lines", void 0);
class AttachModifierGroupDto {
    groupId;
    sortOrder;
}
exports.AttachModifierGroupDto = AttachModifierGroupDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], AttachModifierGroupDto.prototype, "groupId", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], AttachModifierGroupDto.prototype, "sortOrder", void 0);
class TransferTableDto {
    targetTableId;
}
exports.TransferTableDto = TransferTableDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], TransferTableDto.prototype, "targetTableId", void 0);
class MergeSessionDto {
    sourceSessionId;
}
exports.MergeSessionDto = MergeSessionDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], MergeSessionDto.prototype, "sourceSessionId", void 0);
//# sourceMappingURL=restaurant-admin.dto.js.map