import { Prisma } from '@prisma/client';
export interface TaxInput {
    quantity: Prisma.Decimal.Value;
    unitPrice: Prisma.Decimal.Value;
    discount?: Prisma.Decimal.Value;
    taxRate: Prisma.Decimal.Value;
    cessRate?: Prisma.Decimal.Value;
    priceIncludesTax: boolean;
    intraState: boolean;
    exempt?: boolean;
}
export interface TaxResult {
    gross: Prisma.Decimal;
    discount: Prisma.Decimal;
    taxableValue: Prisma.Decimal;
    cgst: Prisma.Decimal;
    sgst: Prisma.Decimal;
    igst: Prisma.Decimal;
    cess: Prisma.Decimal;
    lineTotal: Prisma.Decimal;
}
export declare function calculateTax(input: TaxInput): TaxResult;
export declare function decimalString(value: Prisma.Decimal): string;
