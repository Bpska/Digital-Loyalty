import React, { useState, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Award,
  Crown,
  Gift,
  Ticket,
  QrCode,
  Users,
  Search,
  Plus,
  CheckCircle2,
  AlertCircle,
  Copy,
  Printer,
  Sparkles,
  Save,
  Trash2,
  Sliders,
  History,
  TrendingUp,
  Percent,
  IndianRupee,
  Calendar,
  X,
  Phone,
  ArrowRight,
  ShieldCheck,
  Check
} from 'lucide-react';
import { salonLoyaltyService } from '../services/salonLoyaltyService';

export default function SalonLoyaltyPage() {
  const location = useLocation();
  const navigate = useNavigate();

  // Resolve active tab from URL path
  const getTabFromPath = () => {
    const p = location.pathname;
    if (p.includes('/members')) return 'members';
    if (p.includes('/coupons')) return 'coupons';
    if (p.includes('/qr')) return 'qr';
    return 'rules';
  };

  const [activeTab, setActiveTab] = useState(getTabFromPath);

  useEffect(() => {
    setActiveTab(getTabFromPath());
  }, [location.pathname]);

  const switchTab = (tab) => {
    setActiveTab(tab);
    if (tab === 'rules') navigate('/salon/loyalty/rules');
    else if (tab === 'members') navigate('/salon/loyalty/members');
    else if (tab === 'coupons') navigate('/salon/loyalty/coupons');
    else if (tab === 'qr') navigate('/salon/loyalty/qr');
  };

  // State
  const [settings, setSettings] = useState(() => salonLoyaltyService.getSettings());
  const [tiers, setTiers] = useState(() => salonLoyaltyService.getTiers());
  const [members, setMembers] = useState(() => salonLoyaltyService.getMembers());
  const [coupons, setCoupons] = useState(() => salonLoyaltyService.getCoupons());
  const [transactions, setTransactions] = useState(() => salonLoyaltyService.getTransactions());
  const [stats, setStats] = useState(() => salonLoyaltyService.getLoyaltySummaryStats());

  // Toast
  const [toast, setToast] = useState(null);
  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  // Refresh helper
  const refreshAll = async () => {
    setMembers(salonLoyaltyService.getMembers());
    setCoupons(salonLoyaltyService.getCoupons());
    setTransactions(salonLoyaltyService.getTransactions());
    setStats(salonLoyaltyService.getLoyaltySummaryStats());

    try {
      const [liveMems, liveCps] = await Promise.all([
        salonLoyaltyService.fetchLiveMembers(),
        salonLoyaltyService.fetchLiveCoupons(),
      ]);
      if (liveMems && Array.isArray(liveMems)) setMembers(liveMems);
      if (liveCps && Array.isArray(liveCps)) setCoupons(liveCps);
      setStats(salonLoyaltyService.getLoyaltySummaryStats());
    } catch (_) {}
  };

  useEffect(() => {
    refreshAll();
  }, []);

  // -------------------------------------------------------------
  // TAB 1: RULES & SETTINGS
  // -------------------------------------------------------------
  const [rulesForm, setRulesForm] = useState(settings);
  const handleSaveRules = (e) => {
    e.preventDefault();
    const saved = salonLoyaltyService.saveSettings(rulesForm);
    setSettings(saved);
    showToast('Loyalty point rules saved successfully!');
  };

  // -------------------------------------------------------------
  // TAB 2: MEMBERS & POINTS LEDGER
  // -------------------------------------------------------------
  const [searchMember, setSearchMember] = useState('');
  const [tierFilter, setTierFilter] = useState('ALL');

  const filteredMembers = useMemo(() => {
    return members.filter((m) => {
      const matchSearch =
        m.customerName.toLowerCase().includes(searchMember.toLowerCase()) ||
        m.phone.includes(searchMember);
      const matchTier = tierFilter === 'ALL' || m.tierId === tierFilter;
      return matchSearch && matchTier;
    });
  }, [members, searchMember, tierFilter]);

  // Modal: Issue Points
  const [issueModalOpen, setIssueModalOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState(null);
  const [issuePointsAmount, setIssuePointsAmount] = useState('100');
  const [issueReason, setIssueReason] = useState('Service Visit Bonus');
  const [issueOrderSpend, setIssueOrderSpend] = useState('1000');

  const handleOpenIssueModal = (member = null) => {
    setSelectedMember(member);
    setIssuePointsAmount('100');
    setIssueReason('Service Visit Bonus');
    setIssueOrderSpend('1000');
    setIssueModalOpen(true);
  };

  const handleConfirmIssue = (e) => {
    e.preventDefault();
    try {
      salonLoyaltyService.issuePoints({
        memberId: selectedMember?.id,
        phone: selectedMember?.phone,
        points: parseInt(issuePointsAmount, 10),
        reason: issueReason,
        orderAmount: parseFloat(issueOrderSpend) || 0
      });
      showToast(`Successfully credited ${issuePointsAmount} VIP points!`);
      setIssueModalOpen(false);
      refreshAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  // Modal: Redeem Points
  const [redeemModalOpen, setRedeemModalOpen] = useState(false);
  const [redeemPointsAmount, setRedeemPointsAmount] = useState('');
  const [redeemOrderSpend, setRedeemOrderSpend] = useState('1500');

  const handleOpenRedeemModal = (member) => {
    setSelectedMember(member);
    setRedeemPointsAmount(String(Math.min(member.pointsBalance, 200)));
    setRedeemOrderSpend('1000');
    setRedeemModalOpen(true);
  };

  const handleConfirmRedeem = (e) => {
    e.preventDefault();
    try {
      const { discountAmount } = salonLoyaltyService.redeemPoints({
        memberId: selectedMember.id,
        points: parseInt(redeemPointsAmount, 10),
        orderAmount: parseFloat(redeemOrderSpend) || 0
      });
      showToast(`Redeemed ${redeemPointsAmount} pts! ₹${discountAmount.toFixed(0)} discount applied.`);
      setRedeemModalOpen(false);
      refreshAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  // Modal: Member History
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const memberHistory = useMemo(() => {
    if (!selectedMember) return [];
    return transactions.filter(
      (tx) => tx.memberId === selectedMember.id || tx.phone === selectedMember.phone
    );
  }, [transactions, selectedMember]);

  const handleOpenHistoryModal = (member) => {
    setSelectedMember(member);
    setHistoryModalOpen(true);
  };

  // Modal: Add Walk-in Member
  const [addMemberModalOpen, setAddMemberModalOpen] = useState(false);
  const [newMemberForm, setNewMemberForm] = useState({
    customerName: '',
    phone: '',
    email: '',
    pointsBalance: '50',
    totalSpend: '0'
  });

  const handleCreateMember = (e) => {
    e.preventDefault();
    if (!newMemberForm.customerName || !newMemberForm.phone) {
      showToast('Name and Phone are required.', 'error');
      return;
    }
    salonLoyaltyService.saveMember({
      ...newMemberForm,
      tier: 'Silver Classic',
      tierId: 'tier-silver'
    });
    showToast(`VIP Member ${newMemberForm.customerName} enrolled!`);
    setAddMemberModalOpen(false);
    setNewMemberForm({
      customerName: '',
      phone: '',
      email: '',
      pointsBalance: '50',
      totalSpend: '0'
    });
    refreshAll();
  };

  // -------------------------------------------------------------
  // TAB 3: OFFERS & COUPONS
  // -------------------------------------------------------------
  const [couponModalOpen, setCouponModalOpen] = useState(false);
  const [couponForm, setCouponForm] = useState({
    code: '',
    discountType: 'PERCENT',
    discountValue: '20',
    minSpend: '999',
    maxDiscount: '500',
    validTill: '2026-12-31',
    description: ''
  });
  const [copiedCode, setCopiedCode] = useState(null);

  const handleCopyCode = (code) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleCreateCoupon = (e) => {
    e.preventDefault();
    try {
      salonLoyaltyService.createCoupon(couponForm);
      showToast(`Promo coupon "${couponForm.code.toUpperCase()}" created!`);
      setCouponModalOpen(false);
      setCouponForm({
        code: '',
        discountType: 'PERCENT',
        discountValue: '20',
        minSpend: '999',
        maxDiscount: '500',
        validTill: '2026-12-31',
        description: ''
      });
      refreshAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleToggleCoupon = (id) => {
    salonLoyaltyService.toggleCouponStatus(id);
    refreshAll();
  };

  const handleDeleteCoupon = (id) => {
    if (window.confirm('Are you sure you want to delete this coupon?')) {
      salonLoyaltyService.deleteCoupon(id);
      showToast('Coupon deleted.');
      refreshAll();
    }
  };

  // -------------------------------------------------------------
  // TAB 4: QR POSTER
  // -------------------------------------------------------------
  const [salonName, setSalonName] = useState('Elite Glow Salon & Spa Lounge');
  const [posterTagline, setPosterTagline] = useState('Scan & Join VIP Club — Earn 10% Cashback on Every Visit!');

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 font-sans">
      {/* Toast Alert */}
      {toast && (
        <div
          className={`fixed top-4 right-4 z-50 flex items-center gap-2 px-4 py-3 rounded-xl shadow-lg border text-sm font-semibold transition-all ${
            toast.type === 'error'
              ? 'bg-rose-50 text-rose-800 border-rose-200'
              : 'bg-emerald-50 text-emerald-800 border-emerald-200'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-5 h-5 text-rose-600" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          )}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="relative overflow-hidden bg-gradient-to-r from-rose-900 via-pink-900 to-amber-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl">
        <div className="absolute -right-12 -top-12 w-64 h-64 bg-rose-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/30 border border-rose-400/40 text-rose-200 text-xs font-semibold backdrop-blur-sm">
              <Crown className="w-3.5 h-3.5 text-amber-300" />
              <span>5. Salon Loyalty & VIP Rewards System</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Salon VIP Loyalty Club
            </h1>
            <p className="text-sm text-rose-100/90 max-w-2xl leading-relaxed">
              Reward repeat salon guests with points on every haircut, facial & spa session. Configure VIP membership tiers, issue instant discount coupons, and print scannable walk-in check-in posters.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => handleOpenIssueModal(null)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-bold text-xs shadow-md transition-all active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>Issue Points</span>
            </button>
            <button
              onClick={() => setAddMemberModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-xs backdrop-blur-sm transition-all active:scale-95"
            >
              <Users className="w-4 h-4" />
              <span>Enroll Member</span>
            </button>
          </div>
        </div>

        {/* Top 4 Metrics Summary */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mt-6 pt-6 border-t border-white/10">
          <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-4">
            <div className="flex items-center gap-2 text-rose-200 text-xs font-medium mb-1">
              <Users className="w-4 h-4 text-rose-300" />
              <span>Enrolled VIP Members</span>
            </div>
            <p className="text-2xl font-black text-white">{stats.totalMembers}</p>
            <p className="text-[11px] text-rose-200/80 mt-1">
              {stats.platinumCount} Platinum • {stats.goldCount} Gold
            </p>
          </div>

          <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-4">
            <div className="flex items-center gap-2 text-amber-200 text-xs font-medium mb-1">
              <Award className="w-4 h-4 text-amber-300" />
              <span>Total Points Issued</span>
            </div>
            <p className="text-2xl font-black text-amber-300">
              {stats.totalPointsEarned.toLocaleString('en-IN')} <span className="text-xs font-normal text-amber-200">pts</span>
            </p>
            <p className="text-[11px] text-amber-200/80 mt-1">10 pts per ₹100 spent</p>
          </div>

          <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-4">
            <div className="flex items-center gap-2 text-emerald-200 text-xs font-medium mb-1">
              <Gift className="w-4 h-4 text-emerald-300" />
              <span>Points Redeemed (₹)</span>
            </div>
            <p className="text-2xl font-black text-emerald-300">
              ₹{(stats.totalPointsRedeemed * (settings.redemptionValue || 1)).toLocaleString('en-IN')}
            </p>
            <p className="text-[11px] text-emerald-200/80 mt-1">
              {stats.totalPointsRedeemed} pts redeemed
            </p>
          </div>

          <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-4">
            <div className="flex items-center gap-2 text-pink-200 text-xs font-medium mb-1">
              <Ticket className="w-4 h-4 text-pink-300" />
              <span>Active Promo Offers</span>
            </div>
            <p className="text-2xl font-black text-pink-200">{stats.totalActiveCoupons}</p>
            <p className="text-[11px] text-pink-200/80 mt-1">Hair spa & haircut promos</p>
          </div>
        </div>
      </div>

      {/* Modern Tabs Navigation Bar */}
      <div className="flex border-b border-slate-200 bg-white rounded-2xl p-1.5 shadow-xs overflow-x-auto">
        <button
          onClick={() => switchTab('rules')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            activeTab === 'rules'
              ? 'bg-rose-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Sliders className="w-4 h-4" />
          <span>1. Loyalty Rules & VIP Tiers</span>
        </button>

        <button
          onClick={() => switchTab('members')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            activeTab === 'members'
              ? 'bg-rose-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>2. Customer Members ({members.length})</span>
        </button>

        <button
          onClick={() => switchTab('coupons')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            activeTab === 'coupons'
              ? 'bg-rose-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Ticket className="w-4 h-4" />
          <span>3. Offers & Coupons ({coupons.length})</span>
        </button>

        <button
          onClick={() => switchTab('qr')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            activeTab === 'qr'
              ? 'bg-rose-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <QrCode className="w-4 h-4" />
          <span>4. Salon QR Check-in Poster</span>
        </button>
      </div>

      {/* ------------------------------------------------------- */}
      {/* TAB 1: RULES & VIP TIERS */}
      {/* ------------------------------------------------------- */}
      {activeTab === 'rules' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Rules Configuration Form */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-xs space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <Award className="w-5 h-5 text-rose-600" />
                  <span>Loyalty Program Parameters</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Customize point earning rates, cash redemption value, and bill limits.
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold border border-emerald-200">
                Active System
              </span>
            </div>

            <form onSubmit={handleSaveRules} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Loyalty Program Name
                </label>
                <input
                  type="text"
                  value={rulesForm.programName}
                  onChange={(e) => setRulesForm({ ...rulesForm, programName: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Points Earned per ₹100 Spent
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      min="1"
                      step="any"
                      value={rulesForm.pointsPer100}
                      onChange={(e) => setRulesForm({ ...rulesForm, pointsPer100: e.target.value })}
                      className="w-full pl-3.5 pr-12 py-2.5 rounded-xl border border-slate-300 font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                      required
                    />
                    <span className="absolute right-3.5 top-2.5 text-slate-400 font-semibold">pts</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">E.g., 10 pts per ₹100 = 10% points reward</p>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Redemption Value (1 Point = ₹)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-2.5 text-slate-400 font-bold">₹</span>
                    <input
                      type="number"
                      min="0.1"
                      step="any"
                      value={rulesForm.redemptionValue}
                      onChange={(e) => setRulesForm({ ...rulesForm, redemptionValue: e.target.value })}
                      className="w-full pl-8 pr-3.5 py-2.5 rounded-xl border border-slate-300 font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                      required
                    />
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">Direct rupee discount value per point</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Minimum Points to Redeem
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      min="10"
                      step="any"
                      value={rulesForm.minRedeemPoints}
                      onChange={(e) => setRulesForm({ ...rulesForm, minRedeemPoints: e.target.value })}
                      className="w-full pl-3.5 pr-12 py-2.5 rounded-xl border border-slate-300 font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                      required
                    />
                    <span className="absolute right-3.5 top-2.5 text-slate-400 font-semibold">pts</span>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Max Bill Discount Allowed (%)
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      min="5"
                      max="100"
                      step="any"
                      value={rulesForm.maxRedeemPercent}
                      onChange={(e) => setRulesForm({ ...rulesForm, maxRedeemPercent: e.target.value })}
                      className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-300 font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                      required
                    />
                    <span className="absolute right-3.5 top-2.5 text-slate-400 font-semibold">%</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Points Validity (Days)
                  </label>
                  <input
                    type="number"
                    min="30"
                    step="any"
                    value={rulesForm.pointsValidityDays}
                    onChange={(e) => setRulesForm({ ...rulesForm, pointsValidityDays: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                    required
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Welcome Bonus on First Sign-up
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={rulesForm.welcomeBonusPoints}
                      onChange={(e) => setRulesForm({ ...rulesForm, welcomeBonusPoints: e.target.value })}
                      className="w-full pl-3.5 pr-12 py-2.5 rounded-xl border border-slate-300 font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                    />
                    <span className="absolute right-3.5 top-2.5 text-slate-400 font-semibold">pts</span>
                  </div>
                </div>
              </div>

              <div className="pt-3">
                <button
                  type="submit"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md transition-all active:scale-95"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Loyalty Rules</span>
                </button>
              </div>
            </form>
          </div>

          {/* VIP Tiers Matrix Card */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs">
              <div className="flex items-center gap-2 pb-4 border-b border-slate-100">
                <Crown className="w-5 h-5 text-amber-500" />
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">VIP Membership Tiers</h3>
                  <p className="text-[11px] text-slate-500">Tier multipliers automatically upgrade based on points</p>
                </div>
              </div>

              <div className="mt-4 space-y-3">
                {tiers.map((tier) => (
                  <div
                    key={tier.id}
                    className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:shadow-md transition-all"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-3 h-3 rounded-full bg-gradient-to-r ${tier.gradient}`}
                        />
                        <h4 className="font-extrabold text-slate-900 text-xs">{tier.name}</h4>
                      </div>
                      <span className="px-2 py-0.5 rounded-lg text-[10px] font-black bg-rose-50 text-rose-700 border border-rose-200">
                        {tier.multiplier}x Points
                      </span>
                    </div>

                    <div className="mt-2 text-[11px] text-slate-600 font-medium">
                      <span className="font-bold text-slate-900">Qualifying threshold:</span>{' '}
                      {tier.minPoints.toLocaleString('en-IN')} lifetime points
                    </div>

                    <p className="mt-2 text-[11px] text-slate-500 bg-white p-2.5 rounded-xl border border-slate-100 leading-relaxed">
                      🎁 <span className="font-semibold text-slate-700">Perks:</span> {tier.perks}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick Tips */}
            <div className="bg-gradient-to-br from-rose-50 to-pink-50 rounded-2xl p-4 border border-rose-100 text-xs text-rose-900">
              <div className="flex items-center gap-2 font-bold mb-1">
                <Sparkles className="w-4 h-4 text-rose-600" />
                <span>Salon Loyalty Tip</span>
              </div>
              <p className="text-[11px] text-rose-700 leading-relaxed">
                Salons that reward 10% points on grooming & spa packages see a <strong>42% higher re-booking frequency</strong>. Clients love redeeming points for free blowdries and beard trimming!
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------- */}
      {/* TAB 2: MEMBERS DIRECTORY & POINTS LEDGER */}
      {/* ------------------------------------------------------- */}
      {activeTab === 'members' && (
        <div className="space-y-4">
          {/* Controls Bar */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-1 items-center gap-2.5">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search customer name or phone..."
                  value={searchMember}
                  onChange={(e) => setSearchMember(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                />
              </div>

              {/* Tier Filter */}
              <select
                value={tierFilter}
                onChange={(e) => setTierFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/20"
              >
                <option value="ALL">All Tiers ({members.length})</option>
                <option value="tier-silver">Silver Classic</option>
                <option value="tier-gold">Gold Glamour</option>
                <option value="tier-platinum">Platinum Royalty</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setAddMemberModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-xs transition-all active:scale-95"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Enroll New Member</span>
              </button>
            </div>
          </div>

          {/* Members Table */}
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
                    <th className="py-3.5 px-4">Customer Details</th>
                    <th className="py-3.5 px-4">VIP Tier</th>
                    <th className="py-3.5 px-4">Available Points</th>
                    <th className="py-3.5 px-4">Total Visits</th>
                    <th className="py-3.5 px-4">Lifetime Spend</th>
                    <th className="py-3.5 px-4">Last Visit</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredMembers.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="py-12 text-center text-slate-400">
                        <Users className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                        <p className="font-semibold text-slate-600">No members found</p>
                        <p className="text-[11px] mt-0.5">Try a different search term or tier filter.</p>
                      </td>
                    </tr>
                  ) : (
                    filteredMembers.map((member) => (
                      <tr key={member.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-rose-500 to-pink-600 flex items-center justify-center text-white font-extrabold text-xs shadow-xs">
                              {member.customerName.charAt(0)}
                            </div>
                            <div>
                              <p className="font-extrabold text-slate-900">{member.customerName}</p>
                              <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-medium mt-0.5">
                                <Phone className="w-3 h-3 text-slate-400" />
                                <span>{member.phone}</span>
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black border ${
                              member.tierId === 'tier-platinum'
                                ? 'bg-purple-50 text-purple-700 border-purple-200'
                                : member.tierId === 'tier-gold'
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : 'bg-slate-100 text-slate-700 border-slate-200'
                            }`}
                          >
                            <Crown className="w-3 h-3" />
                            {member.tier}
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="font-mono">
                            <span className="font-black text-sm text-amber-600">
                              {member.pointsBalance.toLocaleString('en-IN')}
                            </span>
                            <span className="text-[11px] text-slate-400 font-bold ml-1">pts</span>
                          </div>
                          <p className="text-[10px] text-slate-400 mt-0.5">
                            ₹{(member.pointsBalance * (settings.redemptionValue || 1)).toFixed(0)} discount value
                          </p>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="font-bold text-slate-800">{member.totalVisits}</span>
                          <span className="text-[10px] text-slate-400 ml-1">visits</span>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="font-mono font-bold text-slate-900">
                            ₹{member.totalSpend.toLocaleString('en-IN')}
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="text-slate-600 font-medium text-[11px]">
                            {member.lastVisitDate}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              onClick={() => handleOpenIssueModal(member)}
                              className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold text-[11px] border border-amber-200 transition-all active:scale-95"
                              title="Award points"
                            >
                              + Issue
                            </button>
                            <button
                              onClick={() => handleOpenRedeemModal(member)}
                              disabled={member.pointsBalance < (settings.minRedeemPoints || 100)}
                              className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 disabled:opacity-40 disabled:hover:bg-emerald-50 text-emerald-800 font-bold text-[11px] border border-emerald-200 transition-all active:scale-95"
                              title="Redeem points"
                            >
                              Redeem
                            </button>
                            <button
                              onClick={() => handleOpenHistoryModal(member)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-all"
                              title="View points history"
                            >
                              <History className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------- */}
      {/* TAB 3: OFFERS & COUPONS */}
      {/* ------------------------------------------------------- */}
      {activeTab === 'coupons' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex items-center justify-between">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <Ticket className="w-4 h-4 text-rose-600" />
                <span>Salon Promo Vouchers & Discount Coupons</span>
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Create promotional discount codes for haircut, spa, and beauty packages.
              </p>
            </div>
            <button
              onClick={() => setCouponModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-xs transition-all active:scale-95"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Coupon</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {coupons.map((coupon) => (
              <div
                key={coupon.id}
                className={`relative rounded-3xl border p-5 shadow-xs transition-all ${
                  coupon.status === 'ACTIVE'
                    ? 'bg-white border-slate-200/90 hover:shadow-md'
                    : 'bg-slate-50/80 border-slate-200 opacity-60'
                }`}
              >
                {/* Status Badge */}
                <div className="flex items-center justify-between mb-3">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border ${
                      coupon.status === 'ACTIVE'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-slate-100 text-slate-600 border-slate-200'
                    }`}
                  >
                    {coupon.status === 'ACTIVE' ? 'Active Offer' : 'Paused'}
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleToggleCoupon(coupon.id)}
                      className="px-2 py-0.5 rounded-lg text-[10px] font-bold text-slate-600 hover:bg-slate-100 border border-slate-200"
                    >
                      {coupon.status === 'ACTIVE' ? 'Pause' : 'Activate'}
                    </button>
                    <button
                      onClick={() => handleDeleteCoupon(coupon.id)}
                      className="p-1 rounded-lg text-rose-500 hover:bg-rose-50 transition-colors"
                      title="Delete coupon"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Coupon Code Block */}
                <div className="bg-rose-50/60 border border-dashed border-rose-300 rounded-2xl p-3 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-rose-500 tracking-wider">
                      Promo Code
                    </span>
                    <p className="font-mono font-black text-rose-900 text-base tracking-wide">
                      {coupon.code}
                    </p>
                  </div>
                  <button
                    onClick={() => handleCopyCode(coupon.code)}
                    className="p-2 rounded-xl bg-white shadow-xs border border-rose-200 text-rose-700 hover:bg-rose-100 transition-all active:scale-90"
                    title="Copy code"
                  >
                    {copiedCode === coupon.code ? (
                      <Check className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>

                {/* Discount value & rules */}
                <div className="mt-3.5 space-y-1.5 text-xs">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-xl font-black text-slate-900">
                      {coupon.discountType === 'PERCENT'
                        ? `${coupon.discountValue}% OFF`
                        : `₹${coupon.discountValue} OFF`}
                    </span>
                    <span className="text-[11px] text-slate-500 font-medium">
                      (Min Spend: ₹{coupon.minSpend})
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-600 leading-relaxed font-medium">
                    {coupon.description}
                  </p>
                </div>

                {/* Footer with expiry and usage */}
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                  <div className="flex items-center gap-1 font-medium">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>Valid till: {coupon.validTill}</span>
                  </div>
                  <span className="font-bold text-slate-700">{coupon.usedCount} used</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ------------------------------------------------------- */}
      {/* TAB 4: SALON QR CHECK-IN POSTER */}
      {/* ------------------------------------------------------- */}
      {activeTab === 'qr' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Customizer Panel */}
          <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs space-y-4">
            <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <QrCode className="w-4 h-4 text-rose-600" />
              <span>In-Store QR Poster Customizer</span>
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              Place this printable poster on your salon counter, reception desk, or mirrors. Walk-in customers scan with their phone camera to check their points or join the VIP club!
            </p>

            <div className="space-y-3 pt-2 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Salon Display Name</label>
                <input
                  type="text"
                  value={salonName}
                  onChange={(e) => setSalonName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Promotional Punchline</label>
                <textarea
                  rows="2"
                  value={posterTagline}
                  onChange={(e) => setPosterTagline(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                />
              </div>

              <div className="pt-2 flex flex-col gap-2">
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md transition-all active:scale-95"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print In-Store Poster (A4 / Counter)</span>
                </button>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(`${window.location.origin}/salon/book`);
                    showToast('Customer booking & loyalty link copied!');
                  }}
                  className="inline-flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition-all active:scale-95"
                >
                  <Copy className="w-4 h-4" />
                  <span>Copy Digital QR Link</span>
                </button>
              </div>
            </div>
          </div>

          {/* Printable Preview Card */}
          <div className="lg:col-span-7 flex justify-center">
            <div
              id="salon-poster-printable"
              className="w-full max-w-md bg-gradient-to-b from-rose-950 via-slate-900 to-rose-950 text-white rounded-3xl p-8 border-4 border-amber-400/80 shadow-2xl text-center space-y-6 relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-48 h-48 bg-rose-500/20 rounded-full blur-3xl" />
              <div className="absolute bottom-0 left-0 w-48 h-48 bg-amber-500/20 rounded-full blur-3xl" />

              {/* Poster Header */}
              <div className="relative z-10 space-y-2">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-400/50 text-amber-300 text-xs font-bold">
                  <Crown className="w-3.5 h-3.5" />
                  <span>VIP MEMBER CLUB</span>
                </div>
                <h3 className="text-2xl font-black tracking-tight text-white">{salonName}</h3>
                <p className="text-xs text-rose-200 font-medium max-w-xs mx-auto leading-relaxed">
                  {posterTagline}
                </p>
              </div>

              {/* QR Code Graphic Box */}
              <div className="relative z-10 bg-white p-6 rounded-3xl shadow-xl inline-block mx-auto border-4 border-amber-300">
                <div className="w-48 h-48 bg-slate-50 flex flex-col items-center justify-center rounded-2xl border border-slate-200 relative">
                  {/* Stylized QR SVG */}
                  <svg className="w-40 h-40 text-slate-900" viewBox="0 0 100 100" fill="currentColor">
                    <rect x="10" y="10" width="24" height="24" rx="3" fill="#1e293b" />
                    <rect x="14" y="14" width="16" height="16" fill="#fff" />
                    <rect x="18" y="18" width="8" height="8" fill="#e11d48" />

                    <rect x="66" y="10" width="24" height="24" rx="3" fill="#1e293b" />
                    <rect x="70" y="14" width="16" height="16" fill="#fff" />
                    <rect x="74" y="18" width="8" height="8" fill="#e11d48" />

                    <rect x="10" y="66" width="24" height="24" rx="3" fill="#1e293b" />
                    <rect x="14" y="70" width="16" height="16" fill="#fff" />
                    <rect x="18" y="74" width="8" height="8" fill="#e11d48" />

                    {/* QR grid points */}
                    <rect x="42" y="14" width="6" height="6" fill="#1e293b" />
                    <rect x="52" y="14" width="6" height="6" fill="#1e293b" />
                    <rect x="42" y="24" width="6" height="6" fill="#1e293b" />
                    <rect x="48" y="34" width="6" height="6" fill="#1e293b" />
                    <rect x="38" y="44" width="6" height="6" fill="#e11d48" />
                    <rect x="48" y="48" width="6" height="6" fill="#1e293b" />
                    <rect x="58" y="44" width="6" height="6" fill="#1e293b" />
                    <rect x="42" y="58" width="6" height="6" fill="#1e293b" />
                    <rect x="52" y="68" width="6" height="6" fill="#e11d48" />
                    <rect x="66" y="44" width="6" height="6" fill="#1e293b" />
                    <rect x="76" y="54" width="6" height="6" fill="#1e293b" />
                    <rect x="66" y="68" width="6" height="6" fill="#1e293b" />
                    <rect x="80" y="78" width="6" height="6" fill="#1e293b" />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <span className="w-8 h-8 rounded-full bg-rose-600 text-white flex items-center justify-center shadow-lg border-2 border-white">
                      <Sparkles className="w-4 h-4 text-amber-300" />
                    </span>
                  </div>
                </div>
                <p className="text-[11px] font-black text-slate-800 mt-2 uppercase tracking-wider">
                  Scan with Camera or GPay / Paytm
                </p>
              </div>

              {/* 3 Step Instruction */}
              <div className="relative z-10 grid grid-cols-3 gap-2 pt-2 text-[10px] text-rose-100">
                <div className="bg-white/10 p-2 rounded-xl backdrop-blur-xs">
                  <span className="font-black text-amber-300 block text-xs mb-0.5">1. Scan</span>
                  Point mobile camera at QR
                </div>
                <div className="bg-white/10 p-2 rounded-xl backdrop-blur-xs">
                  <span className="font-black text-amber-300 block text-xs mb-0.5">2. Check-in</span>
                  Enter mobile number
                </div>
                <div className="bg-white/10 p-2 rounded-xl backdrop-blur-xs">
                  <span className="font-black text-amber-300 block text-xs mb-0.5">3. Earn</span>
                  Get points & instant perks
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================= */}
      {/* MODAL: ISSUE POINTS */}
      {/* ======================================================= */}
      {issueModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
                  <Award className="w-4 h-4" />
                </div>
                <h3 className="font-extrabold text-slate-900 text-sm">Issue Loyalty Points</h3>
              </div>
              <button
                onClick={() => setIssueModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmIssue} className="space-y-3.5 text-xs">
              {selectedMember ? (
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                  <div>
                    <p className="font-bold text-slate-900">{selectedMember.customerName}</p>
                    <p className="text-[11px] text-slate-500">{selectedMember.phone}</p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                    {selectedMember.tier}
                  </span>
                </div>
              ) : (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Select Member from Directory
                  </label>
                  <select
                    onChange={(e) => {
                      const m = members.find((x) => x.id === e.target.value);
                      setSelectedMember(m || null);
                    }}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                    required
                  >
                    <option value="">-- Choose Member --</option>
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.customerName} ({m.phone}) - {m.pointsBalance} pts
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Points to Credit <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  min="1"
                  step="any"
                  value={issuePointsAmount}
                  onChange={(e) => setIssuePointsAmount(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-mono font-bold text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Service / Bill Spend (₹)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-slate-400 font-bold">₹</span>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={issueOrderSpend}
                    onChange={(e) => setIssueOrderSpend(e.target.value)}
                    className="w-full pl-7 pr-3 py-2 rounded-xl border border-slate-300 font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Credit Reason / Note</label>
                <input
                  type="text"
                  value={issueReason}
                  onChange={(e) => setIssueReason(e.target.value)}
                  placeholder="E.g., Haircut appointment bonus"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIssueModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 font-bold hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!selectedMember}
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white font-bold shadow-md transition-all active:scale-95"
                >
                  Confirm Credit Points
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================= */}
      {/* MODAL: REDEEM POINTS */}
      {/* ======================================================= */}
      {redeemModalOpen && selectedMember && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                  <Gift className="w-4 h-4" />
                </div>
                <h3 className="font-extrabold text-slate-900 text-sm">Redeem Points on Bill</h3>
              </div>
              <button
                onClick={() => setRedeemModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmRedeem} className="space-y-3.5 text-xs">
              <div className="p-3 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex items-center justify-between">
                <div>
                  <p className="font-bold text-slate-900">{selectedMember.customerName}</p>
                  <p className="text-[11px] text-slate-500">{selectedMember.phone}</p>
                </div>
                <div className="text-right">
                  <span className="font-mono font-black text-emerald-700 text-sm">
                    {selectedMember.pointsBalance}
                  </span>
                  <span className="text-[10px] text-emerald-600 font-bold ml-1">pts available</span>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Points to Redeem <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  min="1"
                  max={selectedMember.pointsBalance}
                  step="any"
                  value={redeemPointsAmount}
                  onChange={(e) => setRedeemPointsAmount(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-mono font-bold text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  required
                />
                <p className="text-[11px] text-emerald-700 font-bold mt-1">
                  = ₹{(parseInt(redeemPointsAmount || 0, 10) * (settings.redemptionValue || 1)).toFixed(0)} discount on checkout
                </p>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRedeemModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 font-bold hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-md transition-all active:scale-95"
                >
                  Apply Points Discount
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================= */}
      {/* MODAL: POINTS HISTORY LEDGER */}
      {/* ======================================================= */}
      {historyModalOpen && selectedMember && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-extrabold text-slate-900 text-sm">
                  {selectedMember.customerName}’s Points Ledger
                </h3>
                <p className="text-[11px] text-slate-500">
                  {selectedMember.phone} • {selectedMember.pointsBalance} Available Points
                </p>
              </div>
              <button
                onClick={() => setHistoryModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto flex-1 space-y-2 text-xs pr-1">
              {memberHistory.length === 0 ? (
                <div className="py-8 text-center text-slate-400">
                  No transaction history recorded for this member yet.
                </div>
              ) : (
                memberHistory.map((tx) => (
                  <div
                    key={tx.id}
                    className="p-3 rounded-2xl border border-slate-100 bg-slate-50 flex items-center justify-between"
                  >
                    <div>
                      <p className="font-bold text-slate-900">{tx.description}</p>
                      <div className="flex items-center gap-2 text-[10px] text-slate-500 mt-0.5">
                        <span>{tx.date}</span>
                        {tx.bookingNumber && <span>• {tx.bookingNumber}</span>}
                      </div>
                    </div>
                    <div className="text-right">
                      <span
                        className={`font-mono font-black text-sm ${
                          tx.points > 0 ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {tx.points > 0 ? `+${tx.points}` : tx.points} pts
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="pt-2 border-t border-slate-100 text-right">
              <button
                onClick={() => setHistoryModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold text-slate-800 text-xs"
              >
                Close Ledger
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================= */}
      {/* MODAL: ENROLL NEW MEMBER */}
      {/* ======================================================= */}
      {addMemberModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold">
                  <Users className="w-4 h-4" />
                </div>
                <h3 className="font-extrabold text-slate-900 text-sm">Enroll New VIP Member</h3>
              </div>
              <button
                onClick={() => setAddMemberModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateMember} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Customer Full Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="E.g., Priya Verma"
                  value={newMemberForm.customerName}
                  onChange={(e) =>
                    setNewMemberForm({ ...newMemberForm, customerName: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Phone Number <span className="text-rose-500">*</span>
                </label>
                <input
                  type="tel"
                  placeholder="10-digit mobile number"
                  value={newMemberForm.phone}
                  onChange={(e) => setNewMemberForm({ ...newMemberForm, phone: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Email (Optional)</label>
                <input
                  type="email"
                  placeholder="customer@example.com"
                  value={newMemberForm.email}
                  onChange={(e) => setNewMemberForm({ ...newMemberForm, email: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Initial Welcome Bonus Points
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={newMemberForm.pointsBalance}
                  onChange={(e) =>
                    setNewMemberForm({ ...newMemberForm, pointsBalance: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAddMemberModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 font-bold hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold shadow-md transition-all active:scale-95"
                >
                  Enroll Member
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================= */}
      {/* MODAL: CREATE COUPON */}
      {/* ======================================================= */}
      {couponModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold">
                  <Ticket className="w-4 h-4" />
                </div>
                <h3 className="font-extrabold text-slate-900 text-sm">Create Salon Promo Coupon</h3>
              </div>
              <button
                onClick={() => setCouponModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateCoupon} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Coupon Code <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="E.g. SPA500, GLAMOUR20"
                  value={couponForm.code}
                  onChange={(e) =>
                    setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })
                  }
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-mono font-black text-rose-900 uppercase focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Discount Type</label>
                  <select
                    value={couponForm.discountType}
                    onChange={(e) =>
                      setCouponForm({ ...couponForm, discountType: e.target.value })
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                  >
                    <option value="PERCENT">Percentage (%)</option>
                    <option value="FIXED">Flat Rupee (₹)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Discount Value <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    value={couponForm.discountValue}
                    onChange={(e) =>
                      setCouponForm({ ...couponForm, discountValue: e.target.value })
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Min Spend (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={couponForm.minSpend}
                    onChange={(e) => setCouponForm({ ...couponForm, minSpend: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Expiry Date</label>
                  <input
                    type="date"
                    value={couponForm.validTill}
                    onChange={(e) => setCouponForm({ ...couponForm, validTill: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Description / Notes</label>
                <input
                  type="text"
                  placeholder="E.g., 20% off on all spa treatments above ₹999"
                  value={couponForm.description}
                  onChange={(e) =>
                    setCouponForm({ ...couponForm, description: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCouponModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 font-bold hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold shadow-md transition-all active:scale-95"
                >
                  Create Coupon
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

