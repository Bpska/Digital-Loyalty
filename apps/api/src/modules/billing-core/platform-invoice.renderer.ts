import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

let cachedBrandSvg: string | null = null;

function loadOfficialHeyLaneBusinessSvg(): string {
  if (cachedBrandSvg !== null) return cachedBrandSvg;
  const candidates = [
    resolve(process.cwd(), "assets", "HeyLane-Business.svg"),
    resolve(process.cwd(), "apps", "api", "assets", "HeyLane-Business.svg"),
    resolve(process.cwd(), "..", "..", "frontend", "public", "assets", "brand", "HeyLane-Business.svg"),
    resolve(process.cwd(), "frontend", "public", "assets", "brand", "HeyLane-Business.svg"),
    join(__dirname, "..", "..", "..", "assets", "HeyLane-Business.svg"),
    join(__dirname, "..", "..", "..", "..", "assets", "HeyLane-Business.svg"),
  ];
  for (const filePath of candidates) {
    if (existsSync(filePath)) {
      try {
        const raw = readFileSync(filePath, "utf8").trim();
        if (raw.startsWith("<svg")) {
          cachedBrandSvg = raw.replace(
            "<svg ",
            '<svg class="brand-logo" style="height:46px;width:auto;display:block;" ',
          );
          return cachedBrandSvg;
        }
      } catch {
        // try next candidate
      }
    }
  }
  cachedBrandSvg = "";
  return cachedBrandSvg;
}

export interface PlatformInvoiceItem {
  description: string;
  subtitle?: string | undefined;
  sacCode?: string | undefined;
  qtyLabel: string;
  ratePaise: number;
  discountPaise?: number | undefined;
  taxablePaise: number;
}

export interface PlatformSellerSnapshot {
  sellerName: string;
  sellerAddress: string;
  sellerGstin?: string;
  sellerPan?: string;
  sellerCin?: string;
  sellerState: string;
  sellerStateCode: string;
  sellerEmail: string;
  sellerPhone: string;
  sellerWebsite: string;
  signatoryLabel: string;
  footerDisclaimer: string;
  footerBrandLine: string;
}

export interface PlatformInvoiceRenderInput {
  invoiceNumber: string;
  invoiceDate: Date | string;
  status: string;
  gstEnabled: boolean;
  taxMode: string; // 'CGST_SGST' | 'IGST' | 'NONE'
  gstRate: number;
  placeOfSupply: string;
  reverseCharge: boolean;
  buyerLegalName: string;
  buyerTradeName?: string | null;
  buyerAddress: string;
  buyerGstin?: string | null;
  buyerState: string;
  buyerContactName?: string | null;
  buyerContactPhone?: string | null;
  buyerContactEmail?: string | null;
  buyerHeylaneId?: string | null;
  seller: PlatformSellerSnapshot;
  items: PlatformInvoiceItem[];
  taxablePaise: number;
  discountPaise: number;
  cgstPaise: number;
  sgstPaise: number;
  igstPaise: number;
  totalTaxPaise: number;
  totalPaise: number;
  amountInWords: string;
  paymentStatusLabel: string;
  paidOn?: Date | string | null;
  paymentMethod?: string | null;
  gatewayPaymentId?: string | null;
  gatewayOrderId?: string | null;
  notes: string[];
  previewBadge?: string | null;
  autoPrint?: boolean | undefined;
  embeddedPreview?: boolean | undefined;
}

const ONES = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];
const TENS = [
  "",
  "",
  "Twenty",
  "Thirty",
  "Forty",
  "Fifty",
  "Sixty",
  "Seventy",
  "Eighty",
  "Ninety",
];

function twoDigitsToWords(n: number): string {
  if (n < 20) return ONES[n] || "";
  const t = Math.floor(n / 10);
  const o = n % 10;
  return `${TENS[t]}${o ? ` ${ONES[o]}` : ""}`.trim();
}

