import type { Prisma } from '@prisma/client';

export async function couponActivity(db: Pick<Prisma.TransactionClient, 'auditLog' | 'discountApplication'>, businessId: string) {
  const [claims, applied] = await Promise.all([
    db.auditLog.findMany({ where: { businessId, action: 'loyalty.coupon.claimed' }, select: { actorId: true, after: true, createdAt: true } }),
    db.discountApplication.findMany({ where: { businessId, source: 'COUPON', document: { businessId, status: { not: 'CANCELLED' } } }, select: { sourceRef: true, amount: true, createdAt: true, document: { select: { id: true, docNo: true, customerId: true, status: true } } }, orderBy: { createdAt: 'desc' } }),
  ]);
  const rows = new Map<string, { code: string; claimedCount: number; appliedCount: number; paidCount: number; discountTotal: number; lastAppliedAt: string | null; recentOrders: unknown[] }>();
  const ensure = (code: string) => {
    if (!rows.has(code)) rows.set(code, { code, claimedCount: 0, appliedCount: 0, paidCount: 0, discountTotal: 0, lastAppliedAt: null, recentOrders: [] });
    return rows.get(code)!;
  };
  const claimed = new Set<string>();
  for (const claim of claims) {
    const code = (claim.after as Record<string, unknown> | null)?.code;
    if (typeof code !== 'string') continue;
    const identity = `${claim.actorId}:${code}`;
    if (!claimed.has(identity)) { ensure(code).claimedCount++; claimed.add(identity); }
  }
  for (const application of applied) {
    if (!application.sourceRef) continue;
    const row = ensure(application.sourceRef);
    row.appliedCount++;
    if (application.document.status === 'PAID') row.paidCount++;
    row.discountTotal = Math.round((row.discountTotal + Number(application.amount)) * 100) / 100;
    row.lastAppliedAt ??= application.createdAt.toISOString();
    if (row.recentOrders.length < 5) row.recentOrders.push({ orderId: application.document.id, orderNumber: application.document.docNo, status: application.document.status, discount: Number(application.amount), appliedAt: application.createdAt.toISOString() });
  }
  return { items: [...rows.values()] };
}
