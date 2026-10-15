import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Users,
  Search,
  Filter,
  Download,
  Plus,
  Send,
  Sparkles,
  Phone,
  Mail,
  MapPin,
  Calendar,
  CheckCircle2,
  ChevronRight,
  ReceiptIndianRupee,
  Award,
  ExternalLink,
  MessageSquare,
  X,
  CreditCard,
  Building
} from 'lucide-react';
import { posApi } from '@/lib/api';
import { INITIAL_CUSTOMERS } from './customersMockData';

const money = (v) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(v || 0));

export default function CustomersDirectoryPage() {
  const navigate = useNavigate();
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
  const [searchQuery, setSearchQuery] = useState('');
  const [tierFilter, setTierFilter] = useState('ALL');
  const [unitFilter, setUnitFilter] = useState('ALL');
  const [toastMessage, setToastMessage] = useState(null);
  const [isAddCustomerOpen, setIsAddCustomerOpen] = useState(false);

  useEffect(() => {
    async function loadCustomers() {
      try {
        const invoices = await posApi.getInvoices();
        const list = Array.isArray(invoices) ? invoices : (invoices?.data || []);
        if (list.length > 0 && customers.length === 0) {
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
      } catch (e) {
        console.warn('Customer load fallback:', e);
      }
    }
    loadCustomers();
  }, []);

  // New customer form state
  const [newCust, setNewCust] = useState({
    name: '',
    phone: '',
    email: '',
    city: 'Puri, Odisha',
    tier: 'Bronze',
    primaryUnit: 'Spice Route Resto'
  });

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
        (c.id || '').toLowerCase().includes(q) ||
        (c.email || '').toLowerCase().includes(q);

      const matchTier = tierFilter === 'ALL' || (c.tier || '').toUpperCase() === tierFilter.toUpperCase();
      const matchUnit = unitFilter === 'ALL' || (c.primaryUnit || '').toLowerCase().includes(unitFilter.toLowerCase());

      return matchSearch && matchTier && matchUnit;
    });
  }, [customers, searchQuery, tierFilter, unitFilter]);

  // Aggregate stats safely
  const totalSpend = (customers || []).reduce((sum, c) => sum + (Number(c?.lifetimeSpend) || 0), 0);
  const totalPoints = (customers || []).reduce((sum, c) => sum + (Number(c?.pointsBalance) || 0), 0);
  const platinumCount = (customers || []).filter((c) => (c?.tier || '').toLowerCase() === 'platinum').length;
  const goldCount = (customers || []).filter((c) => (c?.tier || '').toLowerCase() === 'gold').length;

  const handleCreateCustomer = (e) => {
    e.preventDefault();
    if (!newCust.name || !newCust.phone) {
      showToast('Please provide both Customer Name and Mobile Number.');
      return;
    }
    const created = {
      id: `CUST-${Math.floor(1000 + Math.random() * 9000)}`,
      name: newCust.name,
      initials: newCust.name.split(' ').map((n) => n[0]).join('').substring(0, 2).toUpperCase(),
      phone: newCust.phone,
      email: newCust.email || `${newCust.name.toLowerCase().replace(/\s+/g, '.')}@example.com`,
      city: newCust.city,
      joinedDate: 'Today, 09 Oct 2026',
      tenure: 'New',
      verified: true,
      tier: newCust.tier,
      tierCode: newCust.tier.toLowerCase(),
      pointsBalance: 100,
      lifetimeSpend: 0,
      visitsCount: 1,
      avgOrderValue: 0,
      lastVisitDate: 'Just now',
      lastLocation: 'Counter Check-in',
      primaryUnit: newCust.primaryUnit,
      status: 'ACTIVE',
      tags: ['New Member'],
      preferredRoom: 'Standard Room',
      dietaryNotes: 'None specified',
      recentTransactions: [],
      vouchers: []
    };

    const updated = [created, ...customers];
    setCustomers(updated);
    localStorage.setItem('klyro_customers', JSON.stringify(updated));
    setIsAddCustomerOpen(false);
    setNewCust({ name: '', phone: '', email: '', city: 'Puri, Odisha', tier: 'Bronze', primaryUnit: 'Spice Route Resto' });
    showToast(`Added member ${created.name} (${created.id}) with 100 bonus welcome points!`);
  };

  const getTierBadgeStyle = (tier) => {
    switch ((tier || '').toLowerCase()) {
      case 'platinum':
        return 'bg-teal-100 text-teal-900 border-teal-300 font-black';
      case 'gold':
        return 'bg-yellow-100 text-yellow-900 border-yellow-300 font-bold';
      case 'silver':
        return 'bg-slate-200 text-slate-800 border-slate-300';
      default:
        return 'bg-amber-100 text-amber-800 border-amber-300';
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

      {/* Top Header Card */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 rounded-3xl bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 p-6 text-white shadow-xl shadow-slate-900/10 border border-slate-700/50">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="rounded bg-teal-500/20 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-teal-300 border border-teal-500/30">
              Multi-Unit CRM
            </span>
            <span className="text-slate-500">•</span>
            <span className="flex items-center gap-1.5 text-xs text-slate-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></span>
              Live Sync: All 3 Outlets (Hotel, Resto, Pharmacy)
            </span>
          </div>
          <h1 className="text-2xl font-black tracking-tight text-white">
            Customer Relationship & Loyalty Directory
          </h1>
          <p className="text-xs text-slate-400 max-w-2xl">
            Track guest profiles, loyalty tiers, points balances, and visit frequency across hotel stays, rooftop dining, and clinic visits.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={() => showToast('Exporting 1,842 customer dossiers to CSV...')}
            className="flex items-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-700 border border-slate-700 transition-colors"
          >
            <Download className="h-4 w-4 text-slate-400" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={() => navigate('/marketing/campaigns')}
            className="flex items-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-700 border border-slate-700 transition-colors"
          >
            <Send className="h-4 w-4 text-teal-400" />
            <span>Send Campaign</span>
          </button>
          <button
            onClick={() => setIsAddCustomerOpen(true)}
            className="flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-teal-600/20 hover:bg-teal-500 transition-all"
          >
            <Plus className="h-4 w-4" />
            <span>Add Member</span>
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
          <div className="mt-1 flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
            <span className="text-emerald-600 font-bold">+18 new</span> this week
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
            <span>VIP Tiers Ratio</span>
            <Award className="h-4 w-4 text-yellow-600" />
          </div>
          <div className="mt-2 text-2xl font-black text-yellow-700">{goldCount + platinumCount} VIPs</div>
          <div className="mt-1 text-[11px] font-semibold text-slate-500">
            {platinumCount} Platinum • {goldCount} Gold Members
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
            <span>Net Points Held</span>
            <Sparkles className="h-4 w-4 text-purple-600" />
          </div>
          <div className="mt-2 text-2xl font-black text-purple-700">{totalPoints.toLocaleString()} pts</div>
          <div className="mt-1 text-[11px] font-semibold text-slate-500">
            Valued at {money(totalPoints * 0.25)} liability
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
            <span>Lifetime CRM Spend</span>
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
            placeholder="Search by name, phone (+91), email, or #CUST-ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-10 pr-4 py-2 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Tier Filter */}
          <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-1">
            <span className="text-[11px] font-bold text-slate-500 px-2">Tier:</span>
            {['ALL', 'PLATINUM', 'GOLD', 'SILVER', 'BRONZE'].map((t) => (
              <button
                key={t}
                onClick={() => setTierFilter(t)}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-all ${
                  tierFilter === t ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {t === 'ALL' ? 'All' : t[0] + t.slice(1).toLowerCase()}
              </button>
            ))}
          </div>

          {/* Unit Filter */}
          <select
            value={unitFilter}
            onChange={(e) => setUnitFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            <option value="ALL">All Segments</option>
            <option value="Hotel">Hotel PMS & Suites</option>
            <option value="Spice Route">Spice Route Resto</option>
            <option value="Pharmacy">Sanjeevani Pharmacy</option>
          </select>
        </div>
      </div>

      {/* Customers Table */}
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50/80 text-[10px] font-black uppercase tracking-wider text-slate-500">
              <tr>
                <th className="p-4 pl-6">Customer / Member ID</th>
                <th className="p-4">Mobile & City</th>
                <th className="p-4">Loyalty Tier</th>
                <th className="p-4">Points Balance</th>
                <th className="p-4">Lifetime Spend</th>
                <th className="p-4">Visits / Frequency</th>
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
                      <p className="text-sm font-bold text-slate-800">No Customers Found</p>
                      <p className="text-xs text-slate-400 max-w-sm">
                        {searchQuery || tierFilter !== 'ALL' || unitFilter !== 'ALL'
                          ? 'No customer records match your filter criteria.'
                          : 'No customers registered yet. Click "Add Member" to enroll your first customer or process sales in POS.'}
                      </p>
                      <button
                        onClick={() => setIsAddCustomerOpen(true)}
                        className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-500 shadow-md transition-all"
                      >
                        <Plus className="h-4 w-4" />
                        <span>Add Member</span>
                      </button>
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
                            <span>{cust.name || 'Unnamed Customer'}</span>
                            {cust.tier === 'Platinum' && <Sparkles className="h-3.5 w-3.5 text-teal-600" />}
                          </Link>
                          <div className="text-[11px] font-mono text-slate-400">{cust.id}</div>
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="font-semibold text-slate-900">{cust.phone || 'N/A'}</div>
                      <div className="text-[11px] text-slate-400">{cust.city || 'Local'}</div>
                    </td>
                    <td className="p-4">
                      <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] border ${getTierBadgeStyle(cust.tier)}`}>
                        <Award className="h-3 w-3" />
                        <span>{cust.tier || 'Bronze'} VIP</span>
                      </span>
                    </td>
                    <td className="p-4 font-black text-slate-900 text-sm">
                      <span className="flex items-center gap-1 text-purple-700">
                        <Sparkles className="h-3.5 w-3.5" />
                        {Number(cust.pointsBalance || 0).toLocaleString()} pts
                      </span>
                    </td>
                    <td className="p-4 font-black text-slate-900">
                      {money(cust.lifetimeSpend)}
                    </td>
                    <td className="p-4">
                      <div className="font-bold text-slate-900">{cust.visitsCount || 1} visits</div>
                      <div className="text-[10px] text-slate-400">{cust.primaryUnit || 'General'}</div>
                    </td>
                    <td className="p-4 text-slate-500 text-[11px]">
                      {cust.lastVisitDate || 'Recent'}
                    </td>
                    <td className="p-4 pr-6 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => showToast(`Sending WhatsApp loyalty greeting to ${cust.name}...`)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-emerald-600 transition-colors"
                          title="Send WhatsApp Ping"
                        >
                          <MessageSquare className="h-4 w-4" />
                        </button>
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

      {/* Add Customer Modal */}
      {isAddCustomerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-teal-600" />
                <h3 className="font-bold text-slate-900">Enroll New Customer / Member</h3>
              </div>
              <button onClick={() => setIsAddCustomerOpen(false)} className="rounded-lg p-1 hover:bg-slate-100 text-slate-400">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateCustomer} className="mt-4 space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700">Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ramesh Mohanty"
                  value={newCust.name}
                  onChange={(e) => setNewCust({ ...newCust, name: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700">Mobile Number (+91) *</label>
                <input
                  type="tel"
                  required
                  placeholder="+91 98610 XXXXX"
                  value={newCust.phone}
                  onChange={(e) => setNewCust({ ...newCust, phone: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700">Email Address (Optional)</label>
                <input
                  type="email"
                  placeholder="guest@example.com"
                  value={newCust.email}
                  onChange={(e) => setNewCust({ ...newCust, email: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700">Membership Tier</label>
                  <select
                    value={newCust.tier}
                    onChange={(e) => setNewCust({ ...newCust, tier: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500"
                  >
                    <option value="Bronze">Bronze (Base)</option>
                    <option value="Silver">Silver Explorer</option>
                    <option value="Gold">Gold VIP</option>
                    <option value="Platinum">Platinum VIP</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700">Enrolling Outlet</label>
                  <select
                    value={newCust.primaryUnit}
                    onChange={(e) => setNewCust({ ...newCust, primaryUnit: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500"
                  >
                    <option value="Kalinga Residency">Hotel Reception</option>
                    <option value="Spice Route Resto">Rooftop Restaurant</option>
                    <option value="Sanjeevani Pharmacy">Pharmacy & Clinic</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddCustomerOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-teal-600 text-xs font-black text-white hover:bg-teal-500 shadow-md shadow-teal-600/20"
                >
                  Confirm & Credit 100 Pts
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
