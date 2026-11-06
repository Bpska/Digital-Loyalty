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
    return null;
  },
  setItem: (key, val) => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, val);
      } else if (typeof localStorage !== 'undefined') {
        localStorage.setItem(key, val);
      }
    } catch {}
  }
};

// 10 Initial FMCG Wholesalers & Mandi Suppliers for Kirana Store
export const INITIAL_SUPPLIERS = [
  {
    id: 'sup-1001',
    code: 'SUP-1001',
    name: 'ITC Foods Direct',
    businessName: 'ITC Limited - Foods & Staples Division',
    mobileNumber: '9820112345',
    email: 'orders.north@itcfoods.in',
    address: 'Plot 42, Udyog Vihar Phase 4, Gurugram, Haryana - 122015',
    gstin: '06AABCI1234F1Z8',
    openingBalance: 0,
    status: 'ACTIVE',
    category: 'Grocery & Staples',
    notes: 'Key FMCG distributor for Aashirvaad Atta, Sunfeast Biscuits, and Bingo Snacks. Weekly Tuesday deliveries.',
    createdAt: '2026-09-15T09:30:00.000Z',
    updatedAt: '2026-11-01T10:00:00.000Z'
  },
  {
    id: 'sup-1002',
    code: 'SUP-1002',
    name: 'Adani Wilmar Supply Co.',
    businessName: 'Adani Wilmar Edible Oils & Grains Ltd.',
    mobileNumber: '9879543210',
    email: 'supply.mandi@adaniwilmar.in',
    address: 'Fortune House, Near Navrangpura Railway Crossing, Ahmedabad, Gujarat - 380009',
    gstin: '24AAACA1234F1Z5',
    openingBalance: 1500,
    status: 'ACTIVE',
    category: 'Oil & Ghee',
    notes: 'Authorized wholesale distributor for Fortune Sunflower Oil, Mustard Oil, and Raag Gold Vanaspati.',
    createdAt: '2026-09-20T11:15:00.000Z',
    updatedAt: '2026-11-02T14:30:00.000Z'
  },
  {
    id: 'sup-1003',
    code: 'SUP-1003',
    name: 'Tata Consumer Products',
    businessName: 'Tata Consumer Products Wholesale Ltd.',
    mobileNumber: '9830098765',
    email: 'distributors@tataconsumer.com',
    address: '1 Bishop Lefroy Road, Kolkata, West Bengal - 700020',
    gstin: '19AAACT2702D1ZX',
    openingBalance: 0,
    status: 'ACTIVE',
    category: 'Grocery & Staples',
    notes: 'Primary supplier for Tata Salt, Tata Tea Premium, and Tata Sampann Dals & Pulses.',
    createdAt: '2026-09-22T10:00:00.000Z',
    updatedAt: '2026-11-03T16:20:00.000Z'
  },
  {
    id: 'sup-1004',
    code: 'SUP-1004',
    name: 'GCMMF Amul Agency',
    businessName: 'Gujarat Co-operative Milk Marketing Federation (Amul)',
    mobileNumber: '9825012398',
    email: 'amulagency@amul.coop',
    address: 'Amul Dairy Road, Anand, Gujarat - 388001',
    gstin: '24AAAAG0056N1ZQ',
    openingBalance: 0,
    status: 'ACTIVE',
    category: 'Dairy Products',
    notes: 'Daily cold chain dairy dispatch: Amul Butter, Cheese, Milk Pouches, and Paneer. 5:00 AM delivery slot.',
    createdAt: '2026-09-25T08:00:00.000Z',
    updatedAt: '2026-11-04T07:15:00.000Z'
  },
  {
    id: 'sup-1005',
    code: 'SUP-1005',
    name: 'Nestle India Distribution',
    businessName: 'Nestle India FMCG Hub & Logistics',
    mobileNumber: '9811234567',
    email: 'procure.fmcg@nestle.in',
    address: 'Nestle House, Jacaranda Marg, M-Block, DLF Phase II, Gurugram, Haryana - 122002',
    gstin: '07AAACN2033R1ZG',
    openingBalance: 2400,
    status: 'ACTIVE',
    category: 'Biscuits & Snacks',
    notes: 'Supplies Maggi 2-Minute Noodles, Nescafe Classic, KitKat, and Everyday Dairy Whitener.',
    createdAt: '2026-10-01T12:00:00.000Z',
    updatedAt: '2026-11-04T18:00:00.000Z'
  },
  {
    id: 'sup-1006',
    code: 'SUP-1006',
    name: 'Hindustan Unilever Ltd.',
    businessName: 'HUL Super Distribution Network',
    mobileNumber: '9820054321',
    email: 'fmcg.orders@hul.com',
    address: 'B.D. Sawant Marg, Chakala, Andheri East, Mumbai, Maharashtra - 400099',
    gstin: '27AAACH1111Q1Z2',
    openingBalance: 0,
    status: 'ACTIVE',
    category: 'Household Items',
    notes: 'National distributor for Surf Excel, Vim Bar, Rin, Lifebuoy, and Kissan Ketchup.',
    createdAt: '2026-10-02T14:40:00.000Z',
    updatedAt: '2026-11-05T09:25:00.000Z'
  },
  {
    id: 'sup-1007',
    code: 'SUP-1007',
    name: 'Reckitt Benckiser India',
    businessName: 'Reckitt Benckiser Hygiene Home Ltd.',
    mobileNumber: '9810987654',
    email: 'care.distributors@reckitt.com',
    address: 'DLF Cyber City, Tower C, DLF Phase 2, Gurugram, Haryana - 122008',
    gstin: '06AAACR1234K1ZY',
    openingBalance: 1250,
    status: 'ACTIVE',
    category: 'Personal Care',
    notes: 'Supplier for Dettol Soaps, Harpic Toilet Cleaner, Lizol Floor Cleaner, and Mortein.',
    createdAt: '2026-10-05T10:15:00.000Z',
    updatedAt: '2026-11-05T11:45:00.000Z'
  },
  {
    id: 'sup-1008',
    code: 'SUP-1008',
    name: 'KRBL Basmati Logistics',
    businessName: 'KRBL Limited Grain Wholesalers',
    mobileNumber: '9811456789',
    email: 'basmati.sales@krblindia.com',
    address: '5190, Lahori Gate, Naya Bazar, Old Delhi - 110006',
    gstin: '07AAACK0123E1ZP',
    openingBalance: 0,
    status: 'ACTIVE',
    category: 'Grocery & Staples',
    notes: 'Naya Bazar wholesale grain trader for India Gate Basmati Rice, Biryani Rice, and Dubar varieties.',
    createdAt: '2026-10-08T15:20:00.000Z',
    updatedAt: '2026-11-05T14:10:00.000Z'
  },
  {
    id: 'sup-1009',
    code: 'SUP-1009',
    name: 'Everest Spices Agency',
    businessName: 'S. Narendrakumar & Co. (Everest Spices)',
    mobileNumber: '9821123490',
    email: 'spices.agency@everestspices.com',
    address: 'Krushal Commercial Complex, Chembur West, Mumbai, Maharashtra - 400089',
    gstin: '27AAAFS2345M1ZN',
    openingBalance: 860,
    status: 'ACTIVE',
    category: 'Spices & Masala',
    notes: 'Direct distributor for Everest Garam Masala, Kitchen King, Pav Bhaji Masala, and Hing.',
    createdAt: '2026-10-10T11:00:00.000Z',
    updatedAt: '2026-11-05T15:30:00.000Z'
  },
  {
    id: 'sup-1010',
    code: 'SUP-1010',
    name: 'Heritage Dairy Supply',
    businessName: 'Heritage Foods Limited - Milk Hub',
    mobileNumber: '9848012345',
    email: 'fresh.dairy@heritagefoods.in',
    address: '6-3-541/C, Panjagutta, Hyderabad, Telangana - 500082',
    gstin: '36AAACH3456P1ZR',
    openingBalance: 0,
    status: 'INACTIVE',
    category: 'Dairy Products',
    notes: 'Secondary dairy distributor for Heritage Toned and Full Cream Milk pouches. Currently on hold.',
    createdAt: '2026-10-12T09:00:00.000Z',
    updatedAt: '2026-11-06T10:00:00.000Z'
  }
];

