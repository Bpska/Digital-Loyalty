import { api } from '@/core/api/httpClient';
import { createSecureId } from '@/shared/utils/secureId';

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

  async duplicateItem(itemId) {
    const res = await api.post(`/business/catalogue/items/${itemId}/duplicate`);
    return res?.data ?? res;
  },

  async bulkImportItems(csvContent, defaultLocationId) {
    const res = await api.post('/business/catalogue/items/bulk-import', { csvContent, defaultLocationId });
    return res?.data ?? res;
  },

  async exportItemsCsv() {
    const res = await api.get('/business/catalogue/items/export-csv');
    return res?.data?.csv ?? res?.csv ?? res;
  },

  async provisionRetailSetup(payload) {
    const res = await api.post('/business/catalogue/setup/retail', payload);
    return res?.data ?? res;
  },

  // --- Suppliers Master ---
  async getSuppliers(params = {}) {
    const res = await api.get('/business/inventory/suppliers', { params });
    return res?.data ?? res ?? [];
  },

  async createSupplier(payload) {
    const res = await api.post('/business/inventory/suppliers', payload);
    return res?.data ?? res;
  },

  async getSupplier(supplierId) {
    const res = await api.get(`/business/inventory/suppliers/${supplierId}`);
    return res?.data ?? res;
  },

  async updateSupplier(supplierId, payload) {
    const res = await api.put(`/business/inventory/suppliers/${supplierId}`, payload);
    return res?.data ?? res;
  },

  async deleteSupplier(supplierId) {
    const res = await api.delete(`/business/inventory/suppliers/${supplierId}`);
    return res?.data ?? res;
  },

  async recordSupplierPayment(supplierId, payload) {
    const res = await api.post(`/business/inventory/suppliers/${supplierId}/payments`, payload);
    return res?.data ?? res;
  },

  async getSupplierPayments(supplierId) {
    const res = await api.get(`/business/inventory/suppliers/${supplierId}/payments`);
    return res?.data ?? res ?? [];
  },

  // --- Purchase Orders ---
  async getPurchaseOrders(params = {}) {
    const res = await api.get('/business/inventory/purchase-orders', { params });
    return res?.data ?? res ?? [];
  },

  async createPurchaseOrder(payload) {
    const res = await api.post('/business/inventory/purchase-orders', payload);
    return res?.data ?? res;
  },

  async getPurchaseOrder(orderId) {
    const res = await api.get(`/business/inventory/purchase-orders/${orderId}`);
    return res?.data ?? res;
  },

  async updatePurchaseOrderStatus(orderId, status) {
    const res = await api.put(`/business/inventory/purchase-orders/${orderId}/status`, { status });
    return res?.data ?? res;
  },

  // --- Goods Receipts (GRN) ---
  async getGoodsReceipts(params = {}) {
    const res = await api.get('/business/inventory/goods-receipts', { params });
    return res?.data ?? res ?? [];
  },

  async createGoodsReceipt(payload) {
    const res = await api.post('/business/inventory/goods-receipts', payload);
    return res?.data ?? res;
  },

  // --- Batches & Expiry ---
  async getStockBatches() {
    const res = await api.get('/business/inventory/batches');
    return res?.data ?? res ?? [];
  },

  async quarantineBatch(batchId) {
    const res = await api.post(`/business/inventory/batches/${batchId}/quarantine`);
    return res?.data ?? res;
  },

  async rtvBatch(batchId, payload) {
    const res = await api.post(`/business/inventory/batches/${batchId}/rtv`, payload);
    return res?.data ?? res;
  },

  // --- Stock Ledger & Adjustments ---
  async adjustStock(payload, idempotencyKey = createSecureId()) {
    const res = await api.post('/business/catalogue/stock/adjust', payload, {
      headers: { 'Idempotency-Key': idempotencyKey },
    });
    return res?.data ?? res;
  },

  async receiveStock(payload, idempotencyKey = createSecureId()) {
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

  async finalizeSale(payload, idempotencyKey = createSecureId()) {
    const res = await api.post('/business/sales/finalize', payload, {
      headers: { 'Idempotency-Key': idempotencyKey },
    });
    return res?.data ?? res;
  },

  async voidInvoice(documentId, reason, idempotencyKey = createSecureId()) {
    const res = await api.post(`/business/sales/${documentId}/void`, { reason }, {
      headers: { 'Idempotency-Key': idempotencyKey },
    });
    return res?.data ?? res;
  },

  async createCreditNote(documentId, payload, idempotencyKey = createSecureId()) {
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

export default billingApi;
