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
exports.BusinessHotelPricingController = exports.PublicHotelPricingController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const current_principal_decorator_1 = require("../../common/auth/current-principal.decorator");
const public_decorator_1 = require("../../common/auth/public.decorator");
const require_permission_decorator_1 = require("../../common/auth/require-permission.decorator");
const hotel_pricing_dto_1 = require("./dto/hotel-pricing.dto");
const hotel_pricing_service_1 = require("./hotel-pricing.service");
let PublicHotelPricingController = class PublicHotelPricingController {
    pricing;
    constructor(pricing) {
        this.pricing = pricing;
    }
    offers() { return this.pricing.publicOffers(); }
    flagships() { return this.pricing.publicFlagships(); }
    properties() { return this.pricing.publicProperties(); }
    propertyRooms(id) { return this.pricing.publicPropertyRooms(id); }
    property(id) { return this.pricing.publicProperty(id); }
    quote(propertyId, dto) { return this.pricing.quote(propertyId, dto); }
    verify(quoteId, dto) { return this.pricing.verify(quoteId, dto.signature); }
    book(propertyId, key, dto) { return this.pricing.publicBook(propertyId, key, dto); }
};
exports.PublicHotelPricingController = PublicHotelPricingController;
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('offers'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], PublicHotelPricingController.prototype, "offers", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('flagships'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], PublicHotelPricingController.prototype, "flagships", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('properties'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], PublicHotelPricingController.prototype, "properties", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('properties/:id/rooms'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], PublicHotelPricingController.prototype, "propertyRooms", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('properties/:id'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], PublicHotelPricingController.prototype, "property", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)(':propertyId/quotes'),
    __param(0, (0, common_1.Param)('propertyId', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, hotel_pricing_dto_1.CreateHotelQuoteDto]),
    __metadata("design:returntype", void 0)
], PublicHotelPricingController.prototype, "quote", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('quotes/:quoteId/verify'),
    __param(0, (0, common_1.Param)('quoteId', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, hotel_pricing_dto_1.VerifyHotelQuoteDto]),
    __metadata("design:returntype", void 0)
], PublicHotelPricingController.prototype, "verify", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)(':propertyId/book'),
    __param(0, (0, common_1.Param)('propertyId')),
    __param(1, (0, common_1.Headers)('idempotency-key')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, hotel_pricing_dto_1.PublicBookHotelDto]),
    __metadata("design:returntype", void 0)
], PublicHotelPricingController.prototype, "book", null);
exports.PublicHotelPricingController = PublicHotelPricingController = __decorate([
    (0, swagger_1.ApiTags)('public-hotels'),
    (0, common_1.Controller)('public/hotels'),
    __metadata("design:paramtypes", [hotel_pricing_service_1.HotelPricingService])
], PublicHotelPricingController);
let BusinessHotelPricingController = class BusinessHotelPricingController {
    pricing;
    constructor(pricing) {
        this.pricing = pricing;
    }
    list(p, propertyId) { return this.pricing.configuration(p.businessId, propertyId); }
    promotion(p, key, propertyId, dto) { return this.pricing.createPromotion(p.businessId, p.userId, key, propertyId, dto); }
    tax(p, key, propertyId, dto) { return this.pricing.createTaxSlab(p.businessId, p.userId, key, propertyId, dto); }
};
exports.BusinessHotelPricingController = BusinessHotelPricingController;
__decorate([
    (0, common_1.Get)(),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('propertyId', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], BusinessHotelPricingController.prototype, "list", null);
__decorate([
    (0, common_1.Post)('promotions'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:manage'),
    (0, swagger_1.ApiHeader)({ name: 'Idempotency-Key', required: true }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Headers)('idempotency-key')),
    __param(2, (0, common_1.Param)('propertyId', common_1.ParseUUIDPipe)),
    __param(3, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, hotel_pricing_dto_1.CreatePromotionDto]),
    __metadata("design:returntype", void 0)
], BusinessHotelPricingController.prototype, "promotion", null);
__decorate([
    (0, common_1.Post)('tax-slabs'),
    (0, require_permission_decorator_1.RequirePermission)('settings:manage'),
    (0, swagger_1.ApiHeader)({ name: 'Idempotency-Key', required: true }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Headers)('idempotency-key')),
    __param(2, (0, common_1.Param)('propertyId', common_1.ParseUUIDPipe)),
    __param(3, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, hotel_pricing_dto_1.CreateTaxSlabDto]),
    __metadata("design:returntype", void 0)
], BusinessHotelPricingController.prototype, "tax", null);
exports.BusinessHotelPricingController = BusinessHotelPricingController = __decorate([
    (0, swagger_1.ApiTags)('business-hotel-pricing'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('business/hotel/properties/:propertyId/pricing'),
    __metadata("design:paramtypes", [hotel_pricing_service_1.HotelPricingService])
], BusinessHotelPricingController);
//# sourceMappingURL=hotel-pricing.controller.js.map