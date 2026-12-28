import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { randomUUID } from "node:crypto";
import * as nodemailer from "nodemailer";
import type { AuthPrincipal } from "../../common/http/request-context";
import { PrismaService } from "../../database/prisma.service";
import {
  paiseToIndianRupeesWords,
  renderPlatformInvoiceHtml,
  type PlatformInvoiceItem,
  type PlatformSellerSnapshot,
} from "./platform-invoice.renderer";

export interface UpdateBillingConfigInput {
  gstEnabled?: boolean;
  defaultGstRate?: number;
  invoicePrefix?: string;
  nextSequence?: number;
  defaultSacCode?: string;
  sellerName?: string;
  sellerAddress?: string;
  sellerGstin?: string;
  sellerPan?: string;
  sellerCin?: string;
  sellerState?: string;
  sellerStateCode?: string;
  sellerEmail?: string;
  sellerPhone?: string;
  sellerWebsite?: string;
  signatoryLabel?: string;
  reverseCharge?: boolean;
  notes?: string[];
  footerDisclaimer?: string;
  footerBrandLine?: string;
  landingPricingConfig?: Record<string, unknown>;
}

export interface IssuePlatformInvoiceInput {
  businessId?: string | null;
  softwarePaymentId?: string | null;
  planId?: string | null;
  gstEnabled?: boolean;
  taxMode?: "CGST_SGST" | "IGST" | "NONE";
  gstRate?: number;
  status?: string;
  invoiceDate?: Date | string;
  placeOfSupply?: string;
  reverseCharge?: boolean;
  buyerLegalName: string;
  buyerTradeName?: string | null;
  buyerAddress?: string;
  buyerGstin?: string | null;
  buyerState?: string;
  buyerContactName?: string | null;
  buyerContactPhone?: string | null;
  buyerContactEmail?: string | null;
  buyerHeylaneId?: string | null;
  items: PlatformInvoiceItem[];
  paymentStatusLabel?: string;
  paidOn?: Date | string | null;
  paymentMethod?: string | null;
  gatewayPaymentId?: string | null;
  gatewayOrderId?: string | null;
  notes?: string[];
  sendEmail?: boolean;
}

const DEFAULT_LANDING_PRICING_CONFIG = {
  eyebrow: "HeyLane annual plans · Bhubaneswar",
  headline: "Your next regular is worth planning for.",
  subheadline:
    "Choose the tools for today’s work and tomorrow’s customer relationships. One clear annual price for the plan you choose.",
  pricingNote:
    "All prices are billed annually. Applicable GST is calculated automatically based on billing configuration.",
  gstDisclosure:
    "GST invoices include SAC 997331 with CGST + SGST (Odisha) or IGST (inter-state). Non-GST bills are issued when GST is disabled.",
  comparison: [
    { feature: "Billing & payment records", base: true, growth: true, pro: true },
    {
      feature: "Catalogue, stock & applicable industry workflows",
      base: true,
      growth: true,
      pro: true,
    },
    { feature: "Sales reports", base: true, growth: true, pro: true },
    {
      feature: "Lane Maps & Lane Vibes presence",
      base: true,
      growth: true,
      pro: true,
    },
    {
      feature: "Customer profiles & purchase history",
      base: false,
      growth: true,
      pro: true,
    },
    { feature: "Direct customer inbox", base: false, growth: true, pro: true },
    {
      feature: "Loyalty programme, points & rewards",
      base: false,
      growth: false,
      pro: true,
    },
    {
      feature: "Repeat-visit offers & reward history",
      base: false,
      growth: false,
      pro: true,
    },
  ],
  faqs: [
    {
      question: "How is billing handled?",
      answer:
        "Plans are billed annually or monthly as configured. Every registration or renewal automatically generates a downloadable invoice sent to your registered email.",
    },
    {
      question: "Do I get a GST Tax Invoice?",
      answer:
        "Yes. When GST billing is enabled, registered businesses receive a GST Tax Invoice with their GSTIN, SAC 997331, and CGST/SGST or IGST breakdown. Non-GST bills are also supported.",
    },
  ],
};

const DEFAULT_NOTES_GST = [
  "Tax is not payable on reverse charge basis.",
  "Plan renews only when you pay for the next period. Each renewal gets its own invoice.",
  "Questions about this invoice: contact@logisaar.com · +91 85960 72510.",
];

const DEFAULT_NOTES_NONGST = [
  "This is a non-GST invoice / bill of supply. No GST has been charged.",
  "Plan renews only when you pay for the next period. Each renewal gets its own invoice.",
  "Questions about this invoice: contact@logisaar.com · +91 85960 72510.",
];

const GST_STATE_MAP: Record<string, string> = {
  "01": "Jammu & Kashmir",
  "02": "Himachal Pradesh",
  "03": "Punjab",
  "04": "Chandigarh",
  "05": "Uttarakhand",
  "06": "Haryana",
  "07": "Delhi",
  "08": "Rajasthan",
  "09": "Uttar Pradesh",
  "10": "Bihar",
  "11": "Sikkim",
  "12": "Arunachal Pradesh",
  "13": "Nagaland",
  "14": "Manipur",
  "15": "Mizoram",
  "16": "Tripura",
  "17": "Meghalaya",
  "18": "Assam",
  "19": "West Bengal",
  "20": "Jharkhand",
  "21": "Odisha",
  "22": "Chhattisgarh",
  "23": "Madhya Pradesh",
  "24": "Gujarat",
  "26": "Dadra & Nagar Haveli and Daman & Diu",
  "27": "Maharashtra",
  "29": "Karnataka",
  "30": "Goa",
  "31": "Lakshadweep",
  "32": "Kerala",
  "33": "Tamil Nadu",
  "34": "Puducherry",
  "35": "Andaman & Nicobar Islands",
  "36": "Telangana",
  "37": "Andhra Pradesh",
  "38": "Ladakh",
};

