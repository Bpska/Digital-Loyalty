import PageBreadcrumbTrail from '@/shared/components/layout/PageBreadcrumbTrail';
import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Users,
  Search,
  Download,
  Send,
  Sparkles,
  CheckCircle2,
  ChevronRight,
  ReceiptIndianRupee,
  Award,
  Plus
} from 'lucide-react';
import { loadCustomerDirectory } from '@/modules/customers/api/customersApi';

const money = (v) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(v || 0));

export default function CustomersDirectoryPage() {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [toastMessage, setToastMessage] = useState(null);

  useEffect(() => {
    let alive = true;
    loadCustomerDirectory()
      .then((list) => alive && setCustomers(list))
      .catch((err) => alive && setError(err?.message || 'Failed to load customers'))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return customers.filter(
      (c) =>
        !q ||
        (c.name || '').toLowerCase().includes(q) ||
        (c.phone || '').includes(q) ||
        (c.id || '').toLowerCase().includes(q) ||
        (c.email || '').toLowerCase().includes(q)
    );
  }, [customers, searchQuery]);

  // Aggregate stats
  const totalSpend = customers.reduce((sum, c) => sum + c.lifetimeSpend, 0);
  const totalPoints = customers.reduce((sum, c) => sum + c.pointsBalance, 0);
  const totalRedeemed = customers.reduce((sum, c) => sum + c.lifetimeRedeemed, 0);

  const handleExportCsv = () => {
    if (customers.length === 0) {
      showToast('No customers to export yet.');
      return;
    }
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = [
      ['Customer ID', 'Name', 'Phone', 'Email', 'Points Balance', 'Lifetime Spend', 'Visits', 'Last Visit'],
      ...customers.map((c) => [c.id, c.name, c.phone, c.email, c.pointsBalance, c.lifetimeSpend, c.visitsCount, c.lastVisitDate])
    ];
    const blob = new Blob([rows.map((r) => r.map(esc).join(',')).join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'customers.csv';
    a.click();
    URL.revokeObjectURL(url);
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

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          Could not load customers: {error}
        </div>
      )}

      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-800 mb-1">
            <PageBreadcrumbTrail as="span" className="contents"><span>Customer & Loyalty</span>
            <span className="text-slate-300">/</span>
            <span className="text-teal-700 font-bold">Directory</span>
            <span className="text-slate-400">•</span></PageBreadcrumbTrail>
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 font-medium normal-case">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
              Live data from your business
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-black tracking-tight text-slate-900 flex items-center gap-2.5">
            <Users className="w-7 h-7 text-teal-600" />
            <span>Customer Relationship & Loyalty Directory</span>
          </h1>
          <p className="text-xs md:text-sm text-slate-500 mt-1 max-w-2xl">
            Track customer profiles, loyalty points balances, and visit frequency from your billing and loyalty records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={handleExportCsv}
            className="flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 border border-slate-300 shadow-xs transition-colors"
          >
            <Download className="h-4 w-4 text-slate-500" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={() => navigate('/marketing/campaigns')}
            className="flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 border border-slate-300 shadow-xs transition-colors"
          >
            <Send className="h-4 w-4 text-teal-600" />
            <span>Send Campaign</span>
          </button>
          <button
            type="button"
            disabled
            title="Customers are created from billing or the customer app. Manual enrollment has no backend endpoint yet."
            className="flex items-center gap-1.5 rounded-xl bg-teal-50 px-4 py-2 text-xs font-bold text-teal-800 border border-teal-200 cursor-not-allowed"
          >
            <Plus className="h-4 w-4" />
            <span>Add Member (auto-enrolled)</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Ribbon */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
            <span>Enrolled Customers</span>
            <Users className="h-4 w-4 text-teal-600" />
          </div>
          <div className="mt-2 text-2xl font-black text-slate-900">{customers.length.toLocaleString()} Members</div>
          <div className="mt-1 text-[11px] font-semibold text-slate-500">
            From loyalty wallets and billed invoices
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
            <span>Points Redeemed</span>
            <Award className="h-4 w-4 text-yellow-600" />
          </div>
          <div className="mt-2 text-2xl font-black text-yellow-700">{totalRedeemed.toLocaleString()} pts</div>
          <div className="mt-1 text-[11px] font-semibold text-slate-500">
            Lifetime redemptions across all wallets
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
            <span>Net Points Held</span>
            <Sparkles className="h-4 w-4 text-purple-600" />
          </div>
          <div className="mt-2 text-2xl font-black text-purple-700">{totalPoints.toLocaleString()} pts</div>
          <div className="mt-1 text-[11px] font-semibold text-slate-500">
            Current balance across all wallets
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
            <span>Billed Spend</span>
            <ReceiptIndianRupee className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-black text-emerald-700">{money(totalSpend)}</div>
          <div className="mt-1 text-[11px] font-semibold text-slate-500">
            Avg {money(customers?.length ? totalSpend / customers.length : 0)} per member
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 rounded-2xl bg-white p-4 shadow-sm border border-slate-200">
        <div className="flex-1 max-w-md relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by name, phone, email, or customer ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-10 pr-4 py-2 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>

      </div>

      {/* Customers Table */}
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50/80 text-[10px] font-black uppercase tracking-wider text-slate-500">
              <tr>
                <th className="p-4 pl-6">Customer / Member ID</th>
                <th className="p-4">Mobile & Email</th>
                <th className="p-4">Points Balance</th>
                <th className="p-4">Lifetime Spend</th>
                <th className="p-4">Visits / Avg Bill</th>
                <th className="p-4">Last Visit</th>
                <th className="p-4 pr-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-12 text-center text-slate-500">
                    <div className="flex flex-col items-center justify-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400">
                        <Users className="h-6 w-6" />
                      </div>
                      <p className="text-sm font-bold text-slate-800">
                        {loading ? 'Loading customers...' : 'No Customers Found'}
                      </p>
                      {!loading && (
                        <p className="text-xs text-slate-400 max-w-sm">
                          {searchQuery
                            ? 'No customer records match your search.'
                            : 'No customers yet. Customers appear here once they hold a loyalty wallet or are billed in POS.'}
                        </p>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((cust) => (
                  <tr key={cust.id} className="hover:bg-slate-50/60 transition-colors group">
                    <td className="p-4 pl-6">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-teal-50 border border-teal-200 text-teal-800 flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
                          {cust.initials || (cust.name ? cust.name.slice(0, 2).toUpperCase() : 'CU')}
                        </div>
                        <div>
                          <Link
                            to={`/customers/${cust.id}`}
                            className="font-bold text-slate-900 group-hover:text-teal-600 transition-colors flex items-center gap-1.5"
                          >
                            <span>{cust.name}</span>
                                                      </Link>
                          <div className="text-[11px] font-mono text-slate-400">{cust.id}</div>
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="font-semibold text-slate-900">{cust.phone || '—'}</div>
                      <div className="text-[11px] text-slate-400">{cust.email || '—'}</div>
                    </td>
                    <td className="p-4 font-black text-slate-900 text-sm">
                      <span className="flex items-center gap-1 text-purple-700">
                        <Sparkles className="h-3.5 w-3.5" />
                        {cust.pointsBalance.toLocaleString()} pts
                      </span>
                    </td>
                    <td className="p-4 font-black text-slate-900">
                      {money(cust.lifetimeSpend)}
                    </td>
                    <td className="p-4">
                      <div className="font-bold text-slate-900">{cust.visitsCount} visits</div>
                      <div className="text-[10px] text-slate-400">Avg {money(cust.avgOrderValue)}</div>
                    </td>
                    <td className="p-4 text-slate-500 text-[11px]">
                      {cust.lastVisitDate || '—'}
                    </td>
                    <td className="p-4 pr-6 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          to={`/customers/${cust.id}`}
                          className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800 transition-colors shadow-xs"
                        >
                          <span>Profile</span>
                          <ChevronRight className="h-3.5 w-3.5 text-teal-400" />
                        </Link>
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
  );
}
