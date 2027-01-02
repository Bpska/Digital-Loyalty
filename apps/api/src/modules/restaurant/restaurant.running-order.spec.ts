jest.mock('uuid', () => ({ v7: () => 'uuid-test' }));

import { Prisma } from '@prisma/client';
import { RestaurantService } from './restaurant.service';

describe('RestaurantService HL-16 running-order table aggregation', () => {
  const businessId = 'biz-1';
  const branchId = 'branch-1';
  const tableId = 'table-run01';

  it('rejects a stale settlement amount before updating the order', async () => {
    const tx = {
      $executeRaw: jest.fn(), branch: { findFirst: jest.fn(async () => ({ id: branchId })) },
      user: { findUnique: jest.fn().mockResolvedValue(null) },
      diningTable: { findFirst: jest.fn().mockResolvedValue({ id: tableId }) },
      tableSession: { findMany: jest.fn().mockResolvedValue([]) },
      numberSeries: {
        findFirst: jest.fn().mockResolvedValue({ id: 'series-1', prefix: 'INV' }),
        update: jest.fn().mockResolvedValue({ nextNumber: BigInt(2) }),
      },
      salesDocument: {
        findFirst: jest.fn().mockResolvedValue(null),
        findMany: jest.fn(async () => [{ id: 'order', customerId: null, grandTotal: new Prisma.Decimal(300), paidTotal: new Prisma.Decimal(0) }]),
        updateMany: jest.fn(),
      },
    };
    const service = new RestaurantService({ forTenant: async (_id: string, work: (db: typeof tx) => unknown) => work(tx) } as never);
    await expect(service.settleBill(businessId, 'actor', { tableId, branchId, expectedTotal: 100, paymentMode: 'CASH', invoiceNo: 'DUMMY' })).rejects.toThrow('The bill total changed');
    expect(tx.salesDocument.updateMany).not.toHaveBeenCalled();
  });

  it('aggregates all OPEN orders for a table in chronological order', async () => {
    const firstOrder = {
      id: 'ord-1',
      docNo: '#ORD-BDE6',
      diningTableId: tableId,
      tableSessionId: 'sess-1',
      customerId: null,
      createdAt: new Date('2026-12-09T04:30:00Z'),
      subtotal: new Prisma.Decimal(179),
      taxableTotal: new Prisma.Decimal(179),
      paidTotal: new Prisma.Decimal(0),
      cgst: new Prisma.Decimal(0),
      sgst: new Prisma.Decimal(0),
      igst: new Prisma.Decimal(0),
      cess: new Prisma.Decimal(0),
      discountTotal: new Prisma.Decimal(0),
      grandTotal: new Prisma.Decimal(179),
      lines: [
        {
          id: 'line-1',
          variantId: 'var-1',
          qty: new Prisma.Decimal(1),
          unitPrice: new Prisma.Decimal(179),
          lineTotal: new Prisma.Decimal(179),
          variant: { item: { name: 'Paneer Tikka Sandwich' } },
        },
      ],
    };
    const secondOrder = {
      id: 'ord-2',
      docNo: '#ORD-C998',
      diningTableId: tableId,
      tableSessionId: 'sess-1',
      customerId: null,
      createdAt: new Date('2026-12-09T04:35:00Z'),
      subtotal: new Prisma.Decimal(119),
      taxableTotal: new Prisma.Decimal(119),
      paidTotal: new Prisma.Decimal(0),
      cgst: new Prisma.Decimal(0),
      sgst: new Prisma.Decimal(0),
      igst: new Prisma.Decimal(0),
      cess: new Prisma.Decimal(0),
      discountTotal: new Prisma.Decimal(0),
      grandTotal: new Prisma.Decimal(119),
      lines: [
        {
          id: 'line-2',
          variantId: 'var-2',
          qty: new Prisma.Decimal(1),
          unitPrice: new Prisma.Decimal(119),
          lineTotal: new Prisma.Decimal(119),
          variant: { item: { name: 'Chocolate Fudge Brownie' } },
        },
      ],
    };

    const tx = {
      branch: { findFirst: jest.fn().mockResolvedValue({ id: branchId }) },
      diningTable: {
        findMany: jest.fn().mockResolvedValue([
          { id: tableId, name: 'QA-RUN01', code: 'QA-RUN01', capacity: 2, status: 'OCCUPIED' },
        ]),
      },
      tableSession: {
        findMany: jest.fn().mockResolvedValue([
          { id: 'sess-1', tableId, guestCount: 2, openedAt: new Date('2026-12-09T04:30:00Z') },
        ]),
      },
      salesDocument: {
        // Returned newest-first from DB
        findMany: jest.fn().mockResolvedValue([secondOrder, firstOrder]),
      },
      user: { findMany: jest.fn().mockResolvedValue([]) },
      outboxEvent: { findMany: jest.fn().mockResolvedValue([]) },
    };

    const db = {
      forTenant: jest.fn((_bizId: string, fn: (t: typeof tx) => Promise<unknown>) => fn(tx)),
    };

    const service = new RestaurantService(db as never);
    const tables = await service.listTables(businessId, branchId);

    expect(tables).toHaveLength(1);
    const active = tables[0]!.activeOrder!;
    expect(active).toBeTruthy();
    expect(active.kotId).toBe('#ORD-BDE6 + #ORD-C998');
    expect(active.documentIds).toEqual(['ord-1', 'ord-2']);
    expect(active.items).toHaveLength(2);
    expect(active.items.map((i: { name: string }) => i.name)).toEqual([
      'Paneer Tikka Sandwich',
      'Chocolate Fudge Brownie',
    ]);
    expect(active.subtotal).toBe(298);
    expect(active.total).toBe(298);
  });

  it('marks all OPEN orders for the table as PAID during settleBill', async () => {
    const updateCalls: Array<{ id: string; data: Record<string, unknown> }> = [];
    const tx = {
      $executeRaw: jest.fn().mockResolvedValue(1),
      branch: { findFirst: jest.fn().mockResolvedValue({ id: branchId }) },
      user: { findUnique: jest.fn().mockResolvedValue(null) },
      tableSession: { findMany: jest.fn().mockResolvedValue([]) },
      billingPayment: { create: jest.fn() },
      outboxEvent: { create: jest.fn() },
      numberSeries: {
        findFirst: jest.fn().mockResolvedValue({ id: 'series-1', prefix: 'INV' }),
        update: jest.fn().mockResolvedValue({ nextNumber: BigInt(2) }),
      },
      salesDocument: {
        findFirst: jest.fn().mockResolvedValue(null),
        findMany: jest.fn().mockResolvedValue([
          { id: 'ord-2', docNo: '#ORD-C998', customerId: null, grandTotal: new Prisma.Decimal(119), paidTotal: new Prisma.Decimal(0) },
          { id: 'ord-1', docNo: '#ORD-BDE6', customerId: null, grandTotal: new Prisma.Decimal(179), paidTotal: new Prisma.Decimal(0) },
        ]),
        updateMany: jest.fn(async (args: { where: { id: string }; data: Record<string, unknown> }) => {
          updateCalls.push({ id: args.where.id, data: args.data });
          return { count: 1 };
        }),
      },
      diningTable: { findFirst: jest.fn().mockResolvedValue({ id: tableId }), updateMany: jest.fn().mockResolvedValue({ count: 1 }) },
    };

    const db = {
      forTenant: jest.fn((_bizId: string, fn: (t: typeof tx) => Promise<unknown>) => fn(tx)),
    };

    const service = new RestaurantService(db as never);
    await service.settleBill(businessId, 'actor-1', {
      tableId,
      invoiceNo: 'INV-1001',
      grandTotal: 298,
      paymentMode: 'CASH',
      cashTendered: 298,
      branchId,
    });

    expect(updateCalls).toHaveLength(2);
    expect(updateCalls[0]!.id).toBe('ord-2');
    expect(updateCalls[0]!.data.status).toBe('PAID');
    expect(updateCalls[1]!.id).toBe('ord-1');
    expect(updateCalls[1]!.data.status).toBe('PAID');
    expect(tx.diningTable.updateMany).toHaveBeenCalledWith({
      where: { id: tableId, businessId },
      data: { status: 'AVAILABLE' },
    });
  });
});
