import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { restaurantApi } from '@/modules/restaurant/api/restaurantApi';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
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
  Sparkles,
  ArrowRight,
  FolderPlus,
  Sliders,
  DollarSign
} from 'lucide-react';
import { inventoryApi } from '../api/inventoryApi';
import SwitchComparisonSection from '../components/SwitchComparisonSection';

export default function AddItemPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [categorySearchQuery, setCategorySearchQuery] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const categoryScrollRef = useRef(null);
  const itemsScrollRef = useRef(null);

  useEffect(() => {
    if (categoryScrollRef.current) {
      categoryScrollRef.current.scrollTop = 0;
    }
  }, [categorySearchQuery]);

  useEffect(() => {
    if (itemsScrollRef.current) {
      itemsScrollRef.current.scrollTop = 0;
    }
  }, [selectedCategoryId, searchQuery]);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState(null);

  // Form Fields (Exact 4 Sections from Prompt)
  // Section 1: Basic Information
  const [itemName, setItemName] = useState('');
  const [itemImage, setItemImage] = useState('');
  const [itemCategory, setItemCategory] = useState('');
  const [itemDescription, setItemDescription] = useState('');
  const [itemType, setItemType] = useState('Beverage'); // 'Beverage' | 'Food' | 'Bakery' | 'Snacks' | 'Dessert'
  const [foodPreference, setFoodPreference] = useState('Vegetarian'); // 'Vegetarian' | 'Non-Vegetarian' | 'Vegan' | 'Contains Egg'
  const [servingSize, setServingSize] = useState('180 ml');

  // Section 2: Pricing Details
  const [sellingPrice, setSellingPrice] = useState('');
  const [discountedPrice, setDiscountedPrice] = useState('');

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
      setItems(Array.isArray(savedItems) ? savedItems.map(item => {
        const details = item.variants?.[0]?.attributes?.menu || {};
        return { ...item, ...details, categoryName: item.category?.name || '',
          sellingPrice: details.sellingPrice || item.variants?.[0]?.prices?.[0]?.price || item.mrp || '',
          status: item.isActive ? 'Available' : 'Unavailable', foodPreference: details.foodPreference || (item.isVeg === false ? 'Non-Vegetarian' : 'Vegetarian') };
      }) : []);
    } catch (err) {
      setItems([]);
      setErrorMessage(err?.message || 'Could not load items.');
    } finally {
      setLoading(false);
    }
  };

  const isAllSelected = selectedCategoryId === 'ALL';

  const filteredCategories = useMemo(() => {
    const q = categorySearchQuery.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter(
      (cat) =>
        cat.name?.toLowerCase().includes(q) ||
        cat.code?.toLowerCase().includes(q) ||
        cat.description?.toLowerCase().includes(q)
    );
  }, [categories, categorySearchQuery]);

  const showAllItemsCard = useMemo(() => {
    const q = categorySearchQuery.trim().toLowerCase();
    if (!q) return true;
    return 'all items'.includes(q);
  }, [categorySearchQuery]);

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
    setItemImage('');
    setItemCategory(activeCategory?.name || (categories[0]?.name ?? 'Coffee & Hot Beverages'));
    setItemDescription('');
    setItemType('Beverage');
    setFoodPreference('Vegetarian');
    setServingSize('180 ml');
    setSellingPrice('');
    setDiscountedPrice('');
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
    setItemImage(it.image || '');
    setItemCategory(it.categoryName || activeCategory?.name || '');
    setItemDescription(it.description || '');
    setItemType(it.itemType || 'Beverage');
    setFoodPreference(it.foodPreference || 'Vegetarian');
    setServingSize(it.servingSize || '180 ml');
    setSellingPrice(String(it.sellingPrice || ''));
    setDiscountedPrice(it.discountedPrice ? String(it.discountedPrice) : '');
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

  const handleImageFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result;
      if (typeof dataUrl !== 'string') return;
      // Convert any browser-supported format (including AVIF/WebP/PNG) to compact JPEG so Flutter Android/iOS renders it reliably
      const img = new Image();
      img.onload = () => {
        try {
          const maxDim = 800;
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            const ratio = Math.min(maxDim / width, maxDim / height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
          setItemImage(canvas.toDataURL('image/jpeg', 0.82));
        } catch {
          setItemImage(dataUrl);
        }
      };
      img.onerror = () => setItemImage(dataUrl);
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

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

    setIsSubmitting(true);
    setErrorMessage('');

    const targetCat =
      categories.find((c) => c.name === itemCategory) ||
      activeCategory ||
      categories[0];

    const payload = {
      name: itemName.trim(),
      image: itemImage,
      icon: targetCat?.icon || '☕',
      categoryId: targetCat?.id || undefined,
      categoryName: targetCat?.name || itemCategory,
      description: itemDescription.trim(),
      itemType,
      foodPreference,
      servingSize: servingSize.trim() || 'Standard Portion',
      sellingPrice: Number(sellingPrice),
      discountedPrice: discountedPrice ? Number(discountedPrice) : null,
      ingredients: ingredientsList,
      customizations: customizationsList,
      status: itemStatus,
      availableChannels: availableFor,
      updatedAt: new Date().toISOString()
    };

    try {
      if (discountedPrice && (Number(discountedPrice) <= 0 || Number(discountedPrice) > Number(sellingPrice))) throw new Error('Discounted price must be positive and no higher than selling price.');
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
      setIsModalOpen(false);
    } catch (err) {
      setErrorMessage(err?.message || 'Could not save item.');
    } finally {
      setIsSubmitting(false);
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

  return (
    <div className="min-h-screen bg-[#FBF8F3] text-[#291F18] p-4 md:p-6 lg:p-8 font-sans">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header Breadcrumbs */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#EAE1D5]">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#9B5123] font-semibold mb-1 uppercase tracking-wider">
              <span>☕ Café Panel</span>
              <span className="text-[#C5B7A8]">/</span>
              <span>1. Inventory System</span>
              <span className="text-[#C5B7A8]">/</span>
              <span className="text-[#645347]">Add Item</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-[#231812] flex items-center gap-2.5">
              <Coffee className="w-7 h-7 text-[#B45F28]" />
              <span>Café Menu Items</span>
            </h1>
            <p className="text-xs text-[#6B5B50] mt-1 max-w-2xl">
              First select any category below to view its items, then click <strong>+ Add Item</strong> to add new menu creations under that category.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/inventory/categories')}
              className="px-3.5 py-2 rounded-xl bg-white hover:bg-[#F7F2EA] border border-[#DECFC0] text-[#5A4B40] hover:text-[#231812] font-semibold text-xs flex items-center gap-1.5 transition-colors shadow-2xs"
            >
              <FolderPlus className="w-4 h-4 text-[#B45F28]" />
              <span>Manage Categories</span>
            </button>
          </div>
        </div>

        {/* Notifications Toast */}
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

        {/* ── STEP 1: CATEGORY SELECTION CARDS (2-Row Scroll + Category Search) ── */}
        <div className="rounded-3xl bg-white/80 border border-[#EBE2D5] p-4 md:p-5 space-y-3.5 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-[#9B5123] uppercase tracking-wider">
                Step 1: Select Category
              </span>
              <span className="text-[10px] text-[#7E6D62]">
                ({categories.length} Categories Available)
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Category Search Input */}
              <div className="relative w-full sm:w-60">
                <Search className="w-3.5 h-3.5 text-[#9C8C80] absolute left-3 top-2.5 pointer-events-none" />
                <input
                  type="text"
                  value={categorySearchQuery}
                  onChange={(e) => setCategorySearchQuery(e.target.value)}
                  placeholder="Search category..."
                  className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-[#FAF7F2] border border-[#DECFC0] text-xs text-[#231812] placeholder-[#A49488] focus:outline-none focus:border-[#A7541E] focus:bg-white font-medium transition-colors"
                />
                {categorySearchQuery && (
                  <button
                    type="button"
                    onClick={() => setCategorySearchQuery('')}
                    className="absolute right-2 top-2 text-[#9C8C80] hover:text-[#231812]"
                    title="Clear category search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <button
                onClick={() => navigate('/inventory/categories')}
                className="text-[11px] text-[#A7541E] hover:text-[#883E10] hover:underline font-semibold flex items-center gap-1 shrink-0"
              >
                <span>+ Add New Category</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>

          {!showAllItemsCard && filteredCategories.length === 0 ? (
            <div className="py-6 text-center rounded-2xl border border-dashed border-[#DECFC0] bg-[#FAF7F2]/60 text-xs text-[#7E6D62]">
              No categories matching &ldquo;<span className="font-bold text-[#231812]">{categorySearchQuery}</span>&rdquo;.
            </div>
          ) : (
            <div
              ref={categoryScrollRef}
              className="max-h-[164px] overflow-y-auto overscroll-contain p-1 pr-1.5 scroll-smooth"
              style={{ scrollbarWidth: 'thin', scrollbarColor: 'var(--cafe-accent, #111111) var(--cafe-page-bg, #F6F7F8)' }}
            >
              <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {/* Auto-Selected First Card: All Items */}
                {showAllItemsCard && (
                  <button
                    type="button"
                    onClick={() => setSelectedCategoryId('ALL')}
                    className={`h-[70px] p-3.5 rounded-2xl border text-left transition-all duration-200 flex items-center justify-between gap-3 ${
                      isAllSelected
                        ? 'bg-gradient-to-br from-[#FFF8EE] to-[#FDF3E5] border-[#C87941] shadow-md ring-2 ring-[#C87941]/40'
                        : 'bg-white border-[#EBE2D5] hover:border-[#D5C6B5] hover:bg-[#FAF6EF] shadow-2xs'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                          isAllSelected
                            ? 'bg-[#F6EDE2] border border-[#DE9463] text-[#8D4B20]'
                            : 'bg-[#FAF7F2] border border-[#EBE2D5] text-[#4A3B32]'
                        }`}
                      >
                        <Layers className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 mb-0.5">
                          <span className="px-1.5 py-0.5 rounded font-mono font-bold text-[9px] bg-[#F6EDE2] text-[#A7541E] border border-[#E9D9C7] shrink-0">
                            ALL
                          </span>
                          <p className={`text-xs font-bold truncate ${isAllSelected ? 'text-[#8D4B20]' : 'text-[#231812]'}`}>
                            All Items
                          </p>
                        </div>
                        <p className="text-[10px] text-[#7E6D62]">
                          {items.length} item{items.length === 1 ? '' : 's'} registered
                        </p>
                      </div>
                    </div>

                    {isAllSelected && (
                      <span className="w-2.5 h-2.5 rounded-full bg-[#A7541E] shadow-xs shrink-0"></span>
                    )}
                  </button>
                )}

                {filteredCategories.map((cat) => {
                  const isSelected = selectedCategoryId === cat.id;
                  const count = items.filter(
                    (it) => it.categoryId === cat.id || it.categoryName?.toLowerCase() === cat.name?.toLowerCase()
                  ).length;

                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategoryId(cat.id)}
                      className={`h-[70px] p-3.5 rounded-2xl border text-left transition-all duration-200 flex items-center justify-between gap-3 ${
                        isSelected
                          ? 'bg-gradient-to-br from-[#FFF8EE] to-[#FDF3E5] border-[#C87941] shadow-md ring-2 ring-[#C87941]/40'
                          : 'bg-white border-[#EBE2D5] hover:border-[#D5C6B5] hover:bg-[#FAF6EF] shadow-2xs'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0 transition-colors ${
                          isSelected ? 'bg-[#F6EDE2] border border-[#DE9463] text-[#8D4B20]' : 'bg-[#FAF7F2] border border-[#EBE2D5] text-[#4A3B32]'
                        }`}>
                          {cat.icon || '☕'}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 mb-0.5">
                            <span className="px-1.5 py-0.5 rounded font-mono font-bold text-[9px] bg-[#F6EDE2] text-[#A7541E] border border-[#E9D9C7] shrink-0">
                              {cat.code || 'CAT'}
                            </span>
                            <p className={`text-xs font-bold truncate ${isSelected ? 'text-[#8D4B20]' : 'text-[#231812]'}`}>
                              {cat.name}
                            </p>
                          </div>
                          <p className="text-[10px] text-[#7E6D62]">
                            {count} item{count === 1 ? '' : 's'} registered
                          </p>
                        </div>
                      </div>

                      {isSelected && (
                        <span className="w-2.5 h-2.5 rounded-full bg-[#A7541E] shadow-xs shrink-0"></span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* ── STEP 2: ACTIVE CATEGORY WORKSPACE & ADD ITEM ACTION ── */}
        <div className="rounded-3xl bg-white border border-[#EBE2D5] p-5 md:p-6 space-y-5 shadow-xs">
          {/* Active Category Header Banner */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#EAE1D5]">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-[#F6EDE2] border border-[#E8DAC8] text-[#A7541E] flex items-center justify-center text-2xl shrink-0">
                {isAllSelected ? <Layers className="w-6 h-6" /> : activeCategory?.icon || '☕'}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base md:text-lg font-bold text-[#231812]">
                    {isAllSelected ? 'All Items' : activeCategory?.name || 'Selected Category'}
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-lg text-[10px] font-mono font-bold bg-[#F6EDE2] text-[#A7541E] border border-[#E9D9C7]">
                    {isAllSelected ? `${categories.length} CATEGORIES` : activeCategory?.code || 'ACTIVE'}
                  </span>
                </div>
                <p className="text-xs text-[#6B5B50] mt-0.5">
                  {isAllSelected
                    ? 'Showing all menu items across every café category.'
                    : activeCategory?.description || 'Showing all products configured under this menu category.'}
                </p>
              </div>
            </div>

            {/* THE PROMINENT ADD ITEM BUTTON AS REQUESTED IN AUDIO */}
            <div className="flex items-center gap-2">
              <button
                onClick={handleOpenAddModal}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#A7541E] to-[#C46D32] hover:from-[#924515] hover:to-[#AF5D26] text-white font-bold text-xs tracking-wide shadow-md shadow-[#924515]/20 flex items-center gap-2 transition-all hover:scale-[1.02] ring-1 ring-[#DE9463]/40"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>Add Item</span>
              </button>
            </div>
          </div>

          {/* Search within this Category */}
          <div className="flex items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-[#9C8C80] absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  isAllSelected
                    ? 'Search across all items & categories...'
                    : `Search in ${activeCategory?.name || 'category'}...`
                }
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#FAF7F2] border border-[#DECFC0] text-xs text-[#231812] placeholder-[#A49488] focus:outline-none focus:border-[#A7541E] focus:bg-white font-medium"
              />
            </div>
            <span className="text-xs text-[#7E6D62] font-medium">
              Showing {itemsInActiveCategory.length} item{itemsInActiveCategory.length === 1 ? '' : 's'}
            </span>
          </div>

          {/* Items Grid */}
          {itemsInActiveCategory.length === 0 ? (
            <div className="py-12 text-center space-y-3 border border-dashed border-[#DECFC0] rounded-2xl bg-[#FAF7F2]/60">
              <div className="w-12 h-12 rounded-2xl bg-[#F6EDE2] border border-[#E8DAC8] text-[#A7541E] flex items-center justify-center mx-auto">
                <Coffee className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-[#231812]">
                {isAllSelected ? 'No Menu Items Found' : 'No Items in this Category Yet'}
              </h3>
              <p className="text-xs text-[#6B5B50] max-w-sm mx-auto">
                {isAllSelected ? (
                  <>
                    Click the <strong>Add Item</strong> button to add a new menu creation to your café catalogue.
                  </>
                ) : (
                  <>
                    Click the <strong>Add Item</strong> button to add a new product under &ldquo;{activeCategory?.name}&rdquo;.
                  </>
                )}
              </p>
              <button
                onClick={handleOpenAddModal}
                className="mt-2 px-4 py-2 rounded-xl bg-[#A7541E] hover:bg-[#8F4414] text-white font-semibold text-xs inline-flex items-center gap-1.5 shadow-sm transition-all"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add First Item</span>
              </button>
            </div>
          ) : (
            <div
              ref={itemsScrollRef}
              className="max-h-[420px] overflow-y-auto overscroll-contain pr-1.5 scroll-smooth"
              style={{ scrollbarWidth: 'thin', scrollbarColor: 'var(--cafe-accent, #111111) var(--cafe-page-bg, #F6F7F8)' }}
            >
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pb-1">
                {itemsInActiveCategory.map((it) => {
                  const hasDiscount = it.discountedPrice && Number(it.discountedPrice) < Number(it.sellingPrice);
                  return (
                    <div
                      key={it.id}
                      className="min-h-[194px] p-4 rounded-2xl bg-[#FCFAF7] hover:bg-white border border-[#EBE2D5] hover:border-[#D5C6B5] transition-all shadow-2xs hover:shadow-sm flex flex-col justify-between gap-3 group"
                    >
                    <div>
                      {/* Top Bar: Food Preference & Status */}
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-1.5">
                          {it.foodPreference === 'Vegetarian' && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#EAF7ED] text-[#1E6B35] border border-[#BCE8C6] flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#1E6B35]"></span>
                              Veg
                            </span>
                          )}
                          {it.foodPreference === 'Non-Vegetarian' && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#FDF0EE] text-[#9A2D23] border border-[#F8C8C1] flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#9A2D23]"></span>
                              Non-Veg
                            </span>
                          )}
                          {it.foodPreference === 'Vegan' && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#E8F5F2] text-[#0D6E6E] border border-[#B9E1DC] flex items-center gap-1">
                              🌿 Vegan
                            </span>
                          )}
                          {it.foodPreference === 'Contains Egg' && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#FFF6E9] text-[#975B10] border border-[#F4DCB6]">
                              🥚 Egg
                            </span>
                          )}

                          <span className="px-1.5 py-0.5 rounded text-[9px] font-mono text-[#69584C] bg-[#F4EDE2] border border-[#EAE0D2]">
                            {it.servingSize || 'Standard'}
                          </span>
                          {isAllSelected && it.categoryName && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold text-[#8D4B20] bg-[#FDF3E5] border border-[#E9D2B8] truncate max-w-[115px]">
                              {it.categoryName}
                            </span>
                          )}
                        </div>

                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                          it.status === 'Available'
                            ? 'bg-[#EAF7ED] text-[#1E6B35] border border-[#BCE8C6]'
                            : 'bg-[#F1EBE4] text-[#7A695C] border border-[#DFD3C6]'
                        }`}>
                          {it.status}
                        </span>
                      </div>

                      {/* Image / Icon + Title */}
                      <div className="flex items-start gap-3">
                        {it.image ? (
                          <img
                            src={it.image}
                            alt={it.name}
                            className="w-12 h-12 rounded-xl object-cover border border-[#DECFC0] shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-xl bg-[#F6EDE2] border border-[#E8DAC8] text-[#A7541E] flex items-center justify-center text-2xl shrink-0">
                            {it.icon || '☕'}
                          </div>
                        )}
                        <div className="min-w-0">
                          <h4 className="font-bold text-[#231812] text-sm truncate">{it.name}</h4>
                          <p className="text-[11px] text-[#6B5B50] line-clamp-2 mt-0.5 leading-snug">
                            {it.description || 'Delicious handcrafted café creation.'}
                          </p>
                        </div>
                      </div>

                      {/* Pricing Display */}
                      <div className="mt-3 flex items-baseline gap-2">
                        {hasDiscount ? (
                          <>
                            <span className="text-base font-extrabold text-[#231812]">
                              ₹{it.discountedPrice}
                            </span>
                            <span className="text-xs text-[#9C8C80] line-through">
                              ₹{it.sellingPrice}
                            </span>
                            <span className="text-[10px] font-bold text-[#1E6B35] bg-[#EAF7ED] border border-[#BCE8C6] px-1.5 py-0.5 rounded">
                              SAVE ₹{it.sellingPrice - it.discountedPrice}
                            </span>
                          </>
                        ) : (
                          <span className="text-base font-extrabold text-[#231812]">
                            ₹{it.sellingPrice}
                          </span>
                        )}
                      </div>

                      {/* Ingredients & Customizations Preview */}
                      {it.ingredients?.length > 0 && (
                        <div className="mt-2 text-[10px] text-[#6B5B50] truncate">
                          <span className="text-[#7E6D62] font-semibold">Ingredients: </span>
                          <span>{it.ingredients.join(', ')}</span>
                        </div>
                      )}

                      {it.customizations?.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {it.customizations.slice(0, 3).map((cust) => (
                            <span
                              key={cust}
                              className="px-1.5 py-0.5 rounded text-[9px] bg-[#F6EDE2] text-[#8D4B20] border border-[#E8DAC8]"
                            >
                              +{cust}
                            </span>
                          ))}
                          {it.customizations.length > 3 && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] bg-[#F1EBE4] text-[#7A695C]">
                              +{it.customizations.length - 3} more
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Bottom Actions */}
                    <div className="pt-2 border-t border-[#EAE1D5] flex items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1 text-[10px] text-[#7E6D62]">
                        {(it.availableChannels || ['Dine-in']).map((ch) => (
                          <span key={ch} className="px-1 rounded bg-[#F4EDE2] border border-[#EAE0D2]">
                            {ch === 'Dine-in' && '🍽️'}
                            {ch === 'Takeaway' && '🥡'}
                            {ch === 'Online Ordering' && '🌐'}
                          </span>
                        ))}
                        {it.isSwitchEligible && (
                          <span
                            className={`px-1.5 py-0.5 rounded-full text-[9px] font-extrabold ${
                              it.switchApproved
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                : 'bg-amber-100 text-amber-800 border border-amber-200'
                            }`}
                          >
                            {it.switchApproved ? 'Live' : 'In review'}
                          </span>
                        )}
                        {!it.isSwitchEligible && it.switchRejectionReason && (
                          <span
                            title={it.switchRejectionReason}
                            className="px-1.5 py-0.5 rounded-full text-[9px] font-extrabold bg-rose-100 text-rose-800 border border-rose-200 max-w-[140px] truncate"
                          >
                            Rejected: {it.switchRejectionReason}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleOpenEditModal(it)}
                          className="p-1.5 rounded-lg text-[#7E6D62] hover:text-[#231812] hover:bg-[#F2EAE0] transition-colors"
                          title="Edit Item"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteItem(it)}
                          className="p-1.5 rounded-lg text-[#7E6D62] hover:text-[#9A2D23] hover:bg-[#FDF0EE] transition-colors"
                          title="Delete Item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── ADD / EDIT ITEM MODAL (Creamy Light Theme, 4 Sections) ── */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#1A120D]/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="w-full max-w-2xl bg-[#FCFAF7] border border-[#E2D5C3] rounded-3xl shadow-2xl overflow-hidden my-8">
            {/* Modal Header */}
            <div className="p-5 border-b border-[#EAE0D2] bg-[#F7F1E7] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#EFE3D3] border border-[#E2D2BE] flex items-center justify-center text-[#8D4B20]">
                  <Coffee className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-[#231812]">
                    {isEditing ? 'Edit Menu Item' : `Add Item to "${activeCategory?.name}"`}
                  </h2>
                  <p className="text-[11px] text-[#69584C]">
                    Fill in item information, pricing, ingredients, and availability channels.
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

            {/* Modal Form with 4 Sections */}
            <form onSubmit={handleSubmitItem} className="p-6 space-y-6 max-h-[75vh] overflow-y-auto scrollbar-thin scrollbar-thumb-[#D8C9B8]">
              {errorMessage && (
                <div className="p-3.5 rounded-xl bg-[#FDF0EE] border border-[#F8C8C1] text-[#9A2D23] text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* ── 1. BASIC INFORMATION ── */}
              <div className="space-y-4 p-4 rounded-2xl bg-[#F7F2EA]/60 border border-[#E8DEC8]">
                <div className="flex items-center justify-between pb-2 border-b border-[#E8DEC8]">
                  <span className="text-xs font-extrabold text-[#9B5123] uppercase tracking-wider">
                    1. Basic Information
                  </span>
                  <span className="text-[10px] text-[#7E6D62]">Core item details</span>
                </div>

                {/* Item Name */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[#231812] uppercase tracking-wider">
                    Item Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={itemName}
                    onChange={(e) => setItemName(e.target.value)}
                    placeholder="e.g. Cappuccino"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#D8CABA] text-xs font-semibold text-[#231812] placeholder-[#A49488] focus:outline-none focus:ring-2 focus:ring-[#A7541E]/30 focus:border-[#A7541E] shadow-2xs"
                    required
                  />
                </div>

                {/* Category & Item Type */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-[#231812] uppercase tracking-wider">
                      Category <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={itemCategory}
                      onChange={(e) => setItemCategory(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#D8CABA] text-xs font-semibold text-[#231812] focus:outline-none focus:ring-2 focus:ring-[#A7541E]/30 focus:border-[#A7541E] shadow-2xs"
                      required
                    >
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.name}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-[#231812] uppercase tracking-wider">
                      Item Type <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={itemType}
                      onChange={(e) => setItemType(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#D8CABA] text-xs font-semibold text-[#231812] focus:outline-none focus:ring-2 focus:ring-[#A7541E]/30 focus:border-[#A7541E] shadow-2xs"
                      required
                    >
                      <option value="Beverage">Beverage</option>
                      <option value="Food / Prepared Dish">Food / Prepared Dish</option>
                      <option value="Bakery">Bakery</option>
                      <option value="Snacks">Snacks</option>
                      <option value="Dessert">Dessert</option>
                    </select>
                  </div>
                </div>

                {/* Item Image Upload */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#231812] uppercase tracking-wider">
                    Item Image <span className="text-rose-500">*</span>
                  </label>
                  <div className="flex items-center gap-3">
                    <label className="cursor-pointer px-3.5 py-2 rounded-xl bg-white hover:bg-[#F7F2EA] border border-[#D8CABA] text-xs text-[#4A3B32] font-semibold flex items-center gap-2 transition-colors shadow-2xs">
                      <Upload className="w-3.5 h-3.5 text-[#A7541E]" />
                      <span>Upload Cappuccino Photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageFileChange}
                        className="hidden"
                      />
                    </label>
                    {itemImage ? (
                      <div className="flex items-center gap-2">
                        <img
                          src={itemImage}
                          alt="Preview"
                          className="w-9 h-9 rounded-lg object-cover border border-[#A7541E]/50"
                        />
                        <button
                          type="button"
                          onClick={() => setItemImage('')}
                          className="text-[10px] text-rose-600 hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    ) : (
                      <span className="text-[11px] text-[#8C7D72] italic">No file chosen (Category icon will represent this item)</span>
                    )}
                  </div>
                </div>

                {/* Item Description */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[#231812] uppercase tracking-wider">
                    Item Description
                  </label>
                  <textarea
                    rows={2}
                    value={itemDescription}
                    onChange={(e) => setItemDescription(e.target.value)}
                    placeholder="Freshly brewed espresso blended with steamed milk and creamy milk foam, served hot."
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#D8CABA] text-xs text-[#231812] placeholder-[#A49488] focus:outline-none focus:ring-2 focus:ring-[#A7541E]/30 focus:border-[#A7541E] resize-none font-normal shadow-2xs"
                  />
                </div>

                {/* Food Preference & Serving Size */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-[#231812] uppercase tracking-wider">
                      Food Preference
                    </label>
                    <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                      {['Vegetarian', 'Non-Vegetarian', 'Vegan', 'Contains Egg'].map((pref) => {
                        const isSel = foodPreference === pref;
                        return (
                          <button
                            key={pref}
                            type="button"
                            onClick={() => setFoodPreference(pref)}
                            className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border transition-all text-center ${
                              isSel
                                ? 'bg-[#F6EDE2] border-2 border-[#A7541E] text-[#8D4B20] font-bold shadow-2xs'
                                : 'bg-white border-[#D8CABA] text-[#69584C] hover:text-[#231812] hover:bg-[#FAF7F2]'
                            }`}
                          >
                            {pref === 'Vegetarian' && '🟢 '}
                            {pref === 'Non-Vegetarian' && '🔴 '}
                            {pref === 'Vegan' && '🌿 '}
                            {pref === 'Contains Egg' && '🥚 '}
                            <span>{pref}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-[#231812] uppercase tracking-wider">
                        Serving Size
                      </label>
                      <span className="text-[10px] text-[#7E6D62]">e.g. 180 ml, 250 ml, 1 Pc</span>
                    </div>
                    <input
                      type="text"
                      value={servingSize}
                      onChange={(e) => setServingSize(e.target.value)}
                      placeholder="180 ml"
                      className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#D8CABA] text-xs font-semibold text-[#231812] placeholder-[#A49488] focus:outline-none focus:ring-2 focus:ring-[#A7541E]/30 focus:border-[#A7541E] shadow-2xs"
                    />
                    <div className="flex gap-1 pt-1">
                      {['180 ml', '240 ml', '300 ml', '1 Piece', 'Regular'].map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => setServingSize(sz)}
                          className="px-1.5 py-0.5 rounded text-[10px] bg-white text-[#69584C] hover:text-[#231812] border border-[#D8CABA] hover:border-[#C4B4A4]"
                        >
                          {sz}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* ── 2. PRICING DETAILS ── */}
              <div className="space-y-3 p-4 rounded-2xl bg-[#F7F2EA]/60 border border-[#E8DEC8]">
                <div className="flex items-center justify-between pb-2 border-b border-[#E8DEC8]">
                  <span className="text-xs font-extrabold text-[#9B5123] uppercase tracking-wider">
                    2. Pricing Details
                  </span>
                  <span className="text-[10px] text-[#7E6D62]">Customer tariff in INR (₹)</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-[#231812] uppercase tracking-wider">
                      Selling Price (₹) <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-2.5 text-xs text-[#7E6D62] font-bold">₹</span>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={sellingPrice}
                        onChange={(e) => setSellingPrice(e.target.value)}
                        placeholder="120"
                        className="w-full pl-8 pr-3 py-2.5 rounded-xl bg-white border border-[#D8CABA] text-sm font-bold text-[#231812] focus:outline-none focus:ring-2 focus:ring-[#A7541E]/30 focus:border-[#A7541E] shadow-2xs"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-[#231812] uppercase tracking-wider">
                        Discounted Price (₹)
                      </label>
                      <span className="text-[10px] text-[#7E6D62]">Optional promo rate</span>
                    </div>
                    <div className="relative">
                      <span className="absolute left-3.5 top-2.5 text-xs text-[#7E6D62] font-bold">₹</span>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={discountedPrice}
                        onChange={(e) => setDiscountedPrice(e.target.value)}
                        placeholder="100"
                        className="w-full pl-8 pr-3 py-2.5 rounded-xl bg-white border border-[#D8CABA] text-sm font-bold text-[#1E6B35] focus:outline-none focus:ring-2 focus:ring-[#A7541E]/30 focus:border-[#A7541E] shadow-2xs"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* ── 3. INGREDIENTS (OPTIONAL) & CUSTOMIZATION OPTIONS ── */}
              <div className="space-y-4 p-4 rounded-2xl bg-[#F7F2EA]/60 border border-[#E8DEC8]">
                <div className="flex items-center justify-between pb-2 border-b border-[#E8DEC8]">
                  <span className="text-xs font-extrabold text-[#9B5123] uppercase tracking-wider">
                    3. Ingredients & Customization Options (Optional)
                  </span>
                  <span className="text-[10px] text-[#7E6D62]">Recipe notes & barista modifiers</span>
                </div>

                {/* Ingredients Tag Input */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#231812] uppercase tracking-wider">
                    Ingredients
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={ingredientInput}
                      onChange={(e) => setIngredientInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddIngredient(e);
                        }
                      }}
                      placeholder="e.g. Coffee beans, Milk, Drinking water (Press Enter to add)"
                      className="flex-1 px-3.5 py-2 rounded-xl bg-white border border-[#D8CABA] text-xs text-[#231812] placeholder-[#A49488] focus:outline-none focus:ring-2 focus:ring-[#A7541E]/30 focus:border-[#A7541E] shadow-2xs"
                    />
                    <button
                      type="button"
                      onClick={handleAddIngredient}
                      className="px-3.5 py-2 rounded-xl bg-[#EFE3D3] hover:bg-[#E5D7C4] text-[#8D4B20] text-xs font-bold border border-[#DFCFC0] transition-colors"
                    >
                      + Add
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {ingredientsList.map((ing) => (
                      <span
                        key={ing}
                        className="px-2.5 py-1 rounded-lg text-xs bg-white text-[#4A3B32] border border-[#D8CABA] flex items-center gap-1.5 shadow-2xs"
                      >
                        <span>• {ing}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveIngredient(ing)}
                          className="hover:text-rose-600 font-bold ml-1 text-[#8C7D72]"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                </div>

                {/* Customization Options */}
                <div className="space-y-1.5 pt-2 border-t border-[#E8DEC8]">
                  <label className="text-xs font-bold text-[#231812] uppercase tracking-wider block">
                    Customization Options
                  </label>
                  <p className="text-[11px] text-[#69584C]">
                    Modifiers offered on billing and dine-in tablet ordering:
                  </p>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {customizationsList.map((cust) => (
                      <span
                        key={cust}
                        className="px-2.5 py-1 rounded-lg text-xs bg-[#F6EDE2] text-[#8D4B20] border border-[#E8DAC8] flex items-center gap-1.5 font-medium shadow-2xs"
                      >
                        <span>{cust}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveCustomization(cust)}
                          className="hover:text-rose-600 font-bold ml-1 text-[#8D4B20]"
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
                        className="px-2 py-0.5 rounded text-[10px] bg-white text-[#69584C] hover:text-[#231812] border border-[#D8CABA] hover:bg-[#FAF7F2] transition-colors"
                      >
                        + {c}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* ── 4. AVAILABILITY ── */}
              <div className="space-y-4 p-4 rounded-2xl bg-[#F7F2EA]/60 border border-[#E8DEC8]">
                <div className="flex items-center justify-between pb-2 border-b border-[#E8DEC8]">
                  <span className="text-xs font-extrabold text-[#9B5123] uppercase tracking-wider">
                    4. Availability
                  </span>
                  <span className="text-[10px] text-[#7E6D62]">Stock status & sales channels</span>
                </div>

                {/* Item Status */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#231812] uppercase tracking-wider">
                    Item Status <span className="text-rose-500">*</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setItemStatus('Available')}
                      className={`py-2 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 ${
                        itemStatus === 'Available'
                          ? 'bg-[#1E6B35] text-white border-[#175429] shadow-sm'
                          : 'bg-white border-[#D8CABA] text-[#69584C] hover:text-[#231812]'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Available</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setItemStatus('Unavailable')}
                      className={`py-2 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 ${
                        itemStatus === 'Unavailable'
                          ? 'bg-[#7A695C] text-white border-[#66574C] shadow-sm'
                          : 'bg-white border-[#D8CABA] text-[#69584C] hover:text-[#231812]'
                      }`}
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Unavailable</span>
                    </button>
                  </div>
                </div>

                {/* Available For (Channels) */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#231812] uppercase tracking-wider">
                    Available For
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {channelOptions.map((ch) => {
                      const isChecked = availableFor.includes(ch);
                      return (
                        <button
                          key={ch}
                          type="button"
                          onClick={() => toggleAvailableChannel(ch)}
                          className={`p-2.5 rounded-xl border text-xs font-semibold text-center transition-all flex items-center justify-center gap-1.5 ${
                            isChecked
                              ? 'bg-[#F6EDE2] text-[#8D4B20] border-2 border-[#A7541E] font-bold shadow-xs'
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
              </div>

              {/* Section 5: Switch Comparison */}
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
                currentProductImage={itemImage}
                proSuggestions={[foodPreference, itemType, ...ingredientsList, ...customizationsList].filter(Boolean)}
                statusMeta={editingSwitchMeta}
                validationErrors={switchValidationErrors}
              />

              {/* Form Action Buttons */}
              <div className="pt-3 border-t border-[#EAE0D2] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#D8CABA] hover:bg-[#EFE3D3] text-[#5A4B40] text-xs font-semibold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#A7541E] to-[#C46D32] hover:from-[#924515] hover:to-[#AF5D26] text-white text-xs font-bold shadow-md shadow-[#924515]/20 flex items-center gap-2 transition-all hover:scale-[1.01] ring-1 ring-[#DE9463]/40"
                >
                  <Check className="w-4 h-4 stroke-[2.5]" />
                  <span>{isSubmitting ? 'Saving Item...' : isEditing ? 'Update Item' : 'Save Item'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
