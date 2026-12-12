import { hotelDateKey, hotelDayWindow, hotelLocalMidnight, shiftHotelDateKey } from './hotel-local-dates';

describe('hotel property local dates', () => {
  it('uses the property timezone to choose its calendar date', () => {
    expect(hotelDateKey(new Date('2026-12-12T02:00:00.000Z'), 'America/Los_Angeles')).toBe('2026-12-11');
  });

  it('builds local day and Monday week boundaries across a daylight-saving change', () => {
    const range = hotelDayWindow(new Date('2026-03-08T16:00:00.000Z'), 'America/Los_Angeles');
    expect(range.today).toBe('2026-03-08');
    expect(hotelDateKey(range.startOfToday, 'America/Los_Angeles')).toBe('2026-03-08');
    expect(hotelDateKey(range.endOfToday, 'America/Los_Angeles')).toBe('2026-03-08');
    expect(range.startOfTomorrow.getTime() - range.startOfToday.getTime()).toBe(23 * 60 * 60 * 1000);
    expect(hotelDateKey(range.startOfWeek, 'America/Los_Angeles')).toBe('2026-03-02');
  });

  it('shifts date keys without depending on the server timezone', () => {
    expect(shiftHotelDateKey('2026-01-01', -1)).toBe('2025-12-31');
    expect(hotelLocalMidnight('2026-01-01', 'Asia/Kolkata').toISOString()).toBe('2025-12-31T18:30:00.000Z');
  });
});
