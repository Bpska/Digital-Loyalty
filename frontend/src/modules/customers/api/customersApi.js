/**
 * Customers Module — API Client
 * Self-contained API layer for customer directory, profiles, and wallet endpoints.
 * Imports ONLY from the shared API client — never from other modules.
 */
import { apiClient, safeApiCall } from '@/shared/api/client';

export const customersApi = {
  // ── Customer Directory & Invoices ─────────────────────────────────
  getCustomers: (params) => safeApiCall(() => apiClient.get('/business/sales', { params }), []),
  getInvoices: (params) => safeApiCall(() => apiClient.get('/business/sales', { params }), []),

  // ── Customer Profiles ─────────────────────────────────────────────
  getCustomerProfile: (id) => safeApiCall(() => apiClient.get(`/customer/profile/${id}`), null),

  // ── Loyalty Wallets (customer view of loyalty data) ───────────────
  getLoyaltyWallets: () => apiClient.get('/business/phase7/loyalty/wallets'),
  adjustLoyalty: (payload) => safeApiCall(() => apiClient.post('/business/loyalty/adjust', payload), null),

  // ── Points & History ──────────────────────────────────────────────
  getPointsHistory: () => safeApiCall(() => apiClient.get('/customer/points-history'), []),
};

const asList = (res) => (Array.isArray(res) ? res : (res?.data || []));
const BILLED = ['FINALIZED', 'PARTIALLY_PAID', 'PAID'];

/**
 * Real customer directory: loyalty wallets (identity + points) joined with the
 * latest sales documents (spend / visits). Throws on request failure.
 * NOTE: GET /business/sales returns only the latest 50 documents, so spend and
 * visit figures cover those documents.
 */
export async function loadCustomerDirectory() {
  const [walletsRes, salesRes] = await Promise.all([
    apiClient.get('/business/phase7/loyalty/wallets'),
    apiClient.get('/business/sales'),
  ]);
  const map = new Map();
  const ensure = (id) => {
    if (!map.has(id)) {
      map.set(id, {
        id,
        name: `Customer ${String(id).slice(-6)}`,
        initials: 'CU',
        phone: '',
        email: '',
        joinedDate: '',
        pointsBalance: 0,
        lifetimeEarned: 0,
        lifetimeRedeemed: 0,
        lifetimeSpend: 0,
        visitsCount: 0,
        avgOrderValue: 0,
        lastVisitDate: '',
        invoices: [],
      });
    }
    return map.get(id);
  };
  for (const w of asList(walletsRes)) {
    const c = ensure(w.customerId);
    if (w.customer?.name) {
      c.name = w.customer.name;
      c.initials = w.customer.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase();
    }
    c.phone = w.customer?.phone || '';
    c.email = w.customer?.email || '';
    c.joinedDate = w.customer?.joinedAt ? w.customer.joinedAt.slice(0, 10) : '';
    c.pointsBalance = Number(w.pointsBalance || 0);
    c.lifetimeEarned = Number(w.lifetimeEarned || 0);
    c.lifetimeRedeemed = Number(w.lifetimeRedeemed || 0);
  }
  for (const inv of asList(salesRes)) {
    if (!inv.customerId || !BILLED.includes(inv.status)) continue;
    const c = ensure(inv.customerId);
    c.invoices.push(inv);
    c.lifetimeSpend += Number(inv.grandTotal || 0);
    c.visitsCount += 1;
    const at = (inv.finalizedAt || inv.createdAt || '').slice(0, 10);
    if (at > c.lastVisitDate) c.lastVisitDate = at;
  }
  const list = [...map.values()];
  for (const c of list) c.avgOrderValue = c.visitsCount ? c.lifetimeSpend / c.visitsCount : 0;
  return list;
}

/** Wallet detail (program + wallet with up to 50 ledger transactions). Throws on failure. */
export const getCustomerWallet = (customerId) => apiClient.get(`/business/phase7/loyalty/wallets/${customerId}`);
