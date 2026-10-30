import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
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
  Coffee,
  Check,
  AlertCircle,
  Tag,
  X,
  Image as ImageIcon,
  Upload,
  Calendar,
  Eye,
  Sliders,
  Utensils,
  ShoppingBag,
  Globe,
  Hash,
  ChevronRight
} from 'lucide-react';
import { inventoryApi } from '../api/inventoryApi';

const DEFAULT_SAMPLE_CATEGORIES = [
  {
    id: 'cat-001',
    code: 'CAT-001',
    name: 'Coffee & Hot Beverages',
    icon: '☕',
    image: '',
    description:
      'A collection of freshly prepared hot coffee and hot beverages, including Espresso, Cappuccino, Latte, Americano, and Hot Chocolate.',
    parentId: null,
    parentName: 'None (Main Category)',
    displayOrder: 1,
    isActive: true,
    availableChannels: ['Dine-in', 'Takeaway', 'Online Ordering'],
    createdAt: '2026-10-27T08:30:00.000Z',
    updatedAt: '2026-10-27T08:30:00.000Z',
    _count: { items: 6 }
  },
  {
    id: 'cat-002',
    code: 'CAT-002',
    name: 'Cold Brews & Frappes',
    icon: '🥤',
    image: '',
    description:
      'Slow-steeped 16-hour cold brews, blended ice frappes, and flavored iced coffees.',
    parentId: null,
    parentName: 'None (Main Category)',
    displayOrder: 2,
    isActive: true,
    availableChannels: ['Dine-in', 'Takeaway', 'Online Ordering'],
    createdAt: '2026-10-27T09:15:00.000Z',
    updatedAt: '2026-10-27T09:15:00.000Z',
    _count: { items: 4 }
  },
  {
    id: 'cat-003',
    code: 'CAT-003',
    name: 'Artisan Bakery & Croissants',
    icon: '🥐',
    image: '',
    description:
      'Freshly baked pure butter croissants, pain au chocolat, sourdough loaves, and cinnamon rolls.',
    parentId: null,
    parentName: 'None (Main Category)',
    displayOrder: 3,
    isActive: true,
    availableChannels: ['Dine-in', 'Takeaway'],
    createdAt: '2026-10-27T10:00:00.000Z',
    updatedAt: '2026-10-27T10:00:00.000Z',
    _count: { items: 5 }
  },
  {
    id: 'cat-004',
    code: 'CAT-004',
    name: 'Gourmet Sandwiches & Toasties',
    icon: '🥪',
    image: '',
    description:
      'Warm toasted paninis, herb sourdough toasties, wraps, and savory cafe bites.',
    parentId: null,
    parentName: 'None (Main Category)',
    displayOrder: 4,
    isActive: true,
    availableChannels: ['Dine-in', 'Takeaway', 'Online Ordering'],
    createdAt: '2026-10-27T11:20:00.000Z',
    updatedAt: '2026-10-27T11:20:00.000Z',
    _count: { items: 3 }
  }
];

