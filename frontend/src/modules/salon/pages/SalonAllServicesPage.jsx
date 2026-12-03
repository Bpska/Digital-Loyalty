import { getImageUrl } from '@/core/api/httpClient';
import { useAuthStore } from '@/store/authStore';
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Scissors,
  Plus,
  Search,
  Filter,
  Clock,
  IndianRupee,
  CheckCircle2,
  XCircle,
  Sparkles,
  Edit2,
  Trash2,
  Eye,
  Check,
  Tag,
  Users,
  Layers,
  ChevronRight,
  TrendingUp,
  SlidersHorizontal,
  X
} from 'lucide-react';
import {
  salonServiceService,
  SALON_SERVICE_CATEGORIES,
  SALON_GENDER_TARGETS
} from '../services/salonServiceService';

export default function SalonAllServicesPage() {
  const role = useAuthStore((state) => state.user?.membershipRole);
  const businessId = useAuthStore((state) => state.user?.businessId);
  const businessName = useAuthStore((state) => state.user?.business?.name);
  const canManageServices = ['OWNER', 'ADMIN', 'MANAGER'].includes(role);
  const navigate = useNavigate();

  const [services, setServices] = useState([]);
  const [drafts, setDrafts] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [recovering, setRecovering] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [availabilityFilter, setAvailabilityFilter] = useState('ALL'); // ALL | AVAILABLE | UNAVAILABLE
  const [genderFilter, setGenderFilter] = useState('ALL');
  const [viewMode, setViewMode] = useState('MANAGEMENT'); // MANAGEMENT | CUSTOMER_PREVIEW

  // Edit Modal State
  const [editingService, setEditingService] = useState(null);
  const [editPrice, setEditPrice] = useState('');
  const [editOfferPrice, setEditOfferPrice] = useState('');
  const [editDuration, setEditDuration] = useState('');
  const [editStatus, setEditStatus] = useState('AVAILABLE');
  const [editError, setEditError] = useState('');

  // Toast State
  const [toastMessage, setToastMessage] = useState('');

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3000);
  };

  const syncCatalogue = useCallback(() => {
    setServices(salonServiceService.getServices());
    setDrafts(salonServiceService.getRecoverableDrafts());
  }, []);

  const loadServices = useCallback(async () => {
    const isCurrent = () => useAuthStore.getState().user?.businessId === businessId;
    try {
      await salonServiceService.fetchLiveServices({ reportError: true });
      if (isCurrent()) setLoadError('');
    } catch (error) {
      if (isCurrent()) setLoadError(error.message || 'Could not load Salon services.');
    } finally {
      if (isCurrent()) {
        syncCatalogue();
        setIsLoading(false);
      }
    }
  }, [businessId, syncCatalogue]);

  useEffect(() => {
    setIsLoading(true);
    setLoadError('');
    syncCatalogue();
    loadServices();
    const interval = setInterval(loadServices, 10000);
    window.addEventListener('salon_services_changed', syncCatalogue);
    return () => {
      clearInterval(interval);
      window.removeEventListener('salon_services_changed', syncCatalogue);
    };
  }, [loadServices, syncCatalogue]);

  const recoverDrafts = async () => {
    if (!drafts.length || recovering ||
        !window.confirm(`Restore ${drafts.length} browser draft(s) to ${businessName || 'this business'}?`)) return;
    setRecovering(true);
    let restored = 0;
    try {
      for (const draft of drafts) {
        if (useAuthStore.getState().user?.businessId !== businessId) break;
        await salonServiceService.addService(draft, { recoveryId: draft.id });
        restored++;
      }
      if (restored) showToast(`Restored ${restored} service(s) to the catalogue.`);
    } catch (error) {
      showToast(`Restored ${restored} service(s). ${error.message || 'Could not recover the remaining drafts.'}`);
    } finally {
      syncCatalogue();
      setRecovering(false);
    }
  };

  // ── TOGGLE AVAILABILITY HANDLER ──
  const handleToggleAvailability = async (service) => {
    try {
      const updated = await salonServiceService.toggleAvailability(service);
      loadServices();
      const statusText = updated.status === 'AVAILABLE' ? 'Available (Active in App)' : 'Unavailable (Paused)';
      showToast(`"${service.name}" is now ${statusText}!`);
    } catch (err) {
      showToast(err.message || 'Failed to update service availability.');
    }
  };

  // ── CLEAR ALL SERVICES HANDLER ──
  const handleClearAllServices = async () => {
    if (window.confirm('Are you sure you want to remove ALL services from your salon business panel? This will clear all catalog items.')) {
      try {
        await salonServiceService.clearAllServices();
        loadServices();
        showToast('All salon services removed successfully.');
      } catch (err) {
        showToast(err.message || 'Could not remove all salon services.');
      }
    }
  };

  // ── DELETE HANDLER ──
  const handleDeleteService = async (id, name) => {
    if (window.confirm(`Are you sure you want to delete "${name}" from your salon services catalog?`)) {
      try {
        await salonServiceService.deleteService(id);
        loadServices();
        showToast(`"${name}" deleted from catalog.`);
      } catch (err) {
        showToast(err.message || 'Could not remove salon service.');
      }
    }
  };

  // ── OPEN EDIT MODAL ──
  const handleOpenEdit = (service) => {
    setEditingService(service);
    setEditPrice(String(service.price));
    setEditOfferPrice(service.offerPrice ? String(service.offerPrice) : '');
    setEditDuration(String(service.durationMinutes));
    setEditStatus(service.status);
    setEditError('');
  };

  // ── SAVE EDIT ──
  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingService) return;

    const p = parseFloat(editPrice);
    if (!p || p <= 0) {
      setEditError('Valid service price is required.');
      return;
    }

    const op = editOfferPrice ? parseFloat(editOfferPrice) : null;
    if (op !== null && op >= p) {
      setEditError('Offer price must be less than regular price.');
      return;
    }

    const d = parseInt(editDuration, 10);
    if (!d || d <= 0) {
      setEditError('Duration must be greater than zero.');
      return;
    }

    try {
      await salonServiceService.updateService(editingService.id, {
        price: p,
        offerPrice: op,
        durationMinutes: d,
        status: editStatus
      });
      loadServices();
      showToast(`Updated "${editingService.name}" successfully!`);
      setEditingService(null);
    } catch (err) {
      setEditError(err.message || 'Failed to update service.');
    }
  };

  // ── FILTERED SERVICES ──
  const filteredServices = useMemo(() => {
    return services.filter((s) => {
      const matchSearch =
        s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (s.description || '').toLowerCase().includes(searchQuery.toLowerCase());

      const matchCategory = selectedCategory === 'ALL' || s.category === selectedCategory;
      const matchStatus = availabilityFilter === 'ALL' || s.status === availabilityFilter;
      const matchGender = genderFilter === 'ALL' || s.gender === genderFilter;

      return matchSearch && matchCategory && matchStatus && matchGender;
    });
  }, [services, searchQuery, selectedCategory, availabilityFilter, genderFilter]);

  // ── SUMMARY METRICS ──
  const summary = useMemo(() => {
    const total = services.length;
    const available = services.filter((s) => s.status === 'AVAILABLE').length;
    const unavailable = total - available;
    const avgPrice =
      total > 0
        ? Math.round(
            services.reduce((sum, s) => sum + (Number(s.offerPrice || s.price) || 0), 0) / total
          )
        : 0;
    return { total, available, unavailable, avgPrice };
  }, [services]);

  return (
    <div className="w-full space-y-6 pb-14 font-sans">
      {/* ── Top Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200/80 text-xs font-bold mb-1">
            <Scissors className="w-3.5 h-3.5 text-emerald-700" />
            <span>2. Services Subsection</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            All Salon Services
          </h1>
          <p className="text-xs text-slate-500">
            Manage your salon's service menu, set pricing & duration, and toggle instant live availability for customer booking.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* View Mode Toggle */}
          <div className="inline-flex items-center p-1 bg-slate-100 rounded-xl text-xs font-bold border border-slate-200">
            <button
              onClick={() => setViewMode('MANAGEMENT')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                viewMode === 'MANAGEMENT'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {canManageServices ? 'Owner Controls' : 'Service Catalogue'}
            </button>
            <button
              onClick={() => setViewMode('CUSTOMER_PREVIEW')}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                viewMode === 'CUSTOMER_PREVIEW'
                  ? 'bg-[#007F5F] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Customer Storefront</span>
            </button>
          </div>

          {canManageServices && services.length > 0 && (
            <button
              onClick={handleClearAllServices}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold transition-all active:scale-95"
              title="Remove all services from panel"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Remove All Services</span>
            </button>
          )}

          {canManageServices && (
          <Link
            to="/salon/services/new"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#007F5F] hover:bg-[#005F47] text-white text-xs font-extrabold shadow-md shadow-emerald-900/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            <Plus className="w-4 h-4" />
            <span>Add Service</span>
          </Link>
          )}
        </div>
      </div>

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 p-4 rounded-2xl bg-slate-900 text-white text-xs font-bold shadow-2xl flex items-center gap-2.5 animate-bounce">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ── Quick KPI Metric Cards ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {/* Metric 1: Total Services */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase text-slate-400">Total Services</span>
            <p className="text-2xl font-black text-slate-900 mt-0.5">{summary.total}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold">
            <Scissors className="w-5 h-5" />
          </div>
        </div>

        {/* Metric 2: Available Now */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase text-slate-400">Available Now</span>
            <p className="text-2xl font-black text-emerald-600 mt-0.5 flex items-center gap-1.5">
              <span>{summary.available}</span>
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        {/* Metric 3: Out of Service */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase text-slate-400">Paused / Off</span>
            <p className="text-2xl font-black text-slate-500 mt-0.5">{summary.unavailable}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center font-bold">
            <XCircle className="w-5 h-5" />
          </div>
        </div>

        {/* Metric 4: Average Price */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase text-slate-400">Avg Service Price</span>
            <p className="text-2xl font-black text-slate-900 mt-0.5 font-mono">
              ₹{summary.avgPrice.toLocaleString('en-IN')}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            <IndianRupee className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* ── Filters & Search Bar ── */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-3 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Search Box */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by service name, category, treatment steps..."
              className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
            />
          </div>

          {/* Quick Filters */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Availability Filter */}
            <select
              value={availabilityFilter}
              onChange={(e) => setAvailabilityFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
            >
              <option value="ALL">All Status</option>
              <option value="AVAILABLE">Available Only</option>
              <option value="UNAVAILABLE">Paused / Unavailable</option>
            </select>

            {/* Target Gender */}
            <select
              value={genderFilter}
              onChange={(e) => setGenderFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
            >
              <option value="ALL">All Genders</option>
              {SALON_GENDER_TARGETS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>

            {(searchQuery || selectedCategory !== 'ALL' || availabilityFilter !== 'ALL' || genderFilter !== 'ALL') && (
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('ALL');
                  setAvailabilityFilter('ALL');
                  setGenderFilter('ALL');
                }}
                className="px-3 py-2 rounded-xl border border-emerald-200 text-emerald-700 text-xs font-bold hover:bg-emerald-50 transition-colors"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-1 no-scrollbar">
          <button
            onClick={() => setSelectedCategory('ALL')}
            className={`px-3 py-1.5 rounded-full text-xs font-bold shrink-0 transition-all ${
              selectedCategory === 'ALL'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All Categories ({services.length})
          </button>
          {SALON_SERVICE_CATEGORIES.map((cat) => {
            const count = services.filter((s) => s.category === cat).length;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold shrink-0 transition-all ${
                  selectedCategory === cat
                    ? 'bg-[#007F5F] text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {loadError && (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
          <span>Could not refresh Salon services. {loadError}</span>
          <button type="button" className="font-semibold underline" onClick={loadServices}>Retry</button>
        </div>
      )}
      {canManageServices && drafts.length > 0 && (
        <div className="space-y-2 rounded-xl border border-teal-200 bg-teal-50 p-4 text-sm text-teal-900">
          <p className="font-semibold">Service drafts saved in this browser</p>
          <p>{drafts.map((draft) => draft.name).join(', ')}</p>
          <button type="button" disabled={recovering} onClick={recoverDrafts} className="rounded-lg bg-teal-700 px-3 py-2 font-semibold text-white disabled:opacity-60">
            {recovering ? 'Restoring…' : 'Restore to this salon'}
          </button>
        </div>
      )}

      {/* ── SERVICES LISTING ── */}
      {isLoading && services.length === 0 ? (
        <p role="status" className="p-6 text-sm text-slate-600">Loading Salon services…</p>
      ) : loadError && services.length === 0 ? null : filteredServices.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-3">
          <Scissors className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-base font-extrabold text-slate-900">No salon services found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {searchQuery || selectedCategory !== 'ALL'
              ? 'Try adjusting your search criteria or category filter.'
              : 'No services have been added yet.'}
          </p>
          {canManageServices && (
          <Link
            to="/salon/services/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#007F5F] hover:bg-[#005F47] text-white text-xs font-extrabold shadow-md shadow-emerald-900/20 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Service</span>
          </Link>
          )}
        </div>
      ) : viewMode === 'MANAGEMENT' ? (
        /* ── OWNER MANAGEMENT VIEW (Cards with live availability switches & edit actions) ── */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredServices.map((service) => {
            const isAvail = service.status === 'AVAILABLE';
            const regPrice = Number(service.price) || 0;
            const offPrice = Number(service.offerPrice) || 0;
            const hasDiscount = offPrice > 0 && regPrice > offPrice;
            const discountPercent = hasDiscount ? Math.round(((regPrice - offPrice) / regPrice) * 100) : 0;

            return (
              <div
                key={service.id}
                className={`bg-white rounded-3xl border transition-all p-5 flex flex-col justify-between shadow-xs hover:shadow-md ${
                  isAvail ? 'border-slate-200/90 hover:border-emerald-300' : 'border-slate-200 opacity-80 bg-slate-50/40'
                }`}
              >
                <div className="space-y-3">
                  {/* Top Bar: Category, Badge & Availability Toggle */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-bold">
                      {service.category}
                    </span>

                    {/* LIVE AVAILABILITY TOGGLE BUTTON */}
                    <button
                      type="button"
                      disabled={!canManageServices}
                      onClick={() => handleToggleAvailability(service)}
                      className={`px-3 py-1 rounded-full text-xs font-extrabold border transition-all flex items-center gap-1.5 active:scale-95 ${
                        isAvail
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                          : 'bg-slate-100 text-slate-500 border-slate-300 hover:bg-slate-200'
                      }`}
                      title="Click to toggle Available vs Unavailable in app"
                    >
                      <span className={`w-2 h-2 rounded-full ${isAvail ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
                      <span>{isAvail ? 'Available' : 'Paused'}</span>
                    </button>
                  </div>

                  {service.imageUrl && (
                      <img src={getImageUrl(service.imageUrl)} alt="" loading="lazy" className="mb-2 h-32 w-full rounded-xl object-cover" />
                    )}

                  {/* Title & Description */}
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-extrabold text-slate-900 leading-snug">
                        {service.name}
                      </h3>
                      {service.popularityBadge && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-extrabold shrink-0">
                          {service.popularityBadge}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                      {service.description || 'Professional salon grooming procedure performed by experienced specialists.'}
                    </p>
                  </div>

                  {/* Meta Chips: Duration & Gender */}
                  <div className="flex flex-wrap items-center gap-2 text-xs pt-1">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-bold font-mono">
                      <Clock className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{service.durationMinutes} mins</span>
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 font-medium">
                      <Users className="w-3 h-3 text-slate-400" />
                      <span>{service.gender}</span>
                    </span>
                  </div>

                  {/* Included Items Checklist */}
                  {service.includedItems && service.includedItems.length > 0 && (
                    <div className="pt-2 border-t border-slate-100 space-y-1">
                      <p className="text-[10px] font-bold uppercase text-slate-400">Steps Included</p>
                      <div className="space-y-0.5">
                        {service.includedItems.slice(0, 3).map((it, idx) => (
                          <div key={idx} className="flex items-center gap-1.5 text-[11px] text-slate-600">
                            <Check className="w-3 h-3 text-emerald-500 shrink-0" />
                            <span className="truncate">{it}</span>
                          </div>
                        ))}
                        {service.includedItems.length > 3 && (
                          <span className="text-[10px] text-emerald-700 font-bold pl-4.5">
                            +{service.includedItems.length - 3} more
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Bottom Row: Pricing & Actions */}
                <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-2 mt-3">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-slate-400">Price in App</span>
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-lg font-black text-slate-900 font-mono">
                        ₹{hasDiscount ? offPrice.toLocaleString('en-IN') : regPrice.toLocaleString('en-IN')}
                      </span>
                      {hasDiscount && (
                        <>
                          <span className="text-xs text-slate-400 line-through font-mono">
                            ₹{regPrice.toLocaleString('en-IN')}
                          </span>
                          <span className="text-[10px] font-extrabold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">
                            {discountPercent}% OFF
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {canManageServices && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(service)}
                      className="p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                      title="Quick Edit Price & Time"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteService(service.id, service.name)}
                      className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                      title="Delete Service"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* ── CUSTOMER STOREFRONT PREVIEW (Exact customer-facing app menu experience) ── */
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-gradient-to-r from-[#004D39] via-[#007F5F] to-[#004D39] text-white flex items-center justify-between shadow-md">
            <div>
              <h2 className="text-sm font-black flex items-center gap-1.5">
                <Eye className="w-4 h-4" />
                <span>Customer Storefront App Preview</span>
              </h2>
              <p className="text-xs text-emerald-100 mt-0.5">
                This shows the exact service catalog customers see on their phone when visiting this salon.
              </p>
            </div>
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-white/20 backdrop-blur-md">
              {filteredServices.filter((s) => s.status === 'AVAILABLE').length} Bookable Services
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredServices.map((service) => {
              const isAvail = service.status === 'AVAILABLE';
              const regPrice = Number(service.price) || 0;
              const offPrice = Number(service.offerPrice) || 0;
              const hasDiscount = offPrice > 0 && regPrice > offPrice;

              return (
                <div
                  key={service.id}
                  className={`bg-white rounded-3xl border p-5 flex flex-col justify-between shadow-sm transition-all ${
                    isAvail ? 'border-slate-200/90 hover:shadow-md' : 'border-slate-200 opacity-60 bg-slate-50'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-bold">
                        {service.category}
                      </span>
                      {service.popularityBadge && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-extrabold">
                          {service.popularityBadge}
                        </span>
                      )}
                    </div>

                    <div>
                      <h3 className="text-base font-extrabold text-slate-900">
                        {service.name}
                      </h3>
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                        {service.description}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1 font-bold text-slate-800">
                        <Clock className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{service.durationMinutes} mins</span>
                      </span>
                      <span>•</span>
                      <span>{service.gender}</span>
                    </div>

                    {service.includedItems && service.includedItems.length > 0 && (
                      <div className="space-y-1 pt-2 border-t border-slate-100">
                        {service.includedItems.slice(0, 3).map((it, idx) => (
                          <div key={idx} className="flex items-center gap-1.5 text-xs text-slate-700">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                            <span>{it}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between mt-3">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400">Total Price</span>
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-lg font-black text-slate-900 font-mono">
                          ₹{hasDiscount ? offPrice.toLocaleString('en-IN') : regPrice.toLocaleString('en-IN')}
                        </span>
                        {hasDiscount && (
                          <span className="text-xs text-slate-400 line-through font-mono">
                            ₹{regPrice.toLocaleString('en-IN')}
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      onClick={() => handleOpenEditModal(service)}
                      className="px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-200 text-slate-700 hover:bg-slate-50 transition-all flex items-center gap-1.5 shadow-xs"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-slate-500" />
                      <span>Edit Service</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── QUICK EDIT MODAL ── */}
      {editingService && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full border border-slate-200 shadow-2xl p-6 space-y-4 animate-scaleUp">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">Quick Edit Service Details</h3>
                <p className="text-xs text-slate-500 mt-0.5 truncate max-w-[280px]">
                  {editingService.name}
                </p>
              </div>
              <button
                onClick={() => setEditingService(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {editError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                {editError}
              </div>
            )}

            <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Standard Price (₹)</label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-slate-400 font-bold">₹</span>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-300 font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Special Offer Price (₹)</label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-emerald-600 font-bold">₹</span>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={editOfferPrice}
                    onChange={(e) => setEditOfferPrice(e.target.value)}
                    placeholder="Leave empty for no offer"
                    className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-300 font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Duration (Minutes)</label>
                <div className="relative">
                  <Clock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="number"
                    min="5"
                    max="300"
                    step="5"
                    value={editDuration}
                    onChange={(e) => setEditDuration(e.target.value)}
                    className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-300 font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Availability Status</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setEditStatus('AVAILABLE')}
                    className={`py-2 rounded-xl text-xs font-bold border transition-all ${
                      editStatus === 'AVAILABLE'
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    Available Now
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditStatus('UNAVAILABLE')}
                    className={`py-2 rounded-xl text-xs font-bold border transition-all ${
                      editStatus === 'UNAVAILABLE'
                        ? 'bg-slate-700 text-white border-slate-700 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    Paused / Off
                  </button>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingService(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#007F5F] hover:bg-[#005F47] text-white font-extrabold shadow-md shadow-emerald-900/20 transition-all"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

