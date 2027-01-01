import React, { useCallback, useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  Crown,
  KeyRound,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Ticket,
  UserCheck,
  XCircle,
} from 'lucide-react';
import PageBreadcrumbTrail from '@/shared/components/layout/PageBreadcrumbTrail';
import { safeErrorMessage } from '@/core/api/apiError';
import { vipPassApi } from '../api/vipPassApi';
import OwnerFeedback from '@/shared/components/OwnerFeedback';

const STATUS_BADGE = {
  ACTIVE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  EXPIRED: 'bg-amber-50 text-amber-700 border-amber-200',
  REVOKED: 'bg-rose-50 text-rose-700 border-rose-200',
  EXHAUSTED: 'bg-slate-100 text-slate-600 border-slate-200',
};

function formatDate(d) {
  if (!d) return '—';
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return '—';
  return dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function VipPassPage() {
  const [activeTab, setActiveTab] = useState('rules');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState(null);
  const [month, setMonth] = useState(null);
  useEffect(() => {
    vipPassApi.getSummary().then((response) => setMonth(response?.data ?? response)).catch(() => setMonth(null));
  }, []);
  const [error, setError] = useState('');

  // Rules config state
  const [config, setConfig] = useState({
    enabled: false,
    passName: 'Royal VIP Pass',
    minSpendThreshold: 10000,
    validityDays: 365,
    discountType: 'PERCENT',
    discountValue: 10,
    maxDiscountPerVisit: 1500,
    minBillAmount: 0,
    maxVisitsPerPass: '',
    requireOtpVerification: true,
    requireIdMatch: true,
    termsText: 'Non-transferable. Original pass holder verification via OTP or ID is required at front desk checkout.',
  });

  // Issued passes & redemptions state
  const [stats, setStats] = useState({
    totalIssued: 0,
    activePasses: 0,
    expiredPasses: 0,
    revokedPasses: 0,
    totalRedemptions: 0,
    totalDiscountGiven: 0,
  });
  const [passes, setPasses] = useState([]);
  const [redemptions, setRedemptions] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [busyPassId, setBusyPassId] = useState(null);

  // Counter Verifier state
  const [lookupNumber, setLookupNumber] = useState('');
  const [lookupBill, setLookupBill] = useState('5000');
  const [lookupResult, setLookupResult] = useState(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [otpSending, setOtpSending] = useState(false);
  const [otpInfo, setOtpInfo] = useState(null);
  const [otpCode, setOtpCode] = useState('');
  const [idLast4, setIdLast4] = useState('');
  const [staffConfirmed, setStaffConfirmed] = useState(false);
  const [redeeming, setRedeeming] = useState(false);

  const showBanner = (msg) => {
    setBanner(msg);
    setTimeout(() => setBanner(null), 4500);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [cfgRes, passesRes] = await Promise.all([
        vipPassApi.getConfig(),
        vipPassApi.listPasses({ search, status: statusFilter }),
      ]);
      if (cfgRes) {
        setConfig({
          enabled: Boolean(cfgRes.enabled),
          passName: cfgRes.passName || 'Royal VIP Pass',
          minSpendThreshold: Number(cfgRes.minSpendThreshold ?? 10000),
          validityDays: Number(cfgRes.validityDays ?? 365),
          discountType: cfgRes.discountType || 'PERCENT',
          discountValue: Number(cfgRes.discountValue ?? 10),
          maxDiscountPerVisit: cfgRes.maxDiscountPerVisit ?? '',
          minBillAmount: Number(cfgRes.minBillAmount ?? 0),
          maxVisitsPerPass: cfgRes.maxVisitsPerPass ?? '',
          requireOtpVerification: cfgRes.requireOtpVerification ?? true,
          requireIdMatch: cfgRes.requireIdMatch ?? true,
          termsText: cfgRes.termsText || '',
        });
      }
      if (passesRes) {
        setStats(passesRes.stats || {});
        setPasses(passesRes.passes || []);
        setRedemptions(passesRes.recentRedemptions || []);
      }
    } catch (err) {
      setError(safeErrorMessage(err, 'Failed to load VIP Pass settings.'));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        enabled: Boolean(config.enabled),
        passName: config.passName.trim() || 'Royal VIP Pass',
        minSpendThreshold: Number(config.minSpendThreshold || 0),
        validityDays: Number(config.validityDays || 365),
        discountType: config.discountType,
        discountValue: Number(config.discountValue || 0),
        maxDiscountPerVisit:
          config.maxDiscountPerVisit === '' || config.maxDiscountPerVisit === null
            ? null
            : Number(config.maxDiscountPerVisit),
        minBillAmount: Number(config.minBillAmount || 0),
        maxVisitsPerPass:
          config.maxVisitsPerPass === '' || config.maxVisitsPerPass === null
            ? null
            : Number(config.maxVisitsPerPass),
        requireOtpVerification: Boolean(config.requireOtpVerification),
        requireIdMatch: Boolean(config.requireIdMatch),
        termsText: config.termsText.trim(),
      };
      await vipPassApi.saveConfig(payload);
      showBanner('VIP Pass rules saved. Regular guests will auto-unlock VIP status once they cross the spend threshold.');
      await loadAll();
    } catch (err) {
      setError(safeErrorMessage(err, 'Unable to save VIP Pass configuration.'));
    } finally {
      setSaving(false);
    }
  };

  const handlePassAction = async (passId, action, extendDays) => {
    setBusyPassId(passId);
    setError('');
    try {
      await vipPassApi.updatePassStatus(passId, {
        action,
        ...(extendDays ? { extendDays } : {}),
      });
      showBanner(`VIP Pass updated (${action.toLowerCase()}).`);
      await loadAll();
    } catch (err) {
      setError(safeErrorMessage(err, 'Unable to update VIP Pass status.'));
    } finally {
      setBusyPassId(null);
    }
  };

  const handleLookup = async (e) => {
    e.preventDefault();
    if (!lookupNumber.trim()) return;
    setLookupLoading(true);
    setError('');
    setLookupResult(null);
    setOtpInfo(null);
    setOtpCode('');
    setIdLast4('');
    setStaffConfirmed(false);
    try {
      const res = await vipPassApi.lookupPass(lookupNumber.trim(), Number(lookupBill || 0));
      setLookupResult(res);
    } catch (err) {
      setError(safeErrorMessage(err, 'Pass lookup failed.'));
    } finally {
      setLookupLoading(false);
    }
  };

  const handleSendOtp = async () => {
    if (!lookupResult?.pass?.passNumber) return;
    setOtpSending(true);
    setError('');
    try {
      const res = await vipPassApi.sendVerificationOtp(lookupResult.pass.passNumber);
      setOtpInfo(res);
      showBanner(`6-digit verification OTP sent to ${res.sentToMasked}.`);
    } catch (err) {
      setError(safeErrorMessage(err, 'Failed to send verification OTP.'));
    } finally {
      setOtpSending(false);
    }
  };

  const handleRedeemCounter = async () => {
    if (!lookupResult?.pass?.passNumber) return;
    setRedeeming(true);
    setError('');
    try {
      const res = await vipPassApi.redeemPass({
        passNumber: lookupResult.pass.passNumber,
        billAmount: Number(lookupBill || 0),
        ...(otpCode.trim() ? { otpCode: otpCode.trim() } : {}),
        ...(idLast4.trim() ? { idLast4: idLast4.trim() } : {}),
        staffConfirmedIdentity: staffConfirmed,
      });
      showBanner(
        `Verified & redeemed! ₹${Number(res.discountApplied).toLocaleString('en-IN')} discount applied for ${res.holderName} (${res.passNumber}).`,
      );
      setLookupResult(null);
      setOtpInfo(null);
      setOtpCode('');
      setIdLast4('');
      setStaffConfirmed(false);
      await loadAll();
    } catch (err) {
      setError(safeErrorMessage(err, 'VIP Pass redemption failed.'));
    } finally {
      setRedeeming(false);
    }
  };

  const previewDiscountText =
    config.discountType === 'FLAT'
      ? `₹${Number(config.discountValue || 0).toLocaleString('en-IN')} OFF per visit`
      : `${Number(config.discountValue || 0)}% OFF per visit${
          config.maxDiscountPerVisit ? ` (up to ₹${Number(config.maxDiscountPerVisit).toLocaleString('en-IN')})` : ''
        }`;

  return (
    <div className="space-y-6 pb-12">
      <PageBreadcrumbTrail className="text-xs font-bold text-slate-500">
        <span>VIP Loyalty &amp; Offers</span>
        <span>/</span>
        <span className="text-slate-900">VIP Pass &amp; Spend Rules</span>
      </PageBreadcrumbTrail>

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 mb-1.5">
            <Crown className="h-3.5 w-3.5" />
            <span>Spend-Unlocked VIP Pass Engine</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-black text-slate-900">
            VIP Pass &amp; Original-Holder Verification
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            All guests start as Regular Guests. Once a guest&apos;s settled spend reaches your threshold, they automatically unlock a numbered VIP Pass with verified per-visit discounts.
          </p>
        </div>

        <button
          onClick={loadAll}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {banner && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>{banner}</span>
        </div>
      )}
      {error && (
        <div role="alert" className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-800">
          <XCircle className="h-4 w-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>ACTIVE VIP PASSES</span>
            <Crown className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-black text-slate-900">{stats.activePasses ?? 0}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">{stats.totalIssued ?? 0} total issued</div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>UNLOCK THRESHOLD</span>
            <Sparkles className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-black text-slate-900">
            ₹{Number(config.minSpendThreshold || 0).toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {config.enabled ? 'Auto-unlock active' : 'Program paused'}
          </div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>VERIFIED REDEMPTIONS</span>
            <ShieldCheck className="h-4 w-4 text-teal-600" />
          </div>
          <div className="mt-2 text-2xl font-black text-slate-900">{stats.totalRedemptions ?? 0}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Original-holder verified</div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>TOTAL VIP SAVINGS</span>
            <Ticket className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="mt-2 text-2xl font-black text-slate-900">
            ₹{Number(stats.totalDiscountGiven || 0).toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Discounts given to VIPs</div>
        </div>
      </div>

      {month && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-700">
          <p className="font-black text-slate-900">Is the pass paying off? Last 30 days</p>
          <p className="mt-1">Pass holders spent <strong>₹{Number(month.holderSpendIn30Days).toLocaleString('en-IN')}</strong> and got <strong>₹{Number(month.discountGivenIn30Days).toLocaleString('en-IN')}</strong> off over <strong>{month.usesIn30Days}</strong> visits.</p>
          <p className="text-xs text-slate-500 mt-1">{month.activePasses} active passes · {month.expiringIn30Days} expire in the next 30 days. A guest earns the next pass only with new spending.</p>
        </div>
      )}
      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 bg-slate-100 p-1.5 rounded-2xl w-fit">
        {[
          { id: 'rules', label: '1. Spend Threshold & Pass Rules', icon: Award },
          { id: 'passes', label: `2. Issued VIP Passes (${passes.length})`, icon: Crown },
          { id: 'verify', label: '3. Counter Pass Verifier & Log', icon: ShieldCheck },
        ].map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition-all ${
                active ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: RULES + LIVE PASS PREVIEW */}
      {activeTab === 'rules' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleSaveConfig} className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-6 space-y-5 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base font-black text-slate-900">Configure VIP Pass Unlock &amp; Discount</h2>
                <p className="text-xs text-slate-500">Set the purchase amount required to become a VIP and the per-visit discount.</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {[['Careful', 10000, 5, 250], ['Balanced', 5000, 10, 300], ['Generous', 3000, 15, 500]].map(([label, spend, percent, cap]) => (
                    <button key={label} type="button" onClick={() => setConfig((c) => ({ ...c, minSpendThreshold: spend, discountType: 'PERCENT', discountValue: percent, maxDiscountPerVisit: cap, validityDays: 365 }))} className="min-h-9 rounded-xl border border-slate-300 px-3 text-xs font-bold text-slate-800 hover:bg-slate-50">
                      {label}: ₹{spend.toLocaleString('en-IN')} → {percent}% off
                    </button>
                  ))}
                </div>
              </div>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.enabled}
                  onChange={(e) => setConfig((c) => ({ ...c, enabled: e.target.checked }))}
                  className="h-4 w-4 rounded accent-emerald-600"
                />
                <span className="text-xs font-extrabold text-slate-800">
                  {config.enabled ? 'VIP Pass Enabled' : 'Disabled'}
                </span>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">VIP Pass Name</label>
                <input
                  type="text"
                  value={config.passName}
                  onChange={(e) => setConfig((c) => ({ ...c, passName: e.target.value }))}
                  placeholder="Royal VIP Pass"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold focus:border-emerald-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Minimum Spend to Unlock VIP (₹)
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={config.minSpendThreshold}
                  onChange={(e) => setConfig((c) => ({ ...c, minSpendThreshold: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-black focus:border-emerald-600 focus:outline-none"
                />
                <p className="text-[11px] text-slate-500 mt-1">Total settled stays/bills required before a guest becomes VIP.</p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Pass Validity (Days)</label>
                <input
                  type="number"
                  min={7}
                  max={1825}
                  required
                  value={config.validityDays}
                  onChange={(e) => setConfig((c) => ({ ...c, validityDays: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-black focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Discount Type per Visit</label>
                <select
                  value={config.discountType}
                  onChange={(e) => setConfig((c) => ({ ...c, discountType: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold bg-white focus:border-emerald-600 focus:outline-none"
                >
                  <option value="PERCENT">Percentage (% OFF per visit)</option>
                  <option value="FLAT">Flat Amount (₹ OFF per visit)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Discount per Visit ({config.discountType === 'FLAT' ? '₹' : '%'})
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={config.discountValue}
                  onChange={(e) => setConfig((c) => ({ ...c, discountValue: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-black focus:border-emerald-600 focus:outline-none"
                />
              </div>

              {config.discountType === 'PERCENT' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Max Discount Cap per Visit (₹, optional)</label>
                  <input
                    type="number"
                    min={0}
                    placeholder="No cap"
                    value={config.maxDiscountPerVisit}
                    onChange={(e) => setConfig((c) => ({ ...c, maxDiscountPerVisit: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold focus:border-emerald-600 focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Minimum Bill Amount to Redeem (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={config.minBillAmount}
                  onChange={(e) => setConfig((c) => ({ ...c, minBillAmount: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Max Visits per Pass (optional)</label>
                <input
                  type="number"
                  min={1}
                  placeholder="Unlimited during validity"
                  value={config.maxVisitsPerPass}
                  onChange={(e) => setConfig((c) => ({ ...c, maxVisitsPerPass: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold focus:border-emerald-600 focus:outline-none"
                />
              </div>
            </div>

            {/* Anti-misuse original person verification */}
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-black text-slate-900">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                <span>Original-Person Re-Verification Controls</span>
              </div>
              <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.requireOtpVerification}
                  onChange={(e) => setConfig((c) => ({ ...c, requireOtpVerification: e.target.checked }))}
                  className="mt-0.5 h-4 w-4 rounded accent-emerald-600"
                />
                <span>
                  <strong className="text-slate-900">Require 6-digit OTP to original holder&apos;s phone/email</strong> — prevents anyone else from using another guest&apos;s VIP Pass number.
                </span>
              </label>
              <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.requireIdMatch}
                  onChange={(e) => setConfig((c) => ({ ...c, requireIdMatch: e.target.checked }))}
                  className="mt-0.5 h-4 w-4 rounded accent-emerald-600"
                />
                <span>
                  <strong className="text-slate-900">Require front-desk ID / holder name confirmation</strong> — staff checks original guest name &amp; ID last 4 digits before applying discount.
                </span>
              </label>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Pass Terms &amp; Conditions</label>
              <textarea
                rows={2}
                value={config.termsText}
                onChange={(e) => setConfig((c) => ({ ...c, termsText: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 py-3 text-xs font-black text-white shadow-sm"
            >
              {saving ? 'Saving VIP Pass Rules...' : 'Save VIP Pass Configuration'}
            </button>
          </form>

          {/* Live Pass Preview Card */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-3xl bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-900 p-6 text-white shadow-xl border border-emerald-700/40">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 border border-amber-300/40 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-amber-200">
                  <Crown className="h-3 w-3" />
                  Official VIP Pass Preview
                </span>
                <span className="text-[11px] font-mono text-emerald-200/80">HLP-26-849201</span>
              </div>
              <h3 className="mt-4 text-2xl font-black tracking-tight">{config.passName || 'Royal VIP Pass'}</h3>
              <p className="text-sm font-bold text-amber-300 mt-1">{previewDiscountText}</p>

              <div className="mt-6 grid grid-cols-2 gap-3 rounded-2xl bg-white/10 p-3.5 text-xs">
                <div>
                  <div className="text-[10px] uppercase text-emerald-200/70 font-bold">Unlock Threshold</div>
                  <div className="font-black mt-0.5">₹{Number(config.minSpendThreshold || 0).toLocaleString('en-IN')}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase text-emerald-200/70 font-bold">Validity Period</div>
                  <div className="font-black mt-0.5">{config.validityDays || 365} Days</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase text-emerald-200/70 font-bold">Original Holder</div>
                  <div className="font-black mt-0.5">Guest Full Name</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase text-emerald-200/70 font-bold">Verification</div>
                  <div className="font-black mt-0.5">
                    {config.requireOtpVerification ? 'OTP + ID Check' : 'Staff ID Check'}
                  </div>
                </div>
              </div>
              <p className="mt-4 text-[11px] text-emerald-100/75 leading-relaxed">
                {config.termsText || 'Non-transferable. Original pass holder verification required at checkout.'}
              </p>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 p-4 text-xs text-slate-600 space-y-2">
              <div className="font-black text-slate-900">How the VIP Pass Flow Works</div>
              <ol className="list-decimal list-inside space-y-1.5">
                <li>Every new customer starts as a <strong>Regular Guest</strong> (not VIP).</li>
                <li>When their paid bills within one validity period reach <strong>₹{Number(config.minSpendThreshold || 0).toLocaleString('en-IN')}</strong>, a pass number (<code>HLP-YY-XXXXXX</code>) is issued automatically.</li>
                <li>At checkout, staff enter the guest’s mobile number, press <strong>Apply VIP</strong>, check it is the pass holder, and the discount comes off that bill.</li>
                <li>The next pass needs new spending after this one was issued.</li>
              </ol>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ISSUED VIP PASSES */}
      {activeTab === 'passes' && (
        <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by Pass Number (HLP-...), Guest Name, or Phone..."
                className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-xs font-semibold focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-2">
              {['ALL', 'ACTIVE', 'EXPIRED', 'REVOKED'].map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-lg px-3 py-1.5 text-[11px] font-extrabold border ${
                    statusFilter === st
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[10px] font-black uppercase text-slate-400 tracking-wider">
                  <th className="py-2.5 pr-3">Pass Number</th>
                  <th className="py-2.5 pr-3">Original Holder</th>
                  <th className="py-2.5 pr-3">Qualifying Spend</th>
                  <th className="py-2.5 pr-3">Per-Visit Benefit</th>
                  <th className="py-2.5 pr-3">Valid Until</th>
                  <th className="py-2.5 pr-3">Visits Used</th>
                  <th className="py-2.5 pr-3">Status</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {passes.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-slate-400 font-semibold">
                      No VIP Passes issued yet. Guests automatically receive a VIP Pass once their settled spend reaches ₹{Number(config.minSpendThreshold || 0).toLocaleString('en-IN')}.
                    </td>
                  </tr>
                ) : (
                  passes.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="py-3 pr-3 font-mono font-black text-slate-900">{p.passNumber}</td>
                      <td className="py-3 pr-3">
                        <div className="font-bold text-slate-900">{p.holderName}</div>
                        <div className="text-[11px] text-slate-500">{p.holderPhone || p.holderEmail || '—'}</div>
                      </td>
                      <td className="py-3 pr-3 font-bold text-slate-700">
                        ₹{Number(p.qualifyingSpend || 0).toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 pr-3 font-bold text-emerald-700">
                        {p.discountType === 'FLAT'
                          ? `₹${Number(p.discountValue).toLocaleString('en-IN')} OFF`
                          : `${Number(p.discountValue)}% OFF`}
                      </td>
                      <td className="py-3 pr-3 font-semibold text-slate-600">{formatDate(p.validUntil)}</td>
                      <td className="py-3 pr-3 font-bold text-slate-700">
                        {p.visitsUsed}{p.maxVisits ? ` / ${p.maxVisits}` : ' visits'}
                      </td>
                      <td className="py-3 pr-3">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-black uppercase ${
                            STATUS_BADGE[p.effectiveStatus] || STATUS_BADGE.ACTIVE
                          }`}
                        >
                          {p.effectiveStatus}
                        </span>
                      </td>
                      <td className="py-3 text-right space-x-1.5 whitespace-nowrap">
                        <button
                          disabled={busyPassId === p.id}
                          onClick={() => handlePassAction(p.id, 'EXTEND', 90)}
                          className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                        >
                          +90d
                        </button>
                        <button
                          disabled={busyPassId === p.id}
                          onClick={() => handlePassAction(p.id, 'RENEW')}
                          className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100"
                        >
                          Renew
                        </button>
                        {p.effectiveStatus !== 'REVOKED' && (
                          <button
                            disabled={busyPassId === p.id}
                            onClick={() => handlePassAction(p.id, 'REVOKE')}
                            className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100"
                          >
                            Revoke
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: COUNTER VERIFIER & REDEMPTION LOG */}
      {activeTab === 'verify' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-5 space-y-4 shadow-xs">
            <div className="flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-emerald-700" />
              <h2 className="text-base font-black text-slate-900">Front-Desk Pass Number Verifier</h2>
            </div>
            <form onSubmit={handleLookup} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Guest VIP Pass Number</label>
                <input
                  type="text"
                  value={lookupNumber}
                  onChange={(e) => setLookupNumber(e.target.value.toUpperCase())}
                  placeholder="e.g. HLP-26-849201"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-mono font-black uppercase focus:border-emerald-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Current Bill Amount (₹)</label>
                <input
                  type="number"
                  min={1}
                  value={lookupBill}
                  onChange={(e) => setLookupBill(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold focus:border-emerald-600 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={lookupLoading}
                className="w-full rounded-xl bg-slate-900 hover:bg-slate-800 text-white py-2.5 text-xs font-black"
              >
                {lookupLoading ? 'Checking Pass...' : 'Lookup Pass & Original Holder'}
              </button>
            </form>

            {lookupResult && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-black text-emerald-900">{lookupResult.pass.passNumber}</span>
                  <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-black text-white">ACTIVE VIP</span>
                </div>
                <div className="space-y-1 text-xs">
                  <div className="flex items-center gap-1.5 font-black text-slate-900">
                    <UserCheck className="h-4 w-4 text-emerald-700" />
                    <span>Original Holder: {lookupResult.holder.name}</span>
                  </div>
                  <div className="text-slate-600 font-semibold">
                    Phone: {lookupResult.holder.phone || lookupResult.holder.maskedPhone || '—'} · Valid until {formatDate(lookupResult.pass.validUntil)}
                  </div>
                  {lookupResult.discountPreview && (
                    <div className="mt-2 rounded-xl bg-white border border-emerald-200 p-2.5 font-bold text-emerald-900">
                      Eligible Discount: <span className="text-base font-black">₹{lookupResult.discountPreview.discountAmount.toLocaleString('en-IN')}</span>
                      <span className="text-slate-500 ml-2">
                        (Net Bill: ₹{lookupResult.discountPreview.netBillAmount.toLocaleString('en-IN')})
                      </span>
                    </div>
                  )}
                </div>

                {/* Step 2: Re-verify original holder */}
                <div className="border-t border-emerald-200 pt-3 space-y-2.5">
                  <button
                    type="button"
                    disabled={otpSending}
                    onClick={handleSendOtp}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white py-2 text-xs font-black"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>{otpSending ? 'Sending OTP...' : 'Send 6-Digit Verification OTP to Holder'}</span>
                  </button>

                  {otpInfo && (
                    <div className="rounded-lg bg-white border border-emerald-200 px-3 py-2 text-[11px] font-bold text-emerald-800">
                      OTP sent to {otpInfo.sentToMasked} (expires in 5 min).
                      {otpInfo.devOtpCode ? <span className="ml-1 font-mono text-slate-900">Dev OTP: {otpInfo.devOtpCode}</span> : null}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      placeholder="Enter 6-digit OTP"
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-mono font-bold"
                    />
                    <input
                      type="text"
                      maxLength={8}
                      value={idLast4}
                      onChange={(e) => setIdLast4(e.target.value)}
                      placeholder="ID Last 4 (fallback)"
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-mono font-bold"
                    />
                  </div>

                  <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={staffConfirmed}
                      onChange={(e) => setStaffConfirmed(e.target.checked)}
                      className="h-4 w-4 rounded accent-emerald-600"
                    />
                    <span>I confirmed the guest matches original holder ({lookupResult.holder.name})</span>
                  </label>

                  <button
                    type="button"
                    disabled={redeeming}
                    onClick={handleRedeemCounter}
                    className="w-full rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-50 py-2.5 text-xs font-black text-white"
                  >
                    {redeeming ? 'Verifying & Redeeming...' : 'Verify Original Holder & Redeem Discount'}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Recent Redemptions Audit Table */}
          <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-5 space-y-3 shadow-xs">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-slate-600" />
              <h2 className="text-base font-black text-slate-900">Verified VIP Pass Redemption Audit Log</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-[10px] font-black uppercase text-slate-400">
                    <th className="py-2 pr-3">Pass #</th>
                    <th className="py-2 pr-3">Original Holder</th>
                    <th className="py-2 pr-3">Bill</th>
                    <th className="py-2 pr-3">Discount</th>
                    <th className="py-2 pr-3">Verification</th>
                    <th className="py-2 text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {redemptions.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-400 font-semibold">
                        No VIP Pass redemptions recorded yet.
                      </td>
                    </tr>
                  ) : (
                    redemptions.map((r) => (
                      <tr key={r.id}>
                        <td className="py-2.5 pr-3 font-mono font-black text-slate-900">{r.passNumber}</td>
                        <td className="py-2.5 pr-3 font-bold text-slate-700">{r.holderName}</td>
                        <td className="py-2.5 pr-3 font-semibold text-slate-600">₹{Number(r.billAmount).toLocaleString('en-IN')}</td>
                        <td className="py-2.5 pr-3 font-black text-emerald-700">-₹{Number(r.discountApplied).toLocaleString('en-IN')}</td>
                        <td className="py-2.5 pr-3">
                          <span className="rounded-full bg-teal-50 border border-teal-200 px-2 py-0.5 text-[10px] font-black text-teal-800">
                            {r.verificationMethod === 'OTP_VERIFIED' ? 'OTP Verified' : 'ID + Staff Verified'}
                          </span>
                        </td>
                        <td className="py-2.5 text-right text-slate-500 font-semibold">{formatDate(r.redeemedAt)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
      <OwnerFeedback feature="the VIP pass" />
    </div>
  );
}
