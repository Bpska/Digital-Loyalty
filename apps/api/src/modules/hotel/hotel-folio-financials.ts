type MoneyValue = number | string;
export interface HotelFolioFinancials {
  chargeTotal: number;
  paymentTotal: number;
  balance: number;
  status: string;
}

export function calculateHotelFolioFinancials(input: {
  charges: Array<{ total: MoneyValue; voidedAt?: Date | null }>;
  payments: Array<{ amount: MoneyValue }>;
  lifecycleStatus?: string;
}): HotelFolioFinancials {
  const toCents = (amount: MoneyValue): number => {
    const value = Number(amount);
    return Number.isFinite(value) ? Math.round(value * 100) : 0;
  };
  const chargeCents = input.charges.reduce((sum, charge) => sum + (charge.voidedAt ? 0 : toCents(charge.total)), 0);
  const paymentCents = input.payments.reduce((sum, payment) => sum + toCents(payment.amount), 0);
  const balanceCents = chargeCents - paymentCents;
  const lifecycleStatus = input.lifecycleStatus === 'CLOSED' || input.lifecycleStatus === 'VOID'
    ? input.lifecycleStatus
    : balanceCents <= 0 ? 'SETTLED' : 'OPEN';
  return {
    chargeTotal: chargeCents / 100,
    paymentTotal: paymentCents / 100,
    balance: Math.max(0, balanceCents) / 100,
    status: lifecycleStatus
  };
}
