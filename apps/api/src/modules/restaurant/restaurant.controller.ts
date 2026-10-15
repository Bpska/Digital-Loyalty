import { Body, Controller, Get, Headers, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiTags } from '@nestjs/swagger';
import { CurrentPrincipal } from '../../common/auth/current-principal.decorator';
import { RequirePermission } from '../../common/auth/require-permission.decorator';
import { RequirePack } from '../../common/auth/require-pack.decorator';
import type { AuthPrincipal } from '../../common/http/request-context';
import { CreateRestaurantOrderDto, OpenTableDto, ProvisionRestaurantDto, UpdateKitchenStatusDto } from './dto/restaurant.dto';
import { RestaurantService } from './restaurant.service';
import { AttachModifierGroupDto, CreateModifierGroupDto, MergeSessionDto, TransferTableDto, UpsertRecipeDto } from './dto/restaurant-admin.dto';

@ApiTags('business-restaurant') @ApiBearerAuth() @RequirePack('RESTAURANT','CAFE') @Controller('business/restaurant')
export class RestaurantController {
  constructor(private readonly service: RestaurantService) {}
  @Post('setup') @RequirePack() @RequirePermission('settings:manage') provision(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: ProvisionRestaurantDto) { return this.service.provision(p.businessId!, dto); }
  @Get('setup') @RequirePermission('orders:read') setup(@CurrentPrincipal() p: AuthPrincipal, @Query('branchId', new ParseUUIDPipe()) branchId: string) { return this.service.setup(p.businessId!, branchId); }
  @Post('tables/:tableId/open') @RequirePermission('orders:update') open(@CurrentPrincipal() p: AuthPrincipal, @Param('tableId', new ParseUUIDPipe()) tableId: string, @Body() dto: OpenTableDto) { return this.service.openTable(p.businessId!, p.userId, tableId, dto); }
  @Post('sessions/:sessionId/close') @RequirePermission('orders:update') close(@CurrentPrincipal() p: AuthPrincipal, @Param('sessionId', new ParseUUIDPipe()) sessionId: string) { return this.service.closeTable(p.businessId!, p.userId, sessionId); }
  @Post('orders') @RequirePermission('orders:update') @ApiHeader({ name:'Idempotency-Key', required:true }) order(@CurrentPrincipal() p: AuthPrincipal, @Headers('idempotency-key') key: string, @Body() dto: CreateRestaurantOrderDto) { return this.service.createOrder(p.businessId!, p.userId, key, dto); }
  @Post('orders/:documentId/kot') @RequirePermission('orders:update') kot(@CurrentPrincipal() p: AuthPrincipal, @Param('documentId', new ParseUUIDPipe()) id: string) { return this.service.sendToKitchen(p.businessId!, p.userId, id); }
  @Get('kitchen') @RequirePermission('orders:read') kitchen(@CurrentPrincipal() p: AuthPrincipal, @Query('branchId', new ParseUUIDPipe()) branchId: string) { return this.service.kitchen(p.businessId!, branchId); }
  @Post('kitchen/:ticketId/status') @RequirePermission('orders:update') status(@CurrentPrincipal() p: AuthPrincipal, @Param('ticketId', new ParseUUIDPipe()) id: string, @Body() dto: UpdateKitchenStatusDto) { return this.service.updateTicket(p.businessId!, id, dto); }
  @Post('modifier-groups') @RequirePermission('catalogue:manage') modifierGroup(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: CreateModifierGroupDto) { return this.service.createModifierGroup(p.businessId!, dto); }
  @Post('items/:itemId/modifier-groups') @RequirePermission('catalogue:manage') attachGroup(@CurrentPrincipal() p: AuthPrincipal, @Param('itemId', new ParseUUIDPipe()) itemId: string, @Body() dto: AttachModifierGroupDto) { return this.service.attachModifierGroup(p.businessId!, itemId, dto); }
  @Post('recipes') @RequirePermission('catalogue:manage') recipe(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: UpsertRecipeDto) { return this.service.upsertRecipe(p.businessId!, dto); }
  @Post('sessions/:sessionId/transfer') @RequirePermission('orders:update') transfer(@CurrentPrincipal() p: AuthPrincipal, @Param('sessionId', new ParseUUIDPipe()) sessionId: string, @Body() dto: TransferTableDto) { return this.service.transferTable(p.businessId!, sessionId, dto); }
  @Post('sessions/:sessionId/merge') @RequirePermission('orders:update') merge(@CurrentPrincipal() p: AuthPrincipal, @Param('sessionId', new ParseUUIDPipe()) sessionId: string, @Body() dto: MergeSessionDto) { return this.service.mergeSession(p.businessId!, sessionId, dto); }}


