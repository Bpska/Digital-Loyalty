import { randomUUID } from 'node:crypto';
import { PaymentStatus, Prisma, SalesDocumentStatus } from '@prisma/client';
import type { SalesDocument } from '@prisma/client';
import { PrismaService } from '../src/database/prisma.service';

const database = process.env.DINING_TEST_DATABASE_URL;
const integration = database ? describe : describe.skip;

integration('Financial DELETE triggers with real PostgreSQL', () => {
  let prisma: PrismaService;
  const rollback = new Error('Rollback isolated trigger fixtures');
  beforeAll(async () => {
    if (!database || !new URL(database).pathname.includes('dining_integration')) throw new Error('Use a dedicated dining_integration database');
    process.env.DATABASE_URL = database;
    prisma = new PrismaService();
    await prisma.$connect();
  });
  afterAll(async () => { await prisma.$disconnect(); });

  const fixture = async (tx: Prisma.TransactionClient, status: SalesDocumentStatus): Promise<{ businessId: string; actorId: string; document: SalesDocument }> => {
    const businessId = randomUUID();
    const branchId = randomUUID();
    const actorId = randomUUID();
    const businessCode = String(100_000_000 + Math.floor(Math.random() * 900_000_000));
    await tx.business.create({ data: { id: businessId, businessCode, slug: `trigger-test-${businessId}`, name: 'Trigger audit', category: 'CAFE', status: 'ACTIVE' } });
    await tx.branch.create({ data: { id: branchId, businessId, name: 'Trigger branch', code: 'MAIN', addressLine1: '12 Audit Road', city: 'Bhubaneswar', state: 'Odisha', postalCode: '751001' } });
    await tx.user.create({ data: { id: actorId, name: 'Trigger audit' } });
    const document = await tx.salesDocument.create({ data: {
      id: randomUUID(), businessId, branchId, docType: 'ORDER', channel: 'COUNTER', status,
      placeOfSupply: '21', subtotal: 0, discountTotal: 0, taxableTotal: 0, cgst: 0, sgst: 0,
      igst: 0, cess: 0, roundOff: 0, grandTotal: 0, balanceDue: 0, createdBy: actorId, idempotencyKey: randomUUID(),
    } });
    return { businessId, actorId, document };
  };

  it.each([SalesDocumentStatus.DRAFT, SalesDocumentStatus.FINALIZED])('allows deleting drafts and protects finalized documents: %s', async status => {
    await expect(prisma.$transaction(async tx => {
      const { document } = await fixture(tx, status);
      if (status === SalesDocumentStatus.DRAFT) {
        await expect(tx.salesDocument.delete({ where: { id: document.id } })).resolves.toMatchObject({ id: document.id });
        expect(await tx.salesDocument.count({ where: { id: document.id } })).toBe(0);
      } else {
        await expect(tx.salesDocument.delete({ where: { id: document.id } })).rejects.toThrow('finalized sales documents are immutable');
      }
      throw rollback;
    })).rejects.toBe(rollback);
  });

  it.each([PaymentStatus.PENDING, PaymentStatus.CAPTURED, PaymentStatus.REFUNDED])('allows deleting pending payments and protects captured/refunded payments: %s', async status => {
    await expect(prisma.$transaction(async tx => {
      const { businessId, actorId, document } = await fixture(tx, SalesDocumentStatus.DRAFT);
      const payment = await tx.billingPayment.create({ data: { id: randomUUID(), businessId, documentId: document.id, method: 'CASH', amount: 1, receivedBy: actorId, status } });
      if (status === PaymentStatus.PENDING) {
        await expect(tx.billingPayment.delete({ where: { id: payment.id } })).resolves.toMatchObject({ id: payment.id });
        expect(await tx.billingPayment.count({ where: { id: payment.id } })).toBe(0);
      } else {
        await expect(tx.billingPayment.delete({ where: { id: payment.id } })).rejects.toThrow('captured payments are append-only');
      }
      throw rollback;
    })).rejects.toBe(rollback);
  });
});
