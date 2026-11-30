"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.HotelModule = void 0;
const common_1 = require("@nestjs/common");
const hotel_controller_1 = require("./hotel.controller");
const hotel_service_1 = require("./hotel.service");
const hotel_ari_controller_1 = require("./hotel-ari.controller");
const hotel_ari_service_1 = require("./hotel-ari.service");
const hotel_ari_generator_1 = require("./hotel-ari.generator");
const hotel_pricing_controller_1 = require("./hotel-pricing.controller");
const hotel_pricing_service_1 = require("./hotel-pricing.service");
const hotel_booking_controller_1 = require("./hotel-booking.controller");
const hotel_booking_service_1 = require("./hotel-booking.service");
const hotel_payment_controller_1 = require("./hotel-payment.controller");
const hotel_payment_service_1 = require("./hotel-payment.service");
const razorpay_client_1 = require("./payments/razorpay.client");
const hotel_operations_controller_1 = require("./hotel-operations.controller");
const hotel_operations_service_1 = require("./hotel-operations.service");
const hotel_extranet_controller_1 = require("./hotel-extranet.controller");
const hotel_extranet_service_1 = require("./hotel-extranet.service");
let HotelModule = class HotelModule {
};
exports.HotelModule = HotelModule;
exports.HotelModule = HotelModule = __decorate([
    (0, common_1.Module)({
        controllers: [
            hotel_controller_1.HotelController,
            hotel_ari_controller_1.HotelAriController,
            hotel_pricing_controller_1.PublicHotelPricingController,
            hotel_pricing_controller_1.BusinessHotelPricingController,
            hotel_booking_controller_1.CustomerHotelBookingController,
            hotel_booking_controller_1.BusinessHotelBookingController,
            hotel_payment_controller_1.CustomerHotelPaymentController,
            hotel_payment_controller_1.HotelPaymentWebhookController,
            hotel_payment_controller_1.BusinessHotelPaymentController,
            hotel_operations_controller_1.HotelOperationsController,
            hotel_extranet_controller_1.HotelExtranetController,
        ],
        providers: [
            hotel_service_1.HotelService,
            hotel_ari_service_1.HotelAriService,
            hotel_ari_generator_1.HotelAriGenerator,
            hotel_pricing_service_1.HotelPricingService,
            hotel_booking_service_1.HotelBookingService,
            hotel_payment_service_1.HotelPaymentService,
            razorpay_client_1.RazorpayClient,
            hotel_operations_service_1.HotelOperationsService,
            hotel_extranet_service_1.HotelExtranetService,
        ],
    })
], HotelModule);
//# sourceMappingURL=hotel.module.js.map