import { Body,Controller,Get,Headers,Param,ParseUUIDPipe,Patch,Post,Query } from '@nestjs/common';
import { ApiBearerAuth,ApiHeader,ApiTags } from '@nestjs/swagger';
import { CurrentPrincipal } from '../../common/auth/current-principal.decorator';
import { Public } from '../../common/auth/public.decorator';
import { RequirePermission } from '../../common/auth/require-permission.decorator';
import type { AuthPrincipal } from '../../common/http/request-context';
import { BusinessHourlyAvailabilityDto,PublicHourlyAvailabilityDto,HotelExtensionQuoteDto,ExtendHotelBookingDto,ConfirmHotelBookingDto,CreateHotelHoldDto,UpdateHotelBookingStatusDto,CreateBusinessHotelBookingDto,UpdateHotelBookingGuestDto } from './dto/hotel-booking.dto';
import { HotelBookingService } from './hotel-booking.service';

@ApiTags('public-hotels') @Controller('public/hotels')
export class PublicHotelAvailabilityController {
 constructor(private readonly service: HotelBookingService) {}
 @Public() @Get(':propertyId/hourly-availability')
 hourly(@Param('propertyId', ParseUUIDPipe) propertyId: string, @Query() query: PublicHourlyAvailabilityDto) {
   return this.service.publicHourlyAvailability(propertyId, query.roomTypeId, query.checkIn, query.roomCount, query.packHours);
 }
}

@ApiTags('customer-hotel-bookings') @ApiBearerAuth() @Controller('customer/hotel')
export class CustomerHotelBookingController { constructor(private readonly service:HotelBookingService){}
 @Post('holds') @ApiHeader({name:'Idempotency-Key',required:true}) hold(@CurrentPrincipal() p:AuthPrincipal,@Headers('idempotency-key') key:string,@Body() dto:CreateHotelHoldDto){return this.service.createHold(p.userId,key,dto)}
 @Post('holds/:id/confirm') @ApiHeader({name:'Idempotency-Key',required:true}) confirm(@CurrentPrincipal() p:AuthPrincipal,@Headers('idempotency-key') key:string,@Param('id',ParseUUIDPipe) id:string,@Body() dto:ConfirmHotelBookingDto){return this.service.confirm(p.userId,key,id,dto)}
 @Get('bookings') list(@CurrentPrincipal() p:AuthPrincipal){return this.service.customerBookings(p.userId)}
 @Get('bookings/:id') get(@CurrentPrincipal() p:AuthPrincipal,@Param('id',ParseUUIDPipe) id:string){return this.service.customerBooking(p.userId,id)}
}

@ApiTags('business-hotel-bookings') @ApiBearerAuth() @Controller('business/hotel/bookings')
export class BusinessHotelBookingController { constructor(private readonly service:HotelBookingService){}
 @Get() @RequirePermission('catalogue:manage') list(@CurrentPrincipal() p:AuthPrincipal,@Query('propertyId') propertyId?:string,@Query('status') status?:string){return this.service.businessBookings(p.businessId!,propertyId,status)}
 @Get('hourly-availability') @RequirePermission('catalogue:manage') hourly(@CurrentPrincipal() p:AuthPrincipal,@Query() query:BusinessHourlyAvailabilityDto){return this.service.businessHourlyAvailability(p.businessId!,query.propertyId,query.roomTypeId,query.checkIn,query.checkInTime,query.adults,query.children,query.roomCount,query.packHours)}
 @Get(':id') @RequirePermission('catalogue:manage') get(@CurrentPrincipal() p:AuthPrincipal,@Param('id',ParseUUIDPipe) id:string){return this.service.businessBooking(p.businessId!,id)}
 @Post() @RequirePermission('catalogue:manage') @ApiHeader({name:'Idempotency-Key',required:false}) create(@CurrentPrincipal() p:AuthPrincipal,@Headers('idempotency-key') key:string,@Body() dto:CreateBusinessHotelBookingDto){return this.service.createBusinessBooking(p.businessId!,p.userId,key||`bk-pos-${Date.now()}`,dto)}
 @Post(':id/extension-quote') @RequirePermission('catalogue:manage') extensionQuote(@CurrentPrincipal() p:AuthPrincipal,@Param('id',ParseUUIDPipe) id:string,@Body() dto:HotelExtensionQuoteDto){return this.service.extensionQuote(p.businessId!,id,dto.checkOut)}
 @Post(':id/extend') @RequirePermission('catalogue:manage') @ApiHeader({name:'Idempotency-Key',required:true}) extend(@CurrentPrincipal() p:AuthPrincipal,@Headers('idempotency-key') key:string,@Param('id',ParseUUIDPipe) id:string,@Body() dto:ExtendHotelBookingDto){return this.service.extendStay(p.businessId!,p.userId,key,id,dto)}
 @Patch(':id/status') @RequirePermission('catalogue:manage') @ApiHeader({name:'Idempotency-Key',required:true}) status(@CurrentPrincipal() p:AuthPrincipal,@Headers('idempotency-key') key:string,@Param('id',ParseUUIDPipe) id:string,@Body() dto:UpdateHotelBookingStatusDto){return this.service.changeStatus(p.businessId!,p.userId,key,id,dto)}
 @Patch(':id/guest') @RequirePermission('catalogue:manage') @ApiHeader({ name: 'Idempotency-Key', required: true })
 updateGuest(@CurrentPrincipal() p: AuthPrincipal, @Headers('idempotency-key') key: string, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateHotelBookingGuestDto) {
   return this.service.updateGuest(p.businessId!, p.userId, key, id, dto);
 }
}