function resolveBuyerStateLabel(opts: {
  gstin?: string | null;
  branchState?: string | null;
  address?: string | null;
  defaultState: string;
  defaultStateCode: string;
}): string {
  const gstin = opts.gstin?.trim().toUpperCase();
  if (gstin && gstin.length >= 2) {
    const code = gstin.slice(0, 2);
    if (GST_STATE_MAP[code]) {
      return `${GST_STATE_MAP[code]} (${code})`;
    }
  }
  const haystack = `${opts.branchState || ""} ${opts.address || ""}`.toLowerCase();
  for (const [code, name] of Object.entries(GST_STATE_MAP)) {
    if (haystack.includes(name.toLowerCase())) {
      return `${name} (${code})`;
    }
  }
  if (opts.branchState?.trim()) {
    return opts.branchState.trim();
  }
  return `${opts.defaultState} (${opts.defaultStateCode})`;
}

@Injectable()
export class PlatformBillingService {
  private readonly logger = new Logger(PlatformBillingService.name);

  constructor(private readonly prisma: PrismaService) {}

  async getConfig() {
    let cfg = await this.prisma.platformBillingConfig.findUnique({
      where: { id: "default" },
    });
    if (!cfg) {
      cfg = await this.prisma.platformBillingConfig.create({
        data: {
          id: "default",
          notes: DEFAULT_NOTES_GST,
          landingPricingConfig: DEFAULT_LANDING_PRICING_CONFIG,
        },
      });
    }
    const landing =
      cfg.landingPricingConfig &&
      typeof cfg.landingPricingConfig === "object" &&
      !Array.isArray(cfg.landingPricingConfig) &&
      Object.keys(cfg.landingPricingConfig as Record<string, unknown>).length > 0
        ? (cfg.landingPricingConfig as Record<string, unknown>)
        : DEFAULT_LANDING_PRICING_CONFIG;

    const notes =
      Array.isArray(cfg.notes) && cfg.notes.length > 0
        ? (cfg.notes as string[])
        : cfg.gstEnabled
          ? DEFAULT_NOTES_GST
          : DEFAULT_NOTES_NONGST;

    return {
      ...cfg,
      defaultGstRate: Number(cfg.defaultGstRate),
      notes,
      landingPricingConfig: {
        ...DEFAULT_LANDING_PRICING_CONFIG,
        ...landing,
      },
    };
  }

  async updateConfig(input: UpdateBillingConfigInput) {
    await this.getConfig();
    const data: Prisma.PlatformBillingConfigUpdateInput = {};
    if (typeof input.gstEnabled === "boolean") data.gstEnabled = input.gstEnabled;
    if (typeof input.defaultGstRate === "number" && input.defaultGstRate >= 0) {
      data.defaultGstRate = new Prisma.Decimal(input.defaultGstRate);
    }
    if (typeof input.invoicePrefix === "string" && input.invoicePrefix.trim()) {
      data.invoicePrefix = input.invoicePrefix.trim();
    }
    if (typeof input.nextSequence === "number" && input.nextSequence >= 1) {
      data.nextSequence = Math.floor(input.nextSequence);
    }
    if (typeof input.defaultSacCode === "string") {
      data.defaultSacCode = input.defaultSacCode.trim() || "997331";
    }
    if (typeof input.sellerName === "string") data.sellerName = input.sellerName.trim();
    if (typeof input.sellerAddress === "string") data.sellerAddress = input.sellerAddress.trim();
    if (typeof input.sellerGstin === "string") data.sellerGstin = input.sellerGstin.trim().toUpperCase();
    if (typeof input.sellerPan === "string") data.sellerPan = input.sellerPan.trim().toUpperCase();
    if (typeof input.sellerCin === "string") data.sellerCin = input.sellerCin.trim().toUpperCase();
    if (typeof input.sellerState === "string") data.sellerState = input.sellerState.trim();
    if (typeof input.sellerStateCode === "string") data.sellerStateCode = input.sellerStateCode.trim();
    if (typeof input.sellerEmail === "string") data.sellerEmail = input.sellerEmail.trim();
    if (typeof input.sellerPhone === "string") data.sellerPhone = input.sellerPhone.trim();
    if (typeof input.sellerWebsite === "string") data.sellerWebsite = input.sellerWebsite.trim();
    if (typeof input.signatoryLabel === "string") data.signatoryLabel = input.signatoryLabel.trim();
    if (typeof input.reverseCharge === "boolean") data.reverseCharge = input.reverseCharge;
    if (Array.isArray(input.notes)) {
      data.notes = input.notes.map((n) => String(n).trim()).filter(Boolean);
    }
    if (typeof input.footerDisclaimer === "string") {
      data.footerDisclaimer = input.footerDisclaimer.trim();
    }
    if (typeof input.footerBrandLine === "string") {
      data.footerBrandLine = input.footerBrandLine.trim();
    }
    if (input.landingPricingConfig && typeof input.landingPricingConfig === "object") {
      data.landingPricingConfig = input.landingPricingConfig as Prisma.InputJsonValue;
    }

    await this.prisma.platformBillingConfig.update({
      where: { id: "default" },
      data,
    });
    return this.getConfig();
  }

