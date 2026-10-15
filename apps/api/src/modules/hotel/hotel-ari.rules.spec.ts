import { available, dateOnly, datesInRange } from './hotel-ari.rules';
describe('hotel ARI rules', () => {
  it('uses checkout-exclusive night ranges when the caller subtracts one day', () => expect(datesInRange('2026-10-09', '2026-10-10')).toHaveLength(2));
  it('filters by ISO weekday', () => expect(datesInRange('2026-10-05', '2026-10-11', [1, 5]).map((d) => d.toISOString().slice(0, 10))).toEqual(['2026-10-05', '2026-10-09']));
  it('rejects reversed and oversized ranges', () => { expect(() => datesInRange('2026-10-10', '2026-10-09')).toThrow(); expect(() => datesInRange('2026-01-01', '2027-12-31')).toThrow(); });
  it('validates real date-only values', () => expect(() => dateOnly('2026-02-30')).toThrow());
  it('computes availability from every inventory bucket', () => expect(available(10, 2, 1, 2, 1)).toBe(4));
});
