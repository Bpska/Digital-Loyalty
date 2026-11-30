"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateLoyaltyConfig = validateLoyaltyConfig;
const common_1 = require("@nestjs/common");
const domain_exception_1 = require("../../common/errors/domain.exception");
const error_codes_1 = require("../../common/errors/error-codes");
function validateLoyaltyConfig(config) {
    if (!config)
        return;
    const fail = (message) => { throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, message, common_1.HttpStatus.BAD_REQUEST); };
    const object = (value) => !!value && typeof value === 'object' && !Array.isArray(value);
    const positive = (value) => typeof value === 'number' && Number.isFinite(value) && value > 0;
    for (const key of ['rewards', 'coupons', 'tiers']) {
        if (config[key] !== undefined && (!Array.isArray(config[key]) || config[key].length > 200))
            fail(`${key} must be an array with at most 200 items`);
    }
    const ids = new Set();
    for (const reward of (config.rewards ?? [])) {
        if (!object(reward))
            return fail('Invalid reward');
        if (typeof reward.id !== 'string' || !reward.id || typeof reward.title !== 'string' || !reward.title.trim() || !positive(reward.points) || !Number.isInteger(reward.points))
            fail('Each reward requires an ID, title, and positive integer points');
        if (ids.has(reward.id))
            fail('Reward IDs must be unique');
        ids.add(reward.id);
    }
    const codes = new Set();
    for (const coupon of (config.coupons ?? [])) {
        if (!object(coupon))
            return fail('Invalid coupon');
        if (typeof coupon.id !== 'string' || !coupon.id || typeof coupon.code !== 'string' || !coupon.code.trim() || coupon.code.trim().length > 64 || !['PERCENT', 'FIXED'].includes(String(coupon.discountType)) || !positive(coupon.discountValue))
            fail('Each coupon requires an ID, code (up to 64 characters), discount type, and positive discount');
        if (coupon.discountType === 'PERCENT' && Number(coupon.discountValue) > 100)
            fail('Percentage discounts cannot exceed 100');
        if (typeof coupon.minSpend !== 'number' || !Number.isFinite(coupon.minSpend) || coupon.minSpend < 0)
            fail('Minimum spend must be a non-negative number');
        if (coupon.expiry && (typeof coupon.expiry !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(coupon.expiry) || !Number.isFinite(Date.parse(coupon.expiry)) || new Date(coupon.expiry).toISOString().slice(0, 10) !== coupon.expiry))
            fail('Coupon expiry must be a valid date');
        const code = String(coupon.code).trim().toUpperCase();
        if (codes.has(code))
            fail('Coupon codes must be unique');
        codes.add(code);
    }
    if (config.stampCard !== undefined) {
        const stamp = config.stampCard;
        if (!object(stamp) || typeof stamp.enabled !== 'boolean' || !Number.isInteger(stamp.stampsRequired) || Number(stamp.stampsRequired) < 2 || Number(stamp.stampsRequired) > 20 || typeof stamp.reward !== 'string' || (stamp.enabled && !stamp.reward.trim()))
            fail('Stamp cards require 2–20 stamps and a reward when enabled');
    }
    if (config.visitBonusPoints !== undefined && (typeof config.visitBonusPoints !== 'number' || !Number.isInteger(config.visitBonusPoints) || config.visitBonusPoints < 0))
        fail('Visit bonus must be a non-negative integer');
    for (const tier of (config.tiers ?? [])) {
        if (!object(tier))
            return fail('Invalid loyalty tier');
        if (typeof tier.tier !== 'string' || !tier.tier.trim() || typeof tier.threshold !== 'number' || !Number.isInteger(tier.threshold) || tier.threshold < 0 || !positive(tier.multiplier))
            fail('Tiers require a name, non-negative points threshold, and positive multiplier');
    }
}
//# sourceMappingURL=loyalty.config.js.map