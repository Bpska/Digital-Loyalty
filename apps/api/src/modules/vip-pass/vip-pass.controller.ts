import { Body, Controller, Get, Headers, Param, ParseUUIDPipe, Patch, Post, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiTags } from '@nestjs/swagger';
import { CurrentPrincipal } from '../../common/auth/current-principal.decorator';
import { RequirePermission } from '../../common/auth/require-permission.decorator';
import type { AuthPrincipal } from '../../common/http/request-context';
import {
  LookupVipPassDto,
  RedeemVipPassDto,
  SendVipPassOtpDto,
  UpdateVipPassStatusDto,
  UpsertVipPassConfigDto,
} from './vip-pass.dto';
import { VipPassService } from './vip-pass.service';

@ApiTags('business-vip-pass')
@ApiBearerAuth()
@Controller('business/vip-pass')
export class BusinessVipPassController {
  constructor(private readonly service: VipPassService) {}

  @Get('config')
  @RequirePermission('settings:manage')
  getConfig(@CurrentPrincipal() p: AuthPrincipal) {
    return this.service.getConfig(p.businessId!);
  }

  @Put('config')
  @RequirePermission('settings:manage')
  upsertConfig(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: UpsertVipPassConfigDto) {
    return this.service.upsertConfig(p.businessId!, dto);
  }

  @Get('summary')
  @RequirePermission('reports:view')
  summary(@CurrentPrincipal() p: AuthPrincipal) {
    return this.service.summary(p.businessId!);
  }

  @Get('passes')
  @RequirePermission('billing:read')
  listPasses(
    @CurrentPrincipal() p: AuthPrincipal,
    @Query('search') search?: string,
    @Query('status') status?: string,
  ) {
    return this.service.listPasses(p.businessId!, { search, status });
  }

  @Patch('passes/:id/status')
  @RequirePermission('settings:manage')
  updatePassStatus(
    @CurrentPrincipal() p: AuthPrincipal,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateVipPassStatusDto,
  ) {
    return this.service.updatePassStatus(p.businessId!, id, dto);
  }

  @Post('lookup')
  @RequirePermission('billing:read')
  lookupPass(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: LookupVipPassDto) {
    return this.service.lookupPass(p.businessId!, dto);
  }

  @Post('verify/send-otp')
  @RequirePermission('billing:create')
  sendOtp(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: SendVipPassOtpDto) {
    return this.service.sendVerificationOtp(p.businessId!, dto);
  }

  @Post('redeem')
  @RequirePermission('billing:create')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  redeemPass(
    @CurrentPrincipal() p: AuthPrincipal,
    @Headers('idempotency-key') key: string,
    @Body() dto: RedeemVipPassDto,
  ) {
    return this.service.redeemPass(p.businessId!, p.userId, key, dto);
  }
}

@ApiTags('customer-vip-pass')
@ApiBearerAuth()
@Controller('customer/vip-passes')
export class CustomerVipPassController {
  constructor(private readonly service: VipPassService) {}

  @Get()
  listMyPasses(@CurrentPrincipal() p: AuthPrincipal) {
    return this.service.listCustomerVipPasses(p.userId);
  }
}
