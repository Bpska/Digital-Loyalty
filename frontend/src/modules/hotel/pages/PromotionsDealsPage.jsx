import React, { useState, useEffect, useMemo } from 'react';
import {
  Tag,
  Clock,
  Sparkles,
  Percent,
  CheckCircle2,
  AlertTriangle,
  Plus,
  Trash2,
  Calendar,
  Lock,
  ArrowRight,
  Edit2,
  X,
  Check,
  ReceiptIndianRupee,
  Layers,
  ChevronRight,
  TrendingDown,
  Info,
  CalendarRange,
  Zap,
  Ticket,
  AlertCircle,
  RotateCcw
} from 'lucide-react';
import HotelNavHeader from '../components/HotelNavHeader';
import { hotelApi } from '../api/hotelApi';

// Default initial published offers with active, upcoming, and expired examples
const DEFAULT_OFFERS = [
  {
    id: 'offer-1',
    name: 'Upcoming Weekend Getaway Offer',
    roomType: 'Deluxe Suite Room',
    startDate: '2026-11-06',
    startTime: '10:00',
    endDate: '2026-11-08',
    endTime: '23:59',
    actualPrice: 4899,
    discountPercent: 20,
    offerPrice: 3919,
    status: 'ACTIVE',
    description: 'Special 20% discount on Deluxe Suite Room for weekend stay.'
  },
  {
    id: 'offer-2',
    name: 'Festive Season Mid-Week Special',
    roomType: 'Executive King Room',
    startDate: '2026-11-12',
    startTime: '08:00',
    endDate: '2026-11-16',
    endTime: '20:00',
    actualPrice: 3499,
    discountPercent: 25,
    offerPrice: 2624,
    status: 'UPCOMING',
    description: 'Flat 25% discount for festival advance bookings.'
  },
  {
    id: 'offer-expired-demo',
    name: 'Diwali Early Bird Flash Sale',
    roomType: 'Standard Room',
    startDate: '2026-10-28',
    startTime: '00:01',
    endDate: '2026-11-02',
    endTime: '23:59',
    actualPrice: 2499,
    discountPercent: 30,
    offerPrice: 1749,
    status: 'ACTIVE',
    description: 'Special flash sale promotion that has now ended.'
  }
];

