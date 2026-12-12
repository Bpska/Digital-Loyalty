import { calculateBusinessGst } from './businessGst.js';

/**
 * Computes authoritative bill breakdown for an active table order,
 * preserving backend-computed coupon/discount totals and tax when available.
 */
export function resolveTableOrderBillSummary(activeOrder, businessGst) {
  if (!activeOrder || !Array.isArray(activeOrder.items) || activeOrder.items.length === 0) {
    return { subtotal: 0, discountAmount: 0, couponCode: null, tax: 0, total: 0 };
  }

  const itemsSum = activeOrder.items.reduce(
    (sum, it) => sum + (Number(it.price) || 0) * (Number(it.qty ?? it.quantity) || 1),
    0,
  );
  const subtotal = Number(activeOrder.subtotal) || itemsSum;
  const discountAmount = Math.max(0, Number(activeOrder.discountAmount) || 0);
  const couponCode = activeOrder.couponCode || null;

  const hasAuthoritativeTotal =
    activeOrder.total !== undefined &&
    activeOrder.total !== null &&
    Number.isFinite(Number(activeOrder.total));

  if (hasAuthoritativeTotal) {
    const serverTotal = Number(activeOrder.total);
    const serverTax =
      activeOrder.tax !== undefined && activeOrder.tax !== null && Number.isFinite(Number(activeOrder.tax))
        ? Number(activeOrder.tax)
        : calculateBusinessGst(Math.max(0, subtotal - discountAmount), businessGst).tax;
    return {
      subtotal: Number(subtotal.toFixed(2)),
      discountAmount: Number(discountAmount.toFixed(2)),
      couponCode,
      tax: Number(serverTax.toFixed(2)),
      total: Number(serverTotal.toFixed(2)),
    };
  }

  const discountedSubtotal = Math.max(0, subtotal - discountAmount);
  const { tax, total } = calculateBusinessGst(discountedSubtotal, businessGst);
  return {
    subtotal: Number(subtotal.toFixed(2)),
    discountAmount: Number(discountAmount.toFixed(2)),
    couponCode,
    tax,
    total,
  };
}
