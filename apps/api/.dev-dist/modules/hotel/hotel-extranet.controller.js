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
exports.HotelExtranetController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const current_principal_decorator_1 = require("../../common/auth/current-principal.decorator");
const require_permission_decorator_1 = require("../../common/auth/require-permission.decorator");
const hotel_extranet_dto_1 = require("./dto/hotel-extranet.dto");
const hotel_extranet_service_1 = require("./hotel-extranet.service");
let HotelExtranetController = class HotelExtranetController {
    service;
    constructor(service) {
        this.service = service;
    }
    // ── M8 Storefront ────────────────────────────────────────────────
    getStorefront(p, propertyId) {
        return this.service.getStorefront(p.businessId, propertyId);
    }
    updateStorefrontProfile(p, dto, propertyId) {
        return this.service.updateStorefrontProfile(p.businessId, propertyId, dto);
    }
    addMediaAsset(p, dto, propertyId) {
        return this.service.addMediaAsset(p.businessId, propertyId, dto);
    }
    uploadMediaFile(p, dto) {
        return this.service.uploadMediaFile(p.businessId, dto);
    }
    deleteMediaAsset(p, id) {
        return this.service.deleteMediaAsset(p.businessId, id);
    }
    // ── M9 Offers ───────────────────────────────────────────────────
    getPromotions(p, propertyId) {
        return this.service.getPromotions(p.businessId, propertyId);
    }
    createPromotion(p, dto, propertyId) {
        return this.service.createPromotion(p.businessId, propertyId, dto);
    }
    deletePromotion(p, id) {
        return this.service.deletePromotion(p.businessId, id);
    }
    togglePromotion(p, id, isActive) {
        return this.service.togglePromotion(p.businessId, id, isActive);
    }
    previewRate(p, dto) {
        return this.service.previewEffectiveRate(p.businessId, dto);
    }
    // ── Seasonal Pricing ──────────────────────────────────────────────
    getSeasonalPricing(p, propertyId) {
        return this.service.getSeasonalPricing(p.businessId, propertyId);
    }
    createSeasonalPricing(p, dto, propertyId) {
        return this.service.createSeasonalPricing(p.businessId, propertyId, dto);
    }
    deleteSeasonalPricing(p, id) {
        return this.service.deleteSeasonalPricing(p.businessId, id);
    }
    toggleSeasonalPricing(p, id, isActive) {
        return this.service.toggleSeasonalPricing(p.businessId, id, isActive);
    }
    // ── Dynamic Pricing ───────────────────────────────────────────────
    getDynamicPricing(p, propertyId) {
        return this.service.getDynamicPricing(p.businessId, propertyId);
    }
    createDynamicPricing(p, dto, propertyId) {
        return this.service.createDynamicPricing(p.businessId, propertyId, dto);
    }
    deleteDynamicPricing(p, id) {
        return this.service.deleteDynamicPricing(p.businessId, id);
    }
    toggleDynamicPricing(p, id, isActive) {
        return this.service.toggleDynamicPricing(p.businessId, id, isActive);
    }
    // ── Packages ──────────────────────────────────────────────────────
    getPackages(p, propertyId) {
        return this.service.getPackages(p.businessId, propertyId);
    }
    createPackage(p, dto, propertyId) {
        return this.service.createPackage(p.businessId, propertyId, dto);
    }
    deletePackage(p, id) {
        return this.service.deletePackage(p.businessId, id);
    }
    togglePackage(p, id, isActive) {
        return this.service.togglePackage(p.businessId, id, isActive);
    }
    // ── Revenue Analytics & Reports ───────────────────────────────────
    getRevenueAnalytics(p, propertyId, startDate, endDate) {
        return this.service.getRevenueAnalytics(p.businessId, propertyId, startDate, endDate);
    }
    // ── M10 Extra Guests & Hourly Stays ─────────────────────────────
    getExtraPax(p, propertyId) {
        return this.service.getExtraPaxConfigs(p.businessId, propertyId);
    }
    updateExtraPax(p, dto, propertyId) {
        return this.service.updateExtraPaxConfig(p.businessId, propertyId, dto);
    }
    updateHourlyStay(p, dto, propertyId) {
        return this.service.updateHourlyStayConfig(p.businessId, propertyId, dto);
    }
    // ── Room Category Pricing & Optional Add-on Charges ─────────────
    getRoomPricing(p, propertyId) {
        return this.service.getRoomPricing(p.businessId, propertyId);
    }
    updateRoomPricing(p, dto, propertyId) {
        return this.service.updateRoomPricing(p.businessId, propertyId, dto);
    }
    // ── M11 Restrictions & Stop-Sell ────────────────────────────────
    getRestrictions(p, propertyId) {
        return this.service.getRestrictions(p.businessId, propertyId);
    }
    updateStopSell(p, dto, propertyId) {
        return this.service.updateStopSell(p.businessId, propertyId, dto);
    }
    // ── M12 Payouts ─────────────────────────────────────────────────
    getPayoutLedger(p, propertyId) {
        return this.service.getPayoutLedger(p.businessId, propertyId);
    }
    // ── M13 e-KYC, GRC, Police Register ────────────────────────────
    getKycQueue(p, propertyId) {
        return this.service.getKycQueue(p.businessId, propertyId);
    }
    updateKycStatus(p, id, dto) {
        return this.service.updateKycStatus(p.businessId, id, dto, p.userId);
    }
    getDigitalGrc(p, bookingId) {
        return this.service.getDigitalGrc(p.businessId, bookingId);
    }
    saveDigitalGrc(p, dto, propertyId) {
        return this.service.saveDigitalGrc(p.businessId, propertyId, dto);
    }
    getPoliceRegister(p, propertyId) {
        return this.service.getPoliceRegister(p.businessId, propertyId);
    }
    // ── M14 Inbox ───────────────────────────────────────────────────
    getInboxThreads(p, propertyId) {
        return this.service.getInboxThreads(p.businessId, propertyId);
    }
    sendInboxMessage(p, dto) {
        return this.service.sendInboxMessage(p.businessId, dto, p.userId);
    }
    // ── M15 Reviews ─────────────────────────────────────────────────
    getReviews(p, propertyId) {
        return this.service.getReviews(p.businessId, propertyId);
    }
    replyReview(p, id, dto) {
        return this.service.replyReview(p.businessId, id, dto);
    }
    reportReview(p, id, dto) {
        return this.service.reportReview(p.businessId, id, dto);
    }
    // ── M16 Disputes & Claims ───────────────────────────────────────
    getDisputes(p, propertyId) {
        return this.service.getDisputes(p.businessId, propertyId);
    }
    markNoShow(p, dto, propertyId) {
        return this.service.markNoShow(p.businessId, propertyId, dto);
    }
    createDamageClaim(p, dto, propertyId) {
        return this.service.createDamageClaim(p.businessId, propertyId, dto);
    }
    resolveDispute(p, id, status, postToFolio) {
        return this.service.resolveDispute(p.businessId, id, status, postToFolio);
    }
    // ── M17 Operations & RBAC ───────────────────────────────────────
    getNightAuditLogs(p, propertyId) {
        return this.service.getNightAuditLogs(p.businessId, propertyId);
    }
    executeNightAudit(p, dto, propertyId) {
        return this.service.executeNightAudit(p.businessId, propertyId, dto, p.userId);
    }
    getShiftHandovers(p, propertyId) {
        return this.service.getShiftHandovers(p.businessId, propertyId);
    }
    submitShiftHandover(p, dto, propertyId) {
        return this.service.submitShiftHandover(p.businessId, propertyId, dto, p.userId);
    }
    getExpenses(p, propertyId) {
        return this.service.getExpenses(p.businessId, propertyId);
    }
    createExpense(p, dto, propertyId) {
        return this.service.createExpense(p.businessId, propertyId, dto, p.userId);
    }
    deleteExpense(p, id) {
        return this.service.deleteExpense(p.businessId, id);
    }
    getMaintenance(p, propertyId) {
        return this.service.getMaintenanceTickets(p.businessId, propertyId);
    }
    createMaintenance(p, dto, propertyId) {
        return this.service.createMaintenanceTicket(p.businessId, propertyId, dto, p.userId);
    }
    updateMaintenance(p, id, dto) {
        return this.service.updateMaintenanceTicket(p.businessId, id, dto);
    }
    getLostFound(p, propertyId) {
        return this.service.getLostAndFound(p.businessId, propertyId);
    }
    createLostFound(p, dto, propertyId) {
        return this.service.createLostAndFound(p.businessId, propertyId, dto);
    }
    getStaffRoles(p, propertyId) {
        return this.service.getStaffRoles(p.businessId, propertyId);
    }
    updateStaffRoles(p, dto, propertyId) {
        return this.service.updateStaffRolePermissions(p.businessId, propertyId, dto);
    }
    getAuditLogs(p, propertyId) {
        return this.service.getAuditLogs(p.businessId, propertyId);
    }
};
exports.HotelExtranetController = HotelExtranetController;
__decorate([
    (0, common_1.Get)('storefront'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)('propertyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "getStorefront", null);
__decorate([
    (0, common_1.Post)('storefront/profile'),
    (0, require_permission_decorator_1.RequirePermission)('settings:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Query)('propertyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, hotel_extranet_dto_1.UpdateStorefrontProfileDto, String]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "updateStorefrontProfile", null);
__decorate([
    (0, common_1.Post)('storefront/media'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Query)('propertyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, hotel_extranet_dto_1.CreateMediaAssetDto, String]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "addMediaAsset", null);
__decorate([
    (0, common_1.Post)('storefront/upload'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, hotel_extranet_dto_1.UploadMediaDto]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "uploadMediaFile", null);
__decorate([
    (0, common_1.Delete)('storefront/media/:id'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "deleteMediaAsset", null);
__decorate([
    (0, common_1.Get)('promotions'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)('propertyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "getPromotions", null);
__decorate([
    (0, common_1.Post)('promotions'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Query)('propertyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, hotel_extranet_dto_1.CreatePromotionOfferDto, String]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "createPromotion", null);
__decorate([
    (0, common_1.Delete)('promotions/:id'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "deletePromotion", null);
__decorate([
    (0, common_1.Patch)('promotions/:id/status'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Body)('isActive')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Boolean]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "togglePromotion", null);
__decorate([
    (0, common_1.Post)('promotions/preview-rate'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, hotel_extranet_dto_1.EffectiveRatePreviewDto]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "previewRate", null);
__decorate([
    (0, common_1.Get)('seasonal-pricing'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)('propertyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "getSeasonalPricing", null);
__decorate([
    (0, common_1.Post)('seasonal-pricing'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Query)('propertyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, hotel_extranet_dto_1.CreateSeasonalPricingDto, String]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "createSeasonalPricing", null);
__decorate([
    (0, common_1.Delete)('seasonal-pricing/:id'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "deleteSeasonalPricing", null);
__decorate([
    (0, common_1.Patch)('seasonal-pricing/:id/status'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Body)('isActive')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Boolean]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "toggleSeasonalPricing", null);
__decorate([
    (0, common_1.Get)('dynamic-pricing'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)('propertyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "getDynamicPricing", null);
__decorate([
    (0, common_1.Post)('dynamic-pricing'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Query)('propertyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, hotel_extranet_dto_1.CreateDynamicPricingRuleDto, String]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "createDynamicPricing", null);
__decorate([
    (0, common_1.Delete)('dynamic-pricing/:id'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "deleteDynamicPricing", null);
__decorate([
    (0, common_1.Patch)('dynamic-pricing/:id/status'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Body)('isActive')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Boolean]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "toggleDynamicPricing", null);
__decorate([
    (0, common_1.Get)('packages'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)('propertyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "getPackages", null);
__decorate([
    (0, common_1.Post)('packages'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Query)('propertyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, hotel_extranet_dto_1.CreatePackageDto, String]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "createPackage", null);
__decorate([
    (0, common_1.Delete)('packages/:id'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "deletePackage", null);
__decorate([
    (0, common_1.Patch)('packages/:id/status'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Body)('isActive')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Boolean]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "togglePackage", null);
__decorate([
    (0, common_1.Get)('revenue-analytics'),
    (0, require_permission_decorator_1.RequirePermission)('orders:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)('propertyId')),
    __param(2, (0, common_1.Query)('startDate')),
    __param(3, (0, common_1.Query)('endDate')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, String]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "getRevenueAnalytics", null);
__decorate([
    (0, common_1.Get)('extra-pax'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)('propertyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "getExtraPax", null);
__decorate([
    (0, common_1.Post)('extra-pax'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Query)('propertyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, hotel_extranet_dto_1.UpdateExtraPaxConfigDto, String]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "updateExtraPax", null);
__decorate([
    (0, common_1.Post)('hourly-stays'),
    (0, require_permission_decorator_1.RequirePermission)('settings:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Query)('propertyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, hotel_extranet_dto_1.UpdateHourlyStayConfigDto, String]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "updateHourlyStay", null);
__decorate([
    (0, common_1.Get)('room-pricing'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)('propertyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "getRoomPricing", null);
__decorate([
    (0, common_1.Post)('room-pricing'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Query)('propertyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object, String]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "updateRoomPricing", null);
__decorate([
    (0, common_1.Get)('restrictions'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)('propertyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "getRestrictions", null);
__decorate([
    (0, common_1.Post)('restrictions/stop-sell'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Query)('propertyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, hotel_extranet_dto_1.UpdateStopSellDto, String]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "updateStopSell", null);
__decorate([
    (0, common_1.Get)('payouts/ledger'),
    (0, require_permission_decorator_1.RequirePermission)('billing:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)('propertyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "getPayoutLedger", null);
__decorate([
    (0, common_1.Get)('kyc'),
    (0, require_permission_decorator_1.RequirePermission)('orders:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)('propertyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "getKycQueue", null);
__decorate([
    (0, common_1.Patch)('kyc/:id/status'),
    (0, require_permission_decorator_1.RequirePermission)('orders:update'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, hotel_extranet_dto_1.UpdateKycStatusDto]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "updateKycStatus", null);
__decorate([
    (0, common_1.Get)('grc/:bookingId'),
    (0, require_permission_decorator_1.RequirePermission)('orders:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('bookingId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "getDigitalGrc", null);
__decorate([
    (0, common_1.Post)('grc'),
    (0, require_permission_decorator_1.RequirePermission)('orders:update'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Query)('propertyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, hotel_extranet_dto_1.SaveDigitalGrcDto, String]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "saveDigitalGrc", null);
__decorate([
    (0, common_1.Get)('police-register'),
    (0, require_permission_decorator_1.RequirePermission)('orders:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)('propertyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "getPoliceRegister", null);
__decorate([
    (0, common_1.Get)('inbox/threads'),
    (0, require_permission_decorator_1.RequirePermission)('orders:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)('propertyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "getInboxThreads", null);
__decorate([
    (0, common_1.Post)('inbox/messages'),
    (0, require_permission_decorator_1.RequirePermission)('orders:update'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, hotel_extranet_dto_1.SendInboxMessageDto]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "sendInboxMessage", null);
__decorate([
    (0, common_1.Get)('reviews'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)('propertyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "getReviews", null);
__decorate([
    (0, common_1.Post)('reviews/:id/reply'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, hotel_extranet_dto_1.ReplyReviewDto]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "replyReview", null);
__decorate([
    (0, common_1.Post)('reviews/:id/report'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, hotel_extranet_dto_1.ReportReviewDto]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "reportReview", null);
__decorate([
    (0, common_1.Get)('disputes'),
    (0, require_permission_decorator_1.RequirePermission)('billing:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)('propertyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "getDisputes", null);
__decorate([
    (0, common_1.Post)('disputes/no-show'),
    (0, require_permission_decorator_1.RequirePermission)('orders:update'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Query)('propertyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, hotel_extranet_dto_1.MarkNoShowDto, String]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "markNoShow", null);
__decorate([
    (0, common_1.Post)('disputes/damage-claim'),
    (0, require_permission_decorator_1.RequirePermission)('billing:create'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Query)('propertyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, hotel_extranet_dto_1.CreateDamageClaimDto, String]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "createDamageClaim", null);
__decorate([
    (0, common_1.Patch)('disputes/:id/resolve'),
    (0, require_permission_decorator_1.RequirePermission)('billing:create'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Body)('status')),
    __param(3, (0, common_1.Body)('postToFolio')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, Boolean]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "resolveDispute", null);
__decorate([
    (0, common_1.Get)('operations/night-audit'),
    (0, require_permission_decorator_1.RequirePermission)('billing:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)('propertyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "getNightAuditLogs", null);
__decorate([
    (0, common_1.Post)('operations/night-audit/execute'),
    (0, require_permission_decorator_1.RequirePermission)('billing:create'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Query)('propertyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, hotel_extranet_dto_1.ExecuteNightAuditDto, String]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "executeNightAudit", null);
__decorate([
    (0, common_1.Get)('operations/shift-handover'),
    (0, require_permission_decorator_1.RequirePermission)('billing:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)('propertyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "getShiftHandovers", null);
__decorate([
    (0, common_1.Post)('operations/shift-handover'),
    (0, require_permission_decorator_1.RequirePermission)('billing:create'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Query)('propertyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, hotel_extranet_dto_1.SubmitShiftHandoverDto, String]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "submitShiftHandover", null);
__decorate([
    (0, common_1.Get)('operations/expenses'),
    (0, require_permission_decorator_1.RequirePermission)('billing:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)('propertyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "getExpenses", null);
__decorate([
    (0, common_1.Post)('operations/expenses'),
    (0, require_permission_decorator_1.RequirePermission)('billing:create'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Query)('propertyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, hotel_extranet_dto_1.CreatePropertyExpenseDto, String]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "createExpense", null);
__decorate([
    (0, common_1.Delete)('operations/expenses/:id'),
    (0, require_permission_decorator_1.RequirePermission)('billing:create'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "deleteExpense", null);
__decorate([
    (0, common_1.Get)('operations/maintenance'),
    (0, require_permission_decorator_1.RequirePermission)('orders:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)('propertyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "getMaintenance", null);
__decorate([
    (0, common_1.Post)('operations/maintenance'),
    (0, require_permission_decorator_1.RequirePermission)('orders:update'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Query)('propertyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, hotel_extranet_dto_1.CreateMaintenanceTicketDto, String]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "createMaintenance", null);
__decorate([
    (0, common_1.Patch)('operations/maintenance/:id'),
    (0, require_permission_decorator_1.RequirePermission)('orders:update'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, hotel_extranet_dto_1.UpdateMaintenanceTicketDto]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "updateMaintenance", null);
__decorate([
    (0, common_1.Get)('operations/lost-found'),
    (0, require_permission_decorator_1.RequirePermission)('orders:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)('propertyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "getLostFound", null);
__decorate([
    (0, common_1.Post)('operations/lost-found'),
    (0, require_permission_decorator_1.RequirePermission)('orders:update'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Query)('propertyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, hotel_extranet_dto_1.CreateLostFoundItemDto, String]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "createLostFound", null);
__decorate([
    (0, common_1.Get)('settings/staff-roles'),
    (0, require_permission_decorator_1.RequirePermission)('settings:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)('propertyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "getStaffRoles", null);
__decorate([
    (0, common_1.Post)('settings/staff-roles'),
    (0, require_permission_decorator_1.RequirePermission)('settings:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Query)('propertyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, hotel_extranet_dto_1.UpdateRolePermissionsDto, String]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "updateStaffRoles", null);
__decorate([
    (0, common_1.Get)('settings/audit-logs'),
    (0, require_permission_decorator_1.RequirePermission)('settings:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)('propertyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], HotelExtranetController.prototype, "getAuditLogs", null);
exports.HotelExtranetController = HotelExtranetController = __decorate([
    (0, swagger_1.ApiTags)('business-hotel-extranet'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('business/hotel'),
    __metadata("design:paramtypes", [hotel_extranet_service_1.HotelExtranetService])
], HotelExtranetController);
//# sourceMappingURL=hotel-extranet.controller.js.map