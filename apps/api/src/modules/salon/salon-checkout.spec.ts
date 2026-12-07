import { checkoutSalonBooking } from './salon-checkout';
import { CheckoutSalonBookingDto } from './salon.dto';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { staffCanCall } from '../../common/auth/staff-panel.guard';

const booking = { id: 'booking', businessId: 'business', bookingNumber: 'SLN-BK-1', customerName: 'Client', customerPhone: '9000000000', serviceName: 'Haircut', serviceCategory: 'Hair', staffName: 'Stylist', amount: 148.5, status: 'CONFIRMED', paymentStatus: 'PENDING' };
function database(row: any = booking, payment?: any) {
  const tx = { $queryRawUnsafe: jest.fn().mockResolvedValueOnce(row ? [row] : []).mockResolvedValueOnce(payment ? [payment] : []).mockResolvedValueOnce([{ id: 'payment', amount: row?.amount, receiptNumber: 'RECEIPT' }]), $executeRawUnsafe: jest.fn() };
  return { tx, db: { $transaction: (fn: any) => fn(tx) } as any };
}
describe('appointment counter checkout', () => {
  it('uses the stored booked price and completes the visit in the same transaction', async () => {
    const { db, tx } = database();
    const result = await checkoutSalonBooking(db, 'business', 'booking', { paymentMethod: 'CASH' });
    expect(result.payment.amount).toBe(148.5);
    expect(result.booking.paymentStatus).toBe('PAID');
    expect(result.booking.status).toBe('COMPLETED');
    expect(tx.$queryRawUnsafe.mock.calls[0]).toEqual([expect.stringContaining('FOR UPDATE'), 'booking', 'business']);
    expect(tx.$executeRawUnsafe).toHaveBeenCalledWith(expect.stringContaining("payment_status='PAID'"), 'CASH', 'booking', 'business');
  });
  it('returns the existing receipt on retry without inserting another payment', async () => {
    const { db, tx } = database({ ...booking, paymentStatus: 'PAID' }, { id: 'existing-payment' });
    const result = await checkoutSalonBooking(db, 'business', 'booking', { paymentMethod: 'CARD' });
    expect(result.created).toBe(false);
    expect(result.payment.id).toBe('existing-payment');
    expect(tx.$queryRawUnsafe).toHaveBeenCalledTimes(2);
    expect(tx.$executeRawUnsafe).not.toHaveBeenCalled();
  });
  it.each([{ ...booking, status: 'CANCELLED' }, { ...booking, paymentStatus: 'PAID' }, { ...booking, amount: -1 }])('rejects appointments that cannot be charged', async row => {
    const { db, tx } = database(row);
    await expect(checkoutSalonBooking(db, 'business', 'booking', { paymentMethod: 'CASH' })).rejects.toThrow();
    expect(tx.$executeRawUnsafe).not.toHaveBeenCalled();
  });
  it('does not allow checkout of a booking outside the current business', async () => {
    const { db, tx } = database(null);
    await expect(checkoutSalonBooking(db, 'other-business', 'booking', { paymentMethod: 'CASH' })).rejects.toThrow('not found');
    expect(tx.$queryRawUnsafe).toHaveBeenCalledTimes(1);
  });
  it('validates payment methods and grants only the assigned checkout feature', async () => {
    expect(await validate(plainToInstance(CheckoutSalonBookingDto, { paymentMethod: 'INVALID' }))).not.toHaveLength(0);
    expect(staffCanCall(['salon-counter-pos'], 'GET', '/business/salon/checkout/bookings')).toBe(true);
    expect(staffCanCall(['salon-counter-pos'], 'POST', '/business/salon/bookings/id/checkout')).toBe(true);
    expect(staffCanCall(['salon-services-all'], 'POST', '/business/salon/bookings/id/checkout')).toBe(false);
    expect(staffCanCall(['salon-counter-pos'], 'PATCH', '/business/salon/bookings/id/status')).toBe(false);
  });
});
