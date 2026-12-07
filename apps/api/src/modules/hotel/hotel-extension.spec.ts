jest.mock('uuid', () => ({ v7: jest.fn(() => 'generated-id') }));
import { Prisma } from '@prisma/client';
import { HotelBookingService } from './hotel-booking.service';

function setup(overrides = {}) {
  const booking = {
    id: 'booking', businessId: 'owner', propertyId: 'property', status: 'CONFIRMED',
    checkIn: new Date('2027-01-01'), checkOut: new Date('2027-01-03'), grandTotal: new Prisma.Decimal(2000),
    rooms: [{ id: 'room', roomTypeId: 'double', ratePlanId: 'standard', adults: 2, childAges: [] }],
    ...overrides,
  };
  const tx = {
    hotelBooking: { findFirst: jest.fn(async ({ where }) => where.businessId === 'owner' ? booking : null) },
    hotelRoomAssignment: { findMany: jest.fn(async () => []), findFirst: jest.fn(async () => null as any) },
  };
  const tenants = { forTenant: jest.fn((_id, work) => work(tx)) };
  const pricing = { quote: jest.fn(async () => ({ quoteId: 'quote', grandTotal: '1120.00' })) };
  return { service: new HotelBookingService({} as any, tenants as any, pricing as any), tx, pricing };
}

describe('hotel stay extension preview', () => {
  it('quotes only added nights and preserves the original booking value', async () => {
    const { service, pricing } = setup();
    const result = await service.extensionQuote('owner', 'booking', '2027-01-04');
    expect(result).toMatchObject({ expectedCheckOut: '2027-01-03', checkOut: '2027-01-04', additionalNights: 1, newGrandTotal: '3120.00' });
    expect(pricing.quote).toHaveBeenCalledWith('property', {
      checkIn: '2027-01-03', checkOut: '2027-01-04',
      rooms: [{ roomTypeId: 'double', ratePlanId: 'standard', count: 1, adults: 2, childAges: [] }],
    }, { businessId: 'owner', originalCheckIn: '2027-01-01' });
  });
  it.each(['2027-01-02', '2027-01-03', '2027-02-31', '2027-02-04', 'bad-date'])('rejects invalid or non-extension dates: %s', async checkOut => {
    const { service, pricing } = setup();
    await expect(service.extensionQuote('owner', 'booking', checkOut)).rejects.toThrow();
    expect(pricing.quote).not.toHaveBeenCalled();
  });
  it.each(['CANCELLED', 'CHECKED_OUT', 'NO_SHOW', 'EXPIRED', 'PENDING_PAYMENT'])('rejects inactive booking status: %s', async status => {
    const { service } = setup({ status });
    await expect(service.extensionQuote('owner', 'booking', '2027-01-04')).rejects.toThrow('Only confirmed');
  });
  it('rejects foreign bookings before generating a quote', async () => {
    const { service, pricing } = setup();
    await expect(service.extensionQuote('other', 'booking', '2027-01-04')).rejects.toThrow('Booking not found');
    expect(pricing.quote).not.toHaveBeenCalled();
  });
  it('rejects a physical room conflict even when the room category has capacity', async () => {
    const { service, tx, pricing } = setup({ status: 'CHECKED_IN' });
    tx.hotelRoomAssignment.findMany.mockResolvedValue([{ roomId: 'room-101' }] as never);
    tx.hotelRoomAssignment.findFirst.mockResolvedValue({ room: { number: '101' } });
    await expect(service.extensionQuote('owner', 'booking', '2027-01-04')).rejects.toThrow('Room 101 is reserved');
    expect(pricing.quote).not.toHaveBeenCalled();
  });
});
