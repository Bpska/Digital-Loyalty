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
exports.TenancyController = exports.ToggleModuleDto = exports.InviteStaffDto = exports.UpdateTenantDto = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const client_1 = require("@prisma/client");
const class_validator_1 = require("class-validator");
const current_principal_decorator_1 = require("../../common/auth/current-principal.decorator");
const require_permission_decorator_1 = require("../../common/auth/require-permission.decorator");
const tenancy_service_1 = require("./tenancy.service");
class UpdateTenantDto {
    name;
}
exports.UpdateTenantDto = UpdateTenantDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(2, 160),
    __metadata("design:type", String)
], UpdateTenantDto.prototype, "name", void 0);
class InviteStaffDto {
    name;
    email;
    phone;
    role;
}
exports.InviteStaffDto = InviteStaffDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(2, 160),
    __metadata("design:type", String)
], InviteStaffDto.prototype, "name", void 0);
__decorate([
    (0, class_validator_1.IsEmail)(),
    __metadata("design:type", String)
], InviteStaffDto.prototype, "email", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.Matches)(/^\+[1-9]\d{7,14}$/),
    __metadata("design:type", String)
], InviteStaffDto.prototype, "phone", void 0);
__decorate([
    (0, class_validator_1.IsEnum)(client_1.MembershipRole),
    __metadata("design:type", String)
], InviteStaffDto.prototype, "role", void 0);
class ToggleModuleDto {
    moduleKey;
    enabled;
}
exports.ToggleModuleDto = ToggleModuleDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(1, 100),
    __metadata("design:type", String)
], ToggleModuleDto.prototype, "moduleKey", void 0);
__decorate([
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], ToggleModuleDto.prototype, "enabled", void 0);
let TenancyController = class TenancyController {
    tenancy;
    constructor(tenancy) {
        this.tenancy = tenancy;
    }
    memberships(principal) {
        return this.tenancy.listMemberships(principal.userId);
    }
    current(principal) {
        return this.tenancy.currentTenant(principal);
    }
    updateCurrent(principal, dto) {
        return this.tenancy.updateCurrentTenant(principal, dto.name);
    }
    listStaff(principal) {
        return this.tenancy.listStaff(principal.businessId);
    }
    inviteStaff(principal, dto) {
        return this.tenancy.inviteStaff(principal.businessId, principal.userId, dto);
    }
    removeStaff(principal, membershipId) {
        return this.tenancy.removeStaff(principal.businessId, membershipId);
    }
    getModules(principal) {
        return this.tenancy.getModules(principal.businessId);
    }
    toggleModule(principal, dto) {
        return this.tenancy.toggleModule(principal.businessId, dto.moduleKey, dto.enabled);
    }
    getAuditLogs(principal, limit) {
        const lim = limit ? Number(limit) : 50;
        return this.tenancy.getAuditLogs(principal.businessId, lim);
    }
};
exports.TenancyController = TenancyController;
__decorate([
    (0, common_1.Get)('memberships'),
    (0, swagger_1.ApiOperation)({ summary: 'List active businesses available to the current user' }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], TenancyController.prototype, "memberships", null);
__decorate([
    (0, common_1.Get)('current'),
    (0, swagger_1.ApiOperation)({ summary: 'Get the active tenant derived from the verified access token membership' }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], TenancyController.prototype, "current", null);
__decorate([
    (0, common_1.Patch)('current'),
    (0, require_permission_decorator_1.RequirePermission)('settings:manage'),
    (0, swagger_1.ApiOperation)({ summary: 'Update the active tenant business display name' }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, UpdateTenantDto]),
    __metadata("design:returntype", void 0)
], TenancyController.prototype, "updateCurrent", null);
__decorate([
    (0, common_1.Get)('staff'),
    (0, require_permission_decorator_1.RequirePermission)('settings:manage'),
    (0, swagger_1.ApiOperation)({ summary: 'List all staff members and invites for the current business' }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], TenancyController.prototype, "listStaff", null);
__decorate([
    (0, common_1.Post)('staff/invite'),
    (0, require_permission_decorator_1.RequirePermission)('settings:manage'),
    (0, swagger_1.ApiOperation)({ summary: 'Invite or add a team member to the current business' }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, InviteStaffDto]),
    __metadata("design:returntype", void 0)
], TenancyController.prototype, "inviteStaff", null);
__decorate([
    (0, common_1.Delete)('staff/:membershipId'),
    (0, require_permission_decorator_1.RequirePermission)('settings:manage'),
    (0, swagger_1.ApiOperation)({ summary: 'Remove a team member from the business' }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('membershipId', new common_1.ParseUUIDPipe())),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], TenancyController.prototype, "removeStaff", null);
__decorate([
    (0, common_1.Get)('modules'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:read'),
    (0, swagger_1.ApiOperation)({ summary: 'Get operational module toggles for the current business' }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], TenancyController.prototype, "getModules", null);
__decorate([
    (0, common_1.Post)('modules'),
    (0, require_permission_decorator_1.RequirePermission)('settings:manage'),
    (0, swagger_1.ApiOperation)({ summary: 'Toggle an operational module for the current business' }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, ToggleModuleDto]),
    __metadata("design:returntype", void 0)
], TenancyController.prototype, "toggleModule", null);
__decorate([
    (0, common_1.Get)('audit-logs'),
    (0, require_permission_decorator_1.RequirePermission)('settings:manage'),
    (0, swagger_1.ApiOperation)({ summary: 'Get audit logs for the current business' }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)('limit')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], TenancyController.prototype, "getAuditLogs", null);
exports.TenancyController = TenancyController = __decorate([
    (0, swagger_1.ApiTags)('tenancy'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('tenancy'),
    __metadata("design:paramtypes", [tenancy_service_1.TenancyService])
], TenancyController);
//# sourceMappingURL=tenancy.controller.js.map