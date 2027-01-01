import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentPrincipal } from '../../common/auth/current-principal.decorator';
import { RequirePermission } from '../../common/auth/require-permission.decorator';
import type { AuthPrincipal } from '../../common/http/request-context';
import { CafeVendorsService } from './cafe-vendors.service';
import { UpdateVendorDto, VendorDto, VendorPaymentDto } from './dto/cafe-vendor.dto';

// Under /business/cafe-stock so the same staff permission ("stock-manage") covers it.
@ApiTags('cafe-vendors') @ApiBearerAuth() @Controller('business/cafe-stock/vendors')
export class CafeVendorsController {
  constructor(private readonly service: CafeVendorsService) {}

  @Get() @RequirePermission('inventory:adjust')
  list(@CurrentPrincipal() p: AuthPrincipal) { return this.service.list(p.businessId!); }

  @Get(':id') @RequirePermission('inventory:adjust')
  history(@CurrentPrincipal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string) { return this.service.history(p.businessId!, id); }

  @Post() @RequirePermission('inventory:create')
  create(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: VendorDto) { return this.service.create(p.businessId!, dto); }

  @Patch(':id') @RequirePermission('inventory:create')
  update(@CurrentPrincipal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateVendorDto) { return this.service.update(p.businessId!, id, dto); }

  @Post(':id/payments') @RequirePermission('inventory:create')
  pay(@CurrentPrincipal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string, @Body() dto: VendorPaymentDto) { return this.service.pay(p.businessId!, p.userId, id, dto); }
}
