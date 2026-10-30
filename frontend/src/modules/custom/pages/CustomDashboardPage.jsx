import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Sliders,
  Hotel,
  UtensilsCrossed,
  Coffee,
  ShoppingBag,
  Store,
  Pill,
  CreditCard,
  Boxes,
  Award,
  BarChart3,
  Settings,
  CheckCircle2,
  Check,
  ArrowRight,
  Sparkles,
  Layers,
  LayoutDashboard,
  ShieldCheck,
  RefreshCw,
  PlusCircle,
  CalendarDays,
  FileText,
  Users,
  ChefHat,
  Ticket,
  Truck,
  AlertTriangle,
  Stethoscope,
  Receipt,
  Crosshair,
  MapPin,
  Save,
  Building2,
  Search,
  Filter,
  CheckSquare,
  Square
} from 'lucide-react';
import { useAuthStore } from '@/shared/store/authStore';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import {
  ALL_CUSTOM_FEATURES,
  DEFAULT_CUSTOM_FEATURE_IDS,
  getStoredCustomFeatures
} from '@/config/sidebarConfig';

export default function CustomDashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { getActiveBranch } = useMockSessionStore();
  const activeBranch = getActiveBranch();

  // ── Step 1: Shop & Business Profile State ───────────────────────────
  const [shopName, setShopName] = useState(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('klyro_custom_shop_details');
        if (saved) return JSON.parse(saved).shopName || '';
      } catch (_) {}
    }
    return user?.business?.name || (user?.name ? `${user?.name}'s Custom Store` : 'My Custom Store');
  });

  const [shopType, setShopType] = useState(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('klyro_custom_shop_details');
        if (saved) return JSON.parse(saved).shopType || 'Multi-Brand Commercial Store';
      } catch (_) {}
    }
    return 'Multi-Brand Commercial Store';
  });

  const [description, setDescription] = useState(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('klyro_custom_shop_details');
        if (saved) return JSON.parse(saved).description || '';
      } catch (_) {}
    }
    return 'Unified commercial workspace configured with custom operational features, POS billing, inventory tracking, and loyalty.';
  });

  const [shopLocation, setShopLocation] = useState(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('klyro_custom_shop_details');
        if (saved) return JSON.parse(saved).shopLocation || '';
      } catch (_) {}
    }
    return activeBranch?.city || 'Bhubaneswar, Odisha';
  });

  const [locating, setLocating] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // ── Step 2: Granular Features Selection State (Checkboxes) ──────────
  const [selectedFeatureIds, setSelectedFeatureIds] = useState(() => getStoredCustomFeatures());
  const [createSuccess, setCreateSuccess] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryTab, setSelectedCategoryTab] = useState('ALL');

  // Convert array of selected feature IDs to Set for quick checks
  const selectedSet = useMemo(() => new Set(selectedFeatureIds), [selectedFeatureIds]);

  // Categories list derived from all features
  const categoriesList = useMemo(() => {
    const cats = [...new Set(ALL_CUSTOM_FEATURES.map((f) => f.category))];
    return ['ALL', ...cats];
  }, []);

  // Filtered features based on tab and search
  const filteredFeatures = useMemo(() => {
    return ALL_CUSTOM_FEATURES.filter((f) => {
      const matchesTab = selectedCategoryTab === 'ALL' || f.category === selectedCategoryTab;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        f.name.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q) ||
        f.description.toLowerCase().includes(q) ||
        f.path.toLowerCase().includes(q);
      return matchesTab && matchesSearch;
    });
  }, [selectedCategoryTab, searchQuery]);

  // Auto-detect location handler
  const handleAutoLocate = useCallback(() => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`
          );
          const data = await res.json();
          setShopLocation(data.display_name || `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`);
        } catch (_) {
          setShopLocation(`${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`);
        }
        setLocating(false);
      },
      () => setLocating(false)
    );
  }, []);

  // Save Shop Details (Step 1)
  const handleSaveShopDetails = (e) => {
    if (e) e.preventDefault();
    const details = {
      shopName: shopName.trim() || 'My Custom Store',
      shopType,
      description: description.trim(),
      shopLocation: shopLocation.trim()
    };
    if (typeof window !== 'undefined') {
      localStorage.setItem('klyro_custom_shop_details', JSON.stringify(details));
      // Notify components like AppSidebar of updated shop name
      window.dispatchEvent(new Event('klyro_custom_sections_updated'));
    }
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  // Toggle single feature checkbox
  const handleToggleFeature = (featureId) => {
    setSelectedFeatureIds((prev) => {
      const exists = prev.includes(featureId);
      if (exists) {
        return prev.filter((id) => id !== featureId);
      } else {
        return [...prev, featureId];
      }
    });
  };

  // Select all or deselect all
  const handleSelectAll = (selectAll) => {
    if (selectAll) {
      const allIds = ALL_CUSTOM_FEATURES.map((f) => f.id);
      setSelectedFeatureIds(allIds);
    } else {
      setSelectedFeatureIds([]);
    }
  };

  // Preset quick selectors
  const handleSelectPreset = (categoryName) => {
    const catFeatureIds = ALL_CUSTOM_FEATURES.filter((f) => f.category === categoryName).map((f) => f.id);
    setSelectedFeatureIds((prev) => {
      const newSet = new Set([...prev, ...catFeatureIds]);
      return Array.from(newSet);
    });
  };

  // Create / Confirm Button Click: Saves granular selected features and updates sidebar
  const handleCreateCustomPanel = () => {
    handleSaveShopDetails();

    if (typeof window !== 'undefined') {
      localStorage.setItem('klyro_custom_confirmed', 'true');
      localStorage.setItem('klyro_custom_selected_features', JSON.stringify(selectedFeatureIds));
      window.dispatchEvent(new Event('klyro_custom_sections_updated'));
    }
    setCreateSuccess(true);
    setTimeout(() => setCreateSuccess(false), 4500);
  };

  // Clear sidebar back to clean state (0 features in left sidebar)
  const handleClearSidebar = () => {
    setSelectedFeatureIds([]);
    if (typeof window !== 'undefined') {
      localStorage.removeItem('klyro_custom_confirmed');
      localStorage.setItem('klyro_custom_selected_features', JSON.stringify([]));
      window.dispatchEvent(new Event('klyro_custom_sections_updated'));
    }
    setCreateSuccess(false);
  };

  const selectedCount = selectedFeatureIds.length;
  const totalCount = ALL_CUSTOM_FEATURES.length;

  return (
    <div className="min-h-screen bg-slate-50/70 p-4 sm:p-6 lg:p-8 space-y-6">

      {/* ── TOP HERO BANNER: Custom Business Owner Panel ── */}
      <div className="rounded-3xl bg-slate-900 text-white p-6 sm:p-8 shadow-xl relative overflow-hidden border border-slate-800">
        <div className="absolute inset-0 pointer-events-none opacity-10">
          <svg className="w-full h-full object-cover" fill="none" viewBox="0 0 800 800">
            <circle cx="400" cy="400" r="320" stroke="currentColor" strokeDasharray="8 8" strokeWidth="1.5" />
            <circle cx="400" cy="400" r="220" stroke="currentColor" strokeWidth="1" />
            <path d="M0 400H800M400 0V800" stroke="currentColor" strokeWidth="1.5" />
          </svg>
        </div>
        <div className="absolute -top-32 -right-32 w-80 h-80 rounded-full bg-[#FF6A00]/15 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FF6A00]/20 border border-[#FF6A00]/40 text-[#FF6A00] text-xs font-bold tracking-wide">
              <Sliders className="w-3.5 h-3.5" />
              <span>CUSTOM BUSINESS OWNER PANEL BUILDER</span>
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white tracking-tight">
              Custom Dashboard
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Build your customized workspace feature by feature. Save your store profile details,
              then check the exact features you want below. <strong>Only the features you check will show in your left sidebar.</strong>
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-2 text-xs text-slate-400">
              <span className="font-semibold text-white">{shopName}</span>
              <span>•</span>
              <span>Type: <strong className="text-slate-200">{shopType}</strong></span>
              <span>•</span>
              <span>Location: <strong className="text-slate-200">{shopLocation}</strong></span>
            </div>
          </div>

          {/* Quick Metrics & Actions */}
          <div className="p-4 rounded-2xl bg-slate-800/80 border border-slate-700/80 backdrop-blur-sm flex items-center gap-4 shrink-0">
            <div className="w-12 h-12 rounded-xl bg-[#FF6A00]/20 text-[#FF6A00] flex items-center justify-center font-black text-xl">
              {selectedCount}
            </div>
            <div>
              <div className="text-xs text-slate-400 font-medium">Selected Features</div>
              <div className="text-sm font-bold text-white">
                {selectedCount} of {totalCount} Active
              </div>
              <div className="text-[10px] text-emerald-400 font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                Only Selected Features Show in Sidebar
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── TOAST / ALERT BANNERS ── */}
      {saveSuccess && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold flex items-center justify-between shadow-sm animate-in fade-in duration-200">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <Check className="w-4 h-4" />
            </div>
            <div>
              <div className="font-extrabold text-sm">Store Details Saved Successfully!</div>
              <div className="text-[11px] text-emerald-700 font-medium">Your store name, type, description, and location are saved in your business profile.</div>
            </div>
          </div>
          <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-full font-bold">Step 1 Saved</span>
        </div>
      )}

      {createSuccess && (
        <div className="p-4 rounded-2xl bg-slate-900 border border-[#FF6A00]/50 text-white text-xs font-bold flex items-center justify-between shadow-xl animate-in fade-in duration-200">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-[#FF6A00] text-white flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <div className="font-black text-sm text-white">Custom Business Panel Created Successfully!</div>
              <div className="text-[11px] text-slate-300 font-medium">
                Only the <strong>{selectedCount} selected features</strong> are now active in your left sidebar navigation.
              </div>
            </div>
          </div>
          <span className="text-xs bg-[#FF6A00]/20 text-[#FF6A00] border border-[#FF6A00]/40 px-3 py-1 rounded-full font-extrabold">Sidebar Updated</span>
        </div>
      )}

      {/* ── STEP 1: SHOP & BUSINESS PROFILE DETAILS ── */}
      <div className="rounded-3xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-6 border-b border-slate-100 mb-6">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-orange-100 text-[#FF6A00] text-[11px] font-black uppercase tracking-wider">
                Step 1 of 2
              </span>
              <h2 className="text-lg font-black text-slate-900 tracking-tight">
                Store & Business Profile Details
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Provide your shop name, store type, business description, and location to configure your custom owner profile.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSaveShopDetails}
              className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-2 shadow-sm transition-all"
            >
              <Save className="w-3.5 h-3.5 text-[#FF6A00]" />
              <span>Save Store Details</span>
            </button>
          </div>
        </div>

        <form onSubmit={handleSaveShopDetails} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Shop Name */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Shop / Store Name <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Store className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  placeholder="e.g. Royal Heritage Hub"
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#FF6A00]/20 focus:border-[#FF6A00] transition-all"
                  required
                />
              </div>
            </div>

            {/* Shop Type */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Shop / Business Type <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <select
                  value={shopType}
                  onChange={(e) => setShopType(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#FF6A00]/20 focus:border-[#FF6A00] transition-all bg-white"
                >
                  <option value="Multi-Brand Commercial Store">Multi-Brand Commercial Store</option>
                  <option value="Hybrid Restaurant & Café">Hybrid Restaurant & Café</option>
                  <option value="Boutique Hotel & Resort">Boutique Hotel & Resort</option>
                  <option value="Supermarket & Kirana Mart">Supermarket & Kirana Mart</option>
                  <option value="Retail Store & Lifestyle">Retail Store & Lifestyle</option>
                  <option value="Pharmacy & Healthcare Clinic">Pharmacy & Healthcare Clinic</option>
                  <option value="Custom Multi-Service Enterprise">Custom Multi-Service Enterprise</option>
                </select>
              </div>
            </div>
          </div>

          {/* Shop Description */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Shop Description & Services Overview
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe your shop services, operational branches, customer offerings..."
              className="w-full p-3 rounded-xl border border-slate-300 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#FF6A00]/20 focus:border-[#FF6A00] transition-all"
            />
          </div>

          {/* Shop Location with Auto-Detect */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold text-slate-700">
                Shop Location / City <span className="text-red-500">*</span>
              </label>
              <button
                type="button"
                onClick={handleAutoLocate}
                disabled={locating}
                className="text-[11px] text-[#FF6A00] hover:text-[#d95a00] font-bold flex items-center gap-1.5 transition-colors"
              >
                <Crosshair className={`w-3.5 h-3.5 ${locating ? "animate-spin text-[#FF6A00]" : ""}`} />
                <span>{locating ? "Detecting GPS..." : "Auto-Detect Current Location"}</span>
              </button>
            </div>
            <div className="relative">
              <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={shopLocation}
                onChange={(e) => setShopLocation(e.target.value)}
                placeholder="e.g. Sector 5, Salt Lake, Kolkata or Indiranagar, Bengaluru"
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#FF6A00]/20 focus:border-[#FF6A00] transition-all"
                required
              />
            </div>
            <p className="text-[10px] text-slate-400 mt-1">
              You can write your store location above or click <strong>Auto-Detect Current Location</strong> to use GPS.
            </p>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FF6A00] to-[#FF8A00] hover:from-[#EA5A00] hover:to-[#FF6A00] text-white font-extrabold text-xs shadow-md shadow-orange-500/20 flex items-center gap-2 transition-all hover:scale-[1.01]"
            >
              <Save className="w-4 h-4" />
              <span>Save Business Details & Proceed</span>
            </button>
          </div>
        </form>
      </div>

      {/* ── STEP 2: GRANULAR FEATURES LIST WITH CHECKBOXES ── */}
      <div className="rounded-3xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-6 border-b border-slate-100 mb-6">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-700 text-[11px] font-black uppercase tracking-wider">
                Step 2 of 2
              </span>
              <h2 className="text-lg font-black text-slate-900 tracking-tight">
                Select Features for Your Sidebar
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Below are all individual operational features available across all owner dashboards.
              Check the box beside any feature you want. <strong>Only the features you check will show in your left sidebar.</strong>
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleSelectAll(true)}
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all"
            >
              Select All (33)
            </button>
            <button
              type="button"
              onClick={() => handleSelectAll(false)}
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all"
            >
              Deselect All
            </button>
            <button
              type="button"
              onClick={handleClearSidebar}
              className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition-all"
              title="Remove all features from left sidebar"
            >
              Clean Left Sidebar (0)
            </button>
          </div>
        </div>

        {/* Filter Tabs & Search Bar */}
        <div className="space-y-3 mb-6">
          {/* Search Input */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search features by name, domain, route (e.g. room, barcode, kds, expiry, table, invoice, loyalty)..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#FF6A00]/20 focus:border-[#FF6A00] transition-all bg-slate-50/50"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-2.5 text-xs text-slate-400 hover:text-slate-600 font-bold"
              >
                Clear
              </button>
            )}
          </div>

          {/* Category Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {categoriesList.map((cat) => {
              const count = cat === 'ALL'
                ? ALL_CUSTOM_FEATURES.length
                : ALL_CUSTOM_FEATURES.filter((f) => f.category === cat).length;
              const activeCountInCat = cat === 'ALL'
                ? selectedCount
                : ALL_CUSTOM_FEATURES.filter((f) => f.category === cat && selectedSet.has(f.id)).length;
              const isActive = selectedCategoryTab === cat;

              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategoryTab(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 shrink-0 ${
                    isActive
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <span>{cat === 'ALL' ? 'All Features' : cat}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                      isActive ? 'bg-[#FF6A00] text-white' : 'bg-white text-slate-600'
                    }`}
                  >
                    {activeCountInCat}/{count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Features Checklist Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredFeatures.map((feat) => {
            const isChecked = selectedSet.has(feat.id);
            const Icon = feat.icon;

            return (
              <div
                key={feat.id}
                onClick={() => handleToggleFeature(feat.id)}
                className={`rounded-2xl p-4 border transition-all duration-200 cursor-pointer flex items-start gap-3.5 ${
                  isChecked
                    ? 'bg-slate-900/5 border-slate-900 ring-1 ring-slate-900/15 shadow-sm'
                    : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/50 opacity-75 hover:opacity-100'
                }`}
              >
                {/* Checkbox */}
                <div className="pt-0.5 shrink-0">
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => {}} // handled by parent div
                    className="w-5 h-5 rounded-md text-[#FF6A00] focus:ring-[#FF6A00] border-slate-300 cursor-pointer accent-[#FF6A00]"
                  />
                </div>

                {/* Feature Icon */}
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-all ${
                    isChecked
                      ? 'bg-slate-900 text-[#FF6A00] shadow-xs'
                      : 'bg-slate-100 text-slate-400'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-xs font-black text-slate-900 truncate">
                      {feat.name}
                    </h4>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 shrink-0">
                      {feat.category}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                    {feat.description}
                  </p>
                  <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400">
                    <span className="font-mono">{feat.path}</span>
                    <span
                      className={`font-bold ${
                        isChecked ? 'text-emerald-600' : 'text-slate-400'
                      }`}
                    >
                      {isChecked ? '✓ In Left Sidebar' : 'Hidden'}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* ── CREATE CUSTOM PANEL BUTTON (The Core Requested Action) ── */}
        <div className="mt-8 pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-xs text-slate-500">
            At first, all features are removed from your left sidebar. Only the <strong>{selectedCount} checked & confirmed features</strong> will be displayed.
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <button
              type="button"
              onClick={handleClearSidebar}
              className="px-5 py-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs tracking-wide border border-slate-300 transition-all"
            >
              Clean Left Sidebar (0)
            </button>
            <button
              type="button"
              onClick={handleCreateCustomPanel}
              className="flex-1 sm:flex-none px-8 py-3.5 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 hover:from-black hover:to-slate-800 text-white font-black text-xs sm:text-sm tracking-wide shadow-xl flex items-center justify-center gap-3 transition-all hover:scale-[1.02] border border-slate-700"
            >
              <Sparkles className="w-4 h-4 text-[#FF6A00]" />
              <span>Confirm & Show in Left Sidebar ({selectedCount} Features Selected) →</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── STEP 3: QUICK WORKSPACE LAUNCHPAD ── */}
      <div className="rounded-3xl bg-white border border-slate-200 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-black text-slate-900 tracking-tight flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#FF6A00]" />
              <span>Quick Launchpad: Selected Features</span>
            </h3>
            <p className="text-xs text-slate-500">
              One-click fast launch into any operational feature you checked for your panel.
            </p>
          </div>
          <span className="text-xs font-semibold text-slate-400">
            Instant Jump
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {selectedSet.has('hotel-tape-chart') && (
            <Link
              to="/hotel/front-desk"
              className="p-3.5 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-all flex flex-col items-center text-center gap-2 group"
            >
              <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Hotel className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-slate-800">Room Tape Chart</span>
              <span className="text-[10px] text-slate-500">Hotel PMS Grid</span>
            </Link>
          )}

          {selectedSet.has('rest-tables') && (
            <Link
              to="/restaurant/tables"
              className="p-3.5 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-all flex flex-col items-center text-center gap-2 group"
            >
              <div className="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-600 flex items-center justify-center group-hover:scale-105 transition-transform">
                <UtensilsCrossed className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-slate-800">Floor & Tables</span>
              <span className="text-[10px] text-slate-500">Dine-In Management</span>
            </Link>
          )}

          {selectedSet.has('billing-pos-terminal') && (
            <Link
              to="/pos/terminal"
              className="p-3.5 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-all flex flex-col items-center text-center gap-2 group"
            >
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center group-hover:scale-105 transition-transform">
                <CreditCard className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-slate-800">POS Terminal</span>
              <span className="text-[10px] text-slate-500">F2 Blitz Billing</span>
            </Link>
          )}

          {selectedSet.has('inv-items') && (
            <Link
              to="/inventory/items"
              className="p-3.5 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-all flex flex-col items-center text-center gap-2 group"
            >
              <div className="w-10 h-10 rounded-xl bg-cyan-500/10 text-cyan-600 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Boxes className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-slate-800">Stock Master</span>
              <span className="text-[10px] text-slate-500">SKU Ledger</span>
            </Link>
          )}

          {selectedSet.has('pharm-opd') && (
            <Link
              to="/pos/clinic"
              className="p-3.5 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-all flex flex-col items-center text-center gap-2 group"
            >
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Stethoscope className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-slate-800">Doctor Chamber</span>
              <span className="text-[10px] text-slate-500">OPD & Rx Clinic</span>
            </Link>
          )}

          {selectedSet.has('loyalty-whatsapp') && (
            <Link
              to="/marketing/reviews"
              className="p-3.5 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-all flex flex-col items-center text-center gap-2 group"
            >
              <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-600 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Award className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-slate-800">WhatsApp Receipts</span>
              <span className="text-[10px] text-slate-500">Reviews & Retention</span>
            </Link>
          )}
        </div>
      </div>

    </div>
  );
}
