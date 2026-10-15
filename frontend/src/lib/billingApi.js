import { api } from './api';

/**
 * Unified Billing & Inventory API Client for NestJS Backend
 */

export const billingApi = {
  // --- Catalogue & Items ---
  async getCatalogueItems(params = {}) {
    const res = await api.get('/business/catalogue/items', { params });
    return res?.data ?? res ?? [];
  },

  async getCatalogueSetup() {
    const res = await api.get('/business/catalogue/setup');
    return res?.data ?? res ?? {};
  },

  async createItem(payload) {
    const res = await api.post('/business/catalogue/items', payload);
    return res?.data ?? res;
  },

  async updateItem(itemId, payload) {
    const res = await api.put(`/business/catalogue/items/${itemId}`, payload);
    return res?.data ?? res;
  },

  async deleteItem(itemId) {
    const res = await api.delete(`/business/catalogue/items/${itemId}`);
    return res?.data ?? res;
  },

  async provisionRetailSetup(payload) {
    const res = await api.post('/business/catalogue/setup/retail', payload);
    return res?.data ?? res;
  },

  // --- Stock Ledger & Adjustments ---
  async adjustStock(payload, idempotencyKey = crypto.randomUUID()) {
    const res = await api.post('/business/catalogue/stock/adjust', payload, {
      headers: { 'Idempotency-Key': idempotencyKey },
    });
    return res?.data ?? res;
  },

  async receiveStock(payload, idempotencyKey = crypto.randomUUID()) {
    const res = await api.post('/business/catalogue/stock/receive', payload, {
      headers: { 'Idempotency-Key': idempotencyKey },
    });
    return res?.data ?? res;
  },

  async getStockBalances(params = {}) {
    const res = await api.get('/business/catalogue/stock/balances', { params });
    return res?.data ?? res ?? [];
  },

  // --- Sales & Billing ---
  async listSales(params = {}) {
    const res = await api.get('/business/sales', { params });
    return res?.data ?? res ?? [];
  },

  async getInvoice(documentId) {
    const res = await api.get(`/business/sales/${documentId}`);
    return res?.data ?? res;
  },

  async finalizeSale(payload, idempotencyKey = crypto.randomUUID()) {
    const res = await api.post('/business/sales/finalize', payload, {
      headers: { 'Idempotency-Key': idempotencyKey },
    });
    return res?.data ?? res;
  },

  async voidInvoice(documentId, reason, idempotencyKey = crypto.randomUUID()) {
    const res = await api.post(`/business/sales/${documentId}/void`, { reason }, {
      headers: { 'Idempotency-Key': idempotencyKey },
    });
    return res?.data ?? res;
  },

  async createCreditNote(documentId, payload, idempotencyKey = crypto.randomUUID()) {
    const res = await api.post(`/business/sales/${documentId}/credit-note`, payload, {
      headers: { 'Idempotency-Key': idempotencyKey },
    });
    return res?.data ?? res;
  },

  // --- Cash Drawer ---
  async openCashDrawer(payload) {
    const res = await api.post('/business/sales/cash-drawers/open', payload);
    return res?.data ?? res;
  },

  async closeCashDrawer(drawerId, payload) {
    const res = await api.post(`/business/sales/cash-drawers/${drawerId}/close`, payload);
    return res?.data ?? res;
  },

  // --- Reports ---
  async getSalesRegister(from, to) {
    const res = await api.get('/business/reports/sales-register', {
      params: { ...(from && { from }), ...(to && { to }) },
    });
    return res?.data ?? res ?? [];
  },

  async getGstSummary(from, to) {
    const res = await api.get('/business/reports/gst-summary', {
      params: { ...(from && { from }), ...(to && { to }) },
    });
    return res?.data ?? res ?? {};
  },

  async getItemWiseSalesReport(from, to) {
    const res = await api.get('/business/reports/item-wise-sales', {
      params: { ...(from && { from }), ...(to && { to }) },
    });
    return res?.data ?? res ?? [];
  },

  async getStockValuationReport() {
    const res = await api.get('/business/reports/stock-summary');
    return res?.data ?? res ?? {};
  },
};
