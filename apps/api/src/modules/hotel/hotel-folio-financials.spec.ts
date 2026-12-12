import { calculateHotelFolioFinancials } from './hotel-folio-financials';

describe('calculateHotelFolioFinancials', () => {
  it('reopens a settled folio after a new charge', () => {
    expect(calculateHotelFolioFinancials({
      charges: [{ total: '2400.00' }, { total: '250.00' }],
      payments: [{ amount: '2400.00' }],
      lifecycleStatus: 'SETTLED'
    })).toEqual({ chargeTotal: 2650, paymentTotal: 2400, balance: 250, status: 'OPEN' });
  });

  it('settles after the remaining amount is collected', () => {
    expect(calculateHotelFolioFinancials({
      charges: [{ total: '2650.00' }],
      payments: [{ amount: '2400.00' }, { amount: '250.00' }],
      lifecycleStatus: 'OPEN'
    })).toEqual({ chargeTotal: 2650, paymentTotal: 2650, balance: 0, status: 'SETTLED' });
  });

  it('ignores voided charges and preserves closed folio lifecycle', () => {
    expect(calculateHotelFolioFinancials({
      charges: [{ total: '2650.00' }, { total: '100.00', voidedAt: new Date() }],
      payments: [{ amount: '2650.00' }],
      lifecycleStatus: 'CLOSED'
    })).toEqual({ chargeTotal: 2650, paymentTotal: 2650, balance: 0, status: 'CLOSED' });
  });

  it('keeps a cancelled unpaid folio void instead of treating it as paid', () => {
    expect(calculateHotelFolioFinancials({
      charges: [{ total: '2400.00', voidedAt: new Date() }],
      payments: [],
      lifecycleStatus: 'VOID'
    })).toEqual({ chargeTotal: 0, paymentTotal: 0, balance: 0, status: 'VOID' });
  });
});
