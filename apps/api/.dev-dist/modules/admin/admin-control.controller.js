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
exports.AdminControlController = void 0;
const common_1 = require("@nestjs/common");
const super_admin_guard_1 = require("../../common/auth/super-admin.guard");
const current_principal_decorator_1 = require("../../common/auth/current-principal.decorator");
const admin_control_dto_1 = require("./admin-control.dto");
const admin_control_service_1 = require("./admin-control.service");
let AdminControlController = class AdminControlController {
    control;
    constructor(control) {
        this.control = control;
    }
    overview() {
        return this.control.overview();
    }
    access(search) {
        return this.control.access(search);
    }
    accessUpdate(p, id, dto) {
        return this.control.updateAccess(p.userId, id, dto);
    }
    agents() {
        return this.control.agents();
    }
    createAgent(p, dto) {
        return this.control.createAgent(p.userId, dto);
    }
    revokeAgent(p, id, dto) {
        return this.control.revokeAgent(p.userId, id, dto.reason);
    }
};
exports.AdminControlController = AdminControlController;
__decorate([
    (0, common_1.Get)('overview'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AdminControlController.prototype, "overview", null);
__decorate([
    (0, common_1.Get)('access'),
    __param(0, (0, common_1.Query)('search')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], AdminControlController.prototype, "access", null);
__decorate([
    (0, common_1.Patch)('access/:id'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, admin_control_dto_1.UpdateAccessDto]),
    __metadata("design:returntype", void 0)
], AdminControlController.prototype, "accessUpdate", null);
__decorate([
    (0, common_1.Get)('agents'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AdminControlController.prototype, "agents", null);
__decorate([
    (0, common_1.Post)('agents'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, admin_control_dto_1.CreateAgentDto]),
    __metadata("design:returntype", void 0)
], AdminControlController.prototype, "createAgent", null);
__decorate([
    (0, common_1.Post)('agents/:id/revoke'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, admin_control_dto_1.RevokeAgentDto]),
    __metadata("design:returntype", void 0)
], AdminControlController.prototype, "revokeAgent", null);
exports.AdminControlController = AdminControlController = __decorate([
    (0, common_1.Controller)('admin/control'),
    (0, common_1.UseGuards)(super_admin_guard_1.SuperAdminGuard),
    __metadata("design:paramtypes", [admin_control_service_1.AdminControlService])
], AdminControlController);
//# sourceMappingURL=admin-control.controller.js.map