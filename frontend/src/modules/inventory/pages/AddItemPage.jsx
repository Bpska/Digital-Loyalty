import { createPortal } from 'react-dom';
import { useInventoryDialog } from '../components/useInventoryDialog';
import { useFormGuard } from '@/shared/hooks/useUnsavedWarning';
import '../components/categoryDialog.css';
import PageBreadcrumbTrail from '@/shared/components/layout/PageBreadcrumbTrail';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { restaurantApi } from '@/modules/restaurant/api/restaurantApi';
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Ban,
  Layers,
  Plus,
  Search,
  CheckCircle2,
  Trash2,
  Edit3,
  Coffee,
  Check,
  AlertCircle,
  Tag,
  X,
  Image as ImageIcon,
  Upload,
  Calendar,
  Eye,
  Utensils,
  ShoppingBag,
  Globe,
  Hash,
  ChevronRight,
  PackagePlus,
  Clock,
  Star,
  ArrowRight,
  FolderPlus,
  Sliders,
  IndianRupee as DollarSign,
  Loader2
} from 'lucide-react';
import { inventoryApi } from '../api/inventoryApi';
import MenuNutritionEditor from '../components/MenuNutritionEditor';
import { emptyNutrition, editNutrition, saveNutrition, NUTRIENTS } from '../utils/menuNutrition';
import SwitchComparisonSection from '../components/SwitchComparisonSection';
import { MENU_PHOTO } from '@/shared/utils/compressImage';
import PhotoCropper from '../components/PhotoCropper';
import { getImageUrl } from '@/core/api/httpClient';
import { useAuthStore } from '@/shared/store/authStore';
import { brandFoodPanelText, getFoodItemTypes, isHybridFoodDiningCategory } from '@/shared/utils/businessPanel';
import { notificationOwnerKey } from '@/shared/notifications/businessNotificationStore';

