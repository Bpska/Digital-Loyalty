import { Prisma } from '@prisma/client';

const zero = () => new Prisma.Decimal(0);
const money = (v: Prisma.Decimal.Value) => new Prisma.Decimal(v).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);

export interface OpenOrderSummaryInput {
  id: string;
  docNo: string | null;
  diningTableId: string | null;
  tableSessionId: string | null;
  customerId: string | null;
  subtotal: Prisma.Decimal;
  discountTotal: Prisma.Decimal;
  taxableTotal: Prisma.Decimal;
  cgst: Prisma.Decimal;
  sgst: Prisma.Decimal;
  igst: Prisma.Decimal;
  cess: Prisma.Decimal;
  grandTotal: Prisma.Decimal;
  paidTotal: Prisma.Decimal;
  balanceDue: Prisma.Decimal;
  createdAt: Date;
  discounts?: Array<{ source: string; sourceRef: string | null; amount: Prisma.Decimal }>;
  lines: Array<{
    id: string;
    variantId: string;
    unitId: string;
    qty: Prisma.Decimal;
    unitPrice: Prisma.Decimal;
    discount: Prisma.Decimal;
    lineTotal: Prisma.Decimal;
    kitchenStatus: string | null;
    note: string | null;
    variant?: { item?: { name?: string | null } | null } | null;
  }>;
}

/** Cancelled kitchen lines stay on the order for history but are never shown or charged. */
export const billableLines = { OR: [{ kitchenStatus: null }, { kitchenStatus: { not: 'CANCELLED' as const } }] };

/** Orders T-2 before T-11, unlike a plain text sort. */
/**
 * A refunded bill stays on record (paid bills cannot be edited) with a negative REFUNDED payment
 * against it. It no longer counts as a sale anywhere.
 */
export const notRefunded = { payments: { none: { status: 'REFUNDED' as const } } };

export const naturalTableOrder = (a: { area: string | null; name: string }, b: { area: string | null; name: string }) =>
  String(a.area ?? '').localeCompare(String(b.area ?? '')) || a.name.localeCompare(b.name, 'en', { numeric: true });

type BillDoc = {
  discountTotal: Prisma.Decimal; taxableTotal: Prisma.Decimal; cgst: Prisma.Decimal; sgst: Prisma.Decimal; igst: Prisma.Decimal; cess: Prisma.Decimal; grandTotal: Prisma.Decimal;
  lines: { id: string; qty: Prisma.Decimal; unitPrice: Prisma.Decimal; discount: Prisma.Decimal; taxableValue: Prisma.Decimal; cgst: Prisma.Decimal; sgst: Prisma.Decimal; igst: Prisma.Decimal; lineTotal: Prisma.Decimal }[];
};

/** What can still be discounted on each line: its price minus any discount it already has. */
export const discountableAmounts = (docs: BillDoc[]) =>
  docs.flatMap((doc) => (doc.lines ?? []).map((line) => Prisma.Decimal.max(money(line.qty.mul(line.unitPrice)).minus(line.discount), zero())));

/**
 * Applies extra per-line discounts to open table orders. Tax, taxable value and line total shrink
 * in the same proportion, which holds for both tax-inclusive and tax-exclusive prices.
 */
