
import { kiranaSupplierService } from './kiranaSupplierService';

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
/**
 * Centralized Kirana Inventory & Product Service
 * Single Source of Truth for:
 * - Products & Catalog
 * - Stock Balances & Real-Time Quantities
 * - Stock Out Management (Damaged, Expired, Missing, Internal Consumption, Supplier Returns)
 * - Stock Movement History (Audit Trail)
 * - Physical Stock Adjustments & Reconciliation
 * - Stock In (Purchases) & Goods Receipt
 * - Low Stock Alerts & Expiry Tracking
 * - Customer Sales Deductions (POS & Counter Billing sync)
 */

export const DEFAULT_FMCG_CATEGORIES = [
  { id: 'cat-1', name: 'Grocery & Staples', code: 'GROC', status: 'ACTIVE', exampleProducts: 'Wheat, Rice, Dal, Sugar, Salt', icon: '🌾' },
  { id: 'cat-2', name: 'Biscuits & Snacks', code: 'SNCK', status: 'ACTIVE', exampleProducts: 'Parle-G, Good Day, Maggi, Lays, Kurkure', icon: '🍪' },
  { id: 'cat-3', name: 'Dairy Products', code: 'DARY', status: 'ACTIVE', exampleProducts: 'Milk, Butter, Paneer, Curd, Cheese', icon: '🥛' },
  { id: 'cat-4', name: 'Oil & Ghee', code: 'OILS', status: 'ACTIVE', exampleProducts: 'Refined Oil, Mustard Oil, Desi Cow Ghee', icon: '🛢️' },
  { id: 'cat-5', name: 'Personal Care', code: 'PCAR', status: 'ACTIVE', exampleProducts: 'Soaps, Shampoos, Toothpaste, Creams', icon: '🧼' },
  { id: 'cat-6', name: 'Household Items', code: 'HOUS', status: 'ACTIVE', exampleProducts: 'Detergents, Cleaners, Floor wash, Bags', icon: '🧹' },
  { id: 'cat-7', name: 'Beverages', code: 'BEVG', status: 'ACTIVE', exampleProducts: 'Tea, Coffee, Juices, Cold drinks', icon: '🧃' },
  { id: 'cat-8', name: 'Spices & Masala', code: 'SPIC', status: 'ACTIVE', exampleProducts: 'Haldi, Mirch, Garam Masala, Hing', icon: '🌶️' },
  { id: 'cat-9', name: 'Stationery', code: 'STAT', status: 'ACTIVE', exampleProducts: 'Notebooks, Pens, Pencils, Adhesives', icon: '✏️' },
  { id: 'cat-10', name: 'Frozen Foods', code: 'FROZ', status: 'ACTIVE', exampleProducts: 'Frozen Peas, French Fries, Ice Creams', icon: '🧊' }
];

export const STOCK_OUT_REASONS = {
  DAMAGED: {
    code: 'DAMAGED',
    label: 'Damaged Items',
    movementType: 'DAMAGED_STOCK',
    badgeColor: 'rose',
    description: 'Broken bottles, torn packaging, container leakage during transit or shop handling'
  },
  EXPIRED: {
    code: 'EXPIRED',
    label: 'Expired Items',
    movementType: 'EXPIRED_STOCK',
    badgeColor: 'amber',
    description: 'Products that have reached or passed their expiration / best-before date'
  },
  MISSING: {
    code: 'MISSING',
    label: 'Missing / Lost Stock',
    movementType: 'MISSING_STOCK',
    badgeColor: 'orange',
    description: 'Discrepancy identified between system stock and physical count audit'
  },
  INTERNAL_CONSUMPTION: {
    code: 'INTERNAL_CONSUMPTION',
    label: 'Internal Consumption',
    movementType: 'INTERNAL_CONSUMPTION',
    badgeColor: 'blue',
    description: 'Products consumed for store operations, daily staff tea/refreshments, store sanitation'
  },
  SUPPLIER_RETURN: {
    code: 'SUPPLIER_RETURN',
    label: 'Supplier Return',
    movementType: 'SUPPLIER_RETURN',
    badgeColor: 'indigo',
    description: 'Products returned to FMCG distributor / wholesaler for credit note or replacement'
  },
  OTHER: {
    code: 'OTHER',
    label: 'Other Stock Removal',
    movementType: 'OTHER_STOCK_OUT',
    badgeColor: 'slate',
    description: 'Other non-sale inventory removal with documented explanation'
  }
};

