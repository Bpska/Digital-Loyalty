jest.mock('uuid', () => ({ v7: () => '0199f04c-9b7a-7000-8000-000000000001' }));
import { CustomerService } from './customer.service';
import type { PrismaService } from '../../database/prisma.service';
import type { RedisCacheService } from '../../infrastructure/redis/redis-cache.service';

describe('CustomerService nearby directory for Restro Hotel dual panels', () => {
  it('returns distinct HOTEL and RESTAURANT entries for paired RESTRO_HOTEL owner businesses', async () => {
    const db = {
      branch: {
        findMany: jest.fn(async () => [
          {
            id: 'br-hotel',
            businessId: 'biz-hotel',
            name: 'Main Branch',
            phone: null,
            addressLine1: '123 Main Rd',
            addressLine2: '',
            city: 'Bhubaneswar',
            state: 'Odisha',
            postalCode: '751001',
            latitude: 20.2961,
            longitude: 85.8245,
            metadata: {},
            business: {
              name: 'logi restro hotel',
              category: 'HOTEL',
              timezone: 'Asia/Kolkata',
              industryPacks: [{ pack: 'HOTEL' }],
            },
          },
          {
            id: 'br-cafe',
            businessId: 'biz-cafe',
            name: 'Main Branch',
            phone: null,
            addressLine1: '123 Main Rd',
            addressLine2: '',
            city: 'Bhubaneswar',
            state: 'Odisha',
            postalCode: '751001',
            latitude: 20.2961,
            longitude: 85.8245,
            metadata: {},
            business: {
              name: 'logi restro hotel',
              category: 'RESTRO_CAFE',
              timezone: 'Asia/Kolkata',
              industryPacks: [{ pack: 'CAFE' }],
            },
          },
        ]),
      },
      business: {
        findMany: jest.fn(async () => []),
      },
    };

    const service = new CustomerService(db as unknown as PrismaService, {} as RedisCacheService);
    const result = await service.nearby({ limit: 50 });

    expect(result.items).toHaveLength(2);
    const hotelItem = result.items.find((i) => i.businessId === 'biz-hotel');
    const restaurantItem = result.items.find((i) => i.businessId === 'biz-cafe');

    expect(hotelItem).toMatchObject({ category: 'HOTEL', businessType: 'HOTEL', businessName: 'logi restro hotel' });
    expect(restaurantItem).toMatchObject({ category: 'RESTRO_CAFE', businessType: 'RESTAURANT', businessName: 'logi restro hotel' });
  });
});
