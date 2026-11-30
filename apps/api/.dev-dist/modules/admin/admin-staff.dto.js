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
exports.UpdateStaffDto = exports.CreateStaffDto = exports.StaffOptionsDto = exports.StaffQueryDto = exports.STAFF_ROLES = void 0;
const class_transformer_1 = require("class-transformer");
const client_1 = require("@prisma/client");
const class_validator_1 = require("class-validator");
exports.STAFF_ROLES = [
    "ADMIN",
    "MANAGER",
    "CASHIER",
    "KITCHEN",
    "STAFF",
];
const trim = ({ value }) => typeof value === "string" ? value.trim() : value;
class StaffQueryDto {
    page = 1;
    limit = 20;
    search;
    businessId;
    role;
    status;
}
exports.StaffQueryDto = StaffQueryDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Object)
], StaffQueryDto.prototype, "page", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    (0, class_validator_1.Max)(100),
    __metadata("design:type", Object)
], StaffQueryDto.prototype, "limit", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Transform)(trim),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(0, 160),
    __metadata("design:type", String)
], StaffQueryDto.prototype, "search", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], StaffQueryDto.prototype, "businessId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(Object.values(client_1.MembershipRole)),
    __metadata("design:type", String)
], StaffQueryDto.prototype, "role", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(["ACTIVE", "INACTIVE"]),
    __metadata("design:type", String)
], StaffQueryDto.prototype, "status", void 0);
class StaffOptionsDto {
    search;
    businessSearch;
}
exports.StaffOptionsDto = StaffOptionsDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Transform)(trim),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(0, 160),
    __metadata("design:type", String)
], StaffOptionsDto.prototype, "search", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Transform)(trim),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(0, 160),
    __metadata("design:type", String)
], StaffOptionsDto.prototype, "businessSearch", void 0);
class CreateStaffDto {
    mode;
    businessId;
    role;
    userId;
    name;
    email;
    password;
    reason;
}
exports.CreateStaffDto = CreateStaffDto;
__decorate([
    (0, class_validator_1.IsIn)(["EXISTING", "NEW"]),
    __metadata("design:type", String)
], CreateStaffDto.prototype, "mode", void 0);
__decorate([
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], CreateStaffDto.prototype, "businessId", void 0);
__decorate([
    (0, class_validator_1.IsIn)(exports.STAFF_ROLES),
    __metadata("design:type", Object)
], CreateStaffDto.prototype, "role", void 0);
__decorate([
    (0, class_validator_1.ValidateIf)((o) => o.mode === "EXISTING"),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], CreateStaffDto.prototype, "userId", void 0);
__decorate([
    (0, class_validator_1.ValidateIf)((o) => o.mode === "NEW"),
    (0, class_transformer_1.Transform)(trim),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(2, 160),
    __metadata("design:type", String)
], CreateStaffDto.prototype, "name", void 0);
__decorate([
    (0, class_validator_1.ValidateIf)((o) => o.mode === "NEW"),
    (0, class_transformer_1.Transform)(({ value }) => typeof value === "string" ? value.trim().toLowerCase() : value),
    (0, class_validator_1.IsEmail)(),
    (0, class_validator_1.Length)(3, 320),
    __metadata("design:type", String)
], CreateStaffDto.prototype, "email", void 0);
__decorate([
    (0, class_validator_1.ValidateIf)((o) => o.mode === "NEW"),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(12, 128),
    (0, class_validator_1.Matches)(/^(?=.*[a-zA-Z])(?=.*\d).+$/s, {
        message: "Password must include a letter and a number",
    }),
    __metadata("design:type", String)
], CreateStaffDto.prototype, "password", void 0);
__decorate([
    (0, class_transformer_1.Transform)(trim),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(5, 500),
    __metadata("design:type", String)
], CreateStaffDto.prototype, "reason", void 0);
class UpdateStaffDto {
    role;
    isActive;
    reason;
}
exports.UpdateStaffDto = UpdateStaffDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(exports.STAFF_ROLES),
    __metadata("design:type", Object)
], UpdateStaffDto.prototype, "role", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], UpdateStaffDto.prototype, "isActive", void 0);
__decorate([
    (0, class_transformer_1.Transform)(trim),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(5, 500),
    __metadata("design:type", String)
], UpdateStaffDto.prototype, "reason", void 0);
//# sourceMappingURL=admin-staff.dto.js.map