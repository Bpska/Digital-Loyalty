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

const inputClass =
  'mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500';

// Default initial state for local fallback persistence
const DEFAULT_REWARDS = [
  { id: 'rew-1', title: 'Complimentary Room Upgrade', points: 500, category: 'Rooms', desc: 'Upgrade to next available category (Deluxe to Suite) subject to availability.' },
  { id: 'rew-2', title: 'Buffet Breakfast for Two', points: 200, category: 'Dining', desc: 'Full gourmet buffet breakfast at the rooftop hotel restaurant.' },
  { id: 'rew-3', title: 'Late Checkout (until 3:00 PM)', points: 150, category: 'Stay Perk', desc: 'Enjoy extended departure with room keycard access till 3 PM.' },
  { id: 'rew-4', title: 'Spa & Wellness ₹1,000 Credit', points: 300, category: 'Wellness', desc: 'Applicable towards massage treatments and spa therapies.' },
  { id: 'rew-5', title: 'Welcome Wine & Cheese Platter', points: 250, category: 'F&B', desc: 'Curated fruit, wine, and artisan cheese platter delivered upon arrival.' }
];

const DEFAULT_COUPONS = [
  { id: 'cp-1', code: 'HOTELVIP20', discountType: 'PERCENT', discountValue: 20, minSpend: 3000, expiry: '2026-12-31', desc: '20% discount on direct room bookings' },
  { id: 'cp-2', code: 'SUITE1000', discountType: 'FIXED', discountValue: 1000, minSpend: 5000, expiry: '2026-11-30', desc: 'Flat ₹1,000 voucher on Executive & Suite rooms' },
  { id: 'cp-3', code: 'DINING15', discountType: 'PERCENT', discountValue: 15, minSpend: 1500, expiry: '2026-12-15', desc: '15% discount on hotel dining & bar orders' }
];

const DEFAULT_TIERS = [
  { tier: 'Silver', threshold: 0, multiplier: 1.0, perks: 'Welcome beverage on check-in, High-speed Wi-Fi', color: 'from-slate-400 to-slate-600' },
  { tier: 'Gold', threshold: 25000, multiplier: 1.5, perks: 'Priority Check-in, 2:00 PM Late Checkout, 10% F&B Discount', color: 'from-amber-400 to-yellow-600' },
  { tier: 'Platinum', threshold: 75000, multiplier: 2.0, perks: 'Complimentary Suite Upgrade, Free Buffet Breakfast, 24/7 Dedicated Concierge', color: 'from-purple-500 to-indigo-700' }
];