export function discountTableDocs<T extends BillDoc>(docs: T[], allocations: Prisma.Decimal[]) {
  let index = 0;
  return docs.map((doc) => {
    const total = { discountTotal: doc.discountTotal, taxableTotal: doc.taxableTotal, cgst: doc.cgst, sgst: doc.sgst, igst: doc.igst, cess: doc.cess, grandTotal: doc.grandTotal };
    const lines: { id: string; data: Record<string, Prisma.Decimal> }[] = [];
    let extra = zero();
    for (const line of doc.lines ?? []) {
      const room = Prisma.Decimal.max(money(line.qty.mul(line.unitPrice)).minus(line.discount), zero());
      const cut = allocations[index++] ?? zero();
      if (cut.lte(0) || room.lte(0)) continue;
      const factor = room.minus(cut).div(room);
      const taxableValue = money(line.taxableValue.mul(factor));
      const cgst = money(line.cgst.mul(factor));
      const sgst = money(line.sgst.mul(factor));
      const igst = money(line.igst.mul(factor));
      const oldCess = line.lineTotal.minus(line.taxableValue).minus(line.cgst).minus(line.sgst).minus(line.igst);
      const cess = money(oldCess.mul(factor));
      const lineTotal = taxableValue.plus(cgst).plus(sgst).plus(igst).plus(cess);
      lines.push({ id: line.id, data: { discount: line.discount.plus(cut), taxableValue, cgst, sgst, igst, lineTotal } });
      extra = extra.plus(cut);
      total.discountTotal = total.discountTotal.plus(cut);
      total.taxableTotal = total.taxableTotal.minus(line.taxableValue).plus(taxableValue);
      total.cgst = total.cgst.minus(line.cgst).plus(cgst);
      total.sgst = total.sgst.minus(line.sgst).plus(sgst);
      total.igst = total.igst.minus(line.igst).plus(igst);
      total.cess = total.cess.minus(oldCess).plus(cess);
      total.grandTotal = total.grandTotal.minus(line.lineTotal).plus(lineTotal);
    }
    return { doc: { ...doc, ...total }, total, lines, extra };
  });
}

export function aggregateTableOpenOrders(
  docs: OpenOrderSummaryInput[],
  qrEventMap: Map<string, Record<string, any>>,
  userMap: Map<string, { id: string; name: string | null; phone: string | null }>,
) {
  if (!docs.length) return null;

  const sorted = [...docs].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  let subtotal = zero();
  let discountTotal = zero();
  let taxableTotal = zero();
  let taxTotal = zero();
  let grandTotal = zero();
  let balanceDue = zero();
  const couponCodes: string[] = [];
  let customerId: string | null = null;
  let customerName = '';
  let customerPhone = '';
  const items: Array<{
    id: string;
    documentId: string;
    variantId: string;
    unitId: string;
    name: string;
    qty: number;
    price: number;
    discount: number;
    lineTotal: number;
    total: number;
    status: string;
    note: string | null;
  }> = [];
  const notesList: string[] = [];

  for (const doc of sorted) {
    subtotal = subtotal.plus(doc.subtotal);
    discountTotal = discountTotal.plus(doc.discountTotal);
    taxableTotal = taxableTotal.plus(doc.taxableTotal);
    const docTax = doc.cgst.plus(doc.sgst).plus(doc.igst).plus(doc.cess);
    taxTotal = taxTotal.plus(docTax);
    grandTotal = grandTotal.plus(doc.grandTotal);
    balanceDue = balanceDue.plus(doc.grandTotal.minus(doc.paidTotal));

    const qrMeta = qrEventMap.get(doc.id);
    const matchedUser = doc.customerId ? userMap.get(doc.customerId) : null;
    if (!customerId && doc.customerId) customerId = doc.customerId;
    if (!customerName) {
      customerName = String(qrMeta?.customerName || matchedUser?.name || (doc.customerId ? 'App Customer' : '')).trim();
    }
    if (!customerPhone) {
      customerPhone = String(qrMeta?.customerPhone || matchedUser?.phone || '').trim();
    }

    const docCoupon =
      doc.discounts?.find((d) => d.source === 'COUPON')?.sourceRef ||
      (qrMeta?.couponCode ? String(qrMeta.couponCode) : null);
    if (docCoupon && !couponCodes.includes(docCoupon)) {
      couponCodes.push(docCoupon);
    }

    for (const l of doc.lines) {
      items.push({
        id: l.id,
        documentId: doc.id,
        variantId: l.variantId,
        unitId: l.unitId,
        name: l.variant?.item?.name || 'Item',
        qty: Number(l.qty),
        price: Number(l.unitPrice),
        discount: Number(l.discount),
        lineTotal: Number(l.lineTotal),
        total: Number(l.lineTotal),
        status: l.kitchenStatus || 'NEW',
        note: l.note ?? null,
      });
      if (l.note && !notesList.includes(l.note)) notesList.push(l.note);
    }
  }

  const latest = sorted[sorted.length - 1]!;
  return {
    id: sorted[0]!.id,
    documentId: sorted[0]!.id,
    documentIds: sorted.map((d) => d.id),
    orderIds: sorted.map((d) => d.id),
    orderCount: sorted.length,
    orderRef: sorted.map((d) => d.docNo || `#ORD-${d.id.slice(-4).toUpperCase()}`).join(', '),
    kotId: sorted.map((d) => d.docNo || `#ORD-${d.id.slice(-4).toUpperCase()}`).join(' + '),
    openedAt: sorted[0]!.createdAt.toISOString(),
    time: sorted[0]!.createdAt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }),
    orderSource: sorted.some((d) => qrEventMap.has(d.id)) ? 'QR_TABLE' : 'STAFF',
    guestCount: 1,
    customerId,
    customerName: customerName || 'Walk-in Guest',
    customerPhone,
    notes: notesList.join('; '),
    items,
    subtotal: Number(money(subtotal)),
    taxableTotal: Number(money(taxableTotal)),
    tax: Number(money(taxTotal)),
    discountAmount: Number(money(discountTotal)),
    couponCode: couponCodes.length ? couponCodes.join(', ') : null,
    total: Number(money(balanceDue)),
    grandTotal: Number(money(grandTotal)),
  };
}

