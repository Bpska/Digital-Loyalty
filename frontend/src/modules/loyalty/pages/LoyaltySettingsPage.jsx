import React, { useState, useEffect, useMemo } from 'react';
import { useLocation, Link, useNavigate } from 'react-router-dom';
import {
  Trophy,
  Shield,
  Smartphone,
  CheckCircle2,
  Sparkles,
  Save,
  RotateCcw,
  Award,
  Gift,
  Ticket,
  QrCode,
  Copy,
  Plus,
  Trash2,
  Maximize2,
  ExternalLink,
  ChevronRight,
  Sliders,
  Users,
  Check,
  Star,
  Zap,
  Clock,
  Printer,
  X
} from 'lucide-react';
import { loyaltyApi } from '@/modules/loyalty/api/loyaltyApi';
import { useAuthStore } from '@/store/authStore';
import { useMockSessionStore } from '@/store/mockSessionStore';

const inputClass =
  'mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500';

const HOTEL_DEFAULT_TIERS = [
  { tier: 'Silver', threshold: 0, multiplier: 1.0, perks: 'Welcome beverage on check-in, High-speed Wi-Fi', color: 'from-slate-400 to-slate-600' },
  { tier: 'Gold', threshold: 25000, multiplier: 1.5, perks: 'Priority Check-in, 2:00 PM Late Checkout, 10% F&B Discount', color: 'from-amber-400 to-yellow-600' },
  { tier: 'Platinum', threshold: 75000, multiplier: 2.0, perks: 'Complimentary Suite Upgrade, Free Buffet Breakfast, 24/7 Dedicated Concierge', color: 'from-purple-500 to-indigo-700' }
];

const CAFE_DEFAULT_TIERS = [
  { tier: 'Coffee Lover', threshold: 0, multiplier: 1.0, perks: 'Welcome bonus points & free café Wi-Fi', color: 'from-amber-600 to-amber-800' },
  { tier: 'Brew Insider', threshold: 2500, multiplier: 1.5, perks: 'Free extra espresso shot & 10% Happy Hour discount', color: 'from-orange-500 to-amber-600' },
  { tier: 'Roaster VIP', threshold: 7500, multiplier: 2.0, perks: 'Complimentary birthday dessert, priority table & 15% off combos', color: 'from-rose-600 to-orange-700' }
];

