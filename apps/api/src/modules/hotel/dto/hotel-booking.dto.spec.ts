import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateBusinessHotelBookingDto } from './hotel-booking.dto';

describe('CreateBusinessHotelBookingDto channel validation', () => {
  const booking = {
    propertyId: '00000000-0000-4000-8000-000000000001',
    roomTypeId: '00000000-0000-4000-8000-000000000002',
    guestName: 'Desk Guest',
    guestPhone: '9876543210',
    checkIn: '2026-12-10',
    checkOut: '2026-12-11',
    totalAmount: 1,
  };

  it.each(['WALK_IN', 'PHONE', 'CHANNEL_MANAGER'])('accepts supported channel %s', async channel => {
    const errors = await validate(plainToInstance(CreateBusinessHotelBookingDto, { ...booking, channel }));
    expect(errors.find(error => error.property === 'channel')).toBeUndefined();
  });

  it.each(['DIRECT', 'ONLINE'])('rejects unsupported channel %s before reaching persistence', async channel => {
    const errors = await validate(plainToInstance(CreateBusinessHotelBookingDto, { ...booking, channel }));
    expect(errors.find(error => error.property === 'channel')?.constraints).toHaveProperty('isEnum');
  });
});
