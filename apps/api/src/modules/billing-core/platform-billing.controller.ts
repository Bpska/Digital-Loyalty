import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { CurrentPrincipal } from "../../common/auth/current-principal.decorator";
import { Public } from "../../common/auth/public.decorator";
import { RequirePlatformPermission } from "../../common/auth/require-platform-permission.decorator";
import { SuperAdminGuard } from "../../common/auth/super-admin.guard";
import type { AuthPrincipal } from "../../common/http/request-context";
import {
  PlatformBillingService,
  type IssuePlatformInvoiceInput,
  type UpdateBillingConfigInput,
} from "./platform-billing.service";

@Public()
@Controller("public/pricing")
export class PublicPricingController {
  constructor(private readonly billing: PlatformBillingService) {}

  @Get()
  getPublicPricing() {
    return this.billing.getPublicPricing();
  }
}

@Controller("subscriptions/invoices")
export class BusinessPlatformInvoicesController {
  constructor(private readonly billing: PlatformBillingService) {}

  @Get()
  list(
    @CurrentPrincipal() principal: AuthPrincipal,
    @Query("businessId", ParseUUIDPipe) businessId: string,
  ) {
    return this.billing.listBusinessInvoices(principal, businessId);
  }

  @Get(":id/html")
  @Header("Content-Type", "text/html; charset=utf-8")
  html(
    @CurrentPrincipal() principal: AuthPrincipal,
    @Param("id", ParseUUIDPipe) id: string,
    @Query("print") print?: string,
  ) {
    return this.billing.renderInvoiceHtmlById(id, {
      principal,
      autoPrint: print === "1" || print === "true",
    });
  }

  @Post(":id/email")
  resend(
    @CurrentPrincipal() principal: AuthPrincipal,
    @Param("id", ParseUUIDPipe) id: string,
    @Body() body?: { email?: string },
  ) {
    return this.billing.sendInvoiceEmail(id, body?.email, principal);
  }
}

@Controller("admin/platform-billing")
@UseGuards(SuperAdminGuard)
export class AdminPlatformBillingController {
  constructor(private readonly billing: PlatformBillingService) {}

  @Get("config")
  @RequirePlatformPermission("billing:read")
  getConfig() {
    return this.billing.getConfig();
  }

  @Patch("config")
  @RequirePlatformPermission("billing:manage")
  updateConfig(@Body() body: UpdateBillingConfigInput) {
    return this.billing.updateConfig(body);
  }

  @Get("preview-html")
  @RequirePlatformPermission("billing:read")
  @Header("Content-Type", "text/html; charset=utf-8")
  previewHtml(
    @Query("mode") mode?: "gst_registered" | "gst_unregistered" | "non_gst",
  ) {
    const safeMode =
      mode === "non_gst" || mode === "gst_unregistered"
        ? mode
        : "gst_registered";
    return this.billing.renderPreviewHtml(safeMode);
  }

  @Get("invoices")
  @RequirePlatformPermission("billing:read")
  listInvoices(
    @Query("search") search?: string,
    @Query("gstEnabled") gstEnabled?: string,
    @Query("status") status?: string,
    @Query("businessId") businessId?: string,
    @Query("page") page?: string,
    @Query("limit") limit?: string,
  ) {
    return this.billing.listInvoices({
      search,
      gstEnabled,
      status,
      businessId,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 25,
    });
  }

  @Get("invoices/:id")
  @RequirePlatformPermission("billing:read")
  getInvoice(@Param("id", ParseUUIDPipe) id: string) {
    return this.billing.getInvoice(id);
  }

  @Post("invoices")
  @RequirePlatformPermission("billing:manage")
  issueInvoice(@Body() body: IssuePlatformInvoiceInput) {
    return this.billing.issueInvoice(body);
  }

  @Patch("invoices/:id")
  @RequirePlatformPermission("billing:manage")
  updateInvoice(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() body: Partial<IssuePlatformInvoiceInput>,
  ) {
    return this.billing.updateInvoice(id, body);
  }

  @Get("invoices/:id/html")
  @RequirePlatformPermission("billing:read")
  @Header("Content-Type", "text/html; charset=utf-8")
  invoiceHtml(
    @Param("id", ParseUUIDPipe) id: string,
    @Query("print") print?: string,
  ) {
    return this.billing.renderInvoiceHtmlById(id, {
      autoPrint: print === "1" || print === "true",
    });
  }

  @Post("invoices/:id/email")
  @RequirePlatformPermission("billing:manage")
  emailInvoice(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() body?: { email?: string },
  ) {
    return this.billing.sendInvoiceEmail(id, body?.email);
  }
}