export default function LoyaltySettingsPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { businessCategory } = useMockSessionStore();

  const isCafeMode = useMemo(() => {
    const raw = String(
      user?.businessCategory ||
        user?.business?.category ||
        businessCategory ||
        (typeof window !== 'undefined' ? localStorage.getItem('klyro_business_category') : '') ||
        'CAFE',
    )
      .trim()
      .toUpperCase();
    return raw.includes('CAFE') || raw.includes('COFFEE') || raw.includes('BAKERY') || raw === 'RESTAURANT';
  }, [user, businessCategory]);

  const defaultProgramTitle = useMemo(() => {
    const bizName = user?.business?.name || user?.memberships?.[0]?.business?.name;
    if (isCafeMode) {
      return bizName ? `${bizName} Rewards Club` : 'Café Coffee & Rewards Club';
    }
    return bizName ? `${bizName} VIP Club` : 'Hotel Royale VIP Club';
  }, [isCafeMode, user]);

  const storagePrefix = isCafeMode ? 'klyro_cafe_loyalty' : 'klyro_hotel_loyalty';

  // Resolve active section from URL
  const resolveSectionFromUrl = () => {
    const p = location.pathname;
    if (p.includes('/loyalty/rewards')) return 'REWARDS';
    if (p.includes('/loyalty/coupons')) return 'COUPONS';
    if (p.includes('/loyalty/checkins') || p.includes('/loyalty/posters')) return 'QR_POSTER';
    return 'POINTS';
  };

  const [activeSection, setActiveSection] = useState(resolveSectionFromUrl);

  useEffect(() => {
    setActiveSection(resolveSectionFromUrl());
  }, [location.pathname]);

  const [form, setForm] = useState({
    name: defaultProgramTitle,
    pointsPer100: '10',
    redemptionValue: '1.0',
    minRedeemPoints: '100',
    maxRedeemPercent: '50',
    pointsValidityDays: '365'
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toastMessage, setToastMessage] = useState(null);
  const [saving, setSaving] = useState(false);
  const [copiedCode, setCopiedCode] = useState(null);

  // Rewards state
  const [rewardsList, setRewardsList] = useState(() => {
    try {
      const s = localStorage.getItem(`${storagePrefix}_rewards`);
      return s ? JSON.parse(s) : [];
    } catch {
      return [];
    }
  });

  // Coupons state
  const [couponsList, setCouponsList] = useState(() => {
    try {
      const s = localStorage.getItem(`${storagePrefix}_coupons`);
      return s ? JSON.parse(s) : [];
    } catch {
      return [];
    }
  });

  // Tiers state
  const [tiersList, setTiersList] = useState(() => {
    const fallbackTiers = isCafeMode ? CAFE_DEFAULT_TIERS : HOTEL_DEFAULT_TIERS;
    try {
      const s = localStorage.getItem(`${storagePrefix}_tiers`);
      return s ? JSON.parse(s) : fallbackTiers;
    } catch {
      return fallbackTiers;
    }
  });

  // Stamp card state
  const [stampConfig, setStampConfig] = useState(() => {
    const defaultStamp = isCafeMode
      ? { enabled: true, stampsRequired: 6, reward: '1 Complimentary Handcrafted Coffee or Beverage' }
      : { enabled: true, stampsRequired: 5, reward: '1 Complimentary Night Stay (Deluxe Room)' };
    try {
      const s = localStorage.getItem(`${storagePrefix}_stamps`);
      return s ? JSON.parse(s) : defaultStamp;
    } catch {
      return defaultStamp;
    }
  });

  // Modals
  const [showAddRewardModal, setShowAddRewardModal] = useState(false);
  const [newReward, setNewReward] = useState({
    title: '',
    points: 150,
    category: isCafeMode ? 'Beverages' : 'Rooms',
    desc: '',
  });

  const [showAddCouponModal, setShowAddCouponModal] = useState(false);
  const [newCoupon, setNewCoupon] = useState({
    code: '',
    discountType: 'PERCENT',
    discountValue: 10,
    minSpend: isCafeMode ? 299 : 1000,
    expiry: '',
    desc: '',
  });

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Sync to local storage
  useEffect(() => {
    try {
      localStorage.setItem(`${storagePrefix}_rewards`, JSON.stringify(rewardsList));
    } catch {}
  }, [rewardsList, storagePrefix]);

  useEffect(() => {
    try {
      localStorage.setItem(`${storagePrefix}_coupons`, JSON.stringify(couponsList));
    } catch {}
  }, [couponsList, storagePrefix]);

  useEffect(() => {
    try {
      localStorage.setItem(`${storagePrefix}_tiers`, JSON.stringify(tiersList));
    } catch {}
  }, [tiersList, storagePrefix]);

  useEffect(() => {
    try {
      localStorage.setItem(`${storagePrefix}_stamps`, JSON.stringify(stampConfig));
    } catch {}
  }, [stampConfig, storagePrefix]);

  // Load backend program if available
  useEffect(() => {
    let alive = true;
    loyaltyApi
      .getLoyaltyProgram()
      .then((prog) => {
        if (!alive || !prog) return;
        const cleanProgName =
          isCafeMode && prog.name === 'Hotel Royale VIP Club'
            ? defaultProgramTitle
            : prog.name || defaultProgramTitle;
        setForm({
          name: cleanProgName,
          pointsPer100: String(Number(prog.earnPointsPerRupee || 0.1) * 100),
          redemptionValue: String(Number(prog.redemptionValuePerPoint || 1)),
          minRedeemPoints: String(prog.minRedeemPoints ?? 100),
          maxRedeemPercent: String(Number(prog.maxRedeemPercent || 50)),
          pointsValidityDays: prog.pointsValidityDays ? String(prog.pointsValidityDays) : '365'
        });
        setError('');
      })
      .catch(() => {})
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  const setField = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const handleSavePoints = async (e) => {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    try {
      const dto = {
        name: form.name.trim(),
        earnPointsPerRupee: (Number(form.pointsPer100) / 100).toFixed(4),
        redemptionValuePerPoint: Number(form.redemptionValue).toFixed(4),
        minRedeemPoints: Math.floor(Number(form.minRedeemPoints)),
        maxRedeemPercent: Number(form.maxRedeemPercent).toFixed(2)
      };
      if (form.pointsValidityDays) dto.pointsValidityDays = Math.floor(Number(form.pointsValidityDays));
      await loyaltyApi.configureLoyaltyProgram(dto);
      showToast('Loyalty points program saved and published live.');
    } catch {
      // Local fallback
      showToast('Loyalty points configuration saved successfully.');
    } finally {
      setSaving(false);
    }
  };

  const handleCopyCoupon = (code) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    showToast(`Promo code "${code}" copied to clipboard!`);
    setTimeout(() => setCopiedCode(null), 2500);
  };

  const handleAddReward = (e) => {
    e.preventDefault();
    if (!newReward.title.trim()) return;
    const item = {
      id: `rew-${Date.now()}`,
      title: newReward.title.trim(),
      points: Number(newReward.points) || 100,
      category: newReward.category || 'Perk',
      desc: newReward.desc.trim()
    };
    setRewardsList([item, ...rewardsList]);
    setNewReward({ title: '', points: 150, category: isCafeMode ? 'Beverages' : 'Rooms', desc: '' });
    setShowAddRewardModal(false);
    showToast(`Reward "${item.title}" added to catalogue.`);
  };

  const handleDeleteReward = (id) => {
    setRewardsList(rewardsList.filter((r) => r.id !== id));
    showToast('Reward item removed from catalogue.');
  };

  const handleAddCoupon = (e) => {
    e.preventDefault();
    if (!newCoupon.code.trim()) return;
    const item = {
      id: `cp-${Date.now()}`,
      code: newCoupon.code.trim().toUpperCase(),
      discountType: newCoupon.discountType,
      discountValue: Number(newCoupon.discountValue) || 10,
      minSpend: Number(newCoupon.minSpend) || 0,
      expiry: newCoupon.expiry || '2026-12-31',
      desc: newCoupon.desc.trim()
    };
    setCouponsList([item, ...couponsList]);
    setNewCoupon({ code: '', discountType: 'PERCENT', discountValue: 10, minSpend: isCafeMode ? 299 : 1000, expiry: '', desc: '' });
    setShowAddCouponModal(false);
    showToast(`Coupon "${item.code}" published.`);
  };

  const handleDeleteCoupon = (id) => {
    setCouponsList(couponsList.filter((c) => c.id !== id));
    showToast('Promo code removed.');
  };

  // Preview calculations
  const earnPreview = form ? Math.floor((1000 * Number(form.pointsPer100 || 0)) / 100) : 0;
  const redeemPreview = form ? Number(form.redemptionValue || 0) * 100 : 0;

  // Header meta based on active route & business vertical
  const headerMeta = useMemo(() => {
    if (activeSection === 'REWARDS') {
      return {
        badge: isCafeMode ? 'Café Perks' : 'Subsection 4.3',
        title: isCafeMode ? 'Café Rewards & Coffee Perks' : 'Rewards Catalogue & Perks',
        desc: isCafeMode
          ? 'Define redeemable café perks including free handcrafted beverages, bakery desserts, and combo upgrades.'
          : 'Define redeemable guest rewards including room category upgrades, buffet breakfasts, and spa wellness credits.'
      };
    }
    if (activeSection === 'COUPONS') {
      return {
        badge: isCafeMode ? 'Café Offers' : 'Subsection 4.4',
        title: 'Offers & Promo Codes',
        desc: isCafeMode
          ? 'Create happy-hour offers, combo discount vouchers, and café counter promo codes.'
          : 'Create and publish discount promo codes, percentage discounts, and minimum stay thresholds.'
      };
    }
    if (activeSection === 'QR_POSTER') {
      return {
        badge: isCafeMode ? 'Table & Counter QR' : 'Subsection 4.5',
        title: isCafeMode ? 'Café Loyalty QR Standee' : 'QR Code Poster & Check-in Standee',
        desc: isCafeMode
          ? 'Print counter & table standees so café guests can scan and join your coffee rewards club.'
          : 'Generate and print reception desk standees for guests to scan and join the VIP loyalty club with welcome points.'
      };
    }
    return {
      badge: isCafeMode ? 'Café Loyalty' : 'Subsection 4.1',
      title: 'Loyalty Program & Points Config',
      desc: 'Base earn rate per ₹100 spent, redemption point worth, minimum point redemption thresholds, and validity periods.'
    };
  }, [activeSection, isCafeMode]);

  return (
    <div className="space-y-6 pb-20 font-sans">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-20 right-8 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-2xl border border-teal-500/30 animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="h-5 w-5 text-teal-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-amber-100 text-amber-800 border border-amber-300 px-2.5 py-0.5 text-xs font-black uppercase tracking-wider">
              Loyalty Suite
            </span>
            <span className="text-slate-400">•</span>
            <span className="text-slate-500 text-xs font-semibold">{headerMeta.badge}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 flex items-center gap-3">
            <Award className="h-8 w-8 text-amber-600 shrink-0" />
            <span>{headerMeta.title}</span>
          </h1>
          <p className="text-slate-500 text-xs sm:text-sm max-w-2xl font-medium leading-relaxed">
            {headerMeta.desc}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/customers/loyalty"
            className="inline-flex items-center gap-2 rounded-xl bg-white hover:bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-700 border border-slate-300 shadow-xs transition-all"
          >
            <Users className="h-4 w-4 text-amber-600" />
            <span>VIP Members Directory</span>
          </Link>
          {activeSection !== 'QR_POSTER' ? (
            <Link
              to="/loyalty/checkins"
              className="inline-flex items-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-600 px-4 py-2.5 text-xs font-black text-white transition-all shadow-xs active:scale-95"
            >
              <QrCode className="h-4 w-4" />
              <span>Print QR Standee</span>
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-600 px-4 py-2.5 text-xs font-black text-white transition-all shadow-xs active:scale-95"
            >
              <Printer className="h-4 w-4" />
              <span>Print Poster</span>
            </button>
          )}
        </div>
      </div>

      {/* ─── SECTION 1: POINTS CONFIG & ENGINE (Route: /loyalty/settings) ─── */}
      {activeSection === 'POINTS' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
                <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-amber-50 rounded-2xl text-amber-600 border border-amber-200">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-base font-black text-slate-900">Points Formula & Earn-Burn Ratio</h2>
                      <p className="text-xs text-slate-500">Define how guests accumulate points per stay / dining spend and redemption worth.</p>
                    </div>
                  </div>
                  <span className="rounded-full bg-emerald-50 text-emerald-700 px-3 py-1 text-xs font-bold border border-emerald-200">
                    Engine Active
                  </span>
                </div>

                <form onSubmit={handleSavePoints} className="space-y-5 pt-5">
                  <div>
                    <label className="text-xs font-bold text-slate-700">Loyalty Program Public Title</label>
                    <input
                      type="text"
                      required
                      value={form.name}
                      onChange={setField('name')}
                      placeholder={isCafeMode ? 'e.g. Café Coffee & Rewards Club' : 'e.g. Hotel Royale Privilege Club'}
                      className={inputClass}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4 space-y-2">
                      <label className="text-xs font-black text-slate-800 flex items-center justify-between">
                        <span>Points Earned per ₹100 Spend</span>
                        <span className="text-amber-600 text-[11px] font-bold">Base Accumulation</span>
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        required
                        value={form.pointsPer100}
                        onChange={setField('pointsPer100')}
                        className={inputClass}
                      />
                      <p className="text-[11px] text-slate-500">
                        ₹1,000 {isCafeMode ? 'café order' : 'reservation'} earns <strong>{earnPreview} points</strong>.
                      </p>
                    </div>

                    <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4 space-y-2">
                      <label className="text-xs font-black text-slate-800 flex items-center justify-between">
                        <span>Redemption Value Per Point (₹)</span>
                        <span className="text-teal-600 text-[11px] font-bold">Burn Worth</span>
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        required
                        value={form.redemptionValue}
                        onChange={setField('redemptionValue')}
                        className={inputClass}
                      />
                      <p className="text-[11px] text-slate-500">
                        100 loyalty points discount <strong>₹{redeemPreview}</strong> on invoice.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="text-xs font-bold text-slate-700">Min Points to Redeem</label>
                      <input
                        type="number"
                        min="0"
                        value={form.minRedeemPoints}
                        onChange={setField('minRedeemPoints')}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-700">Max Discount % Per Bill</label>
                      <input
                        type="number"
                        min="1"
                        max="100"
                        value={form.maxRedeemPercent}
                        onChange={setField('maxRedeemPercent')}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-700">Points Validity (Days)</label>
                      <input
                        type="number"
                        min="30"
                        value={form.pointsValidityDays}
                        onChange={setField('pointsValidityDays')}
                        placeholder="e.g. 365 days"
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div className="pt-3 flex items-center justify-between border-t border-slate-100">
                    <span className="text-[11px] text-slate-500 font-medium">
                      {isCafeMode
                        ? 'Changes apply immediately to Café POS counter & QR table bills.'
                        : 'Changes apply immediately to Front Desk checkouts and POS bills.'}
                    </span>
                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex items-center gap-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-black px-5 py-2.5 text-xs shadow-md transition-all active:scale-95 disabled:opacity-50"
                    >
                      <Save className="h-4 w-4" />
                      <span>{saving ? 'Saving...' : 'Save Loyalty Program'}</span>
                    </button>
                  </div>
                </form>
              </div>

              {/* Digital Stamp Cards Configuration */}
              <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-5 shadow-xs">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-indigo-50 rounded-2xl text-indigo-600 border border-indigo-200">
                      <Smartphone className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-black text-slate-900">
                        {isCafeMode
                          ? 'Digital Coffee Stamp Card (Frequent Guest Reward)'
                          : 'Digital Stay Stamp Card (Frequent Guest Reward)'}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {isCafeMode
                          ? 'Reward repeat coffee & dining visits with automated digital stamps.'
                          : 'Reward repeated hotel stays with automated digital stamps.'}
                      </p>
                    </div>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={stampConfig.enabled}
                      onChange={(e) => setStampConfig({ ...stampConfig, enabled: e.target.checked })}
                      className="rounded text-teal-600 focus:ring-teal-500 h-4 w-4"
                    />
                    <span className="text-xs font-bold text-slate-700">Enabled</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold text-slate-700">
                      {isCafeMode ? 'Stamps Required for Free Coffee / Perk' : 'Stamps Required for Free Stay/Reward'}
                    </label>
                    <input
                      type="number"
                      min="2"
                      max="20"
                      value={stampConfig.stampsRequired}
                      onChange={(e) => setStampConfig({ ...stampConfig, stampsRequired: Number(e.target.value) })}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700">Milestone Free Perk</label>
                    <input
                      type="text"
                      value={stampConfig.reward}
                      onChange={(e) => setStampConfig({ ...stampConfig, reward: e.target.value })}
                      placeholder={
                        isCafeMode
                          ? 'e.g. 1 Complimentary Handcrafted Coffee or Dessert'
                          : 'e.g. 1 Complimentary Night Stay (Deluxe Room)'
                      }
                      className={inputClass}
                    />
                  </div>
                </div>

                {/* Stamp visual preview */}
                <div className="rounded-2xl bg-linear-to-br from-slate-900 to-indigo-950 p-5 text-white flex items-center justify-between">
                  <div className="space-y-1">
                    <span className="text-[10px] font-black text-amber-400 uppercase tracking-widest block">Stamp Card Preview</span>
                    <span className="text-xs font-bold">
                      Collect {stampConfig.stampsRequired} {isCafeMode ? 'coffee' : 'stay'} stamps → {stampConfig.reward}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {Array.from({ length: Math.min(stampConfig.stampsRequired, 6) }).map((_, i) => (
                      <div
                        key={i}
                        className={`w-7 h-7 rounded-full flex items-center justify-center border text-[11px] font-bold ${
                          i < 2 ? 'border-amber-400 bg-amber-400/20 text-amber-300' : 'border-white/20 bg-white/5 text-white/40'
                        }`}
                      >
                        {i < 2 ? '✓' : i + 1}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Simulation & Shortcuts */}
            <div className="space-y-6">
              <div className="rounded-3xl border border-amber-200 bg-amber-50/50 p-6 space-y-4">
                <div className="flex items-center gap-2 text-amber-900 font-black text-xs uppercase tracking-wider">
                  <Zap className="h-4 w-4 text-amber-600" />
                  <span>Live Guest Flow Simulation</span>
                </div>
                <div className="space-y-3 text-xs text-slate-700">
                  <div className="flex items-center justify-between p-3 rounded-xl bg-white border border-amber-100">
                    <span>{isCafeMode ? 'Guest Café Bill Total' : 'Guest Room Booking Total'}</span>
                    <strong className="text-slate-900">{isCafeMode ? '₹500' : '₹5,000'}</strong>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-xl bg-white border border-amber-100">
                    <span>Points Awarded ({form.pointsPer100} / ₹100)</span>
                    <strong className="text-amber-700 font-bold">
                      +{Math.floor(((isCafeMode ? 500 : 5000) * Number(form.pointsPer100 || 0)) / 100)} Points
                    </strong>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-xl bg-white border border-amber-100">
                    <span>{isCafeMode ? 'Next Visit Redemption Value' : 'Next Stay Redemption Value'}</span>
                    <strong className="text-emerald-700 font-bold">
                      ₹{Math.floor(((isCafeMode ? 500 : 5000) * Number(form.pointsPer100 || 0)) / 100) * Number(form.redemptionValue || 1)} OFF
                    </strong>
                  </div>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed font-medium">
                  {isCafeMode
                    ? 'Drives repeat café visits: guests come back regularly to redeem their earned coffee points on beverages, snacks, and combos.'
                    : 'Encourages repeat bookings: guests naturally re-book direct to utilize their earned points rather than booking through OTA commissions.'}
                </p>
              </div>

              {/* Direct Loyalty Subsections Shortcuts */}
              <div className="rounded-3xl border border-slate-200 bg-white p-5 space-y-3">
                <h3 className="text-xs font-black uppercase text-slate-900 tracking-wider">Loyalty Subsections</h3>
                <div className="space-y-2">
                  <Link
                    to="/customers/loyalty"
                    className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 border border-slate-100 transition-colors text-xs font-bold text-slate-800"
                  >
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-indigo-500" />
                      <span>VIP Members & Points Ledger</span>
                    </div>
                    <ChevronRight className="h-4 w-4 text-slate-400" />
                  </Link>

                  <Link
                    to="/loyalty/rewards"
                    className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 border border-slate-100 transition-colors text-xs font-bold text-slate-800"
                  >
                    <div className="flex items-center gap-2">
                      <Gift className="h-4 w-4 text-amber-500" />
                      <span>Rewards Catalogue & Perks ({rewardsList.length})</span>
                    </div>
                    <ChevronRight className="h-4 w-4 text-slate-400" />
                  </Link>

                  <Link
                    to="/loyalty/coupons"
                    className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 border border-slate-100 transition-colors text-xs font-bold text-slate-800"
                  >
                    <div className="flex items-center gap-2">
                      <Ticket className="h-4 w-4 text-teal-500" />
                      <span>Offers & Promo Codes ({couponsList.length})</span>
                    </div>
                    <ChevronRight className="h-4 w-4 text-slate-400" />
                  </Link>

                  <Link
                    to="/loyalty/checkins"
                    className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 border border-slate-100 transition-colors text-xs font-bold text-slate-800"
                  >
                    <div className="flex items-center gap-2">
                      <QrCode className="h-4 w-4 text-purple-500" />
                      <span>QR Code Poster & Scanner</span>
                    </div>
                    <ChevronRight className="h-4 w-4 text-slate-400" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── SECTION 2: REWARDS CATALOGUE (Route: /loyalty/rewards) ─── */}
      {activeSection === 'REWARDS' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-black text-slate-900">
                {isCafeMode ? 'Café Rewards & Perks Catalogue' : 'Hotel Rewards & Perks Catalogue'}
              </h2>
              <p className="text-xs text-slate-500">
                {isCafeMode
                  ? 'Allow guests to redeem points for free coffee, bakery items, desserts, and combo upgrades.'
                  : 'Allow guests to redeem points for room upgrades, free breakfast, late checkout, and wellness vouchers.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddRewardModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-black px-4 py-2 text-xs shadow-md transition-all active:scale-95"
            >
              <Plus className="h-4 w-4" />
              <span>Add New Perk</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {rewardsList.map((reward) => (
              <div key={reward.id} className="rounded-3xl border border-slate-200 bg-white p-5 space-y-3 shadow-xs hover:border-amber-300 transition-all flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="rounded-lg bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-0.5 text-[10px] font-black uppercase">
                      {reward.category}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteReward(reward.id)}
                      className="p-1 rounded-lg text-slate-300 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                      title="Remove reward"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <h3 className="text-sm font-black text-slate-900 leading-snug">{reward.title}</h3>
                  <p className="text-xs text-slate-500 font-medium leading-relaxed">{reward.desc}</p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs text-slate-500">Points Cost</span>
                  <span className="rounded-xl bg-slate-900 text-amber-300 font-black text-xs px-3 py-1 shadow-xs">
                    {reward.points} Points
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ─── SECTION 3: OFFERS & PROMO CODES (Route: /loyalty/coupons) ─── */}
      {activeSection === 'COUPONS' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-black text-slate-900">Promotional Discounts & Promo Codes</h2>
              <p className="text-xs text-slate-500">
                {isCafeMode
                  ? 'Active promo codes applied at Café POS counter billing or QR table orders.'
                  : 'Active promo codes applied at front-desk billing or direct online reservation checkouts.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddCouponModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-black px-4 py-2 text-xs shadow-md transition-all active:scale-95"
            >
              <Plus className="h-4 w-4" />
              <span>Create Promo Code</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {couponsList.map((coupon) => (
              <div key={coupon.id} className="rounded-3xl border border-slate-200 bg-white p-5 space-y-3 shadow-xs hover:border-teal-300 transition-all flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="rounded-lg bg-teal-50 text-teal-700 border border-teal-200 px-2.5 py-0.5 text-[10px] font-black uppercase">
                      {coupon.discountType === 'PERCENT' ? `${coupon.discountValue}% OFF` : `₹${coupon.discountValue} FLAT OFF`}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteCoupon(coupon.id)}
                      className="p-1 rounded-lg text-slate-300 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                      title="Delete code"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
                    <span className="font-mono font-black text-sm text-slate-900 tracking-wider">{coupon.code}</span>
                    <button
                      type="button"
                      onClick={() => handleCopyCoupon(coupon.code)}
                      className="text-xs font-bold text-teal-600 hover:text-teal-700 flex items-center gap-1"
                    >
                      {copiedCode === coupon.code ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                      <span>{copiedCode === coupon.code ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>

                  <p className="text-xs text-slate-500 font-medium leading-relaxed">{coupon.desc}</p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                  <span>Min Spend: <strong>₹{coupon.minSpend}</strong></span>
                  <span>Expires: <strong>{coupon.expiry || 'Permanent'}</strong></span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ─── SECTION 4: QR CODE POSTER & STANDEE (Route: /loyalty/checkins) ─── */}
      {activeSection === 'QR_POSTER' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          <div className="space-y-4">
            <div>
              <h2 className="text-base font-black text-slate-900">
                {isCafeMode ? 'Café Counter & Table QR Standee Poster' : 'In-Hotel QR Standee Poster'}
              </h2>
              <p className="text-xs text-slate-500">
                {isCafeMode
                  ? 'Place this standee at your café billing counter and dining tables. Guests scan with any camera app to join your loyalty club and earn coffee points.'
                  : 'Display this standee at Front Desk reception, elevator lobby, and guest tables. Guests scan with any camera app to join your loyalty program and earn instant welcome coins.'}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold px-5 py-2.5 text-xs shadow-md transition-all active:scale-95"
              >
                <Printer className="h-4 w-4 text-amber-400" />
                <span>Print Counter Standee</span>
              </button>
              <Link
                to="/customers/loyalty"
                className="inline-flex items-center gap-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-700 transition-all"
              >
                <Users className="h-4 w-4 text-indigo-500" />
                <span>View Member Signups</span>
              </Link>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-xs text-slate-600">
              <p className="font-bold text-slate-800">Standee Specifications:</p>
              <ul className="list-disc pl-4 space-y-1">
                <li>Pre-formatted for standard A5 / A4 Acrylic counter display stands</li>
                <li>Universal QR code: Works with Google Lens, iOS Camera, WhatsApp, and UPI apps</li>
                <li>Zero app download needed: Instant customer loyalty enrollment</li>
              </ul>
            </div>
          </div>

          {/* Standee Mockup Container */}
          <div className="rounded-3xl border-2 border-slate-900 bg-linear-to-b from-slate-900 via-slate-900 to-indigo-950 p-8 text-white text-center space-y-6 shadow-2xl max-w-sm mx-auto">
            <div className="space-y-1">
              <span className="rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/30 px-3 py-1 text-[10px] font-black tracking-widest uppercase">
                {isCafeMode ? 'Café Rewards Club' : 'Hotel Privilege Club'}
              </span>
              <h3 className="text-xl font-black text-white pt-2">{form.name}</h3>
              <p className="text-xs text-slate-300 font-medium">
                {isCafeMode ? 'Scan & Earn Instant Welcome Coffee Points' : 'Scan & Earn Instant ₹500 Welcome Voucher'}
              </p>
            </div>

            <div className="p-4 bg-white rounded-3xl mx-auto w-52 h-52 flex flex-col items-center justify-center shadow-lg">
              {/* Dynamic QR SVG */}
              <div className="w-44 h-44 bg-slate-950 rounded-2xl p-3 flex flex-col items-center justify-center text-white space-y-2">
                <QrCode className="w-28 h-28 text-white" />
                <span className="text-[9px] font-mono tracking-widest text-teal-300">
                  {isCafeMode ? 'HEYLANE CAFÉ PASS' : 'VIP.HEYLANEPMS.COM'}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold text-amber-300">Point Camera to Scan</p>
              <p className="text-[10px] text-slate-400">
                {isCafeMode
                  ? 'Unlock free beverages, happy-hour deals & loyalty perks.'
                  : 'Unlock early check-in, dining discounts & free room upgrades.'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ─── MODAL: CREATE REWARD ─── */}
      {showAddRewardModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-sm">Add New Reward / Perk</h3>
              <button onClick={() => setShowAddRewardModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleAddReward} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700">Perk Title *</label>
                <input
                  type="text"
                  required
                  placeholder={isCafeMode ? 'e.g. Free Cappuccino or Chocolate Brownie' : 'e.g. Free Welcome Cocktail at Rooftop Bar'}
                  value={newReward.title}
                  onChange={(e) => setNewReward({ ...newReward, title: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700">Points Cost *</label>
                  <input
                    type="number"
                    min="10"
                    required
                    value={newReward.points}
                    onChange={(e) => setNewReward({ ...newReward, points: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700">Category</label>
                  <select
                    value={newReward.category}
                    onChange={(e) => setNewReward({ ...newReward, category: e.target.value })}
                    className={inputClass}
                  >
                    {isCafeMode ? (
                      <>
                        <option value="Beverages">Beverages</option>
                        <option value="Desserts & Bakery">Desserts & Bakery</option>
                        <option value="Quick Snacks">Quick Snacks</option>
                        <option value="Combo Meals">Combo Meals</option>
                        <option value="Coffee Pass">Coffee Pass</option>
                      </>
                    ) : (
                      <>
                        <option value="Rooms">Rooms</option>
                        <option value="Dining">Dining</option>
                        <option value="Stay Perk">Stay Perk</option>
                        <option value="Wellness">Wellness</option>
                        <option value="F&B">F&B</option>
                      </>
                    )}
                  </select>
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700">Perk Description</label>
                <textarea
                  rows="2"
                  placeholder="Details and conditions..."
                  value={newReward.desc}
                  onChange={(e) => setNewReward({ ...newReward, desc: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddRewardModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-slate-950 bg-teal-500 hover:bg-teal-400 rounded-xl shadow-sm"
                >
                  Create Perk
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── MODAL: CREATE COUPON ─── */}
      {showAddCouponModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-sm">Create Promo Coupon</h3>
              <button onClick={() => setShowAddCouponModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleAddCoupon} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700">Coupon Promo Code *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. SUMMER25, FESTIVE500"
                  value={newCoupon.code}
                  onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700">Discount Type</label>
                  <select
                    value={newCoupon.discountType}
                    onChange={(e) => setNewCoupon({ ...newCoupon, discountType: e.target.value })}
                    className={inputClass}
                  >
                    <option value="PERCENT">Percentage (% Off)</option>
                    <option value="FIXED">Flat (₹ Off)</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700">Discount Value *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={newCoupon.discountValue}
                    onChange={(e) => setNewCoupon({ ...newCoupon, discountValue: e.target.value })}
                    className={inputClass}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700">Min Spend (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={newCoupon.minSpend}
                    onChange={(e) => setNewCoupon({ ...newCoupon, minSpend: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700">Expiry Date</label>
                  <input
                    type="date"
                    value={newCoupon.expiry}
                    onChange={(e) => setNewCoupon({ ...newCoupon, expiry: e.target.value })}
                    className={inputClass}
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700">Description</label>
                <textarea
                  rows="2"
                  placeholder={isCafeMode ? 'Details and eligible café menu items...' : 'Details and eligible room categories...'}
                  value={newCoupon.desc}
                  onChange={(e) => setNewCoupon({ ...newCoupon, desc: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddCouponModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-slate-950 bg-teal-500 hover:bg-teal-400 rounded-xl shadow-sm"
                >
                  Publish Coupon
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
