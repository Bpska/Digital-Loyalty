"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AdminModule = void 0;
const common_1 = require("@nestjs/common");
const admin_controller_1 = require("./admin.controller");
const admin_service_1 = require("./admin.service");
const push_notification_module_1 = require("../../infrastructure/push/push-notification.module");
const health_module_1 = require("../health/health.module");
const admin_control_service_1 = require("./admin-control.service");
const admin_control_controller_1 = require("./admin-control.controller");
const admin_mcp_controller_1 = require("./admin-mcp.controller");
const admin_staff_service_1 = require("./admin-staff.service");
const admin_staff_controller_1 = require("./admin-staff.controller");
let AdminModule = class AdminModule {
};
exports.AdminModule = AdminModule;
exports.AdminModule = AdminModule = __decorate([
    (0, common_1.Module)({
        imports: [push_notification_module_1.PushNotificationModule, health_module_1.HealthModule],
        controllers: [admin_controller_1.AdminController, admin_control_controller_1.AdminControlController, admin_mcp_controller_1.AdminMcpController, admin_staff_controller_1.AdminStaffController],
        providers: [admin_service_1.AdminService, admin_control_service_1.AdminControlService, admin_staff_service_1.AdminStaffService],
        exports: [admin_service_1.AdminService],
    })
], AdminModule);
//# sourceMappingURL=admin.module.js.map