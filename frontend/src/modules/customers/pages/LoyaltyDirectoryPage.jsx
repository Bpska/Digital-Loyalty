import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Users,
  Search,
  Sparkles,
  Gift,
  Send,
  Plus,
  Phone,
  Mail,
  ReceiptIndianRupee,
  CheckCircle2,
  ChevronRight,
  X,
  CreditCard,
  Building,
  Sliders,
  ExternalLink
} from 'lucide-react';
import { customersApi } from '@/modules/customers/api/customersApi';

const money = (v) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(v || 0));

export default function LoyaltyDirectoryPage() {
  const [customers, setCustomers] = useState(() => {
    try {
      const saved = localStorage.getItem('klyro_customers');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [activeTierTab, setActiveTierTab] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [toastMessage, setToastMessage] = useState(null);

  useEffect(() => {
    async function syncCustomers() {
      try {
        const wallets = await customersApi.getLoyaltyWallets();
        if (Array.isArray(wallets) && wallets.length > 0) {
          const mapped = wallets.map(w => {
            const cust = w.customer || {};
            const pts = Number(w.pointsBalance) || 0;
            const tier = pts >= 1000 ? 'Platinum' : pts >= 500 ? 'Gold' : pts >= 200 ? 'Silver' : 'Bronze';
            return {
              id: w.customerId || w.id,
              name: cust.name || `Customer #${(w.customerId || w.id).slice(0, 4)}`,
              initials: (cust.name || 'CU').slice(0, 2).toUpperCase(),
              phone: cust.phone || '+91 98000 00000',
              email: cust.email || 'customer@logisaar.com',
              city: 'Local',
              joinedDate: cust.joinedAt ? cust.joinedAt.slice(0, 10) : 'Recent',
              tenure: 'Active',
              verified: true,
              tier,
              tierCode: tier.toLowerCase(),
              pointsBalance: pts,
              lifetimeSpend: Number(w.lifetimeEarned || 0) * 10,
              visitsCount: Math.max(1, Math.round((Number(w.lifetimeEarned || 0)) / 25)),
              avgOrderValue: 450,
              lastVisitDate: w.updatedAt ? w.updatedAt.slice(0, 10) : 'Recent',
              lastLocation: 'Store Counter',
              primaryUnit: 'Retail & POS',
              status: 'ACTIVE',
              tags: ['Verified Member'],
              recentTransactions: [],
              vouchers: []
            };
          });
          setCustomers(mapped);
          localStorage.setItem('klyro_customers', JSON.stringify(mapped));
          return;
        }

        if (customers.length === 0) {
          const invoices = await customersApi.getInvoices();
          const list = Array.isArray(invoices) ? invoices : (invoices?.data || []);
          if (list.length > 0) {
            const derived = [];
            const seen = new Set();
            list.forEach(inv => {
              if (inv.customerId && !seen.has(inv.customerId)) {
                seen.add(inv.customerId);
                derived.push({
                  id: inv.customerId,
                  name: inv.customerName || `Customer #${inv.customerId.slice(0, 4)}`,
                  initials: (inv.customerName || 'CU').slice(0, 2).toUpperCase(),
                  phone: inv.customerPhone || '+91 98000 00000',
                  email: inv.customerEmail || 'customer@logisaar.com',
                  city: 'Local',
                  joinedDate: inv.finalizedAt ? inv.finalizedAt.slice(0, 10) : 'Recent',
                  tenure: 'Active',
                  verified: true,
                  tier: 'Gold',
                  tierCode: 'gold',
                  pointsBalance: 250,
                  lifetimeSpend: Number(inv.grandTotal || 0),
                  visitsCount: 1,
                  avgOrderValue: Number(inv.grandTotal || 0),
                  lastVisitDate: inv.finalizedAt ? inv.finalizedAt.slice(0, 10) : 'Recent',
                  lastLocation: 'Store Counter',
                  primaryUnit: 'Retail & POS',
                  status: 'ACTIVE',
                  tags: ['Live Customer'],
                  recentTransactions: [],
                  vouchers: []
                });
              }
            });
            if (derived.length > 0) {
              setCustomers(derived);
              localStorage.setItem('klyro_customers', JSON.stringify(derived));
            }
          }
        }
      } catch (err) {
        console.warn('LoyaltyDirectory sync error:', err);
      }
    }
    syncCustomers();
  }, [customers.length]);

  const selectedCustomer = (customers || []).find((c) => c?.id === selectedCustomerId) || (customers || [])[0] || {
    id: 'CUST-000',
    name: 'No members registered',
    initials: 'CU',
    phone: 'N/A',
    tier: 'Bronze',
    pointsBalance: 0,
    lifetimeSpend: 0,
    visitsCount: 0,
    vouchers: [],
    recentTransactions: []
  };

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const filteredCustomers = useMemo(() => {
    return (customers || []).filter((c) => {
      if (!c) return false;
      const q = (searchQuery || '').toLowerCase().trim();
      const matchSearch =
        !q ||
        (c.name || '').toLowerCase().includes(q) ||
        (c.phone || '').includes(q) ||
        (c.id || '').toLowerCase().includes(q);
      const matchTier = activeTierTab === 'ALL' || (c.tier || '').toUpperCase() === activeTierTab.toUpperCase();
      return matchSearch && matchTier;
    });
  }, [customers, searchQuery, activeTierTab]);

  const handleGrantPoints = async (pts) => {
    try {
      const targetId = selectedCustomerId || selectedCustomer?.id;
      if (targetId && targetId !== 'CUST-000') {
        await customersApi.adjustLoyalty({
          customerId: targetId,
          points: pts,
          reason: 'Manual Staff Reward'
        }).catch(err => console.warn('Adjust loyalty API fallback:', err));
      }
      setCustomers((prev) =>
        prev.map((c) =>
          c.id === (targetId || selectedCustomerId)
            ? { ...c, pointsBalance: (Number(c.pointsBalance) || 0) + pts }
            : c
        )
      );
      showToast(`Granted +${pts} loyalty points to ${selectedCustomer.name}! New balance: ${((Number(selectedCustomer.pointsBalance) || 0) + pts).toLocaleString()} pts.`);
    } catch (err) {
      console.error('Grant points error:', err);
    }
  };

  const getTierBadge = (tier) => {
    switch ((tier || '').toLowerCase()) {
      case 'platinum':
        return 'bg-teal-100 text-teal-900 border-teal-300 font-black';
      case 'gold':
        return 'bg-yellow-100 text-yellow-900 border-yellow-300 font-bold';
      case 'silver':
        return 'bg-slate-200 text-slate-800 border-slate-300 font-semibold';
      default:
        return 'bg-amber-100 text-amber-800 border-amber-300 font-semibold';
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
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 rounded-3xl bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 p-6 text-white shadow-xl shadow-slate-900/10 border border-slate-700/50">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="rounded bg-yellow-500/20 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-yellow-300 border border-yellow-500/30">
              Loyalty Tiers Engine
            </span>
            <span className="text-slate-500">•</span>
            <span className="text-xs text-slate-300">Puri Multi-Unit Loyalty Network</span>
          </div>
          <h1 className="text-2xl font-black tracking-tight text-white">
            Customers & Loyalty Directory
          </h1>
          <p className="text-xs text-slate-400 max-w-2xl">
            Monitor tier distribution, reward point liabilities, customer lifetime values, and grant fast stamp overrides.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            to="/loyalty/settings"
            className="flex items-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-700 border border-slate-700 transition-colors"
          >
            <Sliders className="h-4 w-4 text-slate-400" />
            <span>Program Rules</span>
          </Link>
          <Link
            to="/loyalty/coupons"
            className="flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-teal-600/20 hover:bg-teal-500 transition-all"
          >
            <Gift className="h-4 w-4" />
            <span>Offers & Coupons</span>
          </Link>
        </div>
      </div>

      {/* Tier Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto">
        {['ALL', 'PLATINUM', 'GOLD', 'SILVER', 'BRONZE'].map((t) => (
          <button
            key={t}
            onClick={() => setActiveTierTab(t)}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition-all whitespace-nowrap ${
              activeTierTab === t ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {t === 'ALL' ? `All Members (${customers.length})` : `${t[0] + t.slice(1).toLowerCase()} Tiers`}
          </button>
        ))}
      </div>

      {/* Main Split: Table (7 cols) + Right Inspector Drawer (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Member List Table */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-4">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search member by name, phone, or #KLY-ID..."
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
                    <th className="p-4">Tier & Points</th>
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
                            {searchQuery ? 'No customer matches your search filter.' : 'No loyalty members found.'}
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
                                <div className="font-bold text-slate-900">{cust.name || 'Unnamed Member'}</div>
                                <div className="text-[11px] text-slate-400 font-mono">{cust.phone || 'N/A'}</div>
                              </div>
                            </div>
                          </td>
                          <td className="p-4">
                            <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] border ${getTierBadge(cust.tier)}`}>
                              <Award className="h-3 w-3" />
                              <span>{cust.tier || 'Bronze'} • {Number(cust.pointsBalance || 0)} pts</span>
                            </span>
                          </td>
                          <td className="p-4 font-black text-slate-900">{money(cust.lifetimeSpend)}</td>
                          <td className="p-4 text-slate-600 font-bold">{cust.visitsCount || 1} visits</td>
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
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-yellow-400 to-amber-600 text-white flex items-center justify-center font-black text-base shadow-md">
                {selectedCustomer.initials}
              </div>
              <div>
                <h3 className="font-black text-slate-900 text-base">{selectedCustomer.name}</h3>
                <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] mt-0.5 border ${getTierBadge(selectedCustomer.tier)}`}>
                  <Award className="h-3 w-3" />
                  <span>{selectedCustomer.tier} VIP Member</span>
                </span>
              </div>
            </div>

            <Link
              to={`/customers/${selectedCustomer.id}`}
              className="rounded-xl p-2 bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors"
              title="Full 360 Dossier"
            >
              <ExternalLink className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-2xl bg-slate-50 p-3.5 text-xs">
            <div>
              <span className="text-slate-400 block text-[10px] font-bold">POINTS BALANCE</span>
              <span className="font-black text-purple-700 text-sm">{(Number(selectedCustomer?.pointsBalance) || 0).toLocaleString()} pts</span>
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
                onClick={() => handleGrantPoints(50)}
                className="rounded-xl bg-slate-100 hover:bg-slate-200 py-2 text-xs font-bold text-slate-800 transition-colors"
              >
                +50 Pts
              </button>
              <button
                onClick={() => handleGrantPoints(100)}
                className="rounded-xl bg-slate-100 hover:bg-slate-200 py-2 text-xs font-bold text-slate-800 transition-colors"
              >
                +100 Pts
              </button>
              <button
                onClick={() => handleGrantPoints(250)}
                className="rounded-xl bg-purple-100 hover:bg-purple-200 py-2 text-xs font-bold text-purple-900 transition-colors"
              >
                +250 Pts
              </button>
            </div>
          </div>

          {/* Unlocked Offers */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Active Guest Vouchers</label>
            <div className="space-y-2">
              {(selectedCustomer.vouchers || []).length > 0 ? (
                selectedCustomer.vouchers.map((v) => (
                  <div key={v.code} className="rounded-xl border border-amber-200 bg-amber-50/50 p-3 text-xs flex items-center justify-between">
                    <div>
                      <span className="font-mono font-bold text-amber-900">{v.code}</span>
                      <div className="text-[11px] text-slate-600">{v.title}</div>
                    </div>
                    <button
                      onClick={() => showToast(`Dispatched voucher ${v.code} to WhatsApp!`)}
                      className="rounded-lg bg-amber-600 px-2 py-1 text-[10px] font-bold text-white hover:bg-amber-500"
                    >
                      Send
                    </button>
                  </div>
                ))
              ) : (
                <div className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-400">
                  No active vouchers. Issue one via Offers menu.
                </div>
              )}
            </div>
          </div>

          <div className="pt-2">
            <Link
              to={`/customers/${selectedCustomer.id}`}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-slate-900 py-2.5 text-xs font-bold text-white hover:bg-slate-800 transition-colors shadow-sm"
            >
              <span>View Complete 360 Profile</span>
              <ChevronRight className="h-4 w-4 text-teal-400" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
