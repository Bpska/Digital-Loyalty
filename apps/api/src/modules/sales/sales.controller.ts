import { Body, Controller, Get, Headers, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiTags } from '@nestjs/swagger';
import { CurrentPrincipal } from '../../common/auth/current-principal.decorator';
import { RequirePermission } from '../../common/auth/require-permission.decorator';
import type { AuthPrincipal } from '../../common/http/request-context';
import { FinalizeSaleDto } from './dto/finalize-sale.dto';
import { CloseCashDrawerDto, OpenCashDrawerDto } from './dto/cash-drawer.dto';
import { SalesService } from './sales.service';

@ApiTags('business-sales')
@ApiBearerAuth()
@Controller('business/sales')
export class SalesController {
  constructor(private readonly service: SalesService) {}

  @Get('customer-loyalty')
  @RequirePermission('billing:read')
  customerLoyalty(@CurrentPrincipal() p: AuthPrincipal, @Query('phone') phone: string) {
    return this.service.getCustomerLoyalty(p.businessId!, phone);
  }

  @Get()
  @RequirePermission('billing:read')
  list(@CurrentPrincipal() p: AuthPrincipal) {
    return this.service.list(p.businessId!);
  }

  @Get('reconcile/:key')
  @RequirePermission('billing:read')
  reconcile(@CurrentPrincipal() p: AuthPrincipal, @Param('key') key: string) {
    return this.service.reconcile(p.businessId!, key);
  }

  @Get(':documentId')
  @RequirePermission('billing:read')
  get(@CurrentPrincipal() p: AuthPrincipal, @Param('documentId', new ParseUUIDPipe()) documentId: string) {
    return this.service.getInvoice(p.businessId!, documentId);
  }

  @Post()
  @RequirePermission('billing:create')
  @ApiHeader({ name: 'Idempotency-Key', required: false })
  createSale(
    @CurrentPrincipal() p: AuthPrincipal,
    @Headers('idempotency-key') key: string | undefined,
    @Body() dto: any,
  ) {
    return this.service.createQuickSale(p.businessId!, p.userId, dto, key);
  }

  @Post('finalize')
  @RequirePermission('billing:create')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  finalize(
    @CurrentPrincipal() p: AuthPrincipal,
    @Headers('idempotency-key') key: string,
    @Body() dto: FinalizeSaleDto,
  ) {
    return this.service.finalize(p.businessId!, p.userId, key, dto);
  }

  @Post('cash-drawers/open')
  @RequirePermission('billing:create')
  openDrawer(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: OpenCashDrawerDto) {
    return this.service.openDrawer(p.businessId!, p.userId, dto);
  }

  @Post('cash-drawers/:drawerId/close')
  @RequirePermission('billing:create')
  closeDrawer(
    @CurrentPrincipal() p: AuthPrincipal,
    @Param('drawerId', new ParseUUIDPipe()) drawerId: string,
    @Body() dto: CloseCashDrawerDto,
  ) {
    return this.service.closeDrawer(p.businessId!, p.userId, drawerId, dto);
  }
}