  async getPublicPricing() {
    const [config, plans] = await Promise.all([
      this.getConfig(),
      this.prisma.plan.findMany({
        where: { isActive: true },
        orderBy: [{ priceMonthly: "asc" }, { createdAt: "asc" }],
      }),
    ]);

    const mappedPlans = plans.map((p) => {
      const limits =
        p.limits && typeof p.limits === "object" && !Array.isArray(p.limits)
          ? (p.limits as Record<string, unknown>)
          : {};
      const features = Array.isArray(p.features)
        ? (p.features as unknown[]).map((f) => String(f)).filter(Boolean)
        : [];
      const priceMonthly = Number(p.priceMonthly);
      const priceYearly =
        p.priceYearly !== null ? Number(p.priceYearly) : priceMonthly * 12;
      return {
        id: p.id,
        code: p.code,
        name: p.name,
        priceMonthly,
        priceYearly,
        annual: priceYearly,
        goal: String(limits.goal || ""),
        audience: String(limits.audience || limits.for || ""),
        cta: String(limits.cta || `Explore ${p.name}`),
        badge: String(limits.badge || ""),
        highlighted: Boolean(limits.highlighted),
        sacCode: String(limits.sacCode || config.defaultSacCode || "997331"),
        summarySubtitle: String(limits.summarySubtitle || ""),
        highlightNote: String(limits.highlightNote || limits.delta || ""),
        sortOrder: Number(limits.sortOrder ?? 0),
        features,
        limits,
      };
    });

    mappedPlans.sort((a, b) => a.sortOrder - b.sortOrder || a.annual - b.annual);

    return {
      currency: "INR",
      gstEnabled: config.gstEnabled,
      defaultGstRate: config.defaultGstRate,
      sellerName: config.sellerName,
      landing: config.landingPricingConfig,
      plans: mappedPlans,
    };
  }

  private buildSellerSnapshot(
    cfg: Awaited<ReturnType<PlatformBillingService["getConfig"]>>,
  ): PlatformSellerSnapshot {
    return {
      sellerName: cfg.sellerName,
      sellerAddress: cfg.sellerAddress,
      sellerGstin: cfg.sellerGstin,
      sellerPan: cfg.sellerPan,
      sellerCin: cfg.sellerCin,
      sellerState: cfg.sellerState,
      sellerStateCode: cfg.sellerStateCode,
      sellerEmail: cfg.sellerEmail,
      sellerPhone: cfg.sellerPhone,
      sellerWebsite: cfg.sellerWebsite,
      signatoryLabel: cfg.signatoryLabel,
      footerDisclaimer: cfg.footerDisclaimer,
      footerBrandLine: cfg.footerBrandLine,
    };
  }

  private computeTotals(
    items: PlatformInvoiceItem[],
    gstEnabled: boolean,
    gstRate: number,
    taxMode: "CGST_SGST" | "IGST" | "NONE",
  ) {
    const discountPaise = items.reduce(
      (sum, item) => sum + Math.max(0, Math.round(item.discountPaise || 0)),
      0,
    );
    const taxablePaise = items.reduce(
      (sum, item) => sum + Math.max(0, Math.round(item.taxablePaise || 0)),
      0,
    );
    let cgstPaise = 0;
    let sgstPaise = 0;
    let igstPaise = 0;
    if (gstEnabled && gstRate > 0 && taxMode !== "NONE") {
      if (taxMode === "IGST") {
        igstPaise = Math.round((taxablePaise * gstRate) / 100);
      } else {
        const half = gstRate / 2;
        cgstPaise = Math.round((taxablePaise * half) / 100);
        sgstPaise = Math.round((taxablePaise * half) / 100);
      }
    }
    const totalTaxPaise = cgstPaise + sgstPaise + igstPaise;
    const totalPaise = taxablePaise + totalTaxPaise;
    return {
      taxablePaise,
      discountPaise,
      cgstPaise,
      sgstPaise,
      igstPaise,
      totalTaxPaise,
      totalPaise,
      amountInWords: paiseToIndianRupeesWords(totalPaise),
    };
  }

