import PageBreadcrumbTrail from '@/shared/components/layout/PageBreadcrumbTrail';
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Users,
  Search,
  Download,
  Sparkles,
  CheckCircle2,
  ChevronRight,
  ReceiptIndianRupee,
  Award,
  RefreshCw,
  Settings,
  Ticket,
  BedDouble,
  PlusCircle,
  X,
  Phone,
  Mail,
} from 'lucide-react';
import { customersApi, loadCustomerDirectory } from '@/modules/customers/api/customersApi';
import { useAuthStore } from '@/shared/store/authStore';

const money = (v) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(v || 0));

const FILTERS = [
  { id: 'ALL', label: 'All Guests & Members' },
  { id: 'LOYALTY', label: 'Loyalty Wallets' },
  { id: 'HOTEL', label: 'Hotel Stays' },
  { id: 'VIP', label: 'Repeat Guests (2+)' },
];

export default function CustomersDirectoryPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const businessCategory = String(
    user?.business?.category || user?.businessCategory || '',
  ).toUpperCase();
  const isHotel = businessCategory.includes('HOTEL');

  const [customers, setCustomers] = useState([]);
  const [program, setProgram] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState(() => new URLSearchParams(window.location.search).get('q') || '');
  const [activeFilter, setActiveFilter] = useState('ALL');
  const [toastMessage, setToastMessage] = useState(null);

  // Adjust Points Modal
  const [adjustTarget, setAdjustTarget] = useState(null);
  const [adjustDelta, setAdjustDelta] = useState('100');
  const [adjustMode, setAdjustMode] = useState('ADD');
  const [adjusting, setAdjusting] = useState(false);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [list, prog] = await Promise.all([
        loadCustomerDirectory(),
        customersApi.getLoyaltyProgram(),
      ]);
      setCustomers(list);
      setProgram(prog);
    } catch (err) {
      setError(err?.message || 'Failed to load guest & loyalty directory');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return customers.filter((c) => {
      if (activeFilter === 'LOYALTY' && !c.hasWallet) return false;
      if (activeFilter === 'HOTEL' && !c.sources?.includes('HOTEL')) return false;
      if (activeFilter === 'VIP' && c.visitsCount < 2) return false;
      if (!q) return true;
      return (
        (c.name || '').toLowerCase().includes(q) ||
        (c.phone || '').toLowerCase().includes(q) ||
        (c.id || '').toLowerCase().includes(q) ||
        (c.email || '').toLowerCase().includes(q)
      );
    });
  }, [customers, searchQuery, activeFilter]);

  const totalSpend = customers.reduce((sum, c) => sum + c.lifetimeSpend, 0);
  const totalPoints = customers.reduce((sum, c) => sum + c.pointsBalance, 0);
  const totalRedeemed = customers.reduce((sum, c) => sum + c.lifetimeRedeemed, 0);
  const walletCount = customers.filter((c) => c.hasWallet).length;

  const handleExportCsv = () => {
    if (filteredCustomers.length === 0) {
      showToast('No guests to export right now.');
      return;
    }
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = [
      ['Member / Guest ID', 'Name', 'Phone', 'Email', 'Source', 'Points Balance', 'Lifetime Spend (INR)', 'Visits / Stays', 'Last Visit'],
      ...filteredCustomers.map((c) => [
        c.id,
        c.name,
        c.phone,
        c.email,
        (c.sources || []).join(' + '),
        c.pointsBalance,
        c.lifetimeSpend,
        c.visitsCount,
        c.lastVisitDate,
      ]),
    ];
    const blob = new Blob([rows.map((r) => r.map(esc).join(',')).join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = isHotel ? 'hotel-guests-loyalty.csv' : 'customers-loyalty.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${filteredCustomers.length} record(s) to CSV.`);
  };

  const handleAdjustPoints = async (e) => {
    e.preventDefault();
    if (!adjustTarget) return;
    const raw = Math.abs(parseInt(adjustDelta, 10) || 0);
    if (raw <= 0) {
      showToast('Enter a valid positive number of points.');
      return;
    }
    const points = adjustMode === 'DEDUCT' ? -raw : raw;
    setAdjusting(true);
    try {
      await customersApi.adjustLoyalty({
        customerId: adjustTarget.id,
        points,
        reason: points > 0 ? 'Points added from the customer list' : 'Points removed from the customer list',
      });
      showToast(
        `${points > 0 ? `+${points}` : points} points updated for ${adjustTarget.name}.`,
      );
      setAdjustTarget(null);
      await loadData();
    } catch (err) {
      showToast(err?.response?.data?.message || err?.message || 'Could not update points.');
    } finally {
      setAdjusting(false);
    }
  };

  const programCfg = program?.config && typeof program.config === 'object' ? program.config : {};
  const loyaltyType = String(programCfg.loyaltyType || 'POINTS').toUpperCase();

  return (
    <div className="space-y-5 pb-16 font-sans">
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 flex items-center gap-2 rounded-xl bg-[#09362B] px-4 py-3 text-sm font-semibold text-white shadow-xl border border-emerald-500/30">
          <CheckCircle2 className="h-4 w-4 text-emerald-300 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 mb-1">
            <PageBreadcrumbTrail as="span" className="contents">
              <span>{isHotel ? 'Hotel Loyalty' : 'Customer & Loyalty'}</span>
              <span className="text-slate-300">/</span>
              <span className="font-bold">Guests &amp; Members</span>
            </PageBreadcrumbTrail>
            <span className="inline-flex items-center gap-1.5 ml-2 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 border border-emerald-200">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Live Sync
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900">
            {isHotel ? 'Hotel Guests & Loyalty Directory' : 'Customer & Loyalty Directory'}
          </h1>
          <p className="text-sm text-slate-500 mt-1 max-w-2xl">
            {isHotel
              ? 'View every hotel guest, stay history, total spend, and loyalty points balance — automatically updated on every checkout.'
              : 'View enrolled customers, lifetime spend, visit frequency, and manage loyalty point balances.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 border border-slate-200 shadow-xs transition"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/loyalty/coupons')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 border border-slate-200 shadow-xs transition"
          >
            <Ticket className="h-3.5 w-3.5 text-emerald-700" />
            <span>Promo Codes</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 border border-slate-200 shadow-xs transition"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/loyalty/settings')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#09362B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D503C] shadow-xs transition"
          >
            <Settings className="h-3.5 w-3.5" />
            <span>Loyalty Rules</span>
          </button>
        </div>
      </div>

      {/* Active Loyalty Program Banner */}
      <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/60 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-[#09362B] text-white flex items-center justify-center shrink-0">
            <Award className="h-4 w-4" />
          </div>
          <div>
            <div className="text-sm font-bold text-emerald-950">
              {program?.isActive
                ? `${program.name || 'HeyLane Loyalty Program'} · Active`
                : 'Loyalty Program Not Configured Yet'}
            </div>
            <div className="text-xs text-emerald-800/90">
              {program?.isActive
                ? loyaltyType === 'STAMPS'
                  ? 'Stamp Card Mode · Guests earn 1 stamp automatically on every hotel checkout.'
                  : `Points Mode · Guests earn ${Number(program.earnPointsPerRupee || 1)} pt per ₹1 spent automatically on checkout (1 pt = ₹${Number(program.redemptionValuePerPoint || 0.25)}).`
                : 'Turn on your points or stamp program so guests automatically earn rewards when they check out.'}
            </div>
          </div>
        </div>
        <Link
          to="/loyalty/settings"
          className="text-xs font-bold text-[#09362B] hover:underline whitespace-nowrap"
        >
          {program?.isActive ? 'Edit Rules →' : 'Configure Now →'}
        </Link>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 flex items-center justify-between">
          <span>Could not load directory: {error}</span>
          <button type="button" onClick={loadData} className="underline font-bold text-xs">
            Retry
          </button>
        </div>
      )}

      {/* 4 Clean KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500">
            <span>{isHotel ? 'Total Guests' : 'Total Members'}</span>
            <Users className="h-4 w-4 text-emerald-700" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900">
            {customers.length.toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {walletCount} with active loyalty wallet
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500">
            <span>Points Available</span>
            <Sparkles className="h-4 w-4 text-emerald-700" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-emerald-900">
            {totalPoints.toLocaleString()} pts
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Held across all guest wallets
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500">
            <span>Points Redeemed</span>
            <Award className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-amber-700">
            {totalRedeemed.toLocaleString()} pts
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Lifetime reward redemptions
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500">
            <span>Total Guest Spend</span>
            <ReceiptIndianRupee className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900">
            {money(totalSpend)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Avg {money(customers.length ? totalSpend / customers.length : 0)} per guest
          </div>
        </div>
      </div>

      {/* Search + Filter Pills */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-2xl bg-white p-3.5 border border-slate-200">
        <div className="flex-1 max-w-md relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search guest by name, phone, email, or ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-2 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setActiveFilter(f.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                activeFilter === f.id
                  ? 'bg-[#09362B] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Guests & Loyalty Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="py-3.5 pl-5 pr-3">Guest / Member</th>
                <th className="py-3.5 px-3">Contact</th>
                <th className="py-3.5 px-3">Points Balance</th>
                <th className="py-3.5 px-3">Total Spend</th>
                <th className="py-3.5 px-3">{isHotel ? 'Stays / Visits' : 'Visits'}</th>
                <th className="py-3.5 px-3">Last Activity</th>
                <th className="py-3.5 pl-3 pr-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-14 px-6 text-center">
                    <div className="flex flex-col items-center justify-center gap-3 max-w-md mx-auto">
                      <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-700">
                        {isHotel ? <BedDouble className="h-6 w-6" /> : <Users className="h-6 w-6" />}
                      </div>
                      <p className="text-base font-bold text-slate-900">
                        {loading ? 'Loading guests and loyalty records...' : 'No guests found yet'}
                      </p>
                      {!loading && (
                        <>
                          <p className="text-xs text-slate-500 leading-relaxed">
                            {searchQuery || activeFilter !== 'ALL'
                              ? 'Try clearing your search or switching the filter above.'
                              : isHotel
                                ? 'Guests appear here automatically as soon as a room booking is created, checked in, or checked out — and loyalty points are credited automatically.'
                                : 'Customers appear here automatically once they hold a loyalty wallet or complete a bill.'}
                          </p>
                          {!searchQuery && activeFilter === 'ALL' && (
                            <div className="flex flex-wrap items-center justify-center gap-2 mt-1">
                              {isHotel && (
                                <button
                                  type="button"
                                  onClick={() => navigate('/hotel/front-desk')}
                                  className="rounded-xl bg-[#09362B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D503C]"
                                >
                                  Open Front Desk
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => navigate('/loyalty/settings')}
                                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                              >
                                Set Up Loyalty Rules
                              </button>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((cust) => (
                  <tr key={cust.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 pl-5 pr-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-center justify-center font-bold text-xs shrink-0">
                          {cust.initials}
                        </div>
                        <div>
                          <div className="font-bold text-slate-900 flex items-center gap-1.5">
                            <span>{cust.name}</span>
                            {cust.visitsCount >= 2 && (
                              <span className="rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                                Repeat
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            {(cust.sources || []).map((src) => (
                              <span
                                key={src}
                                className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600"
                              >
                                {src === 'HOTEL' ? 'Hotel Stay' : src === 'LOYALTY' ? 'Loyalty' : 'POS'}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="space-y-0.5 text-slate-600">
                        {cust.phone && (
                          <div className="flex items-center gap-1.5 font-medium text-slate-800">
                            <Phone className="h-3 w-3 text-slate-400" />
                            <span>{cust.phone}</span>
                          </div>
                        )}
                        {cust.email && (
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                            <Mail className="h-3 w-3 text-slate-400" />
                            <span>{cust.email}</span>
                          </div>
                        )}
                        {!cust.phone && !cust.email && <span className="text-slate-400">—</span>}
                      </div>
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="font-extrabold text-emerald-900">
                        {cust.pointsBalance.toLocaleString()} pts
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Earned {cust.lifetimeEarned.toLocaleString()} · Used {cust.lifetimeRedeemed.toLocaleString()}
                      </div>
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="font-bold text-slate-900">{money(cust.lifetimeSpend)}</div>
                      <div className="text-[11px] text-slate-400">
                        Avg {money(cust.avgOrderValue)}
                      </div>
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="font-bold text-slate-800">
                        {cust.staysCount > 0
                          ? `${cust.staysCount} ${cust.staysCount === 1 ? 'stay' : 'stays'}`
                          : `${cust.visitsCount} ${cust.visitsCount === 1 ? 'visit' : 'visits'}`}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-slate-600 font-medium">
                      {cust.lastVisitDate || '—'}
                    </td>
                    <td className="py-3.5 pl-3 pr-5 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        {cust.canAdjustPoints && (
                          <button
                            type="button"
                            onClick={() => {
                              setAdjustTarget(cust);
                              setAdjustMode('ADD');
                              setAdjustDelta('100');
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-900 hover:bg-emerald-100 transition"
                          >
                            <PlusCircle className="h-3.5 w-3.5" />
                            <span>Points</span>
                          </button>
                        )}
                        {cust.canAdjustPoints && (
                          <Link
                            to={`/customers/${cust.id}`}
                            className="inline-flex items-center gap-0.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 transition"
                          >
                            <span>Ledger</span>
                            <ChevronRight className="h-3.5 w-3.5" />
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Adjust Points Modal */}
      {adjustTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  Adjust Loyalty Points
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {adjustTarget.name} · Current balance:{' '}
                  <strong>{adjustTarget.pointsBalance.toLocaleString()} pts</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAdjustTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleAdjustPoints} className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setAdjustMode('ADD')}
                  className={`rounded-xl py-2 text-xs font-bold border transition ${
                    adjustMode === 'ADD'
                      ? 'bg-[#09362B] text-white border-[#09362B]'
                      : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  + Award Points
                </button>
                <button
                  type="button"
                  onClick={() => setAdjustMode('DEDUCT')}
                  className={`rounded-xl py-2 text-xs font-bold border transition ${
                    adjustMode === 'DEDUCT'
                      ? 'bg-rose-600 text-white border-rose-600'
                      : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  − Deduct Points
                </button>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Points Amount
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={adjustDelta}
                  onChange={(e) => setAdjustDelta(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAdjustTarget(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={adjusting}
                  className="rounded-xl bg-[#09362B] px-4 py-2 text-xs font-bold text-white hover:bg-[#0D503C] disabled:opacity-60"
                >
                  {adjusting ? 'Saving...' : 'Confirm Adjustment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
