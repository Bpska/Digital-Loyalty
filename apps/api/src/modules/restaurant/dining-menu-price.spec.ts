jest.mock('uuid', () => ({ v7: () => 'generated-id' }));
import { Prisma } from '@prisma/client';
import { DiningService } from './dining.service';

describe('table menu price presentation', () => {
  const businessId = '11111111-1111-4111-8111-111111111111';
  function setup(prices: Array<{ unitId: string; price: Prisma.Decimal }>) {
    const tx = {
      branch: { findFirst: jest.fn().mockResolvedValue({ id: 'branch', name: 'Main', business: { name: 'Saved Cafe' } }) },
      businessTaxProfile: { findFirst: jest.fn().mockResolvedValue({ registration: 'REGULAR' }) },
      itemVariant: { findMany: jest.fn().mockResolvedValue([{
        id: 'variant', itemId: 'item', name: 'Default',
        attributes: { menu: { sellingPrice: '100', discountedPrice: '80',
          description: 'Complete saved description', servingSize: '250 ml', foodPreference: 'Vegan' } },
        item: { name: 'Coffee', baseUnitId: 'unit', isActive: true, isVeg: true, priceIncludesTax: true,
          mrp: null, category: { name: 'Drinks', details: {} }, taxRate: { rate: new Prisma.Decimal(0) } },
        prices,
      }]) },
      kitchenStation: { findMany: jest.fn().mockResolvedValue([]) },
      salesDocument: { findMany: jest.fn().mockResolvedValue([]) },
    };
    return new DiningService({ business: { findUnique: jest.fn().mockResolvedValue({ id: businessId }) } } as any,
      { forTenant: (_: string, work: any) => work(tx) } as any, {} as any);
  }

  it('uses the saved discount before the original price when no base-unit price exists', async () => {
    const service = setup([{ unitId: 'other-unit', price: new Prisma.Decimal(700) }]);
    const menu = await service.menu(businessId);
    expect(menu.items[0]).toMatchObject({ price: 80, originalPrice: 100, discountedPrice: 80,
      sellingPrice: 100, servingSize: '250 ml', foodPreference: 'Vegan', description: 'Complete saved description' });
  });

  it('retains the applicable checkout price when it exists', async () => {
    const menu = await setup([{ unitId: 'unit', price: new Prisma.Decimal(75) }]).menu(businessId);
    expect(menu.items[0]).toMatchObject({ price: 75, originalPrice: 100 });
  });
});