function integerToIndianWords(num: number): string {
  if (num === 0) return "Zero";
  let n = Math.floor(Math.abs(num));
  const parts: string[] = [];
  const crore = Math.floor(n / 10000000);
  if (crore > 0) {
    parts.push(`${integerToIndianWords(crore)} Crore`);
    n %= 10000000;
  }
  const lakh = Math.floor(n / 100000);
  if (lakh > 0) {
    parts.push(`${twoDigitsToWords(lakh)} Lakh`);
    n %= 100000;
  }
  const thousand = Math.floor(n / 1000);
  if (thousand > 0) {
    parts.push(`${twoDigitsToWords(thousand)} Thousand`);
    n %= 1000;
  }
  const hundred = Math.floor(n / 100);
  if (hundred > 0) {
    parts.push(`${ONES[hundred]} Hundred`);
    n %= 100;
  }
  if (n > 0) {
    parts.push(twoDigitsToWords(n));
  }
  return parts.join(" ").trim();
}

export function paiseToIndianRupeesWords(paise: number): string {
  const safe = Math.max(0, Math.round(paise));
  const rupees = Math.floor(safe / 100);
  const remPaise = safe % 100;
  const rupeePart = `Indian Rupees ${integerToIndianWords(rupees)}`;
  if (remPaise > 0) {
    return `${rupeePart} and ${twoDigitsToWords(remPaise)} Paise Only`;
  }
  return `${rupeePart} Only`;
}

