"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadLoyaltyAnalytics = loadLoyaltyAnalytics;
async function loadLoyaltyAnalytics(db, businessId, timeRange = '30D') {
    const days = { '7D': 7, '30D': 30, '90D': 90, '365D': 365 }[timeRange] ?? 30;
    const now = new Date();
    const since = new Date(now.getTime() - days * 86400000);
    const docs = await db.salesDocument.findMany({
        where: { businessId, customerId: { not: null }, status: { in: ['FINALIZED', 'PARTIALLY_PAID', 'PAID'] }, finalizedAt: { gte: since, lte: now } },
        select: { customerId: true, grandTotal: true, finalizedAt: true },
        orderBy: { finalizedAt: 'asc' },
    });
    const visits = new Map();
    const weeklyTrends = Array.from({ length: 7 }, (_, i) => {
        const date = new Date(now.getTime() - (6 - i) * 86400000);
        return { day: date.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' }), date: date.toISOString().slice(0, 10), newVisits: 0, repeatVisits: 0, totalVisits: 0 };
    });
    const weekByDate = new Map(weeklyTrends.map((day) => [day.date, day]));
    for (const doc of docs) {
        if (!doc.customerId || !doc.finalizedAt)
            continue;
        const visit = visits.get(doc.customerId) ?? { count: 0, spend: 0, dates: [] };
        const day = weekByDate.get(doc.finalizedAt.toISOString().slice(0, 10));
        if (day) {
            day.totalVisits++;
            if (visit.count === 0)
                day.newVisits++;
            else
                day.repeatVisits++;
        }
        visit.count++;
        visit.spend += Number(doc.grandTotal);
        visit.dates.push(doc.finalizedAt);
        visits.set(doc.customerId, visit);
    }
    const totalCustomers = visits.size;
    const repeatCustomers = [...visits.values()].filter((v) => v.count > 1).length;
    const totalVisits = [...visits.values()].reduce((sum, v) => sum + v.count, 0);
    let gaps = 0;
    let gapDays = 0;
    for (const v of visits.values())
        for (let i = 1; i < v.dates.length; i++) {
            gapDays += (v.dates[i].getTime() - v.dates[i - 1].getTime()) / 86400000;
            gaps++;
        }
    const bands = [
        { tier: '1st Visit (New)', label: '1 Visit', minVisits: 1, maxVisits: 1, color: '#3B82F6' },
        { tier: '2-3 Visits (Returning)', label: '2-3 Visits', minVisits: 2, maxVisits: 3, color: '#10B981' },
        { tier: '4-6 Visits (Frequent)', label: '4-6 Visits', minVisits: 4, maxVisits: 6, color: '#F59E0B' },
        { tier: '7-10 Visits (Loyalists)', label: '7-10 Visits', minVisits: 7, maxVisits: 10, color: '#8B5CF6' },
        { tier: '11+ Visits (VIP Champions)', label: '11+ Visits', minVisits: 11, maxVisits: Number.MAX_SAFE_INTEGER, color: '#EC4899' },
    ];
    const distribution = bands.map((band) => {
        const count = [...visits.values()].filter((v) => v.count >= band.minVisits && v.count <= band.maxVisits).length;
        return { ...band, count, percentage: totalCustomers ? Math.round(count / totalCustomers * 100) : 0 };
    });
    const top = [...visits.entries()].sort((a, b) => b[1].count - a[1].count || b[1].spend - a[1].spend).slice(0, 5);
    const users = top.length ? await db.user.findMany({ where: { id: { in: top.map(([id]) => id) } }, select: { id: true, name: true, phone: true } }) : [];
    const userById = new Map(users.map((user) => [user.id, user]));
    return {
        businessId,
        summary: { totalCustomers, repeatCustomers, repeatCustomerRate: totalCustomers ? Math.round(repeatCustomers / totalCustomers * 1000) / 10 : 0, totalVisits, avgVisitsPerCustomer: totalCustomers ? Math.round(totalVisits / totalCustomers * 10) / 10 : 0, avgDaysBetweenVisits: gaps ? Math.round(gapDays / gaps * 10) / 10 : 0 },
        distribution, weeklyTrends,
        topLoyalCustomers: top.map(([id, v]) => ({ id, name: userById.get(id)?.name || 'Customer', phone: userById.get(id)?.phone || '', visitsCount: v.count, totalSpend: v.spend, loyaltyTier: 'Loyalty Member', lastVisit: v.dates[v.dates.length - 1].toISOString().slice(0, 10) })),
    };
}
//# sourceMappingURL=loyalty.analytics.js.map