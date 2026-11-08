import { kiranaInventoryService } from '../services/kiranaInventoryService';
import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import {
  Layers,
  Plus,
  Search,
  CheckCircle2,
  Trash2,
  Edit3,
  Tag,
  X,
  Upload,
  Calendar,
  DollarSign,
  AlertCircle,
  ArrowRight,
  ChevronRight,
  PackagePlus,
  Boxes,
  Sparkles,
  Check,
  Store,
  ShoppingBag,
  Smartphone,
  Eye,
  Hash,
  ArrowLeft,
  Filter,
  CheckSquare,
  Square
} from 'lucide-react';
import { DEFAULT_KIRANA_CATEGORIES } from './KiranaDashboardPage';

// Default subcategories suggestions mapped to each Category
const SUBCATEGORY_MAP = {
  'Grocery & Staples': ['Wheat & Atta', 'Basmati Rice', 'Pulses & Dals', 'Sugar & Jaggery', 'Salt & Seasoning', 'Poha & Suji'],
  'Biscuits & Snacks': ['Cream Biscuits', 'Glucose & Marie', 'Potato Chips', 'Namkeen & Bhujia', 'Rusk & Khari', 'Instant Noodles'],
  'Dairy Products': ['Fresh Milk', 'Butter & Spreads', 'Fresh Paneer', 'Curd & Yogurt', 'Cheese Slices', 'Ghee & Dairy Cream'],
  'Oil & Ghee': ['Sunflower Oil', 'Mustard Oil', 'Desi Cow Ghee', 'Refined Soyabean Oil', 'Groundnut Oil', 'Olive Oil'],
  'Personal Care': ['Bathing Soaps', 'Dental Care & Toothpaste', 'Shampoos & Hair Oil', 'Skin Creams & Lotions', 'Deodorants'],
  'Household Items': ['Detergent Powder & Bars', 'Dishwash Liquids & Gels', 'Floor & Toilet Cleaners', 'Mosquito Repellents', 'Garbage Bags'],
  'Beverages': ['Tea & Green Tea', 'Instant Coffee', 'Fruit Juices & Syrups', 'Soft Drinks & Sodas', 'Health Drink Powders'],
  'Spices & Masala': ['Pure Powdered Spices', 'Garam Masala & Blends', 'Whole Khada Masala', 'Hing & Tadka Seeds', 'Ginger Garlic Paste'],
  'Stationery': ['School Notebooks', 'Ball & Gel Pens', 'Pencils & Erasers', 'Tape & Adhesives', 'Glue Sticks & Scissors'],
  'Frozen Foods': ['Frozen Green Peas', 'French Fries & Wedges', 'Veg Patties & Nuggets', 'Ice Creams & Tubs', 'Frozen Parathas']
};

// Seeded retail FMCG items for immediate display and customer app view
const DEFAULT_INITIAL_ITEMS = [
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
    expiryDate: '2027-06-30',
    status: 'Active',
    description: '100% pure whole wheat flour processed with traditional stone-ground chakki. High in dietary fibre.',
    image: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=400&auto=format&fit=crop&q=80'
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
    expiryDate: '2027-04-15',
    status: 'Active',
    description: 'Light and healthy refined sunflower oil enriched with Vitamins A and D. Zero cholesterol.',
    image: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=400&auto=format&fit=crop&q=80'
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
    expiryDate: '2028-12-31',
    status: 'Active',
    description: 'Desh Ka Namak. Pure vacuum evaporated iodised crystal salt.',
    image: 'https://images.unsplash.com/photo-1518110925495-5fe2fda0442c?w=400&auto=format&fit=crop&q=80'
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
    expiryDate: '2026-12-20',
    status: 'Active',
    description: 'Utterly Butterly Delicious pure pasteurised salted table butter.',
    image: 'https://images.unsplash.com/photo-1589985270826-4b7bb135bc9d?w=400&auto=format&fit=crop&q=80'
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
    stock: 65,
    expiryDate: '2027-02-28',
    status: 'Active',
    description: 'Indias favourite instant noodles infused with authentic spices and goodness of iron.',
    image: 'https://images.unsplash.com/photo-1612927601601-6638404737ce?w=400&auto=format&fit=crop&q=80'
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
    expiryDate: '2028-08-30',
    status: 'Active',
    description: 'Superior stain removal technology in 1 wash. Tough stain removal with gentle care.',
    image: 'https://images.unsplash.com/photo-1585421514738-01798e348b17?w=400&auto=format&fit=crop&q=80'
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
    stock: 50,
    expiryDate: '2028-05-30',
    status: 'Active',
    description: '100% better protection from illness causing germs. Trusted antibacterial bar soap.',
    image: 'https://images.unsplash.com/photo-1607006314181-799d08e5e665?w=400&auto=format&fit=crop&q=80'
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
    expiryDate: '2027-11-30',
    status: 'Active',
    description: 'Fluffy daily basmati rice with delightful aroma. Aged for perfect non-sticky grain length.',
    image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&auto=format&fit=crop&q=80'
  }
];

