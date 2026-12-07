import { BadRequestException, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { PrismaService } from '../../database/prisma.service';
import type { CheckoutSalonBookingDto } from './salon.dto';

const bookingColumns = `id, booking_number AS "bookingNumber", business_id AS "businessId",
  customer_name AS "customerName", customer_phone AS "customerPhone", service_name AS "serviceName",
  service_category AS "serviceCategory", duration_minutes AS "durationMinutes", staff_name AS "staffName",
  booking_date AS "bookingDate", booking_time AS "bookingTime", CAST(amount AS FLOAT) AS amount,
  status, payment_status AS "paymentStatus", source`;
const paymentColumns = `id, receipt_number AS "receiptNumber", booking_id AS "bookingId",
  booking_number AS "bookingNumber", customer_name AS "customerName", customer_phone AS "customerPhone",
  service_name AS "serviceName", staff_name AS "staffName", CAST(amount AS FLOAT) AS amount,
  payment_method AS "paymentMethod", transaction_ref AS "transactionRef", payment_date AS "paymentDate",
  payment_time AS "paymentTime", created_at AS "createdAt", status`;

export async function checkoutSalonBooking(db: PrismaService, businessId: string, id: string, dto: CheckoutSalonBookingDto) {
  return db.$transaction(async tx => {
    // A booking is the idempotency key. Concurrent requests lock the same visit.
    const [booking] = await tx.$queryRawUnsafe<any[]>(`SELECT ${bookingColumns} FROM salon_bookings WHERE id=$1 AND business_id=$2 FOR UPDATE`, id, businessId);
    if (!booking) throw new NotFoundException('Appointment not found in this business.');
    const [existing] = await tx.$queryRawUnsafe<any[]>(`SELECT ${paymentColumns} FROM salon_payments WHERE business_id=$1 AND booking_id=$2 AND status='SUCCESS' ORDER BY created_at LIMIT 1`, businessId, id);
    if (existing) return { booking, payment: existing, created: false };
    if (booking.status === 'CANCELLED') throw new BadRequestException('A cancelled appointment cannot be billed.');
    if (booking.paymentStatus === 'PAID') throw new BadRequestException('This appointment is already paid. Do not collect another payment.');
    if (!Number.isFinite(booking.amount) || booking.amount < 0) throw new BadRequestException('This appointment has an invalid booked amount.');
    const now = new Date();
    const paymentId = `PAY-${randomUUID()}`;
    const receipt = `SLN-REC-${randomUUID()}`;
    const [payment] = await tx.$queryRawUnsafe<any[]>(`INSERT INTO salon_payments
      (id, receipt_number, business_id, booking_id, booking_number, customer_name, customer_phone,
       service_name, service_category, staff_name, amount, payment_method, transaction_ref,
       payment_date, payment_time, status, notes, created_at)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,'SUCCESS',$16,NOW()) RETURNING ${paymentColumns}`,
      paymentId, receipt, businessId, id, booking.bookingNumber, booking.customerName, booking.customerPhone,
      booking.serviceName, booking.serviceCategory, booking.staffName, booking.amount, dto.paymentMethod,
      dto.transactionRef?.trim() || (dto.paymentMethod === 'CASH' ? 'CASH' : ''),
      now.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }),
      now.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' }),
      dto.notes?.trim() || `Counter checkout for ${booking.bookingNumber}`);
    await tx.$executeRawUnsafe(`UPDATE salon_bookings SET status='COMPLETED', payment_status='PAID', payment_method=$1, completed_at=COALESCE(completed_at,NOW()) WHERE id=$2 AND business_id=$3`, dto.paymentMethod, id, businessId);
    return { booking: { ...booking, status: 'COMPLETED', paymentStatus: 'PAID' }, payment, created: true };
  });
}
