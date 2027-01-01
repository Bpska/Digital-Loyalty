import { Prisma } from '@prisma/client';
import { v7 as uuidv7 } from 'uuid';
import { loyaltyRules, tierFor } from './cafe-loyalty';

/** Points for a paid cafe bill, by the same rule as counter invoices. Safe to call twice. */
export async function awardSaleLoyalty(tx: Prisma.TransactionClient, businessId: string, customerId: string | null | undefined, amount: Prisma.Decimal, documentId: string) {
  if (!customerId) return;
  const program = await tx.loyaltyProgram.findFirst({ where: { businessId, isActive: true } });
  if (!program) return;
  // The tier the customer already holds decides the rate for this bill.
  const held = await tx.loyaltyWallet.findUnique({ where: { businessId_customerId: { businessId, customerId } }, select: { id: true } });
  const tier = await tierFor(tx, businessId, held?.id, loyaltyRules(program.config));
  const raw = Number(amount.mul(program.earnPointsPerRupee)) * (tier.current?.multiplier ?? 1);
  const points = Math.floor(raw) > 0 ? Math.floor(raw) : raw >= 0.5 ? 1 : 0;
  if (points <= 0) return;
  const idempotencyKey = `invoice:${documentId}:earn`;
  if (await tx.loyaltyTransaction.findUnique({ where: { businessId_idempotencyKey: { businessId, idempotencyKey } } })) return;
  const found = await tx.loyaltyWallet.upsert({ where: { businessId_customerId: { businessId, customerId } }, create: { id: uuidv7(), businessId, customerId }, update: {} });
  const wallet = await tx.loyaltyWallet.update({ where: { id: found.id }, data: { pointsBalance: { increment: points }, lifetimeEarned: { increment: points }, version: { increment: 1 } } });
  await tx.loyaltyTransaction.create({
    data: {
      id: uuidv7(), businessId, walletId: wallet.id, type: 'EARN', points, balanceAfter: wallet.pointsBalance, monetaryValue: 0,
      sourceType: 'SALES_DOCUMENT', sourceId: documentId, idempotencyKey,
      ...(program.pointsValidityDays ? { expiresAt: new Date(Date.now() + program.pointsValidityDays * 86400000) } : {}),
    },
  });
}
