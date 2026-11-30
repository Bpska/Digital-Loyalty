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
exports.InventoryController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const client_1 = require("@prisma/client");
const current_principal_decorator_1 = require("../../common/auth/current-principal.decorator");
const require_permission_decorator_1 = require("../../common/auth/require-permission.decorator");
const create_goods_receipt_dto_1 = require("./dto/create-goods-receipt.dto");
const create_purchase_order_dto_1 = require("./dto/create-purchase-order.dto");
const create_supplier_dto_1 = require("./dto/create-supplier.dto");
const record_supplier_payment_dto_1 = require("./dto/record-supplier-payment.dto");
const update_purchase_order_status_dto_1 = require("./dto/update-purchase-order-status.dto");
const update_supplier_dto_1 = require("./dto/update-supplier.dto");
const inventory_service_1 = require("./inventory.service");
let InventoryController = class InventoryController {
    service;
    constructor(service) {
        this.service = service;
    }
    // ==========================================
    // Suppliers
    // ==========================================
    listSuppliers(p, search, category, isActive) {
        return this.service.listSuppliers(p.businessId, search?.trim(), category?.trim(), isActive === undefined ? true : isActive === 'true');
    }
    createSupplier(p, dto) {
        return this.service.createSupplier(p.businessId, dto);
    }
    getSupplier(p, id) {
        return this.service.getSupplier(p.businessId, id);
    }
    updateSupplier(p, id, dto) {
        return this.service.updateSupplier(p.businessId, id, dto);
    }
    deleteSupplier(p, id) {
        return this.service.deleteSupplier(p.businessId, id);
    }
    recordPayment(p, id, dto) {
        return this.service.recordSupplierPayment(p.businessId, p.userId, id, dto);
    }
    listPayments(p, id) {
        return this.service.listSupplierPayments(p.businessId, id);
    }
    // ==========================================
    // Purchase Orders
    // ==========================================
    listPurchaseOrders(p, status, search) {
        return this.service.listPurchaseOrders(p.businessId, status, search?.trim());
    }
    createPurchaseOrder(p, dto) {
        return this.service.createPurchaseOrder(p.businessId, p.userId, dto);
    }
    getPurchaseOrder(p, id) {
        return this.service.getPurchaseOrder(p.businessId, id);
    }
    updatePurchaseOrderStatus(p, id, dto) {
        return this.service.updatePurchaseOrderStatus(p.businessId, id, dto);
    }
    // ==========================================
    // Goods Receipts (GRN)
    // ==========================================
    listGoodsReceipts(p, supplierId) {
        return this.service.listGoodsReceipts(p.businessId, supplierId);
    }
    createGoodsReceipt(p, dto) {
        return this.service.createGoodsReceipt(p.businessId, p.userId, dto);
    }
    // ==========================================
    // Batches & Expiry Management
    // ==========================================
    listBatches(p) {
        return this.service.listBatches(p.businessId);
    }
    quarantineBatch(p, id) {
        return this.service.quarantineBatch(p.businessId, id);
    }
    rtvBatch(p, id, body) {
        return this.service.rtvBatch(p.businessId, p.userId, id, body.qty, body.reason || 'Return to vendor');
    }
};
exports.InventoryController = InventoryController;
__decorate([
    (0, common_1.Get)('suppliers'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)('search')),
    __param(2, (0, common_1.Query)('category')),
    __param(3, (0, common_1.Query)('isActive')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, String]),
    __metadata("design:returntype", void 0)
], InventoryController.prototype, "listSuppliers", null);
__decorate([
    (0, common_1.Post)('suppliers'),
    (0, require_permission_decorator_1.RequirePermission)('inventory:create'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, create_supplier_dto_1.CreateSupplierDto]),
    __metadata("design:returntype", void 0)
], InventoryController.prototype, "createSupplier", null);
__decorate([
    (0, common_1.Get)('suppliers/:id'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], InventoryController.prototype, "getSupplier", null);
__decorate([
    (0, common_1.Put)('suppliers/:id'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, update_supplier_dto_1.UpdateSupplierDto]),
    __metadata("design:returntype", void 0)
], InventoryController.prototype, "updateSupplier", null);
__decorate([
    (0, common_1.Delete)('suppliers/:id'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], InventoryController.prototype, "deleteSupplier", null);
__decorate([
    (0, common_1.Post)('suppliers/:id/payments'),
    (0, require_permission_decorator_1.RequirePermission)('inventory:create'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, record_supplier_payment_dto_1.RecordSupplierPaymentDto]),
    __metadata("design:returntype", void 0)
], InventoryController.prototype, "recordPayment", null);
__decorate([
    (0, common_1.Get)('suppliers/:id/payments'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], InventoryController.prototype, "listPayments", null);
__decorate([
    (0, common_1.Get)('purchase-orders'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)('status')),
    __param(2, (0, common_1.Query)('search')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String]),
    __metadata("design:returntype", void 0)
], InventoryController.prototype, "listPurchaseOrders", null);
__decorate([
    (0, common_1.Post)('purchase-orders'),
    (0, require_permission_decorator_1.RequirePermission)('inventory:create'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, create_purchase_order_dto_1.CreatePurchaseOrderDto]),
    __metadata("design:returntype", void 0)
], InventoryController.prototype, "createPurchaseOrder", null);
__decorate([
    (0, common_1.Get)('purchase-orders/:id'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], InventoryController.prototype, "getPurchaseOrder", null);
__decorate([
    (0, common_1.Put)('purchase-orders/:id/status'),
    (0, require_permission_decorator_1.RequirePermission)('inventory:adjust'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, update_purchase_order_status_dto_1.UpdatePurchaseOrderStatusDto]),
    __metadata("design:returntype", void 0)
], InventoryController.prototype, "updatePurchaseOrderStatus", null);
__decorate([
    (0, common_1.Get)('goods-receipts'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)('supplierId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], InventoryController.prototype, "listGoodsReceipts", null);
__decorate([
    (0, common_1.Post)('goods-receipts'),
    (0, require_permission_decorator_1.RequirePermission)('inventory:create'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, create_goods_receipt_dto_1.CreateGoodsReceiptDto]),
    __metadata("design:returntype", void 0)
], InventoryController.prototype, "createGoodsReceipt", null);
__decorate([
    (0, common_1.Get)('batches'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], InventoryController.prototype, "listBatches", null);
__decorate([
    (0, common_1.Post)('batches/:id/quarantine'),
    (0, require_permission_decorator_1.RequirePermission)('inventory:adjust'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], InventoryController.prototype, "quarantineBatch", null);
__decorate([
    (0, common_1.Post)('batches/:id/rtv'),
    (0, require_permission_decorator_1.RequirePermission)('inventory:adjust'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], InventoryController.prototype, "rtvBatch", null);
exports.InventoryController = InventoryController = __decorate([
    (0, swagger_1.ApiTags)('business-inventory'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('business/inventory'),
    __metadata("design:paramtypes", [inventory_service_1.InventoryService])
], InventoryController);
//# sourceMappingURL=inventory.controller.js.map