import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveTableOrderBillSummary } from './tableBillTotals.js';

test('CF-04: preserves applied QR coupon discount and backend total instead of rebuilding from undiscounted subtotal', () => {
  const summary = resolveTableOrderBillSummary(
    {
      subtotal: 200,
      discountAmount: 50,
      couponCode: 'CAFE50',
      tax: 7.5,
      total: 157.5,
      items: [{ name: 'Cold Coffee', price: 200, qty: 1 }],
    },
    { gstRate: 5, priceIncludesTax: false },
  );

  assert.equal(summary.subtotal, 200);
  assert.equal(summary.discountAmount, 50);
  assert.equal(summary.couponCode, 'CAFE50');
  assert.equal(summary.tax, 7.5);
  assert.equal(summary.total, 157.5);
});

test('CF-04: computes tax on discounted subtotal when backend total is absent', () => {
  const summary = resolveTableOrderBillSummary(
    {
      subtotal: 200,
      discountAmount: 50,
      couponCode: 'CAFE50',
      items: [{ name: 'Cold Coffee', price: 200, qty: 1 }],
    },
    { gstRate: 5, priceIncludesTax: false },
  );

  assert.equal(summary.discountAmount, 50);
  assert.equal(summary.tax, 7.5);
  assert.equal(summary.total, 157.5);
});

