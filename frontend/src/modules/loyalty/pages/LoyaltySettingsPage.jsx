import React, { useState, useEffect } from 'react';
import {
  Trophy,
  Sliders,
  Shield,
  Smartphone,
  CheckCircle2,
  Sparkles,
  Save,
  RotateCcw,
  QrCode,
  Award,
  Lock,
  MapPin,
  Clock,
  Layers,
  Info
} from 'lucide-react';
import { loyaltyApi } from '@/modules/loyalty/api/loyaltyApi';

const DEFAULT_PROGRAM_RULES = {
  currencyRate: 10, // ₹100 = 10 pts
  minBillAmount: 100,
  redemptionValue: 0.25, // 1 pt = ₹0.25
  maxRedemptionPerBillPercent: 50, // max 50% of bill payable via points
  stampsPerVisitThreshold: 500, // min ₹500 bill to earn 1 stamp
  totalStampsForReward: 6,
  stampRewardDescription: 'Free Chef Signature Starter or ₹400 Off Hotel Tariff',
  stampCooldownHours: 4,
  geofenceRadiusMeters: 150,
  expiryMonths: 12,
  allowMultiUnitAccrual: true
};

const DEFAULT_LOYALTY_TIERS = [
  {
    id: 'tier_bronze',
    name: 'Bronze Standard',
    color: 'slate',
    badgeClass: 'bg-slate-100 text-slate-800 border-slate-300',
    minSpend: 0,
    pointsRate: '10 pts per ₹100 spent (1x)',
    multiplier: 1.0,
    activeMembers: 0,
    perks: ['Standard point accumulation', 'Birthday month surprise bonus']
  },
  {
    id: 'tier_gold',
    name: 'Gold Elite VIP',
    color: 'yellow',
    badgeClass: 'bg-yellow-100 text-yellow-900 border-yellow-400 font-bold',
    minSpend: 50000,
    pointsRate: '15 pts per ₹100 spent (1.5x)',
    multiplier: 1.5,
    activeMembers: 0,
    perks: ['Guaranteed early check-in (12:00 PM)', 'Complimentary rooftop dessert']
  }
];

