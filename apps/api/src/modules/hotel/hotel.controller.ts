import { CopyHotelRoomDto, SaveHotelCategorySetupDto, SaveHotelRoomSetupDto } from './dto/room-setup.dto';
import { Body, Controller, Delete, Get, Headers, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiTags } from '@nestjs/swagger';
import { CurrentPrincipal } from '../../common/auth/current-principal.decorator';
import { RequirePack } from '../../common/auth/require-pack.decorator';
import { RequirePermission } from '../../common/auth/require-permission.decorator';
import type { AuthPrincipal } from '../../common/http/request-context';
import { CreatePolicyDto, CreatePropertyDto, CreateRatePlanDto, CreateRoomDto, CreateRoomTypeDto, SetAmenitiesDto, UpdatePropertyDto, UpdateRatePlanDto, UpdateRoomDto, UpdateRoomTypeDto } from './dto/hotel.dto';
import { HotelService } from './hotel.service';

@ApiTags('business-hotel')
@ApiBearerAuth()
@RequirePack('HOTEL')
@Controller('business/hotel')
export class HotelController {
  constructor(private readonly hotel: HotelService) {}
  @Get('properties/:id/rate-plans')
  @RequirePermission('catalogue:read')
  ratePlans(@CurrentPrincipal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string) {
    return this.hotel.listRatePlans(p.businessId!, id);
  }
  @Get('amenities') @RequirePack() @RequirePermission('catalogue:read') amenities(@CurrentPrincipal() p: AuthPrincipal) { return this.hotel.amenities(p.businessId!); }
  @Get('properties') @RequirePermission('catalogue:read') list(@CurrentPrincipal() p: AuthPrincipal) { return this.hotel.list(p.businessId!); }
  @Get('properties/:id') @RequirePermission('catalogue:read') get(@CurrentPrincipal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string) { return this.hotel.get(p.businessId!, id); }
  @Post('properties') @RequirePack() @RequirePermission('settings:manage') @ApiHeader({ name: 'Idempotency-Key', required: true }) create(@CurrentPrincipal() p: AuthPrincipal, @Headers('idempotency-key') key: string, @Body() dto: CreatePropertyDto) { return this.hotel.createProperty(p.businessId!, p.userId, key, dto); }
  @Patch('properties/:id') @RequirePermission('settings:manage') @ApiHeader({ name: 'Idempotency-Key', required: true }) update(@CurrentPrincipal() p: AuthPrincipal, @Headers('idempotency-key') key: string, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdatePropertyDto) { return this.hotel.updateProperty(p.businessId!, p.userId, key, id, dto); }
  @Post('properties/:id/amenities') @RequirePermission('settings:manage') @ApiHeader({ name: 'Idempotency-Key', required: true }) setAmenities(@CurrentPrincipal() p: AuthPrincipal, @Headers('idempotency-key') key: string, @Param('id', ParseUUIDPipe) id: string, @Body() dto: SetAmenitiesDto) { return this.hotel.setAmenities(p.businessId!, p.userId, key, id, dto); }
  @Post('properties/:id/policies') @RequirePermission('settings:manage') @ApiHeader({ name: 'Idempotency-Key', required: true }) policy(@CurrentPrincipal() p: AuthPrincipal, @Headers('idempotency-key') key: string, @Param('id', ParseUUIDPipe) id: string, @Body() dto: CreatePolicyDto) { return this.hotel.createPolicy(p.businessId!, p.userId, key, id, dto); }
  @Post('properties/:id/room-types') @RequirePermission('catalogue:manage') @ApiHeader({ name: 'Idempotency-Key', required: false }) roomType(@CurrentPrincipal() p: AuthPrincipal, @Headers('idempotency-key') key: string, @Param('id', ParseUUIDPipe) id: string, @Body() dto: CreateRoomTypeDto) { return this.hotel.createRoomType(p.businessId || 'b0000000-0000-4000-8000-000000000001', p.userId, key, id, dto); }
  @Patch('room-types/:id') @RequirePermission('catalogue:manage') @ApiHeader({ name: 'Idempotency-Key', required: true }) updateRoomType(@CurrentPrincipal() p: AuthPrincipal, @Headers('idempotency-key') key: string, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateRoomTypeDto) { return this.hotel.updateRoomType(p.businessId!, p.userId, key, id, dto); }
  @Delete('room-types/:id') @RequirePermission('catalogue:manage') deleteRoomType(@CurrentPrincipal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string) { return this.hotel.deleteRoomType(p.businessId!, id); }
  @Get('room-setup/options') @RequirePermission('catalogue:read') roomSetupOptions(@CurrentPrincipal() p: AuthPrincipal) { return this.hotel.roomSetupOptions(p.businessId!); }
  @Post('properties/:id/category-setup') @RequirePermission('catalogue:manage') @ApiHeader({name:'Idempotency-Key',required:true}) categorySetup(@CurrentPrincipal() p:AuthPrincipal,@Headers('idempotency-key') key:string,@Param('id',ParseUUIDPipe) id:string,@Body() dto:SaveHotelCategorySetupDto){return this.hotel.saveCategorySetup(p.businessId!,p.userId,key,id,dto);}
  @Post('properties/:id/copy-room') @RequirePermission('catalogue:manage') @ApiHeader({name:'Idempotency-Key',required:true}) copyRoom(@CurrentPrincipal() p:AuthPrincipal,@Headers('idempotency-key') key:string,@Param('id',ParseUUIDPipe) id:string,@Body() dto:CopyHotelRoomDto){return this.hotel.copyRoom(p.businessId!,p.userId,key,id,dto);}
  @Post('properties/:id/room-setup') @RequirePermission('catalogue:manage') @ApiHeader({name:'Idempotency-Key',required:true}) roomSetup(@CurrentPrincipal() p:AuthPrincipal,@Headers('idempotency-key') key:string,@Param('id',ParseUUIDPipe) id:string,@Body() dto:SaveHotelRoomSetupDto){return this.hotel.saveRoomSetup(p.businessId!,p.userId,key,id,dto);}
  @Post('properties/:id/rooms') @RequirePermission('catalogue:manage') @ApiHeader({ name: 'Idempotency-Key', required: true }) room(@CurrentPrincipal() p: AuthPrincipal, @Headers('idempotency-key') key: string, @Param('id', ParseUUIDPipe) id: string, @Body() dto: CreateRoomDto) { return this.hotel.createRoom(p.businessId!, p.userId, key, id, dto); }
  @Patch('rooms/:id') @RequirePermission('catalogue:manage') @ApiHeader({ name: 'Idempotency-Key', required: true }) updateRoom(@CurrentPrincipal() p: AuthPrincipal, @Headers('idempotency-key') key: string, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateRoomDto) { return this.hotel.updateRoom(p.businessId!, p.userId, key, id, dto); }
  @Delete('rooms/:id') @RequirePermission('catalogue:manage') deleteRoom(@CurrentPrincipal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string) { return this.hotel.deleteRoom(p.businessId!, id); }
  @Post('properties/:id/rate-plans') @RequirePermission('catalogue:manage') @ApiHeader({ name: 'Idempotency-Key', required: true }) ratePlan(@CurrentPrincipal() p: AuthPrincipal, @Headers('idempotency-key') key: string, @Param('id', ParseUUIDPipe) id: string, @Body() dto: CreateRatePlanDto) { return this.hotel.createRatePlan(p.businessId!, p.userId, key, id, dto); }
  @Patch('rate-plans/:id') @RequirePermission('catalogue:manage') @ApiHeader({ name: 'Idempotency-Key', required: true }) updateRatePlan(@CurrentPrincipal() p: AuthPrincipal, @Headers('idempotency-key') key: string, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateRatePlanDto) { return this.hotel.updateRatePlan(p.businessId!, p.userId, key, id, dto); }
}
