import { HttpStatus } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';

export interface BusinessCoupon {
  id: string; code: string; discountType: 'PERCENT' | 'FIXED'; discountValue: number;
  minSpend: number; expiry: string; desc: string; maxDiscount?: number; maxUses?: number;
}

export function couponExpiry(expiry: string): Date | null {
  if (!expiry) return null;
  return new Date(expiry.includes('T') ? expiry : `${expiry}T23:59:59.999+05:30`);
}

export function activeCoupons(config: unknown, now = new Date()): BusinessCoupon[] {
  const raw = config && typeof config === 'object' && !Array.isArray(config)
    ? (config as Record<string, unknown>).coupons : null;
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item: any) => {
    if (!item || typeof item.id !== 'string' || typeof item.code !== 'string' || !item.code.trim() || (item.status && item.status !== 'ACTIVE')) return [];
    const expiry = typeof item.expiry === 'string' ? item.expiry : '';
    const end = couponExpiry(expiry);
    if (end && (!Number.isFinite(end.getTime()) || end < now)) return [];
    const type = item.discountType === 'PERCENTAGE' ? 'PERCENT' : item.discountType;
    const value = Number(item.discountValue);
    const minSpend = Number(item.minSpend ?? 0);
    if (!['PERCENT', 'FIXED'].includes(type) || !Number.isFinite(value) || value <= 0 || (type === 'PERCENT' && value > 100) || !Number.isFinite(minSpend) || minSpend < 0) return [];
    return [{ id: item.id, code: item.code.trim().toUpperCase(), discountType: type, discountValue: value, minSpend, expiry, desc: typeof item.desc === 'string' ? item.desc : '', ...(Number(item.maxDiscount) > 0 ? { maxDiscount: Number(item.maxDiscount) } : {}), ...(Number(item.maxUses) > 0 ? { maxUses: Math.floor(Number(item.maxUses)) } : {}) }];
  });
}

export function couponDiscount(coupon: BusinessCoupon, subtotal: Prisma.Decimal): Prisma.Decimal {
  if (!subtotal.isFinite() || subtotal.lte(0)) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Add items before applying a promo code', HttpStatus.BAD_REQUEST);
  if (subtotal.lt(coupon.minSpend)) throw new DomainException(ErrorCode.VALIDATION_FAILED, `This promo code requires a minimum spend of ₹${coupon.minSpend}`, HttpStatus.BAD_REQUEST);
  let amount = coupon.discountType === 'PERCENT' ? subtotal.mul(coupon.discountValue).div(100) : new Prisma.Decimal(coupon.discountValue);
  if (coupon.maxDiscount !== undefined) amount = Prisma.Decimal.min(amount, coupon.maxDiscount);
  return Prisma.Decimal.min(amount, subtotal).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
}

export async function resolveCoupon(db: Pick<Prisma.TransactionClient, 'loyaltyProgram'> & Partial<Pick<Prisma.TransactionClient, 'discountApplication'>>, businessId: string, code: string) {
  const program = await db.loyaltyProgram.findFirst({ where: { businessId, isActive: true } });
  const coupon = program && activeCoupons(program.config).find((c) => c.code === code.trim().toUpperCase());
  if (!coupon) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Promo code is invalid, paused, expired, or belongs to another business', HttpStatus.BAD_REQUEST);
  if (coupon.maxUses && db.discountApplication) {
    // One bill counts once, even when its discount is split across several rows.
    // A cancelled order gives its use back.
    const used = await db.discountApplication.findMany({ where: { businessId, source: 'COUPON', sourceRef: coupon.code, document: { status: { notIn: ['CANCELLED', 'VOID'] } } }, distinct: ['documentId'], select: { documentId: true } });
    if (used.length >= coupon.maxUses) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'This promo code has been fully used', HttpStatus.CONFLICT);
  }
  return coupon;
}

/** Allocate whole paise proportionally so per-line discounts add up exactly. */
export function allocateCouponDiscount(gross: Prisma.Decimal[], amount: Prisma.Decimal) {
  const total = gross.reduce((sum, value) => sum.plus(value), new Prisma.Decimal(0));
  if (total.lte(0) || amount.isZero()) return gross.map(() => new Prisma.Decimal(0));
  const paise = amount.mul(100).toDecimalPlaces(0).toNumber();
  const shares = gross.map((value, index) => {
    const exact = value.div(total).mul(paise);
    const base = exact.floor().toNumber();
    return { index, base, remainder: exact.minus(base) };
  });
  const remaining = paise - shares.reduce((sum, share) => sum + share.base, 0);
  const ranked = [...shares].sort((a, b) => b.remainder.comparedTo(a.remainder) || a.index - b.index);
  for (let i = 0; i < remaining; i++) ranked[i % ranked.length]!.base++;
  return shares.map((share) => new Prisma.Decimal(share.base).div(100));
}
