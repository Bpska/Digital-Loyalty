import { Prisma } from '@prisma/client';
export interface PricingNightInput {
    key: string;
    date: string;
    roomTypeId: string;
    ratePlanId: string;
    basePrice: Prisma.Decimal.Value;
    extraAdultPrice: Prisma.Decimal.Value;
    extraChildPrice: Prisma.Decimal.Value;
    singleOccupancyPrice?: Prisma.Decimal.Value | null;
    adults: number;
    childAges: number[];
    baseOccupancy: number;
    childFreeAge: number;
}
export interface PricingPromotion {
    id: string;
    name: string;
    type: 'PERCENT' | 'FLAT' | 'NIGHTS_FREE';
    value: Prisma.Decimal.Value;
    stackable: boolean;
    priority: number;
}
export interface PricingTaxSlab {
    id: string;
    minTariff: Prisma.Decimal.Value;
    maxTariff?: Prisma.Decimal.Value | null;
    rate: Prisma.Decimal.Value;
    cessRate?: Prisma.Decimal.Value;
    priceIncludesTax?: boolean;
    effectiveFrom?: string;
    effectiveTo?: string | null;
}
export interface PricingCoupon {
    code: string;
    type: 'PERCENT' | 'FLAT';
    value: Prisma.Decimal.Value;
}
export interface PricingInput {
    nights: PricingNightInput[];
    promotions?: PricingPromotion[];
    coupon?: PricingCoupon;
    taxSlabs: PricingTaxSlab[];
    convenienceFee?: Prisma.Decimal.Value;
}
export declare function calculateHotelPrice(input: PricingInput): {
    currency: string;
    subtotal: string;
    promotionDiscount: string;
    couponDiscount: string;
    discountTotal: string;
    taxTotal: string;
    feeTotal: string;
    grandTotal: string;
    promotions: {
        id: string;
        name: string;
        discount: string;
    }[];
    coupon: string | null;
    nightly: {
        baseAndOccupancy: string;
        discount: string;
        taxableValue: string;
        taxRate: string;
        cessRate: string;
        tax: string;
        total: string;
        taxSlabId: string;
        key: string;
        date: string;
        roomTypeId: string;
        ratePlanId: string;
        basePrice: Prisma.Decimal.Value;
        extraAdultPrice: Prisma.Decimal.Value;
        extraChildPrice: Prisma.Decimal.Value;
        singleOccupancyPrice?: Prisma.Decimal.Value | null;
        adults: number;
        childAges: number[];
        baseOccupancy: number;
        childFreeAge: number;
    }[];
};
