import { Prisma } from '@prisma/client';

/** How long a verified VIP pass stays ready to come off a bill. */
const READY_MS = 2 * 60 * 60 * 1000;
export const VIP_APPLIED_EVENT = 'restaurant.vip.applied';

/**
 * A VIP pass verified at the counter, not yet used on a cafe bill, for the customer with this number.
 * The amount was worked out and the visit counted when the pass was verified.
 */
export async function pendingVipDiscount(tx: Prisma.TransactionClient, businessId: string, phone: string | undefined) {
  const digits = String(phone ?? '').replace(/\D/g, '').slice(-10);
  if (digits.length !== 10 || !tx.vipPassRedemption) return null;
  const customer = await tx.user.findFirst({ where: { phone: { in: [digits, `+91${digits}`, `91${digits}`] }, deletedAt: null }, select: { id: true } });
  if (!customer) return null;
  const redemption = await tx.vipPassRedemption.findFirst({
    where: { businessId, customerId: customer.id, bookingId: null, folioId: null, redeemedAt: { gte: new Date(Date.now() - READY_MS) } },
    orderBy: { redeemedAt: 'desc' },
  });
  if (!redemption) return null;
  const used = await tx.outboxEvent.findFirst({ where: { businessId, aggregateId: redemption.id, eventType: VIP_APPLIED_EVENT }, select: { id: true } });
  return used ? null : { id: redemption.id, amount: new Prisma.Decimal(redemption.discountApplied) };
}