  async issueInvoice(input: IssuePlatformInvoiceInput) {
    const cfg = await this.getConfig();
    const gstEnabled =
      typeof input.gstEnabled === "boolean" ? input.gstEnabled : cfg.gstEnabled;
    const gstRate = gstEnabled
      ? typeof input.gstRate === "number"
        ? input.gstRate
        : cfg.defaultGstRate
      : 0;
    const sellerStateLabel = `${cfg.sellerState} (${cfg.sellerStateCode})`;
    const buyerState = input.buyerState?.trim() || sellerStateLabel;
    const placeOfSupply = input.placeOfSupply?.trim() || buyerState;

    let taxMode: "CGST_SGST" | "IGST" | "NONE" = input.taxMode || "CGST_SGST";
    if (!gstEnabled) {
      taxMode = "NONE";
    } else if (!input.taxMode) {
      const sameState =
        placeOfSupply.toLowerCase().includes(cfg.sellerState.toLowerCase()) ||
        placeOfSupply.includes(`(${cfg.sellerStateCode})`);
      taxMode = sameState ? "CGST_SGST" : "IGST";
    }

    const items: PlatformInvoiceItem[] = (input.items || []).map((item) => {
      const ratePaise = Math.max(0, Math.round(item.ratePaise || 0));
      const discountPaise = Math.max(0, Math.round(item.discountPaise || 0));
      const taxablePaise =
        typeof item.taxablePaise === "number"
          ? Math.max(0, Math.round(item.taxablePaise))
          : Math.max(0, ratePaise - discountPaise);
      return {
        description: item.description?.trim() || "HeyLane Business Subscription",
        subtitle: item.subtitle?.trim() || undefined,
        sacCode: item.sacCode?.trim() || cfg.defaultSacCode || "997331",
        qtyLabel: item.qtyLabel?.trim() || "1 Year",
        ratePaise,
        discountPaise,
        taxablePaise,
      };
    });

    if (items.length === 0) {
      throw new BadRequestException("At least one invoice item is required.");
    }

    const totals = this.computeTotals(items, gstEnabled, gstRate, taxMode);
    const sellerSnapshot = this.buildSellerSnapshot(cfg);
    const notes =
      input.notes && input.notes.length > 0
        ? input.notes
        : gstEnabled
          ? cfg.notes
          : DEFAULT_NOTES_NONGST;

    const invoice = await this.prisma.$transaction(async (tx) => {
      const updatedCfg = await tx.platformBillingConfig.update({
        where: { id: "default" },
        data: { nextSequence: { increment: 1 } },
      });
      const seq = Math.max(1, updatedCfg.nextSequence - 1);
      const invoiceNumber = `${cfg.invoicePrefix}/${String(seq).padStart(6, "0")}`;

      return tx.platformInvoice.create({
        data: {
          id: randomUUID(),
          invoiceNumber,
          businessId: input.businessId || null,
          softwarePaymentId: input.softwarePaymentId || null,
          planId: input.planId || null,
          gstEnabled,
          taxMode,
          gstRate: new Prisma.Decimal(gstRate),
          status: (input.status || "PAID").toUpperCase(),
          invoiceDate: input.invoiceDate ? new Date(input.invoiceDate) : new Date(),
          placeOfSupply,
          reverseCharge:
            typeof input.reverseCharge === "boolean"
              ? input.reverseCharge
              : cfg.reverseCharge,
          buyerLegalName: input.buyerLegalName.trim(),
          buyerTradeName: input.buyerTradeName?.trim() || null,
          buyerAddress: input.buyerAddress?.trim() || "",
          buyerGstin: input.buyerGstin?.trim().toUpperCase() || null,
          buyerState,
          buyerContactName: input.buyerContactName?.trim() || null,
          buyerContactPhone: input.buyerContactPhone?.trim() || null,
          buyerContactEmail: input.buyerContactEmail?.trim() || null,
          buyerHeylaneId: input.buyerHeylaneId?.trim() || null,
          sellerSnapshot: sellerSnapshot as unknown as Prisma.InputJsonValue,
          items: items as unknown as Prisma.InputJsonValue,
          ...totals,
          paymentStatusLabel: input.paymentStatusLabel || "Paid in full",
          paidOn: input.paidOn ? new Date(input.paidOn) : new Date(),
          paymentMethod: input.paymentMethod || "Online / Platform",
          gatewayPaymentId: input.gatewayPaymentId || null,
          gatewayOrderId: input.gatewayOrderId || null,
          notes: notes as unknown as Prisma.InputJsonValue,
          emailedTo: input.buyerContactEmail?.trim() || null,
          emailStatus: input.buyerContactEmail ? "PENDING" : "NO_EMAIL",
        },
      });
    });

    if (input.sendEmail !== false && invoice.buyerContactEmail) {
      await this.sendInvoiceEmail(invoice.id).catch((err) => {
        this.logger.warn(
          `Invoice ${invoice.invoiceNumber} email delivery deferred: ${err?.message || err}`,
        );
      });
    }

    return this.getInvoice(invoice.id);
  }

