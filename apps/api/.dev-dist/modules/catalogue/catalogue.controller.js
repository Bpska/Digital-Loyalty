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
exports.CatalogueController = void 0;
const category_dto_1 = require("./dto/category.dto");
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const client_1 = require("@prisma/client");
const current_principal_decorator_1 = require("../../common/auth/current-principal.decorator");
const require_permission_decorator_1 = require("../../common/auth/require-permission.decorator");
const catalogue_service_1 = require("./catalogue.service");
const create_item_dto_1 = require("./dto/create-item.dto");
const provision_retail_dto_1 = require("./dto/provision-retail.dto");
const stock_adjustment_dto_1 = require("./dto/stock-adjustment.dto");
const stock_receive_dto_1 = require("./dto/stock-receive.dto");
const update_item_dto_1 = require("./dto/update-item.dto");
const bulk_import_items_dto_1 = require("./dto/bulk-import-items.dto");
let CatalogueController = class CatalogueController {
    service;
    constructor(service) {
        this.service = service;
    }
    list(p, search, kind, categoryId, isActive) {
        return this.service.list(p.businessId, search?.trim(), kind, categoryId, isActive === 'all' ? 'all' : isActive === undefined ? true : isActive === 'true');
    }
    setup(p) {
        return this.service.setup(p.businessId);
    }
    listCategories(p, includeInactive) {
        return this.service.listCategories(p.businessId, includeInactive === 'true');
    }
    createCategory(p, body) {
        return this.service.createCategory(p.businessId, body.name, body.parentId ?? undefined, body);
    }
    updateCategory(p, id, body) {
        return this.service.updateCategory(p.businessId, id, body.name, body.parentId, body);
    }
    deleteCategory(p, id) {
        return this.service.deleteCategory(p.businessId, id);
    }
    provision(p, dto) {
        return this.service.provisionRetail(p.businessId, dto);
    }
    create(p, dto) {
        return this.service.create(p.businessId, dto);
    }
    update(p, id, dto) {
        return this.service.update(p.businessId, id, dto);
    }
    archive(p, id) {
        return this.service.archive(p.businessId, id);
    }
    duplicate(p, id) {
        return this.service.duplicate(p.businessId, id);
    }
    adjustStock(p, dto) {
        return this.service.adjustStock(p.businessId, p.userId, dto);
    }
    receiveStock(p, dto) {
        return this.service.receiveStock(p.businessId, p.userId, dto);
    }
    listBalances(p, locationId) {
        return this.service.listBalances(p.businessId, locationId);
    }
    bulkImport(p, dto) {
        return this.service.bulkImportItems(p.businessId, p.userId, dto.csvContent, dto.defaultLocationId);
    }
    async exportCsv(p) {
        const csv = await this.service.exportItemsCsv(p.businessId);
        return { csv };
    }
};
exports.CatalogueController = CatalogueController;
__decorate([
    (0, common_1.Get)('items'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)('search')),
    __param(2, (0, common_1.Query)('kind')),
    __param(3, (0, common_1.Query)('categoryId')),
    __param(4, (0, common_1.Query)('isActive')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, String, String]),
    __metadata("design:returntype", void 0)
], CatalogueController.prototype, "list", null);
__decorate([
    (0, common_1.Get)('setup'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], CatalogueController.prototype, "setup", null);
__decorate([
    (0, common_1.Get)('categories'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)('includeInactive')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], CatalogueController.prototype, "listCategories", null);
__decorate([
    (0, common_1.Post)('categories'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, category_dto_1.CategoryDto]),
    __metadata("design:returntype", void 0)
], CatalogueController.prototype, "createCategory", null);
__decorate([
    (0, common_1.Put)('categories/:id'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, category_dto_1.CategoryDto]),
    __metadata("design:returntype", void 0)
], CatalogueController.prototype, "updateCategory", null);
__decorate([
    (0, common_1.Delete)('categories/:id'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], CatalogueController.prototype, "deleteCategory", null);
__decorate([
    (0, common_1.Post)('setup/retail'),
    (0, require_permission_decorator_1.RequirePermission)('settings:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, provision_retail_dto_1.ProvisionRetailDto]),
    __metadata("design:returntype", void 0)
], CatalogueController.prototype, "provision", null);
__decorate([
    (0, common_1.Post)('items'),
    (0, require_permission_decorator_1.RequirePermission)('inventory:create'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, create_item_dto_1.CreateItemDto]),
    __metadata("design:returntype", void 0)
], CatalogueController.prototype, "create", null);
__decorate([
    (0, common_1.Put)('items/:id'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, update_item_dto_1.UpdateItemDto]),
    __metadata("design:returntype", void 0)
], CatalogueController.prototype, "update", null);
__decorate([
    (0, common_1.Delete)('items/:id'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], CatalogueController.prototype, "archive", null);
__decorate([
    (0, common_1.Post)('items/:id/duplicate'),
    (0, require_permission_decorator_1.RequirePermission)('inventory:create'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], CatalogueController.prototype, "duplicate", null);
__decorate([
    (0, common_1.Post)('stock/adjust'),
    (0, require_permission_decorator_1.RequirePermission)('inventory:adjust'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, stock_adjustment_dto_1.StockAdjustmentDto]),
    __metadata("design:returntype", void 0)
], CatalogueController.prototype, "adjustStock", null);
__decorate([
    (0, common_1.Post)('stock/receive'),
    (0, require_permission_decorator_1.RequirePermission)('inventory:create'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, stock_receive_dto_1.StockReceiveDto]),
    __metadata("design:returntype", void 0)
], CatalogueController.prototype, "receiveStock", null);
__decorate([
    (0, common_1.Get)('stock/balances'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)('locationId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], CatalogueController.prototype, "listBalances", null);
__decorate([
    (0, common_1.Post)('items/bulk-import'),
    (0, require_permission_decorator_1.RequirePermission)('inventory:create'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, bulk_import_items_dto_1.BulkImportItemsDto]),
    __metadata("design:returntype", void 0)
], CatalogueController.prototype, "bulkImport", null);
__decorate([
    (0, common_1.Get)('items/export-csv'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], CatalogueController.prototype, "exportCsv", null);
exports.CatalogueController = CatalogueController = __decorate([
    (0, swagger_1.ApiTags)('business-catalogue'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('business/catalogue'),
    __metadata("design:paramtypes", [catalogue_service_1.CatalogueService])
], CatalogueController);
//# sourceMappingURL=catalogue.controller.js.map