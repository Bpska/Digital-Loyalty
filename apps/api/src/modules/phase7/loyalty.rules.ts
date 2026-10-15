import { Prisma } from '@prisma/client';
export function earnedPoints(amount:Prisma.Decimal.Value,rate:Prisma.Decimal.Value):number{return Math.max(0,Math.floor(Number(new Prisma.Decimal(amount).mul(rate))))}
export function redemptionValue(points:number,valuePerPoint:Prisma.Decimal.Value):Prisma.Decimal{if(!Number.isInteger(points)||points<=0)throw new Error('Points must be a positive integer');return new Prisma.Decimal(points).mul(valuePerPoint).toDecimalPlaces(2,Prisma.Decimal.ROUND_HALF_UP)}
export function canRedeem(points:number,balance:number,minimum:number):boolean{return Number.isInteger(points)&&points>=minimum&&points<=balance}
