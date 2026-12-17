import { nearbyOpeningHours } from './nearby-opening-hours';

const india = 'Asia/Kolkata';

describe('Lane Maps opening hours', () => {
  it('uses the business timezone and excludes the closing minute', () => {
    const schedule = { Friday: { open: '09:00', close: '17:00' } };
    expect(nearbyOpeningHours(schedule, india, new Date('2026-12-04T03:30:00Z')).isOpen).toBe(true);
    expect(nearbyOpeningHours(schedule, india, new Date('2026-12-04T11:30:00Z')).isOpen).toBe(false);
  });

  it('keeps a Thursday overnight shift open early Friday even when Friday is closed', () => {
    const schedule = { thursday: { open: '9 pm', close: '2 am' }, Friday: { closed: true } };
    expect(nearbyOpeningHours(schedule, india, new Date('2026-12-03T20:00:00Z')).isOpen).toBe(true);
    expect(nearbyOpeningHours(schedule, india, new Date('2026-12-03T20:30:00Z')).isOpen).toBe(false);
  });

  it('supports legacy daily hours and distinguishes missing hours from a closure', () => {
    const now = new Date('2026-12-04T07:00:00Z');
    expect(nearbyOpeningHours('10:00 – 19:00', india, now).isOpen).toBe(true);
    expect(nearbyOpeningHours('Open 24 hours', india, now).isOpen).toBe(true);
    expect(nearbyOpeningHours('Closed today', india, now).isOpen).toBe(false);
    expect(nearbyOpeningHours({ Monday: { open: '09:00', close: '17:00' } }, india, now).isOpen).toBeNull();
    expect(nearbyOpeningHours(null, india, now).isOpen).toBeNull();
  });

  it('formats opening hours labels using owner 12h or 24h time format', () => {
    const now = new Date('2026-12-04T07:00:00Z'); // Friday in IST
    const schedule = { Friday: { open: '07:00', close: '23:00', closed: false } };
    expect(nearbyOpeningHours(schedule, india, now)).toEqual({
      label: '7:00 AM – 11:00 PM',
      isOpen: true,
      timeFormat: '12h',
    });
    expect(nearbyOpeningHours(schedule, india, now, '12h')).toEqual({
      label: '7:00 AM – 11:00 PM',
      isOpen: true,
      timeFormat: '12h',
    });
    expect(nearbyOpeningHours(schedule, india, now, '24h')).toEqual({
      label: '07:00 – 23:00',
      isOpen: true,
      timeFormat: '24h',
    });
  });
});