export const INITIAL_PRODUCTS = [
  {
    id: 'item-1',
    name: 'Aashirvaad Shudh Chakki Atta 5kg',
    category: 'Grocery & Staples',
    subcategory: 'Wheat & Atta',
    brand: 'Aashirvaad',
    sku: 'SKU-GROC-101',
    barcode: '8901030383421',
    unitType: 'Bag',
    packSize: '5 kg',
    purchasePrice: 215,
    sellingPrice: 245,
    mrp: 270,
    stock: 45,
    minStock: 15,
    expiryDate: '2027-06-30',
    supplier: 'ITC Foods Direct',
    status: 'Active',
    description: '100% pure whole wheat flour processed with traditional stone-ground chakki. High in dietary fibre.',
    image: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=400&auto=format&fit=crop&q=80',
    createdAt: '2026-10-01T09:30:00.000Z',
    updatedAt: '2026-11-01T14:20:00.000Z'
  },
  {
    id: 'item-2',
    name: 'Fortune Sunlite Refined Sunflower Oil 1L',
    category: 'Oil & Ghee',
    subcategory: 'Sunflower Oil',
    brand: 'Fortune',
    sku: 'SKU-OILS-204',
    barcode: '8906007280014',
    unitType: 'Pouch',
    packSize: '1 L',
    purchasePrice: 125,
    sellingPrice: 145,
    mrp: 165,
    stock: 28,
    minStock: 10,
    expiryDate: '2027-04-15',
    supplier: 'Adani Wilmar Supply Co.',
    status: 'Active',
    description: 'Light and healthy refined sunflower oil enriched with Vitamins A and D. Zero cholesterol.',
    image: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=400&auto=format&fit=crop&q=80',
    createdAt: '2026-10-02T10:15:00.000Z',
    updatedAt: '2026-11-02T11:45:00.000Z'
  },
  {
    id: 'item-3',
    name: 'Tata Salt Vacuum Evaporated 1kg',
    category: 'Grocery & Staples',
    subcategory: 'Salt & Seasoning',
    brand: 'Tata Salt',
    sku: 'SKU-GROC-103',
    barcode: '8904043901005',
    unitType: 'Pkt',
    packSize: '1 kg',
    purchasePrice: 23,
    sellingPrice: 28,
    mrp: 30,
    stock: 120,
    minStock: 25,
    expiryDate: '2028-12-31',
    supplier: 'Tata Consumer Products',
    status: 'Active',
    description: 'Desh Ka Namak. Pure vacuum evaporated iodised crystal salt.',
    image: 'https://images.unsplash.com/photo-1518110925495-5fe2fda0442c?w=400&auto=format&fit=crop&q=80',
    createdAt: '2026-10-02T11:00:00.000Z',
    updatedAt: '2026-10-25T08:00:00.000Z'
  },
  {
    id: 'item-4',
    name: 'Amul Pasteurised Butter 500g',
    category: 'Dairy Products',
    subcategory: 'Butter & Spreads',
    brand: 'Amul',
    sku: 'SKU-DAIRY-301',
    barcode: '8901262010054',
    unitType: 'Box',
    packSize: '500 g',
    purchasePrice: 240,
    sellingPrice: 275,
    mrp: 285,
    stock: 15,
    minStock: 8,
    expiryDate: '2026-12-20',
    supplier: 'GCMMF Amul Agency',
    status: 'Active',
    description: 'Utterly Butterly Delicious pure pasteurised salted table butter.',
    image: 'https://images.unsplash.com/photo-1589985270826-4b7bb135bc9d?w=400&auto=format&fit=crop&q=80',
    createdAt: '2026-10-03T12:00:00.000Z',
    updatedAt: '2026-11-04T16:00:00.000Z'
  },
  {
    id: 'item-5',
    name: 'Maggi 2-Minute Masala Noodles 280g',
    category: 'Biscuits & Snacks',
    subcategory: 'Instant Noodles',
    brand: 'Maggi',
    sku: 'SKU-SNACK-402',
    barcode: '8901058852442',
    unitType: 'Pkt',
    packSize: '280 g (Pack of 4)',
    purchasePrice: 48,
    sellingPrice: 56,
    mrp: 60,
    stock: 5,
    minStock: 10,
    expiryDate: '2027-02-28',
    supplier: 'Nestle India Distribution',
    status: 'Active',
    description: 'India’s favourite instant noodles infused with authentic spices and goodness of iron.',
    image: 'https://images.unsplash.com/photo-1612927601601-6638404737ce?w=400&auto=format&fit=crop&q=80',
    createdAt: '2026-10-04T09:10:00.000Z',
    updatedAt: '2026-11-05T10:00:00.000Z'
  },
  {
    id: 'item-6',
    name: 'Surf Excel Easy Wash Detergent Powder 1kg',
    category: 'Household Items',
    subcategory: 'Detergent Powder & Bars',
    brand: 'Surf Excel',
    sku: 'SKU-HOUSE-501',
    barcode: '8901030004562',
    unitType: 'Pkt',
    packSize: '1 kg',
    purchasePrice: 120,
    sellingPrice: 140,
    mrp: 155,
    stock: 22,
    minStock: 10,
    expiryDate: '2028-08-30',
    supplier: 'Hindustan Unilever Ltd.',
    status: 'Active',
    description: 'Superior stain removal technology in 1 wash. Tough stain removal with gentle care.',
    image: 'https://images.unsplash.com/photo-1585421514738-01798e348b17?w=400&auto=format&fit=crop&q=80',
    createdAt: '2026-10-05T14:30:00.000Z',
    updatedAt: '2026-10-28T09:20:00.000Z'
  },
  {
    id: 'item-7',
    name: 'Dettol Original Bathing Soap 125g',
    category: 'Personal Care',
    subcategory: 'Bathing Soaps',
    brand: 'Dettol',
    sku: 'SKU-PCARE-601',
    barcode: '8901396112105',
    unitType: 'Bar',
    packSize: '125 g',
    purchasePrice: 46,
    sellingPrice: 55,
    mrp: 60,
    stock: 0,
    minStock: 15,
    expiryDate: '2028-05-30',
    supplier: 'Reckitt Benckiser India',
    status: 'Active',
    description: '100% better protection from illness causing germs. Trusted antibacterial bar soap.',
    image: 'https://images.unsplash.com/photo-1607006314181-799d08e5e665?w=400&auto=format&fit=crop&q=80',
    createdAt: '2026-10-06T16:00:00.000Z',
    updatedAt: '2026-11-03T18:00:00.000Z'
  },
  {
    id: 'item-8',
    name: 'India Gate Basmati Rice Rozzana 1kg',
    category: 'Grocery & Staples',
    subcategory: 'Basmati Rice',
    brand: 'India Gate',
    sku: 'SKU-GROC-108',
    barcode: '8901725181222',
    unitType: 'Pkt',
    packSize: '1 kg',
    purchasePrice: 78,
    sellingPrice: 95,
    mrp: 110,
    stock: 34,
    minStock: 10,
    expiryDate: '2027-11-30',
    supplier: 'KRBL Basmati Logistics',
    status: 'Active',
    description: 'Fluffy daily basmati rice with delightful aroma. Aged for perfect non-sticky grain length.',
    image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&auto=format&fit=crop&q=80',
    createdAt: '2026-10-07T10:00:00.000Z',
    updatedAt: '2026-10-30T11:00:00.000Z'
  },
  {
    id: 'item-9',
    name: 'Taj Mahal Premium Tea 500g',
    category: 'Beverages',
    subcategory: 'Tea & Green Tea',
    brand: 'Brooke Bond',
    sku: 'SKU-BEVG-701',
    barcode: '8901030018897',
    unitType: 'Box',
    packSize: '500 g',
    purchasePrice: 280,
    sellingPrice: 330,
    mrp: 360,
    stock: 18,
    minStock: 8,
    expiryDate: '2027-09-30',
    supplier: 'Hindustan Unilever Ltd.',
    status: 'Active',
    description: 'Rich aroma and unforgettable taste crafted from the finest tea leaves of Upper Assam.',
    image: 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?w=400&auto=format&fit=crop&q=80',
    createdAt: '2026-10-08T11:30:00.000Z',
    updatedAt: '2026-11-02T13:40:00.000Z'
  },
  {
    id: 'item-10',
    name: 'Everest Garam Masala 100g',
    category: 'Spices & Masala',
    subcategory: 'Garam Masala & Blends',
    brand: 'Everest',
    sku: 'SKU-SPIC-801',
    barcode: '8901786111008',
    unitType: 'Box',
    packSize: '100 g',
    purchasePrice: 72,
    sellingPrice: 85,
    mrp: 92,
    stock: 4,
    minStock: 10,
    expiryDate: '2027-05-31',
    supplier: 'Everest Spices Agency',
    status: 'Active',
    description: 'Authentic blend of 13 aromatic spices ground to perfection for Indian curries.',
    image: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&auto=format&fit=crop&q=80',
    createdAt: '2026-10-09T15:00:00.000Z',
    updatedAt: '2026-11-04T12:00:00.000Z'
  },
  {
    id: 'item-11',
    name: 'Heritage Full Cream Milk Pouch 500ml',
    category: 'Dairy Products',
    subcategory: 'Fresh Milk',
    brand: 'Heritage',
    sku: 'SKU-DARY-305',
    barcode: '8904085400122',
    unitType: 'Pouch',
    packSize: '500 ml',
    purchasePrice: 30,
    sellingPrice: 34,
    mrp: 35,
    stock: 0,
    minStock: 20,
    expiryDate: '2026-11-08',
    supplier: 'Heritage Dairy Supply',
    status: 'Inactive',
    description: 'Pasteurised homogenized pure cow and buffalo milk with 6% fat.',
    image: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=400&auto=format&fit=crop&q=80',
    createdAt: '2026-10-10T06:00:00.000Z',
    updatedAt: '2026-11-05T08:00:00.000Z'
  }
];

export const INITIAL_STOCK_OUT_TRANSACTIONS = [
  {
    id: 'SO-2026-1001',
    productId: 'item-2',
    productName: 'Fortune Sunlite Refined Sunflower Oil 1L',
    sku: 'SKU-OILS-204',
    category: 'Oil & Ghee',
    subcategory: 'Sunflower Oil',
    brand: 'Fortune',
    image: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=400&auto=format&fit=crop&q=80',
    unitType: 'Pouch',
    reason: 'DAMAGED',
    reasonLabel: 'Damaged Items',
    quantity: 2,
    previousStock: 30,
    remainingStock: 28,
    unitCost: 125,
    lossAmount: 250,
    returnAmount: 0,
    batchNumber: 'B-ADANI-09',
    expiryDate: '2027-04-15',
    supplier: 'Adani Wilmar Supply Co.',
    invoiceReference: '',
    description: 'Pouch puncture and oil leakage during crate unboxing in storeroom',
    remarks: 'Removed immediately to prevent oil damage to neighboring cartons',
    stockOutDate: '2026-11-02',
    timestamp: '2026-11-02T11:45:00.000Z',
    recordedBy: 'Store Supervisor',
    status: 'COMPLETED'
  },
  {
    id: 'SO-2026-1002',
    productId: 'item-11',
    productName: 'Heritage Full Cream Milk Pouch 500ml',
    sku: 'SKU-DARY-305',
    category: 'Dairy Products',
    subcategory: 'Fresh Milk',
    brand: 'Heritage',
    image: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=400&auto=format&fit=crop&q=80',
    unitType: 'Pouch',
    reason: 'EXPIRED',
    reasonLabel: 'Expired Items',
    quantity: 4,
    previousStock: 4,
    remainingStock: 0,
    unitCost: 30,
    lossAmount: 120,
    returnAmount: 0,
    batchNumber: 'B-HERI-102',
    expiryDate: '2026-11-05',
    supplier: 'Heritage Dairy Supply',
    invoiceReference: 'GRN-HERI-88',
    description: 'Milk pouches crossed 48-hour shelf life threshold and curdled',
    remarks: 'Disposed of safely in accordance with dairy hygiene rules',
    stockOutDate: '2026-11-05',
    timestamp: '2026-11-05T08:00:00.000Z',
    recordedBy: 'Store Owner',
    status: 'COMPLETED'
  },
  {
    id: 'SO-2026-1003',
    productId: 'item-3',
    productName: 'Tata Salt Vacuum Evaporated 1kg',
    sku: 'SKU-GROC-103',
    category: 'Grocery & Staples',
    subcategory: 'Salt & Seasoning',
    brand: 'Tata Salt',
    image: 'https://images.unsplash.com/photo-1518110925495-5fe2fda0442c?w=400&auto=format&fit=crop&q=80',
    unitType: 'Pkt',
    reason: 'MISSING',
    reasonLabel: 'Missing / Lost Stock',
    quantity: 3,
    previousStock: 123,
    remainingStock: 120,
    unitCost: 23,
    lossAmount: 69,
    returnAmount: 0,
    batchNumber: 'B-TATA-77',
    expiryDate: '2028-12-31',
    supplier: 'Tata Consumer Products',
    invoiceReference: '',
    description: 'System recorded 123 packets, physical shelf audit found 120 packets',
    remarks: 'Shrinkage reconciled post month-end physical verification',
    stockOutDate: '2026-11-04',
    timestamp: '2026-11-04T18:30:00.000Z',
    recordedBy: 'Store Auditor',
    status: 'COMPLETED'
  },
  {
    id: 'SO-2026-1004',
    productId: 'item-9',
    productName: 'Taj Mahal Premium Tea 500g',
    sku: 'SKU-BEVG-701',
    category: 'Beverages',
    subcategory: 'Tea & Green Tea',
    brand: 'Brooke Bond',
    image: 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?w=400&auto=format&fit=crop&q=80',
    unitType: 'Box',
    reason: 'INTERNAL_CONSUMPTION',
    reasonLabel: 'Internal Consumption',
    quantity: 1,
    previousStock: 19,
    remainingStock: 18,
    unitCost: 280,
    lossAmount: 280,
    returnAmount: 0,
    batchNumber: 'B-HUL-TEA4',
    expiryDate: '2027-09-30',
    supplier: 'Hindustan Unilever Ltd.',
    invoiceReference: '',
    description: 'Issued 1 box to staff pantry for daily tea preparation and customer hospitality',
    remarks: 'Monthly recurring store refreshment allowance',
    stockOutDate: '2026-11-02',
    timestamp: '2026-11-02T13:40:00.000Z',
    recordedBy: 'Store Owner',
    status: 'COMPLETED'
  },
  {
    id: 'SO-2026-1005',
    productId: 'item-1',
    productName: 'Aashirvaad Shudh Chakki Atta 5kg',
    sku: 'SKU-GROC-101',
    category: 'Grocery & Staples',
    subcategory: 'Wheat & Atta',
    brand: 'Aashirvaad',
    image: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=400&auto=format&fit=crop&q=80',
    unitType: 'Bag',
    reason: 'SUPPLIER_RETURN',
    reasonLabel: 'Supplier Return',
    quantity: 5,
    previousStock: 50,
    remainingStock: 45,
    unitCost: 215,
    lossAmount: 0, // Supplier return is not a direct financial loss (credit note issued)
    returnAmount: 1075,
    batchNumber: 'B-ITC-ATTA-99',
    expiryDate: '2027-06-30',
    supplier: 'ITC Foods Direct',
    invoiceReference: 'PO-ITC-2026-441',
    description: 'Returned 5 bags with torn outer polythene wrapping delivered on morning van',
    remarks: 'Delivery partner signed return voucher; Credit Note CN-883 pending',
    stockOutDate: '2026-11-01',
    timestamp: '2026-11-01T10:15:00.000Z',
    recordedBy: 'Inventory Manager',
    status: 'COMPLETED'
  }
];

