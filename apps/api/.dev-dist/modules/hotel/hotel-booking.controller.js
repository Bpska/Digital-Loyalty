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
exports.BusinessHotelBookingController = exports.CustomerHotelBookingController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const current_principal_decorator_1 = require("../../common/auth/current-principal.decorator");
const require_permission_decorator_1 = require("../../common/auth/require-permission.decorator");
const hotel_booking_dto_1 = require("./dto/hotel-booking.dto");
const hotel_booking_service_1 = require("./hotel-booking.service");
let CustomerHotelBookingController = class CustomerHotelBookingController {
    service;
    constructor(service) {
        this.service = service;
    }
    hold(p, key, dto) { return this.service.createHold(p.userId, key, dto); }
    confirm(p, key, id, dto) { return this.service.confirm(p.userId, key, id, dto); }
    list(p) { return this.service.customerBookings(p.userId); }
    get(p, id) { return this.service.customerBooking(p.userId, id); }
};
exports.CustomerHotelBookingController = CustomerHotelBookingController;
__decorate([
    (0, common_1.Post)('holds'),
    (0, swagger_1.ApiHeader)({ name: 'Idempotency-Key', required: true }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Headers)('idempotency-key')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, hotel_booking_dto_1.CreateHotelHoldDto]),
    __metadata("design:returntype", void 0)
], CustomerHotelBookingController.prototype, "hold", null);
__decorate([
    (0, common_1.Post)('holds/:id/confirm'),
    (0, swagger_1.ApiHeader)({ name: 'Idempotency-Key', required: true }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Headers)('idempotency-key')),
    __param(2, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(3, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, hotel_booking_dto_1.ConfirmHotelBookingDto]),
    __metadata("design:returntype", void 0)
], CustomerHotelBookingController.prototype, "confirm", null);
__decorate([
    (0, common_1.Get)('bookings'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], CustomerHotelBookingController.prototype, "list", null);
__decorate([
    (0, common_1.Get)('bookings/:id'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], CustomerHotelBookingController.prototype, "get", null);
exports.CustomerHotelBookingController = CustomerHotelBookingController = __decorate([
    (0, swagger_1.ApiTags)('customer-hotel-bookings'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('customer/hotel'),
    __metadata("design:paramtypes", [hotel_booking_service_1.HotelBookingService])
], CustomerHotelBookingController);
let BusinessHotelBookingController = class BusinessHotelBookingController {
    service;
    constructor(service) {
        this.service = service;
    }
    list(p, propertyId, status) { return this.service.businessBookings(p.businessId, propertyId, status); }
    get(p, id) { return this.service.businessBooking(p.businessId, id); }
    create(p, key, dto) { return this.service.createBusinessBooking(p.businessId, p.userId, key || `bk-pos-${Date.now()}`, dto); }
    status(p, key, id, dto) { return this.service.changeStatus(p.businessId, p.userId, key, id, dto); }
};
exports.BusinessHotelBookingController = BusinessHotelBookingController;
__decorate([
    (0, common_1.Get)(),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)('propertyId')),
    __param(2, (0, common_1.Query)('status')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String]),
    __metadata("design:returntype", void 0)
], BusinessHotelBookingController.prototype, "list", null);
__decorate([
    (0, common_1.Get)(':id'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:manage'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], BusinessHotelBookingController.prototype, "get", null);
__decorate([
    (0, common_1.Post)(),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:manage'),
    (0, swagger_1.ApiHeader)({ name: 'Idempotency-Key', required: false }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Headers)('idempotency-key')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, hotel_booking_dto_1.CreateBusinessHotelBookingDto]),
    __metadata("design:returntype", void 0)
], BusinessHotelBookingController.prototype, "create", null);
__decorate([
    (0, common_1.Patch)(':id/status'),
    (0, require_permission_decorator_1.RequirePermission)('catalogue:manage'),
    (0, swagger_1.ApiHeader)({ name: 'Idempotency-Key', required: true }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Headers)('idempotency-key')),
    __param(2, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(3, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, hotel_booking_dto_1.UpdateHotelBookingStatusDto]),
    __metadata("design:returntype", void 0)
], BusinessHotelBookingController.prototype, "status", null);
exports.BusinessHotelBookingController = BusinessHotelBookingController = __decorate([
    (0, swagger_1.ApiTags)('business-hotel-bookings'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('business/hotel/bookings'),
    __metadata("design:paramtypes", [hotel_booking_service_1.HotelBookingService])
], BusinessHotelBookingController);
//# sourceMappingURL=hotel-booking.controller.js.map