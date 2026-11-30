"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.calculateTax = calculateTax;
exports.decimalString = decimalString;
const client_1 = require("@prisma/client");
const ZERO = new client_1.Prisma.Decimal(0);
const HUNDRED = new client_1.Prisma.Decimal(100);
const money = (value) => new client_1.Prisma.Decimal(value).toDecimalPlaces(2, client_1.Prisma.Decimal.ROUND_HALF_UP);
function calculateTax(input) {
    const quantity = new client_1.Prisma.Decimal(input.quantity);
    const unitPrice = new client_1.Prisma.Decimal(input.unitPrice);
    const discount = money(input.discount ?? ZERO);
    if (quantity.lte(0) || unitPrice.lt(0) || discount.lt(0))
        throw new Error('Invalid quantity, price, or discount');
    const gross = money(quantity.mul(unitPrice));
    if (discount.gt(gross))
        throw new Error('Discount cannot exceed gross amount');
    const net = gross.minus(discount);
    const taxRate = input.exempt ? ZERO : new client_1.Prisma.Decimal(input.taxRate);
    const cessRate = input.exempt ? ZERO : new client_1.Prisma.Decimal(input.cessRate ?? ZERO);
    if (taxRate.lt(0) || cessRate.lt(0))
        throw new Error('Tax rates cannot be negative');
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
function decimalString(value) { return value.toFixed(2); }
//# sourceMappingURL=tax-calculator.js.map