export const INITIAL_STOCK_MOVEMENTS = [
  {
    id: 'mov-init-1',
    productId: 'item-1',
    productName: 'Aashirvaad Shudh Chakki Atta 5kg',
    sku: 'SKU-GROC-101',
    movementType: 'OPENING_STOCK',
    previousQty: 0,
    addedQty: 55,
    deductedQty: 0,
    newQty: 55,
    reference: 'INIT-SETUP',
    reason: 'Initial Opening Stock Provision',
    remarks: 'Initial onboarding count verified in store',
    user: 'Store Owner',
    timestamp: '2026-10-01T09:30:00.000Z'
  },
  {
    id: 'mov-init-2',
    productId: 'item-1',
    productName: 'Aashirvaad Shudh Chakki Atta 5kg',
    sku: 'SKU-GROC-101',
    movementType: 'SUPPLIER_RETURN',
    previousQty: 55,
    addedQty: 0,
    deductedQty: 5,
    newQty: 50,
    reference: 'SO-2026-1005',
    reason: 'Supplier Return: Returned 5 bags with torn wrapping to ITC Foods Direct',
    remarks: 'Credit note pending',
    user: 'Inventory Manager',
    timestamp: '2026-11-01T10:15:00.000Z'
  },
  {
    id: 'mov-init-3',
    productId: 'item-1',
    productName: 'Aashirvaad Shudh Chakki Atta 5kg',
    sku: 'SKU-GROC-101',
    movementType: 'CUSTOMER_SALE',
    previousQty: 50,
    addedQty: 0,
    deductedQty: 5,
    newQty: 45,
    reference: 'INV-2026-1042',
    reason: 'Counter Billing Sale',
    remarks: 'Cash counter walk-in bill',
    user: 'Cashier 1',
    timestamp: '2026-11-01T14:20:00.000Z'
  },
  {
    id: 'mov-init-4',
    productId: 'item-2',
    productName: 'Fortune Sunlite Refined Sunflower Oil 1L',
    sku: 'SKU-OILS-204',
    movementType: 'OPENING_STOCK',
    previousQty: 0,
    addedQty: 30,
    deductedQty: 0,
    newQty: 30,
    reference: 'INIT-SETUP',
    reason: 'Initial Opening Stock Provision',
    remarks: 'Checked at godown intake',
    user: 'Store Owner',
    timestamp: '2026-10-02T10:15:00.000Z'
  },
  {
    id: 'mov-init-5',
    productId: 'item-2',
    productName: 'Fortune Sunlite Refined Sunflower Oil 1L',
    sku: 'SKU-OILS-204',
    movementType: 'DAMAGED_STOCK',
    previousQty: 30,
    addedQty: 0,
    deductedQty: 2,
    newQty: 28,
    reference: 'SO-2026-1001',
    reason: 'Damaged Items: Pouch puncture and oil leakage during crate unboxing',
    remarks: 'Written off from store stock',
    user: 'Store Supervisor',
    timestamp: '2026-11-02T11:45:00.000Z'
  },
  {
    id: 'mov-init-6',
    productId: 'item-5',
    productName: 'Maggi 2-Minute Masala Noodles 280g',
    sku: 'SKU-SNACK-402',
    movementType: 'CUSTOMER_SALE',
    previousQty: 25,
    addedQty: 0,
    deductedQty: 20,
    newQty: 5,
    reference: 'INV-2026-1109',
    reason: 'Weekend promotional clearance sale',
    remarks: 'Rapid counter movement',
    user: 'Cashier 2',
    timestamp: '2026-11-05T10:00:00.000Z'
  },
  {
    id: 'mov-init-7',
    productId: 'item-7',
    productName: 'Dettol Original Bathing Soap 125g',
    sku: 'SKU-PCARE-601',
    movementType: 'CUSTOMER_SALE',
    previousQty: 10,
    addedQty: 0,
    deductedQty: 10,
    newQty: 0,
    reference: 'INV-2026-1145',
    reason: 'Stock depleted via customer sales',
    remarks: 'Reorder required immediately',
    user: 'Cashier 1',
    timestamp: '2026-11-03T18:00:00.000Z'
  }
];

// Helper to broadcast inventory events to all listeners
function broadcastInventoryChange() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('kirana_items_changed'));
    window.dispatchEvent(new Event('kirana_stock_changed'));
    window.dispatchEvent(new Event('kirana_movements_changed'));
    window.dispatchEvent(new Event('kirana_stock_out_changed'));
    window.dispatchEvent(new Event('storage'));
  }
}

