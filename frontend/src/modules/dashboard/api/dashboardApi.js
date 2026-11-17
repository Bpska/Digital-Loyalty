/**
 * Dashboard Module — API Client
 * Self-contained API layer for dashboard-specific endpoints.
 * Imports ONLY from the shared API client — never from other modules.
 */
import { apiClient, safeApiCall } from '@/shared/api/client';

export const dashboardApi = {
  // Executive dashboard data
  getDashboardSummary: () => safeApiCall(() => apiClient.get('/business/reports/sales-register'), null),

  // Branch comparison for multi-location overview
  getBranches: () => safeApiCall(() => apiClient.get('/branches'), []),

  // Daily sales summary snapshot
  getDailySalesSummary: async () => {
    return safeApiCall(async () => {
      const res = await apiClient.get('/business/sales');
      const list = Array.isArray(res) ? res : (res?.data || []);
      const grossSales = list.reduce((sum, item) => sum + Number(item.grandTotal || item.total || 0), 0);
      return { grossSales, count: list.length, items: list };
    }, { grossSales: 0, count: 0, items: [] });
  },

  // Restaurant floor plan snapshot for dashboard
  getRestaurantFloorPlan: () => safeApiCall(() => apiClient.get('/restaurant/tables'), []),

  // Hotel overview snapshot for dashboard
  getHotelProperties: () => safeApiCall(() => apiClient.get('/hotel/properties'), []),
  getHotelOperationsDashboard: (propertyId) => safeApiCall(() => apiClient.get(`/hotel/properties/${propertyId}/operations/dashboard`), null),

  // Loyalty snapshot for dashboard
  getLoyaltyRewards: () => safeApiCall(() => apiClient.get('/loyalty/rewards'), []),
  getLoyaltyCoupons: () => safeApiCall(() => apiClient.get('/loyalty/coupons'), []),

  // Current tenancy/business info
  getCurrentBusiness: () => safeApiCall(() => apiClient.get('/tenancy/current'), null),

  // Business modules configuration
  getModules: () => safeApiCall(() => apiClient.get('/tenancy/modules'), null),
};

export const LOW_STOCK_THRESHOLD = 5;

const unwrapList = (res) => (Array.isArray(res) ? res : (res?.data || []));

/**
 * Real store snapshot for dashboards (sales today, payment split, catalogue and stock).
 * Throws on request failure so the caller can show a visible error instead of fake numbers.
 * NOTE: GET /business/sales returns only the latest 50 documents, so "today" figures
 * are computed from those.
 */
export async function getStoreSnapshot() {
  const [salesRes, itemsRes, balancesRes, suppliersRes, posRes, grnRes, walletsRes] = await Promise.all([
    safeApiCall(() => apiClient.get('/business/sales'), []),
    safeApiCall(() => apiClient.get('/business/catalogue/items'), []),
    safeApiCall(() => apiClient.get('/business/catalogue/stock/balances'), []),
    safeApiCall(() => apiClient.get('/business/inventory/suppliers'), []),
    safeApiCall(() => apiClient.get('/business/inventory/purchase-orders'), []),
    safeApiCall(() => apiClient.get('/business/inventory/goods-receipts'), []),
    safeApiCall(() => apiClient.get('/business/phase7/loyalty/wallets'), []),
  ]);
  const suppliers = unwrapList(suppliersRes);
  const purchaseOrders = unwrapList(posRes);
  const goodsReceipts = unwrapList(grnRes);
  const wallets = unwrapList(walletsRes);
  const sales = unwrapList(salesRes);
  const items = unwrapList(itemsRes);
  const balances = unwrapList(balancesRes);

  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const todaySales = sales.filter((s) => {
    if (!['FINALIZED', 'PARTIALLY_PAID', 'PAID'].includes(s.status)) return false;
    const at = new Date(s.finalizedAt || s.createdAt);
    return at >= start;
  });

  const byMethod = {};
  let todayTotal = 0;
  for (const s of todaySales) {
    todayTotal += Number(s.grandTotal || 0);
    for (const p of s.payments || []) {
      if (p.status && p.status !== 'CAPTURED') continue;
      byMethod[p.method] = (byMethod[p.method] || 0) + Number(p.amount || 0);
    }
  }

  const stockByVariant = new Map();
  let inventoryValue = 0;
  for (const b of balances) {
    const onHand = Number(b.onHand || 0);
    inventoryValue += onHand * Number(b.avgCost || 0);
    const key = b.variantId;
    const row = stockByVariant.get(key) || {
      variantId: key,
      name: b.variant?.item?.name || b.variant?.name || 'Item',
      sku: b.variant?.sku,
      barcode: b.variant?.barcode,
      unit: b.variant?.item?.baseUnit?.code,
      onHand: 0,
    };
    row.onHand += onHand;
    stockByVariant.set(key, row);
  }
  const lowStock = [...stockByVariant.values()]
    .filter((r) => r.onHand <= LOW_STOCK_THRESHOLD)
    .sort((a, b) => a.onHand - b.onHand);

  const creditDocs = sales.filter(
    (s) => s.customerId && Number(s.balanceDue || 0) > 0 && ['FINALIZED', 'PARTIALLY_PAID'].includes(s.status),
  );

  return {
    sales,
    creditDocs,
    creditDue: creditDocs.reduce((sum, s) => sum + Number(s.balanceDue || 0), 0),
    creditCustomerCount: new Set(creditDocs.map((s) => s.customerId)).size,
    supplierCount: suppliers.length,
    openPoCount: purchaseOrders.filter((po) => ['DRAFT', 'SENT', 'PARTIALLY_RECEIVED'].includes(po.status)).length,
    grnCount: goodsReceipts.length,
    walletCount: wallets.length,
    pointsIssued: wallets.reduce((sum, w) => sum + Number(w.lifetimeEarned || 0), 0),
    todaySales,
    todayTotal,
    billCount: todaySales.length,
    cash: byMethod.CASH || 0,
    upi: byMethod.UPI || 0,
    card: byMethod.CARD || 0,
    paidByMethod: byMethod,
    items,
    itemCount: items.length,
    categoryCount: new Set(items.map((i) => i.categoryId).filter(Boolean)).size,
    balances,
    lowStock,
    inventoryValue,
    stockByVariant: [...stockByVariant.values()],
  };
}
