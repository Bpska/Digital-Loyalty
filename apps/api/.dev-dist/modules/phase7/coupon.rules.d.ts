import { Prisma } from '@prisma/client';
export interface BusinessCoupon {
    id: string;
    code: string;
    discountType: 'PERCENT' | 'FIXED';
    discountValue: number;
    minSpend: number;
    expiry: string;
    desc: string;
    maxDiscount?: number;
}
export declare function couponExpiry(expiry: string): Date | null;
export declare function activeCoupons(config: unknown, now?: Date): BusinessCoupon[];
export declare function couponDiscount(coupon: BusinessCoupon, subtotal: Prisma.Decimal): Prisma.Decimal;
export declare function resolveCoupon(db: Pick<Prisma.TransactionClient, 'loyaltyProgram'>, businessId: string, code: string): Promise<BusinessCoupon>;
/** Allocate whole paise proportionally so per-line discounts add up exactly. */
export declare function allocateCouponDiscount(gross: Prisma.Decimal[], amount: Prisma.Decimal): Prisma.Decimal[];
