import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  RefreshCw,
  Search,
  Settings2,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import PageBreadcrumbTrail from '@/shared/components/layout/PageBreadcrumbTrail';
import { loadCustomerDirectory } from '@/modules/customers/api/customersApi';
import { loyaltyApi } from '@/modules/loyalty/api/loyaltyApi';
import { vipPassApi } from '@/modules/loyalty/api/vipPassApi';
import { useAuthStore } from '@/store/authStore';

const formatInr = (value) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

const formatDate = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const STATUS_STYLES = {
  ACTIVE: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  EXPIRED: 'bg-amber-50 text-amber-800 border-amber-200',
  REVOKED: 'bg-rose-50 text-rose-800 border-rose-200',
  EXHAUSTED: 'bg-slate-100 text-slate-700 border-slate-200',
  REGULAR: 'bg-slate-100 text-slate-600 border-slate-200',
};

export default function LoyaltyDirectoryPage({ basePath = '/loyalty' }) {
  const { user } = useAuthStore();
  const businessId = user?.businessId || user?.business?.id || user?.memberships?.[0]?.business?.id;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [vipConfig, setVipConfig] = useState(null);
  const [vipStats, setVipStats] = useState(null);
  const [vipPasses, setVipPasses] = useState([]);
  const [directoryCustomers, setDirectoryCustomers] = useState([]);

  const [tab, setTab] = useState('ALL_VIP'); // ALL_VIP | ACTIVE | INACTIVE | APPROACHING
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [copiedPass, setCopiedPass] = useState('');
  const [actionBusy, setActionBusy] = useState(false);
  const [notice, setNotice] = useState('');

  const showNotice = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 3500);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [cfgRes, passesRes, dirRes] = await Promise.all([
        vipPassApi.getConfig().catch(() => null),
        vipPassApi.listPasses().catch(() => ({ passes: [], stats: {} })),
        loadCustomerDirectory().catch(() => []),
      ]);
      setVipConfig(cfgRes);
      setVipPasses(Array.isArray(passesRes?.passes) ? passesRes.passes : []);
      setVipStats(passesRes?.stats || null);
      setDirectoryCustomers(Array.isArray(dirRes) ? dirRes : []);
    } catch (err) {
      setError(err?.message || 'Unable to load VIP customers.');
    } finally {
      setLoading(false);
    }
  }, [businessId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Index directory customers by customerId and phone for merging points/visits
  const dirById = useMemo(() => {
    const map = new Map();
    directoryCustomers.forEach((c) => {
      if (c.id) map.set(c.id, c);
    });
    return map;
  }, [directoryCustomers]);

  const vipCustomerIds = useMemo(
    () => new Set(vipPasses.map((p) => p.customerId).filter(Boolean)),
    [vipPasses],
  );

  // Unified rows for VIP customers
  const vipRows = useMemo(() => {
    return vipPasses.map((pass) => {
      const dir = dirById.get(pass.customerId);
      const initials = (pass.holderName || 'VP')
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0].toUpperCase())
        .join('');
      const benefitText =
        pass.discountType === 'FLAT'
          ? `${formatInr(pass.discountValue)} off / visit`
          : `${Number(pass.discountValue || 0)}% off / visit`;
      return {
        rowId: pass.id,
        passId: pass.id,
        customerId: pass.customerId,
        isVip: true,
        name: pass.holderName || dir?.name || 'VIP Guest',
        initials: initials || 'VP',
        phone: pass.holderPhone || dir?.phone || '—',
        email: pass.holderEmail || dir?.email || '',
        passNumber: pass.passNumber,
        passName: pass.passName || 'VIP Pass',
        status: pass.effectiveStatus || pass.status || 'ACTIVE',
        spend: Number(pass.qualifyingSpend ?? dir?.lifetimeSpend ?? 0),
        visitsUsed: Number(pass.visitsUsed ?? 0),
        maxVisits: pass.maxVisits,
        totalVisits: Number(dir?.visitsCount ?? pass.visitsUsed ?? 0),
        pointsBalance: Number(dir?.pointsBalance ?? 0),
        benefitText,
        validUntil: pass.validUntil,
        unlockedAt: pass.unlockedAt,
        lastUsedAt: pass.lastUsedAt,
      };
    });
  }, [vipPasses, dirById]);

  // Regular customers who have spend > 0 and are working toward VIP threshold
  const threshold = Number(vipConfig?.minSpendThreshold ?? 10000);
  const approachingRows = useMemo(() => {
    return directoryCustomers
      .filter((c) => !vipCustomerIds.has(c.id))
      .map((c) => {
        const spend = Number(c.lifetimeSpend || 0);
        const pct = threshold > 0 ? Math.min(99, Math.round((spend / threshold) * 100)) : 0;
        return {
          rowId: `reg-${c.id}`,
          passId: null,
          customerId: c.id,
          isVip: false,
          name: c.name || 'Guest',
          initials: c.initials || (c.name ? c.name.slice(0, 2).toUpperCase() : 'GU'),
          phone: c.phone || '—',
          email: c.email || '',
          passNumber: null,
          passName: 'Regular Guest',
          status: 'REGULAR',
          spend,
          visitsUsed: 0,
          maxVisits: null,
          totalVisits: Number(c.visitsCount || 0),
          pointsBalance: Number(c.pointsBalance || 0),
          benefitText: `${pct}% to VIP (${formatInr(Math.max(0, threshold - spend))} left)`,
          validUntil: null,
          unlockedAt: null,
          lastUsedAt: c.lastVisit || null,
          progressPct: pct,
        };
      })
      .sort((a, b) => b.spend - a.spend);
  }, [directoryCustomers, vipCustomerIds, threshold]);

  const visibleRows = useMemo(() => {
    let source = vipRows;
    if (tab === 'ACTIVE') {
      source = vipRows.filter((r) => r.status === 'ACTIVE');
    } else if (tab === 'INACTIVE') {
      source = vipRows.filter((r) => r.status !== 'ACTIVE');
    } else if (tab === 'APPROACHING') {
      source = approachingRows;
    }

    const q = searchQuery.trim().toLowerCase();
    if (!q) return source;
    return source.filter(
      (r) =>
        (r.name || '').toLowerCase().includes(q) ||
        (r.phone || '').toLowerCase().includes(q) ||
        (r.email || '').toLowerCase().includes(q) ||
        (r.passNumber || '').toLowerCase().includes(q),
    );
  }, [tab, vipRows, approachingRows, searchQuery]);

  const selectedRow = useMemo(
    () => visibleRows.find((r) => r.rowId === selectedId) || visibleRows[0] || null,
    [visibleRows, selectedId],
  );

  const totalVipSpend = useMemo(
    () => vipRows.reduce((sum, r) => sum + Number(r.spend || 0), 0),
    [vipRows],
  );

  const handleCopyPass = (passNumber) => {
    if (!passNumber) return;
    navigator.clipboard?.writeText(passNumber);
    setCopiedPass(passNumber);
    setTimeout(() => setCopiedPass(''), 1800);
  };

  const handlePassStatus = async (passId, action, extendDays) => {
    if (!passId || actionBusy) return;
    setActionBusy(true);
    try {
      await vipPassApi.updatePassStatus(passId, {
        action,
        ...(extendDays ? { extendDays } : {}),
      });
      showNotice(`VIP Pass updated (${action.toLowerCase()}).`);
      await loadData();
    } catch (err) {
      setError(err?.message || 'Failed to update pass status.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleAdjustPoints = async (customerId, points) => {
    if (!customerId || actionBusy) return;
    setActionBusy(true);
    try {
      await loyaltyApi.adjustLoyalty({
        customerId,
        points,
        reason: 'Manual VIP Guest Reward',
      });
      showNotice(`Added +${points} loyalty points.`);
      await loadData();
    } catch (err) {
      setError(err?.message || 'Could not adjust points.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleExportCsv = () => {
    const header = ['Name', 'Phone', 'Pass Number', 'Status', 'Spend (INR)', 'Benefit', 'Valid Until', 'Points'];
    const lines = visibleRows.map((r) =>
      [
        `"${(r.name || '').replace(/"/g, '""')}"`,
        `"${r.phone || ''}"`,
        r.passNumber || 'Regular',
        r.status,
        r.spend,
        `"${r.benefitText}"`,
        r.validUntil ? formatDate(r.validUntil) : '',
        r.pointsBalance,
      ].join(','),
    );
    const blob = new Blob([[header.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vip-customers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <PageBreadcrumbTrail className="text-xs font-medium text-slate-500 mb-2">
            <span>VIP Loyalty &amp; Offers</span>
            <span>/</span>
            <span className="text-slate-900 font-semibold">VIP Customers</span>
          </PageBreadcrumbTrail>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            VIP Customers
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            All guests who hold an issued VIP Pass, their verified redemption history, and regular guests approaching VIP status.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={visibleRows.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <Link
            to={`${basePath}/vip-pass`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-900"
          >
            <Settings2 className="h-3.5 w-3.5" />
            <span>VIP Pass Rules</span>
          </Link>
        </div>
      </div>

      {notice && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700">
          {error}
        </div>
      )}

      {/* Clean 4-Column Metric Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-slate-500">Active VIP Customers</div>
          <div className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
            {vipStats?.activePasses ?? vipRows.filter((r) => r.status === 'ACTIVE').length}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            {vipRows.length} total passes issued
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-slate-500">VIP Qualifying Spend</div>
          <div className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
            {formatInr(totalVipSpend)}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            Across all VIP pass holders
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-slate-500">Verified Redemptions</div>
          <div className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
            {vipStats?.totalRedemptions ?? 0}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            {formatInr(vipStats?.totalDiscountGiven ?? 0)} total discount given
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Unlock Threshold</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold border ${
                vipConfig?.enabled
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-slate-100 text-slate-500 border-slate-200'
              }`}
            >
              {vipConfig?.enabled ? 'Active' : 'Paused'}
            </span>
          </div>
          <div className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
            {formatInr(threshold)}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            {approachingRows.length} regular guests tracked
          </div>
        </div>
      </div>

      {/* Filter Bar + Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1 w-fit">
          {[
            { id: 'ALL_VIP', label: `All VIPs (${vipRows.length})` },
            { id: 'ACTIVE', label: `Active (${vipRows.filter((r) => r.status === 'ACTIVE').length})` },
            { id: 'INACTIVE', label: `Expired / Revoked (${vipRows.filter((r) => r.status !== 'ACTIVE').length})` },
            { id: 'APPROACHING', label: `Approaching VIP (${approachingRows.length})` },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                tab === item.id
                  ? 'bg-white text-slate-900 shadow-2xs border border-slate-200/80'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-80">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search name, phone, or Pass #..."
            className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none"
          />
        </div>
      </div>

      {/* Main Split: Structured Table + Customer Dossier */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: VIP Customers Table */}
        <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  <th className="py-3 pl-4 pr-3">Customer</th>
                  <th className="py-3 px-3">Pass Number</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Spend</th>
                  <th className="py-3 px-3">Benefit / Progress</th>
                  <th className="py-3 pl-3 pr-4 text-right">Valid Until</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      Loading VIP customers...
                    </td>
                  </tr>
                ) : visibleRows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 px-6 text-center">
                      <Users className="h-6 w-6 text-slate-300 mx-auto mb-2" />
                      <div className="text-sm font-semibold text-slate-800">
                        {tab === 'APPROACHING'
                          ? 'No regular guests found yet'
                          : 'No VIP customers yet'}
                      </div>
                      <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                        {tab === 'APPROACHING'
                          ? 'Guests appear here automatically after their first hotel booking or settled bill.'
                          : `Guests start as Regular Guests and automatically receive a VIP Pass once their settled spend reaches ${formatInr(threshold)}.`}
                      </p>
                      <Link
                        to={`${basePath}/vip-pass`}
                        className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Settings2 className="h-3.5 w-3.5" />
                        <span>Configure VIP Spend Rules</span>
                      </Link>
                    </td>
                  </tr>
                ) : (
                  visibleRows.map((row) => {
                    const isSelected = selectedRow?.rowId === row.rowId;
                    return (
                      <tr
                        key={row.rowId}
                        onClick={() => setSelectedId(row.rowId)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-emerald-50/50' : 'hover:bg-slate-50/70'
                        }`}
                      >
                        <td className="py-3 pl-4 pr-3">
                          <div className="flex items-center gap-2.5">
                            <div
                              className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                                row.isVip
                                  ? 'bg-emerald-900 text-white'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {row.initials}
                            </div>
                            <div className="min-w-0">
                              <div className="font-semibold text-slate-900 truncate">{row.name}</div>
                              <div className="text-[11px] text-slate-500 font-mono">{row.phone}</div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          {row.passNumber ? (
                            <span className="font-mono text-xs font-semibold text-slate-900">
                              {row.passNumber}
                            </span>
                          ) : (
                            <span className="text-slate-400">Not unlocked</span>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${
                              STATUS_STYLES[row.status] || STATUS_STYLES.REGULAR
                            }`}
                          >
                            {row.status}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right font-semibold text-slate-900 tabular-nums">
                          {formatInr(row.spend)}
                        </td>
                        <td className="py-3 px-3 text-slate-600">
                          {row.isVip ? (
                            <span className="font-medium text-emerald-800">{row.benefitText}</span>
                          ) : (
                            <div className="w-36 space-y-1">
                              <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                                <div
                                  className="h-full bg-emerald-700 rounded-full"
                                  style={{ width: `${row.progressPct || 0}%` }}
                                />
                              </div>
                              <div className="text-[10px] text-slate-500">{row.benefitText}</div>
                            </div>
                          )}
                        </td>
                        <td className="py-3 pl-3 pr-4 text-right text-slate-500 tabular-nums">
                          {row.validUntil ? formatDate(row.validUntil) : '—'}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Structured Inspector Panel */}
        <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-5 space-y-5">
          {selectedRow ? (
            <>
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`h-11 w-11 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${
                      selectedRow.isVip ? 'bg-emerald-900 text-white' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {selectedRow.initials}
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-slate-900 truncate">{selectedRow.name}</h2>
                    <div className="text-xs text-slate-500 font-mono">{selectedRow.phone}</div>
                  </div>
                </div>
                {selectedRow.customerId && (
                  <Link
                    to={`/customers/${selectedRow.customerId}`}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 shrink-0"
                  >
                    <span>Profile</span>
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                )}
              </div>

              {/* Pass Number Box */}
              {selectedRow.isVip ? (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      {selectedRow.passName}
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${
                        STATUS_STYLES[selectedRow.status] || STATUS_STYLES.ACTIVE
                      }`}
                    >
                      {selectedRow.status}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-lg font-bold text-slate-900">
                      {selectedRow.passNumber}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyPass(selectedRow.passNumber)}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      {copiedPass === selectedRow.passNumber ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-700" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
                    <span>Original holder re-verification required at checkout</span>
                  </div>
                </div>
              ) : (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                    <span>VIP Unlock Progress</span>
                    <span>{selectedRow.progressPct || 0}%</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className="h-full bg-emerald-700 rounded-full"
                      style={{ width: `${selectedRow.progressPct || 0}%` }}
                    />
                  </div>
                  <div className="text-xs text-slate-500">
                    {formatInr(selectedRow.spend)} spent of {formatInr(threshold)} required
                  </div>
                </div>
              )}

              {/* Key Facts */}
              <dl className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg border border-slate-100 p-3">
                  <dt className="text-slate-500">Lifetime Spend</dt>
                  <dd className="mt-0.5 text-sm font-bold text-slate-900 tabular-nums">
                    {formatInr(selectedRow.spend)}
                  </dd>
                </div>
                <div className="rounded-lg border border-slate-100 p-3">
                  <dt className="text-slate-500">Loyalty Points</dt>
                  <dd className="mt-0.5 text-sm font-bold text-slate-900 tabular-nums">
                    {selectedRow.pointsBalance.toLocaleString('en-IN')} pts
                  </dd>
                </div>
                {selectedRow.isVip && (
                  <>
                    <div className="rounded-lg border border-slate-100 p-3">
                      <dt className="text-slate-500">Per-Visit Benefit</dt>
                      <dd className="mt-0.5 text-sm font-bold text-emerald-800">
                        {selectedRow.benefitText}
                      </dd>
                    </div>
                    <div className="rounded-lg border border-slate-100 p-3">
                      <dt className="text-slate-500">Valid Until</dt>
                      <dd className="mt-0.5 text-sm font-bold text-slate-900">
                        {formatDate(selectedRow.validUntil)}
                      </dd>
                    </div>
                  </>
                )}
              </dl>

              {/* Pass Actions */}
              {selectedRow.isVip && selectedRow.passId && (
                <div className="space-y-2 border-t border-slate-100 pt-4">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Pass Controls
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => handlePassStatus(selectedRow.passId, 'EXTEND', 90)}
                      className="rounded-lg border border-slate-200 bg-white py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                    >
                      +90 Days
                    </button>
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => handlePassStatus(selectedRow.passId, 'RENEW')}
                      className="rounded-lg border border-emerald-200 bg-emerald-50 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
                    >
                      Renew
                    </button>
                    <button
                      type="button"
                      disabled={actionBusy || selectedRow.status === 'REVOKED'}
                      onClick={() => handlePassStatus(selectedRow.passId, 'REVOKE')}
                      className="rounded-lg border border-rose-200 bg-rose-50 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                    >
                      Revoke
                    </button>
                  </div>
                </div>
              )}

              {/* Quick Points Override */}
              {selectedRow.customerId && (
                <div className="space-y-2 border-t border-slate-100 pt-4">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Quick Points Grant
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {[50, 100, 250].map((pts) => (
                      <button
                        key={pts}
                        type="button"
                        disabled={actionBusy}
                        onClick={() => handleAdjustPoints(selectedRow.customerId, pts)}
                        className="rounded-lg border border-slate-200 bg-white py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                      >
                        +{pts} pts
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="py-12 text-center space-y-2">
              <UserCheck className="h-6 w-6 text-slate-300 mx-auto" />
              <div className="text-sm font-semibold text-slate-700">Select a customer</div>
              <p className="text-xs text-slate-500">
                Click any row to inspect their VIP Pass number, validity, and points balance.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