const CUSTOM_ITEM_TYPE_KEY = '__CUSTOM__';
const MAX_PHOTOS = 6;
const rupees = (value) => `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
// Common choices only; the field also accepts anything typed.
const SERVING_SIZES = [
  ['Drinks', ['90 ml', '150 ml', '180 ml', '240 ml', '300 ml', '350 ml', '450 ml', '500 ml', '750 ml', '1 L']],
  ['By weight', ['50 g', '100 g', '150 g', '200 g', '250 g', '500 g', '1 kg']],
  ['By count', ['1 Piece', '2 Pieces', '4 Pieces', '6 Pieces', '1 Slice', '1 Scoop', '2 Scoops', '1 Plate', '1 Bowl', '1 Cup', '1 Glass', '1 Pot']],
  ['By size', ['Small', 'Regular', 'Medium', 'Large', 'Half', 'Full', 'Serves 2', 'Serves 4']],
];

/** Official Indian FSSAI Veg (green circle in square) & Non-Veg (brown-red triangle in square) marks. */
function FssaiMark({ isVeg = true, size = 16 }) {
  const color = isVeg ? '#15803D' : '#B91C1C';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 18 18"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect x="1.2" y="1.2" width="15.6" height="15.6" rx="2.4" stroke={color} strokeWidth="1.8" fill="#FFFFFF" />
      {isVeg ? (
        <circle cx="9" cy="9" r="4.3" fill={color} />
      ) : (
        <polygon points="9,4 14,13.4 4,13.4" fill={color} />
      )}
    </svg>
  );
}

export default function AddItemPage() {
  const navigate = useNavigate();
  const recipeCategory = useAuthStore((state) => state.user?.businessCategory || state.user?.business?.category || '');
  const [searchParams] = useSearchParams();
  const { user } = useAuthStore();
  const businessCategory = useMockSessionStore((s) => s.businessCategory) || user?.businessCategory || user?.business?.category || 'CAFE';
  const t = (text) => brandFoodPanelText(text, businessCategory);
  const isHybridDining = isHybridFoodDiningCategory(businessCategory);
  const itemTypeOptions = getFoodItemTypes(businessCategory);

  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const formGuard = useFormGuard(isModalOpen);
  const { panelRef: itemDialogRef, close: closeDialog } = useInventoryDialog(isModalOpen, setIsModalOpen, formGuard.mayClose);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState(null);

  // Form Fields (Exact 4 Sections from Prompt)
  // Section 1: Basic Information
  const [itemName, setItemName] = useState('');
  const [itemPhotos, setItemPhotos] = useState([]); // first one is the main photo
  const [isHighlight, setIsHighlight] = useState(false);
  const [cropQueue, setCropQueue] = useState(null); // photos waiting to be positioned
  const [itemCategory, setItemCategory] = useState('');
  const [itemDescription, setItemDescription] = useState('');
  const [itemType, setItemType] = useState('Beverage'); // Preset type or CUSTOM_ITEM_TYPE_KEY
  const [customItemType, setCustomItemType] = useState('');
  const [foodPreference, setFoodPreference] = useState('Vegetarian'); // 'Vegetarian' | 'Non-Vegetarian'
  const [servingSize, setServingSize] = useState('');

  // Section 2: Pricing Details
  const [sellingPrice, setSellingPrice] = useState('');
  const [discountPercent, setDiscountPercent] = useState('');
  const [discountedPrice, setDiscountedPrice] = useState('');
  const [nutrition, setNutrition] = useState(emptyNutrition);

  // Section 3: Ingredients & Customization
  const [ingredientInput, setIngredientInput] = useState('');
  const [ingredientsList, setIngredientsList] = useState([]);
  const [customizationsList, setCustomizationsList] = useState([]);
  const [customizationInput, setCustomizationInput] = useState('');

  // Section 4: Availability
  const [itemStatus, setItemStatus] = useState('Available'); // 'Available' | 'Unavailable'
  const [availableFor, setAvailableFor] = useState(['Dine-in', 'Takeaway', 'Online Ordering']);

  // Section 5: Switch Comparison
  const [switchEnabled, setSwitchEnabled] = useState(false);
  const [switchWasEnabled, setSwitchWasEnabled] = useState(false);
  const [switchHeadline, setSwitchHeadline] = useState('');
  const [switchCons, setSwitchCons] = useState(['', '']);
  const [switchPros, setSwitchPros] = useState(['', '']);
  const [switchAlternativeIds, setSwitchAlternativeIds] = useState([]);
  const [switchValidationErrors, setSwitchValidationErrors] = useState([]);
  const [editingSwitchMeta, setEditingSwitchMeta] = useState(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [highlightingItemId, setHighlightingItemId] = useState(null);
  const [soldOutIds, setSoldOutIds] = useState(() => new Set());
  const getsPopups = useAuthStore((state) => Boolean(notificationOwnerKey(state.user, state.user?.businessCategory)));
  useEffect(() => {
    restaurantApi.getMenuStock()
      .then((response) => setSoldOutIds(new Set((response?.data ?? response).filter((row) => row.soldOut).map((row) => row.itemId))))
      .catch(() => {});
  }, []);
  const handleToggleSoldOut = async (it) => {
    const soldOut = !soldOutIds.has(it.id);
    try {
      await restaurantApi.setSoldOut(it.id, soldOut);
      setSoldOutIds((current) => { const next = new Set(current); if (soldOut) next.add(it.id); else next.delete(it.id); return next; });
      // Owners and managers get the side popup; other logins get this line instead.
      if (!getsPopups) showToast(soldOut ? `"${it.name}" is sold out for today.` : `"${it.name}" is back in stock.`);
    } catch (err) {
      showToast(err?.message || 'Could not update this item.');
    }
  };
  const [toastMessage, setToastMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const channelOptions = ['Dine-in', 'Takeaway', 'Online Ordering'];
  const commonCustomizations = [
    'Extra Shot',
    'Extra Hot',
    'Alternative Milk (Oat/Almond)',
    'Sugar Level (0%/50%/100%)',
    'Vanilla Syrup',
    'Caramel Drizzle',
    'Whipped Cream',
    'Ice Level (Less/Normal)'
  ];

  useEffect(() => {
    loadData();
  }, [searchParams]);

  const loadData = async () => {
    setLoading(true);
    try {
      // 1. Fetch Categories
      const cats = await inventoryApi.getCategories();
      const activeCats = Array.isArray(cats) ? cats : [];
      setCategories(activeCats);

      // Determine initial active category ('ALL' auto-selected by default unless URL specifies a category)
      const paramCatId = searchParams.get('categoryId');
      const paramCatName = searchParams.get('categoryName');
      const match =
        paramCatId || paramCatName
          ? activeCats.find(
            (c) =>
              c.id === paramCatId ||
              (paramCatName && c.name?.toLowerCase().includes(paramCatName.toLowerCase()))
          )
          : null;

      if (match) {
        setSelectedCategoryId(match.id);
      } else {
        setSelectedCategoryId((prev) =>
          prev && prev !== 'ALL' && activeCats.some((c) => c.id === prev) ? prev : 'ALL'
        );
      }

      // 2. Fetch Items
      const savedItems = await inventoryApi.getItems({ isActive: 'all' });
      // Deleted items are archived on the server; they do not belong on the menu screen.
      setItems(Array.isArray(savedItems) ? savedItems.filter(item => item.isActive !== false).map(item => {
        const details = item.variants?.[0]?.attributes?.menu || {};
        return {
          ...item, ...details, categoryName: item.category?.name || '',
          sellingPrice: details.sellingPrice || item.variants?.[0]?.prices?.[0]?.price || item.mrp || '',
          status: item.isActive ? 'Available' : 'Unavailable', foodPreference: details.foodPreference || (item.isVeg === false ? 'Non-Vegetarian' : 'Vegetarian')
        };
      }) : []);
    } catch (err) {
      setItems([]);
      setErrorMessage(err?.message || 'Could not load items.');
    } finally {
      setLoading(false);
    }
  };

  const isAllSelected = selectedCategoryId === 'ALL';

  const activeCategory = useMemo(() => {
    if (selectedCategoryId === 'ALL') return null;
    return categories.find((c) => c.id === selectedCategoryId) || null;
  }, [categories, selectedCategoryId]);

  const itemsInActiveCategory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (isAllSelected) {
      return items.filter(
        (it) =>
          !q ||
          it.name?.toLowerCase().includes(q) ||
          it.description?.toLowerCase().includes(q) ||
          it.categoryName?.toLowerCase().includes(q)
      );
    }
    if (!activeCategory) return [];
    return items.filter((it) => {
      const matchCat =
        it.categoryId === activeCategory.id ||
        it.categoryName?.toLowerCase() === activeCategory.name?.toLowerCase() ||
        (it.categoryId && activeCategory.id && it.categoryId.toLowerCase().includes(activeCategory.id.toLowerCase()));

      const matchSearch =
        !q ||
        it.name?.toLowerCase().includes(q) ||
        it.description?.toLowerCase().includes(q);

      return matchCat && matchSearch;
    });
  }, [items, isAllSelected, activeCategory, searchQuery]);

  // Open Modal to Add Item
  const handleOpenAddModal = () => {
    setIsEditing(false);
    setEditingId(null);
    setItemName('');
    setItemPhotos([]);
    setCropQueue(null);
    setIsHighlight(false);
    setItemCategory(activeCategory?.name || (categories[0]?.name ?? ''));
    setItemDescription('');
    setItemType('Beverage');
    setCustomItemType('');
    setFoodPreference('Vegetarian');
    setServingSize('');
    setSellingPrice('');
    setDiscountPercent('');
    setDiscountedPrice('');
    setNutrition(emptyNutrition());
    setIngredientsList([]);
    setCustomizationsList([]);
    setItemStatus('Available');
    setAvailableFor(['Dine-in', 'Takeaway', 'Online Ordering']);
    setSwitchEnabled(false);
    setSwitchWasEnabled(false);
    setSwitchHeadline('');
    setSwitchCons(['', '']);
    setSwitchPros(['', '']);
    setSwitchAlternativeIds([]);
    setSwitchValidationErrors([]);
    setEditingSwitchMeta(null);
    setErrorMessage('');
    setIsModalOpen(true);
  };

  // Open Modal to Edit Item
  const handleOpenEditModal = (it) => {
    setIsEditing(true);
    setEditingId(it.id);
    setItemName(it.name || '');
    setItemPhotos([it.image, ...(it.gallery || [])].filter(Boolean));
    setCropQueue(null);
    setIsHighlight(Boolean(it.isHighlight));
    setItemCategory(it.categoryName || activeCategory?.name || '');
    setItemDescription(it.description || '');
    const loadedType = String(it.itemType || 'Beverage').trim();
    if (itemTypeOptions.includes(loadedType)) {
      setItemType(loadedType);
      setCustomItemType('');
    } else {
      setItemType(CUSTOM_ITEM_TYPE_KEY);
      setCustomItemType(loadedType);
    }
    const normalizedPref =
      it.foodPreference === 'Non-Vegetarian' || it.foodPreference === 'Contains Egg'
        ? 'Non-Vegetarian'
        : 'Vegetarian';
    setFoodPreference(normalizedPref);
    setServingSize(it.servingSize || '');
    const spNum = Number(it.sellingPrice || 0);
    const dpNum = Number(it.discountedPrice || 0);
    setSellingPrice(it.sellingPrice ? String(it.sellingPrice) : '');
    setDiscountedPrice(it.discountedPrice ? String(it.discountedPrice) : '');
    if (spNum > 0 && dpNum > 0 && dpNum < spNum) {
      const pct = Math.round(((spNum - dpNum) / spNum) * 1000) / 10;
      setDiscountPercent(String(pct));
    } else {
      setDiscountPercent('');
    }
    setNutrition(editNutrition(it.nutrition));
    setIngredientsList(it.ingredients || []);
    setCustomizationsList(it.customizations || []);
    setItemStatus(it.status || 'Available');
    setAvailableFor(it.availableChannels || ['Dine-in', 'Takeaway', 'Online Ordering']);
    const hasSwitch = Boolean(it.isSwitchEligible);
    setSwitchEnabled(hasSwitch);
    setSwitchWasEnabled(hasSwitch);
    setSwitchHeadline(it.switchHeadline || '');
    const loadedCons = Array.isArray(it.switchCons) && it.switchCons.length >= 2 ? it.switchCons : ['', ''];
    const loadedPros = Array.isArray(it.switchPros) && it.switchPros.length >= 2 ? it.switchPros : ['', ''];
    setSwitchCons(loadedCons);
    setSwitchPros(loadedPros);
    setSwitchAlternativeIds(
      Array.isArray(it.switchAlternatives)
        ? it.switchAlternatives.map((rel) => rel.alternativeProductId).filter(Boolean)
        : []
    );
    setSwitchValidationErrors([]);
    setEditingSwitchMeta(
      it.isSwitchEligible
        ? it.switchApproved
          ? { label: 'Live', cls: 'bg-emerald-100 text-emerald-800 border border-emerald-200' }
          : { label: 'In review', cls: 'bg-amber-100 text-amber-800 border border-amber-200' }
        : it.switchRejectionReason
          ? { label: `Rejected: ${it.switchRejectionReason}`, cls: 'bg-rose-100 text-rose-800 border border-rose-200' }
          : null
    );
    setErrorMessage('');
    setIsModalOpen(true);
  };

  // Each chosen photo is positioned by the owner before it is added.
  const handlePhotoFiles = (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    const room = MAX_PHOTOS - itemPhotos.length;
    if (files.length > room) setErrorMessage(`An item can have up to ${MAX_PHOTOS} photos.`);
    const chosen = files.slice(0, room);
    if (chosen.length) setCropQueue({ files: chosen, index: 0 });
  };
  const nextCrop = () => setCropQueue((queue) => (queue && queue.index + 1 < queue.files.length ? { ...queue, index: queue.index + 1 } : null));
  const addCroppedPhoto = (photo) => {
    setItemPhotos((current) => [...current, photo].slice(0, MAX_PHOTOS));
    nextCrop();
  };
  const cancelCrop = useCallback(() => setCropQueue(null), []);

  const toggleAvailableChannel = (ch) => {
    if (availableFor.includes(ch)) {
      if (availableFor.length === 1) {
        setErrorMessage('At least one ordering channel must remain selected.');
        return;
      }
      setAvailableFor(availableFor.filter((c) => c !== ch));
    } else {
      setAvailableFor([...availableFor, ch]);
    }
  };

  const handleAddIngredient = (e) => {
    e.preventDefault();
    if (!ingredientInput.trim()) return;
    if (!ingredientsList.includes(ingredientInput.trim())) {
      setIngredientsList([...ingredientsList, ingredientInput.trim()]);
    }
    setIngredientInput('');
  };

  const handleRemoveIngredient = (ing) => {
    setIngredientsList(ingredientsList.filter((i) => i !== ing));
  };

  const handleAddCustomization = (cust) => {
    if (!customizationsList.includes(cust)) {
      setCustomizationsList([...customizationsList, cust]);
    }
  };

  const handleRemoveCustomization = (cust) => {
    setCustomizationsList(customizationsList.filter((c) => c !== cust));
  };

  const handleSubmitItem = async (e) => {
    e.preventDefault();
    if (!itemName.trim()) {
      setErrorMessage('Item Name is required.');
      return;
    }
    if (!sellingPrice || Number(sellingPrice) <= 0) {
      setErrorMessage('Please enter a valid selling price.');
      return;
    }

    const resolvedItemType = itemType === CUSTOM_ITEM_TYPE_KEY ? customItemType.trim() : itemType;
    if (!resolvedItemType) {
      setErrorMessage('Please enter a custom item type.');
      return;
    }

    if (discountPercent !== '' && (Number(discountPercent) < 0 || Number(discountPercent) >= 100)) {
      setErrorMessage('Discount percentage must be between 0% and 99.9%.');
      return;
    }

    const resolvedDiscountedPrice =
      discountPercent !== '' && Number(discountPercent) > 0
        ? Math.max(1, Math.round(Number(sellingPrice) * (1 - Number(discountPercent) / 100) * 100) / 100)
        : discountedPrice
          ? Number(discountedPrice)
          : null;

    let savedNutrition;
    try { savedNutrition = saveNutrition(nutrition); }
    catch (error) { setErrorMessage(error.message); itemDialogRef.current?.querySelector('.category-dialog-fields')?.scrollTo({ top: 0 }); return; }

    setIsSubmitting(true);
    setErrorMessage('');

    const targetCat =
      categories.find((c) => c.name === itemCategory) ||
      activeCategory ||
      categories[0];

    const payload = {
      name: itemName.trim(),
      image: itemPhotos[0] || '',
      gallery: itemPhotos.slice(1),
      isHighlight,
      icon: targetCat?.icon || '☕',
      categoryId: targetCat?.id || undefined,
      categoryName: targetCat?.name || itemCategory,
      description: itemDescription.trim(),
      itemType: resolvedItemType,
      foodPreference,
      servingSize: servingSize.trim() || 'Standard Portion',
      sellingPrice: Number(sellingPrice),
      discountedPrice: resolvedDiscountedPrice,
      nutrition: savedNutrition,
      ingredients: ingredientsList,
      customizations: customizationsList,
      status: itemStatus,
      availableChannels: availableFor,
      updatedAt: new Date().toISOString()
    };

    try {
      if (resolvedDiscountedPrice !== null && (resolvedDiscountedPrice <= 0 || resolvedDiscountedPrice > Number(sellingPrice))) {
        throw new Error('Discounted price must be positive and no higher than selling price.');
      }
      const branch = useMockSessionStore.getState().getActiveBranch();
      if (!branch?.id) throw new Error('Select an active branch first.');
      const floorResponse = await restaurantApi.getFloorPlan({ branchId: branch.id });
      const floor = floorResponse.data ?? floorResponse;
      const current = items.find(i => i.id === editingId);
      payload.kitchenStationId = current?.kitchenStationId || floor.stations?.[0]?.id;
      if (!payload.kitchenStationId) throw new Error('Complete restaurant setup with a kitchen station first.');
      const swErrors = [];
      const cleanCons = switchCons.map((s) => String(s || '').trim()).filter(Boolean);
      const cleanPros = switchPros.map((s) => String(s || '').trim()).filter(Boolean);
      if (switchEnabled) {
        if (!switchHeadline.trim() || switchHeadline.trim().length > 120) {
          swErrors.push('Switch headline is required (max 120 characters).');
        }
        if (cleanCons.length < 2 || cleanCons.length > 5) {
          swErrors.push('"What it has today" needs 2 to 5 points.');
        }
        if (cleanPros.length < 2 || cleanPros.length > 5) {
          swErrors.push('"Why switch" needs 2 to 5 points.');
        }
        if (switchAlternativeIds.length > 15) {
          swErrors.push('Maximum 15 alternative products allowed.');
        }
        if (swErrors.length > 0) {
          setSwitchValidationErrors(swErrors);
          throw new Error(swErrors[0]);
        }
      }
      setSwitchValidationErrors([]);

      let savedItemId = editingId;
      if (isEditing && editingId) {
        await inventoryApi.updateItem(editingId, payload);
      } else {
        const created = await inventoryApi.addItem(payload);
        savedItemId = created?.id || created?.item?.id || savedItemId;
      }

      let toastText = 'Item saved.';
      if (savedItemId && (switchEnabled || switchWasEnabled)) {
        const swRes = await inventoryApi.updateProductSwitch(savedItemId, {
          enabled: switchEnabled,
          ...(switchEnabled
            ? {
              headline: switchHeadline.trim(),
              cons: cleanCons,
              pros: cleanPros,
              alternativeProductIds: switchAlternativeIds.filter((id) => id !== savedItemId),
            }
            : {}),
        });
        if (switchEnabled) {
          toastText = swRes?.autoApproved || swRes?.approved
            ? 'Live now — Switch comparison is published.'
            : 'Submitted for review — this will go live once approved.';
        } else {
          toastText = 'Item saved and Switch comparison turned off.';
        }
      }

      await loadData();
      window.dispatchEvent(new Event('catalogue_items_changed'));
      showToast(toastText);
      closeDialog();
    } catch (err) {
      setErrorMessage(err?.message || 'Could not save item.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleMenuHighlight = async (it) => {
    if (highlightingItemId) return;
    setHighlightingItemId(it.id);
    setErrorMessage('');
    try {
      await inventoryApi.setMenuHighlight(it.id, !it.isHighlight);
      setItems((prev) => prev.map((row) => (row.id === it.id ? { ...row, isHighlight: !it.isHighlight } : row)));
      showToast(it.isHighlight ? `"${it.name}" removed from menu highlights.` : `"${it.name}" now shows first on your app menu.`);
    } catch (err) {
      setErrorMessage(err?.message || 'Could not update the menu highlight.');
    } finally {
      setHighlightingItemId(null);
    }
  };

  const handleDeleteItem = async (it) => {
    if (!window.confirm(`Are you sure you want to delete "${it.name}"?`)) return;
    try {
      await inventoryApi.deleteItem(it.id);
      setItems((prev) => prev.filter((i) => i.id !== it.id));
      window.dispatchEvent(new Event('catalogue_items_changed'));
      showToast(`Item "${it.name}" removed.`);
    } catch (err) {
      setErrorMessage('Failed to delete item.');
    }
  };

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 4500);
  };

  const categoryOf = (item) => categories.find((c) => c.id === item.categoryId || c.name?.toLowerCase() === item.categoryName?.toLowerCase());
  const countIn = (category) => items.filter((it) => it.categoryId === category.id || it.categoryName?.toLowerCase() === category.name?.toLowerCase()).length;
  const imageSrc = (value) => (value.startsWith('data:') ? value : getImageUrl(value));
  const chips = [{ id: 'ALL', name: 'All items', count: items.length }, ...categories.map((c) => ({ id: c.id, name: c.name, image: c.image, icon: c.icon, count: countIn(c) }))];
  const secondaryButton = 'h-10 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50';
  const iconButton = 'h-9 w-9 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900';

  return (
    <div className="owner-page-container min-h-screen p-3 md:p-4 font-sans text-slate-900">
      <div className="owner-page-container max-w-none mx-auto space-y-3">
        <header className="flex flex-col lg:flex-row lg:flex-wrap lg:items-end gap-3">
          <div className="shrink-0">
            <PageBreadcrumbTrail className="flex items-center gap-2 text-xs text-slate-500 font-semibold mb-2">
              <span>{t('Café Panel')}</span>
              <span>/</span>
              <span>Inventory</span>
              <span>/</span>
              <span>Menu</span>
            </PageBreadcrumbTrail>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">{t('Add & View Menu Items')}</h1>
          </div>
          <div className="relative lg:flex-1 lg:min-w-[16rem]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="search"
              aria-label="Search menu items"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by item or category"
              className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-slate-900 focus:bg-white"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button type="button" onClick={() => navigate('/inventory/categories')} className={secondaryButton}>
              <FolderPlus className="w-4 h-4" /> Manage categories
            </button>
            {/(cafe|restaurant)/.test(window.location.pathname) || /CAFE|COFFEE|BAKERY|REST/i.test(recipeCategory) ? (
              <button type="button" onClick={() => navigate('/restaurant/stock/recipes')} className={secondaryButton}>
                <Layers className="w-4 h-4" /> Set recipes
              </button>
            ) : null}
            <button
              type="button"
              onClick={categories.length ? handleOpenAddModal : () => navigate('/inventory/categories?new=1')}
              className="h-10 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 text-sm font-semibold text-white hover:bg-slate-800"
            >
              <Plus className="w-4 h-4" /> {categories.length ? 'Add item' : 'Add category'}
            </button>
          </div>
        </header>

        {toastMessage && (
          <div role="status" className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{toastMessage}</span>
          </div>
        )}
        {errorMessage && !isModalOpen && (
          <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <section aria-label="Menu items" className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 p-2">
            <div role="group" aria-label="Filter by category" className="flex gap-2 overflow-x-auto pb-1">
              {chips.map((chip) => {
                const selected = selectedCategoryId === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setSelectedCategoryId(chip.id)}
                    className={`h-11 shrink-0 inline-flex items-center gap-2 rounded-xl border ${chip.id === 'ALL' ? 'pl-3' : 'pl-1.5'} pr-3 text-sm font-semibold ${selected ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'}`}
                  >
                    {chip.id !== 'ALL' && <span className="w-8 h-8 rounded-lg overflow-hidden bg-slate-100 flex items-center justify-center text-base">
                      {chip.image ? <img src={imageSrc(chip.image)} alt="" className="w-full h-full object-cover" /> : chip.icon || '☕'}
                    </span>}
                    <span className="max-w-[12rem] truncate">{chip.name}</span>
                    <span className={selected ? 'text-slate-300' : 'text-slate-400'}>{chip.count}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {loading ? (
            <p role="status" className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500"><Loader2 className="w-5 h-5 animate-spin" /> Loading your menu…</p>
          ) : !itemsInActiveCategory.length ? (
            <div className="py-16 px-4 text-center space-y-3">
              <h2 className="text-base font-bold">{searchQuery ? 'No items match your search' : !categories.length ? 'Start with a category' : 'No items here yet'}</h2>
              <p className="text-sm text-slate-500">{searchQuery ? 'Try another name.' : !categories.length ? 'Add a category such as Hot Coffee or Bakery, then add items to it.' : 'Add the first item to this list.'}</p>
              <button
                type="button"
                onClick={searchQuery ? () => setSearchQuery('') : categories.length ? handleOpenAddModal : () => navigate('/inventory/categories?new=1')}
                className={secondaryButton}
              >
                {searchQuery ? 'Clear search' : categories.length ? 'Add item' : 'Add category'}
              </button>
            </div>
          ) : (
            <ul className="grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(12rem,13rem))] gap-2 sm:gap-4 p-2 sm:p-4 bg-slate-50">
              {itemsInActiveCategory.map((it) => {
                const hasDiscount = it.discountedPrice && Number(it.discountedPrice) < Number(it.sellingPrice);
                const nonVeg = it.foodPreference === 'Non-Vegetarian' || it.foodPreference === 'Contains Egg';
                const category = categoryOf(it);
                const photos = [it.image, ...(it.gallery || [])].filter(Boolean);
                const cover = photos[0] || category?.image;
                const nutrients = (it.nutrition?.nutrients || []).map((n) => `${n.name || NUTRIENTS.find(([key]) => key === n.key)?.[1] || n.key} ${n.amount} ${n.unit}`);
                const details = [['Type', it.itemType], ['Serving', it.servingSize], ['Ingredients', it.ingredients?.join(', ')], ['Options', it.customizations?.join(', ')], ['Nutrition', nutrients.join(', ')], ['Available for', (it.availableChannels || ['Dine-in']).join(', ')]];
                return (
                  <li key={it.id} className="min-w-0 flex flex-col overflow-hidden rounded-2xl border-2 border-slate-300 bg-white shadow-md">
                    <div className="relative aspect-[4/3] shrink-0 border-b-2 border-slate-200 bg-slate-100 flex items-center justify-center text-3xl">
                      {cover ? <img src={imageSrc(cover)} alt={it.name} className="absolute inset-0 w-full h-full object-cover" /> : category?.icon || <Coffee className="w-10 h-10 text-slate-400" />}
                      {it.isHighlight && <span className="absolute left-1.5 top-1.5 rounded-md bg-slate-900 px-1.5 py-0.5 text-[10px] sm:text-xs leading-4 font-semibold text-white inline-flex items-center gap-1"><Star className="w-3 h-3 fill-amber-400 text-amber-400" />Highlight</span>}
                      {photos.length > 1 && <span className="absolute bottom-1.5 right-1.5 rounded-md bg-slate-900/80 px-1.5 py-0.5 text-[10px] sm:text-xs leading-4 font-semibold text-white">{photos.length} photos</span>}
                    </div>
                    <div className="flex-1 space-y-1 p-2">
                      <div>
                        <h3 className="flex items-center gap-1.5 text-sm font-bold">
                          <span title={nonVeg ? 'Non-vegetarian' : 'Vegetarian'}><FssaiMark isVeg={!nonVeg} size={14} /></span>
                          <span className="truncate">{it.name}</span>
                        </h3>
                        <p className="text-xs text-slate-500">{category?.name || 'No category'}</p>
                      </div>
                      <div className="flex items-baseline flex-wrap gap-x-2">
                        <span className="text-base font-extrabold">{rupees(hasDiscount ? it.discountedPrice : it.sellingPrice)}</span>
                        {hasDiscount && <span className="text-xs text-slate-500"><span className="line-through">{rupees(it.sellingPrice)}</span> · save {rupees(it.sellingPrice - it.discountedPrice)}</span>}
                        {it.status !== 'Available' && <span className="text-xs font-semibold text-rose-700">{it.status}</span>}
                      </div>
                      {it.description && <p className="text-xs text-slate-600 line-clamp-2">{it.description}</p>}
                      <dl className="space-y-1 border-t border-slate-200 pt-1.5 text-[11px] leading-4">
                        {details.filter(([, value]) => value).map(([label, value]) => (
                          <div key={label}><dt className="inline text-slate-500">{label}: </dt><dd className="inline break-words text-slate-800">{value}</dd></div>
                        ))}
                      </dl>
                      {it.isSwitchEligible && <p className="text-xs font-semibold text-slate-600">Switch comparison: {it.switchApproved ? 'live' : 'in review'}</p>}
                      {!it.isSwitchEligible && it.switchRejectionReason && <p className="text-xs font-semibold text-rose-700">Switch comparison rejected: {it.switchRejectionReason}</p>}
                    </div>
                    <div className="flex items-center justify-between gap-1 border-t-2 border-slate-200 p-1">
                      <button type="button" disabled={highlightingItemId === it.id} onClick={() => handleToggleMenuHighlight(it)} aria-pressed={Boolean(it.isHighlight)} title={it.isHighlight ? 'Remove highlight' : 'Highlight on menu'} className="h-9 w-9 inline-flex items-center justify-center gap-1.5 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100">
                        {highlightingItemId === it.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Star className={`w-4 h-4 ${it.isHighlight ? 'fill-amber-400 text-amber-500' : ''}`} />}
                        <span className="sr-only">{it.isHighlight ? 'Remove highlight' : 'Highlight on menu'}</span>
                      </button>
                      <button type="button" onClick={() => handleToggleSoldOut(it)} aria-pressed={soldOutIds.has(it.id)} title={soldOutIds.has(it.id) ? 'Back in stock' : 'Sold out today'} className={`h-9 inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-lg px-1.5 text-xs font-bold ${soldOutIds.has(it.id) ? 'bg-rose-600 text-white' : 'text-rose-700 hover:bg-rose-50'}`}>
                        <Ban className="w-4 h-4" /><span className={soldOutIds.has(it.id) ? '' : 'sr-only'}>{soldOutIds.has(it.id) ? 'Sold out' : 'Mark sold out today'}</span>
                      </button>
                      <button type="button" onClick={() => handleOpenEditModal(it)} className={iconButton} title="Edit item" aria-label={`Edit ${it.name}`}><Edit3 className="w-4 h-4" /></button>
                      <button type="button" onClick={() => handleDeleteItem(it)} className={`${iconButton} hover:text-rose-700`} title="Delete item" aria-label={`Delete ${it.name}`}><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* ── ADD / EDIT ITEM MODAL (Creamy Light Theme, 4 Sections) ── */}
      {isModalOpen && createPortal(
        <div className="category-dialog-overlay item-dialog-overlay" onClick={event => { if (event.target === event.currentTarget) closeDialog(); }}>
          <div ref={itemDialogRef} role="dialog" aria-modal="true" aria-labelledby="item-dialog-title" className="category-dialog-panel relative">
            {cropQueue && (
              <PhotoCropper
                file={cropQueue.files[cropQueue.index]}
                output={MENU_PHOTO}
                position={cropQueue.index + 1}
                total={cropQueue.files.length}
                onDone={addCroppedPhoto}
                onSkip={nextCrop}
                onCancel={cancelCrop}
              />
            )}
            {/* Modal Header */}
            <div className="category-dialog-header">
              <div className="flex items-center gap-3">
                <div className="category-dialog-heading-icon">
                  <Coffee className="w-5 h-5" />
                </div>
                <div>
                  <h2 id="item-dialog-title" className="text-base font-bold">
                    {isEditing ? 'Edit Menu Item' : activeCategory ? `Add Item to "${activeCategory.name}"` : 'Add Menu Item'}
                  </h2>
                  <p className="text-[11px]">
                    Fill in item information, pricing, ingredients, and availability channels.
                  </p>
                </div>
              </div>

              <button
                onClick={() => closeDialog()}
                type="button" aria-label="Close item dialog" className="category-dialog-close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form with 4 Sections */}
            <form onSubmit={handleSubmitItem} onChange={formGuard.onChange} className="category-dialog-form">
              <div className="category-dialog-fields space-y-4">
                {errorMessage && (
                  <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                {/* ── 1. BASIC INFORMATION ── */}
                <div className="item-dialog-section space-y-4 p-4 rounded-2xl border">
                  <div className="flex items-center justify-between pb-2 border-b">
                    <span className="text-xs font-extrabold uppercase tracking-wider">
                      1. Basic Information
                    </span>
                    <span className="text-[10px]">Core item details</span>
                  </div>

                  {/* Item Name */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase tracking-wider">
                      Item Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      aria-label="Item name" value={itemName}
                      onChange={(e) => setItemName(e.target.value)}
                      placeholder={isHybridDining ? 'e.g. Cappuccino, Paneer Tikka or Margherita Pizza' : 'e.g. Cappuccino'}
                      className="w-full px-3.5 py-2.5 rounded-xl border text-xs font-semibold focus:outline-none shadow-2xs"
                      required
                    />
                  </div>

                  {/* Category & Item Type */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-bold uppercase tracking-wider">
                        Category <span className="text-rose-500">*</span>
                      </label>
                      <select
                        aria-label="Item category" value={itemCategory}
                        onChange={(e) => setItemCategory(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border text-xs font-semibold focus:outline-none shadow-2xs"
                        required
                      >
                        {!categories.length && <option value="">No category added yet</option>}
                        {((!isEditing && activeCategory) ? [activeCategory] : categories).map((cat) => (
                          <option key={cat.id} value={cat.name}>
                            {cat.name}
                          </option>
                        ))}
                      </select>
                      {!categories.length && (
                        <button type="button" onClick={() => navigate('/inventory/categories?new=1')} className="text-xs font-bold text-[#A7541E] hover:underline">
                          + Add Category
                        </button>
                      )}
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold uppercase tracking-wider">
                        Item Type <span className="text-rose-500">*</span>
                      </label>
                      <select
                        aria-label="Item type" value={itemType}
                        onChange={(e) => {
                          const next = e.target.value;
                          setItemType(next);
                          if (next !== CUSTOM_ITEM_TYPE_KEY) setCustomItemType('');
                        }}
                        className="w-full px-3.5 py-2.5 rounded-xl border text-xs font-semibold focus:outline-none shadow-2xs"
                        required
                      >
                        {itemTypeOptions.map((typeName) => (
                          <option key={typeName} value={typeName}>{typeName}</option>
                        ))}
                        <option value={CUSTOM_ITEM_TYPE_KEY}>Custom Item Type...</option>
                      </select>
                      {itemType === CUSTOM_ITEM_TYPE_KEY && (
                        <input
                          type="text"
                          aria-label="Custom item type"
                          value={customItemType}
                          onChange={(e) => setCustomItemType(e.target.value)}
                          placeholder={isHybridDining ? 'Enter custom type (e.g. Cold Brew, Wood-Fired Pizza, Tandoori)' : 'Enter custom type (e.g. Cold Brew, Sandwich)'}
                          required
                          className="mt-1.5 w-full px-3.5 py-2 rounded-xl border text-xs font-semibold focus:outline-none shadow-2xs"
                        />
                      )}
                    </div>
                  </div>

                  {/* Item Photos */}
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-wider">Item Photos ({itemPhotos.length}/{MAX_PHOTOS})</label>
                    <div className="flex flex-wrap gap-2">
                      {itemPhotos.map((photo, index) => (
                        <div key={photo.slice(-40) + index} className="w-24 space-y-1">
                          <img src={photo.startsWith('data:') ? photo : getImageUrl(photo)} alt={`Item photo ${index + 1}`} className="w-24 aspect-[4/3] rounded-xl object-cover border" />
                          <div className="flex justify-between gap-1 text-[10px] font-semibold">
                            {index === 0 ? <span>Main photo</span> : <button type="button" className="hover:underline" onClick={() => setItemPhotos((current) => [current[index], ...current.filter((_, i) => i !== index)])}>Make main</button>}
                            <button type="button" className="text-rose-600 hover:underline" onClick={() => setItemPhotos((current) => current.filter((_, i) => i !== index))}>Remove</button>
                          </div>
                        </div>
                      ))}
                      {itemPhotos.length < MAX_PHOTOS && (
                        <label className="w-24 aspect-[4/3] cursor-pointer rounded-xl border border-dashed flex flex-col items-center justify-center gap-1 text-[11px] font-semibold">
                          <Upload className="w-4 h-4" />
                          <span>Add photos</span>
                          <input type="file" aria-label="Upload item photos" accept="image/*" multiple onChange={handlePhotoFiles} className="sr-only" />
                        </label>
                      )}
                    </div>
                    <p className="text-[11px]">You can drag and zoom each photo before it is added.</p>
                    <label className="flex items-center gap-2.5 rounded-xl border px-3 py-2 cursor-pointer">
                      <input type="checkbox" checked={isHighlight} onChange={(e) => setIsHighlight(e.target.checked)} className="h-4 w-4 rounded" />
                      <span className="text-xs font-semibold flex items-center gap-1.5"><Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" /> Menu highlight: show this item first on the app menu</span>
                    </label>
                  </div>

                  {/* Item Description */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase tracking-wider">
                      Item Description
                    </label>
                    <textarea
                      rows={2}
                      aria-label="Item description" value={itemDescription}
                      onChange={(e) => setItemDescription(e.target.value)}
                      placeholder={
                        isHybridDining
                          ? 'Freshly prepared gourmet dish or signature handcrafted beverage, made fresh to order.'
                          : 'Freshly brewed espresso blended with steamed milk and creamy milk foam, served hot.'
                      }
                      className="w-full px-3.5 py-2 rounded-xl border text-xs focus:outline-none resize-none font-normal shadow-2xs"
                    />
                  </div>

                  {/* Food Preference & Serving Size */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-bold uppercase tracking-wider">
                        Food Preference
                      </label>
                      <div className="grid grid-cols-2 gap-2 pt-0.5">
                        {['Vegetarian', 'Non-Vegetarian'].map((pref) => {
                          const isSel = foodPreference === pref;
                          const isVeg = pref === 'Vegetarian';
                          return (
                            <button
                              key={pref}
                              type="button"
                              onClick={() => setFoodPreference(pref)} aria-pressed={isSel} data-item-choice
                              className={`py-2 px-2.5 rounded-xl text-xs font-semibold border transition-all inline-flex items-center justify-center gap-2 ${isSel
                                  ? 'border-2 font-bold shadow-2xs'
                                  : ''
                                }`}
                            >
                              <FssaiMark isVeg={isVeg} size={16} />
                              <span>{pref}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold uppercase tracking-wider">
                          Serving Size
                        </label>
                        <span className="text-[10px]">ml, g, pieces or size</span>
                      </div>
                      <input
                        type="text"
                        aria-label="Serving size" value={servingSize}
                        onChange={(e) => setServingSize(e.target.value)}
                        maxLength={80}
                        placeholder="Type any size, e.g. 275 ml or 3 Pieces"
                        className="w-full px-3.5 py-2 rounded-xl border text-xs font-semibold focus:outline-none shadow-2xs"
                      />
                      <select
                        aria-label="Common serving sizes"
                        value=""
                        onChange={(e) => e.target.value && setServingSize(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-xl border text-xs font-semibold focus:outline-none cursor-pointer"
                      >
                        <option value="">Or choose a common size…</option>
                        {SERVING_SIZES.map(([group, sizes]) => (
                          <optgroup key={group} label={group}>
                            {sizes.map((size) => <option key={size} value={size}>{size}</option>)}
                          </optgroup>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* ── 2. PRICING DETAILS ── */}
                <div className="item-dialog-section space-y-3 p-4 rounded-2xl border">
                  <div className="flex items-center justify-between pb-2 border-b">
                    <span className="text-xs font-extrabold uppercase tracking-wider">
                      2. Pricing Details
                    </span>
                    <span className="text-[10px]">Customer tariff in INR (₹)</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-bold uppercase tracking-wider">
                        Selling Price (₹) <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-2.5 text-xs font-bold">₹</span>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          aria-label="Selling price" value={sellingPrice}
                          onChange={(e) => {
                            const nextSp = e.target.value;
                            setSellingPrice(nextSp);
                            const spVal = Number(nextSp);
                            const pctVal = Number(discountPercent);
                            if (spVal > 0 && discountPercent !== '' && pctVal > 0 && pctVal < 100) {
                              const finalVal = Math.max(1, Math.round(spVal * (1 - pctVal / 100) * 100) / 100);
                              setDiscountedPrice(String(finalVal));
                            } else if (!nextSp) {
                              setDiscountedPrice('');
                            }
                          }}
                          placeholder="120"
                          className="w-full pl-8 pr-3 py-2.5 rounded-xl border text-sm font-bold focus:outline-none shadow-2xs"
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold uppercase tracking-wider">
                          Discount (%)
                        </label>
                        <span className="text-[10px]">0–99%</span>
                      </div>
                      <div className="relative">
                        <input
                          type="number"
                          min="0"
                          max="99"
                          step="0.5"
                          aria-label="Discount percentage"
                          value={discountPercent}
                          onChange={(e) => {
                            const nextPct = e.target.value;
                            setDiscountPercent(nextPct);
                            const spVal = Number(sellingPrice);
                            const pctVal = Number(nextPct);
                            if (nextPct === '' || pctVal <= 0) {
                              setDiscountedPrice('');
                            } else if (spVal > 0 && pctVal > 0 && pctVal < 100) {
                              const finalVal = Math.max(1, Math.round(spVal * (1 - pctVal / 100) * 100) / 100);
                              setDiscountedPrice(String(finalVal));
                            }
                          }}
                          placeholder="15"
                          className="w-full pl-3.5 pr-8 py-2.5 rounded-xl border text-sm font-bold focus:outline-none shadow-2xs"
                        />
                        <span className="absolute right-3.5 top-2.5 text-xs font-bold">%</span>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold uppercase tracking-wider">
                          Final Price (₹)
                        </label>
                        <span className="text-[10px]">After discount</span>
                      </div>
                      <div className="relative">
                        <span className="absolute left-3.5 top-2.5 text-xs font-bold">₹</span>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          aria-label="Discounted price" value={discountedPrice}
                          onChange={(e) => {
                            const nextDp = e.target.value;
                            setDiscountedPrice(nextDp);
                            const spVal = Number(sellingPrice);
                            const dpVal = Number(nextDp);
                            if (spVal > 0 && dpVal > 0 && dpVal < spVal) {
                              const derivedPct = Math.round(((spVal - dpVal) / spVal) * 1000) / 10;
                              setDiscountPercent(String(derivedPct));
                            } else if (nextDp === '') {
                              setDiscountPercent('');
                            }
                          }}
                          placeholder="102"
                          className="w-full pl-8 pr-3 py-2.5 rounded-xl border text-sm font-bold focus:outline-none shadow-2xs"
                        />
                      </div>
                    </div>
                  </div>
                  {Number(sellingPrice) > 0 && Number(discountedPrice) > 0 && Number(discountedPrice) < Number(sellingPrice) && (
                    <p className="text-[11px] font-semibold text-[#15803D]">
                      Customer pays ₹{discountedPrice} ({discountPercent || Math.round(((Number(sellingPrice) - Number(discountedPrice)) / Number(sellingPrice)) * 100)}% off ₹{sellingPrice})
                    </p>
                  )}
                </div>

                <MenuNutritionEditor value={nutrition} onChange={setNutrition} />

                {/* ── 3. INGREDIENTS (OPTIONAL) & CUSTOMIZATION OPTIONS ── */}
                <div className="item-dialog-section space-y-4 p-4 rounded-2xl border">
                  <div className="flex items-center justify-between pb-2 border-b">
                    <span className="text-xs font-extrabold uppercase tracking-wider">
                      3. Ingredients & Customization Options (Optional)
                    </span>
                    <span className="text-[10px]">Recipe notes & barista modifiers</span>
                  </div>

                  {/* Ingredients Tag Input */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider">
                      Ingredients
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        aria-label="Ingredient" value={ingredientInput}
                        onChange={(e) => setIngredientInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddIngredient(e);
                          }
                        }}
                        placeholder="e.g. Coffee beans, Milk, Drinking water (Press Enter to add)"
                        className="min-w-0 flex-1 px-3.5 py-2 rounded-xl border text-xs focus:outline-none shadow-2xs"
                      />
                      <button
                        type="button"
                        onClick={handleAddIngredient}
                        className="px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors"
                      >
                        + Add
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {ingredientsList.map((ing) => (
                        <span
                          key={ing}
                          className="px-2.5 py-1 rounded-lg text-xs border flex items-center gap-1.5 shadow-2xs"
                        >
                          <span>• {ing}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveIngredient(ing)}
                            className="hover:text-rose-600 font-bold ml-1"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Customization Options */}
                  <div className="space-y-1.5 pt-2 border-t">
                    <label className="text-xs font-bold uppercase tracking-wider block">
                      Customization Options
                    </label>
                    <p className="text-[11px]">
                      Modifiers offered on billing and dine-in tablet ordering:
                    </p>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {customizationsList.map((cust) => (
                        <span
                          key={cust}
                          className="px-2.5 py-1 rounded-lg text-xs border flex items-center gap-1.5 font-medium shadow-2xs"
                        >
                          <span>{cust}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveCustomization(cust)}
                            className="hover:text-rose-600 font-bold ml-1"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>

                    {/* Quick Preset Buttons for Customizations */}
                    <div className="pt-1 flex flex-wrap gap-1">
                      {commonCustomizations.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => handleAddCustomization(c)}
                          className="px-2 py-0.5 rounded text-[10px] border transition-colors"
                        >
                          + {c}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* ── 4. AVAILABILITY ── */}
                <div className="item-dialog-section space-y-4 p-4 rounded-2xl border">
                  <div className="flex items-center justify-between pb-2 border-b">
                    <span className="text-xs font-extrabold uppercase tracking-wider">
                      4. Availability
                    </span>
                    <span className="text-[10px]">Stock status & sales channels</span>
                  </div>

                  {/* Item Status */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider">
                      Item Status <span className="text-rose-500">*</span>
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setItemStatus('Available')} aria-pressed={itemStatus === 'Available'} data-category-status
                        className={`py-2 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 ${itemStatus === 'Available'
                            ? '   shadow-sm'
                            : '   '
                          }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Available</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setItemStatus('Unavailable')} aria-pressed={itemStatus === 'Unavailable'} data-category-status
                        className={`py-2 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 ${itemStatus === 'Unavailable'
                            ? '   shadow-sm'
                            : '   '
                          }`}
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Unavailable</span>
                      </button>
                    </div>
                  </div>

                  {/* Available For (Channels) */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider">
                      Available For
                    </label>
                    <div className="grid grid-cols-1 min-[420px]:grid-cols-3 gap-2">
                      {channelOptions.map((ch) => {
                        const isChecked = availableFor.includes(ch);
                        return (
                          <button
                            key={ch}
                            type="button"
                            onClick={() => toggleAvailableChannel(ch)} aria-pressed={isChecked} data-category-channel
                            className={`p-2.5 rounded-xl border text-xs font-semibold text-center transition-all flex items-center justify-center gap-1.5 ${isChecked
                                ? '  border-2  font-bold shadow-xs'
                                : '   '
                              }`}
                          >
                            {ch === 'Dine-in' && '🍽️'}
                            {ch === 'Takeaway' && '🥡'}
                            {ch === 'Online Ordering' && '🌐'}
                            <span>{ch}</span>
                            {isChecked && <Check className="w-3 h-3 shrink-0 ml-1" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Section 5: Switch Comparison */}
                <div className="item-dialog-switch">
                  <SwitchComparisonSection
                    enabled={switchEnabled}
                    onToggleEnabled={setSwitchEnabled}
                    headline={switchHeadline}
                    onChangeHeadline={setSwitchHeadline}
                    cons={switchCons}
                    onChangeCons={setSwitchCons}
                    pros={switchPros}
                    onChangePros={setSwitchPros}
                    alternativeProductIds={switchAlternativeIds}
                    onChangeAlternatives={setSwitchAlternativeIds}
                    allProducts={items}
                    currentProductId={editingId}
                    currentProductName={itemName}
                    currentProductImage={itemPhotos[0] || ''}
                    proSuggestions={[foodPreference, itemType, ...ingredientsList, ...customizationsList].filter(Boolean)}
                    statusMeta={editingSwitchMeta}
                    validationErrors={switchValidationErrors}
                  />

                </div>
              </div>
              {/* Form Action Buttons */}
              <div className="category-dialog-actions">
                <button
                  type="button"
                  onClick={() => closeDialog()}
                  className="px-4 py-2.5 rounded-xl border text-xs font-semibold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="category-dialog-save"
                >
                  <Check className="w-4 h-4 stroke-[2.5]" />
                  <span>{isSubmitting ? 'Saving Item...' : isEditing ? 'Update Item' : 'Save Item'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>, document.body
      )}
    </div>
  );
}
