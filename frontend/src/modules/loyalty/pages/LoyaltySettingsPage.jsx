import React, { useState, useEffect } from 'react';
import {
  Trophy,
  Shield,
  Smartphone,
  CheckCircle2,
  Sparkles,
  Save,
  RotateCcw,
  Award
} from 'lucide-react';
import { loyaltyApi } from '@/modules/loyalty/api/loyaltyApi';

const inputClass =
  'mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-teal-500';

// Convert the backend program (decimal strings) into editable form values.
const toForm = (prog) => ({
  name: prog.name || '',
  pointsPer100: String(Number(prog.earnPointsPerRupee || 0) * 100),
  redemptionValue: String(Number(prog.redemptionValuePerPoint || 0)),
  minRedeemPoints: String(prog.minRedeemPoints ?? 0),
  maxRedeemPercent: String(Number(prog.maxRedeemPercent || 0)),
  pointsValidityDays: prog.pointsValidityDays ? String(prog.pointsValidityDays) : ''
});

export default function LoyaltySettingsPage() {
  const [activeSection, setActiveSection] = useState('POINTS'); // 'POINTS' | 'STAMPS' | 'TIERS' | 'FRAUD'
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toastMessage, setToastMessage] = useState(null);
  const [saving, setSaving] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  useEffect(() => {
    let alive = true;
    setLoading(true);
    loyaltyApi
      .getLoyaltyProgram()
      .then((prog) => {
        if (!alive) return;
        setForm(toForm(prog));
        setError('');
      })
      .catch((err) => alive && setError(err?.message || 'Failed to load loyalty program'))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [reloadKey]);

  const setField = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const handleSave = async (e) => {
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
      showToast('Loyalty program saved.');
    } catch (err) {
      showToast(err?.message || 'Could not save loyalty program.');
    } finally {
      setSaving(false);
    }
  };

  const earnPreview = form ? Math.floor((1000 * Number(form.pointsPer100 || 0)) / 100) : 0;
  const redeemPreview = form ? Number(form.redemptionValue || 0) * 100 : 0;

  return (
    <div className="space-y-6 pb-16 font-sans">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-20 right-8 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-2xl border border-teal-500/30 animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="h-5 w-5 text-teal-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          Could not load loyalty program: {error}
        </div>
      )}

      {/* Top Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-3xl bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 p-6 text-white shadow-xl shadow-slate-900/10 border border-slate-700/50">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="rounded bg-teal-500/20 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-teal-300 border border-teal-500/30">
              Loyalty Engine
            </span>
          </div>
          <h1 className="text-2xl font-black tracking-tight text-white">
            Loyalty Program Settings
          </h1>
          <p className="text-xs text-slate-400 max-w-2xl">
            Configure how customers earn and redeem points. Stamp cards, tiers and fraud controls are not available yet.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            className="flex items-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-700 border border-slate-700 transition-colors"
          >
            <RotateCcw className="h-4 w-4 text-slate-400" />
            <span>Discard Changes</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || !form}
            className="flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2 text-xs font-black text-white shadow-lg shadow-teal-600/20 hover:bg-teal-500 transition-all disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? 'Saving...' : 'Save & Publish'}</span>
          </button>
        </div>
      </div>

      {/* Split Layout: Left Engine Config (8 cols) | Right Preview (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          {/* Navigation Pill Strip */}
          <div className="flex items-center gap-1.5 rounded-2xl bg-white p-1.5 border border-slate-200 shadow-xs overflow-x-auto">
            {[
              { id: 'POINTS', label: 'Points & Redemption', icon: Sparkles },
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

          {activeSection === 'POINTS' && (
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-6">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="font-bold text-slate-900 text-sm">Points Earning & Redemption</h3>
                <p className="text-xs text-slate-500">Determine how customers accrue and redeem points on invoices.</p>
              </div>

              {loading || !form ? (
                <div className="py-8 text-center text-xs font-semibold text-slate-400">
                  {loading ? 'Loading program...' : 'Program unavailable.'}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="text-xs font-bold text-slate-700">Program Name</label>
                    <input type="text" value={form.name} onChange={setField('name')} className={inputClass} />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700">Base Earning Rate (Points per ₹100 spent)</label>
                    <input type="number" min="0" step="0.01" value={form.pointsPer100} onChange={setField('pointsPer100')} className={inputClass} />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700">Point Redemption Value (₹ per 1 pt)</label>
                    <input type="number" min="0" step="0.05" value={form.redemptionValue} onChange={setField('redemptionValue')} className={inputClass} />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700">Minimum Points to Redeem</label>
                    <input type="number" min="0" value={form.minRedeemPoints} onChange={setField('minRedeemPoints')} className={inputClass} />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700">Max Bill % Payable via Points</label>
                    <input type="number" min="0" max="100" value={form.maxRedeemPercent} onChange={setField('maxRedeemPercent')} className={inputClass} />
                    <span className="text-[11px] text-slate-400 mt-0.5 block">Prevents 100% zero-cash invoices</span>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700">Points Validity (Days)</label>
                    <input type="number" min="1" max="3650" value={form.pointsValidityDays} onChange={setField('pointsValidityDays')} className={inputClass} />
                  </div>
                </div>
              )}
            </div>
          )}

          {activeSection !== 'POINTS' && (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-2">
              <h3 className="font-bold text-slate-900 text-sm">Not available yet</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                {activeSection === 'STAMPS' && 'Digital stamp cards have no backend support yet.'}
                {activeSection === 'TIERS' && 'Membership tiers have no backend support yet.'}
                {activeSection === 'FRAUD' && 'Geofencing and check-in cooldown controls have no backend support yet.'}
              </p>
            </div>
          )}
        </div>

        {/* Right Column: preview computed from the form */}
        <div className="lg:col-span-4 rounded-3xl border border-slate-300 bg-slate-900 p-5 text-white shadow-xl space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <span className="flex items-center gap-1.5 text-xs font-bold text-teal-400">
              <Smartphone className="h-4 w-4" />
              <span>Program Preview</span>
            </span>
          </div>
          <div className="rounded-2xl bg-slate-800/80 p-4 border border-slate-700/60 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-300">A ₹1,000 bill earns</span>
              <span className="font-black text-teal-400">{earnPreview.toLocaleString()} pts</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-300">100 pts redeem for</span>
              <span className="font-black text-teal-400">₹{redeemPreview.toFixed(2)}</span>
            </div>
          </div>
          <div className="text-center text-[11px] text-slate-400">
            Preview reflects the values currently entered on the left.
          </div>
        </div>
      </div>
    </div>
  );
}
