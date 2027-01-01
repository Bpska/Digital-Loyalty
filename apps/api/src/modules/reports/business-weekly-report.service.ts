import { Injectable, NotFoundException } from '@nestjs/common';
import { TenantPrismaService } from '../../database/tenant-prisma.service';
import { hotelReportWeek, reportDay } from '../hotel/hotel-weekly-report';
import { cafeWeeklyReport, salonWeeklyReport, ReportExpense, SalonReportBooking } from './business-weekly-report';

@Injectable()
export class BusinessWeeklyReportService {
  constructor(private readonly db: TenantPrismaService) {}

  async get(businessId: string, kind: 'CAFE' | 'SALON', date?: string) {
    const generatedAt = new Date(); const week = hotelReportWeek(date, generatedAt);
    return this.db.forTenant(businessId, async tx => {
      const business = await tx.business.findFirst({ where: { id: businessId, category: kind === 'SALON' ? { in: ['SALON', 'SPA', 'BEAUTY', 'PARLOUR'] } : { in: ['CAFE', 'RESTAURANT', 'RESTRO_CAFE', 'RESTRO_HOTEL', 'COFFEE', 'BAKERY'] } }, select: { id: true, name: true } });
      if (!business) throw new NotFoundException('Business not found for this report.');
      const branches = await tx.branch.findMany({ where: { businessId, deletedAt: null }, select: { name: true, addressLine1: true, city: true, state: true }, orderBy: { isPrimary: 'desc' } });
      const salary = await tx.$queryRawUnsafe<any[]>(`SELECT p.id, p.paid_amount AS amount, p.payment_method AS method, p.payment_date AS date, COALESCE(s.name,'Staff member') AS name
        FROM salon_staff_salary_payments p LEFT JOIN salon_staff s ON s.id=p.staff_id AND s.business_id=p.business_id
        WHERE p.business_id=$1 AND p.payment_date >= $2 AND p.payment_date < $3 ORDER BY p.payment_date`, businessId, week.start, week.until);
      const expenses: ReportExpense[] = salary.map(row => ({ id: row.id, date: reportDay(new Date(row.date)), title: `Salary payment · ${row.name}`, category: 'PAID PAYROLL', method: row.method || 'Unspecified', amount: Number(row.amount) }));
      let report;
      if (kind === 'CAFE') {
        const [bills, payments, supplierPayments] = await Promise.all([
          tx.salesDocument.findMany({ where: { businessId, docType: { in: ['INVOICE', 'ORDER'] }, createdAt: { gte: week.start, lt: week.until }, payments: { none: { status: 'REFUNDED' } } }, include: { lines: { include: { variant: { include: { item: { include: { category: true } } } } } } }, orderBy: { createdAt: 'asc' } }),
          tx.billingPayment.findMany({ where: { businessId, status: 'CAPTURED', createdAt: { gte: week.start, lt: week.until }, document: { businessId, payments: { none: { status: 'REFUNDED' } }, OR: [{ docType: 'INVOICE', status: { in: ['FINALIZED', 'PARTIALLY_PAID', 'PAID'] } }, { docType: 'ORDER', status: 'PAID' }] } }, include: { document: { select: { docNo: true } } }, orderBy: { createdAt: 'asc' } }),
          tx.supplierPayment.findMany({ where: { businessId, paidAt: { gte: week.start, lt: week.until } }, orderBy: { paidAt: 'asc' } }),
        ]);
        expenses.push(...supplierPayments.map(row => ({ id: row.id, date: reportDay(row.paidAt), title: row.reference || 'Supplier payment', category: 'SUPPLIER PAYMENTS', method: row.method, amount: Number(row.amount) })));
        report = cafeWeeklyReport(week, bills, payments.map(row => ({ id: row.id, date: reportDay(row.createdAt), number: row.document.docNo || row.documentId, customer: '', method: row.method, amount: Number(row.amount) })), expenses);
      } else {
        const [bookings, payments] = await Promise.all([
          tx.$queryRawUnsafe<SalonReportBooking[]>(`SELECT id,booking_number AS "bookingNumber",customer_name AS "customerName",service_name AS "serviceName",staff_name AS "staffName",source,status,booking_date AS "bookingDate",created_at AS "createdAt",completed_at AS "completedAt",amount
            FROM salon_bookings WHERE business_id=$1 AND ((booking_date >= $2 AND booking_date <= $3) OR (created_at >= $4 AND created_at < $5) OR (completed_at >= $4 AND completed_at < $5)) ORDER BY booking_date,booking_time`, businessId, week.startDate, week.endDate, week.start, week.until),
          tx.$queryRawUnsafe<any[]>(`SELECT id,receipt_number AS number,customer_name AS customer,service_name AS service,staff_name AS staff,payment_method AS method,amount,created_at AS date
            FROM salon_payments WHERE business_id=$1 AND status='SUCCESS' AND created_at >= $2 AND created_at < $3 ORDER BY created_at`, businessId, week.start, week.until),
        ]);
        report = salonWeeklyReport(week, bookings, payments.map(row => ({ ...row, date: reportDay(new Date(row.date)), amount: Number(row.amount), method: row.method || 'Unspecified' })), expenses);
      }
      return { ...report, generatedAt: generatedAt.toISOString(), business: { ...business, address: branches.length === 1 ? [branches[0]!.addressLine1, branches[0]!.city, branches[0]!.state].filter(Boolean).join(', ') : `${branches.length} branches · Business-wide report` } };
    });
  }
}