  async issueRegistrationInvoice(params: {
    businessId: string;
    businessName: string;
    businessCode?: string | null;
    businessAddress?: string | null;
    businessGstin?: string | null;
    ownerName?: string | null;
    ownerPhone?: string | null;
    ownerEmail?: string | null;
    planId?: string | null;
    billingCycle?: "MONTHLY" | "YEARLY";
    gstEnabled?: boolean;
    paymentMethod?: string | null;
    gatewayPaymentId?: string | null;
    gatewayOrderId?: string | null;
    amountOverridePaise?: number;
  }) {
    const [cfg, biz] = await Promise.all([
      this.getConfig(),
      this.prisma.business.findUnique({
        where: { id: params.businessId },
        include: {
          branches: {
            where: { deletedAt: null },
            orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
            select: {
              addressLine1: true,
              addressLine2: true,
              city: true,
              state: true,
              postalCode: true,
            },
            take: 1,
          },
          memberships: {
            where: { role: "OWNER", isActive: true, deletedAt: null },
            include: { user: { select: { name: true, email: true, phone: true } } },
            take: 1,
          },
        },
      }),
    ]);

    const owner = biz?.memberships?.[0]?.user;
    const primaryBranch = biz?.branches?.[0];
    const branchAddress = primaryBranch
      ? [
          primaryBranch.addressLine1,
          primaryBranch.addressLine2,
          primaryBranch.city,
          primaryBranch.state,
          primaryBranch.postalCode,
        ]
          .filter(Boolean)
          .join(", ")
      : "";
    const resolvedLegalName =
      biz?.legalName?.trim() || params.businessName.trim() || biz?.name || "Business";
    const resolvedTradeName =
      biz?.name && biz.name.trim() !== resolvedLegalName ? biz.name.trim() : null;
    const resolvedAddress = params.businessAddress?.trim() || branchAddress;
    const resolvedGstin = params.businessGstin?.trim().toUpperCase() || biz?.gstin || null;
    const resolvedBusinessCode = params.businessCode || biz?.businessCode || null;
    const resolvedOwnerName = params.ownerName?.trim() || owner?.name || null;
    const resolvedOwnerPhone = params.ownerPhone?.trim() || owner?.phone || null;
    const resolvedOwnerEmail = params.ownerEmail?.trim() || owner?.email || null;
    const resolvedBuyerState = resolveBuyerStateLabel({
      gstin: resolvedGstin,
      branchState: primaryBranch?.state || null,
      address: resolvedAddress,
      defaultState: cfg.sellerState,
      defaultStateCode: cfg.sellerStateCode,
    });

    let plan = params.planId
      ? await this.prisma.plan.findUnique({ where: { id: params.planId } })
      : null;
    if (!plan) {
      const candidates = await this.prisma.plan.findMany({
        where: { isActive: true },
        orderBy: { priceMonthly: "asc" },
      });
      plan =
        candidates.find((p) => {
          const lim =
            p.limits && typeof p.limits === "object" && !Array.isArray(p.limits)
              ? (p.limits as Record<string, unknown>)
              : {};
          return lim.archived !== true;
        }) ?? null;
    }

    const cycle = params.billingCycle || "YEARLY";
    const planPriceInr = plan
      ? cycle === "YEARLY"
        ? Number(plan.priceYearly ?? Number(plan.priceMonthly) * 12)
        : Number(plan.priceMonthly)
      : 0;
    const ratePaise =
      typeof params.amountOverridePaise === "number"
        ? params.amountOverridePaise
        : Math.round(planPriceInr * 100);

    const start = new Date();
    const end = new Date(start);
    if (cycle === "YEARLY") {
      end.setUTCFullYear(end.getUTCFullYear() + 1);
    } else {
      end.setUTCMonth(end.getUTCMonth() + 1);
    }
    const fmt = (d: Date) =>
      d.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });

    const limits =
      plan?.limits && typeof plan.limits === "object" && !Array.isArray(plan.limits)
        ? (plan.limits as Record<string, unknown>)
        : {};
    const subtitleParts = [`Plan period ${fmt(start)} to ${fmt(end)}`];
    if (limits.summarySubtitle) subtitleParts.push(String(limits.summarySubtitle));

    const description = plan
      ? `HeyLane ${plan.name} · ${cycle === "YEARLY" ? "annual" : "monthly"} subscription`
      : "HeyLane Business · Onboarding Subscription";

    return this.issueInvoice({
      businessId: params.businessId,
      planId: plan?.id || null,
      gstEnabled: params.gstEnabled ?? cfg.gstEnabled,
      status: ratePaise > 0 ? "PAID" : "PAID",
      buyerLegalName: resolvedLegalName,
      buyerTradeName: resolvedTradeName,
      buyerAddress: resolvedAddress,
      buyerGstin: resolvedGstin,
      buyerState: resolvedBuyerState,
      placeOfSupply: resolvedBuyerState,
      buyerContactName: resolvedOwnerName,
      buyerContactPhone: resolvedOwnerPhone,
      buyerContactEmail: resolvedOwnerEmail,
      buyerHeylaneId: resolvedBusinessCode
        ? `HLB-${resolvedBusinessCode}`
        : `HLB-${params.businessId.slice(0, 6).toUpperCase()}`,
      items: [
        {
          description,
          subtitle: subtitleParts.join(" · "),
          sacCode: String(limits.sacCode || cfg.defaultSacCode || "997331"),
          qtyLabel: cycle === "YEARLY" ? "1 Year" : "1 Month",
          ratePaise,
          discountPaise: 0,
          taxablePaise: ratePaise,
        },
      ],
      paymentStatusLabel: ratePaise > 0 ? "Paid in full" : "Onboarding Activated",
      paymentMethod:
        params.paymentMethod || (ratePaise > 0 ? "Online via Razorpay" : "Platform Onboarding"),
      gatewayPaymentId: params.gatewayPaymentId || null,
      gatewayOrderId: params.gatewayOrderId || null,
      sendEmail: true,
    });
  }

  async listInvoices(query: {
    search?: string | undefined;
    gstEnabled?: string | undefined;
    status?: string | undefined;
    businessId?: string | undefined;
    page?: number | undefined;
    limit?: number | undefined;
  }) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 25));
    const where: Prisma.PlatformInvoiceWhereInput = {};

    if (query.businessId) where.businessId = query.businessId;
    if (query.status) where.status = query.status.toUpperCase();
    if (query.gstEnabled === "true") where.gstEnabled = true;
    if (query.gstEnabled === "false") where.gstEnabled = false;
    if (query.search?.trim()) {
      const q = query.search.trim();
      where.OR = [
        { invoiceNumber: { contains: q, mode: "insensitive" } },
        { buyerLegalName: { contains: q, mode: "insensitive" } },
        { buyerContactEmail: { contains: q, mode: "insensitive" } },
        { buyerHeylaneId: { contains: q, mode: "insensitive" } },
        { buyerGstin: { contains: q, mode: "insensitive" } },
      ];
    }

    const [items, total, agg] = await Promise.all([
      this.prisma.platformInvoice.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.platformInvoice.count({ where }),
      this.prisma.platformInvoice.aggregate({
        where,
        _sum: { totalPaise: true, totalTaxPaise: true, taxablePaise: true },
      }),
    ]);

    return {
      items: items.map((inv) => ({
        ...inv,
        gstRate: Number(inv.gstRate),
      })),
      total,
      page,
      limit,
      summary: {
        totalPaise: agg._sum.totalPaise || 0,
        totalTaxPaise: agg._sum.totalTaxPaise || 0,
        taxablePaise: agg._sum.taxablePaise || 0,
      },
    };
  }

  async listBusinessInvoices(principal: AuthPrincipal, businessId: string) {
    if (principal.platformRole !== "SUPER_ADMIN") {
      const member = await this.prisma.membership.findFirst({
        where: {
          userId: principal.userId,
          businessId,
          isActive: true,
          deletedAt: null,
        },
      });
      if (!member) {
        throw new ForbiddenException("Access denied to this business's invoices.");
      }
    }
    return this.listInvoices({ businessId, page: 1, limit: 50 });
  }

  async getInvoice(id: string) {
    const inv = await this.prisma.platformInvoice.findUnique({ where: { id } });
    if (!inv) throw new NotFoundException("Platform invoice not found.");
    return { ...inv, gstRate: Number(inv.gstRate) };
  }

  async updateInvoice(
    id: string,
    patch: Partial<IssuePlatformInvoiceInput> & {
      sellerSnapshot?: Partial<PlatformSellerSnapshot>;
    },
  ) {
    const existing = await this.getInvoice(id);
    const gstEnabled =
      typeof patch.gstEnabled === "boolean" ? patch.gstEnabled : existing.gstEnabled;
    const gstRate = gstEnabled
      ? typeof patch.gstRate === "number"
        ? patch.gstRate
        : existing.gstRate
      : 0;
    const taxMode: "CGST_SGST" | "IGST" | "NONE" = !gstEnabled
      ? "NONE"
      : (patch.taxMode as "CGST_SGST" | "IGST" | "NONE") ||
        (existing.taxMode === "NONE" ? "CGST_SGST" : (existing.taxMode as "CGST_SGST" | "IGST"));

    const items = (
      patch.items && patch.items.length > 0
        ? patch.items
        : (existing.items as unknown as PlatformInvoiceItem[])
    ).map((item) => ({
      description: item.description,
      subtitle: item.subtitle,
      sacCode: item.sacCode || "997331",
      qtyLabel: item.qtyLabel || "1 Year",
      ratePaise: Math.max(0, Math.round(item.ratePaise || 0)),
      discountPaise: Math.max(0, Math.round(item.discountPaise || 0)),
      taxablePaise: Math.max(0, Math.round(item.taxablePaise || 0)),
    }));

    const totals = this.computeTotals(items, gstEnabled, gstRate, taxMode);
    const prevSeller = (existing.sellerSnapshot || {}) as Record<string, unknown>;
    const nextSeller = patch.sellerSnapshot
      ? { ...prevSeller, ...patch.sellerSnapshot }
      : prevSeller;

    await this.prisma.platformInvoice.update({
      where: { id },
      data: {
        gstEnabled,
        taxMode,
        gstRate: new Prisma.Decimal(gstRate),
        status: patch.status ? patch.status.toUpperCase() : existing.status,
        placeOfSupply: patch.placeOfSupply ?? existing.placeOfSupply,
        reverseCharge:
          typeof patch.reverseCharge === "boolean"
            ? patch.reverseCharge
            : existing.reverseCharge,
        buyerLegalName: patch.buyerLegalName ?? existing.buyerLegalName,
        buyerTradeName:
          patch.buyerTradeName !== undefined
            ? patch.buyerTradeName
            : existing.buyerTradeName,
        buyerAddress: patch.buyerAddress ?? existing.buyerAddress,
        buyerGstin:
          patch.buyerGstin !== undefined
            ? patch.buyerGstin?.trim().toUpperCase() || null
            : existing.buyerGstin,
        buyerState: patch.buyerState ?? existing.buyerState,
        buyerContactName:
          patch.buyerContactName !== undefined
            ? patch.buyerContactName
            : existing.buyerContactName,
        buyerContactPhone:
          patch.buyerContactPhone !== undefined
            ? patch.buyerContactPhone
            : existing.buyerContactPhone,
        buyerContactEmail:
          patch.buyerContactEmail !== undefined
            ? patch.buyerContactEmail
            : existing.buyerContactEmail,
        buyerHeylaneId:
          patch.buyerHeylaneId !== undefined
            ? patch.buyerHeylaneId
            : existing.buyerHeylaneId,
        sellerSnapshot: nextSeller as Prisma.InputJsonValue,
        items: items as unknown as Prisma.InputJsonValue,
        ...totals,
        paymentStatusLabel:
          patch.paymentStatusLabel ?? existing.paymentStatusLabel,
        paymentMethod:
          patch.paymentMethod !== undefined
            ? patch.paymentMethod
            : existing.paymentMethod,
        gatewayPaymentId:
          patch.gatewayPaymentId !== undefined
            ? patch.gatewayPaymentId
            : existing.gatewayPaymentId,
        gatewayOrderId:
          patch.gatewayOrderId !== undefined
            ? patch.gatewayOrderId
            : existing.gatewayOrderId,
        notes: (patch.notes ?? existing.notes) as Prisma.InputJsonValue,
      },
    });
    return this.getInvoice(id);
  }

  async renderInvoiceHtmlById(
    id: string,
    opts?: { autoPrint?: boolean; embeddedPreview?: boolean; principal?: AuthPrincipal },
  ) {
    const inv = await this.getInvoice(id);
    if (opts?.principal && opts.principal.platformRole !== "SUPER_ADMIN") {
      if (!inv.businessId) {
        throw new ForbiddenException("Access denied.");
      }
      const member = await this.prisma.membership.findFirst({
        where: {
          userId: opts.principal.userId,
          businessId: inv.businessId,
          isActive: true,
          deletedAt: null,
        },
      });
      if (!member) {
        throw new ForbiddenException("Access denied to this invoice.");
      }
    }
    const cfg = await this.getConfig();
    const fallbackSeller = this.buildSellerSnapshot(cfg);
    const snapshot = (inv.sellerSnapshot || {}) as Partial<PlatformSellerSnapshot>;
    const seller: PlatformSellerSnapshot = {
      ...fallbackSeller,
      ...snapshot,
    };

    return renderPlatformInvoiceHtml({
      invoiceNumber: inv.invoiceNumber,
      invoiceDate: inv.invoiceDate,
      status: inv.status,
      gstEnabled: inv.gstEnabled,
      taxMode: inv.taxMode,
      gstRate: inv.gstRate,
      placeOfSupply: inv.placeOfSupply,
      reverseCharge: inv.reverseCharge,
      buyerLegalName: inv.buyerLegalName,
      buyerTradeName: inv.buyerTradeName,
      buyerAddress: inv.buyerAddress,
      buyerGstin: inv.buyerGstin,
      buyerState: inv.buyerState,
      buyerContactName: inv.buyerContactName,
      buyerContactPhone: inv.buyerContactPhone,
      buyerContactEmail: inv.buyerContactEmail,
      buyerHeylaneId: inv.buyerHeylaneId,
      seller,
      items: (inv.items as unknown as PlatformInvoiceItem[]) || [],
      taxablePaise: inv.taxablePaise,
      discountPaise: inv.discountPaise,
      cgstPaise: inv.cgstPaise,
      sgstPaise: inv.sgstPaise,
      igstPaise: inv.igstPaise,
      totalTaxPaise: inv.totalTaxPaise,
      totalPaise: inv.totalPaise,
      amountInWords: inv.amountInWords,
      paymentStatusLabel: inv.paymentStatusLabel,
      paidOn: inv.paidOn,
      paymentMethod: inv.paymentMethod,
      gatewayPaymentId: inv.gatewayPaymentId,
      gatewayOrderId: inv.gatewayOrderId,
      notes: Array.isArray(inv.notes) ? (inv.notes as string[]) : [],
      autoPrint: opts?.autoPrint,
      embeddedPreview: opts?.embeddedPreview,
    });
  }

  async renderPreviewHtml(mode: "gst_registered" | "gst_unregistered" | "non_gst") {
    const cfg = await this.getConfig();
    const seller = this.buildSellerSnapshot(cfg);
    const gstEnabled = mode !== "non_gst";
    const gstRate = gstEnabled ? cfg.defaultGstRate : 0;
    const taxMode = gstEnabled ? "CGST_SGST" : "NONE";
    const items: PlatformInvoiceItem[] = [
      {
        description: "HeyLane Lane Pro · annual subscription",
        subtitle:
          "Plan period 17 Dec 2026 to 16 Dec 2027 · 1,000 loyalty customers, 200 members, 15 km offer radius",
        sacCode: cfg.defaultSacCode || "997331",
        qtyLabel: "1 Year",
        ratePaise: 1200000,
        discountPaise: 0,
        taxablePaise: 1200000,
      },
    ];
    const totals = this.computeTotals(items, gstEnabled, gstRate, taxMode);
    const stateLabel = `${cfg.sellerState} (${cfg.sellerStateCode})`;

    const previewBadge =
      mode === "gst_registered"
        ? `SAMPLE · Registered business in ${cfg.sellerState} · CGST + SGST`
        : mode === "gst_unregistered"
          ? `SAMPLE · Unregistered business in ${cfg.sellerState} · CGST + SGST`
          : `SAMPLE · Non-GST invoice · No tax`;

    return renderPlatformInvoiceHtml({
      invoiceNumber: `${cfg.invoicePrefix}/${mode === "gst_registered" ? "000001" : mode === "gst_unregistered" ? "000002" : "000003"}`,
      invoiceDate: new Date(),
      status: "PAID",
      gstEnabled,
      taxMode,
      gstRate,
      placeOfSupply: stateLabel,
      reverseCharge: cfg.reverseCharge,
      buyerLegalName:
        mode === "gst_registered"
          ? "Sample Café Private Limited"
          : "Sample Salon",
      buyerTradeName: mode === "gst_registered" ? "Sample Café" : null,
      buyerAddress:
        mode === "gst_registered"
          ? "Plot 12, Sample Road, Patia, Bhubaneswar, Odisha 751024"
          : "Shop 4, Sample Market, Saheed Nagar, Bhubaneswar, Odisha 751007",
      buyerGstin:
        mode === "gst_registered" ? "21AAAAA0000A1Z5" : null,
      buyerState: stateLabel,
      buyerContactName: "Sample Owner",
      buyerContactPhone: "+91 98XXX XX210",
      buyerContactEmail: "owner@samplecafe.in",
      buyerHeylaneId: mode === "gst_registered" ? "HLB-000123" : "HLB-000124",
      seller,
      items,
      ...totals,
      paymentStatusLabel: "Paid in full",
      paidOn: new Date(),
      paymentMethod: "UPI via Razorpay",
      gatewayPaymentId: "pay_SAMPLE00000001",
      gatewayOrderId: "order_SAMPLE00000001",
      notes: gstEnabled ? cfg.notes : DEFAULT_NOTES_NONGST,
      previewBadge,
      embeddedPreview: true,
    });
  }

  async sendInvoiceEmail(
    id: string,
    overrideEmail?: string,
    principal?: AuthPrincipal,
  ) {
    const inv = await this.getInvoice(id);
    if (principal && principal.platformRole !== "SUPER_ADMIN") {
      if (!inv.businessId) {
        throw new ForbiddenException("Access denied.");
      }
      const member = await this.prisma.membership.findFirst({
        where: {
          userId: principal.userId,
          businessId: inv.businessId,
          isActive: true,
          deletedAt: null,
        },
      });
      if (!member) {
        throw new ForbiddenException("Access denied to this invoice.");
      }
    }
    const recipient = (overrideEmail || inv.buyerContactEmail || "").trim();
    if (!recipient) {
      throw new BadRequestException("No recipient email address on this invoice.");
    }

    const html = await this.renderInvoiceHtmlById(id, { embeddedPreview: true });
    const smtpHost = (
      process.env.SMTP_HOST ||
      process.env.EMAIL_SMTP_HOST ||
      ""
    ).trim();
    const smtpPort = Number(
      process.env.SMTP_PORT || process.env.EMAIL_SMTP_PORT || 587,
    );
    const smtpUser = (
      process.env.SMTP_USER ||
      process.env.EMAIL_SMTP_USER ||
      ""
    ).trim();
    const smtpPass = (
      process.env.SMTP_PASS ||
      process.env.EMAIL_SMTP_PASS ||
      ""
    ).trim();
    const rawFrom = (
      process.env.SMTP_FROM ||
      process.env.EMAIL_FROM ||
      ""
    ).trim();
    const smtpFrom =
      rawFrom && !/example\.com/i.test(rawFrom)
        ? rawFrom
        : `HeyLane Billing <${smtpUser || "contact@logisaar.com"}>`;

    const hasPlaceholderConfig =
      !smtpHost ||
      !smtpUser ||
      !smtpPass ||
      /example\.com$/i.test(smtpHost) ||
      /example\.com$/i.test(smtpUser) ||
      /^(your[-_]|replace|change[-_]me)/i.test(smtpPass);

    if (hasPlaceholderConfig) {
      await this.prisma.platformInvoice.update({
        where: { id },
        data: {
          emailedTo: recipient,
          emailStatus: "SKIPPED_NO_SMTP",
          emailError:
            "Configure real EMAIL_SMTP_HOST, EMAIL_SMTP_PORT, EMAIL_SMTP_USER, EMAIL_SMTP_PASS, and EMAIL_FROM in apps/api/.env",
        },
      });
      this.logger.warn(
        `[InvoiceEmail] Skipped sending ${inv.invoiceNumber} to ${recipient} (live SMTP credentials not configured).`,
      );
      return {
        sent: false,
        emailStatus: "SKIPPED_NO_SMTP",
        recipient,
        message:
          "Invoice saved. Configure live EMAIL_SMTP_HOST, EMAIL_SMTP_USER, and EMAIL_SMTP_PASS in apps/api/.env to deliver emails.",
      };
    }

    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: { user: smtpUser, pass: smtpPass },
      });

      const docTitle = inv.gstEnabled ? "Tax Invoice" : "Invoice";
      await transporter.sendMail({
        from: smtpFrom,
        to: recipient,
        subject: `HeyLane Business ${docTitle} ${inv.invoiceNumber}`,
        text: `Thank you for registering with HeyLane Business. Your ${docTitle} ${inv.invoiceNumber} for ₹${(inv.totalPaise / 100).toFixed(2)} is attached.`,
        html,
        attachments: [
          {
            filename: `${inv.invoiceNumber.replace(/[^A-Za-z0-9_-]/g, "_")}.html`,
            content: html,
            contentType: "text/html",
          },
        ],
      });

      await this.prisma.platformInvoice.update({
        where: { id },
        data: {
          emailedTo: recipient,
          emailedAt: new Date(),
          emailStatus: "SENT",
          emailError: null,
        },
      });

      return { sent: true, emailStatus: "SENT", recipient };
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      await this.prisma.platformInvoice.update({
        where: { id },
        data: {
          emailedTo: recipient,
          emailStatus: "FAILED",
          emailError: msg.slice(0, 480),
        },
      });
      this.logger.error(
        `[InvoiceEmail] Failed sending ${inv.invoiceNumber} to ${recipient}: ${msg}`,
      );
      return { sent: false, emailStatus: "FAILED", recipient, message: msg };
    }
  }
}
