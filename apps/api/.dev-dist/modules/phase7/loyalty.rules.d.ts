import { Prisma } from '@prisma/client';
export declare function earnedPoints(amount: Prisma.Decimal.Value, rate: Prisma.Decimal.Value): number;
export declare function redemptionValue(points: number, valuePerPoint: Prisma.Decimal.Value): Prisma.Decimal;
export declare function canRedeem(points: number, balance: number, minimum: number): boolean;
