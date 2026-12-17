import { Prisma } from '@prisma/client';

export interface HotelSeasonalRuleInput {
  id: string;
  name: string;
  roomTypeId: string | null;
  startDate: string;
  endDate: string;
  adjustmentType: string;
  adjustmentValue: Prisma.Decimal | number | string;
  minStayDays: number;
}

export function applyHotelSeasonalRate(
  basePrice: Prisma.Decimal,
  roomTypeId: string,
  date: string,
  stayNights: number,
  rules: HotelSeasonalRuleInput[],
) {
  const applicable = rules.filter(rule => (!rule.roomTypeId || rule.roomTypeId === roomTypeId) && rule.startDate <= date && rule.endDate >= date);
  if (applicable.length > 1 && applicable.some(rule => rule.adjustmentType !== 'MULTIPLIER')) {
    throw new Error(`Multiple seasonal pricing rules overlap for this room category on ${date}. Resolve the overlapping rules first.`);
  }
  if (applicable[0]?.adjustmentType === 'MULTIPLIER') {
    const eligible = applicable.filter(rule => stayNights >= rule.minStayDays);
    if (!eligible.length) throw new Error(`This seasonal rate requires at least ${Math.min(...applicable.map(rule => rule.minStayDays))} nights.`);
    const strongest = eligible.reduce((best, rule) => {
      const comparison = new Prisma.Decimal(rule.adjustmentValue).cmp(best.adjustmentValue);
      return comparison > 0 || (comparison === 0 && rule.id < best.id) ? rule : best;
    });
    return { basePrice: basePrice.mul(strongest.adjustmentValue).toDecimalPlaces(2), ruleId: strongest.id };
  }
  const rule = applicable[0];
  if (!rule) return { basePrice, ruleId: undefined as string | undefined };
  if (stayNights < rule.minStayDays) throw new Error(`This seasonal rate requires at least ${rule.minStayDays} nights.`);
  const value = new Prisma.Decimal(rule.adjustmentValue);
  if (rule.adjustmentType === 'FIXED_PRICE' || rule.adjustmentType === 'FIXED_AMOUNT') return { basePrice: value, ruleId: rule.id };
  if (rule.adjustmentType === 'PERCENT_INCREASE') return { basePrice: basePrice.mul(new Prisma.Decimal(100).add(value)).div(100).toDecimalPlaces(2), ruleId: rule.id };
  throw new Error('The seasonal pricing rule has an unsupported adjustment type.');
}
