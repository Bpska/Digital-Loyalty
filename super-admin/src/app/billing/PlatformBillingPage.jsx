import React, { useCallback, useEffect, useState } from "react";
import {
  Download,
  Mail,
  Plus,
  RefreshCw,
  Save,
  Search,
  FileText,
  Sliders,
  Tag,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
} from "lucide-react";
import { adminService } from "../../services/adminService";
import { apiError } from "../../lib/api";
import { formatCurrency, formatDate } from "../../lib/utils";
import { Button } from "../../components/ui/Button";
import { Input, Select } from "../../components/ui/Input";
import { Modal } from "../../components/ui/Modal";

const money = (paise) => formatCurrency((paise || 0) / 100);

const blankInvoice = {
  gstEnabled: true,
  taxMode: "CGST_SGST",
  gstRate: 18,
  status: "PAID",
  buyerLegalName: "",
  buyerTradeName: "",
  buyerAddress: "",
  buyerGstin: "",
  buyerState: "Odisha (21)",
  buyerContactName: "",
  buyerContactPhone: "",
  buyerContactEmail: "",
  buyerHeylaneId: "",
  description: "HeyLane Lane Pro · annual subscription",
  subtitle: "Plan period · 1,000 loyalty customers, 200 members, 15 km offer radius",
  sacCode: "997331",
  qtyLabel: "1 Year",
  rateInr: "12000",
  discountInr: "0",
  paymentStatusLabel: "Paid in full",
  paymentMethod: "UPI via Razorpay",
  gatewayPaymentId: "",
  gatewayOrderId: "",
  sendEmail: true,
};

const blankPlanForm = {
  id: null,
  name: "",
  priceAnnual: "",
  priceMonthly: "",
  goal: "",
  audience: "",
  cta: "",
  badge: "",
  highlighted: false,
  customPricing: false,
  includes: "",
  sacCode: "997331",
  summarySubtitle: "",
  highlightNote: "",
  sortOrder: "0",
  featuresText: "",
  isActive: true,
};

