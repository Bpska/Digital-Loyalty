/**
 * Centralized Kirana Supplier Service
 * Single Source of Truth for:
 * - Suppliers Directory (All Suppliers)
 * - Supplier Contact, GSTIN, and Business Information
 * - Supplier Purchases (Purchase Orders & Invoices)
 * - Supplier Payments & Remittances
 * - Real-Time Outstanding Balance & Financial Ledgers
 * - Supplier Status (Active / Inactive) & Safe Deletion Validation
 * - Integration with Products, Inventory, Stock In & Purchase Management
 */

// Safe Storage Helper for Browser / SSR / Node
const memoryStore = {};
const safeStorage = {
  getItem: (key) => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage.getItem(key);
      }
      if (typeof localStorage !== 'undefined') {
        return localStorage.getItem(key);
      }
    } catch {}
    return memoryStore[key] || null;
  },
  setItem: (key, val) => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, val);
      } else if (typeof localStorage !== 'undefined') {
        localStorage.setItem(key, val);
      }
    } catch {}
    memoryStore[key] = String(val);
  }
};

// Suppliers start empty (no dummy suppliers)
export const INITIAL_SUPPLIERS = [];

// Initial Connected Purchase Transactions across Suppliers
export const INITIAL_SUPPLIER_PURCHASES = [];

// Initial Connected Payment History Records
export const INITIAL_SUPPLIER_PAYMENTS = [];

// Legacy dummy IDs to purge
export const DUMMY_SUPPLIER_IDS = [
  'sup-1001', 'sup-1002', 'sup-1003', 'sup-1004', 'sup-1005',
  'sup-1006', 'sup-1007', 'sup-1008', 'sup-1009', 'sup-1010'
];

export const DUMMY_PURCHASE_IDS = [
  'po-1001', 'po-1002', 'po-1003', 'po-1004', 'po-1005',
  'po-1006', 'po-1007', 'po-1008', 'po-1009'
];

export const DUMMY_PAYMENT_IDS = [
  'spay-1001', 'spay-1002', 'spay-1003', 'spay-1004', 'spay-1005',
  'spay-1006', 'spay-1007', 'spay-1008', 'spay-1009'
];

// Immediate purge on script load
if (typeof window !== 'undefined') {
  try {
    const rawSup = safeStorage.getItem('klyro_kirana_suppliers');
    if (rawSup) {
      const parsed = JSON.parse(rawSup);
      if (Array.isArray(parsed)) {
        const cleaned = parsed.filter((s) => !DUMMY_SUPPLIER_IDS.includes(s.id) && !DUMMY_SUPPLIER_IDS.includes(s.code));
        safeStorage.setItem('klyro_kirana_suppliers', JSON.stringify(cleaned));
      }
    }
    const rawPo = safeStorage.getItem('klyro_kirana_supplier_purchases');
    if (rawPo) {
      const parsedPo = JSON.parse(rawPo);
      if (Array.isArray(parsedPo)) {
        const cleanedPo = parsedPo.filter((p) => !DUMMY_PURCHASE_IDS.includes(p.id) && !DUMMY_SUPPLIER_IDS.includes(p.supplierId));
        safeStorage.setItem('klyro_kirana_supplier_purchases', JSON.stringify(cleanedPo));
      }
    }
    const rawPay = safeStorage.getItem('klyro_kirana_supplier_payments');
    if (rawPay) {
      const parsedPay = JSON.parse(rawPay);
      if (Array.isArray(parsedPay)) {
        const cleanedPay = parsedPay.filter((py) => !DUMMY_PAYMENT_IDS.includes(py.id) && !DUMMY_SUPPLIER_IDS.includes(py.supplierId));
        safeStorage.setItem('klyro_kirana_supplier_payments', JSON.stringify(cleanedPay));
      }
    }
  } catch {}
}

