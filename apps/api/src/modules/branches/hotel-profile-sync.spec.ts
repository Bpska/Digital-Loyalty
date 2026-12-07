jest.mock('uuid', () => ({ v7: () => '0199f04c-9b7a-7000-8000-000000000001' }));
import { BranchesService } from './branches.service';

describe('shared business profile persistence', () => {
  function setup(category = 'HOTEL') {
    const tx = {
      branch: {
        findFirst: jest.fn().mockResolvedValue({ id: 'branch-a', metadata: { unrelatedSetting: true } }),
        update: jest.fn().mockResolvedValue({ id: 'branch-a', business: { category } }),
        create: jest.fn().mockResolvedValue({ id: 'branch-a' }),
      },
      hotelProperty: { updateMany: jest.fn() },
      outboxEvent: { create: jest.fn() },
    };
    const service = new BranchesService({ forTenant: (_businessId: string, callback: any) => callback(tx) } as any);
    return { tx, service };
  }
  it('synchronizes hotel map, address and stay timings to the matching owned property', async () => {
    const { tx, service } = setup();
    await service.update('business-a', 'branch-a', { latitude: 20.3, longitude: 85.8, city: 'Bhubaneswar', metadata: { description: 'A welcoming stay', checkInTime: '15:00', checkOutTime: '11:00', hotelStarRating: '3', hotelContactEmail: 'stay@example.test', logoUrl: '/uploads/logo.png' } });
    expect(tx.hotelProperty.updateMany.mock.calls[0][0]).toMatchObject({ where: { businessId: 'business-a', branchId: 'branch-a' }, data: { latitude: 20.3, longitude: 85.8, checkInTime: '15:00', checkOutTime: '11:00' } });
    expect(tx.branch.update.mock.calls[0][0].data.metadata).toMatchObject({ unrelatedSetting: true, logoUrl: '/uploads/logo.png' });
    expect(tx.hotelProperty.updateMany.mock.calls[0][0].data).not.toHaveProperty('name');
    expect(tx.hotelProperty.updateMany.mock.calls[0][0].data).toMatchObject({ starRating: 3, contactEmail: 'stay@example.test' });
  });
  it('does not touch hotel records when a cafe profile is saved', async () => {
    const { tx, service } = setup('CAFE');
    await service.update('business-a', 'branch-a', { metadata: { logoUrl: '/uploads/logo.png' } });
    expect(tx.hotelProperty.updateMany).not.toHaveBeenCalled();
  });
  it('persists profile metadata when the first business branch is created', async () => {
    const { tx, service } = setup();
    await service.create('business-a', { name: 'Cafe', code: 'MAIN', addressLine1: 'Main street', city: 'Puri', state: 'Odisha', postalCode: '752001', metadata: { logoUrl: '/uploads/logo.png' } });
    expect(tx.branch.create.mock.calls[0][0].data.metadata).toEqual({ logoUrl: '/uploads/logo.png' });
  });
});
