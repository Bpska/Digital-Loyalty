jest.mock('uuid', () => ({ v7: () => '0199f04c-9b7a-7000-8000-000000000001' }));
import { createHash } from 'node:crypto';
import { DomainException } from '../src/common/errors/domain.exception';
import { ErrorCode } from '../src/common/errors/error-codes';
import { SalesService } from '../src/modules/sales/sales.service';
import type { PrismaService } from '../src/database/prisma.service';
import type { TenantPrismaService } from '../src/database/tenant-prisma.service';

describe('SalesService Idempotency, Transactional Validation & Reconciliation', () => {
  const businessId = '00000000-0000-0000-0000-000000000001';
  const actorId = '00000000-0000-0000-0000-000000000002';
  const branchId = '00000000-0000-0000-0000-000000000003';

  let mockTx: any;
  let tenantPrisma: TenantPrismaService;
  let service: SalesService;

  beforeEach(() => {
    mockTx = {
      // A retail shop: cafes and restaurants are refused on these sales routes.
      business: { findFirst: jest.fn().mockResolvedValue({ category: 'RETAIL' }) },
      branch: {
        findFirst: jest.fn().mockResolvedValue({ id: branchId, isActive: true }),
        create: jest.fn(),
      },
      idempotencyKey: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      salesDocument: {
        findUnique: jest.fn(),
        create: jest.fn().mockImplementation(({ data }) => Promise.resolve({ ...data, id: 'doc-123' })),
      },
      item: {
        findMany: jest.fn().mockResolvedValue([]),
      },
      stockBalance: {
        findFirst: jest.fn(),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      customer: {
        findFirst: jest.fn(),
      },
      loyaltyWallet: {
        findUnique: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      loyaltyTransaction: {
        create: jest.fn(),
      },
      outboxEvent: {
        create: jest.fn().mockResolvedValue({ id: 'outbox-1' }),
      },
    };

    tenantPrisma = {
      forTenant: jest.fn((_bId: string, work: (tx: any) => Promise<any>) => work(mockTx)),
    } as unknown as TenantPrismaService;

    service = new SalesService(tenantPrisma);
  });

  it('detects concurrent duplicate requests (double-taps) and throws IDEMPOTENCY_KEY_IN_PROGRESS', async () => {
    const key = 'op-double-tap-1';
    const dto = { grandTotal: 250, paymentMethod: 'UPI' };
    const hash = createHash('sha256').update(JSON.stringify(dto)).digest('hex');

    // Simulate key is already locked by an in-flight request
    mockTx.idempotencyKey.findUnique.mockResolvedValue({
      id: 'key-1',
      key,
      requestHash: hash,
      lockedUntil: new Date(Date.now() + 20_000), // in the future
      statusCode: null,
    });
    mockTx.salesDocument.findUnique.mockResolvedValue(null);

    await expect(service.createQuickSale(businessId, actorId, dto, key)).rejects.toThrow(
      expect.objectContaining({
        code: ErrorCode.IDEMPOTENCY_KEY_IN_PROGRESS,
      }),
    );
    expect(mockTx.salesDocument.create).not.toHaveBeenCalled();
    expect(mockTx.outboxEvent.create).not.toHaveBeenCalled();
  });

  it('safely replays existing order when retried with the exact same operation ID', async () => {
    const key = 'op-replay-1';
    const dto = { grandTotal: 300, paymentMethod: 'CASH' };
    const hash = createHash('sha256').update(JSON.stringify(dto)).digest('hex');

    const existingDoc = {
      id: 'doc-existing-99',
      docNo: 'INV-2026-9999',
      grandTotal: '300.00',
      idempotencyKey: key,
      status: 'PAID',
    };

    mockTx.idempotencyKey.findUnique.mockResolvedValue({
      id: 'key-2',
      key,
      requestHash: hash,
      statusCode: 201,
      responseBody: existingDoc,
    });
    mockTx.salesDocument.findUnique.mockResolvedValue(existingDoc);

    const result = await service.createQuickSale(businessId, actorId, dto, key);
    expect(result).toEqual(existingDoc);
    // Crucial: No duplicate sales document created!
    expect(mockTx.salesDocument.create).not.toHaveBeenCalled();
  });

  it('rejects reusing the same idempotency key with a DIFFERENT payload (IDEMPOTENCY_KEY_CONFLICT)', async () => {
    const key = 'op-conflict-1';
    const originalDto = { grandTotal: 100, paymentMethod: 'CASH' };
    const modifiedDto = { grandTotal: 500, paymentMethod: 'CARD' };
    const originalHash = createHash('sha256').update(JSON.stringify(originalDto)).digest('hex');

    mockTx.idempotencyKey.findUnique.mockResolvedValue({
      id: 'key-3',
      key,
      requestHash: originalHash, // different hash
      lockedUntil: null,
      statusCode: 201,
    });

    await expect(service.createQuickSale(businessId, actorId, modifiedDto, key)).rejects.toThrow(
      expect.objectContaining({
        code: ErrorCode.IDEMPOTENCY_KEY_CONFLICT,
      }),
    );
    expect(mockTx.salesDocument.create).not.toHaveBeenCalled();
  });

  it('transactionally validates stock and aborts sale with INSUFFICIENT_STOCK if on-hand is low', async () => {
    const dto = {
      grandTotal: 150,
      lines: [{ itemId: 'item-chai', quantity: 10, unitPrice: 15 }],
    };

    mockTx.idempotencyKey.findUnique.mockResolvedValue(null);
    mockTx.item.findMany.mockResolvedValue([
      {
        id: 'item-chai',
        name: 'Masala Chai',
        tracksStock: true,
        variants: [{ id: 'var-chai' }],
      },
    ]);
    mockTx.stockBalance.findFirst.mockResolvedValue({
      id: 'bal-1',
      onHand: { lt: (qty: number) => 3 < qty, toString: () => '3' }, // only 3 available, 10 requested
      version: 1,
    });

    await expect(service.createQuickSale(businessId, actorId, dto, 'op-stock-fail')).rejects.toThrow(
      expect.objectContaining({
        code: ErrorCode.INSUFFICIENT_STOCK,
      }),
    );
    expect(mockTx.salesDocument.create).not.toHaveBeenCalled();
    expect(mockTx.outboxEvent.create).not.toHaveBeenCalled();
  });

  it('transactionally validates points redemption and rejects if wallet balance is insufficient', async () => {
    const dto = {
      grandTotal: 200,
      pointsRedeemed: 150,
      customerId: 'cust-1',
    };

    mockTx.idempotencyKey.findUnique.mockResolvedValue(null);
    mockTx.customer.findFirst.mockResolvedValue({ id: 'cust-1' });
    mockTx.loyaltyWallet.findUnique.mockResolvedValue({
      id: 'wallet-1',
      pointsBalance: 50, // customer only has 50 points, trying to redeem 150
      version: 1,
    });

    await expect(service.createQuickSale(businessId, actorId, dto, 'op-points-fail')).rejects.toThrow(
      expect.objectContaining({
        code: ErrorCode.INSUFFICIENT_POINTS,
      }),
    );
    expect(mockTx.salesDocument.create).not.toHaveBeenCalled();
    expect(mockTx.outboxEvent.create).not.toHaveBeenCalled();
  });

  it('reconciles lost responses safely by operation ID', async () => {
    // 1. When document already exists
    mockTx.salesDocument.findUnique.mockResolvedValue({
      id: 'doc-rec-1',
      docNo: 'INV-2026-REC1',
      status: 'PAID',
    });
    const result1 = await service.reconcile(businessId, 'op-reconcile-1');
    expect(result1).toEqual({
      status: 'CONFIRMED',
      document: expect.objectContaining({ id: 'doc-rec-1' }),
    });

    // 2. When operation is in-progress
    mockTx.salesDocument.findUnique.mockResolvedValue(null);
    mockTx.idempotencyKey.findUnique.mockResolvedValue({
      lockedUntil: new Date(Date.now() + 15_000),
      statusCode: null,
    });
    const result2 = await service.reconcile(businessId, 'op-reconcile-2');
    expect(result2.status).toBe('IN_PROGRESS');

    // 3. When operation is unknown / not found
    mockTx.idempotencyKey.findUnique.mockResolvedValue(null);
    const result3 = await service.reconcile(businessId, 'op-reconcile-3');
    expect(result3).toEqual({ status: 'NOT_FOUND' });
  });
});
