"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.couponExpiry = couponExpiry;
exports.activeCoupons = activeCoupons;
exports.couponDiscount = couponDiscount;
exports.resolveCoupon = resolveCoupon;
exports.allocateCouponDiscount = allocateCouponDiscount;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const domain_exception_1 = require("../../common/errors/domain.exception");
const error_codes_1 = require("../../common/errors/error-codes");
function couponExpiry(expiry) {
    if (!expiry)
        return null;
    return new Date(expiry.includes('T') ? expiry : `${expiry}T23:59:59.999+05:30`);
}
function activeCoupons(config, now = new Date()) {
    const raw = config && typeof config === 'object' && !Array.isArray(config)
        ? config.coupons : null;
    if (!Array.isArray(raw))
        return [];
    return raw.flatMap((item) => {
        if (!item || typeof item.id !== 'string' || typeof item.code !== 'string' || !item.code.trim() || (item.status && item.status !== 'ACTIVE'))
            return [];
        const expiry = typeof item.expiry === 'string' ? item.expiry : '';
        const end = couponExpiry(expiry);
        if (end && (!Number.isFinite(end.getTime()) || end < now))
            return [];
        const type = item.discountType === 'PERCENTAGE' ? 'PERCENT' : item.discountType;
        const value = Number(item.discountValue);
        const minSpend = Number(item.minSpend ?? 0);
        if (!['PERCENT', 'FIXED'].includes(type) || !Number.isFinite(value) || value <= 0 || (type === 'PERCENT' && value > 100) || !Number.isFinite(minSpend) || minSpend < 0)
            return [];
        return [{ id: item.id, code: item.code.trim().toUpperCase(), discountType: type, discountValue: value, minSpend, expiry, desc: typeof item.desc === 'string' ? item.desc : '', ...(Number(item.maxDiscount) > 0 ? { maxDiscount: Number(item.maxDiscount) } : {}) }];
    });
}
function couponDiscount(coupon, subtotal) {
    if (!subtotal.isFinite() || subtotal.lte(0))
        throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'Add items before applying a promo code', common_1.HttpStatus.BAD_REQUEST);
    if (subtotal.lt(coupon.minSpend))
        throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, `This promo code requires a minimum spend of ₹${coupon.minSpend}`, common_1.HttpStatus.BAD_REQUEST);
    let amount = coupon.discountType === 'PERCENT' ? subtotal.mul(coupon.discountValue).div(100) : new client_1.Prisma.Decimal(coupon.discountValue);
    if (coupon.maxDiscount !== undefined)
        amount = client_1.Prisma.Decimal.min(amount, coupon.maxDiscount);
    return client_1.Prisma.Decimal.min(amount, subtotal).toDecimalPlaces(2, client_1.Prisma.Decimal.ROUND_HALF_UP);
}
async function resolveCoupon(db, businessId, code) {
    const program = await db.loyaltyProgram.findFirst({ where: { businessId, isActive: true } });
    const coupon = program && activeCoupons(program.config).find((c) => c.code === code.trim().toUpperCase());
    if (!coupon)
        throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'Promo code is invalid, paused, expired, or belongs to another business', common_1.HttpStatus.BAD_REQUEST);
    return coupon;
}
/** Allocate whole paise proportionally so per-line discounts add up exactly. */
function allocateCouponDiscount(gross, amount) {
    const total = gross.reduce((sum, value) => sum.plus(value), new client_1.Prisma.Decimal(0));
    if (total.lte(0) || amount.isZero())
        return gross.map(() => new client_1.Prisma.Decimal(0));
    const paise = amount.mul(100).toDecimalPlaces(0).toNumber();
    const shares = gross.map((value, index) => {
        const exact = value.div(total).mul(paise);
        const base = exact.floor().toNumber();
        return { index, base, remainder: exact.minus(base) };
    });
    const remaining = paise - shares.reduce((sum, share) => sum + share.base, 0);
    const ranked = [...shares].sort((a, b) => b.remainder.comparedTo(a.remainder) || a.index - b.index);
    for (let i = 0; i < remaining; i++)
        ranked[i % ranked.length].base++;
    return shares.map((share) => new client_1.Prisma.Decimal(share.base).div(100));
}
//# sourceMappingURL=coupon.rules.js.map