// Initial Connected Purchase Transactions across Suppliers
export const INITIAL_SUPPLIER_PURCHASES = [
  {
    id: 'po-1001',
    invoiceNumber: 'INV-ITC-8921',
    supplierId: 'sup-1001',
    supplierName: 'ITC Foods Direct',
    purchaseDate: '2026-10-15',
    totalAmount: 10750,
    paidAmount: 10750,
    paymentStatus: 'PAID',
    itemsCount: 1,
    itemsDescription: 'Aashirvaad Shudh Chakki Atta 5kg (50 bags @ ₹215)',
    notes: 'Full pallet delivered and verified at store dock.',
    createdAt: '2026-10-15T11:00:00.000Z'
  },
  {
    id: 'po-1002',
    invoiceNumber: 'INV-ADANI-4412',
    supplierId: 'sup-1002',
    supplierName: 'Adani Wilmar Supply Co.',
    purchaseDate: '2026-10-18',
    totalAmount: 6900,
    paidAmount: 5400,
    paymentStatus: 'PARTIAL',
    itemsCount: 1,
    itemsDescription: 'Fortune Sunlite Refined Sunflower Oil 1L (60 pouches @ ₹115)',
    notes: '₹1,500 pending on 30-day payment cycle.',
    createdAt: '2026-10-18T14:30:00.000Z'
  },
  {
    id: 'po-1003',
    invoiceNumber: 'INV-TATA-7729',
    supplierId: 'sup-1003',
    supplierName: 'Tata Consumer Products',
    purchaseDate: '2026-10-20',
    totalAmount: 4320,
    paidAmount: 4320,
    paymentStatus: 'PAID',
    itemsCount: 1,
    itemsDescription: 'Tata Salt 1kg (180 packets @ ₹24)',
    notes: 'Paid via instant UPI transfer on delivery.',
    createdAt: '2026-10-20T10:20:00.000Z'
  },
  {
    id: 'po-1004',
    invoiceNumber: 'INV-AMUL-3108',
    supplierId: 'sup-1004',
    supplierName: 'GCMMF Amul Agency',
    purchaseDate: '2026-10-24',
    totalAmount: 7200,
    paidAmount: 7200,
    paymentStatus: 'PAID',
    itemsCount: 1,
    itemsDescription: 'Amul Pasteurised Butter 500g (30 cartons @ ₹240)',
    notes: 'Cold chain checked at 4°C.',
    createdAt: '2026-10-24T06:30:00.000Z'
  },
  {
    id: 'po-1005',
    invoiceNumber: 'INV-NEST-9041',
    supplierId: 'sup-1005',
    supplierName: 'Nestle India Distribution',
    purchaseDate: '2026-10-28',
    totalAmount: 7200,
    paidAmount: 4800,
    paymentStatus: 'PARTIAL',
    itemsCount: 1,
    itemsDescription: 'Maggi 2-Minute Masala Noodles 280g (150 pkts @ ₹48)',
    notes: 'Partial payment made on delivery; ₹2,400 balance due.',
    createdAt: '2026-10-28T16:00:00.000Z'
  },
  {
    id: 'po-1006',
    invoiceNumber: 'INV-HUL-1192',
    supplierId: 'sup-1006',
    supplierName: 'Hindustan Unilever Ltd.',
    purchaseDate: '2026-10-30',
    totalAmount: 5120,
    paidAmount: 5120,
    paymentStatus: 'PAID',
    itemsCount: 1,
    itemsDescription: 'Surf Excel Easy Wash Detergent Powder 1kg (40 pkts @ ₹128)',
    notes: 'Settled in full via IMPS Net Banking.',
    createdAt: '2026-10-30T11:15:00.000Z'
  },
  {
    id: 'po-1007',
    invoiceNumber: 'INV-RECK-5501',
    supplierId: 'sup-1007',
    supplierName: 'Reckitt Benckiser India',
    purchaseDate: '2026-11-02',
    totalAmount: 3680,
    paidAmount: 2430,
    paymentStatus: 'PARTIAL',
    itemsCount: 1,
    itemsDescription: 'Dettol Original Bathing Soap 125g (80 bars @ ₹46)',
    notes: '₹1,250 balance due on upcoming credit cycle.',
    createdAt: '2026-11-02T13:40:00.000Z'
  },
  {
    id: 'po-1008',
    invoiceNumber: 'INV-KRBL-8802',
    supplierId: 'sup-1008',
    supplierName: 'KRBL Basmati Logistics',
    purchaseDate: '2026-11-03',
    totalAmount: 5600,
    paidAmount: 5600,
    paymentStatus: 'PAID',
    itemsCount: 1,
    itemsDescription: 'India Gate Basmati Rice Rozzana 1kg (70 pkts @ ₹80)',
    notes: 'Settled via Business UPI.',
    createdAt: '2026-11-03T15:00:00.000Z'
  },
  {
    id: 'po-1009',
    invoiceNumber: 'INV-EVE-3419',
    supplierId: 'sup-1009',
    supplierName: 'Everest Spices Agency',
    purchaseDate: '2026-11-04',
    totalAmount: 2880,
    paidAmount: 2020,
    paymentStatus: 'PARTIAL',
    itemsCount: 1,
    itemsDescription: 'Everest Garam Masala 100g (40 boxes @ ₹72)',
    notes: '₹860 due on 15-day credit memo.',
    createdAt: '2026-11-04T12:20:00.000Z'
  }
];

