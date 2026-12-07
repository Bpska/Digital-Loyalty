import test from 'node:test';
import assert from 'node:assert/strict';
import { checkoutAmount, checkoutReceipt, isBookingPaid } from './salonCheckout.js';

test('appointment receipt keeps saved customer, service and booking details and decimal totals', () => {
  const result = checkoutReceipt({ booking: { id: 'booking', bookingNumber: 'BK-1', bookingDate: '2026-12-04', bookingTime: '11:00 AM', staffName: 'Stylist' }, payment: { receiptNumber: 'REC-1', amount: '148.50', customerName: 'Client', customerPhone: '9000000000', serviceName: 'Haircut', paymentMethod: 'CASH' } });
  assert.equal(result.bookingNumber, 'BK-1');
  assert.equal(result.customerPhone, '9000000000');
  assert.equal(result.items[0].name, 'Haircut');
  assert.equal(result.grandTotal, 148.5);
  assert.equal(result.items[0].price, 148.5);
  assert.equal(checkoutAmount({ amount: '148.50' }), 148.5);
});
test('existing receipts and paid visits cannot be collected again in the UI', () => {
  assert.equal(isBookingPaid({ hasReceipt: true, paymentStatus: 'PENDING' }), true);
  assert.equal(isBookingPaid({ paymentStatus: 'PAID' }), true);
  assert.equal(isBookingPaid({ paymentStatus: 'PENDING' }), false);
});