export default function AddCategoryPage() {
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'ACTIVE' | 'INACTIVE'
  const [channelFilter, setChannelFilter] = useState('ALL');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState(null);

  // Form Fields (Exact 10 Points Requested)
  const [categoryName, setCategoryName] = useState('');
  const [categoryImage, setCategoryImage] = useState('');
  const [categoryIcon, setCategoryIcon] = useState('☕');
  const [categoryDesc, setCategoryDesc] = useState('');
  const [categoryCode, setCategoryCode] = useState('');
  const [parentCategoryId, setParentCategoryId] = useState('NONE');
  const [displayOrder, setDisplayOrder] = useState(1);
  const [isActive, setIsActive] = useState(true);
  const [availableChannels, setAvailableChannels] = useState(['Dine-in', 'Takeaway', 'Online Ordering']);
  const [createdDateStr, setCreatedDateStr] = useState('');
  const [updatedDateStr, setUpdatedDateStr] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const emojiList = ['☕', '🥤', '🥐', '🥪', '🍰', '🧋', '🍵', '🍕', '🥗', '🍦', '🥯', '🥞'];
  const channelOptions = ['Dine-in', 'Takeaway', 'Online Ordering'];

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    setLoading(true);
    try {
      const data = await inventoryApi.getCategories();
      if (Array.isArray(data) && data.length > 0) {
        const normalized = data.map((c, idx) => ({
          id: c.id || `cat-${idx + 1}`,
          code: c.code || `CAT-00${idx + 1}`,
          name: c.name || 'Unnamed Category',
          icon: c.icon || '☕',
          image: c.image || '',
          description: c.description || c.desc || '',
          parentId: c.parentId || null,
          parentName: c.parentName || 'None (Main Category)',
          displayOrder: c.displayOrder || idx + 1,
          isActive: c.isActive !== false,
          availableChannels: c.availableChannels || ['Dine-in', 'Takeaway', 'Online Ordering'],
          createdAt: c.createdAt || new Date().toISOString(),
          updatedAt: c.updatedAt || new Date().toISOString(),
          _count: c._count || { items: 0 }
        }));
        setCategories(normalized);
      } else {
        setCategories(DEFAULT_SAMPLE_CATEGORIES);
        try {
          localStorage.setItem('klyro_item_categories', JSON.stringify(DEFAULT_SAMPLE_CATEGORIES));
        } catch {}
      }
    } catch (err) {
      console.warn('Error loading categories:', err);
      setCategories(DEFAULT_SAMPLE_CATEGORIES);
    } finally {
      setLoading(false);
    }
  };

  const generateNextCode = (list) => {
    const count = list.length + 1;
    return `CAT-${String(count).padStart(3, '0')}`;
  };

  const handleOpenAddModal = () => {
    setIsEditing(false);
    setEditingId(null);
    setCategoryName('');
    setCategoryImage('');
    setCategoryIcon('☕');
    setCategoryDesc('');
    setCategoryCode(generateNextCode(categories));
    setParentCategoryId('NONE');
    setDisplayOrder(categories.length + 1);
    setIsActive(true);
    setAvailableChannels(['Dine-in', 'Takeaway', 'Online Ordering']);
    const now = new Date().toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
    setCreatedDateStr(now);
    setUpdatedDateStr(now);
    setErrorMessage('');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (cat) => {
    setIsEditing(true);
    setEditingId(cat.id);
    setCategoryName(cat.name.replace(/^[\p{Emoji}\s]+/u, '').trim() || cat.name);
    setCategoryImage(cat.image || '');
    setCategoryIcon(cat.icon || '☕');
    setCategoryDesc(cat.description || '');
    setCategoryCode(cat.code || 'CAT-001');
    setParentCategoryId(cat.parentId || 'NONE');
    setDisplayOrder(cat.displayOrder || 1);
    setIsActive(cat.isActive !== false);
    setAvailableChannels(cat.availableChannels || ['Dine-in', 'Takeaway', 'Online Ordering']);
    setCreatedDateStr(
      cat.createdAt
        ? new Date(cat.createdAt).toLocaleString('en-IN', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          })
        : 'Auto'
    );
    setUpdatedDateStr(
      new Date().toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    );
    setErrorMessage('');
    setIsModalOpen(true);
  };

  const toggleChannel = (ch) => {
    if (availableChannels.includes(ch)) {
      if (availableChannels.length === 1) {
        setErrorMessage('At least one sales channel must be selected.');
        return;
      }
      setAvailableChannels(availableChannels.filter((c) => c !== ch));
    } else {
      setAvailableChannels([...availableChannels, ch]);
    }
  };

  const handleImageFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        setCategoryImage(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!categoryName.trim()) {
      setErrorMessage('Category Name is required.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');

    const parent =
      parentCategoryId === 'NONE'
        ? { parentId: null, parentName: 'None (Main Category)' }
        : {
            parentId: parentCategoryId,
            parentName: categories.find((c) => c.id === parentCategoryId)?.name || 'Parent Category'
          };

    const payload = {
      code: categoryCode.trim() || generateNextCode(categories),
      name: `${categoryIcon} ${categoryName.trim()}`,
      description: categoryDesc.trim(),
      image: categoryImage,
      icon: categoryIcon,
      parentId: parent.parentId,
      parentName: parent.parentName,
      displayOrder: Number(displayOrder) || 1,
      isActive: Boolean(isActive),
      availableChannels: availableChannels,
      createdAt: isEditing ? undefined : new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    try {
      if (isEditing && editingId) {
        await inventoryApi.updateCategory(editingId, payload);
        setCategories((prev) =>
          prev.map((c) => (c.id === editingId ? { ...c, ...payload } : c))
        );
        showToast(`Category "${payload.code} - ${categoryName}" updated successfully!`);
      } else {
        const saved = await inventoryApi.createCategory(payload);
        setCategories((prev) => [
          {
            ...payload,
            id: saved.id || `cat-${Date.now()}`,
            _count: { items: 0 }
          },
          ...prev
        ]);
        showToast(`New category "${payload.code} - ${categoryName}" added to Café panel!`);
      }
      setIsModalOpen(false);
    } catch (err) {
      setErrorMessage(err?.message || 'Could not save category');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (cat) => {
    if (!window.confirm(`Are you sure you want to delete category "${cat.code} - ${cat.name}"?`)) return;
    try {
      await inventoryApi.deleteCategory(cat.id);
      setCategories((prev) => prev.filter((c) => c.id !== cat.id));
      showToast(`Category "${cat.name}" deleted.`);
    } catch (err) {
      setErrorMessage('Failed to delete category.');
    }
  };

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 4500);
  };

  const filteredCategories = categories.filter((cat) => {
    const matchesSearch =
      cat.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cat.code?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cat.description?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus =
      statusFilter === 'ALL' ||
      (statusFilter === 'ACTIVE' && cat.isActive) ||
      (statusFilter === 'INACTIVE' && !cat.isActive);

    const matchesChannel =
      channelFilter === 'ALL' ||
      (Array.isArray(cat.availableChannels) && cat.availableChannels.includes(channelFilter));

    return matchesSearch && matchesStatus && matchesChannel;
  });

  const totalCategoriesCount = categories.length;
  const activeCategoriesCount = categories.filter((c) => c.isActive).length;

  return (
    <div className="min-h-screen bg-[#FBF8F3] text-[#291F18] p-4 md:p-6 lg:p-8 font-sans">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Top Header Breadcrumbs & Action Button */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#EAE1D5]">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#9B5123] font-semibold mb-1 uppercase tracking-wider">
              <span>☕ Café Panel</span>
              <span className="text-[#C5B7A8]">/</span>
              <span>1. Inventory System</span>
              <span className="text-[#C5B7A8]">/</span>
              <span className="text-[#645347]">Add Category</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-[#231812] flex items-center gap-2.5">
              <Layers className="w-7 h-7 text-[#B45F28]" />
              <span>Menu Categories</span>
            </h1>
            <p className="text-xs text-[#6B5B50] mt-1 max-w-2xl">
              Create and manage category classifications for your café menu. Click <strong>+ Add New Category</strong> to add new beverage and food groups.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleOpenAddModal}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#A7541E] to-[#C46D32] hover:from-[#924515] hover:to-[#AF5D26] text-white font-bold text-xs tracking-wide shadow-md shadow-[#924515]/20 flex items-center gap-2 transition-all hover:scale-[1.02] ring-1 ring-[#DE9463]/40"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Add New Category</span>
            </button>
          </div>
        </div>

        {/* Success / Error Toasts */}
        {toastMessage && (
          <div className="p-3.5 rounded-xl bg-[#EAF7ED] border border-[#BCE8C6] text-[#1E6B35] text-xs font-semibold flex items-center gap-2.5 shadow-sm animate-in fade-in duration-200">
            <CheckCircle2 className="w-4 h-4 text-[#1E6B35] shrink-0" />
            <span>{toastMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div className="p-3.5 rounded-xl bg-[#FDF0EE] border border-[#F8C8C1] text-[#9A2D23] text-xs font-semibold flex items-center gap-2.5 shadow-sm animate-in fade-in duration-200">
            <AlertCircle className="w-4 h-4 text-[#9A2D23] shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Summary Metric Stats - Creamy Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          <div className="p-4 rounded-2xl bg-white border border-[#EBE2D5] shadow-xs">
            <p className="text-[11px] text-[#7E6D62] font-semibold uppercase tracking-wider">Total Categories</p>
            <p className="text-2xl font-extrabold text-[#231812] mt-1">{totalCategoriesCount}</p>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-[#EBE2D5] shadow-xs">
            <p className="text-[11px] text-[#7E6D62] font-semibold uppercase tracking-wider">Active Status</p>
            <p className="text-2xl font-extrabold text-[#1E6B35] mt-1">{activeCategoriesCount} Active</p>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-[#EBE2D5] shadow-xs">
            <p className="text-[11px] text-[#7E6D62] font-semibold uppercase tracking-wider">Dine-in Enabled</p>
            <p className="text-2xl font-extrabold text-[#B45F28] mt-1">
              {categories.filter((c) => c.availableChannels?.includes('Dine-in')).length} Categories
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-[#EBE2D5] shadow-xs">
            <p className="text-[11px] text-[#7E6D62] font-semibold uppercase tracking-wider">Online Channels</p>
            <p className="text-2xl font-extrabold text-[#0D6E6E] mt-1">
              {categories.filter((c) => c.availableChannels?.includes('Online Ordering')).length} Channels
            </p>
          </div>
        </div>

        {/* Filter and Search Bar */}
        <div className="p-3.5 rounded-2xl bg-white border border-[#EBE2D5] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#9C8C80] absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search category name, code (CAT-001)..."
              className="w-full pl-9 pr-4 py-2 rounded-xl bg-[#FAF7F2] border border-[#DECFC0] text-xs text-[#231812] placeholder-[#A49488] focus:outline-none focus:border-[#B45F28] focus:bg-white transition-all font-medium"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Status Filter */}
            <div className="flex items-center gap-1 bg-[#F4EDE2] p-1 rounded-xl border border-[#E6DAC8] text-xs font-semibold">
              <button
                onClick={() => setStatusFilter('ALL')}
                className={`px-3 py-1 rounded-lg transition-all ${
                  statusFilter === 'ALL' ? 'bg-white text-[#8F4414] shadow-xs font-bold' : 'text-[#6D5D51] hover:text-[#231812]'
                }`}
              >
                All Status
              </button>
              <button
                onClick={() => setStatusFilter('ACTIVE')}
                className={`px-3 py-1 rounded-lg transition-all ${
                  statusFilter === 'ACTIVE' ? 'bg-white text-[#1E6B35] shadow-xs font-bold' : 'text-[#6D5D51] hover:text-[#231812]'
                }`}
              >
                Active
              </button>
              <button
                onClick={() => setStatusFilter('INACTIVE')}
                className={`px-3 py-1 rounded-lg transition-all ${
                  statusFilter === 'INACTIVE' ? 'bg-white text-[#736356] shadow-xs font-bold' : 'text-[#6D5D51] hover:text-[#231812]'
                }`}
              >
                Inactive
              </button>
            </div>

            {/* Channel Filter */}
            <select
              value={channelFilter}
              onChange={(e) => setChannelFilter(e.target.value)}
              className="h-9 px-3 rounded-xl bg-[#FAF7F2] border border-[#DECFC0] text-xs font-semibold text-[#4A3B32] focus:outline-none focus:border-[#B45F28]"
            >
              <option value="ALL">All Channels</option>
              <option value="Dine-in">🍽️ Dine-in</option>
              <option value="Takeaway">🥡 Takeaway</option>
              <option value="Online Ordering">🌐 Online Ordering</option>
            </select>
          </div>
        </div>

        {/* Categories Table in Creamy Aesthetic */}
        <div className="rounded-2xl bg-white border border-[#EBE2D5] overflow-hidden shadow-xs">
          {loading ? (
            <div className="p-12 text-center text-xs text-[#7A695C] animate-pulse">
              Loading café categories...
            </div>
          ) : filteredCategories.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-[#F6EDE2] border border-[#E8DAC8] text-[#A7541E] flex items-center justify-center mx-auto">
                <Layers className="w-7 h-7" />
              </div>
              <h3 className="text-base font-bold text-[#231812]">No Categories Found</h3>
              <p className="text-xs text-[#6B5B50] max-w-sm mx-auto">
                No menu categories match your search or filter. Click below to add a new category.
              </p>
              <button
                onClick={handleOpenAddModal}
                className="mt-2 px-5 py-2.5 rounded-xl bg-[#A7541E] hover:bg-[#8F4414] text-white font-bold text-xs inline-flex items-center gap-1.5 shadow-sm transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Add New Category</span>
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#EBE2D5] bg-[#F7F2EA] text-[#69584C] font-bold uppercase text-[10px] tracking-wider">
                    <th className="py-3.5 px-4 text-center w-28 min-w-[110px]">Code</th>
                    <th className="py-3.5 px-4">Category Name & Details</th>
                    <th className="py-3.5 px-3">Parent</th>
                    <th className="py-3.5 px-3 text-center w-20">Order</th>
                    <th className="py-3.5 px-4">Available For</th>
                    <th className="py-3.5 px-3 text-center w-24">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE7DC]">
                  {filteredCategories.map((cat) => (
                    <tr
                      key={cat.id}
                      className="hover:bg-[#FAF6EF] transition-colors group"
                    >
                      {/* Code */}
                      <td className="py-4 px-4 text-center align-middle whitespace-nowrap w-28 min-w-[110px]">
                        <span className="inline-flex items-center justify-center min-w-[80px] px-2.5 py-1 rounded-lg font-mono font-bold text-xs bg-[#F6EDE2] text-[#A7541E] border border-[#E9D9C7] shadow-2xs tracking-wider">
                          {cat.code}
                        </span>
                      </td>

                      {/* Image/Icon + Name + Description */}
                      <td className="py-4 px-4 align-middle min-w-[280px]">
                        <div className="flex items-center gap-3">
                          {cat.image ? (
                            <img
                              src={cat.image}
                              alt={cat.name}
                              className="w-11 h-11 rounded-xl object-cover border border-[#DFD1C2] shrink-0 shadow-2xs"
                            />
                          ) : (
                            <div className="w-11 h-11 rounded-xl bg-[#F6EDE2] border border-[#E8DAC8] text-[#8F4414] flex items-center justify-center text-xl shrink-0 shadow-2xs">
                              {cat.icon || '☕'}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-bold text-[#231812] text-xs truncate">{cat.name}</p>
                            {cat.description && (
                              <p className="text-[11px] text-[#6B5B50] truncate max-w-md mt-0.5 font-normal">
                                {cat.description}
                              </p>
                            )}
                            <p className="text-[10px] text-[#8F7D70] font-mono mt-0.5">
                              {cat._count?.items ?? 0} item(s) mapped
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Parent Category */}
                      <td className="py-4 px-3 align-middle text-[#4A3B32] font-medium">
                        {cat.parentId ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded bg-[#F4EDE2] text-[#5A493D] text-[10px] font-semibold border border-[#E4D7C5]">
                            {cat.parentName}
                          </span>
                        ) : (
                          <span className="text-[11px] text-[#8C7A6D] font-normal">Main Category</span>
                        )}
                      </td>

                      {/* Display Order */}
                      <td className="py-4 px-3 align-middle text-center w-20">
                        <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#F4EDE2] font-mono text-[11px] font-bold text-[#4A3B32] border border-[#E4D7C5]">
                          #{cat.displayOrder}
                        </span>
                      </td>

                      {/* Available For (Channels) */}
                      <td className="py-4 px-4 align-middle">
                        <div className="flex flex-wrap gap-1">
                          {(cat.availableChannels || []).map((ch) => (
                            <span
                              key={ch}
                              className="px-2 py-0.5 rounded text-[10px] font-semibold bg-[#F5ECE0] text-[#544337] border border-[#E2D4C2]"
                            >
                              {ch === 'Dine-in' && '🍽️ '}
                              {ch === 'Takeaway' && '🥡 '}
                              {ch === 'Online Ordering' && '🌐 '}
                              {ch}
                            </span>
                          ))}
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-4 px-3 align-middle text-center w-24">
                        {cat.isActive ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#EAF7ED] text-[#1E6B35] border border-[#BCE8C6]">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#1E6B35]"></span>
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#EFE7DC] text-[#7A695C]">
                            Inactive
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-4 align-middle text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() =>
                              navigate(
                                `/inventory/items/new?categoryId=${encodeURIComponent(
                                  cat.id
                                )}&categoryName=${encodeURIComponent(cat.name)}`
                              )
                            }
                            className="px-2.5 py-1 rounded-lg bg-[#FAF0E6] hover:bg-[#F4E3D2] text-[#8C4318] border border-[#E5CEBA] text-[11px] font-bold transition-colors flex items-center gap-1"
                            title="Add item under this category"
                          >
                            <PackagePlus className="w-3.5 h-3.5" />
                            <span>Add Item</span>
                          </button>

                          <button
                            onClick={() => handleOpenEditModal(cat)}
                            className="p-1.5 rounded-lg text-[#6D5D51] hover:text-[#231812] hover:bg-[#F2E7D8] transition-colors"
                            title="Edit Category Details"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => handleDelete(cat)}
                            className="p-1.5 rounded-lg text-[#8C7A6D] hover:text-[#A83226] hover:bg-[#FDF0EE] transition-colors"
                            title="Delete Category"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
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
      </div>

      {/* ── MODAL: ADD / EDIT CATEGORY (Creamy Light Theme, All 10 User Fields) ── */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#1A120D]/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="w-full max-w-2xl bg-[#FCFAF7] border border-[#E2D5C3] rounded-3xl shadow-2xl overflow-hidden my-8">
            {/* Modal Header */}
            <div className="p-5 border-b border-[#EAE0D2] bg-[#F7F1E7] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#EFE3D3] border border-[#E2D2BE] flex items-center justify-center text-[#8D4B20]">
                  <FolderPlus className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-[#231812]">
                    {isEditing ? 'Edit Category' : 'Add New Category'}
                  </h2>
                  <p className="text-[11px] text-[#69584C]">
                    Fill in the menu category details below. Fields with * are required.
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsModalOpen(false)}
                className="p-2 rounded-xl text-[#7A695C] hover:text-[#231812] hover:bg-[#EAE0D2] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[75vh] overflow-y-auto scrollbar-thin scrollbar-thumb-[#D8C9B8]">
              {errorMessage && (
                <div className="p-3.5 rounded-xl bg-[#FDF0EE] border border-[#F8C8C1] text-[#9A2D23] text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* 1. Category Name */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[#231812] uppercase tracking-wider">
                    1. Category Name <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-[10px] text-[#7A695C]">Displayed to owner & customers</span>
                </div>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-base select-none">{categoryIcon}</span>
                  <input
                    type="text"
                    value={categoryName}
                    onChange={(e) => setCategoryName(e.target.value)}
                    placeholder="e.g. Coffee & Hot Beverages"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-[#D8CABA] text-xs font-semibold text-[#231812] placeholder-[#A49488] focus:outline-none focus:ring-2 focus:ring-[#A7541E]/30 focus:border-[#A7541E] shadow-2xs"
                    required
                  />
                </div>
              </div>

              {/* 2. Category Image / Icon */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[#231812] uppercase tracking-wider">
                    2. Category Image / Icon <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-[10px] text-[#7A695C]">Upload image or choose icon</span>
                </div>

                {/* Emoji / Icon Selector */}
                <div className="flex flex-wrap gap-1.5 p-2 rounded-xl bg-white border border-[#D8CABA] shadow-2xs">
                  {emojiList.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setCategoryIcon(em)}
                      className={`w-9 h-9 rounded-lg text-base flex items-center justify-center transition-all ${
                        categoryIcon === em
                          ? 'bg-[#F6EDE2] border-2 border-[#A7541E] scale-105 shadow-xs'
                          : 'bg-[#FAF6EF] hover:bg-[#F2E7D8] text-[#3E3027]'
                      }`}
                    >
                      {em}
                    </button>
                  ))}
                </div>

                {/* Optional Image Upload */}
                <div className="flex items-center gap-3 pt-1">
                  <label className="cursor-pointer px-3.5 py-2 rounded-xl bg-white hover:bg-[#F7F2EA] border border-[#D8CABA] text-xs text-[#4A3B32] font-semibold flex items-center gap-2 transition-colors shadow-2xs">
                    <Upload className="w-3.5 h-3.5 text-[#A7541E]" />
                    <span>Upload Image File</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageFileChange}
                      className="hidden"
                    />
                  </label>
                  {categoryImage ? (
                    <div className="flex items-center gap-2">
                      <img
                        src={categoryImage}
                        alt="Preview"
                        className="w-9 h-9 rounded-lg object-cover border border-[#A7541E]/60 shadow-xs"
                      />
                      <button
                        type="button"
                        onClick={() => setCategoryImage('')}
                        className="text-[10px] text-[#A83226] font-semibold hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    <span className="text-[11px] text-[#8C7A6D] italic">No image file chosen (icon will represent this category)</span>
                  )}
                </div>
              </div>

              {/* 3. Category Description */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[#231812] uppercase tracking-wider">
                    3. Category Description
                  </label>
                  <span className="text-[10px] text-[#7A695C]">Short explanation of products in category</span>
                </div>
                <textarea
                  rows={2}
                  value={categoryDesc}
                  onChange={(e) => setCategoryDesc(e.target.value)}
                  placeholder="e.g. A collection of freshly prepared hot coffee and hot beverages, including Espresso, Cappuccino, Latte, Americano, and Hot Chocolate."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#D8CABA] text-xs text-[#231812] placeholder-[#A49488] focus:outline-none focus:ring-2 focus:ring-[#A7541E]/30 focus:border-[#A7541E] resize-none font-normal shadow-2xs"
                />
              </div>

              {/* Two Column Grid: 4. Code & 5. Parent Category */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* 4. Category Code */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-[#231812] uppercase tracking-wider">
                      4. Category Code
                    </label>
                    <span className="text-[10px] text-[#7A695C]">Auto-generated identifier</span>
                  </div>
                  <input
                    type="text"
                    value={categoryCode}
                    onChange={(e) => setCategoryCode(e.target.value.toUpperCase())}
                    placeholder="CAT-001"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#D8CABA] text-xs font-mono font-bold text-[#A7541E] placeholder-[#A49488] focus:outline-none focus:border-[#A7541E] shadow-2xs"
                    required
                  />
                </div>

                {/* 5. Parent Category */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-[#231812] uppercase tracking-wider">
                      5. Parent Category
                    </label>
                    <span className="text-[10px] text-[#7A695C]">Only for subcategories</span>
                  </div>
                  <select
                    value={parentCategoryId}
                    onChange={(e) => setParentCategoryId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#D8CABA] text-xs font-semibold text-[#231812] focus:outline-none focus:border-[#A7541E] shadow-2xs"
                  >
                    <option value="NONE">None (Main Category)</option>
                    {categories
                      .filter((c) => c.id !== editingId)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              {/* Two Column Grid: 6. Display Order & 7. Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* 6. Display Order */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-[#231812] uppercase tracking-wider">
                      6. Display Order
                    </label>
                    <span className="text-[10px] text-[#7A695C]">Position in menu</span>
                  </div>
                  <input
                    type="number"
                    min="1"
                    value={displayOrder}
                    onChange={(e) => setDisplayOrder(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#D8CABA] text-xs font-mono font-bold text-[#231812] focus:outline-none focus:border-[#A7541E] shadow-2xs"
                    required
                  />
                </div>

                {/* 7. Availability Status */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-[#231812] uppercase tracking-wider">
                      7. Availability Status <span className="text-rose-500">*</span>
                    </label>
                    <span className="text-[10px] text-[#7A695C]">Active or Inactive</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => setIsActive(true)}
                      className={`py-2 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 ${
                        isActive
                          ? 'bg-[#1E6B35] text-white border-[#1E6B35] shadow-xs'
                          : 'bg-white border-[#D8CABA] text-[#69584C] hover:text-[#231812]'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Active</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsActive(false)}
                      className={`py-2 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 ${
                        !isActive
                          ? 'bg-[#736356] text-white border-[#736356] shadow-xs'
                          : 'bg-white border-[#D8CABA] text-[#69584C] hover:text-[#231812]'
                      }`}
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Inactive</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* 8. Available For (Channels) */}
              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[#231812] uppercase tracking-wider">
                    8. Available For (Ordering Channels)
                  </label>
                  <span className="text-[10px] text-[#7A695C]">Where this category is offered</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {channelOptions.map((ch) => {
                    const isChecked = availableChannels.includes(ch);
                    return (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => toggleChannel(ch)}
                        className={`p-2.5 rounded-xl border text-xs font-semibold text-center transition-all flex items-center justify-center gap-1.5 ${
                          isChecked
                            ? 'bg-[#FAF0E6] text-[#8C4318] border-[#E5CEBA] shadow-xs ring-1 ring-[#A7541E]/30 font-bold'
                            : 'bg-white border-[#D8CABA] text-[#69584C] hover:text-[#231812]'
                        }`}
                      >
                        {ch === 'Dine-in' && '🍽️'}
                        {ch === 'Takeaway' && '🥡'}
                        {ch === 'Online Ordering' && '🌐'}
                        <span>{ch}</span>
                        {isChecked && <Check className="w-3 h-3 text-[#A7541E] shrink-0 ml-1" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 9 & 10. Automatic Timestamps */}
              <div className="p-3 rounded-xl bg-[#F7F2EA] border border-[#E8DEC8] flex items-center justify-between text-[11px] text-[#69584C] font-mono">
                <div>
                  <span className="font-bold text-[#231812]">9. Created Date: </span>
                  <span>{createdDateStr || 'Auto upon save'}</span>
                </div>
                <div>
                  <span className="font-bold text-[#231812]">10. Updated Date: </span>
                  <span>{updatedDateStr || 'Auto upon save'}</span>
                </div>
              </div>

              {/* Form Action Buttons */}
              <div className="pt-3 border-t border-[#EAE0D2] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#D8CABA] hover:bg-[#F2E7D8] text-[#5A493D] text-xs font-semibold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#A7541E] to-[#C46D32] hover:from-[#924515] hover:to-[#AF5D26] text-white text-xs font-bold shadow-md shadow-[#924515]/20 flex items-center gap-2 transition-all hover:scale-[1.01]"
                >
                  <Check className="w-4 h-4 stroke-[2.5]" />
                  <span>{isSubmitting ? 'Saving Category...' : isEditing ? 'Update Category' : 'Save Category'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