// Initial Connected Payment History Records
export const INITIAL_SUPPLIER_PAYMENTS = [
  {
    id: 'spay-1001',
    supplierId: 'sup-1001',
    supplierName: 'ITC Foods Direct',
    purchaseId: 'po-1001',
    invoiceNumber: 'INV-ITC-8921',
    paymentDate: '2026-10-15',
    amount: 10750,
    paymentMethod: 'NEFT',
    transactionReference: 'NEFT-HDFC-9912048',
    notes: 'Full invoice payment cleared.',
    createdAt: '2026-10-15T12:00:00.000Z'
  },
  {
    id: 'spay-1002',
    supplierId: 'sup-1002',
    supplierName: 'Adani Wilmar Supply Co.',
    purchaseId: 'po-1002',
    invoiceNumber: 'INV-ADANI-4412',
    paymentDate: '2026-10-18',
    amount: 5400,
    paymentMethod: 'UPI',
    transactionReference: 'UPI-AXIS-7740192',
    notes: 'Advance partial payment on unloading.',
    createdAt: '2026-10-18T15:00:00.000Z'
  },
  {
    id: 'spay-1003',
    supplierId: 'sup-1003',
    supplierName: 'Tata Consumer Products',
    purchaseId: 'po-1003',
    invoiceNumber: 'INV-TATA-7729',
    paymentDate: '2026-10-20',
    amount: 4320,
    paymentMethod: 'UPI',
    transactionReference: 'UPI-ICIC-8839102',
    notes: 'Direct QR UPI counter payment.',
    createdAt: '2026-10-20T11:00:00.000Z'
  },
  {
    id: 'spay-1004',
    supplierId: 'sup-1004',
    supplierName: 'GCMMF Amul Agency',
    purchaseId: 'po-1004',
    invoiceNumber: 'INV-AMUL-3108',
    paymentDate: '2026-10-24',
    amount: 7200,
    paymentMethod: 'CASH',
    transactionReference: 'CASH-RCPT-4401',
    notes: 'Morning cash payment handed to route delivery driver with signed receipt.',
    createdAt: '2026-10-24T06:45:00.000Z'
  },
  {
    id: 'spay-1005',
    supplierId: 'sup-1005',
    supplierName: 'Nestle India Distribution',
    purchaseId: 'po-1005',
    invoiceNumber: 'INV-NEST-9041',
    paymentDate: '2026-10-28',
    amount: 4800,
    paymentMethod: 'CHEQUE',
    transactionReference: 'CHQ-SBI-004519',
    notes: 'Cheque issued for ₹4,800. ₹2,400 balance on credit.',
    createdAt: '2026-10-28T16:30:00.000Z'
  },
  {
    id: 'spay-1006',
    supplierId: 'sup-1006',
    supplierName: 'Hindustan Unilever Ltd.',
    purchaseId: 'po-1006',
    invoiceNumber: 'INV-HUL-1192',
    paymentDate: '2026-10-30',
    amount: 5120,
    paymentMethod: 'NEFT',
    transactionReference: 'IMPS-SBI-3301928',
    notes: 'Settled in full via IMPS.',
    createdAt: '2026-10-30T11:30:00.000Z'
  },
  {
    id: 'spay-1007',
    supplierId: 'sup-1007',
    supplierName: 'Reckitt Benckiser India',
    purchaseId: 'po-1007',
    invoiceNumber: 'INV-RECK-5501',
    paymentDate: '2026-11-02',
    amount: 2430,
    paymentMethod: 'UPI',
    transactionReference: 'UPI-HDFC-1120491',
    notes: 'Partial settlement.',
    createdAt: '2026-11-02T14:00:00.000Z'
  },
  {
    id: 'spay-1008',
    supplierId: 'sup-1008',
    supplierName: 'KRBL Basmati Logistics',
    purchaseId: 'po-1008',
    invoiceNumber: 'INV-KRBL-8802',
    paymentDate: '2026-11-03',
    amount: 5600,
    paymentMethod: 'UPI',
    transactionReference: 'UPI-ICIC-9901827',
    notes: 'Full payment cleared via UPI.',
    createdAt: '2026-11-03T15:30:00.000Z'
  },
  {
    id: 'spay-1009',
    supplierId: 'sup-1009',
    supplierName: 'Everest Spices Agency',
    purchaseId: 'po-1009',
    invoiceNumber: 'INV-EVE-3419',
    paymentDate: '2026-11-04',
    amount: 2020,
    paymentMethod: 'CASH',
    transactionReference: 'CASH-SLIP-8812',
    notes: 'Partial cash settlement on stock receipt.',
    createdAt: '2026-11-04T12:45:00.000Z'
  }
];

