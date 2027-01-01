import { HttpStatus } from '@nestjs/common';
import { PaymentStatus, Prisma, SalesChannel, SalesDocumentStatus, SalesDocumentType } from '@prisma/client';
import { v7 as uuidv7 } from 'uuid';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';
import { returnConsumed } from '../inventory/cafe-stock';
import { issueCreditNote } from './credit-note';
import { undoRewards } from './cafe-loyalty';

const refuse = (message: string, status = HttpStatus.CONFLICT): never => {
  throw new DomainException(status === HttpStatus.NOT_FOUND ? ErrorCode.RESOURCE_NOT_FOUND : ErrorCode.VALIDATION_FAILED, message, status);
};

/**
 * Cancels a paid bill (counter, takeaway or table): records the money going back, issues a GST
 * credit note, reverses loyalty points and returns unused stock. A table bill made of several
 * orders is refunded as a whole. The cash itself is handed back by staff.
 */
export async function refundBill(tx: Prisma.TransactionClient, businessId: string, actorId: string, documentId: string, reason: string) {
  // One refund at a time per business, which also keeps credit note numbers consecutive.
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${'refund:' + businessId}, 0))`;

  const settled = await tx.outboxEvent.findFirst({ where: { businessId, aggregateId: documentId, eventType: 'restaurant.bill.settled' }, select: { payload: true } });
  const receipt = (settled?.payload ?? {}) as { receiptNo?: string; documentIds?: string[] };
  const ids = receipt.documentIds?.includes(documentId) ? receipt.documentIds : [documentId];
  const docs = await tx.salesDocument.findMany({ where: { businessId, id: { in: ids } }, include: { payments: true }, orderBy: { createdAt: 'asc' } });
  if (!docs.some((doc) => doc.id === documentId)) refuse('Bill not found', HttpStatus.NOT_FOUND);

  const counterSale = (doc: (typeof docs)[number]) => doc.docType === SalesDocumentType.INVOICE && doc.channel === SalesChannel.TAKEAWAY;
  if (docs.some((doc) => doc.status !== SalesDocumentStatus.PAID || !(counterSale(doc) || doc.docType === SalesDocumentType.ORDER))) {
    refuse('Only fully paid cafe bills can be cancelled and refunded');
  }
  const payments = docs.flatMap((doc) => doc.payments);
  if (payments.some((payment) => payment.status === PaymentStatus.REFUNDED)) refuse('This bill is already refunded');
  const captured = payments.filter((payment) => payment.status === PaymentStatus.CAPTURED);
  if (!captured.length) refuse('Nothing was paid on this bill');

  const receiptNo = receipt.receiptNo || docs[0]!.docNo || documentId;
  const creditNote = await issueCreditNote(tx, { businessId, actorId, documentId, receiptNo, reason, docs });

  for (const payment of captured) {
    await tx.billingPayment.create({
      data: { id: uuidv7(), businessId, documentId: payment.documentId, method: payment.method, amount: payment.amount.negated(), reference: creditNote.noteNo, status: PaymentStatus.REFUNDED, receivedBy: actorId },
    });
  }

  let stockReturned = false;
  for (const doc of docs) {
    const tickets = await tx.kitchenOrderTicket.findMany({ where: { businessId, documentId: doc.id } });
    // A ticket cancelled after it was accepted may already have been cooked.
    const uncooked = (ticket: (typeof tickets)[number]) => ['NEW', 'ACCEPTED'].includes(ticket.status) || (ticket.status === 'CANCELLED' && !ticket.acceptedAt);
    const open = tickets.filter((ticket) => !['SERVED', 'CANCELLED'].includes(ticket.status));
    if (open.length) {
      const openIds = open.map((ticket) => ticket.id);
      await tx.kitchenOrderTicket.updateMany({ where: { businessId, id: { in: openIds } }, data: { status: 'CANCELLED' } });
      await tx.kitchenOrderTicketLine.updateMany({ where: { businessId, ticketId: { in: openIds } }, data: { status: 'CANCELLED' } });
    }
    // Counter sales use stock when billed; table orders use it ticket by ticket.
    if (counterSale(doc)) {
      if (tickets.every(uncooked)) {
        await returnConsumed(tx, businessId, 'SalesDocument', doc.id, actorId);
        stockReturned = true;
      }
    } else {
      for (const ticket of open.filter((entry) => ['NEW', 'ACCEPTED'].includes(entry.status))) {
        await returnConsumed(tx, businessId, 'KitchenTicket', ticket.id, actorId);
        stockReturned = true;
      }
    }

    const earned = await tx.loyaltyTransaction.findUnique({ where: { businessId_idempotencyKey: { businessId, idempotencyKey: `invoice:${doc.id}:earn` } } });
    if (earned && earned.points > 0) {
      const wallet = await tx.loyaltyWallet.findUnique({ where: { id: earned.walletId } });
      // Points already spent cannot be taken back.
      const points = Math.min(earned.points, wallet?.pointsBalance ?? 0);
      if (wallet && points > 0) {
        const updated = await tx.loyaltyWallet.update({ where: { id: wallet.id }, data: { pointsBalance: { decrement: points }, lifetimeEarned: { decrement: points }, version: { increment: 1 } } });
        await tx.loyaltyTransaction.create({
          data: { id: uuidv7(), businessId, walletId: wallet.id, type: 'REVERSE', points: -points, balanceAfter: updated.pointsBalance, monetaryValue: 0, sourceType: 'SALES_DOCUMENT', sourceId: doc.id, idempotencyKey: `invoice:${doc.id}:reverse` },
        });
      }
    }

    await undoRewards(tx, businessId, doc.id);
    await tx.outboxEvent.create({
      data: { id: uuidv7(), businessId, branchId: doc.branchId, eventType: 'restaurant.bill.refunded', aggregateId: doc.id, payload: { documentId: doc.id, refundNo: creditNote.noteNo, reason, refundedBy: actorId, amount: Number(doc.grandTotal) } },
    });
  }

  const amount = captured.reduce((sum, payment) => sum.plus(payment.amount), new Prisma.Decimal(0));
  const methods = [...new Set(captured.map((payment) => payment.method))];
  return { refunded: true, refundNo: creditNote.noteNo, amount: Number(amount), method: methods.join(' + '), stockReturned, creditNote };
}
