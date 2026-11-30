import React, { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  CreditCard,
  RefreshCw,
  Plus,
  Search,
  Download,
  ArrowUpRight,
  Receipt,
} from "lucide-react";
import { adminService } from "../../services/adminService";
import { apiError } from "../../lib/api";
import { formatCurrency, formatDate } from "../../lib/utils";
import { Button } from "../../components/ui/Button";
import { Input, Select } from "../../components/ui/Input";
import { Modal } from "../../components/ui/Modal";

const money = (value) => formatCurrency((value ?? 0) / 100);
const Status = ({ value }) => (
  <span
    className={`status-label ${value === "CAPTURED" || value === "ACTIVE" ? "green" : value === "FAILED" || value === "REFUNDED" ? "red" : "neutral"}`}
  >
    {value || "No subscription"}
  </span>
);
const initialReceipt = {
  businessId: "",
  planId: "",
  billingCycle: "MONTHLY",
  method: "BANK_TRANSFER",
  reference: "",
  note: "",
};

export function SoftwarePaymentsPage() {
  const [params] = useSearchParams();
  const businessId = params.get("businessId") || "";
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [detail, setDetail] = useState(null);
  const [detailError, setDetailError] = useState("");
  const [busy, setBusy] = useState(false);
  const [manual, setManual] = useState(false);
  const [options, setOptions] = useState(null);
  const [businessSearch, setBusinessSearch] = useState("");
  const [receipt, setReceipt] = useState(initialReceipt);
  const [receiptError, setReceiptError] = useState("");
  const request = useRef(0);
  const detailRequest = useRef(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);
  useEffect(() => {
    setPage(1);
  }, [businessId]);
  async function load() {
    const id = ++request.current;
    setLoading(true);
    setError("");
    try {
      const next = await adminService.getSoftwarePayments({
        page,
        limit: 20,
        search: query,
        ...(status ? { status } : {}),
        ...(businessId ? { businessId } : {}),
      });
      if (request.current === id) setData(next);
    } catch (e) {
      if (request.current === id) setError(apiError(e));
    } finally {
      if (request.current === id) setLoading(false);
    }
  }
  useEffect(() => {
    load();
    return () => {
      request.current++;
    };
  }, [page, query, status, businessId]);
  useEffect(() => {
    if (!manual) return;
    let active = true;
    const timer = setTimeout(() => {
      adminService
        .getSoftwarePaymentOptions(businessSearch)
        .then((value) => {
          if (active) {
            setOptions(value);
            setReceiptError("");
          }
        })
        .catch((e) => {
          if (active) setReceiptError(apiError(e));
        });
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [manual, businessSearch]);

  async function openDetail(id) {
    const key = ++detailRequest.current;
    setDetail({ loading: true });
    setDetailError("");
    try {
      const result = await adminService.getSoftwarePayment(id);
      if (key === detailRequest.current) setDetail(result);
    } catch (e) {
      if (key === detailRequest.current) setDetailError(apiError(e));
    }
  }
  async function sync() {
    setBusy(true);
    setDetailError("");
    try {
      setDetail(await adminService.syncSoftwarePayment(detail.payment.id));
      await load();
      setSuccess("Payment status checked with Razorpay.");
    } catch (e) {
      setDetailError(apiError(e));
    } finally {
      setBusy(false);
    }
  }
  async function saveReceipt(event) {
    event.preventDefault();
    setBusy(true);
    setReceiptError("");
    try {
      await adminService.recordSoftwarePayment(receipt);
      setManual(false);
      setSuccess(
        "Payment receipt recorded and the business subscription activated.",
      );
      await load();
    } catch (e) {
      setReceiptError(apiError(e));
    } finally {
      setBusy(false);
    }
  }
  function exportPage() {
    const rows = (data?.items || []).map((p) => [
      p.id,
      p.business.name,
      p.planName,
      p.billingCycle,
      (p.amountPaise / 100).toFixed(2),
      (p.refundedPaise / 100).toFixed(2),
      p.currency,
      p.status,
      p.gateway,
      p.gatewayPaymentId || p.reference || "",
      p.createdAt,
      p.paidAt || "",
    ]);
    const cell = (value) =>
      `"${String(value)
        .replace(/^[=+@\-\t\r]/, "'$&")
        .replaceAll('"', '""')}"`;
    const content = [
      [
        "Receipt",
        "Business",
        "Plan",
        "Cycle",
        "Amount",
        "Refunded",
        "Currency",
        "Status",
        "Gateway",
        "Reference",
        "Created",
        "Paid",
      ],
      ...rows,
    ]
      .map((row) => row.map(cell).join(","))
      .join("\r\n");
    const url = URL.createObjectURL(
      new Blob(["\ufeff", content], { type: "text/csv;charset=utf-8;" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `heylane-software-payments-page-${page}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }
  const selectedPlan = options?.plans?.find((p) => p.id === receipt.planId);
  const receiptAmount =
    receipt.billingCycle === "YEARLY"
      ? selectedPlan?.priceYearly
      : selectedPlan?.priceMonthly;
  const payment = detail?.payment;
  const totalPages = Math.max(1, Math.ceil((data?.total || 0) / 20));
  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <span className="eyebrow">HEYLANE COMMERCE</span>
          <h1>
            Software payments<span className="title-dot">.</span>
          </h1>
          <p>
            Every business purchase, renewal, and receipt for HeyLane software.
          </p>
        </div>
        <div className="heading-actions">
          <Button
            variant="secondary"
            icon={RefreshCw}
            onClick={load}
            disabled={loading}
          >
            Refresh
          </Button>
          <Button
            icon={Plus}
            onClick={() => {
              setReceipt({ ...initialReceipt, businessId });
              setOptions(null);
              setBusinessSearch("");
              setReceiptError("");
              setManual(true);
            }}
          >
            Record payment
          </Button>
        </div>
      </div>
      {error && (
        <div className="master-error" role="alert">
          {error} <button onClick={load}>Retry</button>
        </div>
      )}
      {success && (
        <div className="master-success" role="status">
          {success}
        </div>
      )}
      {data && !data.gatewayConfigured && (
        <div className="panel panel-body">
          <strong>Online checkout needs configuration</strong>
          <p>
            Add Razorpay keys to the backend environment to accept online
            software payments. Received offline payments can be recorded with a
            reference.
          </p>
        </div>
      )}
      <div className="metrics-grid">
        {[
          [
            "Collected",
            money(data?.summary?.capturedPaise),
            "Confirmed software payments",
            CreditCard,
          ],
          [
            "Net collected",
            money(data?.summary?.netPaise),
            "After confirmed refunds",
            Receipt,
          ],
          [
            "Awaiting payment",
            data?.summary?.pending ?? 0,
            "Pending checkout orders",
            CreditCard,
          ],
          [
            "Refunded",
            money(data?.summary?.refundedPaise),
            `${data?.summary?.failed ?? 0} failed payments`,
            Receipt,
          ],
        ].map(([label, value, caption, Icon]) => (
          <div className="metric-card" key={label}>
            <div className="flex justify-between">
              <span>{label}</span>
              <Icon size={18} />
            </div>
            <h2 className="text-2xl font-bold my-3">{loading ? "…" : value}</h2>
            <p className="text-xs text-slate-500">{caption}</p>
          </div>
        ))}
      </div>
      <section className="panel">
        <div className="panel-heading flex-wrap gap-3">
          <div>
            <h2>Payment ledger</h2>
            <p>Totals follow your current filters. Amounts are in INR.</p>
          </div>
          <Link className="master-primary-link" to="/subscriptions">
            Manage plans <ArrowUpRight size={14} />
          </Link>
        </div>
        <div className="panel-body flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-48">
            <Input
              label="Search payments"
              icon={Search}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Business, plan, order or payment reference"
            />
          </div>
          <div className="w-44">
            <Select
              label="Payment status"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All statuses</option>
              {["PENDING", "CAPTURED", "FAILED", "REFUNDED"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </Select>
          </div>
          <Button
            icon={Download}
            variant="secondary"
            disabled={loading || !data?.items?.length}
            onClick={exportPage}
          >
            Export this page
          </Button>
          {businessId && (
            <Link to="/software-payments" className="master-primary-link">
              Show all businesses
            </Link>
          )}
        </div>
        <div className="table-scroll">
          <table className="master-table">
            <thead>
              <tr>
                {[
                  "Business / plan",
                  "Amount",
                  "Payment",
                  "Reference",
                  "Subscription",
                  "Date",
                  "Details",
                ].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="empty-cell">
                    Loading software payments…
                  </td>
                </tr>
              ) : data?.items?.length ? (
                data.items.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <strong>{p.business.name}</strong>
                      <p>
                        {p.planName} · {p.billingCycle.toLowerCase()}
                      </p>
                    </td>
                    <td>
                      <strong>{money(p.amountPaise)}</strong>
                      {p.refundedPaise > 0 && (
                        <p className="text-red-600">
                          {money(p.refundedPaise)} refunded
                        </p>
                      )}
                    </td>
                    <td>
                      <Status value={p.status} />
                      <p>
                        {p.gateway === "MANUAL"
                          ? "Offline receipt"
                          : "Razorpay"}{" "}
                        · {p.method || "Awaiting checkout"}
                      </p>
                    </td>
                    <td className="font-mono text-xs">
                      {p.gatewayPaymentId ||
                        p.reference ||
                        p.gatewayOrderId ||
                        p.id.slice(0, 8)}
                    </td>
                    <td>
                      <Status value={p.subscription?.status} />
                      {p.subscription?.currentPeriodEnd && (
                        <p>
                          Until {formatDate(p.subscription.currentPeriodEnd)}
                        </p>
                      )}
                    </td>
                    <td>{formatDate(p.paidAt || p.createdAt)}</td>
                    <td>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => openDetail(p.id)}
                      >
                        View receipt
                      </Button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="empty-cell">
                    {error
                      ? "Payments could not be loaded. Retry above."
                      : "No software payments match these filters. Business software purchases will appear here."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="panel-body flex items-center justify-between gap-3">
          <span className="text-xs text-slate-500">
            {data?.total || 0} payments · Page {page} of {totalPages}
          </span>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="secondary"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </section>
      <Modal
        isOpen={!!detail}
        onClose={() => {
          if (!busy) {
            detailRequest.current++;
            setDetail(null);
          }
        }}
        title="Software payment receipt"
        description={payment?.business?.name}
        maxWidth="max-w-2xl"
      >
        {detailError && (
          <div className="master-error" role="alert">
            {detailError}
          </div>
        )}
        {detail?.loading && !detailError && <p>Loading receipt…</p>}
        {payment && (
          <div className="space-y-5">
            <div className="flex justify-between">
              <div>
                <h2 className="text-2xl font-bold">
                  {money(payment.amountPaise)}
                </h2>
                <p>
                  {payment.planName} · {payment.billingCycle.toLowerCase()}
                </p>
              </div>
              <Status value={payment.status} />
            </div>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              {[
                ["Receipt ID", payment.id],
                ["Business ID", payment.businessId],
                ["Gateway", payment.gateway],
                ["Method", payment.method || "Pending"],
                ["Order ID", payment.gatewayOrderId],
                [
                  "Payment / offline reference",
                  payment.gatewayPaymentId || payment.reference,
                ],
                ["Created", formatDate(payment.createdAt)],
                ["Confirmed", payment.paidAt && formatDate(payment.paidAt)],
                [
                  "Purchased period starts",
                  payment.periodStart && formatDate(payment.periodStart),
                ],
                [
                  "Purchased period ends",
                  payment.periodEnd && formatDate(payment.periodEnd),
                ],
                ["Refunded", money(payment.refundedPaise)],
                ["Subscription", payment.subscription?.status],
                ["Recorded by", payment.createdBy],
                ["Note", payment.note],
                ["Failure reason", payment.failureReason],
              ]
                .filter(([, v]) => v)
                .map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-xs text-slate-500">{label}</dt>
                    <dd className="break-all mt-1">{value}</dd>
                  </div>
                ))}
            </dl>
            <div>
              <h3 className="font-bold mb-2">Payment history</h3>
              <p className="text-xs text-slate-500 mb-2">
                Order created · {formatDate(payment.createdAt)}
              </p>
              {detail.history.map((event) => (
                <div key={event.id} className="border-t py-2 text-xs">
                  <strong>
                    {event.action
                      .replace("software_payment.", "")
                      .replaceAll("_", " ")}
                  </strong>
                  <p>
                    {formatDate(event.createdAt)} ·{" "}
                    {event.actorId
                      ? `User ${event.actorId}`
                      : "Gateway verification"}
                  </p>
                </div>
              ))}
            </div>
            {payment.gatewayOrderId && (
              <Button icon={RefreshCw} loading={busy} onClick={sync}>
                Check with Razorpay
              </Button>
            )}
          </div>
        )}
      </Modal>
      <Modal
        isOpen={manual}
        onClose={() => {
          if (!busy) setManual(false);
        }}
        title="Record a received payment"
        description="Record funds already received outside Razorpay. This activates the selected software plan."
        maxWidth="max-w-xl"
      >
        <form onSubmit={saveReceipt} className="space-y-4">
          {receiptError && (
            <div className="master-error" role="alert">
              {receiptError}
            </div>
          )}
          <Input
            label="Find business"
            value={businessSearch}
            onChange={(e) => setBusinessSearch(e.target.value)}
            placeholder="Search business name"
          />
          <Select
            label="Business"
            required
            value={receipt.businessId}
            onChange={(e) =>
              setReceipt({ ...receipt, businessId: e.target.value })
            }
          >
            <option value="">Select business</option>
            {options?.businesses.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </Select>
          <Select
            label="Software plan"
            required
            value={receipt.planId}
            onChange={(e) => setReceipt({ ...receipt, planId: e.target.value })}
          >
            <option value="">Select plan</option>
            {options?.plans.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>
          <Select
            label="Billing cycle"
            value={receipt.billingCycle}
            onChange={(e) =>
              setReceipt({ ...receipt, billingCycle: e.target.value })
            }
          >
            <option value="MONTHLY">Monthly</option>
            <option value="YEARLY">Yearly</option>
          </Select>
          <div className="rounded-xl bg-slate-50 p-3 text-sm">
            Amount to record:{" "}
            <strong>
              {receiptAmount > 0
                ? formatCurrency(receiptAmount)
                : "Select a plan with a price for this cycle"}
            </strong>
            <p className="text-xs mt-1 text-slate-500">
              The backend uses the plan price. Record only if this exact amount
              was received.
            </p>
          </div>
          <Select
            label="Payment method"
            value={receipt.method}
            onChange={(e) => setReceipt({ ...receipt, method: e.target.value })}
          >
            {["BANK_TRANSFER", "UPI", "CASH", "CHEQUE", "OTHER"].map((m) => (
              <option key={m} value={m}>
                {m.replaceAll("_", " ")}
              </option>
            ))}
          </Select>
          <Input
            label="Unique transaction / receipt reference"
            required
            minLength={6}
            maxLength={160}
            value={receipt.reference}
            onChange={(e) =>
              setReceipt({ ...receipt, reference: e.target.value })
            }
          />
          <Input
            label="Payment evidence / note"
            required
            minLength={10}
            maxLength={500}
            value={receipt.note}
            onChange={(e) => setReceipt({ ...receipt, note: e.target.value })}
            placeholder="When and how this payment was received"
          />
          <label className="flex gap-2 text-xs">
            <input type="checkbox" required />I confirm HeyLane received this
            amount and the reference is correct.
          </label>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              onClick={() => setManual(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              loading={busy}
              disabled={!options || !(receiptAmount > 0)}
            >
              Record & activate
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
