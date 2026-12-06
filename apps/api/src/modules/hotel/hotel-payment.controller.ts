import { Body, Controller, Get, Headers, HttpStatus, Param, ParseUUIDPipe, Post, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiTags } from '@nestjs/swagger';
import type { FastifyRequest } from 'fastify';
import { CurrentPrincipal } from '../../common/auth/current-principal.decorator';
import { Public } from '../../common/auth/public.decorator';
import { RequirePermission } from '../../common/auth/require-permission.decorator';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';
import type { AuthPrincipal } from '../../common/http/request-context';
import { CancelHotelBookingDto,VerifyHotelPaymentDto } from './dto/hotel-payment.dto';
import { HotelPaymentService } from './hotel-payment.service';

@ApiTags('customer-hotel-payments') @ApiBearerAuth() @Controller('customer/hotel/bookings/:bookingId')
export class CustomerHotelPaymentController{constructor(private readonly payments:HotelPaymentService){}
 @Post('payment-order') @ApiHeader({name:'Idempotency-Key',required:true}) order(@CurrentPrincipal() p:AuthPrincipal,@Headers('idempotency-key') key:string,@Param('bookingId',ParseUUIDPipe) bookingId:string){return this.payments.createOrder(p.userId,key,bookingId)}
 @Post('payment-verify') verify(@CurrentPrincipal() p:AuthPrincipal,@Param('bookingId',ParseUUIDPipe) bookingId:string,@Body() dto:VerifyHotelPaymentDto){return this.payments.verifyCheckout(p.userId,bookingId,dto)}
 @Get('payments') list(@CurrentPrincipal() p:AuthPrincipal,@Param('bookingId',ParseUUIDPipe) bookingId:string){return this.payments.customerPayments(p.userId,bookingId)}
 @Post('cancel') @ApiHeader({name:'Idempotency-Key',required:true}) cancel(@CurrentPrincipal() p:AuthPrincipal,@Headers('idempotency-key') key:string,@Param('bookingId',ParseUUIDPipe) bookingId:string,@Body() dto:CancelHotelBookingDto){return this.payments.cancel(p.userId,key,bookingId,dto)}
}

@ApiTags('hotel-payment-webhooks') @Controller('payments/razorpay')
export class HotelPaymentWebhookController {
  constructor(private readonly payments: HotelPaymentService) {}

  @Public()
  @Post('webhook')
  webhook(
    @Req() request: FastifyRequest & { rawBody?: Buffer | string },
    @Headers('x-razorpay-signature') signature?: string,
    @Headers('x-razorpay-event-id') eventId?: string,
  ) {
    if (!signature) {
      throw new DomainException(ErrorCode.PAYMENT_SIGNATURE_INVALID, 'Missing webhook signature', HttpStatus.BAD_REQUEST);
    }
    const rawBuffer = Buffer.isBuffer(request.rawBody)
      ? request.rawBody
      : typeof request.rawBody === 'string'
      ? Buffer.from(request.rawBody, 'utf8')
      : null;
    if (!rawBuffer) {
      throw new DomainException(ErrorCode.PAYMENT_SIGNATURE_INVALID, 'Raw webhook body required', HttpStatus.BAD_REQUEST);
    }
    return this.payments.webhook(rawBuffer, signature, eventId, request.body as never);
  }
}

@ApiTags('business-hotel-payments') @ApiBearerAuth() @Controller('business/hotel/payments')
export class BusinessHotelPaymentController{constructor(private readonly payments:HotelPaymentService){} @Get() @RequirePermission('billing:read') list(@CurrentPrincipal() p:AuthPrincipal,@Query('status') status?:string){return this.payments.businessPayments(p.businessId!,status)}}
