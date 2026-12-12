import React, { useState, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { StaffLink as Link } from '@/shared/components/navigation/StaffLink';
import { createSecureId } from '@/shared/utils/secureId';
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
import SavedLoyaltyProgramCard from '@/modules/loyalty/components/SavedLoyaltyProgramCard';
import QRCode from 'qrcode';
import { useAuthStore } from '@/store/authStore';
import { useMockSessionStore } from '@/store/mockSessionStore';
import { brandFoodPanelText, isFoodDiningCategory, isHybridFoodDiningCategory } from '@/shared/utils/businessPanel';

const inputClass =
  'mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500';

export default function LoyaltySettingsPage({ basePath = '/loyalty', memberPath = '/customers/loyalty' }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const businessCategory = useMockSessionStore((s) => s.businessCategory);
  const businessId = user?.businessId || user?.business?.id || user?.memberships?.[0]?.business?.id;

  const rawCategory = String(
    user?.businessCategory ||
    user?.business?.category ||
    businessCategory ||
    'CAFE',
  )
    .trim()
    .toUpperCase();
  const isCafeMode = useMemo(() => isFoodDiningCategory(rawCategory), [rawCategory]);
  const isHybridDining = useMemo(() => isHybridFoodDiningCategory(rawCategory), [rawCategory]);
  const t = (text) => brandFoodPanelText(text, rawCategory);

  const defaultProgramTitle = useMemo(() => {
    const bizName = user?.business?.name || user?.memberships?.[0]?.business?.name;
    if (isCafeMode) {
      return bizName ? `${bizName} Rewards Club` : 'Loyalty Rewards';
    }
    return bizName ? `${bizName} VIP Club` : 'Loyalty Rewards';
  }, [isCafeMode, user]);


  // Resolve active section from URL
  const resolveSectionFromUrl = () => {
    const p = location.pathname;
    if (p.includes('/loyalty/rewards')) return 'REWARDS';
    if (p.includes('/loyalty/coupons')) return 'COUPONS';
    if (p.includes('/loyalty/checkins') || p.includes('/loyalty/posters') || p.includes('/loyalty/qr')) return 'QR_POSTER';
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
  const [savedProgram, setSavedProgram] = useState(null);
  const [isEditingProgram, setIsEditingProgram] = useState(true);
  const [copiedCode, setCopiedCode] = useState(null);

  const [rewardsList, setRewardsList] = useState([]);
  const [couponsList, setCouponsList] = useState([]);
  const [couponActivity, setCouponActivity] = useState(null);
  const [couponActivityError, setCouponActivityError] = useState('');
  const [couponActivityReload, setCouponActivityReload] = useState(0);
  const [tiersList, setTiersList] = useState([]);
  const [stampConfig, setStampConfig] = useState({ enabled: false, stampsRequired: 6, reward: '' });
  const [loadFailed, setLoadFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [branches, setBranches] = useState([]);
  const [branchId, setBranchId] = useState('');
  const [qrImage, setQrImage] = useState('');
  const [qrError, setQrError] = useState('');
  const [qrLoading, setQrLoading] = useState(false);

  // Modals
  const [showAddRewardModal, setShowAddRewardModal] = useState(false);
  const [newReward, setNewReward] = useState({
    title: '',
    points: 150,
    category: isCafeMode ? 'Beverages' : 'Services',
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

  const applyProgram = (prog) => {
    setSavedProgram(prog ?? null);
    setForm({
      name: prog?.name ?? defaultProgramTitle,
      pointsPer100: String(Number(prog?.earnPointsPerRupee ?? 0.1) * 100),
      redemptionValue: String(prog?.redemptionValuePerPoint ?? 0.25),
      minRedeemPoints: String(prog?.minRedeemPoints ?? 100),
      maxRedeemPercent: String(prog?.maxRedeemPercent ?? 50),
      pointsValidityDays: String(prog?.pointsValidityDays ?? 365),
      visitBonusPoints: String(prog?.config?.visitBonusPoints ?? 0),
    });
    const cfg = prog?.config ?? {};
    setRewardsList(Array.isArray(cfg.rewards) ? cfg.rewards : []);
    setCouponsList(Array.isArray(cfg.coupons) ? cfg.coupons : []);
    setTiersList(Array.isArray(cfg.tiers) ? cfg.tiers : []);
    setStampConfig({ enabled: cfg.stampCard?.enabled === true, stampsRequired: cfg.stampCard?.stampsRequired ?? 6, reward: cfg.stampCard?.reward ?? '' });
  };

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setLoadFailed(false);
    setError('');
    setSavedProgram(null);
    setIsEditingProgram(true);
    setRewardsList([]);
    setCouponsList([]);
    loyaltyApi.getLoyaltyProgram()
      .then((prog) => {
        if (!alive) return;
        applyProgram(prog);
        setIsEditingProgram(!prog);
      })
      .catch((err) => {
        if (!alive) return;
        setLoadFailed(true);
        setError(err?.message || 'Could not load loyalty settings. Try again.');
      })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [businessId, reloadKey]);

  useEffect(() => {
    let alive = true;
    let pending = false;
    setCouponActivity(null);
    setCouponActivityError('');
    if (activeSection !== 'COUPONS') return;
    const refresh = async () => {
      if (pending || document.hidden) return;
      pending = true;
      try {
        const result = await loyaltyApi.getCouponActivity();
        if (alive) { setCouponActivity(Object.fromEntries(result.items.map((item) => [item.code, item]))); setCouponActivityError(''); }
      } catch (err) {
        if (alive) setCouponActivityError(err?.message || 'Could not refresh coupon usage.');
      } finally { pending = false; }
    };
    refresh();
    const timer = window.setInterval(refresh, 10000);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => { alive = false; window.clearInterval(timer); window.removeEventListener('focus', refresh); document.removeEventListener('visibilitychange', refresh); };
  }, [activeSection, businessId, couponActivityReload]);

  useEffect(() => {
    let alive = true;
    setBranches([]);
    setBranchId('');
    setQrImage('');
    if (activeSection !== 'QR_POSTER') return;
    loyaltyApi.getBranches().then((list) => {
      if (!alive) return;
      const active = list.filter((b) => b.isActive);
      setBranches(active);
      setBranchId(active[0]?.id || '');
    }).catch((err) => { if (alive) setQrError(err?.message || 'Could not load branches.'); });
    return () => { alive = false; };
  }, [businessId, activeSection, reloadKey]);

  const generateQr = async () => {
    if (!branchId || qrLoading) return;
    setQrLoading(true);
    setQrError('');
    try {
      const qr = await loyaltyApi.getCheckinQr(branchId);
      setQrImage(await QRCode.toDataURL(qr.qrPayload, { width: 512, margin: 2 }));
    } catch (err) {
      setQrError(err?.message || 'Could not generate check-in QR.');
    } finally { setQrLoading(false); }
  };

  const setField = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const buildProgramDto = (configOverrides = {}) => {
    const dto = {
      name: (form.name || defaultProgramTitle).trim(),
      earnPointsPerRupee: (Number(form.pointsPer100 || 0) / 100).toFixed(4),
      redemptionValuePerPoint: Number(form.redemptionValue || 0).toFixed(4),
      minRedeemPoints: Math.max(0, Math.floor(Number(form.minRedeemPoints || 0))),
      maxRedeemPercent: Number(form.maxRedeemPercent || 0).toFixed(2),
      config: {
        visitBonusPoints: Number(form.visitBonusPoints ?? 0),
        rewards: configOverrides.rewards ?? rewardsList,
        coupons: configOverrides.coupons ?? couponsList,
        stampCard: configOverrides.stampCard ?? stampConfig,
        tiers: configOverrides.tiers ?? tiersList,
      },
    };
    if (form.pointsValidityDays) {
      dto.pointsValidityDays = Math.max(1, Math.floor(Number(form.pointsValidityDays)));
    }
    if (user?.staffPanel && !user.staffPanel.allowedItems.some(id => ['salon-loyalty-coupons', 'loyalty-coupons'].includes(id))) delete dto.config.coupons;
    return dto;
  };

  const handleSavePoints = async (e) => {
    e.preventDefault();
    if (!form || saving || loading || loadFailed) return;
    const pts = Number(form.pointsPer100);
    const rVal = Number(form.redemptionValue);
    const minRedeem = Number(form.minRedeemPoints);
    const maxPct = Number(form.maxRedeemPercent);
    const validDays = form.pointsValidityDays ? Number(form.pointsValidityDays) : 365;
    if (!String(form.name || '').trim()) { setError('Enter a loyalty program name.'); return; }
    if (!Number.isFinite(pts) || pts <= 0 || pts > 500) { setError('Points per ₹100 must be between 0.01 and 500.'); return; }
    if (!Number.isFinite(rVal) || rVal <= 0 || rVal > 100) { setError('Point redemption value must be greater than ₹0.'); return; }
    if (!Number.isFinite(minRedeem) || minRedeem < 0) { setError('Minimum redeem points cannot be negative.'); return; }
    if (!Number.isFinite(maxPct) || maxPct < 1 || maxPct > 100) { setError('Max redeem percent must be between 1% and 100%.'); return; }
    if (!Number.isFinite(validDays) || validDays < 1 || validDays > 3650) { setError('Points validity must be between 1 and 3650 days.'); return; }
    setSaving(true);
    setError('');
    try {
      applyProgram(await loyaltyApi.configureLoyaltyProgram(buildProgramDto()));
      setIsEditingProgram(false);
      showToast(savedProgram ? 'Loyalty configuration updated.' : 'Loyalty configuration saved.');
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || 'Failed to save loyalty settings';
      setError(Array.isArray(msg) ? msg.join(', ') : String(msg));
      showToast('Could not save loyalty settings to server.');
    } finally {
      setSaving(false);
    }
  };

  const handleEditProgram = () => {
    if (!savedProgram) return;
    applyProgram(savedProgram);
    setError('');
    setIsEditingProgram(true);
  };

  const handleCancelEdit = () => {
    if (!savedProgram) return;
    applyProgram(savedProgram);
    setError('');
    setIsEditingProgram(false);
  };

  const handleCopyCoupon = (code) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    showToast(`Promo code "${code}" copied to clipboard!`);
    setTimeout(() => setCopiedCode(null), 2500);
  };

  const saveCatalogue = async (config, successMessage, onSuccess) => {
    if (saving || loading || loadFailed) return;
    setSaving(true);
    setError('');
    try {
      const saved = await loyaltyApi.configureLoyaltyProgram({ config });
      applyProgram(saved);
      onSuccess?.();
      showToast(successMessage);
    } catch (err) {
      setError(err?.message || 'Could not save changes. Try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddReward = (e) => {
    e.preventDefault();
    if (!newReward.title.trim()) { setError('Enter a reward title.'); return; }
    const pts = Number(newReward.points);
    if (!Number.isFinite(pts) || pts < 1 || pts > 1000000) { setError('Reward points must be at least 1.'); return; }
    const item = { id: createSecureId(), title: newReward.title.trim(), points: pts, category: newReward.category || 'Perk', desc: newReward.desc.trim() };
    return saveCatalogue({ rewards: [item, ...rewardsList] }, 'Reward published.', () => {
      setNewReward({ title: '', points: 150, category: isCafeMode ? 'Beverages' : 'Services', desc: '' });
      setShowAddRewardModal(false);
    });
  };

  const handleDeleteReward = (id) => saveCatalogue({ rewards: rewardsList.filter((r) => r.id !== id) }, 'Reward removed.');

  const handleAddCoupon = (e) => {
    e.preventDefault();
    const code = newCoupon.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (code.length < 3 || code.length > 24) { setError('Promo code must be 3 to 24 alphanumeric characters.'); return; }
    const dVal = Number(newCoupon.discountValue);
    if (!Number.isFinite(dVal) || dVal <= 0 || (newCoupon.discountType === 'PERCENT' && dVal > 100)) {
      setError(newCoupon.discountType === 'PERCENT' ? 'Percent discount must be between 1 and 100.' : 'Discount value must be greater than 0.');
      return;
    }
    const minSpend = Number(newCoupon.minSpend || 0);
    if (!Number.isFinite(minSpend) || minSpend < 0) { setError('Minimum spend cannot be negative.'); return; }
    if (couponsList.some((c) => c.code === code)) { setError('This promo code already exists.'); return; }
    const item = { id: createSecureId(), code, discountType: newCoupon.discountType, discountValue: dVal, minSpend, expiry: newCoupon.expiry, desc: newCoupon.desc.trim() };
    return saveCatalogue({ coupons: [item, ...couponsList] }, 'Coupon published.', () => {
      setNewCoupon({ code: '', discountType: 'PERCENT', discountValue: 10, minSpend: 0, expiry: '', desc: '' });
      setShowAddCouponModal(false);
    });
  };

  const handleDeleteCoupon = (id) => saveCatalogue({ coupons: couponsList.filter((c) => c.id !== id) }, 'Promo code removed.');
  const handleToggleCoupon = (id) => saveCatalogue({ coupons: couponsList.map((c) => c.id === id ? { ...c, status: c.status === 'PAUSED' ? 'ACTIVE' : 'PAUSED' } : c) }, 'Promo code status saved.');

  // Preview calculations
  const earnPreview = form ? Math.floor((1000 * Number(form.pointsPer100 || 0)) / 100) : 0;
  const redeemPreview = form ? Number(form.redemptionValue || 0) * 100 : 0;

  // Header meta based on active route & business vertical
  const headerMeta = useMemo(() => {
    if (activeSection === 'REWARDS') {
      return {
        badge: isCafeMode ? t('Café Perks') : 'Subsection 4.3',
        title: isCafeMode ? t('Café Rewards & Coffee Perks') : 'Rewards Catalogue & Perks',
        desc: isCafeMode
          ? t('Define redeemable café perks including free handcrafted beverages, bakery desserts, and combo upgrades.')
          : 'Create the rewards customers can unlock with loyalty points.'
      };
    }
    if (activeSection === 'COUPONS') {
      return {
        badge: isCafeMode ? t('Café Offers') : 'Subsection 4.4',
        title: 'Offers & Promo Codes',
        desc: isCafeMode
          ? t('Create happy-hour offers, combo discount vouchers, and café counter promo codes.')
          : 'Create and publish discount promo codes, percentage discounts, and minimum stay thresholds.'
      };
    }
    if (activeSection === 'QR_POSTER') {
      return {
        badge: isCafeMode ? 'Table & Counter QR' : 'Subsection 4.5',
        title: isCafeMode ? t('Café Loyalty QR Standee') : 'QR Code Poster & Check-in Standee',
        desc: isCafeMode
          ? t('Print counter & table standees so café guests can scan and join your coffee rewards club.')
          : 'Generate a branch check-in QR code for customers to scan in the HeyLane app.'
      };
    }
    return {
      badge: isCafeMode ? t('Café Loyalty') : 'Subsection 4.1',
      title: 'Loyalty Program & Points Config',
      desc: 'Base earn rate per ₹100 spent, redemption point worth, minimum point redemption thresholds, and validity periods.'
    };
  }, [activeSection, isCafeMode, rawCategory]);

  return (
    <div className="space-y-6 pb-20 font-sans">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-20 right-8 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-2xl border border-teal-500/30 animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="h-5 w-5 text-teal-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error} {loadFailed && <button type="button" onClick={() => setReloadKey((k) => k + 1)} className="font-bold underline">Retry</button>}</div>}
      {loading && <p role="status" className="text-sm text-slate-500">Loading loyalty settings...</p>}
      <fieldset disabled={loading || loadFailed || saving} className="min-w-0 space-y-6">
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
              to={memberPath}
              className="inline-flex items-center gap-2 rounded-xl bg-white hover:bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-700 border border-slate-300 shadow-xs transition-all"
            >
              <Users className="h-4 w-4 text-amber-600" />
              <span>VIP Members Directory</span>
            </Link>
            {activeSection !== 'QR_POSTER' ? (
              <Link
                to={`${basePath}/checkins`}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-600 px-4 py-2.5 text-xs font-black text-white transition-all shadow-xs active:scale-95"
              >
                <QrCode className="h-4 w-4" />
                <span>Print QR Standee</span>
              </Link>
            ) : (
              <button
                type="button"
                disabled={!qrImage}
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
                {savedProgram && !loading && !loadFailed && (
                  <SavedLoyaltyProgramCard
                    program={savedProgram}
                    editing={isEditingProgram}
                    saving={saving}
                    onEdit={handleEditProgram}
                    onCancel={handleCancelEdit}
                    formId="loyalty-program-form"
                  />
                )}
                {isEditingProgram && !loading && !loadFailed && <>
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
                        {savedProgram ? 'Editing configuration' : 'New configuration'}
                      </span>
                    </div>

                    <form id="loyalty-program-form" onSubmit={handleSavePoints} className="space-y-5 pt-5">
                      <div>
                        <label className="text-xs font-bold text-slate-700">Loyalty Program Public Title</label>
                        <input
                          type="text"
                          required
                          value={form.name}
                          onChange={setField('name')}
                          placeholder={isCafeMode ? t('e.g. Café Coffee & Rewards Club') : 'e.g. Business Rewards Club'}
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
                            ₹1,000 {isCafeMode ? t('café order') : 'reservation'} earns <strong>{earnPreview} points</strong>.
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

                      <div>
                        <label className="text-xs font-bold text-slate-700">Points per daily check-in</label>
                        <input type="number" min="0" step="1" value={form.visitBonusPoints ?? '0'} onChange={setField('visitBonusPoints')} className={inputClass} />
                      </div>
                      <div className="space-y-3">
                        <h3 className="text-sm font-bold">Membership tiers</h3>
                        {tiersList.length === 0 && <p className="text-xs text-slate-500">No membership tiers configured.</p>}
                        {tiersList.map((tier, index) => (
                          <div key={index} className="grid grid-cols-2 gap-3 rounded-xl border p-3">
                            <label className="text-xs">Tier name<input required value={tier.tier} onChange={(e) => setTiersList(tiersList.map((t, i) => i === index ? { ...t, tier: e.target.value } : t))} className={inputClass} /></label>
                            <label className="text-xs">Lifetime points required<input required type="number" min="0" step="1" value={tier.threshold} onChange={(e) => setTiersList(tiersList.map((t, i) => i === index ? { ...t, threshold: Number(e.target.value) } : t))} className={inputClass} /></label>
                            <label className="text-xs col-span-2">Perks<input value={tier.perks || ''} onChange={(e) => setTiersList(tiersList.map((t, i) => i === index ? { ...t, perks: e.target.value } : t))} className={inputClass} /></label>
                            <button type="button" onClick={() => setTiersList(tiersList.filter((_, i) => i !== index))} className="text-xs text-rose-700">Remove tier</button>
                          </div>
                        ))}
                        <button type="button" onClick={() => setTiersList([...tiersList, { tier: '', threshold: 0, multiplier: 1, perks: '' }])} className="text-xs font-bold text-teal-700">Add membership tier</button>
                      </div>
                      <div className="pt-3 flex items-center justify-between border-t border-slate-100">
                        <span className="text-[11px] text-slate-500 font-medium">
                          {isCafeMode
                            ? t('Changes apply immediately to Café POS counter & QR table bills.')
                            : 'Saved rules are used by customer loyalty and billing.'}
                        </span>
                        <button
                          type="submit"
                          disabled={saving || loading || loadFailed}
                          className="inline-flex items-center gap-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-black px-5 py-2.5 text-xs shadow-md transition-all active:scale-95 disabled:opacity-50"
                        >
                          <Save className="h-4 w-4" />
                          <span>{saving ? 'Saving...' : savedProgram ? 'Save Changes' : 'Save Configuration'}</span>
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
                              : 'Digital Visit Stamp Card (Frequent Guest Reward)'}
                          </h3>
                          <p className="text-xs text-slate-500">
                            {isCafeMode
                              ? 'Reward repeat coffee & dining visits with automated digital stamps.'
                              : 'Reward repeat visits with digital stamps.'}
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
                          {isCafeMode ? 'Stamps Required for Free Coffee / Perk' : 'Stamps Required for Reward'}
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
                    <div className="rounded-2xl bg-linear-to-br from-slate-900 to-indigo-950 p-5 text-white flex items-center justify-between gap-4">
                      <div className="space-y-1">
                        <span className="text-[10px] font-black text-amber-400 uppercase tracking-widest block">Stamp Card Preview</span>
                        <span className="text-xs font-bold">
                          Collect {stampConfig.stampsRequired} {isCafeMode ? 'coffee' : 'visit'} stamps → {stampConfig.reward}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {Array.from({ length: Math.min(stampConfig.stampsRequired, 6) }).map((_, i) => (
                          <div
                            key={i}
                            className={`w-7 h-7 rounded-full flex items-center justify-center border text-[11px] font-bold ${i < 2 ? 'border-amber-400 bg-amber-400/20 text-amber-300' : 'border-white/20 bg-white/5 text-white/40'
                              }`}
                          >
                            {i < 2 ? '✓' : i + 1}
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex justify-end pt-1">
                      <button
                        type="submit"
                        form="loyalty-program-form"
                        disabled={saving || loading || loadFailed}
                        className="inline-flex items-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-500 disabled:opacity-50 px-4 py-2 text-xs font-black text-white shadow-xs transition-all active:scale-95"
                      >
                        <Save className="h-3.5 w-3.5" />
                        <span>{saving ? 'Saving…' : savedProgram ? 'Save Changes' : 'Save Configuration'}</span>
                      </button>
                    </div>
                  </div>
                </>}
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
                      <span>{isCafeMode ? t('Guest Café Bill Total') : 'Example Bill Total'}</span>
                      <strong className="text-slate-900">{isCafeMode ? '₹500' : '₹5,000'}</strong>
                    </div>
                    <div className="flex items-center justify-between p-3 rounded-xl bg-white border border-amber-100">
                      <span>Points Awarded ({form.pointsPer100} / ₹100)</span>
                      <strong className="text-amber-700 font-bold">
                        +{Math.floor(((isCafeMode ? 500 : 5000) * Number(form.pointsPer100 || 0)) / 100)} Points
                      </strong>
                    </div>
                    <div className="flex items-center justify-between p-3 rounded-xl bg-white border border-amber-100">
                      <span>{isCafeMode ? 'Next Visit Redemption Value' : 'Next Visit Redemption Value'}</span>
                      <strong className="text-emerald-700 font-bold">
                        ₹{Math.floor(((isCafeMode ? 500 : 5000) * Number(form.pointsPer100 || 0)) / 100) * Number(form.redemptionValue || 1)} OFF
                      </strong>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed font-medium">
                    {isCafeMode
                      ? t('Drives repeat café visits: guests come back regularly to redeem their earned coffee points on beverages, snacks, and combos.')
                      : 'Example calculation using the earn rate and redemption value entered in this form.'}
                  </p>
                </div>

                {/* Direct Loyalty Subsections Shortcuts */}
                <div className="rounded-3xl border border-slate-200 bg-white p-5 space-y-3">
                  <h3 className="text-xs font-black uppercase text-slate-900 tracking-wider">Loyalty Subsections</h3>
                  <div className="space-y-2">
                    <Link
                      to={memberPath}
                      className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 border border-slate-100 transition-colors text-xs font-bold text-slate-800"
                    >
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4 text-indigo-500" />
                        <span>VIP Members & Points Ledger</span>
                      </div>
                      <ChevronRight className="h-4 w-4 text-slate-400" />
                    </Link>

                    <Link
                      to={`${basePath}/rewards`}
                      className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 border border-slate-100 transition-colors text-xs font-bold text-slate-800"
                    >
                      <div className="flex items-center gap-2">
                        <Gift className="h-4 w-4 text-amber-500" />
                        <span>Rewards Catalogue & Perks ({rewardsList.length})</span>
                      </div>
                      <ChevronRight className="h-4 w-4 text-slate-400" />
                    </Link>

                    <Link
                      to={`${basePath}/coupons`}
                      className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 border border-slate-100 transition-colors text-xs font-bold text-slate-800"
                    >
                      <div className="flex items-center gap-2">
                        <Ticket className="h-4 w-4 text-teal-500" />
                        <span>Offers & Promo Codes ({couponsList.length})</span>
                      </div>
                      <ChevronRight className="h-4 w-4 text-slate-400" />
                    </Link>

                    <Link
                      to={`${basePath}/checkins`}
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
                  {isCafeMode ? t('Café Rewards & Perks Catalogue') : 'Business Rewards & Perks Catalogue'}
                </h2>
                <p className="text-xs text-slate-500">
                  {isCafeMode
                    ? 'Allow guests to redeem points for free coffee, bakery items, desserts, and combo upgrades.'
                    : 'Create redeemable rewards for your customers.'}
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
              {rewardsList.length === 0 && <p className="text-sm text-slate-500">No rewards published. Add a perk to make it available in the customer app.</p>}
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
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span>Customer coupon usage refreshes automatically every 10 seconds.</span>
              <button type="button" onClick={() => setCouponActivityReload((k) => k + 1)} className="font-bold text-teal-700">Refresh usage</button>
            </div>
            {couponActivityError && <p role="alert" className="text-sm text-rose-700">{couponActivityError}</p>}
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-black text-slate-900">Promotional Discounts & Promo Codes</h2>
                <p className="text-xs text-slate-500">
                  {isCafeMode
                    ? t('Active promo codes applied at Café POS counter billing or QR table orders.')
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
              {couponsList.length === 0 && <p className="text-sm text-slate-500">No promo codes published.</p>}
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
                  <button type="button" onClick={() => handleToggleCoupon(coupon.id)} className="text-xs font-bold text-teal-700">{coupon.status === 'PAUSED' ? 'Resume promo code' : 'Pause promo code'}</button>
                  <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center text-[11px] text-slate-500">
                    <div>Saved by customers<strong className="mt-1 block text-sm text-slate-900">{couponActivity ? couponActivity[coupon.code]?.claimedCount ?? 0 : '—'}</strong></div>
                    <div>Applied to orders<strong className="mt-1 block text-sm text-slate-900">{couponActivity ? couponActivity[coupon.code]?.appliedCount ?? 0 : '—'}</strong></div>
                    <div>Paid orders<strong className="mt-1 block text-sm text-slate-900">{couponActivity ? couponActivity[coupon.code]?.paidCount ?? 0 : '—'}</strong></div>
                  </div>
                  {couponActivity?.[coupon.code]?.recentOrders?.length > 0 && <details className="text-xs text-slate-600"><summary className="cursor-pointer font-bold">Recent customer applications</summary><ul className="mt-2 space-y-2">{couponActivity[coupon.code].recentOrders.map((order) => <li key={order.orderId} className="flex flex-wrap justify-between gap-1"><span>{order.orderNumber || order.orderId.slice(-8)} · {order.status}</span><span>₹{Number(order.discount).toFixed(2)} off</span></li>)}</ul></details>}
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
                  {isCafeMode ? t('Café Counter & Table QR Standee Poster') : 'Branch QR Standee Poster'}
                </h2>
                <p className="text-xs text-slate-500">
                  {isCafeMode
                    ? t('Place this standee at your café billing counter and dining tables. Guests scan with any camera app to join your loyalty club and earn coffee points.')
                    : 'Customers scan the branch check-in QR in the HeyLane app. Points follow your saved program settings.'}
                </p>
              </div>

              <div className="space-y-2 print:hidden">
                <label className="text-xs font-bold">Branch
                  <select value={branchId} disabled={qrLoading} onChange={(e) => { setBranchId(e.target.value); setQrImage(''); }} className={inputClass}>
                    {!branches.length && <option value="">No active branches</option>}
                    {branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
                  </select>
                </label>
                <button type="button" disabled={!branchId || qrLoading} onClick={generateQr} className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white disabled:opacity-50">{qrLoading ? 'Generating...' : 'Generate Check-in QR'}</button>
                {qrError && <p role="alert" className="text-xs text-rose-700">{qrError}</p>}
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={!qrImage}
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold px-5 py-2.5 text-xs shadow-md transition-all active:scale-95"
                >
                  <Printer className="h-4 w-4 text-amber-400" />
                  <span>Print Counter Standee</span>
                </button>
                <Link
                  to={memberPath}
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
                  <li>Use a configured branch check-in QR code for customer visits</li>
                  <li>Customer rewards appear after they are saved in this panel</li>
                </ul>
              </div>
            </div>

            {/* Standee Mockup Container */}
            <div className="rounded-3xl border-2 border-slate-900 bg-linear-to-b from-slate-900 via-slate-900 to-indigo-950 p-8 text-white text-center space-y-6 shadow-2xl max-w-sm mx-auto">
              <div className="space-y-1">
                <span className="rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/30 px-3 py-1 text-[10px] font-black tracking-widest uppercase">
                  {isCafeMode ? t('Café Rewards Club') : 'Business Rewards Club'}
                </span>
                <h3 className="text-xl font-black text-white pt-2">{form.name}</h3>
                <p className="text-xs">{branches.find((b) => b.id === branchId)?.name}</p>
                <p className="text-xs text-slate-300 font-medium">
                  {'Your business loyalty program'}
                </p>
              </div>

              <div className="p-4 bg-white rounded-3xl mx-auto w-52 h-52 flex flex-col items-center justify-center shadow-lg">
                <>{qrImage ? <img src={qrImage} alt="Branch loyalty check-in QR code" className="h-44 w-44" /> : <p className="text-xs text-slate-600">Select a branch and generate its check-in QR code.</p>}</>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold text-amber-300">Point Camera to Scan</p>
                <p className="text-[10px] text-slate-400">
                  {isCafeMode
                    ? 'View your available rewards in the HeyLane app.'
                    : 'View your available rewards in the HeyLane app.'}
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
                    placeholder={
                      isCafeMode
                        ? isHybridDining
                          ? 'e.g. Free Cappuccino, Starter or Chocolate Brownie'
                          : 'e.g. Free Cappuccino or Chocolate Brownie'
                        : 'e.g. Free Welcome Cocktail at Rooftop Bar'
                    }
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
                          {isHybridDining && <option value="Food & Main Course">Food &amp; Main Course</option>}
                          {isHybridDining && <option value="Starters & Appetizers">Starters &amp; Appetizers</option>}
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
                    placeholder={isCafeMode ? t('Details and eligible café menu items...') : 'Details and eligible room categories...'}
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
      </fieldset>
    </div>
  );
}
