import { randomUUID } from 'node:crypto';
import { PrismaService } from '../../database/prisma.service';
import { LeadsService } from './leads.service';
import { LeadsController } from './leads.controller';
import { PLATFORM_PERMISSIONS_KEY } from '../../common/auth/require-platform-permission.decorator';

describe('CEO Business Overview & Drill-Down (Integration)', () => {
  const prisma = new PrismaService();
  const leads = new LeadsService(prisma);

  const tag = `ceo-biz-${Date.now()}`;
  const planId = randomUUID();
  const activeBizId = randomUUID();
  const deactivatedBizId = randomUUID();
  const pendingBizId = randomUUID();
  const activeBizCode = String(Math.floor(100_000_000 + Math.random() * 899_999_999));
  const deactivatedBizCode = String(Math.floor(100_000_000 + Math.random() * 899_999_999));
  const pendingBizCode = String(Math.floor(100_000_000 + Math.random() * 899_999_999));

  const today = new Date().toISOString().slice(0, 10);

  beforeAll(async () => {
    await prisma.$connect();

    await prisma.plan.create({
      data: {
        id: planId,
        code: `${tag}-plan`,
        name: `${tag} Plan`,
        priceMonthly: 999,
        priceYearly: 9990,
        features: {},
      },
    });

    await prisma.business.createMany({
      data: [
        {
          id: activeBizId,
          businessCode: activeBizCode,
          name: `${tag} Active Hotel`,
          slug: `${tag}-active`,
          category: 'HOTEL',
          status: 'ACTIVE',
        },
        {
          id: deactivatedBizId,
          businessCode: deactivatedBizCode,
          name: `${tag} Suspended Cafe`,
          slug: `${tag}-suspended`,
          category: 'CAFE',
          status: 'SUSPENDED',
          deletedAt: new Date(),
        },
        {
          id: pendingBizId,
          businessCode: pendingBizCode,
          name: `${tag} Pending Incomplete`,
          slug: `${tag}-pending`,
          category: 'SALON',
          status: 'PENDING',
        },
      ],
    });

    // Multiple confirmed payments for activeBizId + 1 refunded + pending + failed
    await prisma.softwarePayment.createMany({
      data: [
        {
          id: randomUUID(),
          businessId: activeBizId,
          planId,
          planName: 'Growth',
          billingCycle: 'MONTHLY',
          amountPaise: 100000,
          refundedPaise: 0,
          currency: 'INR',
          status: 'CAPTURED',
          gateway: 'RAZORPAY',
          gatewayOrderId: `${tag}-ord-1`,
          gatewayPaymentId: `${tag}-pay-1`,
          paidAt: new Date(),
        },
        {
          id: randomUUID(),
          businessId: activeBizId,
          planId,
          planName: 'Growth',
          billingCycle: 'MONTHLY',
          amountPaise: 50000,
          refundedPaise: 10000,
          currency: 'INR',
          status: 'REFUNDED',
          gateway: 'RAZORPAY',
          gatewayOrderId: `${tag}-ord-2`,
          gatewayPaymentId: `${tag}-pay-2`,
          paidAt: new Date(),
        },
        {
          id: randomUUID(),
          businessId: activeBizId,
          planId,
          planName: 'Growth',
          billingCycle: 'MONTHLY',
          amountPaise: 99900,
          refundedPaise: 0,
          currency: 'INR',
          status: 'PENDING',
          gateway: 'RAZORPAY',
          gatewayOrderId: `${tag}-ord-pending`,
        },
        {
          id: randomUUID(),
          businessId: deactivatedBizId,
          planId,
          planName: 'Growth',
          billingCycle: 'MONTHLY',
          amountPaise: 88800,
          refundedPaise: 0,
          currency: 'INR',
          status: 'FAILED',
          gateway: 'RAZORPAY',
          gatewayOrderId: `${tag}-ord-failed`,
        },
      ],
    });

    // Also create a customer POS SalesDocument + BillingPayment on activeBizId to prove customer order payments are excluded
    const branchId = randomUUID();
    await prisma.branch.create({
      data: {
        id: branchId,
        businessId: activeBizId,
        code: 'MAIN',
        name: 'Main Branch',
        addressLine1: '1 MG Road',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560001',
      },
    });
    const docId = randomUUID();
    await prisma.salesDocument.create({
      data: {
        id: docId,
        businessId: activeBizId,
        branchId,
        docNo: `${tag}-INV-1`,
        docType: 'INVOICE',
        channel: 'COUNTER',
        status: 'FINALIZED',
        placeOfSupply: '27',
        subtotal: 500,
        discountTotal: 0,
        taxableTotal: 500,
        cgst: 0,
        sgst: 0,
        igst: 0,
        cess: 0,
        roundOff: 0,
        grandTotal: 500,
        paidTotal: 500,
        balanceDue: 0,
        idempotencyKey: `${tag}-idem-doc`,
        createdBy: randomUUID(),
      },
    });
    await prisma.billingPayment.create({
      data: {
        id: randomUUID(),
        businessId: activeBizId,
        documentId: docId,
        method: 'UPI',
        amount: 500,
        status: 'CAPTURED',
        receivedBy: randomUUID(),
      },
    });
  });

  afterAll(async () => {
    await prisma.billingPayment.deleteMany({ where: { businessId: activeBizId } });
    await prisma.salesDocument.deleteMany({ where: { businessId: activeBizId } });
    await prisma.branch.deleteMany({ where: { businessId: activeBizId } });
    await prisma.softwarePayment.deleteMany({
      where: { businessId: { in: [activeBizId, deactivatedBizId, pendingBizId] } },
    });
    await prisma.business.deleteMany({
      where: { id: { in: [activeBizId, deactivatedBizId, pendingBizId] } },
    });
    await prisma.plan.deleteMany({ where: { id: planId } });
    await prisma.$disconnect();
  });

  it('requires existing CEO permissions on business-overview routes', () => {
    const ovPerms = Reflect.getMetadata(PLATFORM_PERMISSIONS_KEY, LeadsController.prototype.businessOverview);
    const ddPerms = Reflect.getMetadata(PLATFORM_PERMISSIONS_KEY, LeadsController.prototype.businessOverviewDrilldown);
    expect(ovPerms).toEqual(['leads:read', 'leads:overview']);
    expect(ddPerms).toEqual(['leads:read', 'leads:overview']);
  });

  it('computes accurate registration, payment, status counts, excludes customer payments, and matches drill-down results', async () => {
    const query = { search: tag, from: today, to: today, page: 1, limit: 20 };
    const overview = await leads.businessOverview(query);

    // 2 completed registrations (activeBizId + deactivatedBizId); pendingBizId excluded from registered totals
    expect(overview.summary.totalRegistered.count).toBe(2);
    expect(overview.summary.newRegistrations.count).toBe(2);
    expect(overview.summary.activeBusinesses.count).toBe(1);
    expect(overview.summary.deactivatedBusinesses.count).toBe(1);
    expect(overview.summary.deactivatedBusinesses.breakdown.pending).toBe(1);

    // 1 distinct paying business (activeBizId), 2 confirmed payments (100000 + 50000 = 150000 paise), 10000 refunded;
    // PENDING (99900), FAILED (88800), and customer BillingPayment (500 INR) are all excluded!
    expect(overview.summary.businessesPaid.count).toBe(1);
    expect(overview.summary.paymentsReceived.available).toBe(true);
    expect(overview.summary.paymentsReceived.paymentCount).toBe(2);
    expect(overview.summary.paymentsReceived.amountPaise).toBe(150000);
    expect(overview.summary.paymentsReceived.refundedPaise).toBe(10000);
    expect(overview.summary.paymentsReceived.netPaise).toBe(140000);
    expect(overview.summary.paymentsReceived.currency).toBe('INR');

    // Drill-down counts match card counts and include 9-digit Business ID, name, status, and payments
    const ddTotal = await leads.businessOverviewDrilldown({ ...query, businessMetric: 'totalRegistered' });
    expect(ddTotal.total).toBe(overview.summary.totalRegistered.count);

    const ddPaid = await leads.businessOverviewDrilldown({ ...query, businessMetric: 'businessesPaid' });
    expect(ddPaid.total).toBe(overview.summary.businessesPaid.count);
    expect(ddPaid.items[0]!.businessCode).toBe(activeBizCode);
    expect(ddPaid.items[0]!.confirmedPaymentCount).toBe(2);
    expect(ddPaid.items[0]!.confirmedTotalPaise).toBe(150000);
    expect(ddPaid.items[0]!.refundedTotalPaise).toBe(10000);

    const ddDeactivated = await leads.businessOverviewDrilldown({ ...query, businessMetric: 'deactivatedBusinesses' });
    expect(ddDeactivated.total).toBe(overview.summary.deactivatedBusinesses.count);
    expect(ddDeactivated.items[0]!.businessCode).toBe(deactivatedBizCode);

    // Verify Business Overview chart series
    expect(overview.charts.registrationsTrend.reduce((s, x) => s + x.count, 0)).toBe(2);
    expect(overview.charts.paymentsTrend.reduce((s, x) => s + x.amountPaise, 0)).toBe(150000);
    expect(overview.charts.statusBreakdown.items.find((i) => i.status === 'ACTIVE')?.count).toBe(1);

    // Verify Marketing Lead Overview cards & charts with a new lead + 2 cold calls on the same lead
    const staffId = randomUUID();
    const leadId = randomUUID();
    await prisma.user.create({
      data: { id: staffId, name: `${tag} Staff`, email: `${tag}@heylane.in`, isActive: true },
    });
    await prisma.crmLead.create({
      data: {
        id: leadId,
        contactName: `${tag} Prospect`,
        company: `${tag} Co`,
        email: `lead-${tag}@heylane.in`,
        source: 'WALK_IN',
        product: 'Hotel PMS',
        interest: 'INTERESTED',
        stage: 'CONTACTED',
        createdBy: staffId,
      },
    });
    await prisma.crmLeadCall.createMany({
      data: [
        {
          id: randomUUID(),
          leadId,
          callerId: staffId,
          calledAt: new Date(),
          result: 'ANSWERED',
          interest: 'INTERESTED',
          operationId: randomUUID(),
          requestHash: 'a'.repeat(64),
        },
        {
          id: randomUUID(),
          leadId,
          callerId: staffId,
          calledAt: new Date(),
          result: 'CALLBACK_REQUESTED',
          interest: 'INTERESTED',
          operationId: randomUUID(),
          requestHash: 'b'.repeat(64),
        },
      ],
    });

    try {
      const leadOv = await leads.overview({ search: tag, from: today, to: today, page: 1, limit: 20 });
      expect(leadOv.summary.total?.count).toBe(1);
      expect(leadOv.summary.attempts?.count).toBe(2);
      expect(leadOv.summary.reached?.count).toBe(1);
      expect(leadOv.summary.interested?.count).toBe(1);
      expect(leadOv.charts.newLeadsTrend.reduce((s, x) => s + x.count, 0)).toBe(1);
      expect(leadOv.charts.coldCallsTrend.reduce((s, x) => s + x.attempts, 0)).toBe(2);
      expect(leadOv.charts.coldCallsTrend.reduce((s, x) => s + x.uniqueLeadsReached, 0)).toBe(1);
      expect(leadOv.charts.interestBreakdown.items.find((i) => i.key === 'INTERESTED')?.count).toBe(1);
    } finally {
      await prisma.crmLeadCall.deleteMany({ where: { leadId } }).catch(() => {});
      await prisma.crmLead.deleteMany({ where: { id: leadId } }).catch(() => {});
      await prisma.user.deleteMany({ where: { id: staffId } }).catch(() => {});
    }
  });
});
