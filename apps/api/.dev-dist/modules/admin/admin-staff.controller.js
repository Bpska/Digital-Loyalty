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
exports.AdminStaffController = void 0;
const common_1 = require("@nestjs/common");
const super_admin_guard_1 = require("../../common/auth/super-admin.guard");
const current_principal_decorator_1 = require("../../common/auth/current-principal.decorator");
const admin_staff_service_1 = require("./admin-staff.service");
const admin_staff_dto_1 = require("./admin-staff.dto");
let AdminStaffController = class AdminStaffController {
    staff;
    constructor(staff) {
        this.staff = staff;
    }
    list(query) {
        return this.staff.list(query);
    }
    options(query) {
        return this.staff.options(query);
    }
    detail(id) {
        return this.staff.detail(id);
    }
    create(p, dto) {
        return this.staff.create(p.userId, dto);
    }
    update(p, id, dto) {
        return this.staff.update(p.userId, id, dto);
    }
};
exports.AdminStaffController = AdminStaffController;
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [admin_staff_dto_1.StaffQueryDto]),
    __metadata("design:returntype", void 0)
], AdminStaffController.prototype, "list", null);
__decorate([
    (0, common_1.Get)("options"),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [admin_staff_dto_1.StaffOptionsDto]),
    __metadata("design:returntype", void 0)
], AdminStaffController.prototype, "options", null);
__decorate([
    (0, common_1.Get)(":id"),
    __param(0, (0, common_1.Param)("id", common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], AdminStaffController.prototype, "detail", null);
__decorate([
    (0, common_1.Post)(),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, admin_staff_dto_1.CreateStaffDto]),
    __metadata("design:returntype", void 0)
], AdminStaffController.prototype, "create", null);
__decorate([
    (0, common_1.Patch)(":id"),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)("id", common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, admin_staff_dto_1.UpdateStaffDto]),
    __metadata("design:returntype", void 0)
], AdminStaffController.prototype, "update", null);
exports.AdminStaffController = AdminStaffController = __decorate([
    (0, common_1.Controller)("admin/staff"),
    (0, common_1.UseGuards)(super_admin_guard_1.SuperAdminGuard),
    __metadata("design:paramtypes", [admin_staff_service_1.AdminStaffService])
], AdminStaffController);
//# sourceMappingURL=admin-staff.controller.js.map