import PageBreadcrumbTrail from '@/shared/components/layout/PageBreadcrumbTrail';
import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Users,
  Search,
  Gift,
  CheckCircle2,
  ChevronRight,
  Sliders,
  ExternalLink
} from 'lucide-react';
import { loadCustomerDirectory } from '@/modules/customers/api/customersApi';
import { loyaltyApi } from '@/modules/loyalty/api/loyaltyApi';
import { useAuthStore } from '@/store/authStore';
import LoyalCustomerFrequencyChart from '@/modules/dashboard/components/LoyalCustomerFrequencyChart';

const money = (v) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(v || 0));

export default function LoyaltyDirectoryPage({ basePath = '/loyalty' }) {
  const { user } = useAuthStore();
  const businessId = user?.businessId || user?.business?.id || user?.memberships?.[0]?.business?.id;
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [granting, setGranting] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [toastMessage, setToastMessage] = useState(null);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError('');
    setCustomers([]);
    loadCustomerDirectory()
      .then((list) => alive && setCustomers(list))
      .catch((err) => alive && setError(err?.message || 'Failed to load loyalty members'))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [businessId, reloadKey]);

  const selectedCustomer = customers.find((c) => c.id === selectedCustomerId) || customers[0] || null;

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
        (c.id || '').toLowerCase().includes(q)
    );
  }, [customers, searchQuery]);

  const handleGrantPoints = async (pts) => {
    if (!selectedCustomer || granting) return;
    setGranting(true);
    try {
      await loyaltyApi.adjustLoyalty({
        customerId: selectedCustomer.id,
        points: pts,
        reason: 'Manual Staff Reward'
      });
      setReloadKey((k) => k + 1);
      showToast(`Granted +${pts} loyalty points to ${selectedCustomer.name}.`);
    } catch (err) {
      showToast(err?.message || 'Could not grant points.');
    } finally {
      setGranting(false);
    }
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

      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-800 mb-1">
            <PageBreadcrumbTrail as="span" className="contents"><span>Customer & Loyalty</span>
            <span className="text-slate-300">/</span>
            <span className="text-amber-700 font-bold">VIP Members</span>
            <span className="text-slate-400">•</span></PageBreadcrumbTrail>
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 font-medium normal-case">
              <span className="h-2 w-2 rounded-full bg-amber-500"></span>
              Point Balances & Wallets
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-black tracking-tight text-slate-900 flex items-center gap-2.5">
            <Award className="w-7 h-7 text-amber-600" />
            <span>Customers & Loyalty Directory</span>
          </h1>
          <p className="text-xs md:text-sm text-slate-500 mt-1 max-w-2xl">
            Monitor loyalty wallets, point balances, customer spend, and grant fast point overrides.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            to={`${basePath}/settings`}
            className="flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 border border-slate-300 shadow-xs transition-colors"
          >
            <Sliders className="h-4 w-4 text-slate-500" />
            <span>Program Rules</span>
          </Link>
          <Link
            to={`${basePath}/coupons`}
            className="flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-teal-700 transition-all"
          >
            <Gift className="h-4 w-4" />
            <span>Offers & Coupons</span>
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          Could not load loyalty members: {error}
        </div>
      )}

      {/* Loyal Customer Visit Frequency Charting */}
      <LoyalCustomerFrequencyChart />

      {/* Main Split: Table (7 cols) + Right Inspector Drawer (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Member List Table */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-4">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search member by name, phone, or customer ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-2xl border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500 shadow-xs"
            />
          </div>

          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-100 bg-slate-50/80 text-[10px] font-black uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="p-4 pl-5">Member</th>
                    <th className="p-4">Points</th>
                    <th className="p-4">Spend</th>
                    <th className="p-4">Visits</th>
                    <th className="p-4 pr-5 text-right">Inspect</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {filteredCustomers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-slate-500">
                        <div className="flex flex-col items-center justify-center gap-2">
                          <Users className="h-6 w-6 text-slate-400" />
                          <div className="font-bold text-slate-700 text-xs">No Members Found</div>
                          <div className="text-[11px] text-slate-400">
                            {loading ? 'Loading members...' : searchQuery ? 'No customer matches your search filter.' : 'No loyalty members yet.'}
                          </div>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredCustomers.map((cust) => {
                      const isSelected = cust.id === selectedCustomerId;
                      return (
                        <tr
                          key={cust.id}
                          onClick={() => setSelectedCustomerId(cust.id)}
                          className={`cursor-pointer transition-colors ${
                            isSelected ? 'bg-teal-50/60 font-semibold' : 'hover:bg-slate-50/70'
                          }`}
                        >
                          <td className="p-4 pl-5">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-800 flex items-center justify-center font-bold text-xs shrink-0">
                                {cust.initials || (cust.name ? cust.name.slice(0, 2).toUpperCase() : 'CU')}
                              </div>
                              <div>
                                <div className="font-bold text-slate-900">{cust.name}</div>
                                <div className="text-[11px] text-slate-400 font-mono">{cust.phone || '—'}</div>
                              </div>
                            </div>
                          </td>
                          <td className="p-4">
                            <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] border bg-purple-50 text-purple-800 border-purple-200 font-semibold">
                              <Award className="h-3 w-3" />
                              <span>{cust.pointsBalance.toLocaleString()} pts</span>
                            </span>
                          </td>
                          <td className="p-4 font-black text-slate-900">{money(cust.lifetimeSpend)}</td>
                          <td className="p-4 text-slate-600 font-bold">{cust.visitsCount} visits</td>
                          <td className="p-4 pr-5 text-right">
                            <button
                              type="button"
                              className={`rounded-xl px-2.5 py-1 text-xs font-bold transition-all ${
                                isSelected ? 'bg-teal-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                              }`}
                            >
                              {isSelected ? 'Inspecting' : 'Select'}
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Column: Member Inspector Drawer */}
        <div className="lg:col-span-5 xl:col-span-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
          {selectedCustomer ? (
            <>
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-yellow-400 to-amber-600 text-white flex items-center justify-center font-black text-base shadow-md">
                {selectedCustomer.initials}
              </div>
              <div>
                <h3 className="font-black text-slate-900 text-base">{selectedCustomer.name}</h3>
                <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] mt-0.5 border bg-purple-50 text-purple-800 border-purple-200 font-semibold">
                  <Award className="h-3 w-3" />
                  <span>Loyalty Member</span>
                </span>
              </div>
            </div>

            <Link
              to={`/customers/${selectedCustomer.id}`}
              className="rounded-xl p-2 bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors"
              title="Full Customer Profile"
            >
              <ExternalLink className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-2xl bg-slate-50 p-3.5 text-xs">
            <div>
              <span className="text-slate-400 block text-[10px] font-bold">POINTS BALANCE</span>
              <span className="font-black text-purple-700 text-sm">{selectedCustomer.pointsBalance.toLocaleString()} pts</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] font-bold">LIFETIME SPEND</span>
              <span className="font-black text-emerald-700 text-sm">{money(selectedCustomer.lifetimeSpend)}</span>
            </div>
          </div>

          {/* Quick Point Grant Actions */}
          <div className="space-y-2">
            <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Fast Points Grant</label>
            <div className="grid grid-cols-3 gap-2">
              <button
                disabled={granting || loading}
                onClick={() => handleGrantPoints(50)}
                className="rounded-xl bg-slate-100 hover:bg-slate-200 py-2 text-xs font-bold text-slate-800 transition-colors"
              >
                +50 Pts
              </button>
              <button
                disabled={granting || loading}
                onClick={() => handleGrantPoints(100)}
                className="rounded-xl bg-slate-100 hover:bg-slate-200 py-2 text-xs font-bold text-slate-800 transition-colors"
              >
                +100 Pts
              </button>
              <button
                disabled={granting || loading}
                onClick={() => handleGrantPoints(250)}
                className="rounded-xl bg-purple-100 hover:bg-purple-200 py-2 text-xs font-bold text-purple-900 transition-colors"
              >
                +250 Pts
              </button>
            </div>
          </div>

          <div className="pt-2">
            <Link
              to={`/customers/${selectedCustomer.id}`}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-slate-900 py-2.5 text-xs font-bold text-white hover:bg-slate-800 transition-colors shadow-sm"
            >
              <span>View Complete Profile</span>
              <ChevronRight className="h-4 w-4 text-teal-400" />
            </Link>
          </div>
            </>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400">
              {loading ? 'Loading...' : 'Select a member to inspect once loyalty members exist.'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