export const kiranaInventoryService = {
  // ── 1. PRODUCTS & CATALOGUE ──────────────────────────────────────────

  getProducts: () => {
    try {
      const saved = safeStorage.getItem('kirana_items');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    // Seed initial products if storage empty
    try {
      safeStorage.setItem('kirana_items', JSON.stringify(INITIAL_PRODUCTS));
    } catch {}
    return INITIAL_PRODUCTS;
  },

  getProductById: (id) => {
    const products = kiranaInventoryService.getProducts();
    return products.find((p) => p.id === id || String(p.id) === String(id)) || null;
  },

  getProductByBarcode: (barcode) => {
    if (!barcode) return null;
    const clean = String(barcode).trim();
    const products = kiranaInventoryService.getProducts();
    return products.find((p) => (p.barcode && String(p.barcode).trim() === clean) || (p.sku && String(p.sku).trim().toUpperCase() === clean.toUpperCase())) || null;
  },

  addProduct: (productData) => {
    const products = kiranaInventoryService.getProducts();

    // 1. Validation: Name, Category, Price
    if (!productData.name || !productData.name.trim()) {
      throw new Error('Product Name is required.');
    }
    if (!productData.category || !productData.category.trim()) {
      throw new Error('Category is required.');
    }
    if (Number(productData.purchasePrice) < 0 || Number(productData.sellingPrice) < 0) {
      throw new Error('Prices cannot be negative.');
    }

    // 2. Uniqueness validation: SKU
    const sku = (productData.sku || `SKU-${Math.floor(1000 + Math.random() * 9000)}`).trim();
    const duplicateSku = products.find((p) => p.sku && p.sku.trim().toUpperCase() === sku.toUpperCase());
    if (duplicateSku) {
      throw new Error(`SKU "${sku}" is already assigned to "${duplicateSku.name}". SKU must be unique.`);
    }

    // 3. Uniqueness validation: Barcode (if provided)
    const barcode = productData.barcode ? String(productData.barcode).trim() : '';
    if (barcode) {
      const duplicateBarcode = products.find((p) => p.barcode && String(p.barcode).trim() === barcode);
      if (duplicateBarcode) {
        throw new Error(`Barcode "${barcode}" is already assigned to "${duplicateBarcode.name}". Barcode must be unique.`);
      }
    }

    const openingStock = Math.max(0, Number(productData.stock ?? productData.openingStock ?? 0));
    const nowIso = new Date().toISOString();

    const newProduct = {
      id: productData.id || `item-${Date.now()}`,
      name: productData.name.trim(),
      category: productData.category.trim(),
      subcategory: productData.subcategory ? productData.subcategory.trim() : 'General',
      brand: productData.brand ? productData.brand.trim() : 'Generic / Local',
      sku,
      barcode,
      unitType: productData.unitType || 'Pkt',
      packSize: productData.packSize ? productData.packSize.trim() : '1 Unit',
      purchasePrice: Number(productData.purchasePrice) || 0,
      sellingPrice: Number(productData.sellingPrice) || 0,
      mrp: Number(productData.mrp) || Number(productData.sellingPrice) || 0,
      stock: openingStock,
      minStock: Number(productData.minStock) || 10,
      expiryDate: productData.expiryDate || '',
      supplier: productData.supplier ? productData.supplier.trim() : 'Direct Store Intake',
      status: productData.status === 'Inactive' ? 'Inactive' : 'Active',
      description: productData.description ? productData.description.trim() : '',
      image: productData.image || 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=400&auto=format&fit=crop&q=80',
      createdAt: nowIso,
      updatedAt: nowIso
    };

    const updated = [newProduct, ...products];
    try {
      safeStorage.setItem('kirana_items', JSON.stringify(updated));
    } catch {}

    // Also register into kirana_custom_products for instant POS terminal sync
    try {
      const customSaved = safeStorage.getItem('kirana_custom_products');
      const customList = customSaved ? JSON.parse(customSaved) : [];
      safeStorage.setItem('kirana_custom_products', JSON.stringify([newProduct, ...customList]));
    } catch {}

    // Record Opening Stock movement if opening stock > 0
    if (openingStock > 0) {
      kiranaInventoryService.recordStockMovement({
        productId: newProduct.id,
        productName: newProduct.name,
        sku: newProduct.sku,
        movementType: 'OPENING_STOCK',
        previousQty: 0,
        addedQty: openingStock,
        deductedQty: 0,
        newQty: openingStock,
        reference: `INIT-${newProduct.sku}`,
        reason: 'Initial Opening Stock on Product Creation',
        remarks: 'Recorded automatically on product entry',
        user: productData.user || 'Store Owner',
        timestamp: nowIso
      });
    }

    broadcastInventoryChange();
    return newProduct;
  },

  updateProduct: (id, updates) => {
    const products = kiranaInventoryService.getProducts();
    const index = products.findIndex((p) => p.id === id || String(p.id) === String(id));
    if (index === -1) throw new Error('Product not found.');

    const current = products[index];

    // Validate SKU uniqueness if SKU changed
    if (updates.sku && updates.sku.trim().toUpperCase() !== current.sku.toUpperCase()) {
      const dup = products.find((p) => p.id !== id && p.sku && p.sku.trim().toUpperCase() === updates.sku.trim().toUpperCase());
      if (dup) throw new Error(`SKU "${updates.sku}" is already assigned to "${dup.name}".`);
    }

    // Validate Barcode uniqueness if Barcode changed
    if (updates.barcode && updates.barcode.trim()) {
      const cleanBarcode = updates.barcode.trim();
      const dup = products.find((p) => p.id !== id && p.barcode && String(p.barcode).trim() === cleanBarcode);
      if (dup) throw new Error(`Barcode "${cleanBarcode}" is already assigned to "${dup.name}".`);
    }

    // Important rule: Do not reset or overwrite stock during basic product edits!
    const stockToKeep = updates.stock !== undefined && updates.__allowDirectStockOverwrite ? Number(updates.stock) : current.stock;

    const updatedProduct = {
      ...current,
      ...updates,
      id: current.id, // Immutable ID
      stock: stockToKeep,
      updatedAt: new Date().toISOString()
    };

    products[index] = updatedProduct;
    try {
      safeStorage.setItem('kirana_items', JSON.stringify(products));
    } catch {}

    broadcastInventoryChange();
    return updatedProduct;
  },

  toggleProductStatus: (id) => {
    const products = kiranaInventoryService.getProducts();
    const target = products.find((p) => p.id === id || String(p.id) === String(id));
    if (!target) throw new Error('Product not found.');

    const newStatus = target.status === 'Active' ? 'Inactive' : 'Active';
    return kiranaInventoryService.updateProduct(id, { status: newStatus });
  },

  deleteProduct: (id) => {
    const products = kiranaInventoryService.getProducts();
    const target = products.find((p) => p.id === id || String(p.id) === String(id));
    if (!target) throw new Error('Product not found.');

    // Safe deletion rule 1: Non-zero available stock
    if (target.stock > 0) {
      throw new Error(`Cannot delete product "${target.name}" because it still has ${target.stock} units in stock. Reconcile stock to 0 or deactivate instead.`);
    }

    // Safe deletion rule 2: Historical transactions exist
    const movements = kiranaInventoryService.getStockMovements(id);
    const nonOpeningMovements = movements.filter((m) => m.movementType !== 'OPENING_STOCK');
    if (nonOpeningMovements.length > 0) {
      throw new Error(`Cannot permanently delete "${target.name}" because it has ${nonOpeningMovements.length} historical transactions (sales, purchases, or adjustments). Please Deactivate or Archive instead to maintain accounting and tax integrity.`);
    }

    const filtered = products.filter((p) => p.id !== id && String(p.id) !== String(id));
    try {
      safeStorage.setItem('kirana_items', JSON.stringify(filtered));
    } catch {}

    broadcastInventoryChange();
    return true;
  },

  archiveProduct: (id) => {
    return kiranaInventoryService.updateProduct(id, { status: 'Inactive', isArchived: true });
  },

  // ── 2. STOCK OUT MANAGEMENT (SUBSECTION 5) ───────────────────────────

  getStockOutTransactions: (filters = {}) => {
    let txs = [];
    try {
      const saved = safeStorage.getItem('kirana_stock_out_transactions');
      if (saved) txs = JSON.parse(saved);
      else {
        txs = INITIAL_STOCK_OUT_TRANSACTIONS;
        safeStorage.setItem('kirana_stock_out_transactions', JSON.stringify(txs));
      }
    } catch {
      txs = INITIAL_STOCK_OUT_TRANSACTIONS;
    }

    // Apply Filters
    let filtered = [...txs];

    // Filter by Reason
    if (filters.reason && filters.reason !== 'ALL') {
      filtered = filtered.filter((t) => t.reason === filters.reason);
    }

    // Filter by Category
    if (filters.category && filters.category !== 'ALL') {
      filtered = filtered.filter((t) => t.category === filters.category);
    }

    // Filter by Product ID
    if (filters.productId) {
      filtered = filtered.filter((t) => t.productId === filters.productId || String(t.productId) === String(filters.productId));
    }

    // Filter by Date Range (TODAY | THIS_WEEK | THIS_MONTH | ALL | custom)
    if (filters.dateRange && filters.dateRange !== 'ALL') {
      const now = new Date();
      const todayStr = now.toISOString().split('T')[0];

      if (filters.dateRange === 'TODAY') {
        filtered = filtered.filter((t) => (t.stockOutDate || t.timestamp || '').startsWith(todayStr));
      } else if (filters.dateRange === 'THIS_WEEK') {
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        filtered = filtered.filter((t) => (t.stockOutDate || t.timestamp || '').split('T')[0] >= weekAgo);
      } else if (filters.dateRange === 'THIS_MONTH') {
        const monthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        filtered = filtered.filter((t) => (t.stockOutDate || t.timestamp || '').startsWith(monthPrefix));
      }
    }

    // Filter by Search Query (Product Name, SKU, Transaction ID)
    if (filters.search && filters.search.trim()) {
      const q = filters.search.trim().toLowerCase();
      filtered = filtered.filter((t) =>
        (t.productName || '').toLowerCase().includes(q) ||
        (t.sku || '').toLowerCase().includes(q) ||
        (t.id || '').toLowerCase().includes(q) ||
        (t.reasonLabel || '').toLowerCase().includes(q)
      );
    }

    return filtered.sort((a, b) => new Date(b.timestamp || b.stockOutDate) - new Date(a.timestamp || a.stockOutDate));
  },

  getStockOutTransactionById: (id) => {
    const list = kiranaInventoryService.getStockOutTransactions();
    return list.find((t) => t.id === id || String(t.id) === String(id)) || null;
  },

  recordStockOutTransaction: (payload) => {
    const products = kiranaInventoryService.getProducts();
    const target = products.find((p) => p.id === payload.productId || String(p.id) === String(payload.productId));
    if (!target) {
      throw new Error('Please select a valid registered product.');
    }

    const removeQty = Number(payload.quantity);
    if (isNaN(removeQty) || removeQty <= 0) {
      throw new Error('Quantity to remove must be greater than zero.');
    }

    const currentStock = Number(target.stock) || 0;
    if (currentStock < removeQty) {
      throw new Error(
        `Insufficient stock for "${target.name}". Available stock is ${currentStock} ${target.unitType}, cannot remove ${removeQty} ${target.unitType}.`
      );
    }

    // Validate Reason
    const reasonKey = payload.reason;
    const reasonMeta = STOCK_OUT_REASONS[reasonKey] || STOCK_OUT_REASONS.OTHER;

    // Reason specific validation
    if (reasonKey === 'SUPPLIER_RETURN' && !payload.supplier && !target.supplier) {
      throw new Error('Supplier / Distributor name is required for Supplier Returns.');
    }
    if (reasonKey === 'OTHER' && (!payload.description || !payload.description.trim())) {
      throw new Error('Description / Reason explanation is required for Other Stock Removals.');
    }

    const prevStock = currentStock;
    const remainingStock = prevStock - removeQty;
    const unitCost = Number(target.purchasePrice) || 0;

    // Financial valuation: Cost basis (purchase price)
    // Supplier returns are tracked as Return Credit/Refund, not unrecoverable losses!
    const isSupplierReturn = reasonKey === 'SUPPLIER_RETURN';
    const lossAmount = isSupplierReturn ? 0 : removeQty * unitCost;
    const returnAmount = isSupplierReturn ? removeQty * unitCost : 0;

    const nowIso = new Date().toISOString();
    const stockOutDate = payload.stockOutDate || nowIso.split('T')[0];
    const txId = `SO-2026-${Math.floor(1000 + Math.random() * 9000)}`;

    const newTx = {
      id: txId,
      productId: target.id,
      productName: target.name,
      sku: target.sku,
      category: target.category,
      subcategory: target.subcategory || 'General',
      brand: target.brand || 'Generic / Local',
      image: target.image,
      unitType: target.unitType,
      reason: reasonKey,
      reasonLabel: reasonMeta.label,
      quantity: removeQty,
      previousStock: prevStock,
      remainingStock,
      unitCost,
      lossAmount,
      returnAmount,
      batchNumber: payload.batchNumber || '',
      expiryDate: payload.expiryDate || target.expiryDate || '',
      supplier: payload.supplier || target.supplier || '',
      invoiceReference: payload.invoiceReference || '',
      description: payload.description ? payload.description.trim() : reasonMeta.description,
      remarks: payload.remarks ? payload.remarks.trim() : '',
      stockOutDate,
      timestamp: nowIso,
      recordedBy: payload.recordedBy || 'Store Owner',
      status: 'COMPLETED'
    };

    // 1. Update Product stock atomically
    const updatedProduct = kiranaInventoryService.updateProduct(target.id, {
      stock: remainingStock,
      __allowDirectStockOverwrite: true
    });

    // 2. Persist to stock out transactions list
    const existingTxs = kiranaInventoryService.getStockOutTransactions();
    const updatedTxs = [newTx, ...existingTxs];
    try {
      safeStorage.setItem('kirana_stock_out_transactions', JSON.stringify(updatedTxs));
    } catch {}

    // 3. Create synchronized Stock Movement Record (Central Audit Trail)
    kiranaInventoryService.recordStockMovement({
      productId: target.id,
      productName: target.name,
      sku: target.sku,
      movementType: reasonMeta.movementType,
      previousQty: prevStock,
      addedQty: 0,
      deductedQty: removeQty,
      newQty: remainingStock,
      reference: txId,
      reason: `${reasonMeta.label}: ${newTx.description}`,
      remarks: newTx.remarks || `Removed ${removeQty} ${target.unitType} (Valued at ₹${(removeQty * unitCost).toFixed(2)})`,
      user: newTx.recordedBy,
      timestamp: nowIso
    });

    broadcastInventoryChange();
    return { transaction: newTx, product: updatedProduct };
  },

  getStockOutSummary: (dateRange = 'ALL') => {
    const txs = kiranaInventoryService.getStockOutTransactions({ dateRange });

    let totalStockOutUnits = 0;
    let totalStockLossValue = 0;
    let totalSupplierReturnValue = 0;

    let damagedUnits = 0;
    let damagedLoss = 0;

    let expiredUnits = 0;
    let expiredLoss = 0;

    let missingUnits = 0;
    let missingLoss = 0;

    let internalConsumptionUnits = 0;
    let internalConsumptionLoss = 0;

    let supplierReturnUnits = 0;
    let otherUnits = 0;
    let otherLoss = 0;

    txs.forEach((t) => {
      const q = Number(t.quantity) || 0;
      const loss = Number(t.lossAmount) || 0;
      const ret = Number(t.returnAmount) || 0;

      totalStockOutUnits += q;
      totalStockLossValue += loss;
      totalSupplierReturnValue += ret;

      switch (t.reason) {
        case 'DAMAGED':
          damagedUnits += q;
          damagedLoss += loss;
          break;
        case 'EXPIRED':
          expiredUnits += q;
          expiredLoss += loss;
          break;
        case 'MISSING':
          missingUnits += q;
          missingLoss += loss;
          break;
        case 'INTERNAL_CONSUMPTION':
          internalConsumptionUnits += q;
          internalConsumptionLoss += loss;
          break;
        case 'SUPPLIER_RETURN':
          supplierReturnUnits += q;
          break;
        case 'OTHER':
        default:
          otherUnits += q;
          otherLoss += loss;
          break;
      }
    });

    return {
      totalStockOutUnits,
      totalTransactions: txs.length,
      totalStockLossValue,
      totalSupplierReturnValue,
      damagedUnits,
      damagedLoss,
      expiredUnits,
      expiredLoss,
      missingUnits,
      missingLoss,
      internalConsumptionUnits,
      internalConsumptionLoss,
      supplierReturnUnits,
      otherUnits,
      otherLoss
    };
  },

  // ── 3. STOCK RECONCILIATION & ADJUSTMENTS ────────────────────────────

  recordStockAdjustment: ({ productId, physicalQty, reason, remarks, user }) => {
    const products = kiranaInventoryService.getProducts();
    const target = products.find((p) => p.id === productId || String(p.id) === String(productId));
    if (!target) throw new Error('Product not found.');

    const prevQty = Number(target.stock) || 0;
    const newQty = Math.max(0, Number(physicalQty));
    const diff = newQty - prevQty;

    // Update target stock
    const updatedProduct = kiranaInventoryService.updateProduct(target.id, {
      stock: newQty,
      __allowDirectStockOverwrite: true
    });

    // Record stock adjustment movement
    const movement = kiranaInventoryService.recordStockMovement({
      productId: target.id,
      productName: target.name,
      sku: target.sku,
      movementType: 'MANUAL_ADJUSTMENT',
      previousQty: prevQty,
      addedQty: diff > 0 ? diff : 0,
      deductedQty: diff < 0 ? Math.abs(diff) : 0,
      newQty,
      reference: `ADJ-${Math.floor(1000 + Math.random() * 9000)}`,
      reason: reason || 'Physical Stock Correction',
      remarks: remarks || `Physical count changed from ${prevQty} to ${newQty} (${diff >= 0 ? '+' : ''}${diff} ${target.unitType})`,
      user: user || 'Store Admin',
      timestamp: new Date().toISOString()
    });

    broadcastInventoryChange();
    return { product: updatedProduct, movement, difference: diff };
  },

  recordStockIn: ({ productId, quantity, purchasePrice, invoiceNumber, supplierName, batchNumber, expiryDate, user }) => {
    const products = kiranaInventoryService.getProducts();
    const target = products.find((p) => p.id === productId || String(p.id) === String(productId));
    if (!target) throw new Error('Product not found.');

    const addQty = Math.max(1, Number(quantity));
    const prevQty = Number(target.stock) || 0;
    const newQty = prevQty + addQty;

    const updates = {
      stock: newQty,
      __allowDirectStockOverwrite: true
    };
    if (purchasePrice && Number(purchasePrice) > 0) {
      updates.purchasePrice = Number(purchasePrice);
    }
    if (supplierName) updates.supplier = supplierName.trim();
    if (expiryDate) updates.expiryDate = expiryDate;

    const updatedProduct = kiranaInventoryService.updateProduct(target.id, updates);

    const movement = kiranaInventoryService.recordStockMovement({
      productId: target.id,
      productName: target.name,
      sku: target.sku,
      movementType: 'PURCHASE',
      previousQty: prevQty,
      addedQty: addQty,
      deductedQty: 0,
      newQty,
      reference: invoiceNumber || `GRN-${Math.floor(1000 + Math.random() * 9000)}`,
      reason: `Stock In from ${supplierName || target.supplier || 'Supplier'}`,
      remarks: batchNumber ? `Batch: ${batchNumber} | Expiry: ${expiryDate || 'N/A'}` : 'Purchase intake verified',
      user: user || 'Store Admin',
      timestamp: new Date().toISOString()
    });

    broadcastInventoryChange();
    return { product: updatedProduct, movement };
  },

  recordStockOut: ({ productId, quantity, reason, remarks, user }) => {
    return kiranaInventoryService.recordStockOutTransaction({
      productId,
      quantity,
      reason: reason || 'OTHER',
      description: remarks || 'Manual stock deduction',
      recordedBy: user || 'Store Admin'
    });
  },

  recordSale: ({ productId, quantity, salePrice, invoiceId, user }) => {
    const products = kiranaInventoryService.getProducts();
    const target = products.find((p) => p.id === productId || String(p.id) === String(productId));
    if (!target) return null;

    const saleQty = Math.max(1, Number(quantity) || 1);
    const prevQty = Number(target.stock) || 0;
    const newQty = Math.max(0, prevQty - saleQty);

    const updatedProduct = kiranaInventoryService.updateProduct(target.id, {
      stock: newQty,
      __allowDirectStockOverwrite: true
    });

    kiranaInventoryService.recordStockMovement({
      productId: target.id,
      productName: target.name,
      sku: target.sku,
      movementType: 'CUSTOMER_SALE',
      previousQty: prevQty,
      addedQty: 0,
      deductedQty: saleQty,
      newQty,
      reference: invoiceId || `INV-${Math.floor(1000 + Math.random() * 9000)}`,
      reason: 'Customer Sale (POS Terminal / Counter Bill)',
      remarks: `Sold at ₹${salePrice || target.sellingPrice} per ${target.unitType}`,
      user: user || 'POS Cashier',
      timestamp: new Date().toISOString()
    });

    broadcastInventoryChange();
    return updatedProduct;
  },

  // ── 4. STOCK MOVEMENTS (AUDIT TRAIL) ──────────────────────────────────

  getStockMovements: (productId = null) => {
    let movements = [];
    try {
      const saved = safeStorage.getItem('kirana_stock_movements');
      if (saved) movements = JSON.parse(saved);
      else {
        movements = INITIAL_STOCK_MOVEMENTS;
        safeStorage.setItem('kirana_stock_movements', JSON.stringify(movements));
      }
    } catch {
      movements = INITIAL_STOCK_MOVEMENTS;
    }

    if (productId) {
      return movements.filter((m) => m.productId === productId || String(m.productId) === String(productId));
    }
    return movements.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  },

  recordStockMovement: (movementData) => {
    const movements = kiranaInventoryService.getStockMovements();
    const newRecord = {
      id: movementData.id || `mov-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      productId: movementData.productId,
      productName: movementData.productName,
      sku: movementData.sku,
      movementType: movementData.movementType || 'MANUAL_ADJUSTMENT',
      previousQty: Number(movementData.previousQty) || 0,
      addedQty: Number(movementData.addedQty) || 0,
      deductedQty: Number(movementData.deductedQty) || 0,
      newQty: Number(movementData.newQty) || 0,
      reference: movementData.reference || `REF-${Math.floor(1000 + Math.random() * 9000)}`,
      reason: movementData.reason || 'General inventory change',
      remarks: movementData.remarks || '',
      user: movementData.user || 'Store Admin',
      timestamp: movementData.timestamp || new Date().toISOString()
    };

    const updated = [newRecord, ...movements];
    try {
      safeStorage.setItem('kirana_stock_movements', JSON.stringify(updated));
    } catch {}

    return newRecord;
  },

  // ── 5. CATEGORIES INTEGRATION ─────────────────────────────────────────

  getCategories: () => {
    try {
      const saved = safeStorage.getItem('kirana_categories');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    try {
      safeStorage.setItem('kirana_categories', JSON.stringify(DEFAULT_FMCG_CATEGORIES));
    } catch {}
    return DEFAULT_FMCG_CATEGORIES;
  },

  validateCategoryDeletion: (categoryName) => {
    const products = kiranaInventoryService.getProducts();
    const matching = products.filter((p) => p.category && p.category.trim().toLowerCase() === categoryName.trim().toLowerCase());
    return {
      canDelete: matching.length === 0,
      productCount: matching.length,
      products: matching
    };
  },

  // ── 6. DASHBOARD SUMMARY CALCULATIONS ────────────────────────────────

  getInventorySummary: () => {
    const products = kiranaInventoryService.getProducts();
    const totalProducts = products.length;
    const activeProducts = products.filter((p) => p.status === 'Active').length;
    const inactiveProducts = products.filter((p) => p.status !== 'Active').length;

    // Out of Stock: stock <= 0 (Takes priority over low stock)
    const outOfStock = products.filter((p) => Number(p.stock) <= 0).length;

    // Low Stock: stock > 0 and stock <= minStock (default 10)
    const lowStock = products.filter((p) => Number(p.stock) > 0 && Number(p.stock) <= (Number(p.minStock) || 10)).length;

    // In Stock: stock > minStock
    const inStock = products.filter((p) => Number(p.stock) > (Number(p.minStock) || 10)).length;

    // Total Inventory Valuation (Stock * Purchase Price)
    const totalValuation = products.reduce((sum, p) => sum + (Number(p.stock) || 0) * (Number(p.purchasePrice) || 0), 0);

    // Total Retail Potential Valuation (Stock * Selling Price)
    const retailValuation = products.reduce((sum, p) => sum + (Number(p.stock) || 0) * (Number(p.sellingPrice) || 0), 0);

    return {
      totalProducts,
      activeProducts,
      inactiveProducts,
      inStock,
      lowStock,
      outOfStock,
      totalValuation,
      retailValuation,
      estimatedProfit: Math.max(0, retailValuation - totalValuation)
    };
  },

  // Active products helper for billing terminal
  getActiveProducts: () => {
    return kiranaInventoryService.getProducts().filter((p) => p.status === 'Active');
  },

  // ── 7. AVAILABLE STOCK ANALYTICS (SUBSECTION 6) ───────────────────────

  getProductStockAnalytics: (productId = null, dateRange = 'ALL') => {
    const products = kiranaInventoryService.getProducts();
    const movements = kiranaInventoryService.getStockMovements();
    const targetProducts = productId
      ? products.filter((p) => p.id === productId || String(p.id) === String(productId))
      : products;

    // Filter movements by date range if applicable
    let filteredMovements = movements;
    if (dateRange && dateRange !== 'ALL') {
      const now = new Date();
      const todayStr = now.toISOString().split('T')[0];
      if (dateRange === 'TODAY') {
        filteredMovements = movements.filter((m) => (m.timestamp || '').startsWith(todayStr));
      } else if (dateRange === 'THIS_WEEK') {
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        filteredMovements = movements.filter((m) => (m.timestamp || '').split('T')[0] >= weekAgo);
      } else if (dateRange === 'THIS_MONTH') {
        const monthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        filteredMovements = movements.filter((m) => (m.timestamp || '').startsWith(monthPrefix));
      }
    }

    return targetProducts.map((p) => {
      const pMovements = filteredMovements.filter((m) => m.productId === p.id || String(m.productId) === String(p.id));

      let openingStock = 0;
      let totalStockIn = 0;
      let totalSold = 0;
      let totalStockOut = 0;
      let totalAdjustments = 0;

      pMovements.forEach((m) => {
        const add = Number(m.addedQty) || 0;
        const ded = Number(m.deductedQty) || 0;

        switch (m.movementType) {
          case 'OPENING_STOCK':
            openingStock += add;
            break;
          case 'PURCHASE':
            totalStockIn += add;
            break;
          case 'CUSTOMER_SALE':
            totalSold += ded;
            break;
          case 'DAMAGED_STOCK':
          case 'EXPIRED_STOCK':
          case 'MISSING_STOCK':
          case 'INTERNAL_CONSUMPTION':
          case 'SUPPLIER_RETURN':
          case 'OTHER_STOCK_OUT':
            totalStockOut += ded;
            break;
          case 'MANUAL_ADJUSTMENT':
            totalAdjustments += (add - ded);
            break;
          default:
            break;
        }
      });

      // Authoritative current available stock is maintained in p.stock
      const availableQty = Number(p.stock) || 0;
      const minStock = Number(p.minStock) || 10;
      const purchaseCost = Number(p.purchasePrice) || 0;
      const sellingPrice = Number(p.sellingPrice) || 0;
      const mrp = Number(p.mrp) || sellingPrice;

      const inventoryCostValue = availableQty * purchaseCost;
      const estimatedSellingValue = availableQty * sellingPrice;
      const potentialGrossMargin = Math.max(0, estimatedSellingValue - inventoryCostValue);
      const grossMarginPercent = estimatedSellingValue > 0 ? Math.round((potentialGrossMargin / estimatedSellingValue) * 100) : 0;

      let stockStatus = 'IN_STOCK';
      if (p.status === 'Inactive') {
        stockStatus = 'INACTIVE';
      } else if (availableQty <= 0) {
        stockStatus = 'OUT_OF_STOCK';
      } else if (availableQty <= minStock) {
        stockStatus = 'LOW_STOCK';
      }

      // Check expiry status
      const today = new Date().toISOString().split('T')[0];
      const in30Days = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      let expiryStatus = 'VALID';
      if (p.expiryDate) {
        if (p.expiryDate < today) expiryStatus = 'EXPIRED';
        else if (p.expiryDate <= in30Days) expiryStatus = 'EXPIRING_SOON';
      }

      return {
        ...p,
        openingStock,
        totalStockIn,
        totalSold,
        totalStockOut,
        totalAdjustments,
        availableQuantity: availableQty,
        minStock,
        purchaseCost,
        sellingPrice,
        mrp,
        inventoryCostValue,
        estimatedSellingValue,
        potentialGrossMargin,
        grossMarginPercent,
        stockStatus,
        expiryStatus
      };
    });
  },

  getAvailableStockSummary: (dateRange = 'ALL') => {
    const analytics = kiranaInventoryService.getProductStockAnalytics(null, dateRange);

    const totalProducts = analytics.length;
    let totalAvailableUnits = 0;
    let inStockProducts = 0;
    let lowStockProducts = 0;
    let outOfStockProducts = 0;
    let inactiveProducts = 0;

    let totalInventoryCostValue = 0;
    let totalSellingValue = 0;

    analytics.forEach((item) => {
      totalAvailableUnits += item.availableQuantity;
      totalInventoryCostValue += item.inventoryCostValue;
      totalSellingValue += item.estimatedSellingValue;

      if (item.stockStatus === 'INACTIVE') inactiveProducts++;
      else if (item.stockStatus === 'OUT_OF_STOCK') outOfStockProducts++;
      else if (item.stockStatus === 'LOW_STOCK') lowStockProducts++;
      else inStockProducts++;
    });

    const totalPotentialMargin = Math.max(0, totalSellingValue - totalInventoryCostValue);
    const overallMarginPercent = totalSellingValue > 0 ? Math.round((totalPotentialMargin / totalSellingValue) * 100) : 0;

    return {
      totalProducts,
      totalAvailableUnits,
      inStockProducts,
      lowStockProducts,
      outOfStockProducts,
      inactiveProducts,
      totalInventoryCostValue,
      totalSellingValue,
      totalPotentialMargin,
      overallMarginPercent
    };
  },

  // ── 8. LOW STOCK ALERTS & REORDER MANAGEMENT (SUBSECTION 7) ─────────

  // Retrieve Alert History records from localStorage
  getAlertHistory: (productId = null) => {
    try {
      const stored = safeStorage.getItem('klyro_kirana_alert_history');
      let history = stored ? JSON.parse(stored) : null;
      if (!history || !Array.isArray(history)) {
        // Seed realistic default alert history for initial kirana shop items
        history = [
          {
            id: 'ALR-HIST-101',
            productId: 'item-5',
            productName: 'Everest Garam Masala 100g',
            alertType: 'LOW_STOCK',
            previousStock: 18,
            newStock: 4,
            minStock: 10,
            status: 'ACTIVE',
            triggeredAt: '2026-11-04T10:15:00.000Z',
            resolvedAt: null,
            relatedTransaction: 'Customer Sale #INV-1092',
            supplier: 'Everest Spices Agency'
          },
          {
            id: 'ALR-HIST-102',
            productId: 'item-8',
            productName: 'Dettol Original Bathing Soap 125g',
            alertType: 'OUT_OF_STOCK',
            previousStock: 5,
            newStock: 0,
            minStock: 15,
            status: 'ACTIVE',
            triggeredAt: '2026-11-05T14:40:00.000Z',
            resolvedAt: null,
            relatedTransaction: 'Stock Out #SO-8821 (Damaged / Leaked)',
            supplier: 'Reckitt Benckiser Wholesalers'
          },
          {
            id: 'ALR-HIST-103',
            productId: 'item-1',
            productName: 'Aashirvaad Shudh Chakki Atta 5kg',
            alertType: 'LOW_STOCK',
            previousStock: 14,
            newStock: 45,
            minStock: 15,
            status: 'RESOLVED',
            triggeredAt: '2026-10-28T09:00:00.000Z',
            resolvedAt: '2026-11-01T14:20:00.000Z',
            relatedTransaction: 'GRN Inward PO-1028',
            supplier: 'ITC Foods Direct'
          }
        ];
        safeStorage.setItem('klyro_kirana_alert_history', JSON.stringify(history));
      }

      if (productId) {
        return history.filter((h) => h.productId === productId || String(h.productId) === String(productId));
      }
      return history.sort((a, b) => new Date(b.triggeredAt || 0) - new Date(a.triggeredAt || 0));
    } catch (e) {
      console.warn('Error reading alert history:', e);
      return [];
    }
  },

  // Record an alert trigger event
  recordAlertEvent: (productId, alertType, prevStock, newStock, relatedTx = '') => {
    try {
      const history = kiranaInventoryService.getAlertHistory();
      const product = kiranaInventoryService.getProductById(productId);
      if (!product || product.alertsEnabled === false) return;

      // Avoid duplicate ACTIVE alert for same product and same alertType
      const existingActive = history.find(
        (h) => (h.productId === productId || String(h.productId) === String(productId)) && h.status === 'ACTIVE' && h.alertType === alertType
      );
      if (existingActive) return;

      const newEntry = {
        id: `ALR-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`,
        productId: product.id,
        productName: product.name,
        alertType: alertType, // 'OUT_OF_STOCK' | 'LOW_STOCK'
        previousStock: Number(prevStock) || 0,
        newStock: Number(newStock) || 0,
        minStock: Number(product.minStock) || 10,
        status: 'ACTIVE',
        triggeredAt: new Date().toISOString(),
        resolvedAt: null,
        relatedTransaction: relatedTx || 'Stock Adjustment',
        supplier: product.supplier || 'General Wholesaler'
      };

      const updated = [newEntry, ...history];
      safeStorage.setItem('klyro_kirana_alert_history', JSON.stringify(updated));
    } catch (e) {
      console.error('Failed to record alert event:', e);
    }
  },

  // Resolve active alerts when stock is replenished
  resolveAlertEvent: (productId, newStock, relatedTx = '') => {
    try {
      const history = kiranaInventoryService.getAlertHistory();
      let hasChanges = false;

      const updated = history.map((item) => {
        if ((item.productId === productId || String(item.productId) === String(productId)) && item.status !== 'RESOLVED') {
          hasChanges = true;
          return {
            ...item,
            status: 'RESOLVED',
            resolvedAt: new Date().toISOString(),
            newStock: Number(newStock) || item.newStock,
            relatedTransaction: relatedTx ? `${item.relatedTransaction} -> Replenished via ${relatedTx}` : item.relatedTransaction
          };
        }
        return item;
      });

      if (hasChanges) {
        safeStorage.setItem('klyro_kirana_alert_history', JSON.stringify(updated));
      }
    } catch (e) {
      console.error('Failed to resolve alert event:', e);
    }
  },

  // Get dynamic low stock items with sales forecasting & reorder calculations
  getLowStockAlerts: () => {
    const products = kiranaInventoryService.getProducts();
    const movements = kiranaInventoryService.getStockMovements();
    const reorderList = kiranaInventoryService.getReorderList();
    const reorderMap = new Map(reorderList.map((r) => [r.productId, r]));

    return products.map((p) => {
      const availableQty = Number(p.stock) || 0;
      const minStock = Number(p.minStock) >= 0 ? Number(p.minStock) : 10;
      // Target stock defaults to minStock * 2 or minStock + 20
      const targetStock = Number(p.targetStock) >= minStock ? Number(p.targetStock) : Math.max(minStock * 2, minStock + 15);
      const purchasePrice = Number(p.purchasePrice) || 0;
      const alertsEnabled = p.alertsEnabled !== false;
      const preferredSupplier = p.preferredSupplier || p.supplier || 'Unassigned Supplier';

      // Status rule:
      // 1. Usable available stock <= 0 => OUT_OF_STOCK (Priority: CRITICAL)
      // 2. 0 < available stock <= minStock => LOW_STOCK (Priority: HIGH)
      // 3. available stock > minStock => IN_STOCK (Priority: LOW)
      let alertStatus = 'IN_STOCK';
      let priority = 'LOW';

      if (availableQty <= 0) {
        alertStatus = 'OUT_OF_STOCK';
        priority = 'CRITICAL';
      } else if (availableQty <= minStock) {
        alertStatus = 'LOW_STOCK';
        priority = 'HIGH';
      } else if (availableQty <= minStock * 1.3) {
        alertStatus = 'NEARING_LOW';
        priority = 'MEDIUM';
      }

      // If marked in reorder list, state is REORDER_PENDING
      const isMarkedInReorder = reorderMap.has(p.id);

      // Suggested Reorder Quantity = Target Stock - Current Available Stock
      const suggestedReorderQty = Math.max(0, targetStock - availableQty);
      const estimatedReorderCost = suggestedReorderQty * purchasePrice;

      // Stock Forecast: Calculate average daily sales from past movements
      const pSalesMovements = movements.filter(
        (m) => (m.productId === p.id || String(m.productId) === String(p.id)) && m.movementType === 'CUSTOMER_SALE'
      );
      let totalSoldUnits = 0;
      pSalesMovements.forEach((m) => {
        totalSoldUnits += Number(m.deductedQty) || 0;
      });

      let daysRemaining = null;
      let avgDailySales = 0;
      if (totalSoldUnits > 0) {
        // Assume 14-day observation window for kirana sales velocity
        avgDailySales = Math.max(0.5, totalSoldUnits / 14);
        daysRemaining = availableQty <= 0 ? 0 : Math.max(0, Math.floor(availableQty / avgDailySales));
      }

      // Last Stock In & Out dates
      const pInMovements = movements
        .filter((m) => (m.productId === p.id || String(m.productId) === String(p.id)) && (m.addedQty > 0 || m.movementType === 'PURCHASE'))
        .sort((a, b) => new Date(b.timestamp || 0) - new Date(a.timestamp || 0));
      const pOutMovements = movements
        .filter((m) => (m.productId === p.id || String(m.productId) === String(p.id)) && m.deductedQty > 0)
        .sort((a, b) => new Date(b.timestamp || 0) - new Date(a.timestamp || 0));

      return {
        ...p,
        availableStock: availableQty,
        minStock,
        targetStock,
        suggestedReorderQty,
        purchasePrice,
        estimatedReorderCost,
        preferredSupplier,
        alertsEnabled,
        alertStatus,
        priority,
        isMarkedInReorder,
        reorderItemData: reorderMap.get(p.id) || null,
        daysRemaining,
        avgDailySales: Number(avgDailySales.toFixed(1)),
        lastStockInDate: pInMovements[0]?.timestamp || null,
        lastStockOutDate: pOutMovements[0]?.timestamp || null
      };
    });
  },

  // Summary counts for Low Stock Dashboard
  getLowStockSummary: () => {
    const alerts = kiranaInventoryService.getLowStockAlerts();

    let totalLowStock = 0;
    let totalOutOfStock = 0;
    let productsNeedingReorder = 0;
    let totalEstimatedReorderCost = 0;
    let criticalCount = 0;
    let highCount = 0;

    alerts.forEach((item) => {
      if (item.alertsEnabled) {
        if (item.alertStatus === 'OUT_OF_STOCK') {
          totalOutOfStock++;
          criticalCount++;
        } else if (item.alertStatus === 'LOW_STOCK') {
          totalLowStock++;
          highCount++;
        }

        if (item.alertStatus === 'OUT_OF_STOCK' || item.alertStatus === 'LOW_STOCK') {
          productsNeedingReorder++;
          totalEstimatedReorderCost += item.estimatedReorderCost;
        }
      }
    });

    return {
      totalLowStock,
      totalOutOfStock,
      productsNeedingReorder,
      totalEstimatedReorderCost,
      criticalCount,
      highCount,
      totalCatalogued: alerts.length
    };
  },

  // Update reorder parameters for a product
  updateProductReorderSettings: (productId, settings) => {
    const products = kiranaInventoryService.getProducts();
    const idx = products.findIndex((p) => p.id === productId || String(p.id) === String(productId));
    if (idx === -1) throw new Error(`Product ID ${productId} not found.`);

    const minStock = Math.max(0, Number(settings.minStock) || 0);
    const targetStock = Math.max(minStock, Number(settings.targetStock) || minStock * 2);
    const alertsEnabled = settings.alertsEnabled !== undefined ? Boolean(settings.alertsEnabled) : true;
    const preferredSupplier = settings.preferredSupplier ? settings.preferredSupplier.trim() : (products[idx].supplier || 'General Wholesaler');

    const updated = {
      ...products[idx],
      minStock,
      targetStock,
      alertsEnabled,
      preferredSupplier,
      supplier: preferredSupplier,
      updatedAt: new Date().toISOString()
    };

    products[idx] = updated;
    safeStorage.setItem('klyro_kirana_products', JSON.stringify(products));

    // Audit movement log for settings update
    kiranaInventoryService.recordStockMovement({
      productId: updated.id,
      productName: updated.name,
      movementType: 'MANUAL_ADJUSTMENT',
      addedQty: 0,
      deductedQty: 0,
      balanceAfter: updated.stock,
      notes: `Reorder thresholds updated: Min ${minStock}, Target ${targetStock}, Supplier: ${preferredSupplier}`,
      user: 'Store Owner'
    });

    return updated;
  },

  // ── REORDER LIST MANAGEMENT ──────────────────────────────────────────

  getReorderList: () => {
    try {
      const stored = safeStorage.getItem('klyro_kirana_reorder_list');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  },

  addToReorderList: (items) => {
    const currentList = kiranaInventoryService.getReorderList();
    const map = new Map(currentList.map((item) => [item.productId, item]));

    const itemsToAdd = Array.isArray(items) ? items : [items];
    itemsToAdd.forEach((item) => {
      const product = kiranaInventoryService.getProductById(item.productId || item.id);
      if (!product) return;

      const suggestedQty = Math.max(
        1,
        Number(item.quantity) ||
          Math.max(1, (Number(product.targetStock) || (Number(product.minStock) || 10) * 2) - (Number(product.stock) || 0))
      );
      const supplier = item.supplier || product.preferredSupplier || product.supplier || 'General Wholesaler';
      const purchasePrice = Number(product.purchasePrice) || 0;

      map.set(product.id, {
        productId: product.id,
        productName: product.name,
        sku: product.sku,
        unit: product.unitType || 'pcs',
        quantity: suggestedQty,
        purchasePrice,
        estimatedCost: suggestedQty * purchasePrice,
        supplier,
        addedAt: new Date().toISOString(),
        notes: item.notes || ''
      });
    });

    const updated = Array.from(map.values());
    safeStorage.setItem('klyro_kirana_reorder_list', JSON.stringify(updated));
    return updated;
  },

  updateReorderListItem: (productId, updates) => {
    const list = kiranaInventoryService.getReorderList();
    const updated = list.map((item) => {
      if (item.productId === productId || String(item.productId) === String(productId)) {
        const qty = updates.quantity !== undefined ? Math.max(0.1, Number(updates.quantity)) : item.quantity;
        const price = updates.purchasePrice !== undefined ? Number(updates.purchasePrice) : item.purchasePrice;
        return {
          ...item,
          ...updates,
          quantity: qty,
          purchasePrice: price,
          estimatedCost: qty * price
        };
      }
      return item;
    });
    safeStorage.setItem('klyro_kirana_reorder_list', JSON.stringify(updated));
    return updated;
  },

  removeFromReorderList: (productId) => {
    const list = kiranaInventoryService.getReorderList();
    const updated = list.filter((item) => item.productId !== productId && String(item.productId) !== String(productId));
    safeStorage.setItem('klyro_kirana_reorder_list', JSON.stringify(updated));
    return updated;
  },

  clearReorderList: () => {
    safeStorage.setItem('klyro_kirana_reorder_list', JSON.stringify([]));
    return [];
  },

  // Group reorder list by supplier with totals
  getSupplierGroupedReorderList: () => {
    const list = kiranaInventoryService.getReorderList();
    const groups = {};

    list.forEach((item) => {
      const sup = item.supplier || 'Unassigned Supplier';
      if (!groups[sup]) {
        groups[sup] = {
          supplierName: sup,
          productsCount: 0,
          totalSuggestedUnits: 0,
          totalEstimatedCost: 0,
          items: []
        };
      }
      groups[sup].productsCount++;
      groups[sup].totalSuggestedUnits += Number(item.quantity) || 0;
      groups[sup].totalEstimatedCost += Number(item.estimatedCost) || 0;
      groups[sup].items.push(item);
    });

    return Object.values(groups).sort((a, b) => b.totalEstimatedCost - a.totalEstimatedCost);
  },

  // Replenish stock when purchase / Stock In is completed from reorder list
  replenishStockFromReorder: (reorderItems, purchaseDetails = {}) => {
    const items = Array.isArray(reorderItems) ? reorderItems : [reorderItems];
    const grnReference = purchaseDetails.invoiceNumber || `GRN-PO-${Date.now().toString().slice(-6)}`;
    const supplier = purchaseDetails.supplier || 'FMCG Wholesaler';

    const replenishedProducts = [];

    items.forEach((item) => {
      const product = kiranaInventoryService.getProductById(item.productId);
      if (!product) return;

      const receivedQty = Math.max(0, Number(item.quantity) || 0);
      const prevStock = Number(product.stock) || 0;
      const newStock = prevStock + receivedQty;

      // Update authoritative stock in product catalog
      kiranaInventoryService.updateProduct(product.id, {
        stock: newStock,
        purchasePrice: item.purchasePrice || product.purchasePrice
      });

      // Record Stock In purchase movement
      kiranaInventoryService.recordStockMovement({
        productId: product.id,
        productName: product.name,
        movementType: 'PURCHASE',
        addedQty: receivedQty,
        deductedQty: 0,
        balanceAfter: newStock,
        notes: `Stock In received from ${supplier}. Invoice/Ref: ${grnReference}`,
        user: purchaseDetails.receivedBy || 'Store Owner'
      });

      // Resolve alert if stock is now healthy
      if (newStock > (Number(product.minStock) || 10)) {
        kiranaInventoryService.resolveAlertEvent(product.id, newStock, grnReference);
      }

      // Remove item from reorder list
      kiranaInventoryService.removeFromReorderList(product.id);

      replenishedProducts.push({
        id: product.id,
        name: product.name,
        prevStock,
        newStock,
        receivedQty
      });
    });

    // Automatically record purchase transaction under the supplier in Supplier Management (unless skipped)
    if (!purchaseDetails.skipSupplierRecord) {
      try {
        const totalPurchaseAmount = items.reduce(
          (sum, it) => sum + (Number(it.quantity || 1) * Number(it.purchasePrice || 0)),
          0
        );
        const itemsDesc = items.map((it) => `${it.productName || 'Product'} (${it.quantity || 1} units)`).join(', ');

        const allSuppliers = kiranaSupplierService.getSuppliers();
        const supMatch = allSuppliers.find(
          (s) => s.name?.toLowerCase() === supplier.toLowerCase()
        );

        kiranaSupplierService.recordPurchase({
          supplierId: supMatch ? supMatch.id : `sup-${Date.now()}`,
          supplierName: supplier,
          invoiceNumber: grnReference,
          purchaseDate: new Date().toISOString().split('T')[0],
          totalAmount: totalPurchaseAmount,
          paidAmount: purchaseDetails.paidAmount !== undefined ? Number(purchaseDetails.paidAmount) : totalPurchaseAmount,
          itemsCount: items.length,
          itemsDescription: itemsDesc || 'Replenished items from reorder cart',
          notes: `Auto-recorded from Stock In replenishment. GRN Ref: ${grnReference}`
        });
      } catch (e) {
        console.warn('Could not auto-record supplier purchase:', e);
      }
    }

    return {
      grnReference,
      supplier,
      replenishedProducts,
      completedAt: new Date().toISOString()
    };
  },

  // Replenish stock directly from purchase receipt
  receivePurchaseGoods: (purchase) => {
    if (!purchase || !Array.isArray(purchase.items) || purchase.items.length === 0) return null;
    const reorderItems = purchase.items.map((it) => ({
      productId: it.productId,
      quantity: Number(it.quantity) || 1,
      purchasePrice: Number(it.purchasePrice) || 0
    }));

    return kiranaInventoryService.replenishStockFromReorder(reorderItems, {
      invoiceNumber: purchase.invoiceNumber,
      supplier: purchase.supplierName,
      paidAmount: purchase.paidAmount,
      skipSupplierRecord: true
    });
  }
};

export default kiranaInventoryService;
