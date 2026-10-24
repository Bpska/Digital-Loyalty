import { InventoryService } from './inventory.service';
import type { TenantPrismaService } from '../../database/tenant-prisma.service';

describe('InventoryService', () => {
  let service: InventoryService;
  let mockTx: any;
  let mockTenantDb: TenantPrismaService;

  beforeEach(() => {
    mockTx = {
      supplier: {
        findMany: jest.fn(),
        findFirst: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      supplierPayment: {
        findMany: jest.fn(),
        create: jest.fn(),
      },
      purchaseOrder: {
        findMany: jest.fn(),
        findFirst: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      purchaseOrderLine: {
        findMany: jest.fn(),
        createMany: jest.fn(),
        update: jest.fn(),
      },
      purchaseBill: {
        findMany: jest.fn(),
      },
      itemVariant: {
        findMany: jest.fn(),
        findFirst: jest.fn(),
      },
      goodsReceipt: {
        findMany: jest.fn(),
        create: jest.fn(),
      },
      goodsReceiptLine: {
        findMany: jest.fn(),
        create: jest.fn(),
      },
      stockBatch: {
        findMany: jest.fn(),
        findFirst: jest.fn(),
        upsert: jest.fn(),
      },
      stockBalance: {
        findFirst: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      stockLedger: {
        create: jest.fn(),
      },
      stockLocation: {
        findFirst: jest.fn(),
      },
      branch: {
        findFirst: jest.fn(),
      },
    };

    mockTenantDb = {
      forTenant: jest.fn((businessId, cb) => cb(mockTx)),
    } as unknown as TenantPrismaService;

    service = new InventoryService(mockTenantDb);
  });

  describe('listSuppliers', () => {
    it('returns formatted suppliers with calculated payables and order counts', async () => {
      const businessId = '00000000-0000-0000-0000-000000000001';
      mockTx.supplier.findMany.mockResolvedValue([
        {
          id: 'sup-1',
          businessId,
          name: 'Cipla Depot',
          code: 'SUP-CIPLA',
          gstin: '21AABCC1234D1Z5',
          paymentTermsDays: 30,
          isActive: true,
          address: { category: 'Pharmacy' },
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ]);

      mockTx.supplierPayment.findMany.mockResolvedValue([
        { supplierId: 'sup-1', amount: '2000' },
      ]);

      mockTx.purchaseOrder.findMany.mockResolvedValue([
        { supplierId: 'sup-1', grandTotal: '5000', status: 'SENT' },
      ]);

      mockTx.purchaseBill.findMany.mockResolvedValue([]);

      const result = await service.listSuppliers(businessId);
      expect(result).toHaveLength(1);
      expect(result[0]!.name).toBe('Cipla Depot');
      expect(result[0]!.code).toBe('SUP-CIPLA');
      expect(result[0]!.outstandingBalance).toBe(3000); // 5000 spend - 2000 paid
      expect(result[0]!.purchaseOrderCount).toBe(1);
    });

    it('includes the supplier opening balance and subtracts opening payments', async () => {
      const businessId = '00000000-0000-0000-0000-000000000001';
      mockTx.supplier.findMany.mockResolvedValue([{ id: 'sup-2', businessId, name: 'Sharma Kirana Store', code: 'SUP-KIRANA', paymentTermsDays: 0, isActive: true, address: { category: 'Kirana / Grocery', openingBalance: 10000 }, createdAt: new Date(), updatedAt: new Date() }]);
      mockTx.supplierPayment.findMany.mockResolvedValue([{ supplierId: 'sup-2', amount: '2500' }]);
      mockTx.purchaseOrder.findMany.mockResolvedValue([]);
      mockTx.purchaseBill.findMany.mockResolvedValue([]);

      const result = await service.listSuppliers(businessId);

      expect(result[0]!.category).toBe('Kirana / Grocery');
      expect(result[0]!.openingBalance).toBe(10000);
      expect(result[0]!.outstandingBalance).toBe(7500);
    });
  });

  describe('createSupplier', () => {
    it('creates supplier with unique code and default 30 days terms', async () => {
      const businessId = '00000000-0000-0000-0000-000000000001';
      mockTx.supplier.findFirst.mockResolvedValue(null);
      mockTx.supplier.create.mockImplementation((args: any) => Promise.resolve(args.data));

      const created = await service.createSupplier(businessId, {
        name: 'New Agro Supplier',
        code: 'AGRO-01',
        category: 'F&B / Dairy',
      });

      expect(created.name).toBe('New Agro Supplier');
      expect(created.code).toBe('AGRO-01');
      expect(created.paymentTermsDays).toBe(30);
    });
  });

  describe('listBatches', () => {
    it('ranks batches by FEFO and assigns expiry buckets', async () => {
      const businessId = '00000000-0000-0000-0000-000000000001';
      const nearDate = new Date(Date.now() + 15 * 24 * 60 * 60 * 1000); // 15 days
      mockTx.stockBatch.findMany.mockResolvedValue([
        {
          id: 'b-1',
          variantId: 'v-1',
          batchNo: 'LOT-EXP-15',
          expiryDate: nearDate,
          purchaseRate: '100',
          mrp: '140',
          variant: {
            itemId: 'item-1',
            name: 'Cough Syrup',
            sku: 'CS-01',
            item: { name: 'Cough Syrup', drugSchedule: 'Schedule H', baseUnit: { code: 'BTL' } },
          },
          balances: [{ onHand: '25', location: { name: 'Main Pharmacy Store' } }],
        },
      ]);

      const batches = await service.listBatches(businessId);
      expect(batches).toHaveLength(1);
      expect(batches[0]!.batchNo).toBe('LOT-EXP-15');
      expect(batches[0]!.bucket).toBe('0_30_DAYS');
      expect(batches[0]!.units).toBe(25);
      expect(batches[0]!.atRiskValuation).toBe(2500);
    });
  });
});
