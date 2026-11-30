import { Prisma } from '@prisma/client';
type Policy = {
    freeUntilHours?: number;
    latePenalty?: 'FIRST_NIGHT' | 'FULL_STAY' | 'PERCENT';
    penaltyPercent?: number;
    nonRefundable?: boolean;
};
type Night = {
    date: string;
    total: string;
};
export declare function cancellationAmounts(input: {
    now: Date;
    checkIn: Date;
    paid: Prisma.Decimal.Value;
    grandTotal: Prisma.Decimal.Value;
    policy: Policy;
    nightly: Night[];
}): {
    penalty: Prisma.Decimal;
    refund: Prisma.Decimal;
};
export {};