function formatInr(paise: number): string {
  const rupees = (paise || 0) / 100;
  return `₹${rupees.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDate(d?: Date | string | null): string {
  if (!d) return "—";
  const date = d instanceof Date ? d : new Date(d);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function esc(v?: string | number | null): string {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function renderPlatformInvoiceHtml(
  inv: PlatformInvoiceRenderInput,
): string {
  const isGst = inv.gstEnabled;
  const isIgst = isGst && inv.taxMode === "IGST";
  const halfRate = Number((inv.gstRate / 2).toFixed(2));
  const titleText = isGst ? "Tax Invoice" : "Invoice";
  const statusUpper = (inv.status || "PAID").toUpperCase();
  const statusBg =
    statusUpper === "PAID"
      ? "#E6F5EF"
      : statusUpper === "PENDING"
        ? "#FEF3C7"
        : "#FEE2E2";
  const statusColor =
    statusUpper === "PAID"
      ? "#0D6E52"
      : statusUpper === "PENDING"
        ? "#92400E"
        : "#991B1B";

  const buyerContactParts = [
    inv.buyerContactName,
    inv.buyerContactPhone,
    inv.buyerContactEmail,
  ].filter(Boolean);

  const sellerContactParts = [
    inv.seller.sellerEmail,
    inv.seller.sellerPhone,
  ].filter(Boolean);

  const itemsHtml = inv.items
    .map((item, idx) => {
      const discountText =
        item.discountPaise && item.discountPaise > 0
          ? formatInr(item.discountPaise)
          : "—";
      return `
        <tr>
          <td class="col-num">${idx + 1}</td>
          <td class="col-desc">
            <div class="item-title">${esc(item.description)}</div>
            ${item.subtitle ? `<div class="item-sub">${esc(item.subtitle)}</div>` : ""}
          </td>
          ${isGst ? `<td class="col-sac">${esc(item.sacCode || "997331")}</td>` : ""}
          <td class="col-qty">${esc(item.qtyLabel || "1 Year")}</td>
          <td class="col-money">${formatInr(item.ratePaise)}</td>
          <td class="col-money">${discountText}</td>
          <td class="col-money col-strong">${formatInr(item.taxablePaise)}</td>
        </tr>
      `;
    })
    .join("");

  const primarySac = inv.items[0]?.sacCode || "997331";

  const taxSummaryHtml = isGst
    ? `
      <div class="tax-summary">
        <div class="section-label">TAX SUMMARY</div>
        <table class="tax-table">
          <thead>
            <tr>
              <th>SAC / HSN</th>
              <th class="right">TAXABLE VALUE</th>
              ${
                isIgst
                  ? `<th class="right">IGST</th>`
                  : `<th class="right">CGST</th><th class="right">SGST</th>`
              }
              <th class="right">TOTAL TAX</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>${esc(primarySac)}</td>
              <td class="right">${formatInr(inv.taxablePaise)}</td>
              ${
                isIgst
                  ? `<td class="right"><div>${formatInr(inv.igstPaise)}</div><div class="rate-sub">@ ${inv.gstRate}%</div></td>`
                  : `<td class="right"><div>${formatInr(inv.cgstPaise)}</div><div class="rate-sub">@ ${halfRate}%</div></td>
                     <td class="right"><div>${formatInr(inv.sgstPaise)}</div><div class="rate-sub">@ ${halfRate}%</div></td>`
              }
              <td class="right strong">${formatInr(inv.totalTaxPaise)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    `
    : "";

  const notesList = (inv.notes && inv.notes.length > 0
    ? inv.notes
    : [
        isGst
          ? "Tax is not payable on reverse charge basis."
          : "This is a non-GST invoice / bill of supply. No GST has been charged.",
        "Plan renews only when you pay for the next period. Each renewal gets its own invoice.",
        `Questions about this invoice: ${sellerContactParts.join(" · ")}.`,
      ]
  )
    .map((n) => `<li>${esc(n)}</li>`)
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(titleText)} ${esc(inv.invoiceNumber)} · HeyLane Business</title>
<style>
  @page { size: A4; margin: 14mm; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: ${inv.embeddedPreview ? "12px" : "24px"};
    background: ${inv.embeddedPreview ? "#ffffff" : "#f3f5f3"};
    color: #11241E;
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    font-size: 12.5px;
    line-height: 1.48;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .toolbar {
    max-width: 820px;
    margin: 0 auto 14px;
    display: ${inv.embeddedPreview ? "none" : "flex"};
    justify-content: flex-end;
    gap: 10px;
  }
  .print-btn {
    background: #09362B;
    color: #fff;
    border: none;
    border-radius: 9px;
    padding: 9px 16px;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
  }
  .print-btn:hover { background: #0D503C; }
  .sheet {
    max-width: 820px;
    margin: 0 auto;
    background: #ffffff;
    border-radius: ${inv.embeddedPreview ? "0" : "14px"};
    padding: 32px 36px 28px;
    box-shadow: ${inv.embeddedPreview ? "none" : "0 12px 36px rgba(9, 54, 43, 0.08)"};
  }
  .top-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 16px;
    padding-bottom: 18px;
    border-bottom: 1.5px solid #0B2820;
  }
  .brand {
    display: flex;
    align-items: center;
    flex-shrink: 0;
  }
  .brand-logo {
    height: 46px;
    width: auto;
    display: block;
  }
  .sample-pill {
    background: #FBF0D9;
    color: #8A5A00;
    border-radius: 999px;
    padding: 6px 14px;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.01em;
    white-space: nowrap;
    text-align: center;
  }
  .field-tag {
    display: inline-block;
    padding: 1px 7px;
    border-radius: 6px;
    border: 1px dashed #D9A441;
    background: #FFF8E7;
    color: #8A5A00;
    font-size: 11px;
    font-weight: 700;
    line-height: 1.35;
  }
  .doc-meta {
    text-align: right;
  }
  .doc-title {
    font-size: 26px;
    font-weight: 800;
    color: #0B2820;
    letter-spacing: -0.025em;
    line-height: 1.1;
  }
  .doc-copy {
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.09em;
    color: #5C6F68;
    margin-top: 4px;
  }
  .status-pill {
    display: inline-block;
    margin-top: 8px;
    padding: 3px 12px;
    border-radius: 999px;
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: 0.06em;
    background: ${statusBg};
    color: ${statusColor};
  }
  .party-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 16px;
    margin-top: 18px;
  }
  .card {
    border: 1px solid #E2E7E4;
    border-radius: 12px;
    padding: 16px 18px;
  }
  .section-label {
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.09em;
    color: #5C6F68;
    text-transform: uppercase;
    margin-bottom: 6px;
  }
  .party-name {
    font-size: 14px;
    font-weight: 700;
    color: #0B2820;
    margin-bottom: 3px;
  }
  .party-sub {
    font-size: 12px;
    color: #42554F;
    margin-bottom: 3px;
  }
  .party-addr {
    font-size: 12px;
    color: #42554F;
    margin-bottom: 10px;
    white-space: pre-line;
  }
  .kv-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 12px;
  }
  .kv-table td {
    padding: 2.5px 0;
    vertical-align: top;
  }
  .kv-key {
    width: 78px;
    color: #5C6F68;
    font-weight: 500;
  }
  .kv-val {
    color: #0B2820;
    font-weight: 600;
    word-break: break-word;
  }
  .meta-strip {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    border: 1px solid #E2E7E4;
    border-radius: 10px;
    margin-top: 14px;
    overflow: hidden;
  }
  .meta-cell {
    padding: 11px 14px;
    border-right: 1px solid #E2E7E4;
  }
  .meta-cell:last-child { border-right: none; }
  .meta-val {
    font-size: 13px;
    font-weight: 700;
    color: #0B2820;
    margin-top: 2px;
  }
  .items-table {
    width: 100%;
    border-collapse: separate;
    border-spacing: 0;
    margin-top: 16px;
  }
  .items-table thead tr {
    background: #09362B;
    color: #ffffff;
  }
  .items-table thead th {
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    padding: 11px 12px;
    text-align: left;
  }
  .items-table thead th:first-child { border-top-left-radius: 8px; border-bottom-left-radius: 8px; }
  .items-table thead th:last-child { border-top-right-radius: 8px; border-bottom-right-radius: 8px; }
  .items-table thead th.right,
  .items-table tbody td.col-money { text-align: right; }
  .items-table tbody td {
    padding: 14px 12px;
    border-bottom: 1px solid #E8ECEA;
    vertical-align: top;
  }
  .col-num { width: 32px; color: #5C6F68; font-weight: 600; }
  .item-title { font-weight: 700; color: #0B2820; font-size: 13px; }
  .item-sub { font-size: 11.5px; color: #5C6F68; margin-top: 3px; }
  .col-sac, .col-qty { white-space: nowrap; color: #243832; }
  .col-money { white-space: nowrap; color: #243832; }
  .col-strong { font-weight: 700; color: #0B2820; }
  .bottom-grid {
    display: grid;
    grid-template-columns: 1.25fr 0.9fr;
    gap: 20px;
    margin-top: 18px;
    align-items: start;
  }
  .tax-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 12px;
    margin-top: 4px;
  }
  .tax-table th {
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.05em;
    color: #5C6F68;
    text-align: left;
    padding: 6px 4px;
    border-bottom: 1px solid #E2E7E4;
  }
  .tax-table th.right, .tax-table td.right { text-align: right; }
  .tax-table td {
    padding: 9px 4px;
    border-bottom: 1px solid #ECEFED;
    vertical-align: top;
    color: #11241E;
  }
  .tax-table td.strong { font-weight: 700; }
  .rate-sub { font-size: 10.5px; color: #5C6F68; }
  .words-box {
    margin-top: 14px;
    background: #F4F5F1;
    border-radius: 10px;
    padding: 12px 14px;
  }
  .words-val {
    font-size: 12.5px;
    font-weight: 700;
    color: #0B2820;
    margin-top: 2px;
  }
  .totals-card {
    border: 1px solid #E2E7E4;
    border-radius: 12px;
    overflow: hidden;
  }
  .totals-rows {
    padding: 10px 16px;
  }
  .totals-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 7px 0;
    border-bottom: 1px solid #EEF1EF;
    font-size: 12.5px;
  }
  .totals-row:last-child { border-bottom: none; }
  .totals-row span:first-child { color: #5C6F68; }
  .totals-row span:last-child { font-weight: 600; color: #0B2820; }
  .totals-banner {
    background: #09362B;
    color: #ffffff;
    padding: 13px 16px;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .totals-banner-label { font-size: 13px; font-weight: 600; }
  .totals-banner-val { font-size: 20px; font-weight: 800; letter-spacing: -0.02em; }
  .payment-card {
    margin-top: 12px;
    border: 1px solid #E2E7E4;
    border-radius: 12px;
    padding: 13px 16px;
  }
  .notes-block {
    margin-top: 22px;
  }
  .notes-list {
    margin: 6px 0 0;
    padding-left: 16px;
    color: #42554F;
    font-size: 12px;
  }
  .notes-list li { margin-bottom: 4px; }
  .footer-sign {
    margin-top: 22px;
    padding-top: 14px;
    border-top: 1px solid #E2E7E4;
    display: flex;
    justify-content: space-between;
    gap: 20px;
    font-size: 11.5px;
    color: #5C6F68;
  }
  .sign-right { text-align: right; color: #0B2820; }
  .sign-right strong { display: block; font-size: 12.5px; margin-top: 2px; }
  .footer-bottom {
    margin-top: 14px;
    display: flex;
    justify-content: space-between;
    gap: 20px;
    font-size: 11px;
    color: #6B7D76;
  }
  .footer-bottom-right { text-align: right; }
  @media print {
    body { background: #ffffff; padding: 0; }
    .toolbar { display: none !important; }
    .sheet { box-shadow: none; padding: 0; max-width: none; border-radius: 0; }
  }
</style>
</head>
<body>
  <div class="toolbar">
    <button class="print-btn" onclick="window.print()">Download / Print PDF</button>
  </div>
  <div class="sheet">
    <header class="top-header">
      <div class="brand">
        ${loadOfficialHeyLaneBusinessSvg()}
      </div>
      ${inv.previewBadge ? `<div class="sample-pill">${esc(inv.previewBadge)}</div>` : ""}
      <div class="doc-meta">
        <div class="doc-title">${esc(titleText)}</div>
        <div class="doc-copy">ORIGINAL FOR RECIPIENT</div>
        <div class="status-pill">${esc(statusUpper)}</div>
      </div>
    </header>

    <section class="party-grid">
      <div class="card">
        <div class="section-label">SOLD BY</div>
        <div class="party-name">${esc(inv.seller.sellerName)}</div>
        <div class="party-addr">${esc(inv.seller.sellerAddress)}</div>
        <table class="kv-table">
          ${
            isGst && inv.seller.sellerGstin
              ? `<tr><td class="kv-key">GSTIN</td><td class="kv-val">${esc(inv.seller.sellerGstin)}</td></tr>`
              : isGst && inv.previewBadge
                ? `<tr><td class="kv-key">GSTIN</td><td class="kv-val"><span class="field-tag">Logisaar GSTIN</span></td></tr>`
                : ""
          }
          ${
            inv.seller.sellerPan
              ? `<tr><td class="kv-key">PAN</td><td class="kv-val">${esc(inv.seller.sellerPan)}</td></tr>`
              : inv.previewBadge
                ? `<tr><td class="kv-key">PAN</td><td class="kv-val"><span class="field-tag">PAN</span></td></tr>`
                : ""
          }
          ${
            inv.seller.sellerCin
              ? `<tr><td class="kv-key">CIN</td><td class="kv-val">${esc(inv.seller.sellerCin)}</td></tr>`
              : inv.previewBadge
                ? `<tr><td class="kv-key">CIN</td><td class="kv-val"><span class="field-tag">CIN</span></td></tr>`
                : ""
          }
          <tr><td class="kv-key">State</td><td class="kv-val">${esc(inv.seller.sellerState)} (${esc(inv.seller.sellerStateCode)})</td></tr>
          <tr><td class="kv-key">Contact</td><td class="kv-val">${esc(sellerContactParts.join(" · "))}</td></tr>
        </table>
      </div>

      <div class="card">
        <div class="section-label">BILL TO</div>
        <div class="party-name">${esc(inv.buyerLegalName)}</div>
        ${
          inv.buyerTradeName && inv.buyerTradeName !== inv.buyerLegalName
            ? `<div class="party-sub">Trade name: ${esc(inv.buyerTradeName)}</div>`
            : ""
        }
        ${inv.buyerAddress ? `<div class="party-addr">${esc(inv.buyerAddress)}</div>` : ""}
        <table class="kv-table">
          ${
            isGst
              ? `<tr><td class="kv-key">GSTIN</td><td class="kv-val">${esc(inv.buyerGstin || "Unregistered (no GSTIN)")}</td></tr>`
              : ""
          }
          <tr><td class="kv-key">State</td><td class="kv-val">${esc(inv.buyerState)}</td></tr>
          ${
            buyerContactParts.length
              ? `<tr><td class="kv-key">Contact</td><td class="kv-val">${esc(buyerContactParts.join(" · "))}</td></tr>`
              : ""
          }
          ${
            inv.buyerHeylaneId
              ? `<tr><td class="kv-key">HeyLane ID</td><td class="kv-val">${esc(inv.buyerHeylaneId)}</td></tr>`
              : ""
          }
        </table>
      </div>
    </section>

    <section class="meta-strip">
      <div class="meta-cell">
        <div class="section-label">INVOICE NO.</div>
        <div class="meta-val">${esc(inv.invoiceNumber)}</div>
      </div>
      <div class="meta-cell">
        <div class="section-label">INVOICE DATE</div>
        <div class="meta-val">${esc(formatDate(inv.invoiceDate))}</div>
      </div>
      <div class="meta-cell">
        <div class="section-label">PLACE OF SUPPLY</div>
        <div class="meta-val">${esc(inv.placeOfSupply)}</div>
      </div>
      <div class="meta-cell">
        <div class="section-label">${isGst ? "REVERSE CHARGE" : "TAX MODE"}</div>
        <div class="meta-val">${isGst ? (inv.reverseCharge ? "Yes" : "No") : "Non-GST"}</div>
      </div>
    </section>

    <table class="items-table">
      <thead>
        <tr>
          <th>#</th>
          <th>DESCRIPTION</th>
          ${isGst ? "<th>SAC / HSN</th>" : ""}
          <th>QTY</th>
          <th class="right">RATE</th>
          <th class="right">DISCOUNT</th>
          <th class="right">${isGst ? "TAXABLE VALUE" : "AMOUNT"}</th>
        </tr>
      </thead>
      <tbody>
        ${itemsHtml}
      </tbody>
    </table>

    <section class="bottom-grid">
      <div>
        ${taxSummaryHtml}
        <div class="words-box">
          <div class="section-label">AMOUNT IN WORDS</div>
          <div class="words-val">${esc(inv.amountInWords || paiseToIndianRupeesWords(inv.totalPaise))}</div>
        </div>
      </div>

      <div>
        <div class="totals-card">
          <div class="totals-rows">
            <div class="totals-row">
              <span>${isGst ? "Taxable value" : "Subtotal"}</span>
              <span>${formatInr(inv.taxablePaise)}</span>
            </div>
            ${
              isGst
                ? isIgst
                  ? `<div class="totals-row"><span>IGST (${inv.gstRate}%)</span><span>${formatInr(inv.igstPaise)}</span></div>`
                  : `<div class="totals-row"><span>CGST</span><span>${formatInr(inv.cgstPaise)}</span></div>
                     <div class="totals-row"><span>SGST</span><span>${formatInr(inv.sgstPaise)}</span></div>`
                : ""
            }
          </div>
          <div class="totals-banner">
            <span class="totals-banner-label">Invoice total</span>
            <span class="totals-banner-val">${formatInr(inv.totalPaise)}</span>
          </div>
        </div>

        <div class="payment-card">
          <div class="section-label">PAYMENT</div>
          <table class="kv-table">
            <tr><td class="kv-key">Status</td><td class="kv-val">${esc(inv.paymentStatusLabel || "Paid in full")}</td></tr>
            <tr><td class="kv-key">Paid on</td><td class="kv-val">${esc(formatDate(inv.paidOn || inv.invoiceDate))}</td></tr>
            <tr><td class="kv-key">Method</td><td class="kv-val">${esc(inv.paymentMethod || "Online / Platform")}</td></tr>
            ${inv.gatewayPaymentId ? `<tr><td class="kv-key">Payment ID</td><td class="kv-val">${esc(inv.gatewayPaymentId)}</td></tr>` : ""}
            ${inv.gatewayOrderId ? `<tr><td class="kv-key">Order ID</td><td class="kv-val">${esc(inv.gatewayOrderId)}</td></tr>` : ""}
          </table>
        </div>
      </div>
    </section>

    <section class="notes-block">
      <div class="section-label">NOTES</div>
      <ul class="notes-list">${notesList}</ul>
    </section>

    <footer class="footer-sign">
      <div>${esc(inv.seller.footerDisclaimer)}</div>
      <div class="sign-right">
        For ${esc(inv.seller.sellerName)}
        <strong>${esc(inv.seller.signatoryLabel)}</strong>
      </div>
    </footer>
  </div>
  ${inv.autoPrint ? `<script>window.addEventListener('load', () => setTimeout(() => window.print(), 250));</script>` : ""}
</body>
</html>`;
}
