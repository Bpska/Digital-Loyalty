import { ensureRegisteredHotelProperty } from './registered-hotel-property';

const registration = {
  id: 'hotel-business', name: 'Registered Hotel', category: 'HOTEL', timezone: 'Asia/Kolkata', gstin: null,
  branches: [{ id: 'main-branch', addressLine1: '12 Market Road', city: 'Puri', state: 'Odisha', postalCode: '752001', phone: '1234567890' }],
  memberships: [{ user: { email: 'owner@example.com', phone: '1234567890' } }],
};

function database(business: any = registration, existing: any = null) {
  return {
    hotelProperty: {
      findFirst: jest.fn(async () => existing),
      upsert: jest.fn(async ({ create }) => create),
    },
    business: { findFirst: jest.fn(async () => business) },
  };
}

describe('hotel registration linkage', () => {
  it('uses saved registration details without creating sample rooms or publishing the hotel', async () => {
    const tx = database();
    const property = await ensureRegisteredHotelProperty(tx as any, registration.id);
    expect(property).toMatchObject({
      id: registration.id, businessId: registration.id, branchId: 'main-branch',
      name: registration.name, addressLine1: '12 Market Road', city: 'Puri', state: 'Odisha',
      postalCode: '752001', contactEmail: 'owner@example.com', status: 'DRAFT', listedOnMarketplace: false,
    });
    expect(property).not.toHaveProperty('roomTypes');
    expect(tx.hotelProperty.upsert).toHaveBeenCalledWith(expect.objectContaining({ where: { id: registration.id }, update: {} }));
  });
  it('preserves an existing hotel and does not provision a duplicate', async () => {
    const existing = { id: 'custom-property', businessId: registration.id, name: 'Owner-edited name' };
    const tx = database(registration, existing);
    expect(await ensureRegisteredHotelProperty(tx as any, registration.id)).toBe(existing);
    expect(tx.hotelProperty.upsert).not.toHaveBeenCalled();
  });
  it('leaves missing address fields empty rather than inventing them', async () => {
    const tx = database({ ...registration, branches: [], memberships: [] });
    expect(await ensureRegisteredHotelProperty(tx as any, registration.id)).toMatchObject({
      name: registration.name, addressLine1: '', city: '', state: '', postalCode: '',
    });
  });
  it.each([null, { ...registration, category: 'KIRANA' }])('does not create hotels without a registered hotel business', async (business) => {
    const tx = database(business);
    expect(await ensureRegisteredHotelProperty(tx as any, registration.id)).toBeNull();
    expect(tx.hotelProperty.upsert).not.toHaveBeenCalled();
  });
});