export const kiranaSupplierService = {
  // ── 1. SUPPLIERS DIRECTORY ──
  getSuppliers: () => {
    try {
      const saved = safeStorage.getItem('klyro_kirana_suppliers');
      if (saved) return JSON.parse(saved);
    } catch {}
    safeStorage.setItem('klyro_kirana_suppliers', JSON.stringify(INITIAL_SUPPLIERS));
    return INITIAL_SUPPLIERS;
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
      const supPayments = payments.filter((py) => py.supplierId === sup.id || py.supplierName?.toLowerCase() === sup.name.toLowerCase());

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

    const nextNumber = 1000 + list.length + 1;
    const newSupplier = {
      id: `sup-${nextNumber}`,
      code: `SUP-${nextNumber}`,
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
    try {
      const saved = safeStorage.getItem('klyro_kirana_supplier_purchases');
      if (saved) return JSON.parse(saved);
    } catch {}
    safeStorage.setItem('klyro_kirana_supplier_purchases', JSON.stringify(INITIAL_SUPPLIER_PURCHASES));
    return INITIAL_SUPPLIER_PURCHASES;
  },

  getPurchasesBySupplier: (supplierId) => {
    const purchases = kiranaSupplierService.getPurchases();
    const supplier = kiranaSupplierService.getSupplierById(supplierId);
    return purchases.filter(
      (p) => p.supplierId === supplierId || (supplier && p.supplierName?.toLowerCase() === supplier.name.toLowerCase())
    );
  },

  recordPurchase: (purchaseData) => {
    const purchases = kiranaSupplierService.getPurchases();
    const supplier = kiranaSupplierService.getSupplierById(purchaseData.supplierId);

    const amount = Number(purchaseData.totalAmount) || 0;
    const paid = Number(purchaseData.paidAmount) || 0;
    let paymentStatus = 'UNPAID';
    if (paid >= amount) paymentStatus = 'PAID';
    else if (paid > 0) paymentStatus = 'PARTIAL';

    const newPurchase = {
      id: `po-${Date.now().toString().slice(-6)}`,
      invoiceNumber: purchaseData.invoiceNumber?.trim() || `INV-${Date.now().toString().slice(-4)}`,
      supplierId: supplier ? supplier.id : purchaseData.supplierId,
      supplierName: supplier ? supplier.name : (purchaseData.supplierName || 'General Mandi Supplier'),
      purchaseDate: purchaseData.purchaseDate || new Date().toISOString().split('T')[0],
      totalAmount: amount,
      paidAmount: paid,
      paymentStatus,
      itemsCount: purchaseData.itemsCount || 1,
      itemsDescription: purchaseData.itemsDescription || 'Stock replenishment products',
      notes: (purchaseData.notes || '').trim(),
      createdAt: new Date().toISOString()
    };

    const updatedPurchases = [newPurchase, ...purchases];
    safeStorage.setItem('klyro_kirana_supplier_purchases', JSON.stringify(updatedPurchases));

    // If an initial payment was made during purchase, record the payment record automatically
    if (paid > 0) {
      kiranaSupplierService.recordPayment({
        supplierId: newPurchase.supplierId,
        supplierName: newPurchase.supplierName,
        purchaseId: newPurchase.id,
        invoiceNumber: newPurchase.invoiceNumber,
        paymentDate: newPurchase.purchaseDate,
        amount: paid,
        paymentMethod: purchaseData.paymentMethod || 'UPI',
        transactionReference: purchaseData.transactionReference || `TXN-PO-${newPurchase.id}`,
        notes: `Payment for purchase invoice ${newPurchase.invoiceNumber}`
      });
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('kirana_suppliers_changed'));
      window.dispatchEvent(new Event('kirana_purchases_changed'));
      window.dispatchEvent(new Event('storage'));
    }

    return newPurchase;
  },

  // ── 7. PAYMENTS ──
  getPayments: () => {
    try {
      const saved = safeStorage.getItem('klyro_kirana_supplier_payments');
      if (saved) return JSON.parse(saved);
    } catch {}
    safeStorage.setItem('klyro_kirana_supplier_payments', JSON.stringify(INITIAL_SUPPLIER_PAYMENTS));
    return INITIAL_SUPPLIER_PAYMENTS;
  },

  getPaymentsBySupplier: (supplierId) => {
    const payments = kiranaSupplierService.getPayments();
    const supplier = kiranaSupplierService.getSupplierById(supplierId);
    return payments.filter(
      (py) => py.supplierId === supplierId || (supplier && py.supplierName?.toLowerCase() === supplier.name.toLowerCase())
    );
  },

  recordPayment: (paymentData) => {
    const payments = kiranaSupplierService.getPayments();
    const supplier = kiranaSupplierService.getSupplierById(paymentData.supplierId);

    const amount = Number(paymentData.amount) || 0;
    if (amount <= 0) {
      throw new Error('Payment amount must be greater than zero.');
    }

    const newPayment = {
      id: `spay-${Date.now().toString().slice(-6)}`,
      supplierId: supplier ? supplier.id : paymentData.supplierId,
      supplierName: supplier ? supplier.name : (paymentData.supplierName || 'Distributor'),
      purchaseId: paymentData.purchaseId || null,
      invoiceNumber: paymentData.invoiceNumber || null,
      paymentDate: paymentData.paymentDate || new Date().toISOString().split('T')[0],
      amount,
      paymentMethod: paymentData.paymentMethod || 'UPI',
      transactionReference: paymentData.transactionReference || `REF-${Date.now().toString().slice(-6)}`,
      notes: (paymentData.notes || '').trim(),
      createdAt: new Date().toISOString()
    };

    const updatedPayments = [newPayment, ...payments];
    safeStorage.setItem('klyro_kirana_supplier_payments', JSON.stringify(updatedPayments));

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('kirana_suppliers_changed'));
      window.dispatchEvent(new Event('kirana_supplier_payments_changed'));
      window.dispatchEvent(new Event('storage'));
    }

    return newPayment;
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

