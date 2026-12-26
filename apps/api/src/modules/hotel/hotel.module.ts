import { Module } from '@nestjs/common';
import { HotelPrivateMediaController } from './hotel-private-media.controller';
import { HotelPublicMediaController } from './hotel-public-media.controller';
import { HotelPrivateMediaService } from './hotel-private-media.service';
import { HotelController } from './hotel.controller';
import { HotelService } from './hotel.service';
import { HotelAriController } from './hotel-ari.controller';
import { HotelAriService } from './hotel-ari.service';
import { HotelAriGenerator } from './hotel-ari.generator';
import { BusinessHotelPricingController, PublicHotelPricingController } from './hotel-pricing.controller';
import { HotelPricingService } from './hotel-pricing.service';
import { BusinessHotelBookingController, CustomerHotelBookingController, PublicHotelAvailabilityController } from './hotel-booking.controller';
import { HotelBookingService } from './hotel-booking.service';
import { BusinessHotelPaymentController, CustomerHotelPaymentController, HotelPaymentWebhookController } from './hotel-payment.controller';
import { HotelPaymentService } from './hotel-payment.service';
import { RazorpayClient } from './payments/razorpay.client';
import { HotelOperationsController } from './hotel-operations.controller';
import { HotelOperationsService } from './hotel-operations.service';
import { HotelExtranetController } from './hotel-extranet.controller';
import { HotelExtranetService } from './hotel-extranet.service';
import { VipPassModule } from '../vip-pass/vip-pass.module';

@Module({
  imports: [VipPassModule],
  controllers: [
    HotelPrivateMediaController,
    HotelPublicMediaController,
    HotelController,
    HotelAriController,
    PublicHotelPricingController,
    PublicHotelAvailabilityController,
    BusinessHotelPricingController,
    CustomerHotelBookingController,
    BusinessHotelBookingController,
    CustomerHotelPaymentController,
    HotelPaymentWebhookController,
    BusinessHotelPaymentController,
    HotelOperationsController,
    HotelExtranetController,
  ],
  providers: [
    HotelPrivateMediaService,
    HotelService,
    HotelAriService,
    HotelAriGenerator,
    HotelPricingService,
    HotelBookingService,
    HotelPaymentService,
    RazorpayClient,
    HotelOperationsService,
    HotelExtranetService,
  ],
})
export class HotelModule {}