export default function KiranaAddItemPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Load Categories (from localStorage or default 10)
  const [categories, setCategories] = useState(() => {
    try {
      const saved = localStorage.getItem('kirana_categories');
      if (saved) return JSON.parse(saved);
    } catch {}
    return DEFAULT_KIRANA_CATEGORIES;
  });

  // Load Items (from localStorage or default FMCG items)
  const [items, setItems] = useState(() => {
    try {
      const saved = localStorage.getItem('kirana_items');
      if (saved) return JSON.parse(saved);
    } catch {}
    return DEFAULT_INITIAL_ITEMS;
  });

  // Selected Category (Step 1 of Flow)
  const [selectedCategory, setSelectedCategory] = useState(() => {
    const fromParam = searchParams.get('category');
    if (fromParam) return fromParam;
    return 'ALL';
  });

  // Active Tab/View: 'catalogue' | 'add'
  const [activeView, setActiveView] = useState(() => {
    return searchParams.get('action') === 'new' ? 'add' : 'add';
  });

  // Modal / Form state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // ── EXACT FIELDS REQUESTED BY USER ──
  // A. Basic Product Information
  const [productName, setProductName] = useState('');
  const [category, setCategory] = useState('Grocery & Staples');
  const [subcategory, setSubcategory] = useState('Wheat & Atta');
  const [brandName, setBrandName] = useState('');
  const [productSku, setProductSku] = useState('');
  const [barcode, setBarcode] = useState('');
  const [productDescription, setProductDescription] = useState('');
  const [itemImage, setItemImage] = useState('');

  // B. Unit & Packaging Information
  const [unitType, setUnitType] = useState('Bag');
  const [packSize, setPackSize] = useState('5 kg');
  const [purchasePrice, setPurchasePrice] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [mrp, setMrp] = useState('');
  const [openingStock, setOpeningStock] = useState('20');
  const [expiryDate, setExpiryDate] = useState('');

  // E. Product Status (Active / Inactive)
  const [productStatus, setProductStatus] = useState('Active'); // 'Active' | 'Inactive'

  // Image Upload handler
  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        setItemImage(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  // Auto Generate SKU & Barcode helpers
  const handleGenerateSku = () => {
    const catCode = category ? category.slice(0, 4).toUpperCase().replace(/[^A-Z]/g, '') : 'ITEM';
    const rand = Math.floor(100 + Math.random() * 900);
    setProductSku(`SKU-${catCode}-${rand}`);
  };

  const handleGenerateBarcode = () => {
    const ean = `890${Math.floor(1000000000 + Math.random() * 9000000000)}`;
    setBarcode(ean);
  };

  // Sync category changes with subcategories suggestions
  useEffect(() => {
    const suggestions = SUBCATEGORY_MAP[category] || ['General Staple', 'Economy Pack', 'Premium Grade'];
    if (suggestions.length > 0 && !suggestions.includes(subcategory)) {
      setSubcategory(suggestions[0]);
    }
  }, [category]);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 4000);
  };

  // ── Handle Add Item Submission ──
  const handleAddItem = (e) => {
    e.preventDefault();
    if (!productName.trim()) {
      alert('Product Name is required.');
      return;
    }
    if (!purchasePrice) {
      alert('Purchase Price is required.');
      return;
    }

    const finalSku = productSku.trim() || `SKU-${category.slice(0, 4).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
    const finalBarcode = barcode.trim() || `890${Math.floor(1000000000 + Math.random() * 9000000000)}`;
    const pPrice = Number(purchasePrice);
    const sPrice = sellingPrice ? Number(sellingPrice) : Math.round(pPrice * 1.15);
    const finalMrp = mrp ? Number(mrp) : Math.round(sPrice * 1.1);

    const newItem = {
      id: `item-${Date.now()}`,
      name: productName.trim(),
      category,
      subcategory: subcategory.trim() || 'General',
      brand: brandName.trim() || 'Local Store',
      sku: finalSku,
      barcode: finalBarcode,
      unitType: unitType || 'Pkt',
      packSize: packSize.trim() || '1 Unit',
      purchasePrice: pPrice,
      sellingPrice: sPrice,
      mrp: finalMrp,
      stock: Number(openingStock) || 20,
      expiryDate: expiryDate || 'Not Applicable',
      status: productStatus,
      description: productDescription.trim() || `${productName} in ${packSize} packaging.`,
      image: itemImage || 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=400&auto=format&fit=crop&q=80',
      createdAt: new Date().toISOString()
    };

    try {
      const created = kiranaInventoryService.addProduct(newItem);
      setItems(kiranaInventoryService.getProducts());
      showToast(`Product "${created.name}" added successfully under "${category}"! Visible in All Products, POS & Customer App.`);
    } catch (err) {
      alert(err.message);
      return;
    }

    // Reset Form
    setProductName('');
    setBrandName('');
    setProductSku('');
    setBarcode('');
    setPurchasePrice('');
    setSellingPrice('');
    setMrp('');
    setOpeningStock('20');
    setExpiryDate('');
    setProductDescription('');
    setItemImage('');
    setIsModalOpen(false);
  };

  // Toggle item status
  const handleToggleItemStatus = (id) => {
    const updated = items.map((it) => {
      if (it.id !== id) return it;
      const nextStatus = it.status === 'Active' ? 'Inactive' : 'Active';
      showToast(`Item "${it.name}" is now ${nextStatus}.`);
      return { ...it, status: nextStatus };
    });
    setItems(updated);
    try {
      localStorage.setItem('kirana_items', JSON.stringify(updated));
    } catch {}
    window.dispatchEvent(new Event('kirana_items_changed'));
    window.dispatchEvent(new Event('storage'));
  };

  // Delete item
  const handleDeleteItem = (id) => {
    const target = items.find((i) => i.id === id);
    if (!window.confirm(`Are you sure you want to delete "${target?.name}"?`)) return;
    const updated = items.filter((i) => i.id !== id);
    setItems(updated);
    try {
      localStorage.setItem('kirana_items', JSON.stringify(updated));
    } catch {}
    window.dispatchEvent(new Event('kirana_items_changed'));
    window.dispatchEvent(new Event('storage'));
    showToast(`Product "${target?.name}" removed.`);
  };

  // Filtered items
  const filteredItems = useMemo(() => {
    return items.filter((it) => {
      const matchCategory = selectedCategory === 'ALL' || it.category === selectedCategory;
      const q = searchQuery.toLowerCase().trim();
      const matchQuery =
        !q ||
        it.name.toLowerCase().includes(q) ||
        it.brand.toLowerCase().includes(q) ||
        it.sku.toLowerCase().includes(q) ||
        it.barcode.toLowerCase().includes(q);
      return matchCategory && matchQuery;
    });
  }, [items, selectedCategory, searchQuery]);

  // Current subcategory options
  const currentSubcategories = SUBCATEGORY_MAP[category] || ['General Staple', 'Standard Pack'];

  return (
    <div className="space-y-6 pb-20 font-sans">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-2xl bg-slate-950 px-5 py-3.5 text-sm font-semibold text-white shadow-2xl border border-slate-800 animate-in fade-in slide-in-from-bottom-3">
          <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Header Breadcrumbs & Action Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-xs text-amber-700 font-semibold mb-1 uppercase tracking-wider flex-wrap">
            <Link to="/kirana/dashboard" className="hover:underline flex items-center gap-1 text-slate-500">
              <ArrowLeft className="w-3.5 h-3.5" /> Kirana Business Panel
            </Link>
            <span className="text-slate-300">/</span>
            <span>3. Product & Stocks</span>
            <span className="text-slate-300">/</span>
            <span className="text-slate-900 font-black">Add Item</span>
          </div>

          <h1 className="text-2xl md:text-3xl font-black tracking-tight text-slate-900 flex items-center gap-3">
            <PackagePlus className="w-7 h-7 text-emerald-600" />
            <span>Product & Stock / Add Item</span>
          </h1>
          <p className="text-xs text-slate-600 mt-1 max-w-2xl">
            Select an FMCG category, configure item details, packaging, pricing, and barcodes. Items automatically appear on your store counter and customer app.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            to="/kirana/products"
            className="px-4 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-1.5 transition-colors"
          >
            <Boxes className="w-4 h-4 text-amber-600" />
            <span>All Products</span>
          </Link>

          <Link
            to="/kirana/categories"
            className="px-4 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-1.5 transition-colors"
          >
            <Layers className="w-4 h-4 text-amber-600" />
            <span>Manage Categories</span>
          </Link>

          <button
            type="button"
            onClick={() => {
              setIsModalOpen(true);
            }}
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs shadow-md shadow-emerald-600/20 flex items-center gap-2 transition-all hover:scale-105 active:scale-95"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>+ Add Product / Item</span>
          </button>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════
          STEP 1: SELECT CATEGORY (ALL CATEGORIES PRESENTED TO OWNER)
      ══════════════════════════════════════════════════════════════════ */}
      <div className="bg-white rounded-3xl border border-slate-200/90 p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-white text-xs font-black">
                1
              </span>
              <h2 className="text-sm font-black text-slate-900 uppercase tracking-wider">
                Select Category Under Which To Add Item:
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-0.5 ml-8">
              Click a category card below to filter items and pre-fill the Add Item form.
            </p>
          </div>

          <div className="flex items-center gap-2 ml-8 sm:ml-0">
            <button
              type="button"
              onClick={() => setSelectedCategory('ALL')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                selectedCategory === 'ALL'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              All Categories ({items.length})
            </button>
          </div>
        </div>

        {/* Visual Category Cards Carousel/Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-5 gap-2.5 mt-4">
          {categories.map((cat) => {
            const isSelected = selectedCategory === cat.name;
            const count = items.filter((it) => it.category === cat.name).length;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat.name);
                  setCategory(cat.name);
                }}
                className={`p-3 rounded-2xl border text-left transition-all relative flex flex-col justify-between ${
                  isSelected
                    ? 'bg-emerald-50/80 border-emerald-500 ring-2 ring-emerald-500/20 shadow-sm'
                    : 'bg-slate-50/60 border-slate-200 hover:border-emerald-300 hover:bg-white'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xl">{cat.icon || '📦'}</span>
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-white text-slate-600 border border-slate-200">
                      {cat.code}
                    </span>
                  </div>
                  <h4 className="font-extrabold text-xs text-slate-900 mt-2 line-clamp-1">{cat.name}</h4>
                  <p className="text-[10px] text-slate-500 mt-0.5">{count} Product(s)</p>
                </div>

                <div className="mt-2.5 pt-2 border-t border-slate-200/60 flex items-center justify-between text-[10px] font-bold">
                  <span className={isSelected ? 'text-emerald-700' : 'text-slate-500'}>
                    {isSelected ? '✓ Selected' : 'Select'}
                  </span>
                  <span className="text-emerald-600 hover:underline">+ Add</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════
          STEP 2: ADD PRODUCT FORM (DIRECTLY EMBEDDED & IN MODAL)
      ══════════════════════════════════════════════════════════════════ */}
      <div className="bg-white rounded-3xl border-2 border-emerald-500/30 p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-600 text-white text-xs font-black shadow-xs">
              2
            </span>
            <div>
              <h2 className="text-base font-black text-slate-900">
                Add Item Form Under Category: <span className="text-emerald-700 font-extrabold">{category}</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Fill in the details below. Once added, the item will immediately show in the catalogue and customer app.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleGenerateSku}
              className="px-3 py-1.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors flex items-center gap-1"
            >
              <Hash className="w-3.5 h-3.5" /> Auto SKU
            </button>
            <button
              type="button"
              onClick={handleGenerateBarcode}
              className="px-3 py-1.5 text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl transition-colors flex items-center gap-1"
            >
              <Sparkles className="w-3.5 h-3.5" /> Auto Barcode
            </button>
          </div>
        </div>

        {/* ── FORM WITH ALL REQUIRED FIELDS ── */}
        <form onSubmit={handleAddItem} className="mt-5 space-y-6">
          {/* SECTION A: Basic Product Information */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-black text-slate-900 uppercase tracking-wider pb-1 border-b border-slate-100">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span>A. Basic Product Information</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Product Name * */}
              <div className="md:col-span-2">
                <label className="text-xs font-extrabold text-slate-700 block mb-1">
                  Product Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Aashirvaad Shudh Chakki Atta 5kg, Fortune Sunflower Oil 1L..."
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-semibold text-slate-900"
                />
              </div>

              {/* Category * */}
              <div>
                <label className="text-xs font-extrabold text-slate-700 block mb-1">
                  Category *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-bold bg-white text-slate-900"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              {/* Subcategory */}
              <div>
                <label className="text-xs font-extrabold text-slate-700 block mb-1">
                  Subcategory
                </label>
                <input
                  type="text"
                  placeholder="e.g. Wheat & Atta"
                  value={subcategory}
                  onChange={(e) => setSubcategory(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  list="subcategory-suggestions"
                />
                <datalist id="subcategory-suggestions">
                  {currentSubcategories.map((sub, idx) => (
                    <option key={idx} value={sub} />
                  ))}
                </datalist>
                <div className="flex flex-wrap gap-1 mt-1">
                  {currentSubcategories.slice(0, 3).map((sub, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSubcategory(sub)}
                      className="text-[10px] text-emerald-700 hover:underline"
                    >
                      {sub}
                    </button>
                  ))}
                </div>
              </div>

              {/* Brand Name */}
              <div>
                <label className="text-xs font-extrabold text-slate-700 block mb-1">
                  Brand Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Aashirvaad, Tata, Amul, Fortune..."
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                />
              </div>

              {/* Product SKU / Code */}
              <div>
                <label className="text-xs font-extrabold text-slate-700 block mb-1">
                  Product SKU / Code
                </label>
                <input
                  type="text"
                  placeholder="e.g. SKU-GROC-101"
                  value={productSku}
                  onChange={(e) => setProductSku(e.target.value.toUpperCase())}
                  className="w-full px-3.5 py-2 text-sm font-mono font-bold uppercase rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {/* Barcode (Optional) */}
              <div>
                <label className="text-xs font-extrabold text-slate-700 block mb-1">
                  Barcode (Optional)
                </label>
                <input
                  type="text"
                  placeholder="Scan or enter EAN-13 code"
                  value={barcode}
                  onChange={(e) => setBarcode(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm font-mono rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            {/* Upload Item Image & Product Description */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
              {/* Upload Item Image */}
              <div>
                <label className="text-xs font-extrabold text-slate-700 block mb-1">
                  Upload Item Image
                </label>
                <div className="border-2 border-dashed border-slate-300 rounded-2xl p-3 text-center bg-slate-50/50 hover:bg-slate-50 transition-colors">
                  {itemImage ? (
                    <div className="relative inline-block">
                      <img
                        src={itemImage}
                        alt="Product preview"
                        className="w-24 h-24 object-cover rounded-xl border border-slate-200 mx-auto"
                      />
                      <button
                        type="button"
                        onClick={() => setItemImage('')}
                        className="absolute -top-2 -right-2 bg-rose-600 text-white rounded-full p-1 shadow-xs hover:bg-rose-700"
                        title="Remove image"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div>
                      <Upload className="w-6 h-6 text-slate-400 mx-auto mb-1" />
                      <label className="cursor-pointer text-xs font-bold text-emerald-700 hover:underline block">
                        Choose Photo
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleImageUpload}
                          className="hidden"
                        />
                      </label>
                      <p className="text-[10px] text-slate-400 mt-0.5">PNG, JPG up to 5MB</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Product Description */}
              <div className="md:col-span-2">
                <label className="text-xs font-extrabold text-slate-700 block mb-1">
                  Product Description
                </label>
                <textarea
                  rows={3}
                  placeholder="Describe the product for customers and receipt bills (ingredients, grade, packaging specs)..."
                  value={productDescription}
                  onChange={(e) => setProductDescription(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-normal"
                />
              </div>
            </div>
          </div>

          {/* SECTION B: Unit & Packaging Information */}
          <div className="space-y-4 pt-2">
            <div className="flex items-center gap-2 text-xs font-black text-slate-900 uppercase tracking-wider pb-1 border-b border-slate-100">
              <span className="h-2 w-2 rounded-full bg-blue-500" />
              <span>B. Unit & Packaging Information</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3.5">
              {/* Unit Type * */}
              <div>
                <label className="text-xs font-extrabold text-slate-700 block mb-1">
                  Unit Type *
                </label>
                <select
                  value={unitType}
                  onChange={(e) => setUnitType(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white font-bold"
                >
                  <option value="Bag">Bag</option>
                  <option value="Pkt">Pkt</option>
                  <option value="Pouch">Pouch</option>
                  <option value="Bottle">Bottle</option>
                  <option value="Box">Box</option>
                  <option value="Bar">Bar</option>
                  <option value="Kg">Kg</option>
                  <option value="Gram">Gram</option>
                  <option value="Litre">Litre</option>
                  <option value="Ml">Ml</option>
                  <option value="Pcs">Pcs</option>
                  <option value="Tin">Tin</option>
                </select>
              </div>

              {/* Pack Size / Net Quantity */}
              <div>
                <label className="text-xs font-extrabold text-slate-700 block mb-1">
                  Pack Size / Net Qty
                </label>
                <input
                  type="text"
                  placeholder="e.g. 5 kg, 1 L, 500 g"
                  value={packSize}
                  onChange={(e) => setPackSize(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                />
              </div>

              {/* Purchase Price (₹) * */}
              <div>
                <label className="text-xs font-extrabold text-slate-700 block mb-1">
                  Purchase Price (₹) *
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  required
                  placeholder="e.g. 215"
                  value={purchasePrice}
                  onChange={(e) => setPurchasePrice(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-bold text-slate-900 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {/* Selling Price (₹) */}
              <div>
                <label className="text-xs font-extrabold text-slate-700 block mb-1">
                  Selling Price (₹) *
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  placeholder="e.g. 245"
                  value={sellingPrice}
                  onChange={(e) => setSellingPrice(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-bold text-emerald-700 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {/* MRP (₹) */}
              <div>
                <label className="text-xs font-extrabold text-slate-700 block mb-1">
                  MRP (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  placeholder="e.g. 270"
                  value={mrp}
                  onChange={(e) => setMrp(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-bold text-slate-600 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {/* Opening Stock */}
              <div>
                <label className="text-xs font-extrabold text-slate-700 block mb-1">
                  Opening Stock
                </label>
                <input
                  type="number"
                  min="0"
                  placeholder="e.g. 45"
                  value={openingStock}
                  onChange={(e) => setOpeningStock(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-bold text-slate-900 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            {/* Expiry Date (If Applicable) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 pt-1">
              <div>
                <label className="text-xs font-extrabold text-slate-700 block mb-1">
                  Expiry Date (If Applicable)
                </label>
                <input
                  type="date"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                />
              </div>

              <div className="sm:col-span-1 md:col-span-3 flex items-end gap-2 pb-1">
                <span className="text-[11px] font-bold text-slate-500">Quick Expiry:</span>
                {[
                  { label: '+6 Months', months: 6 },
                  { label: '+1 Year', months: 12 },
                  { label: '+2 Years', months: 24 }
                ].map((exp, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      const d = new Date();
                      d.setMonth(d.getMonth() + exp.months);
                      setExpiryDate(d.toISOString().split('T')[0]);
                    }}
                    className="text-[11px] font-semibold px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                  >
                    {exp.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* SECTION E: Product Status (Active / Inactive) */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-2 text-xs font-black text-slate-900 uppercase tracking-wider pb-1 border-b border-slate-100">
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              <span>E. Product Status</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <button
                type="button"
                onClick={() => setProductStatus('Active')}
                className={`p-3 rounded-2xl border text-xs font-extrabold flex items-center justify-center gap-2 transition-all ${
                  productStatus === 'Active'
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-800 ring-2 ring-emerald-500/20 shadow-xs'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <span>Active (Available in App & POS)</span>
              </button>

              <button
                type="button"
                onClick={() => setProductStatus('Inactive')}
                className={`p-3 rounded-2xl border text-xs font-extrabold flex items-center justify-center gap-2 transition-all ${
                  productStatus === 'Inactive'
                    ? 'bg-rose-50 border-rose-500 text-rose-800 ring-2 ring-rose-500/20 shadow-xs'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                <span>Inactive (Hidden / Out of Stock)</span>
              </button>
            </div>
          </div>

          {/* Form Actions */}
          <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-200">
            <div className="text-xs text-slate-500 font-medium">
              Category: <strong>{category}</strong> · Unit: <strong>{unitType} ({packSize})</strong> · Status:{' '}
              <strong className={productStatus === 'Active' ? 'text-emerald-700' : 'text-rose-700'}>
                {productStatus}
              </strong>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setProductName('');
                  setBrandName('');
                  setProductSku('');
                  setBarcode('');
                  setPurchasePrice('');
                  setSellingPrice('');
                  setMrp('');
                }}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
              >
                Clear Form
              </button>

              <button
                type="submit"
                className="px-6 py-2.5 text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl shadow-lg shadow-emerald-600/30 transition-all hover:scale-105 active:scale-95 flex items-center gap-2"
              >
                <PackagePlus className="w-4 h-4 stroke-[2.5]" />
                <span>+ Add Item to Store & App</span>
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* ══════════════════════════════════════════════════════════════════
          STEP 3: LIVE ITEM CATALOGUE & "SHOWING TO USER IN APP" VIEW
      ══════════════════════════════════════════════════════════════════ */}
      <div className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
                <Store className="w-5 h-5 text-emerald-600" />
                Live Product Catalogue & In-App Customer View
              </h2>
              <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                {filteredItems.length} Products Available
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              These items are synced in real-time across your Kirana barcode POS and mobile customer app.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search by name, SKU, or brand..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50"
              />
            </div>
          </div>
        </div>

        {/* Item Cards Display: Store View + Mobile App View */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-5">
          {filteredItems.map((it) => (
            <div
              key={it.id}
              className={`rounded-2xl border transition-all flex flex-col justify-between overflow-hidden ${
                it.status === 'Active'
                  ? 'bg-white border-slate-200 hover:border-emerald-300 shadow-2xs hover:shadow-md'
                  : 'bg-slate-50/70 border-slate-200 opacity-75'
              }`}
            >
              {/* Product Card Header Image & Badges */}
              <div className="relative p-3 pb-0">
                <div className="h-36 w-full rounded-xl bg-slate-100 overflow-hidden relative border border-slate-200/60">
                  <img
                    src={it.image}
                    alt={it.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                  {/* Status Badge */}
                  <span
                    className={`absolute top-2 left-2 text-[10px] font-black px-2 py-0.5 rounded-full shadow-xs ${
                      it.status === 'Active'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-700 text-slate-200'
                    }`}
                  >
                    ● {it.status}
                  </span>

                  {/* Stock Badge */}
                  <span className="absolute top-2 right-2 text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/95 text-slate-900 border border-slate-200 shadow-xs">
                    Stock: {it.stock} {it.unitType}
                  </span>
                </div>
              </div>

              {/* Product Details */}
              <div className="p-3.5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-[10px] font-mono font-semibold text-slate-500 mb-1">
                    <span>{it.brand}</span>
                    <span className="bg-slate-100 px-1 rounded">{it.sku}</span>
                  </div>

                  <h3 className="font-extrabold text-sm text-slate-900 line-clamp-2">{it.name}</h3>

                  <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                      {it.category}
                    </span>
                    {it.subcategory && (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                        {it.subcategory}
                      </span>
                    )}
                    <span className="text-[10px] font-medium text-slate-500">
                      {it.unitType} ({it.packSize})
                    </span>
                  </div>

                  {it.description && (
                    <p className="text-[11px] text-slate-500 mt-1.5 line-clamp-1 italic">
                      {it.description}
                    </p>
                  )}
                </div>

                {/* Price and App Display Card */}
                <div className="mt-3 pt-2.5 border-t border-slate-100">
                  <div className="flex items-baseline justify-between">
                    <div>
                      <span className="text-base font-black text-slate-900">₹{it.sellingPrice}</span>
                      {it.mrp > it.sellingPrice && (
                        <span className="text-xs text-slate-400 line-through ml-1.5 font-medium">
                          ₹{it.mrp}
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] font-extrabold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                      Purchase: ₹{it.purchasePrice}
                    </span>
                  </div>

                  {it.expiryDate && it.expiryDate !== 'Not Applicable' && (
                    <div className="text-[10px] text-slate-400 mt-1 flex items-center gap-1">
                      <Calendar className="w-3 h-3" /> Expiry: {it.expiryDate}
                    </div>
                  )}

                  {/* Customer App Simulated Pill */}
                  <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleToggleItemStatus(it.id)}
                      className={`text-[11px] font-bold px-2 py-1 rounded-lg transition-colors ${
                        it.status === 'Active'
                          ? 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                          : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      }`}
                    >
                      {it.status === 'Active' ? 'Deactivate' : 'Activate'}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteItem(it.id)}
                      className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                      title="Delete product"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

