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
exports.RevokeAgentDto = exports.CreateAgentDto = exports.UpdateAccessDto = exports.AGENT_SCOPES = void 0;
const class_validator_1 = require("class-validator");
const client_1 = require("@prisma/client");
exports.AGENT_SCOPES = [
    'health:read',
    'stats:read',
    'businesses:read',
    'users:read',
    'audit:read',
];
class UpdateAccessDto {
    role;
    isActive;
    reason;
}
exports.UpdateAccessDto = UpdateAccessDto;
__decorate([
    (0, class_validator_1.IsIn)(Object.values(client_1.PlatformRole)),
    __metadata("design:type", String)
], UpdateAccessDto.prototype, "role", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], UpdateAccessDto.prototype, "isActive", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(5, 500),
    __metadata("design:type", String)
], UpdateAccessDto.prototype, "reason", void 0);
class CreateAgentDto {
    name;
    scopes;
    expiresInDays = 30;
}
exports.CreateAgentDto = CreateAgentDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(2, 80),
    __metadata("design:type", String)
], CreateAgentDto.prototype, "name", void 0);
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMinSize)(1),
    (0, class_validator_1.ArrayUnique)(),
    (0, class_validator_1.IsIn)(exports.AGENT_SCOPES, { each: true }),
    __metadata("design:type", Array)
], CreateAgentDto.prototype, "scopes", void 0);
__decorate([
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    (0, class_validator_1.Max)(90),
    __metadata("design:type", Object)
], CreateAgentDto.prototype, "expiresInDays", void 0);
class RevokeAgentDto {
    reason;
}
exports.RevokeAgentDto = RevokeAgentDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(5, 500),
    __metadata("design:type", String)
], RevokeAgentDto.prototype, "reason", void 0);
//# sourceMappingURL=admin-control.dto.js.map