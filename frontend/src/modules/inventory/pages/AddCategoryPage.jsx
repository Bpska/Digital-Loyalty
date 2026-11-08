import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Layers,
  Plus,
  Search,
  CheckCircle2,
  Trash2,
  Edit3,
  PackagePlus,
  ArrowRight,
  FolderPlus,
  Sparkles,
  Check,
  AlertCircle,
  Tag,
  X,
  Boxes,
  ArrowLeft
} from 'lucide-react';
import { DEFAULT_KIRANA_CATEGORIES } from '@/modules/kirana/pages/KiranaDashboardPage';

export default function AddCategoryPage() {
  const navigate = useNavigate();

  const [categories, setCategories] = useState(() => {
    try {
      const saved = localStorage.getItem('kirana_categories');
      if (saved) return JSON.parse(saved);
    } catch {}
    return DEFAULT_KIRANA_CATEGORIES;
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'ACTIVE' | 'INACTIVE'
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  // 3 Fields Requested by User: 1- Category Name, 2- Category Code, 3- Status (Active / Inactive) + Example Products
  const [categoryForm, setCategoryForm] = useState({
    name: '',
    code: '',
    status: 'ACTIVE',
    exampleProducts: ''
  });

  // Storage and Event Synchronization
  useEffect(() => {
    const handleSync = () => {
      try {
        const saved = localStorage.getItem('kirana_categories');
        if (saved) setCategories(JSON.parse(saved));
      } catch {}
    };
    window.addEventListener('storage', handleSync);
    window.addEventListener('kirana_categories_changed', handleSync);
    return () => {
      window.removeEventListener('storage', handleSync);
      window.removeEventListener('kirana_categories_changed', handleSync);
    };
  }, []);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  const activeCount = useMemo(() => categories.filter((c) => c.status === 'ACTIVE').length, [categories]);
  const inactiveCount = useMemo(() => categories.filter((c) => c.status === 'INACTIVE').length, [categories]);

  // Handle Save Category
  const handleSaveCategory = (e) => {
    e.preventDefault();
    if (!categoryForm.name.trim()) {
      alert('Please enter Category Name.');
      return;
    }

    const code = categoryForm.code.trim() || `CAT-${categoryForm.name.slice(0, 4).toUpperCase().replace(/[^A-Z]/g, '')}`;
    const newCat = {
      id: `cat-${Date.now()}`,
      name: categoryForm.name.trim(),
      code: code.toUpperCase(),
      status: categoryForm.status || 'ACTIVE',
      exampleProducts: categoryForm.exampleProducts.trim() || 'Assorted products',
      icon: '📦'
    };

    const updated = [newCat, ...categories];
    setCategories(updated);
    try {
      localStorage.setItem('kirana_categories', JSON.stringify(updated));
    } catch {}

    window.dispatchEvent(new Event('kirana_categories_changed'));
    window.dispatchEvent(new Event('storage'));

    showToast(`Category "${newCat.name}" added successfully with code "${newCat.code}"!`);
    setCategoryForm({ name: '', code: '', status: 'ACTIVE', exampleProducts: '' });
    setIsModalOpen(false);
  };

  // Toggle Category Status (Active <-> Inactive)
  const handleToggleStatus = (id) => {
    const updated = categories.map((c) => {
      if (c.id !== id) return c;
      const next = c.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
      showToast(`Category "${c.name}" status updated to ${next === 'ACTIVE' ? 'Active' : 'Inactive'}.`);
      return { ...c, status: next };
    });
    setCategories(updated);
    try {
      localStorage.setItem('kirana_categories', JSON.stringify(updated));
    } catch {}
    window.dispatchEvent(new Event('kirana_categories_changed'));
    window.dispatchEvent(new Event('storage'));
  };

  // Delete Category (With safeguard against deleting categories used by products)
  const handleDeleteCategory = (id) => {
    const target = categories.find((c) => c.id === id);
    if (!target) return;

    try {
      const items = JSON.parse(localStorage.getItem('kirana_items') || '[]');
      const inUse = items.filter(
        (it) => it.category && it.category.trim().toLowerCase() === target.name.trim().toLowerCase()
      );
      if (inUse.length > 0) {
        alert(
          `Cannot delete category "${target.name}" because it is currently used by ${inUse.length} product(s) (e.g. "${inUse[0].name}"). Please reassign or delete these products first.`
        );
        return;
      }
    } catch {}

    if (!window.confirm(`Are you sure you want to delete category "${target?.name}"?`)) return;
    const updated = categories.filter((c) => c.id !== id);
    setCategories(updated);
    try {
      localStorage.setItem('kirana_categories', JSON.stringify(updated));
    } catch {}
    window.dispatchEvent(new Event('kirana_categories_changed'));
    window.dispatchEvent(new Event('storage'));
    showToast(`Category "${target?.name}" deleted.`);
  };

  // Auto Generate Code helper
  const handleGenerateCode = () => {
    if (!categoryForm.name.trim()) {
      setCategoryForm((prev) => ({ ...prev, code: `CAT-${Math.floor(100 + Math.random() * 900)}` }));
      return;
    }
    const slug = categoryForm.name
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 5);
    setCategoryForm((prev) => ({ ...prev, code: `CAT-${slug}` }));
  };

  const filteredCategories = useMemo(() => {
    return categories.filter((c) => {
      const matchStatus =
        statusFilter === 'ALL'
          ? true
          : statusFilter === 'ACTIVE'
          ? c.status === 'ACTIVE'
          : c.status === 'INACTIVE';
      const q = searchQuery.toLowerCase().trim();
      const matchQuery =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        (c.exampleProducts && c.exampleProducts.toLowerCase().includes(q));
      return matchStatus && matchQuery;
    });
  }, [categories, statusFilter, searchQuery]);

  return (
    <div className="space-y-6 pb-16 font-sans">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-2xl bg-slate-900 px-5 py-3.5 text-sm font-semibold text-white shadow-2xl border border-slate-800 animate-in fade-in slide-in-from-bottom-3">
          <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Header Breadcrumbs & Action Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-xs text-amber-700 font-semibold mb-1 uppercase tracking-wider">
            <button
              onClick={() => navigate('/kirana/dashboard')}
              className="hover:underline flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Kirana Business Panel
            </button>
            <span className="text-slate-300">/</span>
            <span>3. Product & Stocks</span>
            <span className="text-slate-300">/</span>
            <span className="text-slate-900 font-black">Category</span>
          </div>

          <h1 className="text-2xl md:text-3xl font-black tracking-tight text-slate-900 flex items-center gap-3">
            <Layers className="w-7 h-7 text-amber-600" />
            <span>Product Categories</span>
          </h1>
          <p className="text-xs text-slate-600 mt-1 max-w-2xl">
            Departmental grocery classifications. Configure Category Name, Category Code, and Status (Active / Inactive).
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
            to="/kirana/items/new"
            className="px-4 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-1.5 transition-colors"
          >
            <PackagePlus className="w-4 h-4 text-emerald-600" />
            <span>Add Product</span>
          </Link>

          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs shadow-md shadow-amber-500/20 flex items-center gap-2 transition-all hover:scale-105 active:scale-95"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>+ Add Category</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <p className="text-[11px] text-slate-500 font-bold uppercase tracking-wider">Total Categories</p>
          <p className="text-2xl font-black text-slate-900 mt-1">{categories.length}</p>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <p className="text-[11px] text-slate-500 font-bold uppercase tracking-wider">Active Status</p>
          <p className="text-2xl font-black text-emerald-600 mt-1">{activeCount} Active</p>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <p className="text-[11px] text-slate-500 font-bold uppercase tracking-wider">Inactive Status</p>
          <p className="text-2xl font-black text-rose-600 mt-1">{inactiveCount} Inactive</p>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <p className="text-[11px] text-slate-500 font-bold uppercase tracking-wider">Classification Hub</p>
          <p className="text-2xl font-black text-amber-700 mt-1">FMCG Retail</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search category name, code (CAT-GROC)..."
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500 focus:bg-white transition-all font-medium"
          />
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setStatusFilter('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              statusFilter === 'ALL'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All ({categories.length})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('ACTIVE')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              statusFilter === 'ACTIVE'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Active ({activeCount})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('INACTIVE')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              statusFilter === 'INACTIVE'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Inactive ({inactiveCount})
          </button>
        </div>
      </div>

      {/* Categories Table */}
      <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
        {filteredCategories.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center mx-auto">
              <Layers className="w-7 h-7" />
            </div>
            <h3 className="text-base font-bold text-slate-900">No Categories Found</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              No categories match your search. Click below to add a category.
            </p>
            <button
              onClick={() => setIsModalOpen(true)}
              className="mt-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs inline-flex items-center gap-1.5 shadow-sm transition-all"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>+ Add Category</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-bold uppercase text-[10px] tracking-wider">
                  <th className="py-3.5 px-4 text-center w-28">Category Code</th>
                  <th className="py-3.5 px-4">Category Name</th>
                  <th className="py-3.5 px-4">Example Products</th>
                  <th className="py-3.5 px-4 text-center w-28">Status</th>
                  <th className="py-3.5 px-4 text-right w-36">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCategories.map((cat) => (
                  <tr key={cat.id} className="hover:bg-slate-50/80 transition-colors">
                    {/* 2- Category Code */}
                    <td className="py-4 px-4 text-center align-middle whitespace-nowrap">
                      <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-lg font-mono font-bold text-xs bg-amber-50 text-amber-800 border border-amber-200 shadow-2xs">
                        {cat.code}
                      </span>
                    </td>

                    {/* 1- Category Name */}
                    <td className="py-4 px-4 align-middle">
                      <div className="flex items-center gap-2.5">
                        <span className="text-xl">{cat.icon || '📦'}</span>
                        <span className="font-extrabold text-sm text-slate-900">{cat.name}</span>
                      </div>
                    </td>

                    {/* Example Products */}
                    <td className="py-4 px-4 align-middle">
                      <span className="text-slate-600 font-medium line-clamp-1">
                        {cat.exampleProducts || 'Assorted grocery staples'}
                      </span>
                    </td>

                    {/* 3- Status (Active / Inactive) */}
                    <td className="py-4 px-4 text-center align-middle whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black border ${
                          cat.status === 'ACTIVE'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border-slate-300'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            cat.status === 'ACTIVE' ? 'bg-emerald-500' : 'bg-slate-400'
                          }`}
                        />
                        {cat.status === 'ACTIVE' ? 'Active' : 'Inactive'}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="py-4 px-4 text-right align-middle whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(cat.id)}
                          className={`text-xs font-bold px-2.5 py-1 rounded-lg transition-colors ${
                            cat.status === 'ACTIVE'
                              ? 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                              : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                          }`}
                        >
                          {cat.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteCategory(cat.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                          title="Delete category"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ══════════════════════════════════════════════════════════
          MODAL: ADD CATEGORY (EXACT 3 FIELDS REQUESTED BY USER)
          1. Category Name
          2. Category Code
          3. Status (Active / Inactive)
          + Example Products
      ══════════════════════════════════════════════════════════ */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-amber-600 to-amber-800 px-6 py-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-white/20 border border-white/30 flex items-center justify-center">
                  <Layers className="w-4 h-4 text-amber-100" />
                </div>
                <div>
                  <h3 className="text-base font-bold">Add Category</h3>
                  <p className="text-xs text-amber-100">3. Product & Stocks / Subsection: Category</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-white/80 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Category Suggestions from User's List */}
            <div className="px-6 pt-3.5 pb-1 bg-amber-50/50 border-b border-amber-100">
              <label className="text-[11px] font-bold text-amber-900 uppercase tracking-wider block mb-1.5">
                Quick Category Suggestions:
              </label>
              <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pb-2">
                {[
                  { name: 'Grocery & Staples', code: 'CAT-GROC', ex: 'Atta, Basmati Rice, Toor Dal, Sugar, Salt' },
                  { name: 'Biscuits & Snacks', code: 'CAT-SNACK', ex: 'Parle-G, Good Day, Kurkure, Lays, Rusk' },
                  { name: 'Dairy Products', code: 'CAT-DAIRY', ex: 'Amul Milk, Butter 500g, Paneer, Curd, Cheese' },
                  { name: 'Oil & Ghee', code: 'CAT-OILS', ex: 'Fortune Sunflower Oil 1L, Mustard Oil, Amul Ghee' },
                  { name: 'Personal Care', code: 'CAT-PCARE', ex: 'Dettol Soap 125g, Colgate, Head & Shoulders' },
                  { name: 'Household Items', code: 'CAT-HOUSE', ex: 'Surf Excel Powder, Vim Bar, Harpic, Colin' },
                  { name: 'Beverages', code: 'CAT-BEV', ex: 'Tata Tea, Bru Coffee, Real Juice, Coca-Cola' },
                  { name: 'Spices & Masala', code: 'CAT-SPICE', ex: 'MDH Haldi, Everest Garam Masala, Jeera' },
                  { name: 'Stationery', code: 'CAT-STAT', ex: 'Classmate Notebooks, Pens, Tape, Scissors' },
                  { name: 'Frozen Foods', code: 'CAT-FROZEN', ex: 'McCain French Fries, Green Peas, Ice Cream' }
                ].map((sug, sIdx) => (
                  <button
                    key={sIdx}
                    type="button"
                    onClick={() => setCategoryForm({
                      name: sug.name,
                      code: sug.code,
                      status: 'ACTIVE',
                      exampleProducts: sug.ex
                    })}
                    className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-white hover:bg-amber-100 text-slate-800 border border-amber-200 transition-colors shadow-2xs"
                  >
                    + {sug.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Modal Form: Exact 3 Fields + Examples */}
            <form onSubmit={handleSaveCategory} className="p-6 space-y-4">
              {/* Field 1: Category Name */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  1. Category Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Spices & Masala, Dairy Products, Oil & Ghee..."
                  value={categoryForm.name}
                  onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium"
                />
              </div>

              {/* Field 2: Category Code */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-700">
                    2. Category Code *
                  </label>
                  <button
                    type="button"
                    onClick={handleGenerateCode}
                    className="text-[11px] font-bold text-amber-700 hover:underline flex items-center gap-1"
                  >
                    <Sparkles className="w-3 h-3" /> Auto Generate Code
                  </button>
                </div>
                <input
                  type="text"
                  required
                  placeholder="e.g. CAT-SPICE, CAT-DAIRY, CAT-GROC..."
                  value={categoryForm.code}
                  onChange={(e) => setCategoryForm({ ...categoryForm, code: e.target.value.toUpperCase() })}
                  className="w-full px-3.5 py-2.5 text-sm font-mono font-bold uppercase rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              {/* Field 3: Status (Active / Inactive) */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  3. Status (Active / Inactive) *
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setCategoryForm({ ...categoryForm, status: 'ACTIVE' })}
                    className={`p-3 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-2 transition-all ${
                      categoryForm.status === 'ACTIVE'
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-800 ring-2 ring-emerald-500/20 shadow-xs'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    <span>Active</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCategoryForm({ ...categoryForm, status: 'INACTIVE' })}
                    className={`p-3 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-2 transition-all ${
                      categoryForm.status === 'INACTIVE'
                        ? 'bg-rose-50 border-rose-500 text-rose-800 ring-2 ring-rose-500/20 shadow-xs'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                    <span>Inactive</span>
                  </button>
                </div>
              </div>

              {/* Example Products */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Example Products
                </label>
                <input
                  type="text"
                  placeholder="e.g. Turmeric, Garam Masala, Jeera, Dhaniya Powder"
                  value={categoryForm.exampleProducts}
                  onChange={(e) => setCategoryForm({ ...categoryForm, exampleProducts: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              {/* Modal Actions */}
              <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 text-xs font-extrabold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl shadow-md transition-all active:scale-95 flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4 stroke-[3]" />
                  <span>Add Category</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
