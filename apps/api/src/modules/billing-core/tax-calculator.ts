import { Prisma } from '@prisma/client';

const ZERO = new Prisma.Decimal(0);
const HUNDRED = new Prisma.Decimal(100);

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

const money = (value: Prisma.Decimal.Value) => new Prisma.Decimal(value).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);

export function calculateTax(input: TaxInput): TaxResult {
  const quantity = new Prisma.Decimal(input.quantity);
  const unitPrice = new Prisma.Decimal(input.unitPrice);
  const discount = money(input.discount ?? ZERO);
  if (quantity.lte(0) || unitPrice.lt(0) || discount.lt(0)) throw new Error('Invalid quantity, price, or discount');

  const gross = money(quantity.mul(unitPrice));
  if (discount.gt(gross)) throw new Error('Discount cannot exceed gross amount');
  const net = gross.minus(discount);
  const taxRate = input.exempt ? ZERO : new Prisma.Decimal(input.taxRate);
  const cessRate = input.exempt ? ZERO : new Prisma.Decimal(input.cessRate ?? ZERO);
  if (taxRate.lt(0) || cessRate.lt(0)) throw new Error('Tax rates cannot be negative');

  const divisor = HUNDRED.plus(taxRate).plus(cessRate);
  const taxableValue = money(input.priceIncludesTax && !divisor.eq(HUNDRED) ? net.mul(HUNDRED).div(divisor) : net);
  const totalTax = money(taxableValue.mul(taxRate).div(HUNDRED));
  const cess = money(taxableValue.mul(cessRate).div(HUNDRED));
  const cgst = input.intraState ? money(totalTax.div(2)) : ZERO;
  const sgst = input.intraState ? totalTax.minus(cgst) : ZERO;
  const igst = input.intraState ? ZERO : totalTax;
  const lineTotal = money(taxableValue.plus(cgst).plus(sgst).plus(igst).plus(cess));

  return { gross, discount, taxableValue, cgst, sgst, igst, cess, lineTotal };
}

export function decimalString(value: Prisma.Decimal): string { return value.toFixed(2); }
