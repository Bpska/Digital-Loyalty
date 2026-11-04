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
  RotateCcw,
  Copy,
  Gift
} from 'lucide-react';
import HotelNavHeader from '../components/HotelNavHeader';
import { hotelApi } from '../api/hotelApi';

// Default initial published room offers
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

// Default initial promo codes
const DEFAULT_PROMO_CODES = [
  {
    id: 'promo-1',
    name: 'Welcome Guest Promo Voucher',
    code: 'WELCOME20',
    roomType: 'Deluxe Suite Room',
    startDate: '2026-11-04',
    startTime: '00:00',
    endDate: '2026-11-20',
    endTime: '23:59',
    discountPercent: 20,
    maxUses: 100,
    usedCount: 14,
    status: 'ACTIVE',
    description: 'Exclusive 20% discount coupon applied at checkout.'
  },
  {
    id: 'promo-2',
    name: 'Festive Holiday Special Code',
    code: 'FESTIVE25',
    roomType: 'Executive King Room',
    startDate: '2026-11-10',
    startTime: '08:00',
    endDate: '2026-11-18',
    endTime: '23:59',
    discountPercent: 25,
    maxUses: 50,
    usedCount: 0,
    status: 'UPCOMING',
    description: 'Optional festival booking coupon code for app users.'
  },
  {
    id: 'promo-expired-demo',
    name: 'Halloween Weekend Coupon',
    code: 'SPOOKY30',
    roomType: 'Standard Room',
    startDate: '2026-10-25',
    startTime: '10:00',
    endDate: '2026-11-01',
    endTime: '23:59',
    discountPercent: 30,
    maxUses: 30,
    usedCount: 30,
    status: 'ACTIVE',
    description: 'Expired promo coupon. Attempting to apply will show Invalid Warning.'
  }
];