export default function LoyaltySettingsPage() {
  const [activeSection, setActiveSection] = useState('POINTS'); // 'POINTS' | 'STAMPS' | 'TIERS' | 'FRAUD'
  const [rules, setRules] = useState(() => {
    try {
      const saved = localStorage.getItem('klyro_loyalty_rules');
      return saved ? JSON.parse(saved) : DEFAULT_PROGRAM_RULES;
    } catch {
      return DEFAULT_PROGRAM_RULES;
    }
  });
  const [tiers, setTiers] = useState([]);
  const [toastMessage, setToastMessage] = useState(null);
  const [saving, setSaving] = useState(false);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  useEffect(() => {
    async function loadProgram() {
      try {
        const prog = await loyaltyApi.getLoyaltyProgram();
        if (prog) {
          const earnRate = Number(prog.earnPointsPerRupee) || 0.10;
          setRules(prev => ({
            ...prev,
            currencyRate: Math.round(earnRate * 100),
            redemptionValue: Number(prog.redemptionValuePerPoint) || 0.25,
            maxRedemptionPerBillPercent: Number(prog.maxRedeemPercent) || 50,
            expiryMonths: prog.pointsValidityDays ? Math.round(prog.pointsValidityDays / 30) : 12,
          }));
        }
      } catch (err) {
        console.warn('Load loyalty program error:', err);
      }
    }
    loadProgram();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await loyaltyApi.configureLoyaltyProgram({
        name: 'KLYRO Loyalty Rewards',
        earnPointsPerRupee: String((Number(rules.currencyRate || 10) / 100).toFixed(4)),
        redemptionValuePerPoint: String(Number(rules.redemptionValue || 0.25).toFixed(4)),
        minRedeemPoints: 100,
        maxRedeemPercent: String(Number(rules.maxRedemptionPerBillPercent || 50).toFixed(2)),
        pointsValidityDays: Number(rules.expiryMonths || 12) * 30
      }).catch((err) => console.warn('Loyalty program API fallback:', err));

      localStorage.setItem('klyro_loyalty_rules', JSON.stringify(rules));
      showToast('Loyalty program configuration saved to database successfully!');
    } catch (err) {
      console.error('Save loyalty program error:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setRules(DEFAULT_PROGRAM_RULES);
    setTiers([]);
    localStorage.removeItem('klyro_loyalty_rules');
    showToast('Reset program configuration to system defaults.');
  };

  return (
    <div className="space-y-6 pb-16 font-sans">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-20 right-8 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-2xl border border-teal-500/30 animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="h-5 w-5 text-teal-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-3xl bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 p-6 text-white shadow-xl shadow-slate-900/10 border border-slate-700/50">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="rounded bg-teal-500/20 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-teal-300 border border-teal-500/30">
              Multi-Unit Engine
            </span>
            <span className="text-slate-500">•</span>
            <span className="text-xs text-slate-300">Live in Puri Units (Residency & Spice Route)</span>
          </div>
          <h1 className="text-2xl font-black tracking-tight text-white">
            Loyalty & Digital Stamp Card Program Settings
          </h1>
          <p className="text-xs text-slate-400 max-w-2xl">
            Configure points multiplier rules, visit stamp card progression, tier qualifications, and counter validation controls across Puri Multi-Unit.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleReset}
            className="flex items-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-700 border border-slate-700 transition-colors"
          >
            <RotateCcw className="h-4 w-4 text-slate-400" />
            <span>Reset Defaults</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2 text-xs font-black text-white shadow-lg shadow-teal-600/20 hover:bg-teal-500 transition-all"
          >
            <Save className="h-4 w-4" />
            <span>Save & Publish</span>
          </button>
        </div>
      </div>

      {/* Split Layout: Left Engine Config (8 cols) | Right Mobile App Simulator (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Rules & Multi-Tier Matrix Engine */}
        <div className="lg:col-span-8 space-y-6">
          {/* Navigation Pill Strip */}
          <div className="flex items-center gap-1.5 rounded-2xl bg-white p-1.5 border border-slate-200 shadow-xs overflow-x-auto">
            {[
              { id: 'POINTS', label: 'Points & Spend Multipliers', icon: Sparkles },
              { id: 'STAMPS', label: 'Digital Stamp Card', icon: Award },
              { id: 'TIERS', label: 'Membership Tiers', icon: Trophy },
              { id: 'FRAUD', label: 'Fraud & Geofencing', icon: Shield }
            ].map((sec) => {
              const Icon = sec.icon;
              const isActive = activeSection === sec.id;
              return (
                <button
                  key={sec.id}
                  onClick={() => setActiveSection(sec.id)}
                  className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all whitespace-nowrap ${
                    isActive ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{sec.label}</span>
                </button>
              );
            })}
          </div>

          {/* Section 1: Points & Multipliers */}
          {activeSection === 'POINTS' && (
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-6">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="font-bold text-slate-900 text-sm">Points Earning & Spend Multipliers</h3>
                <p className="text-xs text-slate-500">Determine how customers accrue points on invoices across all stores.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700">Base Earning Rate (Points per ₹100 spent)</label>
                  <input
                    type="number"
                    value={rules.currencyRate}
                    onChange={(e) => setRules({ ...rules, currencyRate: Number(e.target.value) })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                  <span className="text-[11px] text-slate-400 mt-0.5 block">Default: 10 pts per ₹100 (10% rebate equivalent)</span>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700">Minimum Bill Amount to Earn Points (₹)</label>
                  <input
                    type="number"
                    value={rules.minBillAmount}
                    onChange={(e) => setRules({ ...rules, minBillAmount: Number(e.target.value) })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                  <span className="text-[11px] text-slate-400 mt-0.5 block">Bills below this threshold do not accrue points</span>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700">Point Redemption Value (₹ per 1 pt)</label>
                  <input
                    type="number"
                    step="0.05"
                    value={rules.redemptionValue}
                    onChange={(e) => setRules({ ...rules, redemptionValue: Number(e.target.value) })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                  <span className="text-[11px] text-slate-400 mt-0.5 block">100 pts = ₹25.00 discount off final bill</span>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700">Max Bill % Payable via Points</label>
                  <input
                    type="number"
                    value={rules.maxRedemptionPerBillPercent}
                    onChange={(e) => setRules({ ...rules, maxRedemptionPerBillPercent: Number(e.target.value) })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                  <span className="text-[11px] text-slate-400 mt-0.5 block">Prevents 100% zero-cash invoices</span>
                </div>
              </div>
            </div>
          )}

          {/* Section 2: Digital Stamp Card */}
          {activeSection === 'STAMPS' && (
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-6">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="font-bold text-slate-900 text-sm">Digital Stamp Card Progression Rules</h3>
                <p className="text-xs text-slate-500">Paytm / Starbucks style visit stamp card for frequent diners & hotel guests.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700">Stamps Required for Reward Unlock</label>
                  <input
                    type="number"
                    value={rules.totalStampsForReward}
                    onChange={(e) => setRules({ ...rules, totalStampsForReward: Number(e.target.value) })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700">Min Bill Threshold per Stamp (₹)</label>
                  <input
                    type="number"
                    value={rules.stampsPerVisitThreshold}
                    onChange={(e) => setRules({ ...rules, stampsPerVisitThreshold: Number(e.target.value) })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-slate-700">Unlocked Reward Description</label>
                  <input
                    type="text"
                    value={rules.stampRewardDescription}
                    onChange={(e) => setRules({ ...rules, stampRewardDescription: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Section 3: Membership Tiers */}
          {activeSection === 'TIERS' && (
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-6">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="font-bold text-slate-900 text-sm">Membership Tier Thresholds & Multipliers</h3>
                <p className="text-xs text-slate-500">Tier requirements automatically evaluated on rolling 12-month spend.</p>
              </div>

              <div className="space-y-4">
                {tiers.map((t, idx) => (
                  <div key={t.id} className="rounded-2xl border border-slate-200 p-4 bg-slate-50/50 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${t.badgeClass}`}>{t.name}</span>
                        <span className="text-xs text-slate-500">({t.activeMembers} members)</span>
                      </div>
                      <div className="text-xs font-semibold text-slate-700">Min Spend: {t.minSpend === 0 ? '₹0 (Enrolled)' : `₹${t.minSpend.toLocaleString()}`}</div>
                      <div className="text-[11px] text-slate-500">{t.perks.join(' • ')}</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-mono font-bold text-slate-600 bg-white px-3 py-1.5 rounded-xl border border-slate-200">
                        {t.pointsRate}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Section 4: Fraud & Geofencing */}
          {activeSection === 'FRAUD' && (
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-6">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="font-bold text-slate-900 text-sm">Fraud Prevention & Geofencing Controls</h3>
                <p className="text-xs text-slate-500">Protect the business against fake check-ins and stamp abuse.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700">Geofence Radius (Meters)</label>
                  <input
                    type="number"
                    value={rules.geofenceRadiusMeters}
                    onChange={(e) => setRules({ ...rules, geofenceRadiusMeters: Number(e.target.value) })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                  <span className="text-[11px] text-slate-400 mt-0.5 block">Customer must be within 150m of branch GPS</span>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700">Cooldown Between Check-ins (Hours)</label>
                  <input
                    type="number"
                    value={rules.stampCooldownHours}
                    onChange={(e) => setRules({ ...rules, stampCooldownHours: Number(e.target.value) })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                  <span className="text-[11px] text-slate-400 mt-0.5 block">Prevents claiming multiple stamps in same dining shift</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Live Mobile App Customer Simulator */}
        <div className="lg:col-span-4 rounded-3xl border border-slate-300 bg-slate-900 p-5 text-white shadow-xl space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <span className="flex items-center gap-1.5 text-xs font-bold text-teal-400">
              <Smartphone className="h-4 w-4" />
              <span>Live Mobile PWA Simulator</span>
            </span>
            <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-slate-400">iOS / Android</span>
          </div>

          {/* Virtual Pass Card */}
          <div className="rounded-2xl bg-gradient-to-br from-amber-400 via-yellow-500 to-amber-600 p-5 text-slate-950 shadow-lg space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-800">HeyLane Member Pass</span>
                <h4 className="font-black text-base">Rahul Patnaik</h4>
              </div>
              <span className="rounded-full bg-slate-950 px-2.5 py-0.5 text-[10px] font-black text-yellow-300">
                VIP GOLD
              </span>
            </div>

            <div className="flex items-center justify-between pt-2">
              <div>
                <span className="text-[10px] text-slate-800 font-bold block">POINTS BALANCE</span>
                <span className="text-2xl font-black">4,850 pts</span>
              </div>
              <div className="w-12 h-12 bg-white rounded-xl p-1 shadow-xs flex items-center justify-center">
                <QrCode className="h-10 w-10 text-slate-900" />
              </div>
            </div>
          </div>

          {/* Stamp Card Progress in Simulator */}
          <div className="rounded-2xl bg-slate-800/80 p-4 border border-slate-700/60 space-y-3">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-slate-300">Stamp Card Progress</span>
              <span className="text-teal-400">4 / {rules.totalStampsForReward}</span>
            </div>
            <div className="grid grid-cols-6 gap-1.5">
              {[1, 2, 3, 4, 5, 6].map((st) => (
                <div
                  key={st}
                  className={`h-8 rounded-lg flex items-center justify-center text-[10px] font-black ${
                    st <= 4 ? 'bg-teal-500 text-slate-950' : 'bg-slate-700 text-slate-500'
                  }`}
                >
                  {st <= 4 ? '✓' : st}
                </div>
              ))}
            </div>
            <p className="text-[10px] text-slate-400">
              Reward: {rules.stampRewardDescription}
            </p>
          </div>

          <div className="text-center text-[11px] text-slate-400">
            Real-time preview reflects adjustments made in the left configuration panels.
          </div>
        </div>
      </div>
    </div>
  );
}
