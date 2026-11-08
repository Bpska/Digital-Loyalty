jest.mock('uuid', () => ({ v7: () => 'generated-id' }));
import { Prisma } from '@prisma/client';
import { DiningService } from './dining.service';

describe('customer dining admin data', () => {
  const businessId = 'business';
  const branchId = 'branch';
  let tx: any;
  let prisma: any;
  let service: DiningService;
  beforeEach(() => {
    tx = {
      branch: { findFirst: jest.fn().mockResolvedValue({ id: branchId, business: { name: 'Saved Cafe' }, name: 'Main', addressLine1: 'Saved Lane', city: 'City' }), create: jest.fn() },
      businessTaxProfile: { findFirst: jest.fn().mockResolvedValue({ registration: 'REGULAR' }) },
      itemVariant: { findMany: jest.fn().mockResolvedValue([{
        id: 'variant', name: 'Default', itemId: 'item', attributes: { menu: { sellingPrice: '999', description: 'Saved description' } },
        item: { name: 'Coffee', baseUnitId: 'unit', mrp: new Prisma.Decimal(80), isVeg: true, kitchenStationId: 'station', category: { name: 'Drinks', details: {} } },
        prices: [{ unitId: 'unit', price: new Prisma.Decimal(125) }],
      }]) },
      kitchenStation: { findMany: jest.fn().mockResolvedValue([{ id: 'station' }]) },
    };
    prisma = { branch: { findMany: jest.fn().mockResolvedValue([{
      id: branchId, businessId, name: 'Main', city: 'Saved City', addressLine1: 'Saved Lane', addressLine2: null,
      latitude: null, longitude: null, phone: null, business: { name: 'Saved Cafe', category: 'Cafe', industryPacks: [] },
    }]) } };
    service = new DiningService(prisma, { forTenant: (_: string, work: any) => work(tx) } as any, {} as any);
  });

  it('publishes real branch IDs and saved contact/location details', async () => {
    const { items } = await service.list();
    expect(items).toEqual([expect.objectContaining({ businessId, branchId, name: 'Saved Cafe', address: 'Saved Lane, Saved City', lane: 'Saved City', phone: null, latitude: null, longitude: null })]);
    expect(prisma.branch.findMany.mock.calls[0][0].where).toMatchObject({ isActive: true, deletedAt: null, business: { status: 'ACTIVE', deletedAt: null } });
  });

  it('does not create a branch or substitute another branch for an invalid link', async () => {
    tx.branch.findFirst.mockResolvedValue(null);
    await expect(service.menu(businessId, 'invalid-branch')).rejects.toThrow('Business branch is not available');
    expect(tx.branch.findFirst).toHaveBeenCalledTimes(1);
    expect(tx.branch.findFirst.mock.calls[0][0].where).toMatchObject({ id: 'invalid-branch', businessId, business: { status: 'ACTIVE', deletedAt: null } });
    expect(tx.branch.create).not.toHaveBeenCalled();
  });

  it('uses the checkout base-unit price and admin description', async () => {
    const menu = await service.menu(businessId, branchId);
    expect(menu.items[0]).toMatchObject({ name: 'Coffee', price: 125, description: 'Saved description', isAvailable: true });
  });

  it('ignores prices for a different unit and uses the checkout MRP fallback', async () => {
    const variants = await tx.itemVariant.findMany();
    variants[0].prices[0].unitId = 'other-unit';
    expect((await service.menu(businessId, branchId)).items[0]?.price).toBe(80);
    variants[0].item.mrp = null;
    expect((await service.menu(businessId, branchId)).items).toEqual([]);
  });

  it.each(['item', 'category'])('hides %s restricted to takeaway by admin', async target => {
    const variants = await tx.itemVariant.findMany();
    const details = target === 'item' ? variants[0].attributes.menu : variants[0].item.category.details;
    details.availableChannels = ['Takeaway'];
    expect((await service.menu(businessId, branchId)).items).toEqual([]);
    details.availableChannels = [];
    expect((await service.menu(businessId, branchId)).items).toHaveLength(1);
  });

  it('disables ordering when the branch kitchen or tax setup is unavailable', async () => {
    tx.kitchenStation.findMany.mockResolvedValue([]);
    expect((await service.menu(businessId, branchId)).items[0]?.isAvailable).toBe(false);
    tx.kitchenStation.findMany.mockResolvedValue([{ id: 'station' }]);
    tx.businessTaxProfile.findFirst.mockResolvedValue(null);
    expect((await service.menu(businessId, branchId)).items[0]?.isAvailable).toBe(false);
  });
});
