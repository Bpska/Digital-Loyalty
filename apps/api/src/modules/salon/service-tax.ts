import { Prisma } from '@prisma/client';
import { calculateTax } from '../billing-core/tax-calculator';

export interface ServiceTaxConfig {
  registration: string;
  defaultGstRate: number;
  priceIncludesTax: boolean;
}

export function serviceTax(price: Prisma.Decimal.Value, config: ServiceTaxConfig) {
  const gstRate = config.registration === 'REGULAR' ? config.defaultGstRate : 0;
  const result = calculateTax({ quantity: 1, unitPrice: price, taxRate: gstRate, priceIncludesTax: config.priceIncludesTax, intraState: true });
  // An inclusive price is the amount agreed with the customer; do not add rounding drift.
  const total = config.priceIncludesTax ? new Prisma.Decimal(price).toDecimalPlaces(2) : result.lineTotal;
  return { gstRate, taxableAmount: Number(result.taxableValue), gstAmount: Number(total.minus(result.taxableValue)), payableAmount: Number(total), priceIncludesTax: config.priceIncludesTax };
}

export function serviceWithTax(service: any, config: ServiceTaxConfig, customer = false) {
  const regular = serviceTax(service.price, config);
  return { ...service, ...regular, offerPrice: null,
    customerPrice: regular.payableAmount, customerOfferPrice: null,
    ...(customer ? { basePrice: service.price, price: regular.payableAmount } : {}),
  };
}