export function allocatePaymentAcrossDocuments(
  docs: Array<{ id: string; grandTotal: Prisma.Decimal; paidTotal: Prisma.Decimal; balanceDue: Prisma.Decimal }>,
  tenderedAmount: Prisma.Decimal.Value,
  requireFullSettlement = true,
) {
  const tendered = money(tenderedAmount);
  if (tendered.lt(0)) {
    throw new Error('Payment amount cannot be negative');
  }
  const totalDue = money(docs.reduce((sum, d) => sum.plus(d.balanceDue), zero()));
  if (requireFullSettlement && tendered.lt(totalDue)) {
    throw new Error(`Insufficient payment: tendered ${tendered.toFixed(2)} is less than due ${totalDue.toFixed(2)}`);
  }

  let remaining = tendered;
  const allocations = docs.map((doc) => {
    const due = money(doc.balanceDue);
    const applied = remaining.gte(due) ? due : remaining;
    remaining = remaining.minus(applied);
    const nextPaid = money(doc.paidTotal.plus(applied));
    const nextBalance = money(doc.grandTotal.minus(nextPaid));
    return {
      documentId: doc.id,
      due,
      applied,
      nextPaid,
      nextBalance,
      nextStatus: nextBalance.eq(0) ? ('PAID' as const) : applied.gt(0) ? ('PARTIALLY_PAID' as const) : ('OPEN' as const),
    };
  });

  return {
    totalDue,
    tendered,
    appliedTotal: money(totalDue.lte(tendered) ? totalDue : tendered),
    changeDue: money(tendered.gt(totalDue) ? tendered.minus(totalDue) : zero()),
    allocations,
  };
}

export function extractBranchUpiConfig(branch: {
  name?: string | null;
  business?: { name?: string | null } | null;
  metadata?: unknown;
}) {
  const meta = (branch?.metadata && typeof branch.metadata === 'object' ? branch.metadata : {}) as Record<string, unknown>;
  const rawVpa = String(meta.upiVpa || meta.upiId || meta.vpa || '').trim();
  const payeeName = String(meta.upiPayeeName || meta.payeeName || branch?.business?.name || branch?.name || '').trim();
  return {
    upiVpa: rawVpa,
    payeeName,
    isConfigured: /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z0-9.-]{2,64}$/.test(rawVpa),
  };
}
