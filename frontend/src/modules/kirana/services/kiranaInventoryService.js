/**
 * Centralized Kirana Inventory & Product Service
 * Single Source of Truth for:
 * - Products & Catalog
 * - Stock Balances & Real-Time Quantities
 * - Stock Movement History (Audit Trail)
 * - Physical Stock Adjustments & Reconciliation
 * - Stock In (Purchases) & Stock Out (Damages/Expiry)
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
    stock: 5, // LOW STOCK (minStock is 10)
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
    stock: 0, // OUT OF STOCK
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
    stock: 4, // LOW STOCK (minStock is 10)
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
    stock: 0, // OUT OF STOCK & INACTIVE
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

export const INITIAL_STOCK_MOVEMENTS = [
  {
    id: 'mov-init-1',
    productId: 'item-1',
    productName: 'Aashirvaad Shudh Chakki Atta 5kg',
    sku: 'SKU-GROC-101',
    movementType: 'OPENING_STOCK',
    previousQty: 0,
    addedQty: 50,
    deductedQty: 0,
    newQty: 50,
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
    id: 'mov-init-3',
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
    id: 'mov-init-4',
    productId: 'item-2',
    productName: 'Fortune Sunlite Refined Sunflower Oil 1L',
    sku: 'SKU-OILS-204',
    movementType: 'DAMAGED_STOCK',
    previousQty: 30,
    addedQty: 0,
    deductedQty: 2,
    newQty: 28,
    reference: 'DMG-2026-004',
    reason: 'Pouch Leakage during unboxing',
    remarks: 'Written off from shelf display',
    user: 'Inventory Manager',
    timestamp: '2026-11-02T11:45:00.000Z'
  },
  {
    id: 'mov-init-5',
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
    id: 'mov-init-6',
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
    window.dispatchEvent(new Event('storage'));
  }
}

export const kiranaInventoryService = {
  // ── 1. PRODUCTS & CATALOGUE ──────────────────────────────────────────

  getProducts: () => {
    try {
      const saved = localStorage.getItem('kirana_items');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    // Seed initial products if storage empty
    try {
      localStorage.setItem('kirana_items', JSON.stringify(INITIAL_PRODUCTS));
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
      localStorage.setItem('kirana_items', JSON.stringify(updated));
    } catch {}

    // Also register into kirana_custom_products for instant POS terminal sync
    try {
      const customSaved = localStorage.getItem('kirana_custom_products');
      const customList = customSaved ? JSON.parse(customSaved) : [];
      localStorage.setItem('kirana_custom_products', JSON.stringify([newProduct, ...customList]));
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
      localStorage.setItem('kirana_items', JSON.stringify(products));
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
      localStorage.setItem('kirana_items', JSON.stringify(filtered));
    } catch {}

    broadcastInventoryChange();
    return true;
  },

  archiveProduct: (id) => {
    return kiranaInventoryService.updateProduct(id, { status: 'Inactive', isArchived: true });
  },

  // ── 2. STOCK RECONCILIATION & ADJUSTMENTS ────────────────────────────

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
    const products = kiranaInventoryService.getProducts();
    const target = products.find((p) => p.id === productId || String(p.id) === String(productId));
    if (!target) throw new Error('Product not found.');

    const deductQty = Math.max(1, Number(quantity));
    const prevQty = Number(target.stock) || 0;

    if (prevQty < deductQty) {
      throw new Error(`Insufficient stock. Current stock is ${prevQty} ${target.unitType}, cannot write off ${deductQty} ${target.unitType}.`);
    }

    const newQty = prevQty - deductQty;

    const updatedProduct = kiranaInventoryService.updateProduct(target.id, {
      stock: newQty,
      __allowDirectStockOverwrite: true
    });

    let movementType = 'OTHER_STOCK_OUT';
    const lowerReason = (reason || '').toLowerCase();
    if (lowerReason.includes('damage') || lowerReason.includes('leakage') || lowerReason.includes('broken')) {
      movementType = 'DAMAGED_STOCK';
    } else if (lowerReason.includes('expir') || lowerReason.includes('rotten')) {
      movementType = 'EXPIRED_STOCK';
    }

    const movement = kiranaInventoryService.recordStockMovement({
      productId: target.id,
      productName: target.name,
      sku: target.sku,
      movementType,
      previousQty: prevQty,
      addedQty: 0,
      deductedQty: deductQty,
      newQty,
      reference: `STKOUT-${Math.floor(1000 + Math.random() * 9000)}`,
      reason: reason || 'Stock Write-off',
      remarks: remarks || `Removed ${deductQty} ${target.unitType} from usable inventory`,
      user: user || 'Store Admin',
      timestamp: new Date().toISOString()
    });

    broadcastInventoryChange();
    return { product: updatedProduct, movement };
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

  // ── 3. STOCK MOVEMENTS (AUDIT TRAIL) ──────────────────────────────────

  getStockMovements: (productId = null) => {
    let movements = [];
    try {
      const saved = localStorage.getItem('kirana_stock_movements');
      if (saved) movements = JSON.parse(saved);
      else {
        movements = INITIAL_STOCK_MOVEMENTS;
        localStorage.setItem('kirana_stock_movements', JSON.stringify(movements));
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
      localStorage.setItem('kirana_stock_movements', JSON.stringify(updated));
    } catch {}

    return newRecord;
  },

  // ── 4. CATEGORIES INTEGRATION ─────────────────────────────────────────

  getCategories: () => {
    try {
      const saved = localStorage.getItem('kirana_categories');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    try {
      localStorage.setItem('kirana_categories', JSON.stringify(DEFAULT_FMCG_CATEGORIES));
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

  // ── 5. DASHBOARD SUMMARY CALCULATIONS ────────────────────────────────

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
  }
};

export default kiranaInventoryService;
