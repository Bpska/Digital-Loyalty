import { ItemKind, StockMovementType } from '@prisma/client';
import { CatalogueService } from './catalogue.service';

describe('CatalogueService', () => {
  let service: CatalogueService;
  let mockTenantPrisma: any;

  beforeEach(() => {
    mockTenantPrisma = {
      forTenant: jest.fn((businessId, callback) => {
        const tx = {
          item: {
            findMany: jest.fn().mockResolvedValue([
              { id: 'item-1', name: 'Coffee', kind: ItemKind.GOODS, variants: [{ id: 'v-1', sku: 'COFFEE-1' }] },
            ]),
            findFirst: jest.fn(),
            create: jest.fn(),
            update: jest.fn(),
          },
          unit: {
            findFirst: jest.fn().mockResolvedValue({ id: 'unit-1', code: 'PCS' }),
          },
          taxRate: {
            findFirst: jest.fn().mockResolvedValue({ id: 'tax-1', rate: '0.05' }),
          },
          itemVariant: {
            findUnique: jest.fn().mockResolvedValue(null),
            findFirst: jest.fn().mockResolvedValue(null),
          },
          priceList: {
            findFirst: jest.fn().mockResolvedValue({ id: 'plist-1', isDefault: true }),
            create: jest.fn(),
          },
          priceListItem: {
            create: jest.fn().mockResolvedValue({ id: 'pli-1' }),
          },
          stockBatch: {
            create: jest.fn().mockResolvedValue({ id: 'batch-1' }),
            upsert: jest.fn().mockResolvedValue({ id: 'batch-1' }),
          },
          stockBalance: {
            create: jest.fn().mockResolvedValue({ id: 'bal-1', onHand: '10' }),
            findFirst: jest.fn().mockResolvedValue(null),
            update: jest.fn(),
          },
          stockLedger: {
            create: jest.fn().mockResolvedValue({ id: 'ledg-1' }),
          },
          outboxEvent: {
            create: jest.fn().mockResolvedValue({ id: 'out-1' }),
          },
        };
        return callback(tx);
      }),
    };

    service = new CatalogueService(mockTenantPrisma);
  });

  it('lists catalogue items with search and variant filters', async () => {
    const items = await service.list('bus-1', 'Coffee');
    expect(items).toHaveLength(1);
    expect(items[0]?.name).toBe('Coffee');
  });

  it('automatically applies saved business GST to a newly added service', async () => {
    const tx = {
      business: { findFirst: jest.fn().mockResolvedValue({ category: 'SALON' }) },
      businessIndustryPack: { findUnique: jest.fn().mockResolvedValue({ settings: { serviceTax: { taxRateId: 'business-gst', priceIncludesTax: true } } }) },
      unit: { findFirst: jest.fn().mockResolvedValue({ id: 'unit-1' }) },
      taxRate: { findFirst: jest.fn().mockResolvedValue({ id: 'business-gst' }) },
      itemVariant: { findUnique: jest.fn().mockResolvedValue(null) },
      item: { create: jest.fn().mockResolvedValue({ id: 'service-1' }) },
      outboxEvent: { create: jest.fn() },
    };
    mockTenantPrisma.forTenant.mockImplementationOnce((_businessId: string, callback: any) => callback(tx));
    await service.create('business-a', { name: 'Haircut', kind: ItemKind.SERVICE, baseUnitId: 'unit-1' } as any);
    expect(tx.item.create.mock.calls[0][0].data).toMatchObject({ taxRateId: 'business-gst', priceIncludesTax: true, tracksStock: false });
  });


  it('creates an item with opening stock and writes to stock ledger', async () => {
    const itemData = {
      name: 'Organic Milk',
      kind: ItemKind.GOODS,
      baseUnitId: 'unit-1',
      taxRateId: 'tax-1',
      sku: 'MILK-001',
      mrp: '60.00',
      sellingPrice: '58.00',
      openingStock: '25',
      locationId: 'loc-1',
    };

    let txCaptured: any;
    mockTenantPrisma.forTenant.mockImplementationOnce((businessId: string, cb: any) => {
      txCaptured = {
        unit: { findFirst: jest.fn().mockResolvedValue({ id: 'unit-1' }) },
        taxRate: { findFirst: jest.fn().mockResolvedValue({ id: 'tax-1' }) },
        itemVariant: { findUnique: jest.fn().mockResolvedValue(null) },
        item: {
          create: jest.fn().mockResolvedValue({ id: 'item-milk', name: 'Organic Milk', variants: [{ id: 'var-milk' }] }),
        },
        priceList: { findFirst: jest.fn().mockResolvedValue({ id: 'pl-1' }) },
        priceListItem: { create: jest.fn().mockResolvedValue({ id: 'pli-1' }) },
        stockBalance: { create: jest.fn().mockResolvedValue({ id: 'bal-1' }) },
        stockLedger: { create: jest.fn().mockResolvedValue({ id: 'ledg-1' }) },
        outboxEvent: { create: jest.fn().mockResolvedValue({ id: 'out-1' }) },
      };
      return cb(txCaptured);
    });

    const created = await service.create('bus-1', itemData as any);
    expect(created.id).toBe('item-milk');
    expect(txCaptured.item.create).toHaveBeenCalled();
    expect(txCaptured.stockLedger.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          movementType: StockMovementType.OPENING,
          locationId: 'loc-1',
        }),
      }),
    );
  });
});
