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
exports.BillingReportsController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const client_1 = require("@prisma/client");
const current_principal_decorator_1 = require("../../common/auth/current-principal.decorator");
const require_permission_decorator_1 = require("../../common/auth/require-permission.decorator");
const tenant_prisma_service_1 = require("../../database/tenant-prisma.service");
let BillingReportsController = class BillingReportsController {
    db;
    constructor(db) {
        this.db = db;
    }
    sales(p, from, to) {
        const start = from ? new Date(`${from}T00:00:00.000Z`) : new Date(Date.now() - 30 * 86400000);
        const end = to ? new Date(`${to}T23:59:59.999Z`) : new Date();
        return this.db.forTenant(p.businessId, (tx) => tx.salesDocument.findMany({ where: { businessId: p.businessId, finalizedAt: { gte: start, lte: end }, status: { in: ['FINALIZED', 'PARTIALLY_PAID', 'PAID'] } }, select: { id: true, docNo: true, finalizedAt: true, customerId: true, placeOfSupply: true, taxableTotal: true, cgst: true, sgst: true, igst: true, cess: true, roundOff: true, grandTotal: true, paidTotal: true, balanceDue: true }, orderBy: [{ finalizedAt: 'asc' }, { id: 'asc' }] }));
    }
    async gst(p, from, to) {
        const rows = await this.sales(p, from, to);
        return rows.reduce((sum, row) => ({ invoiceCount: sum.invoiceCount + 1, taxableTotal: sum.taxableTotal.plus(row.taxableTotal), cgst: sum.cgst.plus(row.cgst), sgst: sum.sgst.plus(row.sgst), igst: sum.igst.plus(row.igst), cess: sum.cess.plus(row.cess), grandTotal: sum.grandTotal.plus(row.grandTotal) }), { invoiceCount: 0, taxableTotal: new client_1.Prisma.Decimal(0), cgst: new client_1.Prisma.Decimal(0), sgst: new client_1.Prisma.Decimal(0), igst: new client_1.Prisma.Decimal(0), cess: new client_1.Prisma.Decimal(0), grandTotal: new client_1.Prisma.Decimal(0) });
    }
};
exports.BillingReportsController = BillingReportsController;
__decorate([
    (0, common_1.Get)('sales-register'),
    (0, require_permission_decorator_1.RequirePermission)('reports:view'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)('from')),
    __param(2, (0, common_1.Query)('to')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String]),
    __metadata("design:returntype", void 0)
], BillingReportsController.prototype, "sales", null);
__decorate([
    (0, common_1.Get)('gst-summary'),
    (0, require_permission_decorator_1.RequirePermission)('reports:view'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)('from')),
    __param(2, (0, common_1.Query)('to')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String]),
    __metadata("design:returntype", Promise)
], BillingReportsController.prototype, "gst", null);
exports.BillingReportsController = BillingReportsController = __decorate([
    (0, swagger_1.ApiTags)('business-reports'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('business/reports'),
    __metadata("design:paramtypes", [tenant_prisma_service_1.TenantPrismaService])
], BillingReportsController);
//# sourceMappingURL=billing-reports.controller.js.map