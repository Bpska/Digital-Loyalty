import { HttpStatus } from '@nestjs/common';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';

export function validateLoyaltyConfig(config: Record<string, unknown> | undefined) {
  if (!config) return;
  const fail = (message: string): never => { throw new DomainException(ErrorCode.VALIDATION_FAILED, message, HttpStatus.BAD_REQUEST); };
  const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
  const positive = (value: unknown) => typeof value === 'number' && Number.isFinite(value) && value > 0;
  for (const key of ['rewards', 'coupons', 'tiers']) {
    if (config[key] !== undefined && (!Array.isArray(config[key]) || (config[key] as unknown[]).length > 200)) fail(`${key} must be an array with at most 200 items`);
  }
  const ids = new Set<string>();
  for (const reward of (config.rewards ?? []) as unknown[]) {
    if (!object(reward)) return fail('Invalid reward');
    if (typeof reward.id !== 'string' || !reward.id || typeof reward.title !== 'string' || !reward.title.trim() || !positive(reward.points) || !Number.isInteger(reward.points)) fail('Each reward requires an ID, title, and positive integer points');
    if (ids.has(reward.id as string)) fail('Reward IDs must be unique');
    ids.add(reward.id as string);
  }
  const codes = new Set<string>();
  for (const coupon of (config.coupons ?? []) as unknown[]) {
    if (!object(coupon)) return fail('Invalid coupon');
    if (typeof coupon.id !== 'string' || !coupon.id || typeof coupon.code !== 'string' || !coupon.code.trim() || coupon.code.trim().length > 64 || !['PERCENT', 'FIXED'].includes(String(coupon.discountType)) || !positive(coupon.discountValue)) fail('Each coupon requires an ID, code (up to 64 characters), discount type, and positive discount');
    if (coupon.discountType === 'PERCENT' && Number(coupon.discountValue) > 100) fail('Percentage discounts cannot exceed 100');
    if (typeof coupon.minSpend !== 'number' || !Number.isFinite(coupon.minSpend) || coupon.minSpend < 0) fail('Minimum spend must be a non-negative number');
    if (coupon.expiry && (typeof coupon.expiry !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(coupon.expiry) || !Number.isFinite(Date.parse(coupon.expiry)) || new Date(coupon.expiry).toISOString().slice(0, 10) !== coupon.expiry)) fail('Coupon expiry must be a valid date');
    if (coupon.maxUses !== undefined && coupon.maxUses !== null && (!Number.isInteger(coupon.maxUses) || Number(coupon.maxUses) < 1)) fail('Maximum uses must be a whole number of 1 or more');
    const code = String(coupon.code).trim().toUpperCase();
    if (codes.has(code)) fail('Coupon codes must be unique');
    codes.add(code);
  }
  if (config.stampCard !== undefined) {
    const stamp = config.stampCard;
    if (!object(stamp) || typeof stamp.enabled !== 'boolean' || !Number.isInteger(stamp.stampsRequired) || Number(stamp.stampsRequired) < 2 || Number(stamp.stampsRequired) > 20 || typeof stamp.reward !== 'string' || (stamp.enabled && !stamp.reward.trim())) fail('Stamp cards require 2–20 stamps and a reward when enabled');
    const card = stamp as Record<string, unknown>;
    for (const key of ['rewardValue', 'minBill']) {
      if (card[key] !== undefined && (typeof card[key] !== 'number' || !Number.isFinite(card[key]) || Number(card[key]) < 0 || Number(card[key]) > 100000)) fail('Stamp reward value and minimum bill must be rupee amounts of 0 or more');
    }
    if (card.perBill !== undefined && typeof card.perBill !== 'boolean') fail('Choose one stamp per day or one per bill');
  }
  if (config.tierPeriodDays !== undefined && (typeof config.tierPeriodDays !== 'number' || !Number.isInteger(config.tierPeriodDays) || config.tierPeriodDays < 0 || config.tierPeriodDays > 3650)) fail('Tier period must be between 0 and 3650 days');
  if (config.visitBonusPoints !== undefined && (typeof config.visitBonusPoints !== 'number' || !Number.isInteger(config.visitBonusPoints) || config.visitBonusPoints < 0)) fail('Visit bonus must be a non-negative integer');
  if (config.passTerms !== undefined && (typeof config.passTerms !== 'string' || config.passTerms.length > 4000)) fail('Pass terms must be text up to 4000 characters');
  for (const tier of (config.tiers ?? []) as unknown[]) {
    if (!object(tier)) return fail('Invalid loyalty tier');
    if (typeof tier.tier !== 'string' || !tier.tier.trim() || typeof tier.threshold !== 'number' || !Number.isInteger(tier.threshold) || tier.threshold < 0 || !positive(tier.multiplier)) fail('Tiers require a name, non-negative points threshold, and positive multiplier');
  }
}
