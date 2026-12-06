import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
  UnauthorizedException,
  UseGuards,
} from "@nestjs/common";
import type { FastifyRequest } from "fastify";
import { CurrentPrincipal } from "../../common/auth/current-principal.decorator";
import { Public } from "../../common/auth/public.decorator";
import { SuperAdminGuard } from "../../common/auth/super-admin.guard";
import { RequirePlatformPermission } from "../../common/auth/require-platform-permission.decorator";
import type { AuthPrincipal } from "../../common/http/request-context";
import { SoftwareBillingService } from "./software-billing.service";
import {
  SoftwareManualPaymentDto,
  SoftwareOrderDto,
  SoftwarePaymentQuery,
  SoftwareVerifyDto,
} from "./software-billing.dto";

@Controller("subscriptions")
export class SoftwareCheckoutController {
  constructor(private readonly billing: SoftwareBillingService) {}
  @Get("pricing") pricing() {
    return this.billing.pricing();
  }
  @Get("current") current(
    @CurrentPrincipal() p: AuthPrincipal,
    @Query("businessId", ParseUUIDPipe) businessId: string,
  ) {
    return this.billing.current(p, businessId);
  }
  @Post("create-order") order(
    @CurrentPrincipal() p: AuthPrincipal,
    @Body() dto: SoftwareOrderDto,
  ) {
    return this.billing.createOrder(p, dto);
  }
  @Post("verify-payment") verify(
    @CurrentPrincipal() p: AuthPrincipal,
    @Body() dto: SoftwareVerifyDto,
  ) {
    return this.billing.verify(p, dto);
  }
  @Public() @Post("razorpay/webhook") webhook(
    @Req() req: FastifyRequest & { rawBody?: Buffer },
    @Headers("x-razorpay-signature") signature?: string,
  ) {
    if (!Buffer.isBuffer(req.rawBody))
      throw new UnauthorizedException("Raw webhook body is required.");
    return this.billing.webhook(req.rawBody, signature);
  }
}

@Controller("admin/software-payments")
@UseGuards(SuperAdminGuard)
export class AdminSoftwarePaymentsController {
  constructor(private readonly billing: SoftwareBillingService) {}
  @Get()
  @RequirePlatformPermission("billing:read")
  list(@Query() query: SoftwarePaymentQuery) {
    return this.billing.list(query);
  }
  @Get("options")
  @RequirePlatformPermission("billing:read")
  options(@Query("search") search?: string) {
    return this.billing.options(search);
  }
  @Post("manual")
  @RequirePlatformPermission("billing:manage")
  manual(
    @CurrentPrincipal() p: AuthPrincipal,
    @Body() dto: SoftwareManualPaymentDto,
  ) {
    return this.billing.manual(p.userId, dto);
  }
  @Get(":id")
  @RequirePlatformPermission("billing:read")
  detail(@Param("id", ParseUUIDPipe) id: string) {
    return this.billing.detail(id);
  }
  @Post(":id/sync")
  @RequirePlatformPermission("billing:manage")
  sync(
    @CurrentPrincipal() p: AuthPrincipal,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return this.billing.sync(id, p.userId);
  }
}
