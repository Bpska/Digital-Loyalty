/**
 * POS & Billing Module — API Client
 * Self-contained API layer for point-of-sale and billing endpoints.
 * Imports ONLY from the shared API client — never from other modules.
 */
import { apiClient, safeApiCall } from '@/shared/api/client';

const unwrapData = (res) => res?.data ?? res;
const toCents = (v) => Math.round(Number(v || 0) * 100);
const fmt = (cents) => (cents / 100).toFixed(2);

/** Current selling price of a catalogue item (variant price list, falling back to MRP). */
export const getItemUnitPrice = (item) => {
  const price = item?.variants?.[0]?.prices?.[0]?.price;
  return Number(price ?? item?.mrp ?? 0);
};

/**
 * Mirrors the server tax calculator (billing-core/tax-calculator.ts) in whole paise so the
 * payment amount sent to /business/sales/finalize never exceeds the invoice total.
 */
const estimateLineTotalCents = ({ item, quantity, unitPrice, discount = 0 }, { composition }) => {
  const gross = Math.round(Number(quantity) * toCents(unitPrice));
  const net = gross - toCents(discount);
  const exempt = composition || item.taxRate?.isExempt;
  const rate = exempt ? 0 : Number(item.taxRate?.rate || 0);
  const cess = exempt ? 0 : Number(item.taxRate?.cess || 0);
  const divisor = 100 + rate + cess;
  const taxable = item.priceIncludesTax && divisor !== 100 ? Math.round((net * 100) / divisor) : net;
  const totalTax = Math.round((taxable * rate) / 100);
  const cessAmt = Math.round((taxable * cess) / 100);
  return taxable + totalTax + cessAmt;
};

export const posApi = {
  // ── Business setup (branch, terminal, stock location, tax profile) ─
  getSetupStatus: async () => unwrapData(await apiClient.get('/business/setup')),

  /**
   * Finalize a counter sale via POST /business/sales/finalize (FinalizeSaleDto).
   * lines: [{ item, quantity, unitPrice?, discount?, batchId? }] where item is a catalogue item.
   * Returns the created sales document (docNo, grandTotal, lines, payments).
   */
  finalizeCatalogueSale: async ({ lines, method, customerId, channel = 'COUNTER', idempotencyKey }) => {
    const setup = await posApi.getSetupStatus();
    if (!setup?.branch?.id || !setup?.terminal?.id) throw new Error('Billing terminal is not set up yet. Complete business setup first.');
    if (!setup?.taxProfile?.stateCode) throw new Error('Tax profile is missing. Complete business setup first.');
    const placeOfSupply = setup.taxProfile.stateCode;
    const ctx = { composition: setup.taxProfile.registration === 'COMPOSITION' };
    const prepared = lines.map((l) => {
      const variant = l.item.variants?.[0];
      if (!variant?.id || !l.item.baseUnit?.id) throw new Error(`"${l.item.name}" has no sellable variant or unit.`);
      const unitPrice = l.unitPrice ?? getItemUnitPrice(l.item);
      return { ...l, unitPrice, variantId: variant.id, unitId: l.item.baseUnit.id };
    });
    const totalCents = prepared.reduce((sum, l) => sum + estimateLineTotalCents(l, ctx), 0);
    const payload = {
      branchId: setup.branch.id,
      terminalId: setup.terminal.id,
      ...(customerId ? { customerId } : {}),
      channel,
      placeOfSupply,
      lines: prepared.map((l) => ({
        variantId: l.variantId,
        unitId: l.unitId,
        ...(l.batchId ? { batchId: l.batchId } : {}),
        quantity: String(l.quantity),
        unitPrice: Number(l.unitPrice).toFixed(2),
        ...(l.discount ? { discount: Number(l.discount).toFixed(2) } : {}),
      })),
      payments: [{ method, amount: fmt(totalCents) }],
    };
    const key = idempotencyKey || (globalThis.crypto?.randomUUID ? globalThis.crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);
    return unwrapData(await posApi.finalizeInvoice(payload, key));
  },

  // ── Sales & Invoices ──────────────────────────────────────────────
  getInvoices: (params) => safeApiCall(() => apiClient.get('/business/sales', { params }), []),
  getInvoiceById: (id) => safeApiCall(() => apiClient.get(`/business/sales/${id}`), null),
  createInvoice: (invoiceData, idempotencyKey) =>
    apiClient.post('/business/sales', invoiceData, idempotencyKey ? { headers: { 'Idempotency-Key': idempotencyKey } } : undefined),
  finalizeInvoice: (payload, idempotencyKey) =>
    apiClient.post('/business/sales/finalize', payload, idempotencyKey ? { headers: { 'Idempotency-Key': idempotencyKey } } : undefined),
  reconcileInvoice: (idempotencyKey) =>
    apiClient.get(`/business/sales/reconcile/${idempotencyKey}`),
  getCustomerLoyalty: (phone) => apiClient.get('/business/sales/customer-loyalty', { params: { phone } }),
  getDailySalesSummary: async () => {
    const sales = await safeApiCall(() => apiClient.get('/business/sales'), []);
    const list = Array.isArray(sales) ? sales : (sales?.data || []);
    const grossSales = list.reduce((sum, item) => sum + Number(item.grandTotal || item.total || 0), 0);
    return { grossSales, count: list.length, items: list };
  },
  syncOfflineBills: (bills) => apiClient.post('/business/phase7/offline-sync', { bills }),

  // ── Catalogue items for POS search ────────────────────────────────
  getItems: (params) => safeApiCall(() => apiClient.get('/business/catalogue/items', { params }), []),
  getCatalogueItems: async (params = {}) => {
    const res = await apiClient.get('/business/catalogue/items', { params });
    return res?.data ?? res ?? [];
  },
  getCatalogueSetup: async () => {
    const res = await apiClient.get('/business/catalogue/setup');
    return res?.data ?? res ?? {};
  },

  // ── Tenancy & Tax Profile ─────────────────────────────────────────
  getCurrentTenancy: () => safeApiCall(() => apiClient.get('/tenancy/current'), null),
};
