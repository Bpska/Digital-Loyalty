import { Body, Controller, Get, Headers, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiTags } from '@nestjs/swagger';
import { CurrentPrincipal } from '../../common/auth/current-principal.decorator';
import { Public } from '../../common/auth/public.decorator';
import { RequirePermission } from '../../common/auth/require-permission.decorator';
import type { AuthPrincipal } from '../../common/http/request-context';
import { CreateHotelQuoteDto, CreatePromotionDto, CreateTaxSlabDto, PublicBookHotelDto, VerifyHotelQuoteDto } from './dto/hotel-pricing.dto';
import { PublicHourlyAvailabilityDto } from './dto/hotel-booking.dto';
import { HotelBookingService } from './hotel-booking.service';
import { HotelPricingService } from './hotel-pricing.service';

@ApiTags('public-hotels') @Controller('public/hotels')
export class PublicHotelPricingController {
  constructor(private readonly pricing: HotelPricingService) {}
  @Public() @Get('offers') offers(){return this.pricing.publicOffers();}
  @Public() @Get('flagships') flagships(){return this.pricing.publicFlagships();}
  @Public() @Get('properties') properties(){return this.pricing.publicProperties();}
  @Public() @Get('properties/:id/rooms') propertyRooms(@Param('id') id:string, @Query('branchId') branchId?: string){return this.pricing.publicPropertyRooms(id, branchId);}
  @Public() @Get('properties/:id') property(@Param('id') id:string){return this.pricing.publicProperty(id);}
  @Public() @Post(':propertyId/quotes') quote(@Param('propertyId',ParseUUIDPipe) propertyId:string,@Body() dto:CreateHotelQuoteDto){return this.pricing.quote(propertyId,dto);}
  @Public() @Post('quotes/:quoteId/verify') verify(@Param('quoteId',ParseUUIDPipe) quoteId:string,@Body() dto:VerifyHotelQuoteDto){return this.pricing.verify(quoteId,dto.signature);}
  @Public() @Post(':propertyId/book') book(@Param('propertyId') propertyId:string,@Headers('idempotency-key') key:string | undefined,@Body() dto:PublicBookHotelDto){return this.pricing.publicBook(propertyId,key,dto);}
}

@ApiTags('business-hotel-pricing') @ApiBearerAuth() @Controller('business/hotel/properties/:propertyId/pricing')
export class BusinessHotelPricingController {
  constructor(private readonly pricing: HotelPricingService, private readonly bookings: HotelBookingService) {}
  @Get() @RequirePermission('catalogue:read') list(@CurrentPrincipal() p:AuthPrincipal,@Param('propertyId',ParseUUIDPipe) propertyId:string){return this.pricing.configuration(p.businessId!,propertyId);}
  @Get('preview-hourly-availability') @RequirePermission('catalogue:read')
  previewHourly(@CurrentPrincipal() p: AuthPrincipal, @Param('propertyId', ParseUUIDPipe) propertyId: string, @Query() query: PublicHourlyAvailabilityDto) {
    return this.bookings.businessHourlyAvailability(p.businessId!, propertyId, query.roomTypeId, query.checkIn, undefined, 1, 0, query.roomCount);
  }
  @Post('preview-quote') @RequirePermission('catalogue:read')
  previewQuote(@CurrentPrincipal() p: AuthPrincipal, @Param('propertyId', ParseUUIDPipe) propertyId: string, @Body() dto: CreateHotelQuoteDto) {
    return this.pricing.quote(propertyId, dto, undefined, p.businessId!, false);
  }
  @Post('promotions') @RequirePermission('catalogue:manage') @ApiHeader({name:'Idempotency-Key',required:true}) promotion(@CurrentPrincipal() p:AuthPrincipal,@Headers('idempotency-key') key:string,@Param('propertyId',ParseUUIDPipe) propertyId:string,@Body() dto:CreatePromotionDto){return this.pricing.createPromotion(p.businessId!,p.userId,key,propertyId,dto);}
  @Post('tax-slabs') @RequirePermission('settings:manage') @ApiHeader({name:'Idempotency-Key',required:true}) tax(@CurrentPrincipal() p:AuthPrincipal,@Headers('idempotency-key') key:string,@Param('propertyId',ParseUUIDPipe) propertyId:string,@Body() dto:CreateTaxSlabDto){return this.pricing.createTaxSlab(p.businessId!,p.userId,key,propertyId,dto);}
}
