export const checkoutAmount = booking => Number(booking?.amount || 0);
export const isBookingPaid = booking => booking?.paymentStatus === 'PAID' || booking?.hasReceipt === true;
export function checkoutReceipt({ booking, payment }) {
  return {
    docNo: payment.receiptNumber, time: `${payment.paymentDate} ${payment.paymentTime}`,
    customer: payment.customerName, customerPhone: payment.customerPhone,
    bookingNumber: booking.bookingNumber, appointmentDate: booking.bookingDate,
    appointmentTime: booking.bookingTime, staffName: booking.staffName,
    receiptTitle: 'SALON PAYMENT RECEIPT', method: payment.paymentMethod,
    grandTotal: Number(payment.amount),
    items: [{ id: booking.id, name: payment.serviceName, price: Number(payment.amount), qty: 1 }],
  };
}
