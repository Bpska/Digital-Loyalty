import { Prisma } from '@prisma/client';
import { applyHotelSeasonalRate, type HotelSeasonalRuleInput } from './hotel-seasonal-pricing';

const rule = (overrides: Partial<HotelSeasonalRuleInput> = {}): HotelSeasonalRuleInput => ({
  id: 'persisted-rule', name: 'Configured rule', roomTypeId: 'category-a',
  startDate: '2026-12-29', endDate: '2026-12-30', adjustmentType: 'FIXED_PRICE',
  adjustmentValue: 2950, minStayDays: 1, ...overrides,
});

describe('seasonal hotel rates', () => {
  it('overrides only nights covered by the saved rule', () => {
    const rules = [rule()];
    const before = applyHotelSeasonalRate(new Prisma.Decimal(2400), 'category-a', '2026-12-28', 3, rules);
    const inSeason = applyHotelSeasonalRate(new Prisma.Decimal(2400), 'category-a', '2026-12-29', 3, rules);
    const after = applyHotelSeasonalRate(new Prisma.Decimal(2400), 'category-a', '2026-12-31', 3, rules);
    expect(before.basePrice.toFixed(2)).toBe('2400.00');
    expect(inSeason.basePrice.toFixed(2)).toBe('2950.00');
    expect(after.basePrice.toFixed(2)).toBe('2400.00');
  });

  it('applies configured percentages and enforces minimum stay', () => {
    const percent = rule({ adjustmentType: 'PERCENT_INCREASE', adjustmentValue: 25, minStayDays: 2 });
    expect(applyHotelSeasonalRate(new Prisma.Decimal(2400), 'category-a', '2026-12-29', 2, [percent]).basePrice.toFixed(2)).toBe('3000.00');
    expect(() => applyHotelSeasonalRate(new Prisma.Decimal(2400), 'category-a', '2026-12-29', 1, [percent])).toThrow(/at least 2 nights/);
  });

  it('does not invent precedence for overlapping category and property rules', () => {
    expect(() => applyHotelSeasonalRate(new Prisma.Decimal(2400), 'category-a', '2026-12-29', 2, [rule(), rule({ id: 'property-rule', roomTypeId: null })])).toThrow(/overlap/);
  });

  it('uses the highest eligible festival multiplier once, including the start date', () => {
    const rules = [
      rule({ id: 'smaller', adjustmentType: 'MULTIPLIER', adjustmentValue: 1.5 }),
      rule({ id: 'larger', roomTypeId: null, adjustmentType: 'MULTIPLIER', adjustmentValue: 2, minStayDays: 2 }),
      rule({ id: 'different-room', roomTypeId: 'category-b', adjustmentType: 'MULTIPLIER', adjustmentValue: 4 }),
    ];
    const price = (date: string, nights: number) => applyHotelSeasonalRate(new Prisma.Decimal(2400), 'category-a', date, nights, rules);
    expect(price('2026-12-28', 2).basePrice.toFixed(2)).toBe('2400.00');
    expect(price('2026-12-29', 2)).toMatchObject({ basePrice: new Prisma.Decimal(4800), ruleId: 'larger' });
    expect(price('2026-12-29', 1)).toMatchObject({ basePrice: new Prisma.Decimal(3600), ruleId: 'smaller' });
  });

  it('ignores rules configured for another category', () => {
    const other = rule({ roomTypeId: 'category-b' });
    expect(applyHotelSeasonalRate(new Prisma.Decimal(2400), 'category-a', '2026-12-29', 1, [other]).basePrice.toFixed(2)).toBe('2400.00');
  });
});