export function PlatformBillingPage() {
  const [tab, setTab] = useState("invoices");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Invoices state
  const [invoicesData, setInvoicesData] = useState({ items: [], total: 0, summary: {} });
  const [search, setSearch] = useState("");
  const [gstFilter, setGstFilter] = useState("");
  const [issueOpen, setIssueOpen] = useState(false);
  const [issueForm, setIssueForm] = useState(blankInvoice);
  const [editingInvoiceId, setEditingInvoiceId] = useState(null);
  const [savingInvoice, setSavingInvoice] = useState(false);
  const [busyId, setBusyId] = useState("");

  // Config & Preview state
  const [config, setConfig] = useState(null);
  const [savingConfig, setSavingConfig] = useState(false);
  const [previewMode, setPreviewMode] = useState("gst_registered");
  const [previewHtml, setPreviewHtml] = useState("");
  const [previewLoading, setPreviewLoading] = useState(false);

  // Plans state (Landing Page Pricing)
  const [plans, setPlans] = useState([]);
  const [planModal, setPlanModal] = useState(false);
  const [planForm, setPlanForm] = useState(blankPlanForm);
  const [savingPlan, setSavingPlan] = useState(false);

  const loadInvoices = useCallback(async () => {
    const res = await adminService.getPlatformInvoices({
      search: search.trim() || undefined,
      gstEnabled: gstFilter || undefined,
      limit: 50,
    });
    setInvoicesData(res || { items: [], total: 0, summary: {} });
  }, [search, gstFilter]);

  const loadPreview = useCallback(async (mode) => {
    setPreviewLoading(true);
    try {
      const html = await adminService.getPlatformInvoicePreviewHtml(mode);
      setPreviewHtml(typeof html === "string" ? html : "");
    } catch {
      setPreviewHtml("");
    } finally {
      setPreviewLoading(false);
    }
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [cfg, invs, planList] = await Promise.all([
        adminService.getPlatformBillingConfig(),
        adminService.getPlatformInvoices({
          search: search.trim() || undefined,
          gstEnabled: gstFilter || undefined,
          limit: 50,
        }),
        adminService.getSubscriptionPlans(),
      ]);
      setConfig(cfg);
      setInvoicesData(invs || { items: [], total: 0, summary: {} });
      setPlans(Array.isArray(planList) ? planList : []);
    } catch (e) {
      setError(apiError(e));
    } finally {
      setLoading(false);
    }
  }, [search, gstFilter]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (tab === "template") {
      loadPreview(previewMode);
    }
  }, [tab, previewMode, loadPreview]);

  async function openInvoiceWindow(id, autoPrint = false) {
    setBusyId(id);
    setError("");
    try {
      const html = await adminService.getPlatformInvoiceHtml(id, autoPrint);
      const win = window.open("", "_blank");
      if (!win) {
        setError("Pop-up blocked. Please allow pop-ups to view/download the invoice PDF.");
        return;
      }
      win.document.open();
      win.document.write(html);
      win.document.close();
    } catch (e) {
      setError(apiError(e));
    } finally {
      setBusyId("");
    }
  }

  async function handleEmailInvoice(inv) {
    setBusyId(inv.id);
    setError("");
    setNotice("");
    try {
      const res = await adminService.emailPlatformInvoice(inv.id);
      if (res?.sent) {
        setNotice(`Invoice ${inv.invoiceNumber} emailed to ${res.recipient}.`);
      } else {
        setNotice(res?.message || `Email status: ${res?.emailStatus}`);
      }
      await loadInvoices();
    } catch (e) {
      setError(apiError(e));
    } finally {
      setBusyId("");
    }
  }

  function openCreateInvoice() {
    setEditingInvoiceId(null);
    setIssueForm({
      ...blankInvoice,
      gstEnabled: config ? Boolean(config.gstEnabled) : true,
      gstRate: config ? Number(config.defaultGstRate || 18) : 18,
      sacCode: config?.defaultSacCode || "997331",
      buyerState: config
        ? `${config.sellerState || "Odisha"} (${config.sellerStateCode || "21"})`
        : "Odisha (21)",
    });
    setIssueOpen(true);
  }

  function openEditInvoice(inv) {
    const first = Array.isArray(inv.items) && inv.items[0] ? inv.items[0] : {};
    setEditingInvoiceId(inv.id);
    setIssueForm({
      gstEnabled: Boolean(inv.gstEnabled),
      taxMode: inv.taxMode || "CGST_SGST",
      gstRate: Number(inv.gstRate || 0),
      status: inv.status || "PAID",
      buyerLegalName: inv.buyerLegalName || "",
      buyerTradeName: inv.buyerTradeName || "",
      buyerAddress: inv.buyerAddress || "",
      buyerGstin: inv.buyerGstin || "",
      buyerState: inv.buyerState || "Odisha (21)",
      buyerContactName: inv.buyerContactName || "",
      buyerContactPhone: inv.buyerContactPhone || "",
      buyerContactEmail: inv.buyerContactEmail || "",
      buyerHeylaneId: inv.buyerHeylaneId || "",
      description: first.description || "HeyLane Business Subscription",
      subtitle: first.subtitle || "",
      sacCode: first.sacCode || "997331",
      qtyLabel: first.qtyLabel || "1 Year",
      rateInr: String((first.ratePaise || 0) / 100),
      discountInr: String((first.discountPaise || 0) / 100),
      paymentStatusLabel: inv.paymentStatusLabel || "Paid in full",
      paymentMethod: inv.paymentMethod || "",
      gatewayPaymentId: inv.gatewayPaymentId || "",
      gatewayOrderId: inv.gatewayOrderId || "",
      sendEmail: false,
    });
    setIssueOpen(true);
  }

  async function saveInvoice(e) {
    e.preventDefault();
    setSavingInvoice(true);
    setError("");
    setNotice("");
    try {
      const ratePaise = Math.round(Number(issueForm.rateInr || 0) * 100);
      const discountPaise = Math.round(Number(issueForm.discountInr || 0) * 100);
      const taxablePaise = Math.max(0, ratePaise - discountPaise);
      const payload = {
        gstEnabled: Boolean(issueForm.gstEnabled),
        taxMode: issueForm.gstEnabled ? issueForm.taxMode : "NONE",
        gstRate: issueForm.gstEnabled ? Number(issueForm.gstRate || 18) : 0,
        status: issueForm.status,
        placeOfSupply: issueForm.buyerState,
        buyerLegalName: issueForm.buyerLegalName.trim(),
        buyerTradeName: issueForm.buyerTradeName.trim() || null,
        buyerAddress: issueForm.buyerAddress.trim(),
        buyerGstin: issueForm.buyerGstin.trim() || null,
        buyerState: issueForm.buyerState.trim(),
        buyerContactName: issueForm.buyerContactName.trim() || null,
        buyerContactPhone: issueForm.buyerContactPhone.trim() || null,
        buyerContactEmail: issueForm.buyerContactEmail.trim() || null,
        buyerHeylaneId: issueForm.buyerHeylaneId.trim() || null,
        items: [
          {
            description: issueForm.description.trim(),
            subtitle: issueForm.subtitle.trim() || undefined,
            sacCode: issueForm.sacCode.trim() || "997331",
            qtyLabel: issueForm.qtyLabel.trim() || "1 Year",
            ratePaise,
            discountPaise,
            taxablePaise,
          },
        ],
        paymentStatusLabel: issueForm.paymentStatusLabel.trim(),
        paymentMethod: issueForm.paymentMethod.trim() || null,
        gatewayPaymentId: issueForm.gatewayPaymentId.trim() || null,
        gatewayOrderId: issueForm.gatewayOrderId.trim() || null,
        sendEmail: Boolean(issueForm.sendEmail),
      };

      if (editingInvoiceId) {
        await adminService.updatePlatformInvoice(editingInvoiceId, payload);
        setNotice("Invoice updated successfully.");
      } else {
        const created = await adminService.issuePlatformInvoice(payload);
        setNotice(`Issued invoice ${created.invoiceNumber}.`);
      }
      setIssueOpen(false);
      await loadInvoices();
    } catch (err) {
      setError(apiError(err));
    } finally {
      setSavingInvoice(false);
    }
  }

  async function saveBillingConfig(e) {
    e.preventDefault();
    if (!config) return;
    setSavingConfig(true);
    setError("");
    setNotice("");
    try {
      const updated = await adminService.updatePlatformBillingConfig({
        gstEnabled: Boolean(config.gstEnabled),
        defaultGstRate: Number(config.defaultGstRate || 18),
        invoicePrefix: config.invoicePrefix,
        nextSequence: Number(config.nextSequence || 1),
        defaultSacCode: config.defaultSacCode,
        sellerName: config.sellerName,
        sellerAddress: config.sellerAddress,
        sellerGstin: config.sellerGstin,
        sellerPan: config.sellerPan,
        sellerCin: config.sellerCin,
        sellerState: config.sellerState,
        sellerStateCode: config.sellerStateCode,
        sellerEmail: config.sellerEmail,
        sellerPhone: config.sellerPhone,
        sellerWebsite: config.sellerWebsite,
        signatoryLabel: config.signatoryLabel,
        reverseCharge: Boolean(config.reverseCharge),
        notes: Array.isArray(config.notes) ? config.notes : [],
        footerDisclaimer: config.footerDisclaimer,
        footerBrandLine: config.footerBrandLine,
        landingPricingConfig: config.landingPricingConfig,
      });
      setConfig(updated);
      setNotice("Billing template, GST settings, and landing page pricing saved.");
      if (tab === "template") {
        await loadPreview(previewMode);
      }
    } catch (err) {
      setError(apiError(err));
    } finally {
      setSavingConfig(false);
    }
  }

  function openPlanEditor(plan = null) {
    if (!plan) {
      setPlanForm(blankPlanForm);
    } else {
      const limits = plan.limits && typeof plan.limits === "object" ? plan.limits : {};
      const features = Array.isArray(plan.features) ? plan.features : [];
      setPlanForm({
        id: plan.id,
        name: plan.name || "",
        priceAnnual: String(plan.priceYearly ?? Number(plan.priceMonthly || 0) * 12),
        priceMonthly: String(plan.priceMonthly ?? ""),
        goal: String(limits.goal || ""),
        audience: String(limits.audience || ""),
        cta: String(limits.cta || `Explore ${plan.name}`),
        badge: String(limits.badge || ""),
        highlighted: Boolean(limits.highlighted),
        customPricing: Boolean(limits.customPricing),
        includes: String(limits.includes || ""),
        sacCode: String(limits.sacCode || "997331"),
        summarySubtitle: String(limits.summarySubtitle || ""),
        highlightNote: String(limits.highlightNote || limits.delta || ""),
        sortOrder: String(limits.sortOrder ?? 0),
        featuresText: features.join("\n"),
        isActive: plan.isActive !== false,
      });
    }
    setPlanModal(true);
  }

  async function savePlan(e) {
    e.preventDefault();
    setSavingPlan(true);
    setError("");
    setNotice("");
    try {
      const priceYearly = planForm.customPricing ? 0 : Number(planForm.priceAnnual || 0);
      const priceMonthly = planForm.customPricing
        ? 0
        : planForm.priceMonthly !== ""
          ? Number(planForm.priceMonthly)
          : Math.round(priceYearly / 12);
      const payload = {
        name: planForm.name.trim(),
        priceMonthly,
        priceYearly,
        isActive: Boolean(planForm.isActive),
        features: planForm.featuresText
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        limits: {
          goal: planForm.goal.trim(),
          audience: planForm.audience.trim(),
          cta: planForm.cta.trim() || `Explore ${planForm.name.trim()}`,
          badge: planForm.badge.trim(),
          highlighted: Boolean(planForm.highlighted),
          customPricing: Boolean(planForm.customPricing),
          includes: planForm.includes.trim(),
          sacCode: planForm.sacCode.trim() || "997331",
          summarySubtitle: planForm.summarySubtitle.trim(),
          highlightNote: planForm.highlightNote.trim(),
          sortOrder: Number(planForm.sortOrder || 0),
        },
      };
      if (planForm.id) {
        await adminService.updateSubscriptionPlan(planForm.id, payload);
        setNotice(`Plan "${payload.name}" updated on landing page & billing.`);
      } else {
        await adminService.createSubscriptionPlan(payload);
        setNotice(`Plan "${payload.name}" created.`);
      }
      setPlanModal(false);
      await loadAll();
    } catch (err) {
      setError(apiError(err));
    } finally {
      setSavingPlan(false);
    }
  }

  async function togglePlanVisibility(plan) {
    setError("");
    setNotice("");
    const nextActive = !plan.isActive;
    try {
      await adminService.updateSubscriptionPlan(plan.id, { isActive: nextActive });
      setNotice(
        nextActive
          ? `Plan "${plan.name}" is now Live on HeyLane.`
          : `Plan "${plan.name}" is now Hidden from HeyLane.`,
      );
      await loadAll();
    } catch (err) {
      setError(apiError(err));
    }
  }

  async function deletePlanPermanently(plan) {
    if (
      !window.confirm(
        `Permanently delete plan "${plan.name}"? This cannot be undone.`,
      )
    ) {
      return;
    }
    setError("");
    setNotice("");
    try {
      await adminService.deleteSubscriptionPlan(plan.id, true);
      setNotice(`Plan "${plan.name}" deleted completely.`);
      await loadAll();
    } catch (err) {
      setError(apiError(err));
    }
  }

  const landingCfg = config?.landingPricingConfig || {};

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <span className="eyebrow">HEYLANE MASTER BILLING & PRICING</span>
          <h1>
            Billing, Invoices &amp; Pricing<span className="title-dot">.</span>
          </h1>
          <p>
            Control the public landing page pricing structure, customize GST &amp; Non-GST
            invoice templates, and download or email every business bill.
          </p>
        </div>
        <div className="heading-actions">
          <Button variant="secondary" icon={RefreshCw} onClick={loadAll} disabled={loading}>
            Refresh
          </Button>
          <Button icon={Plus} onClick={openCreateInvoice}>
            Issue Custom Bill
          </Button>
        </div>
      </div>

      {/* Mode Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        <Button
          variant={tab === "invoices" ? "primary" : "secondary"}
          icon={FileText}
          onClick={() => setTab("invoices")}
        >
          Business Bills &amp; Invoices ({invoicesData.total || 0})
        </Button>
        <Button
          variant={tab === "template" ? "primary" : "secondary"}
          icon={Sliders}
          onClick={() => setTab("template")}
        >
          Invoice Template &amp; GST Studio
        </Button>
        <Button
          variant={tab === "pricing" ? "primary" : "secondary"}
          icon={Tag}
          onClick={() => setTab("pricing")}
        >
          Landing Page Pricing Control ({plans.length})
        </Button>
      </div>

      {error && (
        <div className="master-error" role="alert">
          {error}
        </div>
      )}
      {notice && (
        <div
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900"
          role="status"
        >
          {notice}
        </div>
      )}

      {/* TAB 1: INVOICES */}
      {tab === "invoices" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="panel panel-body">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Total Billed
              </div>
              <div className="mt-1 text-2xl font-bold text-emerald-950">
                {money(invoicesData.summary?.totalPaise)}
              </div>
            </div>
            <div className="panel panel-body">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Taxable Value
              </div>
              <div className="mt-1 text-2xl font-bold text-slate-900">
                {money(invoicesData.summary?.taxablePaise)}
              </div>
            </div>
            <div className="panel panel-body">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Total GST Collected
              </div>
              <div className="mt-1 text-2xl font-bold text-emerald-700">
                {money(invoicesData.summary?.totalTaxPaise)}
              </div>
            </div>
          </div>

          <section className="panel panel-body space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex-1 min-w-[220px]">
                <Input
                  placeholder="Search invoice no, business, email, GSTIN..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  icon={Search}
                />
              </div>
              <Select
                value={gstFilter}
                onChange={(e) => setGstFilter(e.target.value)}
                style={{ width: "180px" }}
              >
                <option value="">All Billing Modes</option>
                <option value="true">GST Invoices Only</option>
                <option value="false">Non-GST Bills Only</option>
              </Select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                    <th className="py-2.5 pr-3">Invoice No.</th>
                    <th className="py-2.5 pr-3">Business / Buyer</th>
                    <th className="py-2.5 pr-3">Mode</th>
                    <th className="py-2.5 pr-3">Date</th>
                    <th className="py-2.5 pr-3 text-right">Total</th>
                    <th className="py-2.5 pr-3">Email</th>
                    <th className="py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(invoicesData.items || []).map((inv) => (
                    <tr key={inv.id} className="hover:bg-slate-50/70">
                      <td className="py-3 pr-3 font-semibold text-emerald-950">
                        <div>{inv.invoiceNumber}</div>
                        <span className="text-xs font-normal text-slate-500">
                          {inv.buyerHeylaneId || ""}
                        </span>
                      </td>
                      <td className="py-3 pr-3">
                        <div className="font-semibold text-slate-900">
                          {inv.buyerLegalName}
                        </div>
                        <div className="text-xs text-slate-500">
                          {inv.buyerContactEmail || inv.buyerContactPhone || "—"}
                        </div>
                      </td>
                      <td className="py-3 pr-3">
                        <span
                          className={`status-label ${inv.gstEnabled ? "green" : "neutral"}`}
                        >
                          {inv.gstEnabled ? `GST ${inv.gstRate}%` : "Non-GST"}
                        </span>
                      </td>
                      <td className="py-3 pr-3 text-slate-600">
                        {formatDate(inv.invoiceDate)}
                      </td>
                      <td className="py-3 pr-3 text-right font-bold text-slate-900">
                        {money(inv.totalPaise)}
                      </td>
                      <td className="py-3 pr-3">
                        <span
                          className={`status-label ${
                            inv.emailStatus === "SENT"
                              ? "green"
                              : inv.emailStatus === "FAILED"
                                ? "red"
                                : "neutral"
                          }`}
                          title={inv.emailError || ""}
                        >
                          {inv.emailStatus}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="secondary"
                            icon={Eye}
                            onClick={() => openInvoiceWindow(inv.id, false)}
                            disabled={busyId === inv.id}
                          >
                            View
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            icon={Download}
                            onClick={() => openInvoiceWindow(inv.id, true)}
                            disabled={busyId === inv.id}
                          >
                            PDF
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            icon={Pencil}
                            onClick={() => openEditInvoice(inv)}
                          >
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            icon={Mail}
                            onClick={() => handleEmailInvoice(inv)}
                            disabled={busyId === inv.id || !inv.buyerContactEmail}
                          >
                            Email
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {!loading && (!invoicesData.items || invoicesData.items.length === 0) && (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-500">
                        No invoices generated yet. Register a business or click &ldquo;Issue Custom Bill&rdquo;.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: INVOICE TEMPLATE & GST STUDIO */}
      {tab === "template" && config && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={saveBillingConfig}
            className="panel panel-body space-y-4 xl:col-span-5"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="font-bold text-base text-slate-900">
                  Invoice &amp; GST Configuration
                </h2>
                <p className="text-xs text-slate-500">
                  Applies to every automatic registration bill &amp; subscription invoice.
                </p>
              </div>
              <Button type="submit" icon={Save} disabled={savingConfig}>
                {savingConfig ? "Saving..." : "Save"}
              </Button>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 flex items-center justify-between gap-3">
              <div>
                <div className="font-semibold text-sm text-emerald-950">
                  Default GST Billing Mode
                </div>
                <div className="text-xs text-emerald-800">
                  ON = GST Tax Invoice (CGST+SGST / IGST) · OFF = Non-GST Invoice
                </div>
              </div>
              <label className="inline-flex items-center gap-2 cursor-pointer font-semibold text-sm">
                <input
                  type="checkbox"
                  checked={Boolean(config.gstEnabled)}
                  onChange={(e) =>
                    setConfig({ ...config, gstEnabled: e.target.checked })
                  }
                />
                {config.gstEnabled ? "GST ON" : "Non-GST"}
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Default GST Rate (%)
                </label>
                <Input
                  type="number"
                  step="0.01"
                  value={config.defaultGstRate}
                  onChange={(e) =>
                    setConfig({ ...config, defaultGstRate: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  SAC / HSN Code
                </label>
                <Input
                  value={config.defaultSacCode || ""}
                  onChange={(e) =>
                    setConfig({ ...config, defaultSacCode: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Invoice Prefix
                </label>
                <Input
                  value={config.invoicePrefix || ""}
                  onChange={(e) =>
                    setConfig({ ...config, invoicePrefix: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Next Invoice Sequence
                </label>
                <Input
                  type="number"
                  min={1}
                  value={config.nextSequence || 1}
                  onChange={(e) =>
                    setConfig({ ...config, nextSequence: e.target.value })
                  }
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Sold By (Legal Company Name)
              </label>
              <Input
                value={config.sellerName || ""}
                onChange={(e) =>
                  setConfig({ ...config, sellerName: e.target.value })
                }
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Seller Address
              </label>
              <textarea
                rows={2}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={config.sellerAddress || ""}
                onChange={(e) =>
                  setConfig({ ...config, sellerAddress: e.target.value })
                }
              />
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Seller GSTIN
                </label>
                <Input
                  value={config.sellerGstin || ""}
                  placeholder="21XXXXX..."
                  onChange={(e) =>
                    setConfig({ ...config, sellerGstin: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  PAN
                </label>
                <Input
                  value={config.sellerPan || ""}
                  onChange={(e) =>
                    setConfig({ ...config, sellerPan: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  CIN
                </label>
                <Input
                  value={config.sellerCin || ""}
                  onChange={(e) =>
                    setConfig({ ...config, sellerCin: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  State
                </label>
                <Input
                  value={config.sellerState || ""}
                  onChange={(e) =>
                    setConfig({ ...config, sellerState: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  State Code
                </label>
                <Input
                  value={config.sellerStateCode || ""}
                  onChange={(e) =>
                    setConfig({ ...config, sellerStateCode: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Contact Email
                </label>
                <Input
                  value={config.sellerEmail || ""}
                  onChange={(e) =>
                    setConfig({ ...config, sellerEmail: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Contact Phone
                </label>
                <Input
                  value={config.sellerPhone || ""}
                  onChange={(e) =>
                    setConfig({ ...config, sellerPhone: e.target.value })
                  }
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Invoice Notes (one per line)
              </label>
              <textarea
                rows={3}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={(Array.isArray(config.notes) ? config.notes : []).join("\n")}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    notes: e.target.value.split("\n"),
                  })
                }
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Signatory Label
                </label>
                <Input
                  value={config.signatoryLabel || ""}
                  onChange={(e) =>
                    setConfig({ ...config, signatoryLabel: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Footer Brand Line
                </label>
                <Input
                  value={config.footerBrandLine || ""}
                  onChange={(e) =>
                    setConfig({ ...config, footerBrandLine: e.target.value })
                  }
                />
              </div>
            </div>
          </form>

          {/* Live 100% Invoice Preview */}
          <div className="panel panel-body xl:col-span-7 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold text-base text-slate-900">
                Live Invoice Template Preview
              </h2>
              <div className="flex flex-wrap gap-1.5">
                <Button
                  size="sm"
                  variant={previewMode === "gst_registered" ? "primary" : "secondary"}
                  onClick={() => setPreviewMode("gst_registered")}
                >
                  GST · Registered
                </Button>
                <Button
                  size="sm"
                  variant={previewMode === "gst_unregistered" ? "primary" : "secondary"}
                  onClick={() => setPreviewMode("gst_unregistered")}
                >
                  GST · Unregistered
                </Button>
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 overflow-hidden bg-white">
              {previewLoading ? (
                <div className="p-10 text-center text-sm text-slate-500">
                  Rendering live invoice preview...
                </div>
              ) : (
                <iframe
                  title="HeyLane Invoice Preview"
                  srcDoc={previewHtml}
                  style={{ width: "100%", height: "920px", border: 0 }}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: LANDING PAGE PRICING CONTROL */}
      {tab === "pricing" && config && (
        <div className="space-y-5">
          <section className="panel panel-body space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-bold text-base text-slate-900">
                  Landing Page Plans (Live via /api/v1/public/pricing)
                </h2>
                <p className="text-xs text-slate-500">
                  Every change here updates the HeyLane website pricing cards &amp; registration billing automatically.
                </p>
              </div>
              <Button icon={Plus} onClick={() => openPlanEditor(null)}>
                Add Landing Plan
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {plans.map((plan) => {
                const lim = plan.limits && typeof plan.limits === "object" ? plan.limits : {};
                const feats = Array.isArray(plan.features) ? plan.features : [];
                return (
                  <div
                    key={plan.id}
                    className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${
                      lim.highlighted
                        ? "border-emerald-700 bg-emerald-50/40"
                        : "border-slate-200 bg-white"
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          {lim.badge && (
                            <span className="inline-block mb-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-900">
                              {lim.badge}
                            </span>
                          )}
                          <h3 className="font-bold text-lg text-slate-900">{plan.name}</h3>
                        </div>
                        <span
                          className={`status-label ${plan.isActive ? "green" : "neutral"}`}
                        >
                          {plan.isActive ? "Live" : "Hidden"}
                        </span>
                      </div>
                      {lim.goal && (
                        <p className="text-xs font-semibold text-emerald-900 mt-1">
                          {lim.goal}
                        </p>
                      )}
                      <div className="mt-2 flex items-baseline gap-2">
                        <span className="text-2xl font-extrabold text-slate-950">
                          {formatCurrency(
                            plan.priceYearly ?? Number(plan.priceMonthly || 0) * 12,
                          )}
                        </span>
                        <span className="text-xs text-slate-500">/ year</span>
                      </div>
                      <div className="text-xs text-slate-500">
                        Monthly: {formatCurrency(plan.priceMonthly)} · SAC {lim.sacCode || "997331"}
                      </div>
                      {lim.highlightNote && (
                        <p className="mt-1 text-xs font-semibold text-amber-500">
                          {lim.highlightNote}
                        </p>
                      )}
                      <ul className="mt-3 space-y-1 text-xs text-slate-700">
                        {feats.slice(0, 6).map((f, i) => (
                          <li key={i}>✓ {f}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                      <Button
                        size="sm"
                        variant="secondary"
                        icon={Pencil}
                        onClick={() => openPlanEditor(plan)}
                      >
                        Edit Plan
                      </Button>
                      <button
                        type="button"
                        onClick={() => togglePlanVisibility(plan)}
                        aria-pressed={!plan.isActive}
                        aria-label={plan.isActive ? `Hide ${plan.name}` : `Show ${plan.name}`}
                        title={
                          plan.isActive
                            ? "Visible on HeyLane — click to hide"
                            : "Hidden from HeyLane — click to make live"
                        }
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                          plan.isActive
                            ? "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                            : "border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200"
                        }`}
                      >
                        {plan.isActive ? <Eye size={14} /> : <EyeOff size={14} />}
                        <span>{plan.isActive ? "Live" : "Hidden"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => deletePlanPermanently(plan)}
                        aria-label={`Delete ${plan.name}`}
                        title="Delete plan completely"
                        className="ml-auto inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100"
                      >
                        <Trash2 size={14} />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <form onSubmit={saveBillingConfig} className="panel panel-body space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-base text-slate-900">
                Landing Page Pricing Copy &amp; Disclosure
              </h2>
              <Button type="submit" icon={Save} disabled={savingConfig}>
                {savingConfig ? "Saving..." : "Save Copy"}
              </Button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Hero Eyebrow
                </label>
                <Input
                  value={landingCfg.eyebrow || ""}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      landingPricingConfig: {
                        ...landingCfg,
                        eyebrow: e.target.value,
                      },
                    })
                  }
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Hero Headline
                </label>
                <Input
                  value={landingCfg.headline || ""}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      landingPricingConfig: {
                        ...landingCfg,
                        headline: e.target.value,
                      },
                    })
                  }
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Pricing Note (shown under pricing cards)
              </label>
              <Input
                value={landingCfg.pricingNote || ""}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    landingPricingConfig: {
                      ...landingCfg,
                      pricingNote: e.target.value,
                    },
                  })
                }
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                GST Disclosure Text
              </label>
              <Input
                value={landingCfg.gstDisclosure || ""}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    landingPricingConfig: {
                      ...landingCfg,
                      gstDisclosure: e.target.value,
                    },
                  })
                }
              />
            </div>
          </form>
        </div>
      )}

      {/* ISSUE / EDIT INVOICE MODAL */}
      <Modal
        isOpen={issueOpen}
        onClose={() => setIssueOpen(false)}
        title={editingInvoiceId ? "Customize Invoice" : "Issue Custom GST / Non-GST Bill"}
      >
        <form onSubmit={saveInvoice} className="space-y-3 max-h-[75vh] overflow-y-auto pr-1">
          <div className="grid grid-cols-3 gap-2.5 items-end">
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input
                type="checkbox"
                checked={issueForm.gstEnabled}
                onChange={(e) =>
                  setIssueForm({ ...issueForm, gstEnabled: e.target.checked })
                }
              />
              GST Enabled
            </label>
            <Select
              value={issueForm.taxMode}
              disabled={!issueForm.gstEnabled}
              onChange={(e) =>
                setIssueForm({ ...issueForm, taxMode: e.target.value })
              }
            >
              <option value="CGST_SGST">CGST + SGST</option>
              <option value="IGST">IGST</option>
            </Select>
            <Input
              type="number"
              step="0.01"
              disabled={!issueForm.gstEnabled}
              placeholder="GST %"
              value={issueForm.gstRate}
              onChange={(e) =>
                setIssueForm({ ...issueForm, gstRate: e.target.value })
              }
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <Input
              required
              placeholder="Buyer Legal / Business Name *"
              value={issueForm.buyerLegalName}
              onChange={(e) =>
                setIssueForm({ ...issueForm, buyerLegalName: e.target.value })
              }
            />
            <Input
              placeholder="Trade Name (optional)"
              value={issueForm.buyerTradeName}
              onChange={(e) =>
                setIssueForm({ ...issueForm, buyerTradeName: e.target.value })
              }
            />
          </div>

          <Input
            placeholder="Buyer Full Address"
            value={issueForm.buyerAddress}
            onChange={(e) =>
              setIssueForm({ ...issueForm, buyerAddress: e.target.value })
            }
          />

          <div className="grid grid-cols-3 gap-2.5">
            <Input
              placeholder="Buyer GSTIN (blank = Unregistered)"
              value={issueForm.buyerGstin}
              onChange={(e) =>
                setIssueForm({ ...issueForm, buyerGstin: e.target.value })
              }
            />
            <Input
              placeholder="State e.g. Odisha (21)"
              value={issueForm.buyerState}
              onChange={(e) =>
                setIssueForm({ ...issueForm, buyerState: e.target.value })
              }
            />
            <Input
              placeholder="HeyLane ID e.g. HLB-000123"
              value={issueForm.buyerHeylaneId}
              onChange={(e) =>
                setIssueForm({ ...issueForm, buyerHeylaneId: e.target.value })
              }
            />
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <Input
              placeholder="Owner Name"
              value={issueForm.buyerContactName}
              onChange={(e) =>
                setIssueForm({ ...issueForm, buyerContactName: e.target.value })
              }
            />
            <Input
              placeholder="Phone"
              value={issueForm.buyerContactPhone}
              onChange={(e) =>
                setIssueForm({ ...issueForm, buyerContactPhone: e.target.value })
              }
            />
            <Input
              type="email"
              placeholder="Email (receives bill)"
              value={issueForm.buyerContactEmail}
              onChange={(e) =>
                setIssueForm({ ...issueForm, buyerContactEmail: e.target.value })
              }
            />
          </div>

          <Input
            required
            placeholder="Line Item Description"
            value={issueForm.description}
            onChange={(e) =>
              setIssueForm({ ...issueForm, description: e.target.value })
            }
          />
          <Input
            placeholder="Line Item Subtitle (plan period, limits...)"
            value={issueForm.subtitle}
            onChange={(e) =>
              setIssueForm({ ...issueForm, subtitle: e.target.value })
            }
          />

          <div className="grid grid-cols-4 gap-2">
            <Input
              placeholder="SAC/HSN"
              value={issueForm.sacCode}
              onChange={(e) =>
                setIssueForm({ ...issueForm, sacCode: e.target.value })
              }
            />
            <Input
              placeholder="Qty (1 Year)"
              value={issueForm.qtyLabel}
              onChange={(e) =>
                setIssueForm({ ...issueForm, qtyLabel: e.target.value })
              }
            />
            <Input
              type="number"
              step="0.01"
              required
              placeholder="Rate (INR)"
              value={issueForm.rateInr}
              onChange={(e) =>
                setIssueForm({ ...issueForm, rateInr: e.target.value })
              }
            />
            <Input
              type="number"
              step="0.01"
              placeholder="Discount (INR)"
              value={issueForm.discountInr}
              onChange={(e) =>
                setIssueForm({ ...issueForm, discountInr: e.target.value })
              }
            />
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <Input
              placeholder="Payment Method"
              value={issueForm.paymentMethod}
              onChange={(e) =>
                setIssueForm({ ...issueForm, paymentMethod: e.target.value })
              }
            />
            <Input
              placeholder="Payment ID"
              value={issueForm.gatewayPaymentId}
              onChange={(e) =>
                setIssueForm({ ...issueForm, gatewayPaymentId: e.target.value })
              }
            />
            <Input
              placeholder="Order ID"
              value={issueForm.gatewayOrderId}
              onChange={(e) =>
                setIssueForm({ ...issueForm, gatewayOrderId: e.target.value })
              }
            />
          </div>

          {!editingInvoiceId && (
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={issueForm.sendEmail}
                onChange={(e) =>
                  setIssueForm({ ...issueForm, sendEmail: e.target.checked })
                }
              />
              Automatically email this invoice to the buyer email address
            </label>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIssueOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={savingInvoice}>
              {savingInvoice
                ? "Saving..."
                : editingInvoiceId
                  ? "Update Invoice"
                  : "Issue Invoice"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* CREATE / EDIT LANDING PLAN MODAL */}
      <Modal
        isOpen={planModal}
        onClose={() => setPlanModal(false)}
        title={planForm.id ? "Edit Landing Page Plan" : "Add Landing Page Plan"}
      >
        <form onSubmit={savePlan} className="space-y-3 max-h-[75vh] overflow-y-auto pr-1">
          <div className="grid grid-cols-2 gap-2.5">
            <Input
              required
              placeholder="Plan Name (e.g. Lane Pro)"
              value={planForm.name}
              onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })}
            />
            <Input
              placeholder="Badge (e.g. Recommended for retention)"
              value={planForm.badge}
              onChange={(e) => setPlanForm({ ...planForm, badge: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            <Input
              type="number"
              required={!planForm.customPricing}
              disabled={planForm.customPricing}
              placeholder="Annual Price (INR)"
              value={planForm.priceAnnual}
              onChange={(e) => {
                const nextAnnual = e.target.value;
                const autoSub =
                  !planForm.summarySubtitle || /^About ₹\d+ a day$/i.test(planForm.summarySubtitle.trim());
                const numeric = Number(nextAnnual || 0);
                setPlanForm({
                  ...planForm,
                  priceAnnual: nextAnnual,
                  priceMonthly: nextAnnual !== "" ? String(Math.round(numeric / 12)) : "",
                  summarySubtitle:
                    autoSub && numeric > 0
                      ? `About ₹${Math.round(numeric / 365)} a day`
                      : planForm.summarySubtitle,
                });
              }}
            />
            <Input
              type="number"
              disabled={planForm.customPricing}
              placeholder="Monthly Price (INR)"
              value={planForm.priceMonthly}
              onChange={(e) =>
                setPlanForm({ ...planForm, priceMonthly: e.target.value })
              }
            />
            <Input
              type="number"
              placeholder="Sort Order"
              value={planForm.sortOrder}
              onChange={(e) =>
                setPlanForm({ ...planForm, sortOrder: e.target.value })
              }
            />
          </div>
          <Input
            placeholder="Goal tagline (e.g. Turn customers into regulars)"
            value={planForm.goal}
            onChange={(e) => setPlanForm({ ...planForm, goal: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-2.5">
            <Input
              placeholder="Includes prefix (e.g. Everything in Base, plus)"
              value={planForm.includes}
              onChange={(e) => setPlanForm({ ...planForm, includes: e.target.value })}
            />
            <Input
              placeholder="Target audience description"
              value={planForm.audience}
              onChange={(e) => setPlanForm({ ...planForm, audience: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <Input
              placeholder="CTA Button Text (e.g. Explore Pro)"
              value={planForm.cta}
              onChange={(e) => setPlanForm({ ...planForm, cta: e.target.value })}
            />
            <Input
              placeholder="SAC/HSN Code (e.g. 997331)"
              value={planForm.sacCode}
              onChange={(e) => setPlanForm({ ...planForm, sacCode: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <Input
              label="Per-day / subtitle"
              placeholder="e.g. About ₹33 a day"
              value={planForm.summarySubtitle}
              onChange={(e) =>
                setPlanForm({ ...planForm, summarySubtitle: e.target.value })
              }
            />
            <Input
              label="Yellow highlight line"
              placeholder="e.g. Only ₹1,101 more than Growth"
              className="border-amber-300 bg-amber-50/40"
              helperText="Shown in yellow under the per-day price on HeyLane."
              value={planForm.highlightNote}
              onChange={(e) =>
                setPlanForm({ ...planForm, highlightNote: e.target.value })
              }
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Features (one per line)
            </label>
            <textarea
              rows={5}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={planForm.featuresText}
              onChange={(e) =>
                setPlanForm({ ...planForm, featuresText: e.target.value })
              }
            />
          </div>
          <div className="flex flex-wrap items-center gap-5 text-sm">
            <label className="inline-flex items-center gap-2 font-medium">
              <input
                type="checkbox"
                checked={planForm.highlighted}
                onChange={(e) =>
                  setPlanForm({ ...planForm, highlighted: e.target.checked })
                }
              />
              Highlight as Recommended
            </label>
            <label className="inline-flex items-center gap-2 font-medium">
              <input
                type="checkbox"
                checked={planForm.customPricing}
                onChange={(e) =>
                  setPlanForm({
                    ...planForm,
                    customPricing: e.target.checked,
                    ...(e.target.checked ? { priceAnnual: "0", priceMonthly: "0" } : {}),
                  })
                }
              />
              Custom pricing (&quot;Let&apos;s talk&quot;)
            </label>
            <label className="inline-flex items-center gap-2 font-medium">
              <input
                type="checkbox"
                checked={planForm.isActive}
                onChange={(e) =>
                  setPlanForm({ ...planForm, isActive: e.target.checked })
                }
              />
              Visible on Landing Page
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setPlanModal(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={savingPlan}>
              {savingPlan ? "Saving..." : "Save Plan"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
