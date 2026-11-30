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
exports.BusinessHotelPaymentController = exports.HotelPaymentWebhookController = exports.CustomerHotelPaymentController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const current_principal_decorator_1 = require("../../common/auth/current-principal.decorator");
const public_decorator_1 = require("../../common/auth/public.decorator");
const require_permission_decorator_1 = require("../../common/auth/require-permission.decorator");
const domain_exception_1 = require("../../common/errors/domain.exception");
const error_codes_1 = require("../../common/errors/error-codes");
const hotel_payment_dto_1 = require("./dto/hotel-payment.dto");
const hotel_payment_service_1 = require("./hotel-payment.service");
let CustomerHotelPaymentController = class CustomerHotelPaymentController {
    payments;
    constructor(payments) {
        this.payments = payments;
    }
    order(p, key, bookingId) { return this.payments.createOrder(p.userId, key, bookingId); }
    verify(p, bookingId, dto) { return this.payments.verifyCheckout(p.userId, bookingId, dto); }
    list(p, bookingId) { return this.payments.customerPayments(p.userId, bookingId); }
    cancel(p, key, bookingId, dto) { return this.payments.cancel(p.userId, key, bookingId, dto); }
};
exports.CustomerHotelPaymentController = CustomerHotelPaymentController;
__decorate([
    (0, common_1.Post)('payment-order'),
    (0, swagger_1.ApiHeader)({ name: 'Idempotency-Key', required: true }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Headers)('idempotency-key')),
    __param(2, (0, common_1.Param)('bookingId', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String]),
    __metadata("design:returntype", void 0)
], CustomerHotelPaymentController.prototype, "order", null);
__decorate([
    (0, common_1.Post)('payment-verify'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('bookingId', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, hotel_payment_dto_1.VerifyHotelPaymentDto]),
    __metadata("design:returntype", void 0)
], CustomerHotelPaymentController.prototype, "verify", null);
__decorate([
    (0, common_1.Get)('payments'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Param)('bookingId', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], CustomerHotelPaymentController.prototype, "list", null);
__decorate([
    (0, common_1.Post)('cancel'),
    (0, swagger_1.ApiHeader)({ name: 'Idempotency-Key', required: true }),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Headers)('idempotency-key')),
    __param(2, (0, common_1.Param)('bookingId', common_1.ParseUUIDPipe)),
    __param(3, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, hotel_payment_dto_1.CancelHotelBookingDto]),
    __metadata("design:returntype", void 0)
], CustomerHotelPaymentController.prototype, "cancel", null);
exports.CustomerHotelPaymentController = CustomerHotelPaymentController = __decorate([
    (0, swagger_1.ApiTags)('customer-hotel-payments'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('customer/hotel/bookings/:bookingId'),
    __metadata("design:paramtypes", [hotel_payment_service_1.HotelPaymentService])
], CustomerHotelPaymentController);
let HotelPaymentWebhookController = class HotelPaymentWebhookController {
    payments;
    constructor(payments) {
        this.payments = payments;
    }
    webhook(request, signature, eventId) {
        if (!signature) {
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.PAYMENT_SIGNATURE_INVALID, 'Missing webhook signature', common_1.HttpStatus.BAD_REQUEST);
        }
        const rawBuffer = Buffer.isBuffer(request.rawBody)
            ? request.rawBody
            : typeof request.rawBody === 'string'
                ? Buffer.from(request.rawBody, 'utf8')
                : Buffer.from(JSON.stringify(request.body));
        return this.payments.webhook(rawBuffer, signature, eventId, request.body);
    }
};
exports.HotelPaymentWebhookController = HotelPaymentWebhookController;
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('webhook'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Headers)('x-razorpay-signature')),
    __param(2, (0, common_1.Headers)('x-razorpay-event-id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String]),
    __metadata("design:returntype", void 0)
], HotelPaymentWebhookController.prototype, "webhook", null);
exports.HotelPaymentWebhookController = HotelPaymentWebhookController = __decorate([
    (0, swagger_1.ApiTags)('hotel-payment-webhooks'),
    (0, common_1.Controller)('payments/razorpay'),
    __metadata("design:paramtypes", [hotel_payment_service_1.HotelPaymentService])
], HotelPaymentWebhookController);
let BusinessHotelPaymentController = class BusinessHotelPaymentController {
    payments;
    constructor(payments) {
        this.payments = payments;
    }
    list(p, status) { return this.payments.businessPayments(p.businessId, status); }
};
exports.BusinessHotelPaymentController = BusinessHotelPaymentController;
__decorate([
    (0, common_1.Get)(),
    (0, require_permission_decorator_1.RequirePermission)('billing:read'),
    __param(0, (0, current_principal_decorator_1.CurrentPrincipal)()),
    __param(1, (0, common_1.Query)('status')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], BusinessHotelPaymentController.prototype, "list", null);
exports.BusinessHotelPaymentController = BusinessHotelPaymentController = __decorate([
    (0, swagger_1.ApiTags)('business-hotel-payments'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('business/hotel/payments'),
    __metadata("design:paramtypes", [hotel_payment_service_1.HotelPaymentService])
], BusinessHotelPaymentController);
//# sourceMappingURL=hotel-payment.controller.js.map