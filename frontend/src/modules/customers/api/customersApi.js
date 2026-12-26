/**
 * Customers Module — API Client
 * Self-contained API layer for customer directory, hotel guests, profiles, and loyalty wallet endpoints.
 */
import { apiClient, safeApiCall } from '@/shared/api/client';

export const customersApi = {
  // ── Customer Directory & Invoices ─────────────────────────────────
  getCustomers: (params) => safeApiCall(() => apiClient.get('/business/sales', { params }), []),
  getInvoices: (params) => safeApiCall(() => apiClient.get('/business/sales', { params }), []),

  // ── Customer Profiles ─────────────────────────────────────────────
  getCustomerProfile: (id) => safeApiCall(() => apiClient.get(`/customer/profile/${id}`), null),

  // ── Loyalty Program & Wallets ─────────────────────────────────────
  getLoyaltyProgram: () => safeApiCall(() => apiClient.get('/business/phase7/loyalty/program'), null),
  getLoyaltyWallets: () => apiClient.get('/business/phase7/loyalty/wallets'),
  adjustLoyalty: (payload) =>
    apiClient.post('/business/phase7/loyalty/adjust', payload, {
      headers: {
        'Idempotency-Key':
          (typeof crypto !== 'undefined' && crypto.randomUUID)
            ? `loy-adj-${crypto.randomUUID()}`
            : `loy-adj-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      },
    }),

  // ── Points & History ──────────────────────────────────────────────
  getPointsHistory: () => safeApiCall(() => apiClient.get('/customer/points-history'), []),
};

const asList = (res) => (Array.isArray(res) ? res : (res?.data || res?.items || []));
const BILLED = ['FINALIZED', 'PARTIALLY_PAID', 'PAID'];
const COUNTABLE_BOOKINGS = ['CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT', 'CLOSED', 'PENDING_PAYMENT'];

const makeInitials = (name, fallback = 'GU') => {
  const clean = String(name || '').trim();
  if (!clean) return fallback;
  const parts = clean.split(/\s+/).filter(Boolean);
  return parts.length >= 2
    ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
    : clean.slice(0, 2).toUpperCase();
};

/**
 * Unified customer & guest directory:
 * Combines loyalty wallets (identity + points), POS sales invoices, and Hotel bookings
 * so both retail/cafe customers and hotel guests appear with accurate spend, stays/visits, and points.
 */
export async function loadCustomerDirectory() {
  const [walletsRes, salesRes, hotelBookingsRes] = await Promise.all([
    apiClient.get('/business/phase7/loyalty/wallets').catch(() => []),
    apiClient.get('/business/sales').catch(() => []),
    apiClient.get('/business/hotel/bookings').catch(() => []),
  ]);

  const map = new Map();
  const phoneIndex = new Map();
  const emailIndex = new Map();

  const normalizePhone = (p) => String(p || '').replace(/\D/g, '').slice(-10);
  const normalizeEmail = (e) => String(e || '').trim().toLowerCase();

  const ensure = (id, defaults = {}) => {
    if (!map.has(id)) {
      map.set(id, {
        id,
        hasWallet: false,
        canAdjustPoints: false,
        sources: new Set(),
        name: defaults.name || `Guest ${String(id).slice(-6)}`,
        initials: makeInitials(defaults.name),
        phone: defaults.phone || '',
        email: defaults.email || '',
        joinedDate: '',
        pointsBalance: 0,
        lifetimeEarned: 0,
        lifetimeRedeemed: 0,
        lifetimeSpend: 0,
        visitsCount: 0,
        staysCount: 0,
        avgOrderValue: 0,
        lastVisitDate: '',
        invoices: [],
        bookings: [],
      });
    }
    return map.get(id);
  };

  // 1. Loyalty Wallets
  for (const w of asList(walletsRes)) {
    if (!w?.customerId) continue;
    const c = ensure(w.customerId, {
      name: w.customer?.name,
      phone: w.customer?.phone,
      email: w.customer?.email,
    });
    c.hasWallet = true;
    c.canAdjustPoints = true;
    c.sources.add('LOYALTY');
    if (w.customer?.name) {
      c.name = w.customer.name;
      c.initials = makeInitials(w.customer.name);
    }
    if (w.customer?.phone) {
      c.phone = w.customer.phone;
      const pKey = normalizePhone(w.customer.phone);
      if (pKey) phoneIndex.set(pKey, c.id);
    }
    if (w.customer?.email) {
      c.email = w.customer.email;
      const eKey = normalizeEmail(w.customer.email);
      if (eKey) emailIndex.set(eKey, c.id);
    }
    c.joinedDate = w.customer?.joinedAt ? String(w.customer.joinedAt).slice(0, 10) : c.joinedDate;
    c.pointsBalance = Number(w.pointsBalance || 0);
    c.lifetimeEarned = Number(w.lifetimeEarned || 0);
    c.lifetimeRedeemed = Number(w.lifetimeRedeemed || 0);
  }

  // 2. POS Sales Invoices
  for (const inv of asList(salesRes)) {
    if (!inv?.customerId || !BILLED.includes(inv.status)) continue;
    const c = ensure(inv.customerId);
    c.canAdjustPoints = true;
    c.sources.add('POS');
    c.invoices.push(inv);
    c.lifetimeSpend += Number(inv.grandTotal || 0);
    c.visitsCount += 1;
    const at = String(inv.finalizedAt || inv.createdAt || '').slice(0, 10);
    if (at > c.lastVisitDate) c.lastVisitDate = at;
  }

  // 3. Hotel Bookings (Registered App Guests & Walk-In Guests)
  for (const bk of asList(hotelBookingsRes)) {
    if (!bk || !COUNTABLE_BOOKINGS.includes(bk.status)) continue;
    const pKey = normalizePhone(bk.guestPhone);
    const eKey = normalizeEmail(bk.guestEmail);
    const matchedId =
      bk.customerUserId ||
      (pKey && phoneIndex.get(pKey)) ||
      (eKey && emailIndex.get(eKey)) ||
      (pKey ? `guest-phone-${pKey}` : eKey ? `guest-email-${eKey}` : `guest-bk-${bk.id}`);

    const c = ensure(matchedId, {
      name: bk.guestName || 'Hotel Guest',
      phone: bk.guestPhone || '',
      email: bk.guestEmail || '',
    });
    if (bk.customerUserId) {
      c.canAdjustPoints = true;
    }
    c.sources.add('HOTEL');
    if (bk.guestName && (c.name.startsWith('Guest ') || c.name.startsWith('Customer '))) {
      c.name = bk.guestName;
      c.initials = makeInitials(bk.guestName);
    }
    if (bk.guestPhone && !c.phone) c.phone = bk.guestPhone;
    if (bk.guestEmail && !c.email) c.email = bk.guestEmail;
    if (pKey && !phoneIndex.has(pKey)) phoneIndex.set(pKey, c.id);
    if (eKey && !emailIndex.has(eKey)) emailIndex.set(eKey, c.id);

    c.bookings.push(bk);
    c.staysCount += 1;
    c.visitsCount += 1;
    c.lifetimeSpend += Number(bk.grandTotal || bk.paidAmount || 0);
    const stayAt = String(bk.checkIn || bk.createdAt || '').slice(0, 10);
    if (stayAt > c.lastVisitDate) c.lastVisitDate = stayAt;
  }

  const list = [...map.values()].map((c) => ({
    ...c,
    sources: [...c.sources],
    avgOrderValue: c.visitsCount ? c.lifetimeSpend / c.visitsCount : 0,
  }));

  list.sort((a, b) => {
    if (b.pointsBalance !== a.pointsBalance) return b.pointsBalance - a.pointsBalance;
    if (b.lifetimeSpend !== a.lifetimeSpend) return b.lifetimeSpend - a.lifetimeSpend;
    return String(b.lastVisitDate).localeCompare(String(a.lastVisitDate));
  });

  return list;
}

/** Wallet detail (program + wallet with up to 50 ledger transactions). Throws on failure. */
export const getCustomerWallet = (customerId) => apiClient.get(`/business/phase7/loyalty/wallets/${customerId}`);
