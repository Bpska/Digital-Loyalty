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
exports.CustomerCheckInController = exports.CustomerController = void 0;
/* eslint-disable @typescript-eslint/explicit-function-return-type, @typescript-eslint/no-unused-vars */
const common_1 = require("@nestjs/common");
const rxjs_1 = require("rxjs");
const swagger_1 = require("@nestjs/swagger");
const current_principal_decorator_1 = require("../../common/auth/current-principal.decorator");
const require_permission_decorator_1 = require("../../common/auth/require-permission.decorator");
const public_decorator_1 = require("../../common/auth/public.decorator");
const customer_dto_1 = require("./customer.dto");
const customer_service_1 = require("./customer.service");
const media_image_1 = require("../../common/media-image");
let CustomerController = class CustomerController {
    customer;
    constructor(customer) {
        this.customer = customer;
    }
    dashboard(p) { return this.customer.dashboard(p.userId); }
    profile(p) { return this.customer.profile(p.userId); }
    updateProfile(p, dto) { return this.customer.updateProfile(p.userId, dto); }
    uploadAvatar(p, body) { return this.customer.uploadAvatar(p.userId, body?.avatarUrl); }
    support(dto) {
        return this.customer.submitSupport(dto);
    }
    faqs() {
        return this.customer.getSupportFaqs();
    }
    async changePassword(p, dto) { await this.customer.changePassword(p.userId, dto); }
    async deleteAccount(p) { await this.customer.deleteAccount(p.userId); }
    nearby(query) { return this.customer.nearby(query); }
    placeProfile(businessId, branchId, p) { return this.customer.getPlaceProfile(businessId, branchId, p?.userId); }
    vibe(query) { return this.customer.getVibeOverview(query.businessId); }
    submitVibe(dto, p) { return this.customer.submitVibeReview(dto, p?.userId); }
    replyVibe(id, body) { return this.customer.replyVibeReview(id, body.reply, body.senderName); }
    reportVibe(id, body) { return this.customer.reportVibeReview(id, body.reason); }
    laneChat(businessId) { return this.customer.getLaneChatOverview(businessId); }
    customerChatFeed(p) { return this.customer.getAuthenticatedChatFeed(p.userId); }
    chatStream() { return this.customer.chatEvents$.asObservable(); }
    getChatThread(p, id) { return this.customer.authorizeChatThread(id, p); }
    createChatThread(p, body) { return this.customer.createAuthenticatedChatThread(p, body); }
    async sendChatMessage(p, id, body) { const { thread } = await this.customer.authorizeChatThread(id, p); return this.customer.sendChatMessage(id, { ...body, businessId: thread.businessId, sender: p.businessId === thread.businessId && body.sender !== 'CUSTOMER' ? 'BUSINESS' : 'CUSTOMER' }); }
    uploadChatImage(body) { return (0, media_image_1.saveMediaImage)(body.image || '', 'chat').then(imageUrl => ({ imageUrl })); }
    async markChatThreadSeen(p, id, body) { const { thread } = await this.customer.authorizeChatThread(id, p); return this.customer.markChatThreadSeen(id, { businessId: thread.businessId, reader: p.businessId === thread.businessId && body.reader !== 'CUSTOMER' ? 'BUSINESS' : 'CUSTOMER' }); }
    createChatStatus(body) { return this.customer.createChatStatus(body); }
    deleteChatStatus(id, businessId) { return this.customer.deleteChatStatus(id, businessId); }
    runChatCampaign(body) { return this.customer.runChatCampaign(body); }
    loyaltyFrequency(p, query) { return this.customer.getLoyaltyFrequencyAnalytics(p.businessId, query.timeRange); }
    rewards(p) { return this.customer.getCustomerRewards(p.userId); }
    rewardsSummary(p, query) { return this.customer.rewardsSummary(p.userId, query); }
    pointsHistory(p, query) { return this.customer.pointsHistory(p.userId, query); }
    coupons(p, query = {}) { return this.customer.getCustomerCoupons(p.userId, query.businessId); }
    validateCoupon(dto) { return this.customer.validateCoupon(dto.businessId, dto.code, dto.subtotal); }
    claimCoupon(p, id) { return this.customer.claimCoupon(p.userId, id); }
    historySummary(p, query) { return this.customer.historySummary(p.userId, query); }
    digitalBills(p) { return this.customer.getCustomerDigitalBills(p.userId); }
    checkInHistory(p, query) { return this.customer.checkInHistory(p.userId, query); }
    loyaltyHistory(p, query) { return this.customer.loyaltyHistory(p.userId, query); }
    kiranaDirectory() {
        return this.customer.listKiranaDirectory();
    }
    kiranaProducts(businessId) {
        return this.customer.listKiranaProducts(businessId);
    }
    addKiranaProduct(dto) {
        return this.customer.addKiranaProduct(dto);
    }
    createKiranaOrder(dto) {
        return this.customer.createKiranaOrder(dto);
    }
    recordKiranaManualBill(dto) {
        return this.customer.recordKiranaManualBill(dto);
    }
    listKiranaOrders(businessId, phone, customerPhone) {
        return this.customer.listKiranaOrders(businessId, customerPhone || phone);
    }
    listKiranaCustomers(businessId) {
        return this.customer.listKiranaCustomers(businessId);
    }
    listKiranaSuppliers(businessId) {
        return this.customer.listKiranaSuppliers(businessId);
    }
    listKiranaLowStock(businessId) {
        return this.customer.listKiranaLowStock(businessId);
    }
    getKiranaOrder(id) {
        return this.customer.getKiranaOrderById(id);
    }
    createKiranaBill(id, dto) {
        return this.customer.createKiranaBill(id, dto?.businessId, dto);
    }
    notifications(phone, p) {
        if (p?.userId) {
            return this.customer.getCustomerNotifications(p.userId);
        }
        return this.customer.getNotifications(phone);
    }
    order(p, id) { return this.customer.order(p.userId, id); }
    markRead(p, id) { return this.customer.updateNotificationState(p.userId, 'read', id); }
    markAllRead(p) { return this.customer.updateNotificationState(p.userId, 'read-all'); }
    clearNotifications(p) { return this.customer.updateNotificationState(p.userId, 'clear'); }
    registerDevice(p, dto) { return this.customer.registerDevice(p.userId, dto); }
    generateReview(dto) { return this.customer.generateReview(dto); }
    trackSelection(_dto) { return { accepted: true }; }
    trackClick(_dto) { return { accepted: true }; }
};
exports.CustomerController = CustomerController;
__decorate([
    (0, common_1.Get)('dashboard'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "dashboard", null);
__decorate([
    (0, common_1.Get)('profile'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "profile", null);
__decorate([
    (0, common_1.Patch)('profile'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, customer_dto_1.UpdateCustomerProfileDto]),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "updateProfile", null);
__decorate([
    (0, common_1.Post)('profile/avatar'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "uploadAvatar", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('support'),
    (0, common_1.HttpCode)(common_1.HttpStatus.ACCEPTED),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [customer_dto_1.SupportMessageDto]),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "support", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('support/faqs'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "faqs", null);
__decorate([
    (0, common_1.Post)('change-password'),
    (0, common_1.HttpCode)(common_1.HttpStatus.NO_CONTENT),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, customer_dto_1.ChangeCustomerPasswordDto]),
    __metadata("design:returntype", Promise)
], CustomerController.prototype, "changePassword", null);
__decorate([
    (0, common_1.Delete)('account'),
    (0, common_1.HttpCode)(common_1.HttpStatus.NO_CONTENT),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], CustomerController.prototype, "deleteAccount", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('nearby-branches'),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [customer_dto_1.NearbyBranchesQueryDto]),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "nearby", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('place-profile'),
    __param(0, (0, common_1.Query)('businessId')),
    __param(1, (0, common_1.Query)('branchId')),
    __param(2, (0, current_principal_decorator_1.OptionalPrincipal)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "placeProfile", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('vibe'),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [customer_dto_1.VibeOverviewQueryDto]),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "vibe", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('vibe/reviews'),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, current_principal_decorator_1.OptionalPrincipal)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [customer_dto_1.SubmitVibeReviewDto, Object]),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "submitVibe", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('vibe/reviews/:id/reply'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "replyVibe", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('vibe/reviews/:id/report'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "reportVibe", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('chat'),
    __param(0, (0, common_1.Query)('businessId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "laneChat", null);
__decorate([
    (0, common_1.Get)('chat/feed'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "customerChatFeed", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Sse)('chat/stream'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", rxjs_1.Observable)
], CustomerController.prototype, "chatStream", null);
__decorate([
    (0, common_1.Get)('chat/threads/:id'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "getChatThread", null);
__decorate([
    (0, common_1.Post)('chat/threads'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "createChatThread", null);
__decorate([
    (0, common_1.Post)('chat/threads/:id/messages'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", Promise)
], CustomerController.prototype, "sendChatMessage", null);
__decorate([
    (0, common_1.Post)('chat/media'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "uploadChatImage", null);
__decorate([
    (0, common_1.Post)('chat/threads/:id/seen'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", Promise)
], CustomerController.prototype, "markChatThreadSeen", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('chat/statuses'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "createChatStatus", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Delete)('chat/statuses/:id'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Query)('businessId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "deleteChatStatus", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('chat/campaigns'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "runChatCampaign", null);
__decorate([
    (0, require_permission_decorator_1.RequirePermission)('reports:view'),
    (0, common_1.Get)('analytics/loyalty-frequency'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, customer_dto_1.LoyaltyFrequencyQueryDto]),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "loyaltyFrequency", null);
__decorate([
    (0, common_1.Get)('rewards'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "rewards", null);
__decorate([
    (0, common_1.Get)('rewards/summary'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, customer_dto_1.CustomerPageDto]),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "rewardsSummary", null);
__decorate([
    (0, common_1.Get)('points-history'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, customer_dto_1.CustomerPageDto]),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "pointsHistory", null);
__decorate([
    (0, common_1.Get)('coupons'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, customer_dto_1.CouponQueryDto]),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "coupons", null);
__decorate([
    (0, common_1.Post)('coupons/validate'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [customer_dto_1.ValidateCouponDto]),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "validateCoupon", null);
__decorate([
    (0, common_1.Post)('coupons/:id/claim'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "claimCoupon", null);
__decorate([
    (0, common_1.Get)('history/summary'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, customer_dto_1.CustomerPageDto]),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "historySummary", null);
__decorate([
    (0, common_1.Get)('digital-bills'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "digitalBills", null);
__decorate([
    (0, common_1.Get)('checkins/history'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, customer_dto_1.CustomerPageDto]),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "checkInHistory", null);
__decorate([
    (0, common_1.Get)('loyalty-history'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, customer_dto_1.CustomerPageDto]),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "loyaltyHistory", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('kirana/directory'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "kiranaDirectory", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('kirana/products'),
    __param(0, (0, common_1.Query)('businessId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "kiranaProducts", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('kirana/products'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "addKiranaProduct", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('kirana/orders'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "createKiranaOrder", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('kirana/manual-bill'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "recordKiranaManualBill", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('kirana/orders'),
    __param(0, (0, common_1.Query)('businessId')),
    __param(1, (0, common_1.Query)('phone')),
    __param(2, (0, common_1.Query)('customerPhone')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "listKiranaOrders", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('kirana/customers'),
    __param(0, (0, common_1.Query)('businessId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "listKiranaCustomers", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('kirana/suppliers'),
    __param(0, (0, common_1.Query)('businessId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "listKiranaSuppliers", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('kirana/low-stock'),
    __param(0, (0, common_1.Query)('businessId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "listKiranaLowStock", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('kirana/orders/:id'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "getKiranaOrder", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('kirana/orders/:id/create-bill'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "createKiranaBill", null);
__decorate([
    (0, common_1.Get)('notifications'),
    __param(0, (0, common_1.Query)('phone')),
    __param(1, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "notifications", null);
__decorate([
    (0, common_1.Get)('orders/:id'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "order", null);
__decorate([
    (0, common_1.Post)('notifications/:id/read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "markRead", null);
__decorate([
    (0, common_1.Post)('notifications/read-all'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "markAllRead", null);
__decorate([
    (0, common_1.Delete)('notifications'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "clearNotifications", null);
__decorate([
    (0, common_1.Post)('push-devices'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, customer_dto_1.RegisterPushDeviceDto]),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "registerDevice", null);
__decorate([
    (0, common_1.Post)('reviews/generate'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [customer_dto_1.GenerateReviewDto]),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "generateReview", null);
__decorate([
    (0, common_1.Post)('reviews/track-selection'),
    (0, common_1.HttpCode)(common_1.HttpStatus.ACCEPTED),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [customer_dto_1.TrackReviewDto]),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "trackSelection", null);
__decorate([
    (0, common_1.Post)('reviews/track-click'),
    (0, common_1.HttpCode)(common_1.HttpStatus.ACCEPTED),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [customer_dto_1.TrackReviewDto]),
    __metadata("design:returntype", void 0)
], CustomerController.prototype, "trackClick", null);
exports.CustomerController = CustomerController = __decorate([
    (0, swagger_1.ApiTags)('customer'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('customer'),
    __metadata("design:paramtypes", [customer_service_1.CustomerService])
], CustomerController);
let CustomerCheckInController = class CustomerCheckInController {
    customer;
    constructor(customer) {
        this.customer = customer;
    }
    submit(p, dto) { return this.customer.checkIn(p.userId, dto); }
};
exports.CustomerCheckInController = CustomerCheckInController;
__decorate([
    (0, common_1.Post)(),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, customer_dto_1.SubmitCheckInDto]),
    __metadata("design:returntype", void 0)
], CustomerCheckInController.prototype, "submit", null);
exports.CustomerCheckInController = CustomerCheckInController = __decorate([
    (0, swagger_1.ApiTags)('customer-checkins'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('checkins'),
    __metadata("design:paramtypes", [customer_service_1.CustomerService])
], CustomerCheckInController);
//# sourceMappingURL=customer.controller.js.map