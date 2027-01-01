import CountBadge from '@/shared/components/ui/CountBadge';
import { countSuffix } from '@/shared/utils/countDisplay';
import PageBreadcrumbTrail from '@/shared/components/layout/PageBreadcrumbTrail';
import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import '../components/categoryDialog.css';
import { useInventoryDialog } from '../components/useInventoryDialog';
import { useFormGuard } from '@/shared/hooks/useUnsavedWarning';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import {
  Layers,
  Plus,
  Search,
  CheckCircle2,
  Trash2,
  Edit3,
  PackagePlus,
  FolderPlus,
  Coffee,
  Check,
  AlertCircle,
  X,
  Upload,
  ArrowLeft,
} from 'lucide-react';
import { inventoryApi } from '../api/inventoryApi';
import { compressImage } from '@/shared/utils/compressImage';
import { useAuthStore } from '@/shared/store/authStore';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { brandFoodPanelText, getFoodCategoryPresets, isHybridFoodDiningCategory } from '@/shared/utils/businessPanel';

export default function AddCategoryPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const businessCategory = useMockSessionStore((s) => s.businessCategory) || user?.businessCategory || user?.business?.category || 'CAFE';
  const t = (text) => brandFoodPanelText(text, businessCategory);
  const isHybridDining = isHybridFoodDiningCategory(businessCategory);
  const categorySuggestions = getFoodCategoryPresets(businessCategory);

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'ACTIVE' | 'INACTIVE'
  const [channelFilter, setChannelFilter] = useState('ALL');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const formGuard = useFormGuard(isModalOpen);
  const { panelRef: categoryDialogRef, close: closeDialog } = useInventoryDialog(isModalOpen, setIsModalOpen, formGuard.mayClose);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState(null);

  // Form Fields
  const [categoryName, setCategoryName] = useState('');
  const [categoryImage, setCategoryImage] = useState('');
  const [categoryIcon, setCategoryIcon] = useState('☕');
  const [visualMode, setVisualMode] = useState('image'); // 'image' (1st priority default) | 'icon' (fallback)
  const [categoryDesc, setCategoryDesc] = useState('');
  const [categoryCode, setCategoryCode] = useState('');
  const [parentCategoryId, setParentCategoryId] = useState('NONE');
  const [displayOrder, setDisplayOrder] = useState(1);
  const [isActive, setIsActive] = useState(true);
  const [availableChannels, setAvailableChannels] = useState(['Dine-in', 'Takeaway', 'Online Ordering']);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const emojiList = ['☕', '🧋', '🥐', '🥪', '🍰', '🍵', '🥤', '🍹', '🍕', '🥗', '🍛', '🍚', '🍝', '🍔', '🍽️', '🍦', '🥯', '🥞'];
  const channelOptions = ['Dine-in', 'Takeaway', 'Online Ordering'];

  useEffect(() => {
    loadCategories();
  }, []);

  // "+ Add Category" on the menu page links here with ?new=1 to open the form straight away.
  const [searchParams, setSearchParams] = useSearchParams();
  useEffect(() => {
    if (searchParams.get('new') !== '1') return;
    handleOpenAddModal();
    setSearchParams({}, { replace: true });
  }, [searchParams]);

  const loadCategories = async () => {
    setLoading(true);
    try {
      const data = await inventoryApi.getCategories({ includeInactive: 'true' });
      if (Array.isArray(data) && data.length > 0) {
        const normalized = data.map((c, idx) => ({
          id: c.id,
          code: c.code || `CAT-${String(idx + 1).padStart(3, '0')}`,
          name: c.name || 'Unnamed Category',
          icon: c.icon || '☕',
          image: c.image || '',
          description: c.description || c.desc || '',
          parentId: c.parentId || null,
          parentName: c.parentName || 'None (Main Category)',
          displayOrder: c.displayOrder || idx + 1,
          isActive: c.isActive !== false,
          availableChannels: c.availableChannels || ['Dine-in', 'Takeaway', 'Online Ordering'],
          createdAt: c.createdAt,
          updatedAt: c.updatedAt,
          _count: c._count || { items: 0 },
        }));
        setCategories(normalized);
      } else {
        setCategories([]);
      }
      setErrorMessage('');
    } catch (err) {
      setCategories([]);
      setErrorMessage(err?.message || t('Could not load café menu categories from database.'));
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
    setVisualMode('image');
    setCategoryDesc('');
    setCategoryCode(generateNextCode(categories));
    setParentCategoryId('NONE');
    setDisplayOrder(categories.length + 1);
    setIsActive(true);
    setAvailableChannels(['Dine-in', 'Takeaway', 'Online Ordering']);
    setErrorMessage('');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (cat) => {
    setIsEditing(true);
    setEditingId(cat.id);
    setCategoryName(cat.name.replace(/^[\p{Emoji}\uFE0F\s]+/u, '').trim() || cat.name);
    setCategoryImage(cat.image || '');
    setCategoryIcon(cat.icon || '☕');
    setVisualMode(cat.image ? 'image' : 'icon');
    setCategoryDesc(cat.description || '');
    setCategoryCode(cat.code || 'CAT-001');
    setParentCategoryId(cat.parentId || 'NONE');
    setDisplayOrder(cat.displayOrder || 1);
    setIsActive(cat.isActive !== false);
    setAvailableChannels(cat.availableChannels || ['Dine-in', 'Takeaway', 'Online Ordering']);
    setErrorMessage('');
    setIsModalOpen(true);
  };

  const toggleChannel = (ch) => {
    if (availableChannels.includes(ch)) {
      if (availableChannels.length === 1) {
        setErrorMessage('At least one ordering channel must remain enabled.');
        return;
      }
      setAvailableChannels(availableChannels.filter((c) => c !== ch));
    } else {
      setAvailableChannels([...availableChannels, ch]);
    }
  };

  const handleImageFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      setCategoryImage(await compressImage(file));
      setVisualMode('image');
      setErrorMessage('');
    } catch (err) {
      setErrorMessage(err.message);
    }
  };

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 4000);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!categoryName.trim()) {
      setErrorMessage('Category Name is required.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');

    const cleanName = categoryName.replace(/^[\p{Emoji}\uFE0F\s]+/u, '').trim() || categoryName.trim();
    const parent =
      parentCategoryId === 'NONE'
        ? { parentId: null, parentName: 'None (Main Category)' }
        : {
            parentId: parentCategoryId,
            parentName: categories.find((c) => c.id === parentCategoryId)?.name || 'Parent Category',
          };

    const payload = {
      code: categoryCode.trim() || generateNextCode(categories),
      name: cleanName,
      description: categoryDesc.trim(),
      image: categoryImage,
      icon: categoryIcon,
      parentId: parent.parentId,
      parentName: parent.parentName,
      displayOrder: Number(displayOrder) || 1,
      isActive: Boolean(isActive),
      availableChannels,
    };

    try {
      if (isEditing && editingId) {
        await inventoryApi.updateCategory(editingId, payload);
        showToast(t(`Café category "${cleanName}" updated successfully.`));
      } else {
        await inventoryApi.createCategory(payload);
        showToast(t(`Café category "${cleanName}" saved to database!`));
      }
      await loadCategories();
      closeDialog();
    } catch (err) {
      setErrorMessage(err?.message || 'Could not save category.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleActive = async (cat) => {
    try {
      const nextActive = !cat.isActive;
      await inventoryApi.updateCategory(cat.id, {
        name: cat.name,
        parentId: cat.parentId || null,
        isActive: nextActive,
        code: cat.code,
        icon: cat.icon,
        image: cat.image,
        description: cat.description,
        displayOrder: cat.displayOrder,
        availableChannels: cat.availableChannels,
      });
      await loadCategories();
      showToast(`Category "${cat.name}" marked ${nextActive ? 'Active' : 'Inactive'}.`);
    } catch (err) {
      setErrorMessage(err?.message || 'Could not update category status.');
    }
  };

  const handleDelete = async (cat) => {
    if ((cat._count?.items ?? 0) > 0) {
      alert(
        `Cannot delete "${cat.name}" because ${cat._count.items} menu item(s) belong to this category. Reassign or archive those items first.`,
      );
      return;
    }
    if (!window.confirm(t(`Archive / delete café category "${cat.name}"?`))) return;
    try {
      await inventoryApi.deleteCategory(cat.id);
      await loadCategories();
      showToast(`Category "${cat.name}" archived.`);
    } catch (err) {
      setErrorMessage(err?.message || 'Failed to delete category.');
    }
  };

  const filteredCategories = categories.filter((cat) => {
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      cat.name?.toLowerCase().includes(q) ||
      cat.code?.toLowerCase().includes(q) ||
      cat.description?.toLowerCase().includes(q);

    const matchesStatus =
      statusFilter === 'ALL' ||
      (statusFilter === 'ACTIVE' && cat.isActive) ||
      (statusFilter === 'INACTIVE' && !cat.isActive);

    const matchesChannel =
      channelFilter === 'ALL' ||
      (Array.isArray(cat.availableChannels) && cat.availableChannels.includes(channelFilter));

    return matchesSearch && matchesStatus && matchesChannel;
  });

  const totalCount = categories.length;
  const activeCount = categories.filter((c) => c.isActive).length;
  const inactiveCount = totalCount - activeCount;

  return (
    <div className="space-y-5 pb-14 text-[#2B1409] font-sans">
      {/* Header & Café Breadcrumb */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#EAD9C8]">
        <div>
          <PageBreadcrumbTrail className="flex items-center gap-2 text-xs text-[#B45309] font-bold mb-1 uppercase tracking-wider">
            <button
              type="button"
              onClick={() => navigate('/restaurant/dashboard')}
              className="hover:underline flex items-center gap-1 text-[#9A4212]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{t('Café Owner Panel')}</span>
            </button>
            <span className="text-[#D2BEAA]">/</span>
            <span>Inventory System</span>
            <span className="text-[#D2BEAA]">/</span>
            <span className="text-[#2B1409] font-extrabold">Menu Categories</span>
          </PageBreadcrumbTrail>

          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-[#2B1409] flex items-center gap-2.5">
            <Layers className="w-7 h-7 text-[#D95D18]" />
            <span>{t('Café Menu Categories')}</span>
          </h1>
          <p className="text-xs text-[#6F5444] mt-1 max-w-2xl">
            {isHybridDining
              ? t('Organize your café beverages, bakery items, starters, main course dishes, combos, and desserts. Categories created here sync directly with your POS & Table QR Menu.')
              : t('Organize your café beverages, bakery items, snacks, and desserts. Categories created here sync directly with your POS & Table QR Menu.')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/inventory/items"
            className="px-4 py-2.5 rounded-xl bg-[#FFFDFB] hover:bg-[#FFF3E6] border border-[#E5D2BF] text-[#3B1A0B] font-bold text-xs flex items-center gap-1.5 transition-colors shadow-2xs"
          >
            <Coffee className="w-4 h-4 text-[#C25216]" />
            <span>All Menu Items</span>
          </Link>

          <Link
            to="/inventory/items/new"
            className="px-4 py-2.5 rounded-xl bg-[#FFFDFB] hover:bg-[#FFF3E6] border border-[#E5D2BF] text-[#3B1A0B] font-bold text-xs flex items-center gap-1.5 transition-colors shadow-2xs"
          >
            <PackagePlus className="w-4 h-4 text-[#15803D]" />
            <span>Add Menu Item</span>
          </Link>

          <button
            type="button"
            onClick={handleOpenAddModal}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#E9641B] to-[#C84B0B] hover:from-[#D85610] hover:to-[#B23F06] text-white font-extrabold text-xs shadow-md shadow-[#E9641B]/25 flex items-center gap-2 transition-all active:scale-95"
          >
            <Plus className="w-4 h-4 stroke-[2.8]" />
            <span>Add category</span>
          </button>
        </div>
      </div>

      {/* Feedback Toasts */}
      {toastMessage && (
        <div className="p-3.5 rounded-2xl bg-[#ECFDF3] border border-[#BBEAD0] text-[#15803D] text-xs font-bold flex items-center gap-2.5 shadow-xs">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {errorMessage && !isModalOpen && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2.5 shadow-xs">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* 4 Café KPI Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] shadow-2xs">
          <p className="text-[11px] text-[#7D6252] font-bold uppercase tracking-wider">Total Categories</p>
          <p className="text-2xl font-black text-[#2B1409] mt-1">{totalCount}</p>
        </div>
        <div className="p-4 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] shadow-2xs">
          <p className="text-[11px] text-[#7D6252] font-bold uppercase tracking-wider">Active on Menu</p>
          <p className="text-2xl font-black text-[#15803D] mt-1">{activeCount} Active</p>
        </div>
        <div className="p-4 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] shadow-2xs">
          <p className="text-[11px] text-[#7D6252] font-bold uppercase tracking-wider">Hidden / Inactive</p>
          <p className="text-2xl font-black text-[#E11D48] mt-1">{inactiveCount} Inactive</p>
        </div>
        <div className="p-4 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] shadow-2xs">
          <p className="text-[11px] text-[#7D6252] font-bold uppercase tracking-wider">Menu Hub</p>
          <p className="text-2xl font-black text-[#C25216] mt-1">{t('Café & F&B')}</p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="p-3.5 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#9A7B69] absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('Search café category (e.g. Hot Coffee, Bakery, CAT-001)...')}
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-[#FAF4EC] border border-[#E5D3C1] text-xs text-[#2B1409] placeholder-[#9C8171] focus:outline-none focus:border-[#D95D18] focus:bg-white transition-all font-medium"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-[#F5ECE2] p-1 rounded-xl border border-[#E6D6C5] text-xs font-bold">
            <button
              type="button"
              onClick={() => setStatusFilter('ALL')}
              className={`px-3 py-1 rounded-lg transition-all ${
                statusFilter === 'ALL' ? 'bg-[#331507] text-white shadow-2xs' : 'text-[#6F5444] hover:text-[#2B1409]'
              }`}
            >
              All {countSuffix(totalCount)}
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('ACTIVE')}
              className={`px-3 py-1 rounded-lg transition-all ${
                statusFilter === 'ACTIVE' ? 'bg-[#15803D] text-white shadow-2xs' : 'text-[#6F5444] hover:text-[#2B1409]'
              }`}
            >
              Active {countSuffix(activeCount)}
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('INACTIVE')}
              className={`px-3 py-1 rounded-lg transition-all ${
                statusFilter === 'INACTIVE' ? 'bg-rose-600 text-white shadow-2xs' : 'text-[#6F5444] hover:text-[#2B1409]'
              }`}
            >
              Inactive {countSuffix(inactiveCount)}
            </button>
          </div>

          <select
            value={channelFilter}
            onChange={(e) => setChannelFilter(e.target.value)}
            className="h-9 px-3 rounded-xl bg-[#FAF4EC] border border-[#E5D3C1] text-xs font-bold text-[#3B1A0B] focus:outline-none focus:border-[#D95D18]"
          >
            <option value="ALL">All Channels</option>
            <option value="Dine-in">🍽️ Dine-in / Table QR</option>
            <option value="Takeaway">🥡 Takeaway</option>
            <option value="Online Ordering">🌐 Online Ordering</option>
          </select>
        </div>
      </div>

      {/* Categories Table */}
      <div className="rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] overflow-hidden shadow-2xs">
        {loading ? (
          <div className="p-12 text-center text-xs font-semibold text-[#7D6252] animate-pulse">
            {t('Loading café categories from database...')}
          </div>
        ) : filteredCategories.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-[#FFF3E6] border border-[#F2D3B5] text-[#C25216] flex items-center justify-center mx-auto">
              <Coffee className="w-7 h-7" />
            </div>
            <h3 className="text-base font-extrabold text-[#2B1409]">
              {totalCount === 0 ? t('No Café Menu Categories Yet') : 'No Matching Categories'}
            </h3>
            <p className="text-xs text-[#6F5444] max-w-md mx-auto">
              {totalCount === 0
                ? isHybridDining
                  ? t('Start by adding your café & restaurant menu categories such as Hot Coffees, Starters & Appetizers, Main Course, Pizzas & Pastas, or Desserts.')
                  : t('Start by adding your café menu categories such as Hot Coffees, Cold Brews, Artisan Bakery, Sandwiches, or Desserts.')
                : 'No categories match your current search or filter.'}
            </p>
            <button
              type="button"
              onClick={handleOpenAddModal}
              className="mt-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#E9641B] to-[#C84B0B] text-white font-extrabold text-xs inline-flex items-center gap-1.5 shadow-sm"
            >
              <Plus className="w-4 h-4 stroke-[2.8]" />
              <span>{t('+ Add Café Category')}</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#EFE2D3] bg-[#F8F1E7] text-[#6F5444] font-extrabold uppercase text-[10px] tracking-wider">
                  <th className="py-3.5 px-4 text-center w-28">Code</th>
                  <th className="py-3.5 px-4">Category Name &amp; Description</th>
                  <th className="py-3.5 px-3 text-center w-24">Items</th>
                  <th className="py-3.5 px-4">Ordering Channels</th>
                  <th className="py-3.5 px-3 text-center w-28">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3E8DC]">
                {filteredCategories.map((cat) => (
                  <tr key={cat.id} className="hover:bg-[#FAF4EC]/70 transition-colors">
                    <td className="py-4 px-4 text-center align-middle whitespace-nowrap">
                      <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-lg font-mono font-bold text-xs bg-[#FFF3E6] text-[#B45309] border border-[#F2D3B5]">
                        {cat.code}
                      </span>
                    </td>

                    <td className="py-4 px-4 align-middle min-w-[260px]">
                      <div className="flex items-center gap-3">
                        {cat.image ? (
                          <img
                            src={cat.image}
                            alt={cat.name}
                            className="w-10 h-10 rounded-xl object-cover border border-[#E5CEB8] shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-xl bg-[#FFF3E6] border border-[#F2D3B5] flex items-center justify-center text-lg shrink-0">
                            {cat.icon || '☕'}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="font-extrabold text-sm text-[#2B1409] truncate">{cat.name}</div>
                          <div className="text-[11px] text-[#7D6252] line-clamp-1">
                            {cat.description || t('Café menu category')}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-3 text-center align-middle whitespace-nowrap">
                      <CountBadge count={cat._count?.items ?? 0} className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#F5ECE2] text-[#5C3A24] font-bold text-[11px]">
                        {cat._count?.items ?? 0} {cat._count?.items === 1 ? 'Dish' : 'Dishes'}
                      </CountBadge>
                    </td>

                    <td className="py-4 px-4 align-middle">
                      <div className="flex flex-wrap gap-1">
                        {(cat.availableChannels || []).map((ch) => (
                          <span
                            key={ch}
                            className="px-2 py-0.5 rounded-md text-[10.5px] font-bold bg-[#FAF4EC] text-[#5C4435] border border-[#E6D5C3]"
                          >
                            {ch === 'Dine-in' && '🍽️ '}
                            {ch === 'Takeaway' && '🥡 '}
                            {ch === 'Online Ordering' && '🌐 '}
                            {ch}
                          </span>
                        ))}
                      </div>
                    </td>

                    <td className="py-4 px-3 text-center align-middle whitespace-nowrap">
                      {cat.isActive ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold bg-[#ECFDF3] text-[#15803D] border border-[#BBEAD0]">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A]" />
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-[#F3ECE5] text-[#7D6252] border border-[#E2D4C6]">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#9A7B69]" />
                          Inactive
                        </span>
                      )}
                    </td>

                    <td className="py-4 px-4 text-right align-middle whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            navigate(
                              `/inventory/items/new?categoryId=${encodeURIComponent(
                                cat.id,
                              )}&categoryName=${encodeURIComponent(cat.name)}`,
                            )
                          }
                          className="px-2.5 py-1 rounded-lg bg-[#FFF3E6] hover:bg-[#FFE4C7] text-[#B45309] border border-[#F2D3B5] text-[11px] font-bold transition-colors inline-flex items-center gap-1"
                        >
                          <PackagePlus className="w-3.5 h-3.5" />
                          <span>+ Item</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleToggleActive(cat)}
                          className="px-2.5 py-1 rounded-lg bg-[#F5ECE2] hover:bg-[#EADBC9] text-[#4A2E1B] text-[11px] font-bold transition-colors"
                        >
                          {cat.isActive ? 'Deactivate' : 'Activate'}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleOpenEditModal(cat)}
                          className="p-1.5 rounded-lg text-[#6F5444] hover:text-[#2B1409] hover:bg-[#F5ECE2] transition-colors"
                          title="Edit Category"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(cat)}
                          className="p-1.5 rounded-lg text-[#9A7B69] hover:text-rose-600 hover:bg-rose-50 transition-colors"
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

      {/* Modal: Add / Edit Café Category */}
      {isModalOpen && createPortal(
        <div className="category-dialog-overlay" onClick={event => { if (event.target === event.currentTarget) closeDialog(); }}>
          <div ref={categoryDialogRef} role="dialog" aria-modal="true" aria-labelledby="category-dialog-title" className="category-dialog-panel">
            {/* Modal Header */}
            <div className="category-dialog-header">
              <div className="flex items-center gap-3">
                <div className="category-dialog-heading-icon">
                  <FolderPlus className="w-5 h-5" />
                </div>
                <div>
                  <h2 id="category-dialog-title" className="text-base font-bold">
                    {isEditing ? t('Edit Café Category') : t('Add Café Menu Category')}
                  </h2>
                  <p className="text-[11px]">
                    Organize your menu and choose where this category appears.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => closeDialog()}
                aria-label="Close category dialog" className="category-dialog-close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} onChange={formGuard.onChange} className="category-dialog-form">
              <div className="category-dialog-fields space-y-4">
            {/* Quick Café Category Presets */}
            {!isEditing && (
              <div className="category-dialog-presets">
                <div className="text-[10.5px] font-extrabold uppercase tracking-wider flex items-center gap-1 mb-2">
                  <span>{isHybridDining ? `${t('Quick Café & Restaurant Category Presets:')}` : t('Quick Café Category Presets:')}</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {categorySuggestions.map((sug) => {
                    const localizedName = t(sug.name);
                    return (
                      <button
                        key={sug.code}
                        type="button"
                        onClick={() => {
                          setCategoryName(localizedName);
                          setCategoryCode(sug.code);
                          setCategoryIcon(sug.icon);
                          setCategoryDesc(sug.desc);
                        }}
                        className="category-dialog-preset"
                      >
                        {localizedName}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}


              {errorMessage && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Category Name & Code */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2 space-y-1">
                  <label className="text-xs font-extrabold block">
                    Category Name <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative flex items-center">
                    {categoryImage ? (
                      <img
                        src={categoryImage}
                        alt="Selected category"
                        className="absolute left-2.5 w-6 h-6 rounded-md object-cover border border-black/10"
                      />
                    ) : visualMode === 'icon' ? (
                      <span className="absolute left-3 text-base select-none">{categoryIcon}</span>
                    ) : null}
                    <input
                      type="text"
                      required
                      aria-label="Category name" value={categoryName}
                      onChange={(e) => setCategoryName(e.target.value)}
                      placeholder={
                        isHybridDining
                          ? 'e.g. Hot Coffees, Starters, Main Course, Pizzas & Bakery...'
                          : 'e.g. Hot Coffees, Bakery & Croissants, Cold Brews...'
                      }
                      className={`w-full ${categoryImage || visualMode === 'icon' ? 'pl-10' : 'pl-3.5'} pr-4 py-2.5 rounded-xl border text-xs font-bold focus:outline-none`}
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-extrabold block">Category Code</label>
                  <input
                    type="text"
                    required
                    aria-label="Category code" value={categoryCode}
                    onChange={(e) => setCategoryCode(e.target.value.toUpperCase())}
                    placeholder="CAT-COFF"
                    className="w-full px-3.5 py-2.5 rounded-xl border text-xs font-mono font-bold uppercase focus:outline-none"
                  />
                </div>
              </div>

              {/* Category Photo (Default 1st Priority) & Optional Icon Fallback */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-extrabold block">Category Image &amp; Icon</label>
                  <div className="inline-flex rounded-xl border p-0.5 bg-[#F4F4F5]" style={{ borderColor: 'var(--category-border)' }}>
                    <button
                      type="button"
                      onClick={() => setVisualMode('image')}
                      aria-pressed={visualMode === 'image'}
                      data-category-status
                      className="px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors border border-transparent"
                    >
                      Upload Photo
                    </button>
                    <button
                      type="button"
                      onClick={() => setVisualMode('icon')}
                      aria-pressed={visualMode === 'icon'}
                      data-category-status
                      className="px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors border border-transparent"
                    >
                      Use Icon Instead
                    </button>
                  </div>
                </div>

                {visualMode === 'image' ? (
                  <div className="rounded-xl border border-dashed p-3.5 bg-[#FAFAFA]" style={{ borderColor: 'var(--category-border)' }}>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <label className="cursor-pointer px-4 py-2.5 rounded-xl border text-xs font-bold inline-flex items-center gap-2 transition-colors bg-white shadow-2xs">
                        <Upload className="w-4 h-4" />
                        <span>{categoryImage ? 'Change Category Photo' : 'Upload Category Photo'}</span>
                        <input type="file" aria-label="Upload category photo" accept="image/*" onChange={handleImageFileChange} className="sr-only" />
                      </label>
                      {categoryImage ? (
                        <div className="flex items-center gap-2.5">
                          <img
                            src={categoryImage}
                            alt="Preview"
                            className="w-11 h-11 rounded-xl object-cover border"
                          />
                          <button
                            type="button"
                            onClick={() => setCategoryImage('')}
                            className="text-[11px] text-rose-600 font-bold hover:underline"
                          >
                            Remove
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-500">
                          Recommended: Upload a category photo, or switch to &ldquo;Use Icon Instead&rdquo;.
                        </span>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="category-dialog-icon-picker flex flex-wrap gap-1.5 p-2 rounded-xl border">
                      {emojiList.map((em) => (
                        <button
                          key={em}
                          type="button"
                          onClick={() => setCategoryIcon(em)}
                          aria-label={`Category icon ${em}`} aria-pressed={categoryIcon === em}
                          className={`category-dialog-icon w-9 h-9 rounded-lg text-base flex items-center justify-center transition-all ${
                            categoryIcon === em
                              ? ' border-2 scale-105 shadow-xs'
                              : ''
                          }`}
                        >
                          {em}
                        </button>
                      ))}
                    </div>
                    {categoryImage && (
                      <p className="text-[11px] text-slate-500 flex items-center justify-between gap-2">
                        <span>Uploaded photo is currently attached (takes priority unless removed).</span>
                        <button type="button" onClick={() => setCategoryImage('')} className="text-rose-600 font-bold hover:underline">
                          Remove Photo
                        </button>
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Description */}
              <div className="space-y-1">
                <label className="text-xs font-extrabold block">Description</label>
                <textarea
                  rows={2}
                  aria-label="Category description" value={categoryDesc}
                  onChange={(e) => setCategoryDesc(e.target.value)}
                  placeholder={
                    isHybridDining
                      ? 'e.g. Freshly roasted coffees, gourmet starters, signature curries, wood-fired pizzas & desserts.'
                      : 'e.g. Freshly roasted espresso beverages, cappuccinos, lattes and signature brews.'
                  }
                  className="w-full px-3.5 py-2 rounded-xl border text-xs focus:outline-none resize-none"
                />
              </div>

              {/* Display Order & Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-extrabold block">Menu Display Order</label>
                  <input
                    type="number"
                    min="1"
                    aria-label="Menu display order" value={displayOrder}
                    onChange={(e) => setDisplayOrder(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border text-xs font-bold focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-extrabold block">Status</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setIsActive(true)} aria-pressed={isActive} data-category-status
                      className="py-2 rounded-xl text-xs font-extrabold border flex items-center justify-center gap-1.5"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Active</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsActive(false)} aria-pressed={!isActive} data-category-status
                      className="py-2 rounded-xl text-xs font-extrabold border flex items-center justify-center gap-1.5"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Inactive</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Available Channels */}
              <div className="space-y-1.5">
                <label className="text-xs font-extrabold block">Available Ordering Channels</label>
                <div className="grid grid-cols-1 min-[420px]:grid-cols-3 gap-2">
                  {channelOptions.map((ch) => {
                    const checked = availableChannels.includes(ch);
                    return (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => toggleChannel(ch)} aria-pressed={checked} data-category-channel
                        className="p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
                      >
                        <span>
                          {ch === 'Dine-in' ? '🍽️' : ch === 'Takeaway' ? '🥡' : '🌐'} {ch}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              </div>
              <div className="category-dialog-actions">
                <button
                  type="button"
                  onClick={() => closeDialog()}
                  className="px-4 py-2.5 rounded-xl border text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="category-dialog-save"
                >
                  <Check className="w-4 h-4 stroke-[2.5]" />
                  <span>{isSubmitting ? 'Saving...' : isEditing ? 'Update Category' : 'Save Category'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>, document.body
      )}
    </div>
  );
}
