import { calculateWalkInNightlyRates } from './hotel-walkin-pricing';

const date = (value: string): Date => new Date(`${value}T00:00:00.000Z`);

describe('calculateWalkInNightlyRates', () => {
  it('uses the saved standard rate for every night', () => {
    expect(calculateWalkInNightlyRates({
      checkIn: date('2026-12-10'), checkOut: date('2026-12-12'),
      description: '<!--PRICING_CONFIG:{"baseRate":2400}-->', dateRates: []
    })).toEqual([{ date: '2026-12-10', amount: 2400 }, { date: '2026-12-11', amount: 2400 }]);
  });

  it('uses the saved weekend rate for weekend nights', () => {
    expect(calculateWalkInNightlyRates({
      checkIn: date('2026-12-11'), checkOut: date('2026-12-14'),
      description: '<!--PRICING_CONFIG:{"baseRate":2400,"weekendRate":3000}-->', dateRates: []
    }).map((night) => night.amount)).toEqual([2400, 3000, 3000]);
  });

  it('prefers date-effective rates and rejects a missing nightly rate', () => {
    const input = {
      checkIn: date('2026-12-10'), checkOut: date('2026-12-12'),
      description: '<!--PRICING_CONFIG:{"baseRate":2400}-->',
      dateRates: [{ date: date('2026-12-10'), basePrice: 2600 }, { date: date('2026-12-11'), basePrice: 2700 }]
    };
    expect(calculateWalkInNightlyRates(input).map((night) => night.amount)).toEqual([2600, 2700]);
    expect(() => calculateWalkInNightlyRates({ ...input, dateRates: input.dateRates.slice(0, 1) })).toThrow('No valid room rate is available for 2026-12-11');
  });

  it('rejects missing rates and invalid dates instead of pricing at zero', () => {
    expect(() => calculateWalkInNightlyRates({ checkIn: date('2026-12-10'), checkOut: date('2026-12-11'), description: null, dateRates: [] })).toThrow('No valid room rate');
    expect(() => calculateWalkInNightlyRates({ checkIn: date('2026-12-11'), checkOut: date('2026-12-10'), description: null, dateRates: [] })).toThrow('Check-out date must be after check-in date');
  });
});
