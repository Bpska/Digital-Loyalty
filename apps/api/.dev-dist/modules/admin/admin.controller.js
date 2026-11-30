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
exports.AdminController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const super_admin_guard_1 = require("../../common/auth/super-admin.guard");
const admin_service_1 = require("./admin.service");
const admin_control_service_1 = require("./admin-control.service");
const current_principal_decorator_1 = require("../../common/auth/current-principal.decorator");
const software_billing_dto_1 = require("../billing-core/software-billing.dto");
let AdminController = class AdminController {
    admin;
    control;
    constructor(admin, control) {
        this.admin = admin;
        this.control = control;
    }
    // ── Dashboard Stats ───────────────────────────────────────────────────────
    getStats() {
        return this.admin.getStats();
    }
    /** Alias: frontend calls /admin/dashboard — redirect to same stats */
    getDashboard() {
        return this.admin.getStats();
    }
    getAnalytics(timeframe) {
        return this.admin.getAnalytics(timeframe);
    }
    // ── Businesses ────────────────────────────────────────────────────────────
    getBusinesses(page, limit, search, status) {
        return this.admin.getBusinesses({ page, limit, search, status });
    }
    createBusiness(body) {
        return this.admin.createBusiness(body);
    }
    updateBusinessStatus(id, body) {
        return this.admin.updateBusinessStatus(id, body.status, body.reason);
    }
    updateBusinessDescription(id, body) {
        return this.admin.updateBusinessDescription(id, body.description);
    }
    updateLoyaltySettings(id, body) {
        return this.admin.updateLoyaltySettings(id, body.pointsPerRupee);
    }
    deleteBusiness(id) {
        return this.admin.deleteBusiness(id);
    }
    restoreBusiness(id) {
        return this.admin.restoreBusiness(id);
    }
    // ── Users ─────────────────────────────────────────────────────────────────
    getUsers(page, limit, search, role) {
        return this.admin.getUsers({ page, limit, search, role });
    }
    updateUserStatus(principal, id, body) {
        return this.control.updateStatus(principal.userId, id, body.isActive, body.reason || 'Account status updated from user directory');
    }
    // ── Subscriptions & Plans ─────────────────────────────────────────────────
    getPlans() {
        return this.admin.getPlans();
    }
    /** Alias: businesses page calls /admin/plans */
    getPlansAlias() {
        return this.admin.getPlans();
    }
    createPlan(body) {
        return this.admin.createPlan(body);
    }
    createPlanAlias(body) {
        return this.admin.createPlan(body);
    }
    updatePlan(id, body) {
        return this.admin.updatePlan(id, body);
    }
    deletePlan(id) {
        return this.admin.deletePlan(id);
    }
    getSubscriptions() {
        return this.admin.getSubscriptions();
    }
    // ── Transactions ──────────────────────────────────────────────────────────
    getTransactions(page, limit) {
        return this.admin.getTransactions({ page, limit });
    }
    // ── Payments (subscription billing records) ───────────────────────────────
    getPayments(page, limit) {
        return this.admin.getPayments({ page, limit });
    }
    // ── Audit Logs ────────────────────────────────────────────────────────────
    getAuditLogs(page, limit, action) {
        return this.admin.getAuditLogs({ page, limit, action });
    }
    // ── Fraud / Risk Sentinel ─────────────────────────────────────────────────
    getFraudCheckins() {
        return this.admin.getFraudCheckins();
    }
    deleteFraudCheckin(id) {
        return this.admin.deleteFraudCheckin(id);
    }
    // ── Coupons ───────────────────────────────────────────────────────────────
    getCoupons() {
        return this.admin.getCoupons();
    }
    createCoupon(body) {
        return this.admin.createCoupon(body);
    }
    deleteCoupon(code) {
        return this.admin.deleteCoupon(code);
    }
    // ── Ad Banners ────────────────────────────────────────────────────────────
    getAdBanners() {
        return this.admin.getAdBanners();
    }
    createAdBanner(body) {
        return this.admin.createAdBanner(body.bannerImage);
    }
    deleteAdBanner(index) {
        return this.admin.deleteAdBanner(Number(index));
    }
    // ── Support Messages ──────────────────────────────────────────────────────
    getSupportMessages() {
        return this.admin.getSupportMessages();
    }
    // ── Platform Settings ─────────────────────────────────────────────────────
    getSettings() {
        return this.admin.getSettings();
    }
    updateSettings(principal, body) {
        return this.admin.updateSettings(body, principal.userId);
    }
    // ── Notifications ─────────────────────────────────────────────────────────
    getNotifications(page, limit) {
        return this.admin.getNotificationHistory({ page, limit });
    }
    sendNotification(body) {
        return this.admin.sendNotification(body);
    }
};
exports.AdminController = AdminController;
__decorate([
    (0, common_1.Get)('stats'),
    (0, swagger_1.ApiOperation)({ summary: 'Platform Executive KPIs from real database' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "getStats", null);
__decorate([
    (0, common_1.Get)('dashboard'),
    (0, swagger_1.ApiOperation)({ summary: 'Alias for /admin/stats (platform KPIs)' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "getDashboard", null);
__decorate([
    (0, common_1.Get)('analytics'),
    (0, swagger_1.ApiOperation)({ summary: 'Platform growth and industry distribution' }),
    __param(0, (0, common_1.Query)('timeframe')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "getAnalytics", null);
__decorate([
    (0, common_1.Get)('businesses'),
    (0, swagger_1.ApiOperation)({ summary: 'List real businesses with pagination and search' }),
    __param(0, (0, common_1.Query)('page')),
    __param(1, (0, common_1.Query)('limit')),
    __param(2, (0, common_1.Query)('search')),
    __param(3, (0, common_1.Query)('status')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Number, String, String]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "getBusinesses", null);
__decorate([
    (0, common_1.Post)('businesses'),
    (0, swagger_1.ApiOperation)({ summary: 'Provision new commercial tenant' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "createBusiness", null);
__decorate([
    (0, common_1.Patch)('businesses/:id/status'),
    (0, swagger_1.ApiOperation)({ summary: 'Update business tenant status' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "updateBusinessStatus", null);
__decorate([
    (0, common_1.Patch)('businesses/:id/description'),
    (0, swagger_1.ApiOperation)({ summary: 'Update business description' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "updateBusinessDescription", null);
__decorate([
    (0, common_1.Patch)('businesses/:id/loyalty-settings'),
    (0, swagger_1.ApiOperation)({ summary: 'Update business loyalty program settings' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "updateLoyaltySettings", null);
__decorate([
    (0, common_1.Delete)('businesses/:id'),
    (0, swagger_1.ApiOperation)({ summary: 'Soft-delete (suspend) a business tenant' }),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "deleteBusiness", null);
__decorate([
    (0, common_1.Post)('businesses/:id/restore'),
    (0, swagger_1.ApiOperation)({ summary: 'Restore a suspended business tenant' }),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "restoreBusiness", null);
__decorate([
    (0, common_1.Get)('users'),
    (0, swagger_1.ApiOperation)({ summary: 'List real users from database' }),
    __param(0, (0, common_1.Query)('page')),
    __param(1, (0, common_1.Query)('limit')),
    __param(2, (0, common_1.Query)('search')),
    __param(3, (0, common_1.Query)('role')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Number, String, String]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "getUsers", null);
__decorate([
    (0, common_1.Patch)('users/:id/status'),
    (0, swagger_1.ApiOperation)({ summary: 'Update user account active state' }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "updateUserStatus", null);
__decorate([
    (0, common_1.Get)('subscriptions/plans'),
    (0, swagger_1.ApiOperation)({ summary: 'List real billing plans from database' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "getPlans", null);
__decorate([
    (0, common_1.Get)('plans'),
    (0, swagger_1.ApiOperation)({ summary: 'Alias for /admin/subscriptions/plans' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "getPlansAlias", null);
__decorate([
    (0, common_1.Post)('subscriptions/plans'),
    (0, swagger_1.ApiOperation)({ summary: 'Create new billing plan' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [software_billing_dto_1.CreateSoftwarePlanDto]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "createPlan", null);
__decorate([
    (0, common_1.Post)('plans'),
    (0, swagger_1.ApiOperation)({ summary: 'Alias: Create new billing plan' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [software_billing_dto_1.CreateSoftwarePlanDto]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "createPlanAlias", null);
__decorate([
    (0, common_1.Patch)('plans/:id'),
    (0, swagger_1.ApiOperation)({ summary: 'Update billing plan' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "updatePlan", null);
__decorate([
    (0, common_1.Delete)('plans/:id'),
    (0, swagger_1.ApiOperation)({ summary: 'Deactivate billing plan' }),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "deletePlan", null);
__decorate([
    (0, common_1.Get)('subscriptions'),
    (0, swagger_1.ApiOperation)({ summary: 'List active business subscriptions' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "getSubscriptions", null);
__decorate([
    (0, common_1.Get)('transactions'),
    (0, swagger_1.ApiOperation)({ summary: 'List real financial transactions from database' }),
    __param(0, (0, common_1.Query)('page')),
    __param(1, (0, common_1.Query)('limit')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Number]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "getTransactions", null);
__decorate([
    (0, common_1.Get)('payments'),
    (0, swagger_1.ApiOperation)({ summary: 'List real billing payment records' }),
    __param(0, (0, common_1.Query)('page')),
    __param(1, (0, common_1.Query)('limit')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Number]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "getPayments", null);
__decorate([
    (0, common_1.Get)('audit-logs'),
    (0, swagger_1.ApiOperation)({ summary: 'List real immutable audit logs' }),
    __param(0, (0, common_1.Query)('page')),
    __param(1, (0, common_1.Query)('limit')),
    __param(2, (0, common_1.Query)('action')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Number, String]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "getAuditLogs", null);
__decorate([
    (0, common_1.Get)('fraud/checkins'),
    (0, swagger_1.ApiOperation)({ summary: 'List suspicious check-in fraud logs' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "getFraudCheckins", null);
__decorate([
    (0, common_1.Delete)('fraud/checkins/:id'),
    (0, swagger_1.ApiOperation)({ summary: 'Delete (soft) a fraud check-in log' }),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "deleteFraudCheckin", null);
__decorate([
    (0, common_1.Get)('coupons'),
    (0, swagger_1.ApiOperation)({ summary: 'List all platform coupon codes' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "getCoupons", null);
__decorate([
    (0, common_1.Post)('coupons'),
    (0, swagger_1.ApiOperation)({ summary: 'Create a new platform coupon code' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "createCoupon", null);
__decorate([
    (0, common_1.Delete)('coupons/:code'),
    (0, swagger_1.ApiOperation)({ summary: 'Delete a platform coupon by code' }),
    __param(0, (0, common_1.Param)('code')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "deleteCoupon", null);
__decorate([
    (0, common_1.Get)('ads'),
    (0, swagger_1.ApiOperation)({ summary: 'List live ad banner images' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "getAdBanners", null);
__decorate([
    (0, common_1.Post)('ads'),
    (0, swagger_1.ApiOperation)({ summary: 'Upload a new ad banner (base64 image)' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "createAdBanner", null);
__decorate([
    (0, common_1.Delete)('ads/:index'),
    (0, swagger_1.ApiOperation)({ summary: 'Remove an ad banner by position index' }),
    __param(0, (0, common_1.Param)('index')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "deleteAdBanner", null);
__decorate([
    (0, common_1.Get)('support-messages'),
    (0, swagger_1.ApiOperation)({ summary: 'List customer support messages' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "getSupportMessages", null);
__decorate([
    (0, common_1.Get)('settings'),
    (0, swagger_1.ApiOperation)({ summary: 'Get platform-level settings' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "getSettings", null);
__decorate([
    (0, common_1.Put)('settings'),
    (0, swagger_1.ApiOperation)({ summary: 'Update platform-level settings' }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "updateSettings", null);
__decorate([
    (0, common_1.Get)('notifications'),
    (0, swagger_1.ApiOperation)({ summary: 'List sent notification history' }),
    __param(0, (0, common_1.Query)('page')),
    __param(1, (0, common_1.Query)('limit')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Number]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "getNotifications", null);
__decorate([
    (0, common_1.Post)('notifications'),
    (0, swagger_1.ApiOperation)({ summary: 'Send a targeted platform notification via FCM' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "sendNotification", null);
exports.AdminController = AdminController = __decorate([
    (0, swagger_1.ApiTags)('super-admin'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(super_admin_guard_1.SuperAdminGuard),
    (0, common_1.Controller)('admin'),
    __metadata("design:paramtypes", [admin_service_1.AdminService, admin_control_service_1.AdminControlService])
], AdminController);
//# sourceMappingURL=admin.controller.js.map