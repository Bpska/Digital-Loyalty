import { Prisma } from '@prisma/client';
import {
  aggregateTableOpenOrders,
  allocatePaymentAcrossDocuments,
  extractBranchUpiConfig,
} from './restaurant-billing';

describe('restaurant-billing (CF-01..CF-05)', () => {
  it('CF-03 & CF-04: aggregates multiple open orders and applied coupons for a table', () => {
    const doc1 = {
      id: 'doc-1',
      docNo: 'ORD-001',
      diningTableId: 'tbl-1',
      tableSessionId: 'sess-1',
      customerId: 'cust-1',
      subtotal: new Prisma.Decimal('100.00'),
      discountTotal: new Prisma.Decimal('0.00'),
      taxableTotal: new Prisma.Decimal('100.00'),
      cgst: new Prisma.Decimal('2.50'),
      sgst: new Prisma.Decimal('2.50'),
      igst: new Prisma.Decimal('0.00'),
      cess: new Prisma.Decimal('0.00'),
      grandTotal: new Prisma.Decimal('105.00'),
      paidTotal: new Prisma.Decimal('0.00'),
      balanceDue: new Prisma.Decimal('105.00'),
      createdAt: new Date('2026-12-12T10:00:00Z'),
      discounts: [],
      lines: [
        {
          id: 'l-1',
          variantId: 'var-1',
          unitId: 'u-1',
          qty: new Prisma.Decimal('1'),
          unitPrice: new Prisma.Decimal('100.00'),
          discount: new Prisma.Decimal('0.00'),
          lineTotal: new Prisma.Decimal('105.00'),
          kitchenStatus: 'SERVED',
          note: null,
          variant: { item: { name: 'Filter Coffee' } },
        },
      ],
    };

    const doc2 = {
      id: 'doc-2',
      docNo: 'ORD-002',
      diningTableId: 'tbl-1',
      tableSessionId: 'sess-1',
      customerId: 'cust-1',
      subtotal: new Prisma.Decimal('200.00'),
      discountTotal: new Prisma.Decimal('50.00'),
      taxableTotal: new Prisma.Decimal('150.00'),
      cgst: new Prisma.Decimal('3.75'),
      sgst: new Prisma.Decimal('3.75'),
      igst: new Prisma.Decimal('0.00'),
      cess: new Prisma.Decimal('0.00'),
      grandTotal: new Prisma.Decimal('157.50'),
      paidTotal: new Prisma.Decimal('0.00'),
      balanceDue: new Prisma.Decimal('157.50'),
      createdAt: new Date('2026-12-12T10:15:00Z'),
      discounts: [{ source: 'COUPON', sourceRef: 'CAFE50', amount: new Prisma.Decimal('50.00') }],
      lines: [
        {
          id: 'l-2',
          variantId: 'var-2',
          unitId: 'u-1',
          qty: new Prisma.Decimal('2'),
          unitPrice: new Prisma.Decimal('100.00'),
          discount: new Prisma.Decimal('50.00'),
          lineTotal: new Prisma.Decimal('157.50'),
          kitchenStatus: 'READY',
          note: 'Hot',
          variant: { item: { name: 'Latte' } },
        },
      ],
    };

    const qrMap = new Map([['doc-2', { customerName: 'Riya', couponCode: 'CAFE50' }]]);
    const userMap = new Map([['cust-1', { id: 'cust-1', name: 'Riya', phone: '+919999999999' }]]);

    const agg = aggregateTableOpenOrders([doc2, doc1], qrMap, userMap);
    expect(agg).not.toBeNull();
    expect(agg!.orderCount).toBe(2);
    expect(agg!.orderIds).toEqual(['doc-1', 'doc-2']);
    expect(agg!.subtotal).toBe(300);
    expect(agg!.discountAmount).toBe(50);
    expect(agg!.couponCode).toBe('CAFE50');
    expect(agg!.tax).toBe(12.5);
    expect(agg!.total).toBe(262.5);
    expect(agg!.items).toHaveLength(2);
  });

  it('CF-03 & CF-01: allocates full combined settlement across orders and rejects insufficient cash', () => {
    const docs = [
      { id: 'd1', grandTotal: new Prisma.Decimal('100.00'), paidTotal: new Prisma.Decimal('0.00'), balanceDue: new Prisma.Decimal('100.00') },
      { id: 'd2', grandTotal: new Prisma.Decimal('200.00'), paidTotal: new Prisma.Decimal('0.00'), balanceDue: new Prisma.Decimal('200.00') },
    ];

    expect(() => allocatePaymentAcrossDocuments(docs, 250, true)).toThrow(/Insufficient payment/);

    const settled = allocatePaymentAcrossDocuments(docs, 350, true);
    expect(settled.totalDue.toFixed(2)).toBe('300.00');
    expect(settled.changeDue.toFixed(2)).toBe('50.00');
    expect(settled.allocations[0]!.applied.toFixed(2)).toBe('100.00');
    expect(settled.allocations[1]!.applied.toFixed(2)).toBe('200.00');
    expect(settled.allocations.every((a) => a.nextBalance.eq(0) && a.nextStatus === 'PAID')).toBe(true);
  });

  it('CF-05: extracts branch UPI VPA without substituting any hardcoded default', () => {
    const unconfigured = extractBranchUpiConfig({ name: 'Main Cafe', metadata: {} });
    expect(unconfigured.isConfigured).toBe(false);
    expect(unconfigured.upiVpa).toBe('');

    const configured = extractBranchUpiConfig({
      name: 'Indiranagar Cafe',
      business: { name: 'Roast House' },
      metadata: { upiVpa: 'roast@okicici', upiPayeeName: 'Roast House Indiranagar' },
    });
    expect(configured.isConfigured).toBe(true);
    expect(configured.upiVpa).toBe('roast@okicici');
    expect(configured.payeeName).toBe('Roast House Indiranagar');
  });
});

