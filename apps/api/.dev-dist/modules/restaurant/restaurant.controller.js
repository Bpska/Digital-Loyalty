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
exports.RestaurantController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const current_principal_decorator_1 = require("../../common/auth/current-principal.decorator");
const require_permission_decorator_1 = require("../../common/auth/require-permission.decorator");
const require_pack_decorator_1 = require("../../common/auth/require-pack.decorator");
const restaurant_dto_1 = require("./dto/restaurant.dto");
const restaurant_service_1 = require("./restaurant.service");
const restaurant_admin_dto_1 = require("./dto/restaurant-admin.dto");
const restaurant_erp_dto_1 = require("./dto/restaurant-erp.dto");
let RestaurantController = class RestaurantController {
    service;
    constructor(service) {
        this.service = service;
    }
    provision(p, dto) {
        return this.service.provision(p.businessId, dto);
    }
    setup(p, branchId) {
        return this.service.setup(p.businessId, branchId);
    }
    dashboard(p, branchId) {
        return this.service.getDashboardAnalytics(p.businessId, branchId);
    }
    listTables(p, branchId) {
        return this.service.listTables(p.businessId, branchId);
    }
    createTable(p, dto) {
        return this.service.createTable(p.businessId, dto);
    }
    updateTableStatus(p, tableId, dto) {
        return this.service.updateTableStatus(p.businessId, tableId, dto.status);
    }
    updateTable(p, tableId, dto) {
        return this.service.updateTable(p.businessId, tableId, dto);
    }
    deleteTable(p, tableId) {
        return this.service.deleteTable(p.businessId, tableId);
    }
    getTableQr(p, tableId) {
        return this.service.getTableQr(p.businessId, tableId);
    }
    open(p, tableId, dto) {
        return this.service.openTable(p.businessId, p.userId, tableId, dto);
    }
    close(p, sessionId) {
        return this.service.closeTable(p.businessId, p.userId, sessionId);
    }
    settleBill(p, dto) {
        return this.service.settleBill(p.businessId, p.userId, dto);
    }
    listBills(p, branchId) {
        return this.service.listBills(p.businessId, branchId);
    }
    order(p, key, dto) {
        return this.service.createOrder(p.businessId, p.userId, key, dto);
    }
    kot(p, id) {
        return this.service.sendToKitchen(p.businessId, p.userId, id);
    }
    kitchen(p, branchId, includeCompleted) {
        return this.service.kitchen(p.businessId, branchId || '', includeCompleted === 'true');
    }
    status(p, id, dto) {
        return this.service.updateTicket(p.businessId, id, dto);
    }
    modifierGroup(p, dto) {
        return this.service.createModifierGroup(p.businessId, dto);
    }
    attachGroup(p, itemId, dto) {
        return this.service.attachModifierGroup(p.businessId, itemId, dto);
    }
    recipes(p) {
        return this.service.getRecipes(p.businessId);
    }
    recipe(p, dto) {
        return this.service.upsertRecipe(p.businessId, dto);
    }
    transfer(p, sessionId, dto) {
        return this.service.transferTable(p.businessId, sessionId, dto);
    }
    merge(p, sessionId, dto) {
        return this.service.mergeSession(p.businessId, sessionId, dto);
    }
    moveTableOrder(p, tableId, dto) {
        return this.service.moveTableOrder(p.businessId, tableId, dto.targetTableId);
    }
    mergeTableOrders(p, tableId, dto) {
        return this.service.mergeTableOrders(p.businessId, tableId, dto.targetTableId);
    }
    // ── ERP Integration, Outbox & Z-Report Endpoints ─────────────────────────
    erpOutbox(p, branchId) {
        return this.service.getErpOutbox(p.businessId, branchId);
    }
    retryOutbox(p, id) {
        return this.service.retryErpOutbox(p.businessId, id);
    }
    glSummary(p, branchId) {
        return this.service.getGlSummary(p.businessId, branchId);
    }
    zReport(p, dto) {
        return this.service.createZReport(p.businessId, p.userId, dto);
    }
    upiQr(p, amount, branchId, tableCode, orderId) {
        return this.service.generateUpiQr(p.businessId, branchId || '', amount, tableCode, orderId);
    }
};
exports.RestaurantController = RestaurantController;
__decorate([
    (0, common_1.Post)('setup'),
    (0, require_pack_decorator_1.RequirePack)(),
    (0, require_permission_decorator_1.RequirePermission)('settings:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, restaurant_dto_1.ProvisionRestaurantDto]),
    __metadata("design:returntype", void 0)
], RestaurantController.prototype, "provision", null);
__decorate([
    (0, common_1.Get)('setup'),
    (0, require_permission_decorator_1.RequirePermission)('orders:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)('branchId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], RestaurantController.prototype, "setup", null);
__decorate([
    (0, common_1.Get)('dashboard'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)('branchId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], RestaurantController.prototype, "dashboard", null);
__decorate([
    (0, common_1.Get)('tables'),
    (0, require_permission_decorator_1.RequirePermission)('orders:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)('branchId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], RestaurantController.prototype, "listTables", null);
__decorate([
    (0, common_1.Post)('tables'),
    (0, require_permission_decorator_1.RequirePermission)('orders:update'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, restaurant_dto_1.CreateTableDto]),
    __metadata("design:returntype", void 0)
], RestaurantController.prototype, "createTable", null);
__decorate([
    (0, common_1.Patch)('tables/:tableId/status'),
    (0, require_permission_decorator_1.RequirePermission)('orders:update'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('tableId', new common_1.ParseUUIDPipe())),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, restaurant_dto_1.UpdateTableStatusDto]),
    __metadata("design:returntype", void 0)
], RestaurantController.prototype, "updateTableStatus", null);
__decorate([
    (0, common_1.Patch)('tables/:tableId'),
    (0, require_permission_decorator_1.RequirePermission)('orders:update'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('tableId', new common_1.ParseUUIDPipe())),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, restaurant_dto_1.UpdateTableDto]),
    __metadata("design:returntype", void 0)
], RestaurantController.prototype, "updateTable", null);
__decorate([
    (0, common_1.Delete)('tables/:tableId'),
    (0, require_permission_decorator_1.RequirePermission)('orders:update'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('tableId', new common_1.ParseUUIDPipe())),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], RestaurantController.prototype, "deleteTable", null);
__decorate([
    (0, common_1.Get)('tables/:tableId/qr'),
    (0, require_permission_decorator_1.RequirePermission)('orders:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('tableId', new common_1.ParseUUIDPipe())),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], RestaurantController.prototype, "getTableQr", null);
__decorate([
    (0, common_1.Post)('tables/:tableId/open'),
    (0, require_permission_decorator_1.RequirePermission)('orders:update'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('tableId', new common_1.ParseUUIDPipe())),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, restaurant_dto_1.OpenTableDto]),
    __metadata("design:returntype", void 0)
], RestaurantController.prototype, "open", null);
__decorate([
    (0, common_1.Post)('sessions/:sessionId/close'),
    (0, require_permission_decorator_1.RequirePermission)('orders:update'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('sessionId', new common_1.ParseUUIDPipe())),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], RestaurantController.prototype, "close", null);
__decorate([
    (0, common_1.Post)('bills/settle'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], RestaurantController.prototype, "settleBill", null);
__decorate([
    (0, common_1.Get)('bills'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)('branchId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], RestaurantController.prototype, "listBills", null);
__decorate([
    (0, common_1.Post)('orders'),
    (0, require_permission_decorator_1.RequirePermission)('orders:update'),
    (0, swagger_1.ApiHeader)({ name: 'Idempotency-Key', required: true }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Headers)('idempotency-key')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, restaurant_dto_1.CreateRestaurantOrderDto]),
    __metadata("design:returntype", void 0)
], RestaurantController.prototype, "order", null);
__decorate([
    (0, common_1.Post)('orders/:documentId/kot'),
    (0, require_permission_decorator_1.RequirePermission)('orders:update'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('documentId', new common_1.ParseUUIDPipe())),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], RestaurantController.prototype, "kot", null);
__decorate([
    (0, common_1.Get)('kitchen'),
    (0, require_permission_decorator_1.RequirePermission)('orders:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)('branchId')),
    __param(2, (0, common_1.Query)('includeCompleted')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String]),
    __metadata("design:returntype", void 0)
], RestaurantController.prototype, "kitchen", null);
__decorate([
    (0, common_1.Post)('kitchen/:ticketId/status'),
    (0, require_permission_decorator_1.RequirePermission)('orders:update'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('ticketId', new common_1.ParseUUIDPipe())),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, restaurant_dto_1.UpdateKitchenStatusDto]),
    __metadata("design:returntype", void 0)
], RestaurantController.prototype, "status", null);
__decorate([
    (0, common_1.Post)('modifier-groups'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, restaurant_admin_dto_1.CreateModifierGroupDto]),
    __metadata("design:returntype", void 0)
], RestaurantController.prototype, "modifierGroup", null);
__decorate([
    (0, common_1.Post)('items/:itemId/modifier-groups'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('itemId', new common_1.ParseUUIDPipe())),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, restaurant_admin_dto_1.AttachModifierGroupDto]),
    __metadata("design:returntype", void 0)
], RestaurantController.prototype, "attachGroup", null);
__decorate([
    (0, common_1.Get)('recipes'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], RestaurantController.prototype, "recipes", null);
__decorate([
    (0, common_1.Post)('recipes'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, restaurant_admin_dto_1.UpsertRecipeDto]),
    __metadata("design:returntype", void 0)
], RestaurantController.prototype, "recipe", null);
__decorate([
    (0, common_1.Post)('sessions/:sessionId/transfer'),
    (0, require_permission_decorator_1.RequirePermission)('orders:update'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('sessionId', new common_1.ParseUUIDPipe())),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, restaurant_admin_dto_1.TransferTableDto]),
    __metadata("design:returntype", void 0)
], RestaurantController.prototype, "transfer", null);
__decorate([
    (0, common_1.Post)('sessions/:sessionId/merge'),
    (0, require_permission_decorator_1.RequirePermission)('orders:update'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('sessionId', new common_1.ParseUUIDPipe())),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, restaurant_admin_dto_1.MergeSessionDto]),
    __metadata("design:returntype", void 0)
], RestaurantController.prototype, "merge", null);
__decorate([
    (0, common_1.Post)('tables/:tableId/move'),
    (0, require_permission_decorator_1.RequirePermission)('orders:update'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('tableId', new common_1.ParseUUIDPipe())),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, restaurant_admin_dto_1.TransferTableDto]),
    __metadata("design:returntype", void 0)
], RestaurantController.prototype, "moveTableOrder", null);
__decorate([
    (0, common_1.Post)('tables/:tableId/merge'),
    (0, require_permission_decorator_1.RequirePermission)('orders:update'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('tableId', new common_1.ParseUUIDPipe())),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, restaurant_admin_dto_1.TransferTableDto]),
    __metadata("design:returntype", void 0)
], RestaurantController.prototype, "mergeTableOrders", null);
__decorate([
    (0, common_1.Get)('erp/outbox'),
    (0, require_permission_decorator_1.RequirePermission)('orders:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)('branchId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], RestaurantController.prototype, "erpOutbox", null);
__decorate([
    (0, common_1.Post)('erp/outbox/:id/retry'),
    (0, require_permission_decorator_1.RequirePermission)('settings:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('id', new common_1.ParseUUIDPipe())),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], RestaurantController.prototype, "retryOutbox", null);
__decorate([
    (0, common_1.Get)('erp/gl-summary'),
    (0, require_permission_decorator_1.RequirePermission)('orders:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)('branchId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], RestaurantController.prototype, "glSummary", null);
__decorate([
    (0, common_1.Post)('erp/z-report'),
    (0, require_permission_decorator_1.RequirePermission)('orders:update'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, restaurant_erp_dto_1.CreateZReportDto]),
    __metadata("design:returntype", void 0)
], RestaurantController.prototype, "zReport", null);
__decorate([
    (0, common_1.Get)('upi-qr'),
    (0, require_permission_decorator_1.RequirePermission)('orders:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)('amount')),
    __param(2, (0, common_1.Query)('branchId')),
    __param(3, (0, common_1.Query)('tableCode')),
    __param(4, (0, common_1.Query)('orderId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, String, String]),
    __metadata("design:returntype", void 0)
], RestaurantController.prototype, "upiQr", null);
exports.RestaurantController = RestaurantController = __decorate([
    (0, swagger_1.ApiTags)('business-restaurant'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, require_pack_decorator_1.RequirePack)('RESTAURANT', 'CAFE'),
    (0, common_1.Controller)('business/restaurant'),
    __metadata("design:paramtypes", [restaurant_service_1.RestaurantService])
], RestaurantController);
//# sourceMappingURL=restaurant.controller.js.map