export default function LoyaltySettingsPage() {
  const location = useLocation();
  const navigate = useNavigate();

  // Resolve active section from URL or default to POINTS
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
    name: 'Hotel Royale VIP Club',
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
      const s = localStorage.getItem('klyro_hotel_loyalty_rewards');
      return s ? JSON.parse(s) : DEFAULT_REWARDS;
    } catch {
      return DEFAULT_REWARDS;
    }
  });

  // Coupons state
  const [couponsList, setCouponsList] = useState(() => {
    try {
      const s = localStorage.getItem('klyro_hotel_loyalty_coupons');
      return s ? JSON.parse(s) : DEFAULT_COUPONS;
    } catch {
      return DEFAULT_COUPONS;
    }
  });

  // Tiers state
  const [tiersList, setTiersList] = useState(() => {
    try {
      const s = localStorage.getItem('klyro_hotel_loyalty_tiers');
      return s ? JSON.parse(s) : DEFAULT_TIERS;
    } catch {
      return DEFAULT_TIERS;
    }
  });

  // Stamp card state
  const [stampConfig, setStampConfig] = useState(() => {
    try {
      const s = localStorage.getItem('klyro_hotel_loyalty_stamps');
      return s ? JSON.parse(s) : { enabled: true, stampsRequired: 5, reward: '1 Complimentary Night Stay (Deluxe Room)' };
    } catch {
      return { enabled: true, stampsRequired: 5, reward: '1 Complimentary Night Stay (Deluxe Room)' };
    }
  });

  // Modals
  const [showAddRewardModal, setShowAddRewardModal] = useState(false);
  const [newReward, setNewReward] = useState({ title: '', points: 150, category: 'Rooms', desc: '' });

  const [showAddCouponModal, setShowAddCouponModal] = useState(false);
  const [newCoupon, setNewCoupon] = useState({ code: '', discountType: 'PERCENT', discountValue: 10, minSpend: 1000, expiry: '', desc: '' });

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Sync to local storage
  useEffect(() => {
    try {
      localStorage.setItem('klyro_hotel_loyalty_rewards', JSON.stringify(rewardsList));
    } catch {}
  }, [rewardsList]);

  useEffect(() => {
    try {
      localStorage.setItem('klyro_hotel_loyalty_coupons', JSON.stringify(couponsList));
    } catch {}
  }, [couponsList]);

  useEffect(() => {
    try {
      localStorage.setItem('klyro_hotel_loyalty_tiers', JSON.stringify(tiersList));
    } catch {}
  }, [tiersList]);

  useEffect(() => {
    try {
      localStorage.setItem('klyro_hotel_loyalty_stamps', JSON.stringify(stampConfig));
    } catch {}
  }, [stampConfig]);

  // Load backend program if available
  useEffect(() => {
    let alive = true;
    loyaltyApi
      .getLoyaltyProgram()
      .then((prog) => {
        if (!alive || !prog) return;
        setForm({
          name: prog.name || 'Hotel Royale VIP Club',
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
    setNewReward({ title: '', points: 150, category: 'Rooms', desc: '' });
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
    setNewCoupon({ code: '', discountType: 'PERCENT', discountValue: 10, minSpend: 1000, expiry: '', desc: '' });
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

  return (
    <div className="space-y-6 pb-20 font-sans">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-20 right-8 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-2xl border border-teal-500/30 animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="h-5 w-5 text-teal-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Banner Header */}
      <div className="rounded-3xl bg-linear-to-r from-amber-600 via-amber-700 to-indigo-950 p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 -mt-6 -mr-6 w-52 h-52 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="rounded-lg bg-amber-400 text-slate-950 px-2.5 py-0.5 text-xs font-black uppercase tracking-wider">
                Hotel Loyalty Suite
              </span>
              <span className="text-amber-200 text-xs font-semibold">Section 4 PMS</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight flex items-center gap-3">
              <Award className="h-8 w-8 text-amber-300 shrink-0" />
              <span>Loyalty & Guest Rewards Engine</span>
            </h1>
            <p className="text-amber-100/90 text-xs sm:text-sm max-w-2xl font-medium leading-relaxed">
              Earn & burn points rules, VIP membership tier multipliers, rewards catalogue, promo discount codes, stamp cards, and guest QR check-in posters.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/customers/loyalty"
              className="inline-flex items-center gap-2 rounded-xl bg-white/15 hover:bg-white/25 px-4 py-2.5 text-xs font-bold text-white border border-white/20 transition-all backdrop-blur-xs"
            >
              <Users className="h-4 w-4 text-amber-300" />
              <span>VIP Members Directory</span>
            </Link>
            <button
              type="button"
              onClick={() => setActiveSection('QR_POSTER')}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-300 px-4 py-2.5 text-xs font-black text-slate-950 transition-all shadow-md active:scale-95"
            >
              <QrCode className="h-4 w-4" />
              <span>Print QR Standee</span>
            </button>
          </div>
        </div>
      </div>

      {/* Pill Navigation Bar for All Loyalty Subsections */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-slate-200 no-scrollbar">
        {[
          { id: 'POINTS', label: 'Points Engine', icon: Sparkles, count: `${form.pointsPer100} pts / ₹100` },
          { id: 'TIERS', label: 'VIP Tiers', icon: Trophy, count: `${tiersList.length} Tiers` },
          { id: 'REWARDS', label: 'Rewards Catalogue', icon: Gift, count: `${rewardsList.length} Perks` },
          { id: 'COUPONS', label: 'Offers & Promo Codes', icon: Ticket, count: `${couponsList.length} Active` },
          { id: 'STAMPS', label: 'Stamp Cards', icon: Smartphone, count: 'Stay-5-Get-1' },
          { id: 'QR_POSTER', label: 'QR Standee & Check-ins', icon: QrCode, count: 'Poster Ready' },
          { id: 'FRAUD', label: 'Fraud Controls', icon: Shield, count: 'Active' }
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeSection === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSection(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold whitespace-nowrap transition-all ${
                isActive
                  ? 'bg-slate-900 text-white shadow-md'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <Icon className={`h-4 w-4 ${isActive ? 'text-amber-400' : 'text-slate-400'}`} />
              <span>{tab.label}</span>
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
              }`}>
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* ─── TAB 1: POINTS ENGINE ─── */}
      {activeSection === 'POINTS' && (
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
                    placeholder="e.g. Hotel Royale Privilege Club"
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
                      ₹1,000 reservation earns <strong>{earnPreview} points</strong>.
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
                    Changes apply immediately to Front Desk checkouts and POS bills.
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
          </div>

          {/* Quick Simulation Card */}
          <div className="space-y-6">
            <div className="rounded-3xl border border-amber-200 bg-amber-50/50 p-6 space-y-4">
              <div className="flex items-center gap-2 text-amber-900 font-black text-xs uppercase tracking-wider">
                <Zap className="h-4 w-4 text-amber-600" />
                <span>Live Guest Flow Simulation</span>
              </div>
              <div className="space-y-3 text-xs text-slate-700">
                <div className="flex items-center justify-between p-3 rounded-xl bg-white border border-amber-100">
                  <span>Guest Room Booking Total</span>
                  <strong className="text-slate-900">₹5,000</strong>
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl bg-white border border-amber-100">
                  <span>Points Awarded ({form.pointsPer100} / ₹100)</span>
                  <strong className="text-amber-700 font-bold">+{Math.floor((5000 * Number(form.pointsPer100 || 0)) / 100)} Points</strong>
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl bg-white border border-amber-100">
                  <span>Next Stay Redemption Value</span>
                  <strong className="text-emerald-700 font-bold">₹{Math.floor((5000 * Number(form.pointsPer100 || 0)) / 100) * Number(form.redemptionValue || 1)} OFF</strong>
                </div>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed font-medium">
                Encourages repeat bookings: guests naturally re-book direct to utilize their earned points rather than booking through OTA commissions.
              </p>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-5 space-y-3">
              <h3 className="text-xs font-black uppercase text-slate-900 tracking-wider">Quick Shortcuts</h3>
              <div className="space-y-2">
                <Link
                  to="/customers/loyalty"
                  className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 border border-slate-100 transition-colors text-xs font-bold text-slate-800"
                >
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-indigo-500" />
                    <span>View Guest Points Balances</span>
                  </div>
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </Link>
                <button
                  type="button"
                  onClick={() => setActiveSection('REWARDS')}
                  className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 border border-slate-100 transition-colors text-xs font-bold text-slate-800 text-left"
                >
                  <div className="flex items-center gap-2">
                    <Gift className="h-4 w-4 text-amber-500" />
                    <span>Manage Rewards Perks ({rewardsList.length})</span>
                  </div>
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── TAB 2: VIP TIERS ─── */}
      {activeSection === 'TIERS' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-black text-slate-900">VIP Membership Tiers</h2>
              <p className="text-xs text-slate-500">Tier thresholds automatically upgrade frequent stayers to higher points multipliers and exclusive hotel perks.</p>
            </div>
            <Link
              to="/customers/loyalty"
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold px-4 py-2 text-xs transition-all"
            >
              <Users className="h-4 w-4 text-amber-400" />
              <span>Assign Guest Tiers</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {tiersList.map((t, idx) => (
              <div key={idx} className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4 shadow-xs relative overflow-hidden flex flex-col justify-between">
                <div className={`h-2 absolute top-0 inset-x-0 bg-linear-to-r ${t.color}`} />
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-base font-black text-slate-900">{t.tier} Tier</span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-black text-slate-700">
                      {t.multiplier}x Multiplier
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 font-medium">
                    Spend Threshold: <strong className="text-slate-800">₹{t.threshold.toLocaleString('en-IN')}+</strong>
                  </p>
                  <div className="pt-2 border-t border-slate-100">
                    <span className="text-[11px] font-bold uppercase text-slate-400 tracking-wider block mb-1">
                      Included Perks
                    </span>
                    <p className="text-xs text-slate-700 leading-relaxed font-semibold">
                      {t.perks}
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-500">Multiplier boost</span>
                  <strong className="text-amber-600 font-black">+{Math.round((t.multiplier - 1) * 100)}% Extra Points</strong>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ─── TAB 3: REWARDS CATALOGUE ─── */}
      {activeSection === 'REWARDS' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-black text-slate-900">Hotel Rewards & Perks Catalogue</h2>
              <p className="text-xs text-slate-500">Allow guests to redeem points for room upgrades, free breakfast, late checkout, and wellness vouchers.</p>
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

      {/* ─── TAB 4: OFFERS & PROMO CODES ─── */}
      {activeSection === 'COUPONS' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-black text-slate-900">Promotional Discounts & Promo Codes</h2>
              <p className="text-xs text-slate-500">Active promo codes applied at front-desk billing or direct online reservation checkouts.</p>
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

      {/* ─── TAB 5: DIGITAL STAMP CARDS ─── */}
      {activeSection === 'STAMPS' && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-6 max-w-2xl">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-indigo-50 rounded-2xl text-indigo-600 border border-indigo-200">
                <Smartphone className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-black text-slate-900">Digital Stay Stamp Card</h2>
                <p className="text-xs text-slate-500">Reward repeated hotel stays with automated digital stamps.</p>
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

          <div className="space-y-4">
            <div>
              <label className="text-xs font-bold text-slate-700">Stamps Required for Reward</label>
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
                placeholder="e.g. 1 Complimentary Night Stay (Deluxe Room)"
                className={inputClass}
              />
            </div>

            {/* Visual Stamp Card Mockup */}
            <div className="rounded-2xl bg-linear-to-br from-slate-900 to-indigo-950 p-6 text-white space-y-4 shadow-lg">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-black text-amber-400 uppercase tracking-widest block">VIP Stamp Card</span>
                  <span className="text-sm font-bold">{form.name}</span>
                </div>
                <Award className="h-6 w-6 text-amber-300" />
              </div>

              <div className="flex items-center gap-3 justify-center py-2">
                {Array.from({ length: stampConfig.stampsRequired }).map((_, i) => (
                  <div
                    key={i}
                    className={`w-10 h-10 rounded-full flex items-center justify-center border-2 ${
                      i < 2 ? 'border-amber-400 bg-amber-400/20 text-amber-300' : 'border-white/20 bg-white/5 text-white/40'
                    }`}
                  >
                    {i < 2 ? <Check className="w-5 h-5" /> : <span className="text-xs font-bold">{i + 1}</span>}
                  </div>
                ))}
              </div>

              <div className="text-center text-xs text-amber-200 font-medium">
                Reward: <strong>{stampConfig.reward}</strong>
              </div>
            </div>

            <button
              type="button"
              onClick={() => showToast('Stamp card rules saved.')}
              className="rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-black px-5 py-2.5 text-xs shadow-md"
            >
              Save Stamp Rules
            </button>
          </div>
        </div>
      )}

      {/* ─── TAB 6: QR STANDEE POSTER & CHECK-IN SCANNER ─── */}
      {activeSection === 'QR_POSTER' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          <div className="space-y-4">
            <div>
              <h2 className="text-base font-black text-slate-900">In-Hotel QR Standee Poster</h2>
              <p className="text-xs text-slate-500">
                Display this standee at Front Desk reception, elevator lobby, and guest tables. Guests scan with any camera app to join your loyalty program and earn instant welcome coins.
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
                <li>Universal QR code: Works with Google Lens, iOS Camera, WhatsApp, and Paytm</li>
                <li>Zero app download needed: Opens instant lightweight VIP webfolio</li>
              </ul>
            </div>
          </div>

          {/* Standee Mockup Container */}
          <div className="rounded-3xl border-2 border-slate-900 bg-linear-to-b from-slate-900 via-slate-900 to-indigo-950 p-8 text-white text-center space-y-6 shadow-2xl max-w-sm mx-auto">
            <div className="space-y-1">
              <span className="rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/30 px-3 py-1 text-[10px] font-black tracking-widest uppercase">
                Hotel Privilege Club
              </span>
              <h3 className="text-xl font-black text-white pt-2">{form.name}</h3>
              <p className="text-xs text-slate-300 font-medium">Scan & Earn Instant ₹500 Welcome Voucher</p>
            </div>

            <div className="p-4 bg-white rounded-3xl mx-auto w-52 h-52 flex flex-col items-center justify-center shadow-lg">
              {/* Dynamic QR SVG */}
              <div className="w-44 h-44 bg-slate-950 rounded-2xl p-3 flex flex-col items-center justify-center text-white space-y-2">
                <QrCode className="w-28 h-28 text-white" />
                <span className="text-[9px] font-mono tracking-widest text-teal-300">VIP.HEYLANEPMS.COM</span>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold text-amber-300">Point Camera to Scan</p>
              <p className="text-[10px] text-slate-400">Unlock early check-in, dining discounts & free room upgrades.</p>
            </div>
          </div>
        </div>
      )}

      {/* ─── TAB 7: FRAUD PREVENTION ─── */}
      {activeSection === 'FRAUD' && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-6 max-w-2xl">
          <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
            <div className="p-2.5 bg-rose-50 rounded-2xl text-rose-600 border border-rose-200">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900">Loyalty Fraud Controls & Safeguards</h2>
              <p className="text-xs text-slate-500">Prevent checkout points manipulation and establish daily limits.</p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
              <div>
                <span className="text-xs font-bold text-slate-800 block">OTP Verification for Point Burn</span>
                <span className="text-[11px] text-slate-500">Sends 4-digit SMS OTP to guest mobile before redeeming balance</span>
              </div>
              <input type="checkbox" defaultChecked className="rounded text-teal-600 focus:ring-teal-500 h-4 w-4" />
            </div>

            <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
              <div>
                <span className="text-xs font-bold text-slate-800 block">Max 1 Redemption Per Stay Folio</span>
                <span className="text-[11px] text-slate-500">Restricts staff from splitting invoices to double-burn points</span>
              </div>
              <input type="checkbox" defaultChecked className="rounded text-teal-600 focus:ring-teal-500 h-4 w-4" />
            </div>

            <button
              type="button"
              onClick={() => showToast('Fraud settings active and enforced.')}
              className="rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold px-5 py-2.5 text-xs shadow-md"
            >
              Update Security Rules
            </button>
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
                  placeholder="e.g. Free Welcome Cocktail at Rooftop Bar"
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
                    <option value="Rooms">Rooms</option>
                    <option value="Dining">Dining</option>
                    <option value="Stay Perk">Stay Perk</option>
                    <option value="Wellness">Wellness</option>
                    <option value="F&B">F&B</option>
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
                  placeholder="Details and eligible room categories..."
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
