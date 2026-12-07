import { countSuffix } from '@/shared/utils/countDisplay';
import PageBreadcrumbTrail from '@/shared/components/layout/PageBreadcrumbTrail';
import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Users,
  ArrowLeft,
  Award,
  Phone,
  Mail,
  Calendar,
  Sparkles,
  ShoppingBag,
  CheckCircle2,
  Ticket,
  X,
  SlidersHorizontal
} from 'lucide-react';
import { loadCustomerDirectory, getCustomerWallet } from '@/modules/customers/api/customersApi';
import { loyaltyApi } from '@/modules/loyalty/api/loyaltyApi';

const money = (v) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(v || 0));

export default function CustomerProfilePage() {
  const { id } = useParams();

  const [customer, setCustomer] = useState(null);
  const [wallet, setWallet] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError('');
    Promise.all([loadCustomerDirectory(), getCustomerWallet(id)])
      .then(([list, walletRes]) => {
        if (!alive) return;
        setCustomer(list.find((c) => c.id === id) || null);
        setWallet(walletRes?.wallet || null);
      })
      .catch((err) => alive && setError(err?.message || 'Failed to load customer'))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [id, reloadKey]);

  const [activeTab, setActiveTab] = useState('TRANSACTIONS'); // 'TRANSACTIONS' | 'LEDGER' | 'VOUCHERS'
  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false);
  const [adjusting, setAdjusting] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  // Manual points form
  const [adjustForm, setAdjustForm] = useState({ type: 'ADD', amount: '', reason: '' });

  const pointsBalance = Number(wallet?.pointsBalance ?? customer?.pointsBalance ?? 0);
  const invoices = customer?.invoices || [];
  const ledger = wallet?.transactions || [];

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleAdjustPoints = async (e) => {
    e.preventDefault();
    const pts = Math.floor(Number(adjustForm.amount || 0));
    if (!pts || pts <= 0) {
      showToast('Enter a positive number of points.');
      return;
    }
    setAdjusting(true);
    try {
      await loyaltyApi.adjustLoyalty({
        customerId: customer.id,
        points: adjustForm.type === 'ADD' ? pts : -pts,
        reason: adjustForm.reason.trim() || 'Manual adjustment'
      });
      setIsAdjustModalOpen(false);
      setAdjustForm({ type: 'ADD', amount: '', reason: '' });
      setReloadKey((k) => k + 1);
      showToast('Points balance updated.');
    } catch (err) {
      showToast(err?.message || 'Could not adjust points.');
    } finally {
      setAdjusting(false);
    }
  };

  if (loading || error) {
    return (
      <div className="space-y-6 pb-16 font-sans">
        <Link
          to="/customers"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors shadow-xs"
        >
          <ArrowLeft className="h-4 w-4 text-teal-600" />
          <span>Back to Customers</span>
        </Link>
        {error ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            Could not load customer: {error}
          </div>
        ) : (
          <div className="p-16 text-center text-xs font-semibold text-slate-400">Loading customer...</div>
        )}
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="space-y-6 pb-16 font-sans">
        <div className="flex items-center gap-3">
          <Link
            to="/customers"
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors shadow-xs"
          >
            <ArrowLeft className="h-4 w-4 text-teal-600" />
            <span>Back to Customers</span>
          </Link>
        </div>
        <div className="p-16 text-center border border-dashed border-slate-200 rounded-3xl bg-white space-y-3">
          <Users className="w-12 h-12 text-slate-300 mx-auto" />
          <h2 className="text-base font-bold text-slate-800">Customer record not found</h2>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            No loyalty wallet or recent billed invoice exists for this customer ID.
          </p>
          <Link
            to="/customers"
            className="inline-block mt-2 px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 transition-colors shadow-xs"
          >
            Go to Customers Directory
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-16 font-sans">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-20 right-8 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-2xl border border-teal-500/30 animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="h-5 w-5 text-teal-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Breadcrumb & Live Sync */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <PageBreadcrumbTrail className="flex items-center gap-3">
          <Link
            to="/customers"
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors shadow-xs"
          >
            <ArrowLeft className="h-4 w-4 text-teal-600" />
            <span>Back to Customers</span>
          </Link>
          <span className="text-slate-300">/</span>
          <span className="text-xs font-bold text-slate-900">{customer.name}</span>
          <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-600">
            {customer.id}
          </span>
        </PageBreadcrumbTrail>

        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1.5 rounded-full bg-teal-50 border border-teal-200 px-3 py-1 text-[11px] font-bold text-teal-800">
            <span className="h-2 w-2 rounded-full bg-teal-500 animate-pulse"></span>
            Live data
          </span>
        </div>
      </div>

      {/* Header Profile Card */}
      <div className="relative overflow-hidden rounded-3xl bg-white p-6 md:p-8 text-slate-900 shadow-xs border border-slate-200">
        <div className="relative z-10 flex flex-col xl:flex-row xl:items-center justify-between gap-6">
          <div className="flex items-start md:items-center gap-5">
            <div className="relative shrink-0">
              <div className="h-20 w-20 rounded-2xl bg-amber-100 border border-amber-300 flex items-center justify-center font-black text-2xl text-amber-800 shadow-sm">
                {customer.initials}
              </div>
              <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-amber-500 text-white shadow">
                <Award className="h-3.5 w-3.5" />
              </span>
            </div>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-black tracking-tight text-slate-900">{customer.name}</h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-xs font-black text-amber-800">
                  <Award className="h-3.5 w-3.5 text-amber-600" />
                  <span>{wallet ? 'Loyalty Member' : 'No Loyalty Wallet'}</span>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-1 pt-1 text-xs text-slate-500">
                <span className="flex items-center gap-1.5 font-semibold text-slate-900">
                  <Phone className="h-3.5 w-3.5 text-teal-600" />
                  {customer.phone || '—'}
                </span>
                <span className="flex items-center gap-1.5 text-slate-500">
                  <Mail className="h-3.5 w-3.5 text-slate-400" />
                  {customer.email || '—'}
                </span>
                <span className="flex items-center gap-1.5 text-slate-500">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" />
                  Member since {customer.joinedDate || '—'}
                </span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={() => setIsAdjustModalOpen(true)}
              className="flex items-center gap-1.5 rounded-xl bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 border border-slate-300 shadow-xs transition-colors"
            >
              <SlidersHorizontal className="h-4 w-4 text-purple-600" />
              <span>Adjust Points</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI 4-Card Ribbon */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Lifetime Spend</div>
          <div className="mt-2 text-2xl font-black text-emerald-700">{money(customer.lifetimeSpend)}</div>
          <div className="mt-1 text-[11px] font-semibold text-slate-400">From the latest billed invoices</div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Visits</div>
          <div className="mt-2 text-2xl font-black text-slate-900">{customer.visitsCount} Invoices</div>
          <div className="mt-1 text-[11px] font-semibold text-slate-400">Avg {money(customer.avgOrderValue)} per visit</div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Active Points Balance</div>
          <div className="mt-2 text-2xl font-black text-purple-700">{pointsBalance.toLocaleString()} pts</div>
          <div className="mt-1 text-[11px] font-semibold text-purple-600 font-bold">
            Lifetime redeemed: {Number(wallet?.lifetimeRedeemed || 0).toLocaleString()} pts
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Lifetime Points Earned</div>
          <div className="mt-2 text-2xl font-black text-yellow-700">{Number(wallet?.lifetimeEarned || 0).toLocaleString()} pts</div>
          <div className="mt-1 text-[11px] font-semibold text-slate-500">
            Since joining the loyalty program
          </div>
        </div>
      </div>

      {/* Main 2-Column Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (8 cols): Tabs for History, Ledger, Vouchers */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
            <button
              onClick={() => setActiveTab('TRANSACTIONS')}
              className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
                activeTab === 'TRANSACTIONS' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <ShoppingBag className="h-4 w-4" />
              <span>Invoices {countSuffix(invoices.length)}</span>
            </button>
            <button
              onClick={() => setActiveTab('LEDGER')}
              className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
                activeTab === 'LEDGER' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Sparkles className="h-4 w-4" />
              <span>Points Statement Ledger</span>
            </button>
            <button
              onClick={() => setActiveTab('VOUCHERS')}
              className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
                activeTab === 'VOUCHERS' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Ticket className="h-4 w-4" />
              <span>Vouchers</span>
            </button>
          </div>

          {activeTab === 'TRANSACTIONS' && (
            <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
              {invoices.length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-xs font-semibold">
                  No billed invoices found for this customer yet.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {invoices.map((tx) => (
                    <div key={tx.id} className="p-4 hover:bg-slate-50/60 transition-colors flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                          <ShoppingBag className="h-5 w-5 text-teal-600" />
                        </div>
                        <div>
                          <div className="font-bold text-slate-900 text-xs flex items-center gap-2">
                            <span>{tx.channel || 'Counter'}</span>
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-600">{tx.docNo || '-'}</span>
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            {new Date(tx.finalizedAt || tx.createdAt).toLocaleString('en-IN')}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-black text-slate-900 text-sm">{money(tx.grandTotal)}</div>
                        <div className="text-[11px] font-semibold text-slate-500">{tx.status}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'LEDGER' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <span className="text-xs font-bold text-slate-700">Chronological Points Ledger</span>
                <span className="text-xs font-black text-purple-700">Balance: {pointsBalance.toLocaleString()} pts</span>
              </div>
              {ledger.length === 0 ? (
                <div className="p-6 text-center text-slate-400 text-xs font-semibold">
                  No points statement ledger entries logged yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {ledger.map((tx) => (
                    <div key={tx.id} className="flex items-center justify-between text-xs py-2 border-b border-slate-50 last:border-none">
                      <div>
                        <div className="font-bold text-slate-800">{tx.type} ({tx.sourceType})</div>
                        <div className="text-[10px] text-slate-400">{new Date(tx.createdAt).toLocaleString('en-IN')}</div>
                      </div>
                      <div className="text-right font-black">
                        <span className={Number(tx.points) >= 0 ? 'text-emerald-600' : 'text-purple-600'}>
                          {Number(tx.points) >= 0 ? '+' : ''}{tx.points} pts
                        </span>
                        <div className="text-[10px] font-semibold text-slate-400">Balance {tx.balanceAfter}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'VOUCHERS' && (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center text-slate-400 text-xs font-semibold">
              Customer vouchers are not available yet. No backend endpoint exists for them.
            </div>
          )}
        </div>

        {/* Right Column (4 cols): Contact details */}
        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <h3 className="font-bold text-slate-900 text-xs uppercase tracking-wider">Customer Details</h3>
            <div className="space-y-3 text-xs">
              <div>
                <span className="text-slate-400 block text-[10px] font-bold">LAST VISIT</span>
                <span className="font-semibold text-slate-800">{customer.lastVisitDate || '—'}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] font-bold">AVERAGE BILL</span>
                <span className="font-semibold text-slate-800">{money(customer.avgOrderValue)}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] font-bold">CUSTOMER ID</span>
                <span className="font-mono font-semibold text-slate-800 break-all">{customer.id}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Adjust Points Modal */}
      {isAdjustModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900">Manual Points Adjustment</h3>
              <button onClick={() => setIsAdjustModalOpen(false)} className="rounded-lg p-1 hover:bg-slate-100 text-slate-400">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleAdjustPoints} className="mt-4 space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700">Adjustment Type</label>
                <div className="grid grid-cols-2 gap-2 mt-1">
                  <button
                    type="button"
                    onClick={() => setAdjustForm({ ...adjustForm, type: 'ADD' })}
                    className={`rounded-xl py-2 text-xs font-bold border ${
                      adjustForm.type === 'ADD' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    + Credit Points
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdjustForm({ ...adjustForm, type: 'DEDUCT' })}
                    className={`rounded-xl py-2 text-xs font-bold border ${
                      adjustForm.type === 'DEDUCT' ? 'bg-rose-600 text-white border-rose-600' : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    - Deduct Points
                  </button>
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700">Points Value</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={adjustForm.amount}
                  onChange={(e) => setAdjustForm({ ...adjustForm, amount: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700">Reason / Audit Note</label>
                <textarea
                  rows={2}
                  required
                  minLength={3}
                  value={adjustForm.reason}
                  onChange={(e) => setAdjustForm({ ...adjustForm, reason: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAdjustModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={adjusting}
                  className="px-5 py-2 rounded-xl bg-teal-600 text-xs font-black text-white hover:bg-teal-500 shadow-md shadow-teal-600/20 disabled:opacity-60"
                >
                  {adjusting ? 'Saving...' : 'Save Points'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
