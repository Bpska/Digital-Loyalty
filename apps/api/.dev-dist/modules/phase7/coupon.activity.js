"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.couponActivity = couponActivity;
async function couponActivity(db, businessId) {
    const [claims, applied] = await Promise.all([
        db.auditLog.findMany({ where: { businessId, action: 'loyalty.coupon.claimed' }, select: { actorId: true, after: true, createdAt: true } }),
        db.discountApplication.findMany({ where: { businessId, source: 'COUPON', document: { businessId, status: { not: 'CANCELLED' } } }, select: { sourceRef: true, amount: true, createdAt: true, document: { select: { id: true, docNo: true, customerId: true, status: true } } }, orderBy: { createdAt: 'desc' } }),
    ]);
    const rows = new Map();
    const ensure = (code) => {
        if (!rows.has(code))
            rows.set(code, { code, claimedCount: 0, appliedCount: 0, paidCount: 0, discountTotal: 0, lastAppliedAt: null, recentOrders: [] });
        return rows.get(code);
    };
    const claimed = new Set();
    for (const claim of claims) {
        const code = claim.after?.code;
        if (typeof code !== 'string')
            continue;
        const identity = `${claim.actorId}:${code}`;
        if (!claimed.has(identity)) {
            ensure(code).claimedCount++;
            claimed.add(identity);
        }
    }
    for (const application of applied) {
        if (!application.sourceRef)
            continue;
        const row = ensure(application.sourceRef);
        row.appliedCount++;
        if (application.document.status === 'PAID')
            row.paidCount++;
        row.discountTotal = Math.round((row.discountTotal + Number(application.amount)) * 100) / 100;
        row.lastAppliedAt ??= application.createdAt.toISOString();
        if (row.recentOrders.length < 5)
            row.recentOrders.push({ orderId: application.document.id, orderNumber: application.document.docNo, status: application.document.status, discount: Number(application.amount), appliedAt: application.createdAt.toISOString() });
    }
    return { items: [...rows.values()] };
}
//# sourceMappingURL=coupon.activity.js.map