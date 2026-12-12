import { hotelRoomReadiness } from './hotel-room-readiness';

describe('hotelRoomReadiness', () => {
  it('treats cleaned and inspected active rooms as ready for immediate check-in', () => {
    expect(hotelRoomReadiness({ status: 'ACTIVE', housekeepingStatus: 'CLEAN' })).toBe('READY');
    expect(hotelRoomReadiness({ status: 'ACTIVE', housekeepingStatus: 'INSPECTED' })).toBe('READY');
  });

  it('keeps dirty, out-of-service and inactive rooms out of immediate check-in', () => {
    expect(hotelRoomReadiness({ status: 'ACTIVE', housekeepingStatus: 'DIRTY' })).toBe('CLEANING');
    expect(hotelRoomReadiness({ status: 'ACTIVE', housekeepingStatus: 'OUT_OF_SERVICE' })).toBe('MAINTENANCE');
    expect(hotelRoomReadiness({ status: 'OUT_OF_ORDER', housekeepingStatus: 'CLEAN' })).toBe('MAINTENANCE');
  });
});