export default function PromotionsDealsPage() {
  // Main Section Tab: 'OFFERS' or 'PROMO_CODES'
  const [activeMainSection, setActiveMainSection] = useState('OFFERS');

  // Published Offers State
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

  // Promo Codes State
  const [promoCodes, setPromoCodes] = useState(() => {
    try {
      const saved = localStorage.getItem('klyro_hotel_promo_codes');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return DEFAULT_PROMO_CODES;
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
  const [isCreatePromoModalOpen, setIsCreatePromoModalOpen] = useState(false);
  const [editingOfferId, setEditingOfferId] = useState(null);
  const [editingPromoId, setEditingPromoId] = useState(null);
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

  // Form State for Create / Edit Promo Code
  const [promoForm, setPromoForm] = useState({
    name: '',
    code: '',
    roomType: 'Deluxe Suite Room',
    startDate: new Date().toISOString().slice(0, 10),
    startTime: '10:00',
    endDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    endTime: '23:59',
    discountPercent: 20,
    maxUses: 100,
    description: ''
  });

  // Interactive Promo Code Booking Simulator State
  const [simCode, setSimCode] = useState('');
  const [simRoomType, setSimRoomType] = useState('Deluxe Suite Room');
  const [simDate, setSimDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [simTime, setSimTime] = useState(() => {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  });
  const [simResult, setSimResult] = useState(null);

  // Persist offers & promo codes to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('klyro_hotel_published_offers', JSON.stringify(offers));
    } catch {
      // ignore
    }
  }, [offers]);

  useEffect(() => {
    try {
      localStorage.setItem('klyro_hotel_promo_codes', JSON.stringify(promoCodes));
    } catch {
      // ignore
    }
  }, [promoCodes]);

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
        console.warn('Fallback loading room types for offers & promo codes:', err);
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

  // Real-time calculation for the current Offer Form
  const currentOfferPriceInfo = useMemo(() => {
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

  // Real-time calculation for the current Promo Form
  const currentPromoPriceInfo = useMemo(() => {
    const info = getRealPriceForRoomAndDate(promoForm.roomType, promoForm.startDate);
    const actualPrice = info.price;
    const discount = Math.round((actualPrice * (Number(promoForm.discountPercent) || 0)) / 100);
    const finalPriceWithPromo = Math.max(0, actualPrice - discount);

    return {
      actualPrice,
      source: info.source,
      discountAmount: discount,
      finalPriceWithPromo
    };
  }, [promoForm.roomType, promoForm.startDate, promoForm.discountPercent, roomTypes]);

  // Open Create Offer Modal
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

  // Open Edit Offer Modal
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

  // Open Create Promo Modal
  const handleOpenCreatePromo = () => {
    setEditingPromoId(null);
    const today = new Date().toISOString().slice(0, 10);
    const end = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);

    setPromoForm({
      name: '',
      code: '',
      roomType: roomTypes[0]?.name || 'Deluxe Suite Room',
      startDate: today,
      startTime: '10:00',
      endDate: end,
      endTime: '23:59',
      discountPercent: 20,
      maxUses: 100,
      description: ''
    });
    setIsCreatePromoModalOpen(true);
  };

  // Open Edit Promo Modal
  const handleOpenEditPromo = (promo) => {
    setEditingPromoId(promo.id);
    setPromoForm({
      name: promo.name,
      code: promo.code,
      roomType: promo.roomType,
      startDate: promo.startDate,
      startTime: promo.startTime || '10:00',
      endDate: promo.endDate,
      endTime: promo.endTime || '23:59',
      discountPercent: promo.discountPercent,
      maxUses: promo.maxUses || 100,
      description: promo.description || ''
    });
    setIsCreatePromoModalOpen(true);
  };

  // Quick Extend an expired offer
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

  // Quick Extend an expired promo code
  const handleExtendPromo = (promo) => {
    setEditingPromoId(promo.id);
    const today = new Date();
    const newEnd = new Date(today.getTime() + 7 * 86400000).toISOString().slice(0, 10);

    setPromoForm({
      name: promo.name,
      code: promo.code,
      roomType: promo.roomType,
      startDate: today.toISOString().slice(0, 10),
      startTime: '10:00',
      endDate: newEnd,
      endTime: '23:59',
      discountPercent: promo.discountPercent,
      maxUses: (promo.maxUses || 100) + 50,
      description: promo.description || ''
    });
    setIsCreatePromoModalOpen(true);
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
      alert('Offer End Date & Time must be later than Start Date & Time.');
      return;
    }

    const { actualPrice, finalOfferPrice } = currentOfferPriceInfo;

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

  // Submit / Publish Promo Code
  const handlePublishPromoCode = (e) => {
    e.preventDefault();

    const cleanCode = promoForm.code.trim().toUpperCase().replace(/\s+/g, '');
    if (!cleanCode) {
      alert('Please enter a Promo Code string (e.g. SAVE20, FESTIVE25).');
      return;
    }

    const startDateTime = new Date(`${promoForm.startDate}T${promoForm.startTime}`);
    const endDateTime = new Date(`${promoForm.endDate}T${promoForm.endTime}`);

    if (endDateTime <= startDateTime) {
      alert('Promo Code End Date & Time must be later than Start Date & Time.');
      return;
    }

    const { actualPrice } = currentPromoPriceInfo;

    const promoData = {
      name: promoForm.name.trim() || `Promo Code ${cleanCode}`,
      code: cleanCode,
      roomType: promoForm.roomType,
      startDate: promoForm.startDate,
      startTime: promoForm.startTime,
      endDate: promoForm.endDate,
      endTime: promoForm.endTime,
      discountPercent: Number(promoForm.discountPercent),
      maxUses: Number(promoForm.maxUses) || 100,
      description: promoForm.description,
      status: 'ACTIVE',
      updatedAt: new Date().toISOString()
    };

    if (editingPromoId) {
      setPromoCodes(prev => prev.map(p => p.id === editingPromoId ? { ...p, ...promoData } : p));
      showToast(`Promo Code "${cleanCode}" updated successfully!`);
    } else {
      const newPromo = {
        id: `promo-${Date.now()}`,
        usedCount: 0,
        ...promoData,
        createdAt: new Date().toISOString()
      };
      setPromoCodes(prev => [newPromo, ...prev]);
      showToast(`Promo Code "${cleanCode}" created! Valid for ${promoForm.startDate} ➔ ${promoForm.endDate}.`);
    }

    setIsCreatePromoModalOpen(false);
  };

  const handleDeleteOffer = (id, name) => {
    if (!window.confirm(`Are you sure you want to delete the offer "${name}"?`)) return;
    setOffers(prev => prev.filter(o => o.id !== id));
    showToast(`Offer "${name}" has been removed.`);
  };

  const handleDeletePromo = (id, code) => {
    if (!window.confirm(`Are you sure you want to delete the promo code "${code}"?`)) return;
    setPromoCodes(prev => prev.filter(p => p.id !== id));
    showToast(`Promo code "${code}" has been removed.`);
  };

  const handleToggleOfferStatus = (id) => {
    setOffers(prev => prev.map(o => {
      if (o.id !== id) return o;
      const nextStatus = o.status === 'PAUSED' ? 'ACTIVE' : 'PAUSED';
      showToast(`Offer "${o.name}" is now ${nextStatus}`);
      return { ...o, status: nextStatus };
    }));
  };

  const handleTogglePromoStatus = (id) => {
    setPromoCodes(prev => prev.map(p => {
      if (p.id !== id) return p;
      const nextStatus = p.status === 'PAUSED' ? 'ACTIVE' : 'PAUSED';
      showToast(`Promo code "${p.code}" is now ${nextStatus}`);
      return { ...p, status: nextStatus };
    }));
  };

  /**
   * Helper to determine exact time status:
   * - isExpired: now > endDateTime -> "OFFER TIME IS OVER (EXPIRED)"
   * - isUpcoming: now < startDateTime -> "UPCOMING"
   * - isLive: between start & end -> "LIVE NOW"
   */
  const getItemTimeStatus = (item) => {
    if (item.status === 'PAUSED') {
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
      const start = new Date(`${item.startDate}T${item.startTime || '00:00'}`);
      const end = new Date(`${item.endDate}T${item.endTime || '23:59'}`);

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
      const status = getItemTimeStatus(offer);
      if (activeFilterTab === 'LIVE') return status.isLive;
      if (activeFilterTab === 'UPCOMING') return status.isUpcoming;
      if (activeFilterTab === 'EXPIRED') return status.isExpired;
      return true;
    });
  }, [offers, activeFilterTab]);

  // Filter promo codes based on active tab
  const filteredPromoCodes = useMemo(() => {
    return promoCodes.filter(promo => {
      const status = getItemTimeStatus(promo);
      if (activeFilterTab === 'LIVE') return status.isLive;
      if (activeFilterTab === 'UPCOMING') return status.isUpcoming;
      if (activeFilterTab === 'EXPIRED') return status.isExpired;
      return true;
    });
  }, [promoCodes, activeFilterTab]);

  const expiredOffersCount = useMemo(() => {
    return offers.filter(o => getItemTimeStatus(o).isExpired).length;
  }, [offers]);

  const expiredPromosCount = useMemo(() => {
    return promoCodes.filter(p => getItemTimeStatus(p).isExpired).length;
  }, [promoCodes]);

  // Check if an active offer currently covers the simulated room & date/time
  const activeOfferForSim = useMemo(() => {
    try {
      const bookingDateStr = simDate || new Date().toISOString().slice(0, 10);
      const bookingTimeStr = simTime || '12:00';
      const checkDateTime = new Date(`${bookingDateStr}T${bookingTimeStr}`);
      return offers.find(o => {
        if (o.status === 'PAUSED') return false;
        if (o.roomType !== simRoomType && o.roomType !== 'All Categories') return false;
        const oStart = new Date(`${o.startDate}T${o.startTime || '00:00'}`);
        const oEnd = new Date(`${o.endDate}T${o.endTime || '23:59'}`);
        return checkDateTime >= oStart && checkDateTime <= oEnd;
      });
    } catch {
      return null;
    }
  }, [offers, simRoomType, simDate, simTime]);

  /**
   * PROMO CODE VALIDATOR SIMULATOR:
   * Tests applying the promo code during booking.
   * Rule: If an active Room Offer is running on the room during this time, promo codes are NOT applicable.
   * If code is within time & available -> discounts price.
   * If time is over or used up -> warning "Invalid Promo Code: Offer time is over" & shows actual price.
   */
  const handleTestPromoCode = (e) => {
    e.preventDefault();
    const cleanInput = simCode.trim().toUpperCase();
    if (!cleanInput) {
      setSimResult({
        valid: false,
        message: 'Please enter a Promo Code string to test.'
      });
      return;
    }

    const bookingDateStr = simDate || new Date().toISOString().slice(0, 10);
    const bookingTimeStr = simTime || '12:00';
    const checkDateTime = new Date(`${bookingDateStr}T${bookingTimeStr}`);

    const priceInfo = getRealPriceForRoomAndDate(simRoomType, bookingDateStr);
    const originalPrice = priceInfo.price;

    // ── STACKING CHECK: At the time an offer is available, promo codes are NOT applicable ──
    const activeOfferOnRoom = offers.find(o => {
      if (o.status === 'PAUSED') return false;
      if (o.roomType !== simRoomType && o.roomType !== 'All Categories') return false;
      const oStart = new Date(`${o.startDate}T${o.startTime || '00:00'}`);
      const oEnd = new Date(`${o.endDate}T${o.endTime || '23:59'}`);
      return checkDateTime >= oStart && checkDateTime <= oEnd;
    });

    if (activeOfferOnRoom) {
      setSimResult({
        valid: false,
        isOfferConflict: true,
        activeOffer: activeOfferOnRoom,
        originalPrice: activeOfferOnRoom.actualPrice,
        finalPrice: activeOfferOnRoom.offerPrice,
        message: `⚠️ Promo Code Not Applicable: An active Room Offer ("${activeOfferOnRoom.name}") is currently available on ${simRoomType} (${activeOfferOnRoom.discountPercent}% OFF, ₹${activeOfferOnRoom.offerPrice.toLocaleString()}/night). Promo codes are strictly NOT applicable when a room offer is running.`
      });
      return;
    }

    const matchedPromo = promoCodes.find(p => p.code.toUpperCase() === cleanInput);

    if (!matchedPromo) {
      setSimResult({
        valid: false,
        isOfferConflict: false,
        originalPrice,
        finalPrice: originalPrice,
        message: `Invalid Promo Code "${cleanInput}". Code does not exist.`
      });
      return;
    }

    if (matchedPromo.status === 'PAUSED') {
      setSimResult({
        valid: false,
        isOfferConflict: false,
        originalPrice,
        finalPrice: originalPrice,
        message: `Invalid Promo Code "${cleanInput}". This code is currently paused by the hotel.`
      });
      return;
    }

    // Check room type match
    if (matchedPromo.roomType !== simRoomType && matchedPromo.roomType !== 'All Categories') {
      setSimResult({
        valid: false,
        isOfferConflict: false,
        originalPrice,
        finalPrice: originalPrice,
        message: `Invalid Promo Code. "${cleanInput}" is only applicable for ${matchedPromo.roomType}.`
      });
      return;
    }

    // Check time validity
    const start = new Date(`${matchedPromo.startDate}T${matchedPromo.startTime || '00:00'}`);
    const end = new Date(`${matchedPromo.endDate}T${matchedPromo.endTime || '23:59'}`);

    if (checkDateTime > end) {
      setSimResult({
        valid: false,
        isOfferConflict: false,
        originalPrice,
        finalPrice: originalPrice,
        message: `⚠️ Invalid Promo Code: Offer time is over! This promo code expired on ${formatFriendlyDateTime(matchedPromo.endDate, matchedPromo.endTime)}. Actual room rate ₹${originalPrice.toLocaleString()} applies.`
      });
      return;
    }

    if (checkDateTime < start) {
      setSimResult({
        valid: false,
        isOfferConflict: false,
        originalPrice,
        finalPrice: originalPrice,
        message: `Invalid Promo Code: This promo code will become active on ${formatFriendlyDateTime(matchedPromo.startDate, matchedPromo.startTime)}.`
      });
      return;
    }

    // Check usage limits
    if (matchedPromo.maxUses && matchedPromo.usedCount >= matchedPromo.maxUses) {
      setSimResult({
        valid: false,
        isOfferConflict: false,
        originalPrice,
        finalPrice: originalPrice,
        message: `⚠️ Invalid Promo Code: This promo code has reached its maximum redemptions and is no longer available. Actual room rate ₹${originalPrice.toLocaleString()} applies.`
      });
      return;
    }

    // Success: Apply discount
    const discountAmount = Math.round((originalPrice * matchedPromo.discountPercent) / 100);
    const discountedPrice = Math.max(0, originalPrice - discountAmount);

    setSimResult({
      valid: true,
      isOfferConflict: false,
      promoName: matchedPromo.name,
      code: matchedPromo.code,
      discountPercent: matchedPromo.discountPercent,
      discountAmount,
      originalPrice,
      finalPrice: discountedPrice,
      message: `🎉 Success! Promo Code "${matchedPromo.code}" applied! You saved ₹${discountAmount.toLocaleString()} (${matchedPromo.discountPercent}% OFF).`
    });
  };

  return (
    <div className="space-y-6 pb-16 font-sans">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white shadow-2xl border border-slate-700 animate-in fade-in slide-in-from-bottom-3">
          <CheckCircle2 className="h-5 w-5 text-teal-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ── Top Header Banner with the 2 Requested Action Buttons ── */}
      <HotelNavHeader
        title="Offers & Promo Codes Management"
        subtitle="Create room offers with date/time windows, publish promo codes for booking checkout, and track active discounts."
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
              onClick={handleOpenCreatePromo}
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
            <span>Room Offers</span>
            <Tag className="h-4 w-4 text-teal-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900">{offers.length}</span>
            <span className="text-xs font-semibold text-emerald-600">
              {offers.filter(o => getItemTimeStatus(o).isLive).length} Live Now
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider">
            <span>Promo Codes</span>
            <Ticket className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900">{promoCodes.length}</span>
            <span className="text-xs font-semibold text-emerald-600">
              {promoCodes.filter(p => getItemTimeStatus(p).isLive).length} Active Now
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider">
            <span>Offer Time Over</span>
            <AlertCircle className="h-4 w-4 text-rose-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-rose-700">
              {expiredOffersCount + expiredPromosCount}
            </span>
            <span className="text-xs font-bold text-rose-600">Expired</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider">
            <span>Booking App Sync</span>
            <Zap className="h-4 w-4 text-teal-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-sm font-black text-slate-900">Checkout Option</span>
            <span className="text-[10px] font-bold text-teal-700 bg-teal-50 px-1.5 py-0.5 rounded">Active</span>
          </div>
        </div>
      </div>

      {/* ── Section Navigation Switcher (Room Offers vs Promo Codes) ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setActiveMainSection('OFFERS');
              setActiveFilterTab('ALL');
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all ${
              activeMainSection === 'OFFERS'
                ? 'bg-teal-700 text-white shadow-xs'
                : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Tag className="h-3.5 w-3.5" />
            <span>Room Offers ({offers.length})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveMainSection('PROMO_CODES');
              setActiveFilterTab('ALL');
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all ${
              activeMainSection === 'PROMO_CODES'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Ticket className="h-3.5 w-3.5 text-amber-400" />
            <span>Promo Codes ({promoCodes.length})</span>
          </button>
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
            All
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
            Time Over ({activeMainSection === 'OFFERS' ? expiredOffersCount : expiredPromosCount})
          </button>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════
          SECTION 1: PUBLISHED ROOM OFFERS LIST
      ═══════════════════════════════════════════════════ */}
      {activeMainSection === 'OFFERS' && (
        <div className="space-y-4">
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
                const timeStatus = getItemTimeStatus(offer);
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
      )}

      {/* ═══════════════════════════════════════════════════
          SECTION 2: PROMO CODES (OPTIONAL CHECKOUT VOUCHERS)
      ═══════════════════════════════════════════════════ */}
      {activeMainSection === 'PROMO_CODES' && (
        <div className="space-y-6">
          {/* Note Banner about Promo Code logic */}
          <div className="flex items-start gap-3 rounded-2xl bg-amber-50 p-4 border border-amber-200 text-amber-900 text-xs">
            <Info className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1.5 flex-1">
              <strong className="font-black text-amber-950 text-sm">Promo Code Rules & Checkout Logic:</strong>
              <p className="text-amber-800 leading-relaxed">
                Unlike room offers which are publicly discounted, promo codes keep the room at its <strong>original actual price</strong>. During booking in the app, users have an optional <em>"Apply Promo Code"</em> field. If they input a valid promo code within its active date & time window, the discount is granted. If the promo code time has expired or is used before time, an <strong>"Invalid Promo Code"</strong> warning is displayed and the room remains at the actual price.
              </p>
              <div className="flex items-start gap-2 rounded-xl bg-amber-100/80 p-2.5 text-[11px] font-bold text-amber-950 border border-amber-300">
                <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                <span>
                  <strong>Strict Non-Stackable Rule:</strong> If an active Room Offer is available on the room during that time, promo codes are <strong>NOT applicable</strong>. The room will only carry the active room offer price to prevent duplicate discounts.
                </span>
              </div>
            </div>
          </div>

          {filteredPromoCodes.length === 0 ? (
            <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center shadow-xs space-y-3">
              <Ticket className="h-10 w-10 text-slate-300 mx-auto" />
              <h3 className="text-base font-bold text-slate-900">No Promo Codes Found in this View</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                {activeFilterTab === 'EXPIRED'
                  ? 'No expired promo codes found.'
                  : 'Click the "Create Promo Code" button above to configure an exclusive checkout coupon code.'}
              </p>
              <button
                type="button"
                onClick={handleOpenCreatePromo}
                className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 shadow-sm"
              >
                + Create Promo Code
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredPromoCodes.map(promo => {
                const timeStatus = getItemTimeStatus(promo);

                return (
                  <div
                    key={promo.id}
                    className={`rounded-3xl border transition-all flex flex-col justify-between overflow-hidden ${
                      timeStatus.isExpired
                        ? 'border-rose-200 bg-slate-50/70 opacity-90 shadow-xs'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-md shadow-xs'
                    }`}
                  >
                    {/* Top Red Banner when Promo Code Time is Over */}
                    {timeStatus.isExpired && (
                      <div className="flex items-center justify-between px-5 py-2.5 bg-gradient-to-r from-rose-600 via-rose-700 to-rose-600 text-white shadow-xs border-b border-rose-700">
                        <div className="flex items-center gap-2">
                          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20 text-white text-[11px] font-black">
                            ✕
                          </span>
                          <span className="text-xs font-black tracking-wide uppercase">
                            Promo Code Time is Over — Expired
                          </span>
                        </div>
                        <span className="text-[11px] font-bold text-rose-100">
                          Ended {formatFriendlyDateTime(promo.endDate, promo.endTime)}
                        </span>
                      </div>
                    )}

                    <div className="p-5 space-y-4">
                      {/* Top: Promo Code Box & Details */}
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${timeStatus.color}`}>
                                {timeStatus.isExpired ? '⚠️ PROMO CODE TIME IS OVER' : timeStatus.label}
                              </span>
                              <span className="rounded-lg bg-slate-100 text-slate-800 border border-slate-200 px-2 py-0.5 text-[11px] font-bold">
                                {promo.roomType}
                              </span>
                            </div>

                            {/* Coupon Code Pill */}
                            <div className="mt-2.5 flex items-center gap-2">
                              <span className={`font-mono text-base font-black px-3 py-1 rounded-xl tracking-wider border-2 border-dashed ${
                                timeStatus.isExpired
                                  ? 'bg-slate-100 text-slate-400 border-slate-300 line-through'
                                  : 'bg-amber-50 text-amber-900 border-amber-400 shadow-xs'
                              }`}>
                                🎟️ {promo.code}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard.writeText(promo.code);
                                  showToast(`Copied promo code "${promo.code}" to clipboard!`);
                                }}
                                className="p-1.5 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200"
                                title="Copy Promo Code"
                              >
                                <Copy className="h-3.5 w-3.5" />
                              </button>
                            </div>

                            {/* Non-stackable with active room offers rule tag */}
                            <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600 border border-slate-200">
                              <Lock className="h-3 w-3 text-slate-400 shrink-0" />
                              <span>Non-stackable: Inapplicable when special room offer is active</span>
                            </div>

                            <h3 className="text-sm font-bold text-slate-900 mt-2">
                              {promo.name}
                            </h3>
                          </div>

                          {/* Discount Badge */}
                          <div className="flex flex-col items-end">
                            <span className={`rounded-xl font-black text-xs px-2.5 py-1 shadow-xs ${
                              timeStatus.isExpired
                                ? 'bg-slate-300 text-slate-700'
                                : 'bg-slate-900 text-white'
                            }`}>
                              {promo.discountPercent}% OFF
                            </span>
                            <span className="text-[10px] text-slate-500 font-bold mt-1">
                              {promo.usedCount || 0} / {promo.maxUses || '∞'} used
                            </span>
                          </div>
                        </div>

                        {promo.description && (
                          <p className="text-xs text-slate-500 mt-2 line-clamp-2">
                            {promo.description}
                          </p>
                        )}

                        {/* Timing Window */}
                        <div className={`mt-4 rounded-2xl p-3 border space-y-1.5 ${
                          timeStatus.isExpired
                            ? 'bg-rose-50/50 border-rose-200/80 text-rose-950'
                            : 'bg-slate-50 border-slate-100'
                        }`}>
                          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
                            <span className="flex items-center gap-1.5">
                              <Clock className={`h-3 w-3 ${timeStatus.isExpired ? 'text-rose-500' : 'text-amber-600'}`} />
                              Promo Code Valid Strictly Between:
                            </span>
                            {timeStatus.isExpired && (
                              <span className="text-[10px] font-black text-rose-700">
                                (Expired)
                              </span>
                            )}
                          </div>
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs font-bold text-slate-800 gap-1">
                            <div>
                              <span className="text-slate-400 font-semibold mr-1">Starts:</span>
                              {formatFriendlyDateTime(promo.startDate, promo.startTime)}
                            </div>
                            <span className="text-slate-400 hidden sm:inline">➔</span>
                            <div>
                              <span className="text-slate-400 font-semibold mr-1">Ends:</span>
                              {formatFriendlyDateTime(promo.endDate, promo.endTime)}
                            </div>
                          </div>
                        </div>

                        {/* Status Note */}
                        <div className="mt-3 text-[11px] text-slate-500 flex items-center justify-between bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                          <span>Public Room Listing:</span>
                          <strong className="text-slate-800">Shows Normal Actual Price</strong>
                        </div>
                      </div>

                      {/* Actions Footer */}
                      <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                        {timeStatus.isExpired ? (
                          <button
                            type="button"
                            onClick={() => handleExtendPromo(promo)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white px-3 py-1.5 text-xs font-bold transition-all shadow-xs"
                          >
                            <RotateCcw className="h-3 w-3" />
                            <span>Extend Promo Code</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleTogglePromoStatus(promo.id)}
                            className={`rounded-xl px-3 py-1.5 text-xs font-bold border transition-colors ${
                              promo.status === 'PAUSED'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                                : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                            }`}
                          >
                            {promo.status === 'PAUSED' ? 'Resume Code' : 'Pause Code'}
                          </button>
                        )}

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenEditPromo(promo)}
                            className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-200 transition-colors"
                          >
                            <Edit2 className="h-3 w-3" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeletePromo(promo.id, promo.code)}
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

          {/* ── Interactive Promo Code Booking Simulator ── */}
          <div className="rounded-3xl border-2 border-slate-900 bg-white p-5 sm:p-6 shadow-md space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-100 text-amber-800">
                <Ticket className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">
                  Guest Booking App Promo Code Simulator
                </h3>
                <p className="text-xs text-slate-500">
                  Test how your promo codes work when entered by guests during checkout. Validates time window, room match & non-stackable offer restrictions.
                </p>
              </div>
            </div>

            {/* Live Indicator: Checks if selected room currently has an active offer running */}
            {activeOfferForSim ? (
              <div className="flex items-start gap-2.5 rounded-2xl bg-amber-50 p-3.5 border-2 border-amber-300 text-amber-950 text-xs">
                <AlertCircle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-black text-amber-950">
                      🔥 Room Offer Active on {simRoomType}: "{activeOfferForSim.name}"
                    </span>
                    <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-black text-emerald-800">
                      Offer Rate: ₹{activeOfferForSim.offerPrice.toLocaleString()}/night ({activeOfferForSim.discountPercent}% OFF)
                    </span>
                  </div>
                  <p className="text-[11px] text-amber-800 mt-1">
                    <strong>Rule In Effect:</strong> Promo codes are <strong>NOT applicable</strong> during this active offer window. Guests receive the special offer price directly.
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-2xl bg-slate-50 p-3 border border-slate-200 text-slate-600 text-xs">
                <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0" />
                <span>
                  No conflicting room offer running on <strong>{simRoomType}</strong> for the chosen time. Valid promo codes can be applied.
                </span>
              </div>
            )}

            <form onSubmit={handleTestPromoCode} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Select Room Type</label>
                <select
                  value={simRoomType}
                  onChange={(e) => setSimRoomType(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none"
                >
                  {roomTypes.map(rt => (
                    <option key={rt.id} value={rt.name}>{rt.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Booking Date & Time</label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="date"
                    value={simDate}
                    onChange={(e) => setSimDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-2 py-2 text-xs font-bold text-slate-800 focus:outline-none"
                  />
                  <input
                    type="time"
                    value={simTime}
                    onChange={(e) => setSimTime(e.target.value)}
                    className="w-24 rounded-xl border border-slate-200 px-2 py-2 text-xs font-bold text-slate-800 focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Enter Promo Code</label>
                <input
                  type="text"
                  placeholder="e.g. WELCOME20 or FESTIVE25"
                  value={simCode}
                  onChange={(e) => setSimCode(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono font-bold uppercase text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  className="w-full rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-black py-2.5 text-xs shadow-sm transition-all"
                >
                  Apply Promo Code
                </button>
              </div>
            </form>

            {/* Simulator Response Display */}
            {simResult && (
              <div className="pt-2 animate-in fade-in">
                {simResult.isOfferConflict ? (
                  /* Case 1: Room Offer Active -> Promo Code NOT APPLICABLE */
                  <div className="p-4 rounded-2xl border-2 border-amber-400 bg-amber-50 text-amber-950 text-xs space-y-3">
                    <div className="flex items-start gap-2.5">
                      <AlertCircle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-sm font-black text-amber-950 block">
                          Promo Code Not Applicable: Room Offer Already Available
                        </strong>
                        <p className="mt-1 text-xs text-amber-900 leading-relaxed font-semibold">
                          {simResult.message}
                        </p>
                      </div>
                    </div>

                    <div className="mt-2 rounded-xl bg-white p-3 border border-amber-200 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                          Current Special Rate in Effect
                        </span>
                        <div className="flex items-baseline gap-2 mt-0.5">
                          <span className="text-2xl font-black text-emerald-700">
                            ₹{simResult.finalPrice.toLocaleString()} / night
                          </span>
                          <span className="text-xs font-bold text-slate-400 line-through">
                            ₹{simResult.originalPrice.toLocaleString()}
                          </span>
                          <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-md">
                            Special Offer Applied
                          </span>
                        </div>
                      </div>
                      <span className="text-[11px] font-black text-amber-900 bg-amber-100 border border-amber-300 px-3 py-1.5 rounded-lg">
                        🚫 Promo Code Blocked (Non-Stackable)
                      </span>
                    </div>
                  </div>
                ) : (
                  /* Case 2: Standard Valid or Invalid Response */
                  <div className={`p-4 rounded-2xl border text-xs space-y-2 ${
                    simResult.valid
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                      : 'bg-rose-50 border-rose-300 text-rose-950'
                  }`}>
                    <div className="flex items-start gap-2">
                      {simResult.valid ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <strong className="text-sm font-black">{simResult.message}</strong>
                        {simResult.valid ? (
                          <div className="mt-2 flex items-baseline gap-3">
                            <span className="text-2xl font-black text-emerald-900">
                              Final Price: ₹{simResult.finalPrice.toLocaleString()} / night
                            </span>
                            <span className="text-sm font-bold text-slate-400 line-through">
                              Actual: ₹{simResult.originalPrice.toLocaleString()}
                            </span>
                          </div>
                        ) : (
                          <div className="mt-1 text-slate-600 font-bold">
                            Room Rate Remaining: ₹{simResult.originalPrice?.toLocaleString()} / night (No discount applied)
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── MODAL 1: CREATE / EDIT ROOM OFFER ── */}
      {isCreateOfferModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 space-y-5">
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

              {/* Timing Window */}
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

              {/* Price Display & Discount */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Real Price on Selected Date
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-black text-slate-900">
                      ₹{currentOfferPriceInfo.actualPrice.toLocaleString()}
                    </span>
                    <span className="text-xs font-bold text-slate-500">/ night</span>
                  </div>
                  <div className="text-[10px] text-teal-700 font-bold flex items-center gap-1 pt-1">
                    <Info className="h-3 w-3 shrink-0" />
                    <span>{currentOfferPriceInfo.source}</span>
                  </div>
                </div>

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

              {/* Price After Discount */}
              <div className="rounded-2xl bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-teal-500/20 p-4 border border-emerald-300 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-emerald-900 uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4 text-emerald-700" />
                    Calculated Offer Price to Guest
                  </span>
                  <span className="text-xs font-black text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-md">
                    Saves ₹{currentOfferPriceInfo.discountAmount.toLocaleString()} / night
                  </span>
                </div>

                <div className="flex flex-wrap items-baseline gap-3 pt-1">
                  <span className="text-3xl font-black text-emerald-950">
                    ₹{currentOfferPriceInfo.finalOfferPrice.toLocaleString()}
                  </span>
                  <span className="text-sm font-bold text-slate-400 line-through">
                    ₹{currentOfferPriceInfo.actualPrice.toLocaleString()}
                  </span>
                  <span className="text-xs font-semibold text-slate-600">
                    (Applicable during specified date & time only)
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Internal Description (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Applicable for weekend bookings"
                  value={offerForm.description}
                  onChange={(e) => setOfferForm({ ...offerForm, description: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>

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

      {/* ── MODAL 2: CREATE / EDIT PROMO CODE ── */}
      {isCreatePromoModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 border border-amber-200 text-amber-700">
                  <Ticket className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    {editingPromoId ? 'Edit Promo Code' : 'Create Custom Promo Code'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Define your custom promo code string, target room, validity schedule, and checkout discount.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCreatePromoModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-500 hover:bg-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handlePublishPromoCode} className="space-y-4">
              {/* Custom Promo Code String */}
              <div className="rounded-2xl bg-amber-50/70 p-4 border border-amber-200 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-black text-amber-950 uppercase tracking-wider">
                    Your Custom Promo Code *
                  </label>
                  <span className="text-[11px] font-bold text-amber-800">
                    Used by guests during checkout
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <span className="absolute left-3.5 top-2.5 text-slate-400 font-mono font-bold">🎟️</span>
                    <input
                      type="text"
                      required
                      placeholder="e.g. SAVE25, FESTIVE20, WELCOME500"
                      value={promoForm.code}
                      onChange={(e) => setPromoForm({ ...promoForm, code: e.target.value.toUpperCase().replace(/\s+/g, '') })}
                      className="w-full rounded-xl border border-amber-300 bg-white pl-10 pr-3.5 py-2.5 text-sm font-mono font-black uppercase text-slate-900 tracking-wider focus:border-amber-600 focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const randomCode = 'HOTEL' + Math.floor(100 + Math.random() * 900);
                      setPromoForm({ ...promoForm, code: randomCode });
                    }}
                    className="rounded-xl bg-amber-200 hover:bg-amber-300 text-amber-900 px-3 py-2.5 text-xs font-bold transition-colors shrink-0"
                  >
                    Auto-Generate
                  </button>
                </div>
              </div>

              {/* Non-Stackable Rule Notice */}
              <div className="flex items-start gap-2.5 rounded-xl bg-blue-50/90 p-3 border border-blue-200 text-blue-950 text-xs">
                <Info className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="font-bold text-blue-950">Non-Stackable Rule:</strong>
                  <p className="text-[11px] text-blue-800 mt-0.5 leading-relaxed">
                    If an active Room Offer is available on the room during the booking time, this promo code is <strong>strictly not applicable</strong>. The booking will use the special room offer price, preventing duplicate discounts.
                  </p>
                </div>
              </div>

              {/* Promo Name */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Promo Code Campaign Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Diwali Festival Voucher, VIP Member Code"
                  value={promoForm.name}
                  onChange={(e) => setPromoForm({ ...promoForm, name: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-900 focus:border-amber-600 focus:outline-none"
                />
              </div>

              {/* Select Room Type */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Applicable Room Type *</label>
                <select
                  value={promoForm.roomType}
                  onChange={(e) => setPromoForm({ ...promoForm, roomType: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-900 focus:border-amber-600 focus:outline-none"
                >
                  <option value="All Categories">All Categories</option>
                  {roomTypes.map(rt => (
                    <option key={rt.id} value={rt.name}>
                      {rt.name} (Base: ₹{rt.basePrice.toLocaleString()})
                    </option>
                  ))}
                </select>
              </div>

              {/* Timing Window */}
              <div className="rounded-2xl bg-slate-50 p-4 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                    <Calendar className="h-4 w-4 text-amber-600" />
                    Promo Code Timing Window (Start to End Time) *
                  </span>
                  <span className="text-[11px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200">
                    Expired after End Time
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-2 rounded-xl bg-white p-3 border border-slate-200">
                    <span className="text-[11px] font-black uppercase text-teal-800 tracking-wider">
                      Valid From (Start)
                    </span>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500">Start Date</label>
                      <input
                        type="date"
                        required
                        value={promoForm.startDate}
                        onChange={(e) => setPromoForm({ ...promoForm, startDate: e.target.value })}
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500">Start Time</label>
                      <input
                        type="time"
                        required
                        value={promoForm.startTime}
                        onChange={(e) => setPromoForm({ ...promoForm, startTime: e.target.value })}
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-2 rounded-xl bg-white p-3 border border-slate-200">
                    <span className="text-[11px] font-black uppercase text-rose-800 tracking-wider">
                      Valid Until (Expiry)
                    </span>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500">End Date</label>
                      <input
                        type="date"
                        required
                        value={promoForm.endDate}
                        onChange={(e) => setPromoForm({ ...promoForm, endDate: e.target.value })}
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500">End Time</label>
                      <input
                        type="time"
                        required
                        value={promoForm.endTime}
                        onChange={(e) => setPromoForm({ ...promoForm, endTime: e.target.value })}
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Discount Percentage & Max Uses */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700">Discount Percentage (%) *</label>
                    <span className="text-xs font-black text-amber-700">
                      {promoForm.discountPercent}% OFF
                    </span>
                  </div>
                  <input
                    type="number"
                    min="1"
                    max="90"
                    required
                    value={promoForm.discountPercent}
                    onChange={(e) => setPromoForm({ ...promoForm, discountPercent: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-black text-slate-900 focus:border-amber-600 focus:outline-none"
                  />
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    {[10, 15, 20, 25, 30, 40, 50].map(pct => (
                      <button
                        type="button"
                        key={pct}
                        onClick={() => setPromoForm({ ...promoForm, discountPercent: pct })}
                        className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-all ${
                          Number(promoForm.discountPercent) === pct
                            ? 'bg-slate-900 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {pct}%
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
                  <label className="text-xs font-bold text-slate-700">Max Redemptions / Uses</label>
                  <input
                    type="number"
                    min="1"
                    value={promoForm.maxUses}
                    onChange={(e) => setPromoForm({ ...promoForm, maxUses: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-black text-slate-900 focus:border-amber-600 focus:outline-none"
                  />
                  <span className="text-[10px] text-slate-400 font-semibold">
                    Code becomes invalid once maximum redemptions are reached.
                  </span>
                </div>
              </div>

              {/* Price Preview when Code is Applied */}
              <div className="rounded-2xl bg-amber-50/60 p-4 border border-amber-200 space-y-1">
                <div className="flex items-center justify-between text-xs font-bold text-amber-900">
                  <span>Guest Checkout Price with "{promoForm.code || 'PROMO'}":</span>
                  <span>Saves ₹{currentPromoPriceInfo.discountAmount.toLocaleString()}</span>
                </div>
                <div className="flex items-baseline gap-3 pt-1">
                  <span className="text-2xl font-black text-amber-950">
                    ₹{currentPromoPriceInfo.finalPriceWithPromo.toLocaleString()} / night
                  </span>
                  <span className="text-xs font-bold text-slate-400 line-through">
                    ₹{currentPromoPriceInfo.actualPrice.toLocaleString()} (Public Listing)
                  </span>
                </div>
                <span className="text-[11px] text-slate-500 block pt-1">
                  * Note: Room publicly displays the actual rate. Discount applies only when guest types this code.
                </span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCreatePromoModalOpen(false)}
                  className="rounded-xl px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold px-6 py-2.5 text-xs shadow-md transition-all active:scale-95"
                >
                  {editingPromoId ? 'Update Promo Code' : 'Save & Publish Promo Code'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
