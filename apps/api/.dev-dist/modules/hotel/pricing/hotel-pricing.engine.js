"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.calculateHotelPrice = calculateHotelPrice;
const client_1 = require("@prisma/client");
const D = (value) => new client_1.Prisma.Decimal(value);
const ZERO = D(0);
const HUNDRED = D(100);
const money = (value) => D(value).toDecimalPlaces(2, client_1.Prisma.Decimal.ROUND_HALF_UP);
function promotionDiscount(promotion, amounts, nights) {
    const subtotal = amounts.reduce((sum, value) => sum.plus(value), ZERO);
    if (promotion.type === 'PERCENT')
        return money(subtotal.mul(promotion.value).div(HUNDRED));
    if (promotion.type === 'FLAT')
        return money(client_1.Prisma.Decimal.min(subtotal, D(promotion.value)));
    const cycle = Math.max(2, D(promotion.value).floor().toNumber());
    const groups = new Map();
    nights.forEach((night, index) => groups.set(night.key, [...(groups.get(night.key) ?? []), amounts[index]]));
    let discount = ZERO;
    for (const values of groups.values()) {
        const free = Math.floor(values.length / cycle);
        discount = discount.plus([...values].sort((a, b) => a.cmp(b)).slice(0, free).reduce((sum, v) => sum.plus(v), ZERO));
    }
    return money(discount);
}
function allocate(total, weights) { const sum = weights.reduce((v, w) => v.plus(w), ZERO); if (sum.eq(0))
    return weights.map(() => ZERO); let used = ZERO; return weights.map((weight, index) => { if (index === weights.length - 1)
    return money(total.minus(used)); const part = money(total.mul(weight).div(sum)); used = used.plus(part); return part; }); }
function slabFor(tariff, date, slabs) { return slabs.find((slab) => (!slab.effectiveFrom || slab.effectiveFrom <= date) && (!slab.effectiveTo || slab.effectiveTo >= date) && tariff.gte(slab.minTariff) && (slab.maxTariff == null || tariff.lte(slab.maxTariff))); }
function calculateHotelPrice(input) {
    if (!input.nights.length)
        throw new Error('At least one room-night is required');
    const raw = input.nights.map((night) => { if (night.adults < 1 || night.adults + night.childAges.length < 1)
        throw new Error('Invalid occupancy'); const chargeableChildren = night.childAges.filter((age) => age > night.childFreeAge).length; const extraGuests = Math.max(0, night.adults - night.baseOccupancy); const base = night.adults === 1 && night.singleOccupancyPrice != null ? D(night.singleOccupancyPrice) : D(night.basePrice); return money(base.plus(D(night.extraAdultPrice).mul(extraGuests)).plus(D(night.extraChildPrice).mul(chargeableChildren))); });
    const subtotal = money(raw.reduce((sum, value) => sum.plus(value), ZERO));
    const promotions = [...(input.promotions ?? [])].sort((a, b) => a.priority - b.priority);
    const nonStackable = promotions.filter((p) => !p.stackable).map((promotion) => ({ promotion, discount: promotionDiscount(promotion, raw, input.nights) })).sort((a, b) => b.discount.cmp(a.discount))[0];
    const applied = [];
    let promotionTotal = ZERO;
    if (nonStackable?.discount.gt(0)) {
        promotionTotal = nonStackable.discount;
        applied.push({ id: nonStackable.promotion.id, name: nonStackable.promotion.name, discount: nonStackable.discount.toFixed(2) });
    }
    for (const promotion of promotions.filter((p) => p.stackable)) {
        const discount = promotionDiscount(promotion, raw.map((v) => v.mul(subtotal.minus(promotionTotal)).div(subtotal)), input.nights);
        if (discount.gt(0)) {
            promotionTotal = money(promotionTotal.plus(discount));
            applied.push({ id: promotion.id, name: promotion.name, discount: discount.toFixed(2) });
        }
    }
    promotionTotal = client_1.Prisma.Decimal.min(subtotal, promotionTotal);
    const afterPromotion = subtotal.minus(promotionTotal);
    let couponTotal = ZERO;
    if (input.coupon) {
        couponTotal = input.coupon.type === 'PERCENT' ? money(afterPromotion.mul(input.coupon.value).div(HUNDRED)) : money(client_1.Prisma.Decimal.min(afterPromotion, D(input.coupon.value)));
    }
    const totalDiscount = money(promotionTotal.plus(couponTotal));
    const discounts = allocate(totalDiscount, raw);
    let taxTotal = ZERO;
    const nightly = input.nights.map((night, index) => { const taxable = money(raw[index].minus(discounts[index])); const slab = slabFor(raw[index], night.date, input.taxSlabs); if (!slab)
        throw new Error(`No dated tax slab for tariff on ${night.date}`); const rate = D(slab.rate); const cess = D(slab.cessRate ?? 0); let taxableValue = taxable; let tax; if (slab.priceIncludesTax) {
        taxableValue = money(taxable.mul(HUNDRED).div(HUNDRED.plus(rate).plus(cess)));
        tax = money(taxable.minus(taxableValue));
    }
    else
        tax = money(taxable.mul(rate.plus(cess)).div(HUNDRED)); taxTotal = taxTotal.plus(tax); return { ...night, baseAndOccupancy: raw[index].toFixed(2), discount: discounts[index].toFixed(2), taxableValue: taxableValue.toFixed(2), taxRate: rate.toFixed(3), cessRate: cess.toFixed(3), tax: tax.toFixed(2), total: money(taxableValue.plus(tax)).toFixed(2), taxSlabId: slab.id }; });
    taxTotal = money(taxTotal);
    const fee = money(input.convenienceFee ?? 0);
    const grandTotal = money(subtotal.minus(totalDiscount).plus(taxTotal).plus(fee));
    return { currency: 'INR', subtotal: subtotal.toFixed(2), promotionDiscount: promotionTotal.toFixed(2), couponDiscount: couponTotal.toFixed(2), discountTotal: totalDiscount.toFixed(2), taxTotal: taxTotal.toFixed(2), feeTotal: fee.toFixed(2), grandTotal: grandTotal.toFixed(2), promotions: applied, coupon: input.coupon?.code ?? null, nightly };
}
//# sourceMappingURL=hotel-pricing.engine.js.map