export default function PromotionsDealsPage() {
  // Published Offers State (Loaded from localStorage or defaults)
  const [offers, setOffers] = useState(() => {
    try {
      const saved = localStorage.getItem('klyro_hotel_published_offers');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return DEFAULT_OFFERS;
  });

  const [properties, setProperties] = useState([]);
  const [roomTypes, setRoomTypes] = useState([
    { id: 'rt-1', name: 'Deluxe Suite Room', code: 'DELU', basePrice: 4899 },
    { id: 'rt-2', name: 'Executive King Room', code: 'EXEC', basePrice: 3499 },
    { id: 'rt-3', name: 'Standard Room', code: 'STAN', basePrice: 2499 }
  ]);

  // Tab filter: 'ALL' | 'LIVE' | 'UPCOMING' | 'EXPIRED'
  const [activeFilterTab, setActiveFilterTab] = useState('ALL');

  // Modals state
  const [isCreateOfferModalOpen, setIsCreateOfferModalOpen] = useState(false);
  const [isPromoCodeModalOpen, setIsPromoCodeModalOpen] = useState(false);
  const [editingOfferId, setEditingOfferId] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);

  // Form State for Create / Edit Offer
  const [offerForm, setOfferForm] = useState({
    name: '',
    roomType: 'Deluxe Suite Room',
    startDate: new Date().toISOString().slice(0, 10),
    startTime: '10:00',
    endDate: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
    endTime: '23:59',
    discountPercent: 20,
    description: ''
  });

  // Persist offers to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('klyro_hotel_published_offers', JSON.stringify(offers));
    } catch {
      // ignore
    }
  }, [offers]);

  // Load properties and room types
  useEffect(() => {
    async function loadData() {
      try {
        const props = await hotelApi.getProperties();
        const list = Array.isArray(props) ? props : (props?.data || []);
        setProperties(list);
        if (list.length > 0) {
          const detailed = await hotelApi.getProperty(list[0].id);
          if (detailed?.roomTypes && detailed.roomTypes.length > 0) {
            setRoomTypes(detailed.roomTypes.map(rt => ({
              id: rt.id,
              name: rt.name,
              code: rt.name.slice(0, 4).toUpperCase(),
              basePrice: Number(rt.basePrice) || (rt.name.includes('Suite') ? 4899 : 3499)
            })));
          }
        }
      } catch (err) {
        console.warn('Fallback loading room types for offers:', err);
      }
    }
    loadData();
  }, []);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  /**
   * Helper: Get real price for a room type on a given date from Rate & Availability subsection
   */
  const getRealPriceForRoomAndDate = (roomTypeName, dateIso) => {
    const targetRoom = roomTypes.find(r => r.name === roomTypeName) || roomTypes[0];
    const base = targetRoom ? Number(targetRoom.basePrice) : 3499;

    if (!dateIso) return { price: base, source: 'Base Rate' };

    try {
      // 1. Check date overrides from Rate & Availability
      const overridesStr = localStorage.getItem('klyro_hotel_date_overrides');
      if (overridesStr) {
        const overrides = JSON.parse(overridesStr);
        const dateOverride = overrides[dateIso]?.[roomTypeName];
        if (dateOverride?.rate) {
          return {
            price: Number(dateOverride.rate),
            source: 'Rate Calendar Override'
          };
        }
      }

      // 2. Check advance / bulk rates rules
      const advRulesStr = localStorage.getItem('klyro_hotel_advance_rate_rules');
      if (advRulesStr) {
        const advRules = JSON.parse(advRulesStr);
        const targetTime = new Date(dateIso).getTime();
        const dayOfWeek = new Date(dateIso).toLocaleDateString('en-US', { weekday: 'short' });

        const matchingAdv = advRules.find(r => {
          if (r.status === 'PAUSED') return false;
          const s = new Date(r.startDate).getTime();
          const e = new Date(r.endDate).getTime();
          const inRange = targetTime >= s && targetTime <= e;
          const inDay = (r.days || []).includes(dayOfWeek);
          const inCat = (r.categories || []).includes(roomTypeName);
          return inRange && inDay && inCat;
        });

        if (matchingAdv) {
          let advPrice = base;
          if (matchingAdv.adjustType === 'PERCENT') {
            advPrice = Math.round(base * (1 + matchingAdv.adjustValue / 100));
          } else {
            advPrice = Number(matchingAdv.adjustValue);
          }
          return {
            price: advPrice,
            source: `Advance Rule: ${matchingAdv.name}`
          };
        }
      }
    } catch (e) {
      console.warn('Error reading real price from rate availability:', e);
    }

    return { price: base, source: 'Rate & Availability Base Tariff' };
  };

  // Real-time calculation for the current form inputs
  const currentFormPriceInfo = useMemo(() => {
    const info = getRealPriceForRoomAndDate(offerForm.roomType, offerForm.startDate);
    const actualPrice = info.price;
    const discount = Math.round((actualPrice * (Number(offerForm.discountPercent) || 0)) / 100);
    const finalOfferPrice = Math.max(0, actualPrice - discount);

    return {
      actualPrice,
      source: info.source,
      discountAmount: discount,
      finalOfferPrice
    };
  }, [offerForm.roomType, offerForm.startDate, offerForm.discountPercent, roomTypes]);

  // Open Create Modal
  const handleOpenCreateOffer = () => {
    setEditingOfferId(null);
    const today = new Date().toISOString().slice(0, 10);
    const end = new Date(Date.now() + 4 * 86400000).toISOString().slice(0, 10);

    setOfferForm({
      name: '',
      roomType: roomTypes[0]?.name || 'Deluxe Suite Room',
      startDate: today,
      startTime: '10:00',
      endDate: end,
      endTime: '23:59',
      discountPercent: 20,
      description: ''
    });
    setIsCreateOfferModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEditOffer = (offer) => {
    setEditingOfferId(offer.id);
    setOfferForm({
      name: offer.name,
      roomType: offer.roomType,
      startDate: offer.startDate,
      startTime: offer.startTime || '10:00',
      endDate: offer.endDate,
      endTime: offer.endTime || '23:59',
      discountPercent: offer.discountPercent,
      description: offer.description || ''
    });
    setIsCreateOfferModalOpen(true);
  };

  // Quick Extend / Reactivate an expired offer
  const handleExtendOffer = (offer) => {
    setEditingOfferId(offer.id);
    const today = new Date();
    const newEnd = new Date(today.getTime() + 5 * 86400000).toISOString().slice(0, 10);

    setOfferForm({
      name: offer.name,
      roomType: offer.roomType,
      startDate: today.toISOString().slice(0, 10),
      startTime: '10:00',
      endDate: newEnd,
      endTime: '23:59',
      discountPercent: offer.discountPercent,
      description: offer.description || ''
    });
    setIsCreateOfferModalOpen(true);
  };

  // Submit / Publish Offer
  const handlePublishOffer = (e) => {
    e.preventDefault();

    if (!offerForm.name.trim()) {
      alert('Please enter an Offer Name.');
      return;
    }

    const startDateTime = new Date(`${offerForm.startDate}T${offerForm.startTime}`);
    const endDateTime = new Date(`${offerForm.endDate}T${offerForm.endTime}`);

    if (endDateTime <= startDateTime) {
      alert('Offer End Date & Time must be later than Offer Start Date & Time.');
      return;
    }

    const { actualPrice, finalOfferPrice } = currentFormPriceInfo;

    const offerData = {
      name: offerForm.name.trim(),
      roomType: offerForm.roomType,
      startDate: offerForm.startDate,
      startTime: offerForm.startTime,
      endDate: offerForm.endDate,
      endTime: offerForm.endTime,
      actualPrice,
      discountPercent: Number(offerForm.discountPercent),
      offerPrice: finalOfferPrice,
      description: offerForm.description,
      status: 'ACTIVE',
      updatedAt: new Date().toISOString()
    };

    if (editingOfferId) {
      setOffers(prev => prev.map(o => o.id === editingOfferId ? { ...o, ...offerData } : o));
      showToast(`Offer "${offerData.name}" updated successfully!`);
    } else {
      const newOffer = {
        id: `offer-${Date.now()}`,
        ...offerData,
        createdAt: new Date().toISOString()
      };
      setOffers(prev => [newOffer, ...prev]);
      showToast(`Offer "${offerData.name}" published! Active for ${offerForm.startDate} ➔ ${offerForm.endDate}.`);
    }

    setIsCreateOfferModalOpen(false);
  };

  const handleDeleteOffer = (id, name) => {
    if (!window.confirm(`Are you sure you want to delete the offer "${name}"?`)) return;
    setOffers(prev => prev.filter(o => o.id !== id));
    showToast(`Offer "${name}" has been removed.`);
  };

  const handleToggleOfferStatus = (id) => {
    setOffers(prev => prev.map(o => {
      if (o.id !== id) return o;
      const nextStatus = o.status === 'PAUSED' ? 'ACTIVE' : 'PAUSED';
      showToast(`Offer "${o.name}" is now ${nextStatus}`);
      return { ...o, status: nextStatus };
    }));
  };

  /**
   * Helper to determine exact time status of an offer:
   * - isExpired: now > endDateTime -> "OFFER TIME IS OVER (EXPIRED)"
   * - isUpcoming: now < startDateTime -> "UPCOMING"
   * - isLive: between start & end -> "LIVE NOW"
   */
  const getOfferTimeStatus = (offer) => {
    if (offer.status === 'PAUSED') {
      return {
        label: 'PAUSED',
        isPaused: true,
        isExpired: false,
        isLive: false,
        color: 'bg-amber-100 text-amber-800 border-amber-200'
      };
    }

    try {
      const now = new Date();
      const start = new Date(`${offer.startDate}T${offer.startTime || '00:00'}`);
      const end = new Date(`${offer.endDate}T${offer.endTime || '23:59'}`);

      if (now > end) {
        return {
          label: 'OFFER TIME IS OVER',
          isPaused: false,
          isExpired: true,
          isLive: false,
          color: 'bg-rose-100 text-rose-800 border-rose-300 font-black'
        };
      }
      if (now < start) {
        return {
          label: 'UPCOMING',
          isPaused: false,
          isExpired: false,
          isLive: false,
          color: 'bg-blue-100 text-blue-800 border-blue-200'
        };
      }
      return {
        label: 'LIVE NOW',
        isPaused: false,
        isExpired: false,
        isLive: true,
        color: 'bg-emerald-100 text-emerald-800 border-emerald-300 animate-pulse'
      };
    } catch {
      return {
        label: 'ACTIVE',
        isPaused: false,
        isExpired: false,
        isLive: true,
        color: 'bg-emerald-100 text-emerald-800 border-emerald-200'
      };
    }
  };

  // Helper format friendly date and time
  const formatFriendlyDateTime = (dateStr, timeStr) => {
    try {
      const d = new Date(`${dateStr}T${timeStr || '00:00'}`);
      return d.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });
    } catch {
      return `${dateStr} ${timeStr || ''}`;
    }
  };

  // Filter offers based on active tab
  const filteredOffers = useMemo(() => {
    return offers.filter(offer => {
      const status = getOfferTimeStatus(offer);
      if (activeFilterTab === 'LIVE') return status.isLive;
      if (activeFilterTab === 'UPCOMING') return status.isUpcoming;
      if (activeFilterTab === 'EXPIRED') return status.isExpired;
      return true;
    });
  }, [offers, activeFilterTab]);

  const expiredCount = useMemo(() => {
    return offers.filter(o => getOfferTimeStatus(o).isExpired).length;
  }, [offers]);

  return (
    <div className="space-y-6 pb-16 font-sans">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white shadow-2xl border border-slate-700 animate-in fade-in slide-in-from-bottom-3">
          <CheckCircle2 className="h-5 w-5 text-teal-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ── Top Header Banner with ONLY the 2 Requested Buttons ── */}
      <HotelNavHeader
        title="Offers & Coupons Management"
        subtitle="Create room offers with date & time windows, real-time rates from Rate & Availability, and publish discounted guest pricing."
        actionSlot={
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Button 1: Create Offer */}
            <button
              type="button"
              onClick={handleOpenCreateOffer}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold px-4 py-2 text-xs shadow-md transition-all active:scale-95"
            >
              <Plus className="h-4 w-4" />
              <span>Create Offer</span>
            </button>

            {/* Button 2: Create Promo Code */}
            <button
              type="button"
              onClick={() => setIsPromoCodeModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold px-4 py-2 text-xs border border-slate-700 transition-all active:scale-95"
            >
              <Ticket className="h-4 w-4 text-amber-400" />
              <span>Create Promo Code</span>
            </button>
          </div>
        }
      />

      {/* ── Summary Stats Ribbon ── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider">
            <span>Total Offers</span>
            <Tag className="h-4 w-4 text-teal-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900">{offers.length}</span>
            <span className="text-xs font-semibold text-emerald-600">Configured</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider">
            <span>Live / Active Now</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-emerald-700">
              {offers.filter(o => getOfferTimeStatus(o).isLive).length}
            </span>
            <span className="text-xs font-medium text-slate-500">In timing window</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider">
            <span>Offer Time Over</span>
            <AlertCircle className="h-4 w-4 text-rose-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-rose-700">{expiredCount}</span>
            <span className="text-xs font-bold text-rose-600">Expired</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider">
            <span>Average Discount</span>
            <Percent className="h-4 w-4 text-blue-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-blue-700">
              {offers.length > 0
                ? Math.round(offers.reduce((acc, o) => acc + Number(o.discountPercent || 0), 0) / offers.length)
                : 0}%
            </span>
            <span className="text-xs font-medium text-slate-500">Applied</span>
          </div>
        </div>
      </div>

      {/* ── Active Offers List ── */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Published Room Offers ({offers.length})
            </h2>
            <p className="text-xs text-slate-500">
              Offers are active strictly between their configured start and end times. When the time ends, "Offer Time is Over" is shown.
            </p>
          </div>

          {/* Filter Pills */}
          <div className="inline-flex items-center gap-1 rounded-xl bg-slate-100 p-1 border border-slate-200 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setActiveFilterTab('ALL')}
              className={`rounded-lg px-3 py-1.5 text-xs font-extrabold transition-all ${
                activeFilterTab === 'ALL'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All ({offers.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveFilterTab('LIVE')}
              className={`rounded-lg px-3 py-1.5 text-xs font-extrabold transition-all ${
                activeFilterTab === 'LIVE'
                  ? 'bg-white text-emerald-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Live Now
            </button>
            <button
              type="button"
              onClick={() => setActiveFilterTab('UPCOMING')}
              className={`rounded-lg px-3 py-1.5 text-xs font-extrabold transition-all ${
                activeFilterTab === 'UPCOMING'
                  ? 'bg-white text-blue-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Upcoming
            </button>
            <button
              type="button"
              onClick={() => setActiveFilterTab('EXPIRED')}
              className={`rounded-lg px-3 py-1.5 text-xs font-extrabold transition-all ${
                activeFilterTab === 'EXPIRED'
                  ? 'bg-white text-rose-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Time is Over ({expiredCount})
            </button>
          </div>
        </div>

        {filteredOffers.length === 0 ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center shadow-xs space-y-3">
            <Tag className="h-10 w-10 text-slate-300 mx-auto" />
            <h3 className="text-base font-bold text-slate-900">No Offers Found in this View</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              {activeFilterTab === 'EXPIRED'
                ? 'No expired offers found. All current offers are active or upcoming.'
                : 'Click the "Create Offer" button to configure an offer with custom dates, room types, and discounted rates.'}
            </p>
            <button
              type="button"
              onClick={handleOpenCreateOffer}
              className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-500 shadow-sm"
            >
              + Create Offer
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredOffers.map(offer => {
              const timeStatus = getOfferTimeStatus(offer);
              const savings = offer.actualPrice - offer.offerPrice;

              return (
                <div
                  key={offer.id}
                  className={`rounded-3xl border transition-all flex flex-col justify-between overflow-hidden ${
                    timeStatus.isExpired
                      ? 'border-rose-200 bg-slate-50/70 opacity-90 shadow-xs'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-md shadow-xs'
                  }`}
                >
                  {/* ── TOP NOTIFICATION BANNER: SHOWN WHEN OFFER TIME IS OVER ── */}
                  {timeStatus.isExpired && (
                    <div className="flex items-center justify-between px-5 py-2.5 bg-gradient-to-r from-rose-600 via-rose-700 to-rose-600 text-white shadow-xs border-b border-rose-700">
                      <div className="flex items-center gap-2">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20 text-white text-[11px] font-black">
                          ✕
                        </span>
                        <span className="text-xs font-black tracking-wide uppercase">
                          Offer Time is Over — Offer Expired
                        </span>
                      </div>
                      <span className="text-[11px] font-bold text-rose-100">
                        Ended {formatFriendlyDateTime(offer.endDate, offer.endTime)}
                      </span>
                    </div>
                  )}

                  {/* Card Content */}
                  <div className="p-5 space-y-4">
                    {/* Card Top: Name & Badges */}
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${timeStatus.color}`}>
                              {timeStatus.isExpired ? '⚠️ OFFER TIME IS OVER' : timeStatus.label}
                            </span>
                            <span className="rounded-lg bg-teal-50 text-teal-800 border border-teal-200 px-2 py-0.5 text-[11px] font-bold">
                              {offer.roomType}
                            </span>
                          </div>
                          <h3 className={`text-base font-black mt-1.5 ${timeStatus.isExpired ? 'text-slate-700 line-through' : 'text-slate-900'}`}>
                            {offer.name}
                          </h3>
                        </div>

                        {/* Discount Pill */}
                        <div className="flex flex-col items-end">
                          <span className={`rounded-xl font-black text-xs px-2.5 py-1 shadow-xs ${
                            timeStatus.isExpired
                              ? 'bg-slate-300 text-slate-700'
                              : 'bg-emerald-600 text-white'
                          }`}>
                            {offer.discountPercent}% OFF
                          </span>
                          {!timeStatus.isExpired && (
                            <span className="text-[10px] text-emerald-700 font-bold mt-0.5">
                              Save ₹{savings.toLocaleString()}
                            </span>
                          )}
                        </div>
                      </div>

                      {offer.description && (
                        <p className="text-xs text-slate-500 mt-2 line-clamp-2">
                          {offer.description}
                        </p>
                      )}

                      {/* Validity Window */}
                      <div className={`mt-4 rounded-2xl p-3 border space-y-1.5 ${
                        timeStatus.isExpired
                          ? 'bg-rose-50/50 border-rose-200/80 text-rose-950'
                          : 'bg-slate-50 border-slate-100'
                      }`}>
                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
                          <span className="flex items-center gap-1.5">
                            <Clock className={`h-3 w-3 ${timeStatus.isExpired ? 'text-rose-500' : 'text-teal-600'}`} />
                            Offer Valid Strictly Between:
                          </span>
                          {timeStatus.isExpired && (
                            <span className="text-[10px] font-black text-rose-700">
                              (Time window elapsed)
                            </span>
                          )}
                        </div>
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs font-bold text-slate-800 gap-1">
                          <div>
                            <span className="text-slate-400 font-semibold mr-1">Starts:</span>
                            {formatFriendlyDateTime(offer.startDate, offer.startTime)}
                          </div>
                          <span className="text-slate-400 hidden sm:inline">➔</span>
                          <div>
                            <span className="text-slate-400 font-semibold mr-1">Ends:</span>
                            {formatFriendlyDateTime(offer.endDate, offer.endTime)}
                          </div>
                        </div>
                      </div>

                      {/* Price Breakdown */}
                      <div className={`mt-4 flex items-center justify-between p-3.5 rounded-2xl border ${
                        timeStatus.isExpired
                          ? 'bg-slate-100 border-slate-200'
                          : 'bg-teal-50/50 border-teal-100'
                      }`}>
                        <div>
                          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                            Actual Rate
                          </div>
                          <div className="text-sm font-bold text-slate-500">
                            ₹{offer.actualPrice.toLocaleString()}
                          </div>
                        </div>

                        <div className="text-right">
                          <div className="text-[10px] font-bold uppercase tracking-wider">
                            {timeStatus.isExpired ? (
                              <span className="text-rose-700 font-bold">Offer Expired • Standard Price Restored</span>
                            ) : (
                              <span className="text-teal-800">Offer Rate for this Time</span>
                            )}
                          </div>
                          <div className={`text-lg font-black ${
                            timeStatus.isExpired ? 'text-slate-700' : 'text-teal-800'
                          }`}>
                            {timeStatus.isExpired ? (
                              <span>₹{offer.actualPrice.toLocaleString()}</span>
                            ) : (
                              <span>₹{offer.offerPrice.toLocaleString()}</span>
                            )}
                            <span className="text-xs font-semibold text-slate-500"> / night</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Actions Footer */}
                    <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                      {timeStatus.isExpired ? (
                        <button
                          type="button"
                          onClick={() => handleExtendOffer(offer)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white px-3 py-1.5 text-xs font-bold transition-all shadow-xs"
                        >
                          <RotateCcw className="h-3 w-3" />
                          <span>Reactivate / Extend Offer</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleToggleOfferStatus(offer.id)}
                          className={`rounded-xl px-3 py-1.5 text-xs font-bold border transition-colors ${
                            offer.status === 'PAUSED'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                              : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                          }`}
                        >
                          {offer.status === 'PAUSED' ? 'Resume Offer' : 'Pause Offer'}
                        </button>
                      )}

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenEditOffer(offer)}
                          className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-200 transition-colors"
                        >
                          <Edit2 className="h-3 w-3" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteOffer(offer.id, offer.name)}
                          className="inline-flex items-center gap-1 rounded-xl bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 transition-colors"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── MODAL 1: CREATE / EDIT OFFER ── */}
      {isCreateOfferModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 space-y-5">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-50 border border-teal-200 text-teal-700">
                  <Tag className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    {editingOfferId ? 'Edit Room Offer' : 'Create Room Offer'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Set offer validity dates, start/end time, and discount percentage for selected room types.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateOfferModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-500 hover:bg-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handlePublishOffer} className="space-y-4">
              {/* Step 1: Offer Name */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Offer Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Diwali Special 25% Off, Weekend Flash Offer"
                  value={offerForm.name}
                  onChange={(e) => setOfferForm({ ...offerForm, name: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>

              {/* Step 2: Select Room Type */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Select Room Type *</label>
                <select
                  value={offerForm.roomType}
                  onChange={(e) => setOfferForm({ ...offerForm, roomType: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-900 focus:border-teal-600 focus:outline-none"
                >
                  {roomTypes.map(rt => (
                    <option key={rt.id} value={rt.name}>
                      {rt.name} (Base: ₹{rt.basePrice.toLocaleString()})
                    </option>
                  ))}
                </select>
              </div>

              {/* Step 3: Date & Time Window (Start & End) */}
              <div className="rounded-2xl bg-slate-50 p-4 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                    <Calendar className="h-4 w-4 text-teal-600" />
                    Offer Timing Window (Start to End Time) *
                  </span>
                  <span className="text-[11px] font-bold text-teal-700 bg-teal-100 px-2 py-0.5 rounded-md">
                    Strict Time Schedule
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Start Date & Time */}
                  <div className="space-y-2 rounded-xl bg-white p-3 border border-slate-200">
                    <span className="text-[11px] font-black uppercase text-teal-800 tracking-wider">
                      Offer Start Schedule
                    </span>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500">Start Date</label>
                      <input
                        type="date"
                        required
                        value={offerForm.startDate}
                        onChange={(e) => setOfferForm({ ...offerForm, startDate: e.target.value })}
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:border-teal-600 focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500">Start Time</label>
                      <input
                        type="time"
                        required
                        value={offerForm.startTime}
                        onChange={(e) => setOfferForm({ ...offerForm, startTime: e.target.value })}
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:border-teal-600 focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* End Date & Time */}
                  <div className="space-y-2 rounded-xl bg-white p-3 border border-slate-200">
                    <span className="text-[11px] font-black uppercase text-rose-800 tracking-wider">
                      Offer End Schedule
                    </span>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500">End Date</label>
                      <input
                        type="date"
                        required
                        value={offerForm.endDate}
                        onChange={(e) => setOfferForm({ ...offerForm, endDate: e.target.value })}
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:border-teal-600 focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500">End Time</label>
                      <input
                        type="time"
                        required
                        value={offerForm.endTime}
                        onChange={(e) => setOfferForm({ ...offerForm, endTime: e.target.value })}
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:border-teal-600 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Step 4 & 5: Real Price Display & Discount Percentage */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Real price on this date fetched from Rate & Availability */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Real Price on Selected Date
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-black text-slate-900">
                      ₹{currentFormPriceInfo.actualPrice.toLocaleString()}
                    </span>
                    <span className="text-xs font-bold text-slate-500">/ night</span>
                  </div>
                  <div className="text-[10px] text-teal-700 font-bold flex items-center gap-1 pt-1">
                    <Info className="h-3 w-3 shrink-0" />
                    <span>{currentFormPriceInfo.source}</span>
                  </div>
                </div>

                {/* Percentage of Discount Input */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700">Discount Percentage (%) *</label>
                    <span className="text-xs font-black text-emerald-700">
                      {offerForm.discountPercent}% OFF
                    </span>
                  </div>
                  <input
                    type="number"
                    min="1"
                    max="90"
                    required
                    value={offerForm.discountPercent}
                    onChange={(e) => setOfferForm({ ...offerForm, discountPercent: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-black text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                  {/* Quick percentage pills */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    {[10, 15, 20, 25, 30, 40, 50].map(pct => (
                      <button
                        type="button"
                        key={pct}
                        onClick={() => setOfferForm({ ...offerForm, discountPercent: pct })}
                        className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-all ${
                          Number(offerForm.discountPercent) === pct
                            ? 'bg-slate-900 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {pct}%
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Step 6: Price After Discount Display */}
              <div className="rounded-2xl bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-teal-500/20 p-4 border border-emerald-300 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-emerald-900 uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4 text-emerald-700" />
                    Calculated Offer Price to Guest
                  </span>
                  <span className="text-xs font-black text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-md">
                    Saves ₹{currentFormPriceInfo.discountAmount.toLocaleString()} / night
                  </span>
                </div>

                <div className="flex flex-wrap items-baseline gap-3 pt-1">
                  <span className="text-3xl font-black text-emerald-950">
                    ₹{currentFormPriceInfo.finalOfferPrice.toLocaleString()}
                  </span>
                  <span className="text-sm font-bold text-slate-400 line-through">
                    ₹{currentFormPriceInfo.actualPrice.toLocaleString()}
                  </span>
                  <span className="text-xs font-semibold text-slate-600">
                    (Applicable during specified date & time only)
                  </span>
                </div>
              </div>

              {/* Optional Description / Memo */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Internal Description / Memo (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Applicable for weekend bookings or seasonal promos"
                  value={offerForm.description}
                  onChange={(e) => setOfferForm({ ...offerForm, description: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>

              {/* Publish Offer Button */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCreateOfferModalOpen(false)}
                  className="rounded-xl px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-extrabold px-6 py-2.5 text-xs shadow-md transition-all active:scale-95"
                >
                  {editingOfferId ? 'Update & Publish Offer' : 'Publish Offer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL 2: CREATE PROMO CODE PLACEHOLDER (Ready for promo code instructions) ── */}
      {isPromoCodeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 mx-auto">
              <Ticket className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-900">Create Promo Code</h3>
              <p className="text-xs text-slate-500 mt-1">
                The Offer creation section is now active! Whenever you are ready with the Promo Code details and rules, tell me what fields and features you'd like, and I will configure it right here.
              </p>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => setIsPromoCodeModalOpen(false)}
                className="w-full rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold py-2.5 text-xs transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