export const kiranaSupplierService = {
  // ── 1. SUPPLIERS DIRECTORY ──
  getSuppliers: () => {
    try {
      const saved = safeStorage.getItem('klyro_kirana_suppliers');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const cleaned = parsed.filter((s) => !DUMMY_SUPPLIER_IDS.includes(s.id) && !DUMMY_SUPPLIER_IDS.includes(s.code));
          if (cleaned.length !== parsed.length) {
            safeStorage.setItem('klyro_kirana_suppliers', JSON.stringify(cleaned));
          }
          return cleaned;
        }
      }
    } catch {}
    safeStorage.setItem('klyro_kirana_suppliers', JSON.stringify([]));
    return [];
  },

  getSupplierById: (supplierId) => {
    const list = kiranaSupplierService.getSuppliers();
    return list.find((s) => s.id === supplierId || String(s.code).toLowerCase() === String(supplierId).toLowerCase()) || null;
  },

  getSuppliersWithFinancials: () => {
    const suppliers = kiranaSupplierService.getSuppliers();
    const purchases = kiranaSupplierService.getPurchases();
    const payments = kiranaSupplierService.getPayments();

    return suppliers.map((sup) => {
      const supPurchases = purchases.filter((p) => p.supplierId === sup.id || p.supplierName?.toLowerCase() === sup.name.toLowerCase());
      const supPayments = payments.filter((py) => py.status !== 'REVERSED' && (py.supplierId === sup.id || py.supplierName?.toLowerCase() === sup.name.toLowerCase()));

      const totalPurchases = supPurchases.reduce((sum, p) => sum + (Number(p.totalAmount) || 0), 0);
      const totalPaid = supPayments.reduce((sum, py) => sum + (Number(py.amount) || 0), 0);
      const openingBalance = Number(sup.openingBalance) || 0;
      const isAdvance = sup.openingBalanceType === 'ADVANCE';
      
      // Outstanding Balance = Opening Balance (+ if Payable, - if Advance) + Total Purchases - Total Paid
      const netOpening = isAdvance ? -openingBalance : openingBalance;
      const rawBalance = netOpening + totalPurchases - totalPaid;
      const outstandingBalance = Math.max(0, rawBalance);
      const remainingAdvance = rawBalance < 0 ? Math.abs(rawBalance) : (isAdvance && openingBalance > (totalPurchases - totalPaid) ? openingBalance - Math.max(0, totalPurchases - totalPaid) : 0);

      // Last purchase & payment dates
      const lastPurchase = [...supPurchases].sort((a, b) => new Date(b.purchaseDate || b.createdAt) - new Date(a.purchaseDate || a.createdAt))[0];
      const lastPayment = [...supPayments].sort((a, b) => new Date(b.paymentDate || b.createdAt) - new Date(a.paymentDate || a.createdAt))[0];

      return {
        ...sup,
        totalPurchases,
        totalPaid,
        outstandingBalance,
        remainingAdvance,
        isAdvance,
        purchaseCount: supPurchases.length,
        paymentCount: supPayments.length,
        lastPurchaseDate: lastPurchase ? lastPurchase.purchaseDate : null,
        lastPaymentDate: lastPayment ? lastPayment.paymentDate : null
      };
    });
  },

  // ── 2. CREATE SUPPLIER ──
  createSupplier: (payload) => {
    const list = kiranaSupplierService.getSuppliers();
    
    // Validation: Check duplicate by mobile or GSTIN
    const cleanMobile = String(payload.mobileNumber || '').replace(/[^0-9]/g, '');
    const cleanGstin = String(payload.gstin || '').trim().toUpperCase();

    const existingMobile = list.find((s) => String(s.mobileNumber).replace(/[^0-9]/g, '') === cleanMobile);
    if (existingMobile) {
      throw new Error(`A supplier with mobile number ${payload.mobileNumber} is already registered (${existingMobile.name}).`);
    }

    if (cleanGstin) {
      const existingGst = list.find((s) => s.gstin && s.gstin.trim().toUpperCase() === cleanGstin);
      if (existingGst) {
        throw new Error(`A supplier with GSTIN ${cleanGstin} is already registered (${existingGst.name}).`);
      }
    }

    const nextNumber = Date.now().toString().slice(-5);
    const newSupplier = {
      id: payload.id || `sup-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      code: payload.code || `SUP-${nextNumber}`,
      name: payload.name.trim(),
      businessName: (payload.businessName || payload.name).trim(),
      mobileNumber: cleanMobile,
      email: (payload.email || '').trim().toLowerCase(),
      address: payload.address.trim(),
      gstin: cleanGstin || 'N/A',
      openingBalance: Math.max(0, Number(payload.openingBalance) || 0),
      openingBalanceType: payload.openingBalanceType === 'ADVANCE' ? 'ADVANCE' : 'PAYABLE',
      status: payload.status || 'ACTIVE',
      category: payload.category || 'Grocery & Staples',
      notes: (payload.notes || '').trim(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const updated = [newSupplier, ...list];
    safeStorage.setItem('klyro_kirana_suppliers', JSON.stringify(updated));

    // Dispatch global events for instant reactive UI updates
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('kirana_suppliers_changed'));
      window.dispatchEvent(new Event('storage'));
    }

    return newSupplier;
  },

  // ── 3. UPDATE SUPPLIER ──
  updateSupplier: (id, updates) => {
    const list = kiranaSupplierService.getSuppliers();
    const existingIndex = list.findIndex((s) => s.id === id || s.code === id);
    if (existingIndex === -1) {
      throw new Error('Supplier not found.');
    }

    const current = list[existingIndex];
    const cleanMobile = updates.mobileNumber !== undefined ? String(updates.mobileNumber).replace(/[^0-9]/g, '') : current.mobileNumber;
    const cleanGstin = updates.gstin !== undefined ? String(updates.gstin).trim().toUpperCase() : current.gstin;

    // Check duplicate mobile for other suppliers
    if (cleanMobile && cleanMobile !== current.mobileNumber) {
      const duplicateMobile = list.find((s) => s.id !== id && String(s.mobileNumber).replace(/[^0-9]/g, '') === cleanMobile);
      if (duplicateMobile) {
        throw new Error(`Mobile number ${cleanMobile} is already used by another supplier (${duplicateMobile.name}).`);
      }
    }

    // Check duplicate GSTIN for other suppliers
    if (cleanGstin && cleanGstin !== 'N/A' && cleanGstin !== current.gstin) {
      const duplicateGstin = list.find((s) => s.id !== id && s.gstin && s.gstin.trim().toUpperCase() === cleanGstin);
      if (duplicateGstin) {
        throw new Error(`GSTIN ${cleanGstin} is already registered under ${duplicateGstin.name}.`);
      }
    }

    const updatedSupplier = {
      ...current,
      ...updates,
      mobileNumber: cleanMobile,
      gstin: cleanGstin || 'N/A',
      updatedAt: new Date().toISOString()
    };

    list[existingIndex] = updatedSupplier;
    safeStorage.setItem('klyro_kirana_suppliers', JSON.stringify(list));

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('kirana_suppliers_changed'));
      window.dispatchEvent(new Event('storage'));
    }

    return updatedSupplier;
  },

  // ── 4. TOGGLE STATUS (ACTIVE / INACTIVE) ──
  toggleSupplierStatus: (id) => {
    const list = kiranaSupplierService.getSuppliers();
    const supplier = list.find((s) => s.id === id || s.code === id);
    if (!supplier) throw new Error('Supplier not found.');

    const nextStatus = supplier.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    return kiranaSupplierService.updateSupplier(supplier.id, { status: nextStatus });
  },

  // ── 5. DELETE SUPPLIER (SAFE VALIDATION) ──
  deleteSupplier: (id) => {
    const list = kiranaSupplierService.getSuppliers();
    const supplier = list.find((s) => s.id === id || s.code === id);
    if (!supplier) throw new Error('Supplier not found.');

    const purchases = kiranaSupplierService.getPurchasesBySupplier(supplier.id);
    const payments = kiranaSupplierService.getPaymentsBySupplier(supplier.id);

    // Rule: If transactions exist, prevent permanent deletion to protect financial audit integrity
    if (purchases.length > 0 || payments.length > 0) {
      return {
        success: false,
        blocked: true,
        reason: `Supplier "${supplier.name}" has ${purchases.length} recorded purchases and ${payments.length} payment records. To preserve accounting records and GST audits, this supplier cannot be permanently deleted. You can deactivate them instead.`,
        supplier
      };
    }

    const filtered = list.filter((s) => s.id !== supplier.id);
    safeStorage.setItem('klyro_kirana_suppliers', JSON.stringify(filtered));

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('kirana_suppliers_changed'));
      window.dispatchEvent(new Event('storage'));
    }

    return {
      success: true,
      blocked: false,
      message: `Supplier "${supplier.name}" deleted successfully.`
    };
  },

  // ── 6. PURCHASES (PURCHASE ORDERS & STOCK-IN) ──
  getPurchases: () => {
    let list = [];
    try {
      const saved = safeStorage.getItem('klyro_kirana_supplier_purchases');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          list = parsed.filter((p) => !DUMMY_PURCHASE_IDS.includes(p.id) && !DUMMY_SUPPLIER_IDS.includes(p.supplierId));
          if (list.length !== parsed.length) {
            safeStorage.setItem('klyro_kirana_supplier_purchases', JSON.stringify(list));
          }
        }
      } else {
        list = INITIAL_SUPPLIER_PURCHASES;
      }
    } catch {
      list = INITIAL_SUPPLIER_PURCHASES;
    }

    // Ensure all purchases have normalized items array, receivingStatus, and correct calculations
    return list.map((p, idx) => {
      const totalAmount = Number(p.totalAmount) || 0;
      const paidAmount = Number(p.paidAmount) || 0;
      const remainingAmount = Math.max(0, totalAmount - paidAmount);
      const paymentStatus = paidAmount >= totalAmount && totalAmount > 0 ? 'PAID' : paidAmount > 0 ? 'PARTIAL' : 'UNPAID';
      const receivingStatus = p.receivingStatus || 'RECEIVED';

      let items = p.items;
      if (!Array.isArray(items) || items.length === 0) {
        items = [
          {
            id: `poi-${p.id || idx}-1`,
            productId: p.productId || `prod-${idx + 1}`,
            productName: p.itemsDescription?.split('(')[0]?.trim() || p.itemsDescription || 'Kirana Product',
            category: p.category || 'Grocery & Staples',
            quantity: p.itemsCount || 1,
            unit: 'units',
            purchasePrice: totalAmount / (p.itemsCount || 1),
            totalAmount: totalAmount
          }
        ];
      }

      const defaultDueDate =
        p.dueDate ||
        (p.purchaseDate
          ? new Date(new Date(p.purchaseDate).getTime() + 15 * 86400000).toISOString().split('T')[0]
          : null);

      return {
        ...p,
        totalAmount,
        paidAmount,
        remainingAmount,
        paymentStatus,
        receivingStatus,
        dueDate: defaultDueDate,
        items,
        itemsCount: items.length || p.itemsCount || 1
      };
    });
  },

  getPurchaseById: (id) => {
    const list = kiranaSupplierService.getPurchases();
    return list.find((p) => p.id === id || p.invoiceNumber === id) || null;
  },

  getPurchasesBySupplier: (supplierId) => {
    const purchases = kiranaSupplierService.getPurchases();
    const supplier = kiranaSupplierService.getSupplierById(supplierId);
    return purchases.filter(
      (p) => p.supplierId === supplierId || (supplier && p.supplierName?.toLowerCase() === supplier.name.toLowerCase())
    );
  },

  getPurchaseSummary: () => {
    const list = kiranaSupplierService.getPurchases();
    const totalPurchases = list.length;
    const totalPurchaseAmount = list.reduce((sum, p) => sum + (Number(p.totalAmount) || 0), 0);
    const totalPaid = list.reduce((sum, p) => sum + (Number(p.paidAmount) || 0), 0);
    const remainingAmount = Math.max(0, totalPurchaseAmount - totalPaid);

    const paidPurchases = list.filter((p) => p.paymentStatus === 'PAID').length;
    const partialPurchases = list.filter((p) => p.paymentStatus === 'PARTIAL').length;
    const unpaidPurchases = list.filter((p) => p.paymentStatus === 'UNPAID').length;
    const receivedPurchases = list.filter((p) => p.receivingStatus === 'RECEIVED').length;
    const pendingPurchases = list.filter((p) => p.receivingStatus === 'PENDING').length;

    return {
      totalPurchases,
      totalPurchaseAmount,
      totalPaid,
      remainingAmount,
      paidPurchases,
      partialPurchases,
      unpaidPurchases,
      receivedPurchases,
      pendingPurchases
    };
  },

  // ── 6b. OUTSTANDING & OVERDUE ANALYTICS ──
  getOutstandingSummary: () => {
    const suppliers = kiranaSupplierService.getSuppliersWithFinancials();
    const purchases = kiranaSupplierService.getPurchases();
    const todayStr = new Date().toISOString().split('T')[0];

    // 1. Total Outstanding: sum of positive outstanding balances across suppliers
    const totalOutstanding = suppliers.reduce((sum, s) => sum + Math.max(0, s.outstandingBalance || 0), 0);

    // 2. Pending Invoices: unpaid and partially paid purchase invoices
    const pendingInvoices = purchases.filter(
      (p) =>
        (Number(p.remainingAmount) || (Number(p.totalAmount || 0) - Number(p.paidAmount || 0))) > 0 &&
        p.status !== 'CANCELLED'
    );
    const pendingInvoicesCount = pendingInvoices.length;

    // 3. Overdue Invoices & Amount: invoices whose due dates have passed and remaining > 0
    const overdueInvoices = pendingInvoices.filter((p) => {
      if (!p.dueDate) return false;
      return p.dueDate < todayStr;
    });
    const overdueAmount = overdueInvoices.reduce((sum, p) => {
      const rem = Number(p.remainingAmount) || (Number(p.totalAmount || 0) - Number(p.paidAmount || 0));
      return sum + Math.max(0, rem);
    }, 0);

    // 4. Suppliers with Outstanding: count of suppliers with positive outstanding balance
    const suppliersWithOutstandingCount = suppliers.filter((s) => s.outstandingBalance > 0).length;

    return {
      totalOutstanding,
      pendingInvoicesCount,
      overdueAmount,
      suppliersWithOutstandingCount,
      overdueInvoicesCount: overdueInvoices.length
    };
  },

  updatePurchaseDueDate: (purchaseId, dueDate) => {
    return kiranaSupplierService.updatePurchase(purchaseId, { dueDate });
  },

  recordPurchase: (purchaseData) => {
    const purchases = kiranaSupplierService.getPurchases();
    const supplier = kiranaSupplierService.getSupplierById(purchaseData.supplierId);
    if (!supplier) {
      throw new Error('Please select a valid supplier from the registered suppliers list.');
    }
    if (supplier.status === 'INACTIVE') {
      throw new Error(`Supplier "${supplier.name}" is inactive. Cannot record new purchases.`);
    }

    // Check duplicate invoice number for the same supplier
    const cleanInvoice = (purchaseData.invoiceNumber || '').trim().toUpperCase();
    if (cleanInvoice) {
      const existingInv = purchases.find(
        (p) => p.supplierId === supplier.id && (p.invoiceNumber || '').trim().toUpperCase() === cleanInvoice
      );
      if (existingInv) {
        throw new Error(`Invoice number "${purchaseData.invoiceNumber}" already exists for supplier "${supplier.name}".`);
      }
    }

    const items = Array.isArray(purchaseData.items) && purchaseData.items.length > 0
      ? purchaseData.items
      : [
          {
            id: `poi-${Date.now()}-1`,
            productId: purchaseData.productId || 'prod-custom',
            productName: purchaseData.itemsDescription || 'Assorted Kirana Products',
            category: purchaseData.category || 'Grocery & Staples',
            quantity: Number(purchaseData.quantity) || 1,
            unit: purchaseData.unit || 'pcs',
            purchasePrice: Number(purchaseData.purchasePrice) || Number(purchaseData.totalAmount) || 0,
            totalAmount: Number(purchaseData.totalAmount) || 0
          }
        ];

    const computedTotal = items.reduce(
      (sum, it) => sum + (Number(it.quantity || 0) * Number(it.purchasePrice || 0)),
      0
    );
    const amount = Number(purchaseData.totalAmount) > 0 ? Number(purchaseData.totalAmount) : computedTotal;
    const paid = Math.max(0, Number(purchaseData.paidAmount) || 0);

    let paymentStatus = 'UNPAID';
    if (paid >= amount && amount > 0) paymentStatus = 'PAID';
    else if (paid > 0) paymentStatus = 'PARTIAL';

    const receivingStatus = purchaseData.receivingStatus === 'PENDING' ? 'PENDING' : 'RECEIVED';
    const newPurchaseId = purchaseData.id || `po-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const invoiceNum = cleanInvoice || `INV-${supplier.name.slice(0, 3).toUpperCase()}-${Date.now().toString().slice(-6)}`;

    const itemsDesc = items
      .map((it) => `${it.productName} (${it.quantity} ${it.unit || it.itemSize || 'units'} @ ₹${it.purchasePrice})`)
      .join(', ');

    const newPurchase = {
      id: newPurchaseId,
      invoiceNumber: invoiceNum,
      supplierId: supplier.id,
      supplierName: supplier.name,
      supplierBusiness: supplier.businessName || supplier.name,
      supplierMobile: supplier.mobileNumber,
      purchaseDate: purchaseData.purchaseDate || new Date().toISOString().split('T')[0],
      dueDate:
        purchaseData.dueDate ||
        new Date(new Date(purchaseData.purchaseDate || Date.now()).getTime() + 15 * 86400000)
          .toISOString()
          .split('T')[0],
      totalAmount: amount,
      paidAmount: paid,
      remainingAmount: Math.max(0, amount - paid),
      paymentStatus,
      receivingStatus,
      itemsCount: items.length,
      itemsDescription: itemsDesc,
      items,
      categoriesSnapshot: purchaseData.categories || [],
      paymentMethod: purchaseData.paymentMethod || 'UPI',
      settledDate: paid >= amount ? (purchaseData.purchaseDate || new Date().toISOString().split('T')[0]) : null,
      notes: (purchaseData.notes || '').trim(),
      createdAt: new Date().toISOString()
    };

    const updatedPurchases = [newPurchase, ...purchases];
    safeStorage.setItem('klyro_kirana_supplier_purchases', JSON.stringify(updatedPurchases));

    // If an initial payment was made during purchase, record the payment record automatically in payments ledger
    if (paid > 0) {
      const payments = kiranaSupplierService.getPayments();
      const initialPayment = {
        id: `spay-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        supplierId: newPurchase.supplierId,
        supplierName: newPurchase.supplierName,
        supplierBusiness: newPurchase.supplierBusiness,
        supplierMobile: newPurchase.supplierMobile,
        purchaseId: newPurchase.id,
        invoiceNumber: newPurchase.invoiceNumber,
        paymentDate: newPurchase.purchaseDate,
        amount: paid,
        paymentMethod: purchaseData.paymentMethod || 'UPI',
        transactionReference: purchaseData.transactionReference || (purchaseData.paymentMethod === 'CASH' ? 'CASH' : `TXN-PO-${Date.now().toString().slice(-6)}`),
        status: 'COMPLETED',
        notes: (purchaseData.notes || '').trim() ? `Initial payment: ${purchaseData.notes}` : `Initial payment for purchase bill ${newPurchase.invoiceNumber}`,
        createdAt: new Date().toISOString()
      };
      safeStorage.setItem('klyro_kirana_supplier_payments', JSON.stringify([initialPayment, ...payments]));
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('kirana_suppliers_changed'));
      window.dispatchEvent(new Event('kirana_purchases_changed'));
      window.dispatchEvent(new Event('storage'));
    }

    return newPurchase;
  },

  createPurchase: (purchaseData) => {
    return kiranaSupplierService.recordPurchase(purchaseData);
  },

  updatePurchase: (id, payload) => {
    const purchases = kiranaSupplierService.getPurchases();
    const index = purchases.findIndex((p) => p.id === id);
    if (index === -1) throw new Error('Purchase record not found.');

    const current = purchases[index];
    const items = payload.items && payload.items.length > 0 ? payload.items : current.items;
    const computedTotal = items.reduce(
      (sum, it) => sum + (Number(it.quantity || 0) * Number(it.purchasePrice || 0)),
      0
    );
    const totalAmount = payload.totalAmount !== undefined ? Number(payload.totalAmount) : computedTotal;
    const paidAmount = payload.paidAmount !== undefined ? Number(payload.paidAmount) : current.paidAmount;
    const remainingAmount = Math.max(0, totalAmount - paidAmount);

    let paymentStatus = 'UNPAID';
    if (paidAmount >= totalAmount && totalAmount > 0) paymentStatus = 'PAID';
    else if (paidAmount > 0) paymentStatus = 'PARTIAL';

    const itemsDesc = items
      .map((it) => `${it.productName} (${it.quantity} ${it.unit || 'units'} @ ₹${it.purchasePrice})`)
      .join(', ');

    const updated = {
      ...current,
      ...payload,
      items,
      itemsCount: items.length,
      itemsDescription: itemsDesc,
      totalAmount,
      paidAmount,
      remainingAmount,
      paymentStatus,
      updatedAt: new Date().toISOString()
    };

    purchases[index] = updated;
    safeStorage.setItem('klyro_kirana_supplier_purchases', JSON.stringify(purchases));

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('kirana_suppliers_changed'));
      window.dispatchEvent(new Event('kirana_purchases_changed'));
      window.dispatchEvent(new Event('storage'));
    }

    return updated;
  },

  recordPurchasePayment: (purchaseId, paymentPayload) => {
    const purchases = kiranaSupplierService.getPurchases();
    const purchase = purchases.find((p) => p.id === purchaseId);
    if (!purchase) throw new Error('Purchase transaction not found.');

    const amount = Number(paymentPayload.amount) || 0;
    if (amount <= 0) throw new Error('Payment amount must be greater than zero.');

    const remaining = Math.max(0, purchase.totalAmount - purchase.paidAmount);
    if (amount > remaining) {
      throw new Error(`Payment amount (₹${amount}) cannot exceed the remaining purchase balance (₹${remaining}).`);
    }

    // 1. Record in payments ledger
    const payment = kiranaSupplierService.recordPayment({
      supplierId: purchase.supplierId,
      supplierName: purchase.supplierName,
      purchaseId: purchase.id,
      invoiceNumber: purchase.invoiceNumber,
      paymentDate: paymentPayload.paymentDate || new Date().toISOString().split('T')[0],
      amount,
      paymentMethod: paymentPayload.paymentMethod || 'UPI',
      transactionReference: paymentPayload.transactionReference || `TXN-PO-${purchase.id}-${Date.now().toString().slice(-4)}`,
      notes: paymentPayload.notes || `Installment payment for purchase ${purchase.invoiceNumber}`
    });

    // 2. Update purchase record's paid amount & paymentStatus
    const newPaid = purchase.paidAmount + amount;
    const newRemaining = Math.max(0, purchase.totalAmount - newPaid);
    const newStatus = newPaid >= purchase.totalAmount ? 'PAID' : 'PARTIAL';

    const updatedPurchase = kiranaSupplierService.updatePurchase(purchase.id, {
      paidAmount: newPaid,
      remainingAmount: newRemaining,
      paymentStatus: newStatus,
      settledDate: newStatus === 'PAID' ? (paymentPayload.paymentDate || new Date().toISOString().split('T')[0]) : (purchase.settledDate || null),
      lastPaymentDate: paymentPayload.paymentDate || new Date().toISOString().split('T')[0]
    });

    return { payment, purchase: updatedPurchase };
  },

  receivePurchaseStock: (purchaseId) => {
    const purchase = kiranaSupplierService.getPurchaseById(purchaseId);
    if (!purchase) throw new Error('Purchase record not found.');
    if (purchase.receivingStatus === 'RECEIVED') {
      return purchase; // Already received
    }

    const updated = kiranaSupplierService.updatePurchase(purchaseId, {
      receivingStatus: 'RECEIVED',
      receivedAt: new Date().toISOString()
    });

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('kirana_purchase_received', { detail: updated }));
    }

    return updated;
  },

  deletePurchase: (purchaseId) => {
    const purchases = kiranaSupplierService.getPurchases();
    const purchase = purchases.find((p) => p.id === purchaseId);
    if (!purchase) throw new Error('Purchase record not found.');

    const filtered = purchases.filter((p) => p.id !== purchaseId);
    safeStorage.setItem('klyro_kirana_supplier_purchases', JSON.stringify(filtered));

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('kirana_suppliers_changed'));
      window.dispatchEvent(new Event('kirana_purchases_changed'));
      window.dispatchEvent(new Event('storage'));
    }

    return { success: true, message: `Purchase ${purchase.id} deleted.` };
  },

  // ── 7. PAYMENTS ──
  getPayments: () => {
    let list = [];
    try {
      const saved = safeStorage.getItem('klyro_kirana_supplier_payments');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          list = parsed.filter((py) => !DUMMY_PAYMENT_IDS.includes(py.id) && !DUMMY_SUPPLIER_IDS.includes(py.supplierId));
          if (list.length !== parsed.length) {
            safeStorage.setItem('klyro_kirana_supplier_payments', JSON.stringify(list));
          }
        }
      } else {
        list = INITIAL_SUPPLIER_PAYMENTS;
      }
    } catch {
      list = INITIAL_SUPPLIER_PAYMENTS;
    }

    return list.map((py) => ({
      ...py,
      amount: Number(py.amount) || 0,
      status: py.status || 'COMPLETED',
      paymentMethod: py.paymentMethod || 'UPI'
    }));
  },

  getPaymentById: (paymentId) => {
    const payments = kiranaSupplierService.getPayments();
    return payments.find((py) => py.id === paymentId) || null;
  },

  getPaymentsBySupplier: (supplierId) => {
    const payments = kiranaSupplierService.getPayments();
    const supplier = kiranaSupplierService.getSupplierById(supplierId);
    return payments.filter(
      (py) => py.supplierId === supplierId || (supplier && py.supplierName?.toLowerCase() === supplier.name.toLowerCase())
    );
  },

  getSupplierPaymentSummary: () => {
    const payments = kiranaSupplierService.getPayments();
    const validPayments = payments.filter((py) => py.status !== 'REVERSED');
    const totalPayments = validPayments.length;
    const totalAmountPaid = validPayments.reduce((sum, py) => sum + (Number(py.amount) || 0), 0);

    // Pending Amount across all suppliers
    const supplierSummary = kiranaSupplierService.getSupplierSummary();
    const pendingAmount = supplierSummary.totalOutstandingBalance;

    // Payments This Month
    const now = new Date();
    const curYear = now.getFullYear();
    const curMonth = now.getMonth();
    const paymentsThisMonth = validPayments
      .filter((py) => {
        if (!py.paymentDate) return false;
        const d = new Date(py.paymentDate);
        return d.getFullYear() === curYear && d.getMonth() === curMonth;
      })
      .reduce((sum, py) => sum + (Number(py.amount) || 0), 0);

    return {
      totalPayments,
      totalAmountPaid,
      pendingAmount,
      paymentsThisMonth
    };
  },

  recordPayment: (paymentData) => {
    const payments = kiranaSupplierService.getPayments();
    const supplier = kiranaSupplierService.getSupplierById(paymentData.supplierId);
    if (!supplier) {
      throw new Error('Please select a valid supplier.');
    }
    if (supplier.status === 'INACTIVE') {
      throw new Error(`Supplier "${supplier.name}" is inactive. Cannot record new payments.`);
    }

    const amount = Number(paymentData.amount) || 0;
    if (amount <= 0) {
      throw new Error('Payment amount must be greater than zero.');
    }

    // If payment is linked to a purchase invoice, validate and update invoice balance
    let linkedPurchase = null;
    if (paymentData.purchaseId) {
      const purchase = kiranaSupplierService.getPurchaseById(paymentData.purchaseId);
      if (!purchase) {
        throw new Error('Selected purchase invoice not found.');
      }
      if (purchase.supplierId !== supplier.id && purchase.supplierName?.toLowerCase() !== supplier.name.toLowerCase()) {
        throw new Error(`The selected invoice "${purchase.invoiceNumber}" does not belong to supplier "${supplier.name}".`);
      }
      const rem = Math.max(0, (Number(purchase.totalAmount) || 0) - (Number(purchase.paidAmount) || 0));
      if (amount > rem) {
        throw new Error(`Payment amount (₹${amount.toLocaleString('en-IN')}) cannot exceed remaining invoice balance (₹${rem.toLocaleString('en-IN')}).`);
      }

      linkedPurchase = purchase;

      // Update purchase invoice paidAmount, remainingAmount & paymentStatus
      const newPaid = (Number(purchase.paidAmount) || 0) + amount;
      const newRem = Math.max(0, (Number(purchase.totalAmount) || 0) - newPaid);
      const newStatus = newPaid >= (Number(purchase.totalAmount) || 0) ? 'PAID' : 'PARTIAL';

      kiranaSupplierService.updatePurchase(purchase.id, {
        paidAmount: newPaid,
        remainingAmount: newRem,
        paymentStatus: newStatus
      });
    }

    const newPayment = {
      id: `spay-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      paymentNumber: `PAY-${Date.now().toString().slice(-6)}`,
      supplierId: supplier.id,
      supplierName: supplier.name,
      supplierBusiness: supplier.businessName || supplier.name,
      supplierMobile: supplier.mobileNumber,
      purchaseId: linkedPurchase ? linkedPurchase.id : (paymentData.purchaseId || null),
      invoiceNumber: linkedPurchase ? linkedPurchase.invoiceNumber : (paymentData.invoiceNumber || null),
      paymentDate: paymentData.paymentDate || new Date().toISOString().split('T')[0],
      amount,
      paymentMethod: paymentData.paymentMethod || 'UPI',
      transactionReference: (paymentData.transactionReference || '').trim() || (paymentData.paymentMethod === 'CASH' ? 'CASH' : `TXN-${Date.now().toString().slice(-6)}`),
      status: 'COMPLETED',
      notes: (paymentData.notes || '').trim(),
      createdAt: new Date().toISOString()
    };

    const updatedPayments = [newPayment, ...payments];
    safeStorage.setItem('klyro_kirana_supplier_payments', JSON.stringify(updatedPayments));

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('kirana_suppliers_changed'));
      window.dispatchEvent(new Event('kirana_purchases_changed'));
      window.dispatchEvent(new Event('kirana_supplier_payments_changed'));
      window.dispatchEvent(new Event('storage'));
    }

    return newPayment;
  },

  reversePayment: (paymentId, reason = 'Reversed by store owner') => {
    const payments = kiranaSupplierService.getPayments();
    const index = payments.findIndex((py) => py.id === paymentId);
    if (index === -1) throw new Error('Payment record not found.');

    const payment = payments[index];
    if (payment.status === 'REVERSED') {
      throw new Error('This payment has already been reversed.');
    }

    const reversedPayment = {
      ...payment,
      status: 'REVERSED',
      reversedAt: new Date().toISOString(),
      reversalReason: reason
    };

    payments[index] = reversedPayment;
    safeStorage.setItem('klyro_kirana_supplier_payments', JSON.stringify(payments));

    // If linked to a purchase, reverse the paid amount on the purchase invoice
    if (payment.purchaseId) {
      try {
        const purchase = kiranaSupplierService.getPurchaseById(payment.purchaseId);
        if (purchase) {
          const revAmount = Number(payment.amount) || 0;
          const newPaid = Math.max(0, (Number(purchase.paidAmount) || 0) - revAmount);
          const newRem = Math.max(0, (Number(purchase.totalAmount) || 0) - newPaid);
          const newStatus =
            newPaid >= (Number(purchase.totalAmount) || 0) && newPaid > 0
              ? 'PAID'
              : newPaid > 0
              ? 'PARTIAL'
              : 'UNPAID';

          kiranaSupplierService.updatePurchase(purchase.id, {
            paidAmount: newPaid,
            remainingAmount: newRem,
            paymentStatus: newStatus
          });
        }
      } catch (err) {
        console.warn('Could not update purchase on payment reversal:', err);
      }
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('kirana_suppliers_changed'));
      window.dispatchEvent(new Event('kirana_purchases_changed'));
      window.dispatchEvent(new Event('kirana_supplier_payments_changed'));
      window.dispatchEvent(new Event('storage'));
    }

    return reversedPayment;
  },

  // ── 8. DYNAMIC SUMMARY CALCULATIONS (NO HARDCODING) ──
  getSupplierSummary: () => {
    const list = kiranaSupplierService.getSuppliersWithFinancials();

    const totalSuppliers = list.length;
    const activeSuppliers = list.filter((s) => s.status === 'ACTIVE').length;
    const inactiveSuppliers = list.filter((s) => s.status === 'INACTIVE').length;

    const totalPurchaseValue = list.reduce((sum, s) => sum + s.totalPurchases, 0);
    const totalPaid = list.reduce((sum, s) => sum + s.totalPaid, 0);
    const totalOutstandingBalance = list.reduce((sum, s) => sum + s.outstandingBalance, 0);
    const suppliersWithBalanceCount = list.filter((s) => s.outstandingBalance > 0).length;

    return {
      totalSuppliers,
      activeSuppliers,
      inactiveSuppliers,
      totalPurchaseValue,
      totalPaid,
      totalOutstandingBalance,
      suppliersWithBalanceCount
    };
  }
};

