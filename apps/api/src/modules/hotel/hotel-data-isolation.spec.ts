jest.mock('uuid', () => ({ v7: jest.fn(() => 'generated-id') }));
import { HotelAriService } from './hotel-ari.service';
import { HotelService } from './hotel.service';
import { HotelExtranetService } from './hotel-extranet.service';
import { HotelOperationsService } from './hotel-operations.service';

const owned = { id: 'owned', businessId: 'owner' };
const foreign = { id: 'foreign', businessId: 'other' };
function setup() {
  const hotelProperty = {
    findMany: jest.fn(async ({ where }) => [owned, foreign].filter(p => p.businessId === where.businessId)),
    findFirst: jest.fn(async ({ where = {} } = {}) => [owned, foreign].find(p =>
      (!where.id || p.id === where.id) && (!where.businessId || p.businessId === where.businessId)) || null),
    create: jest.fn(),
  };
  const tx = { business: { findFirst: jest.fn(async () => null) }, hotelProperty, hotelRoomType: { create: jest.fn() } };
  const db = { forTenant: jest.fn((_businessId, work) => work(tx)) };
  return { tx, db };
}

describe('hotel database-only reads and business isolation', () => {
  it('returns an empty list for a new business without creating sample data', async () => {
    const { tx, db } = setup();
    expect(await new HotelService(db as any).list('new-business')).toEqual([]);
    expect(tx.hotelProperty.create).not.toHaveBeenCalled();
    expect(tx.hotelRoomType.create).not.toHaveBeenCalled();
  });
  it('lists only properties belonging to the current business', async () => {
    const { db } = setup();
    expect(await new HotelService(db as any).list('owner')).toEqual([owned]);
  });
  it('rejects another business property even when its identifier is known', async () => {
    const { db } = setup();
    await expect(new HotelService(db as any).get('owner', 'foreign')).rejects.toThrow('Property not found');
  });
  it('does not resolve extranet reads to a foreign property', async () => {
    const { db } = setup();
    const service = new HotelExtranetService(db as any);
    await expect(service.getStorefront('owner', 'foreign')).rejects.toThrow('Property not found');
    await expect(service.getStorefront('new-business')).rejects.toThrow('Property not found');
  });
  it('rejects dashboard reads for a foreign property before loading its rooms', async () => {
    const { db } = setup();
    await expect(new HotelOperationsService(db as any).dashboard('owner', 'foreign')).rejects.toThrow('Property not found');
  });
  it('rejects rate-calendar reads for a foreign property', async () => {
    const { db } = setup();
    await expect(new HotelAriService(db as any).calendar('owner', 'foreign', {
      from: '2026-11-01', to: '2026-11-02',
    })).rejects.toThrow('Property not found');
  });
  it('does not invent room prices or paid add-ons when pricing is missing', async () => {
    const { tx, db } = setup();
    Object.assign(tx.hotelRoomType, { findMany: jest.fn(async () => [{ id: 'room-type', name: 'Owner room', description: null }]) });
    const records = await new HotelExtranetService(db as any).getRoomPricing('owner', 'owned');
    expect(records[0]?.baseRate).toBe(0);
    expect(records[0]?.pricing.extraAdultCharge).toBe(0);
    expect(records[0]?.pricing.optionalCharges.ac.enabled).toBe(false);
  });
  it('preserves pricing explicitly saved by the owner', async () => {
    const { tx, db } = setup();
    Object.assign(tx.hotelRoomType, { findMany: jest.fn(async () => [{ id: 'room-type', name: 'Owner room', description: '<!--PRICING_CONFIG:{"baseRate":1800,"weekendRate":2100}-->' }]) });
    const records = await new HotelExtranetService(db as any).getRoomPricing('owner', 'owned');
    expect(records[0]?.baseRate).toBe(1800);
    expect(records[0]?.pricing.weekendRate).toBe(2100);
  });

});
