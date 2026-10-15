import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  User,
  ArrowLeft,
  Award,
  Phone,
  Mail,
  MapPin,
  Calendar,
  MessageSquare,
  Sparkles,
  ReceiptIndianRupee,
  CreditCard,
  ShoppingBag,
  Hotel,
  Pill,
  UtensilsCrossed,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Plus,
  Ticket,
  ChevronRight,
  X,
  Send,
  SlidersHorizontal,
  Gift
} from 'lucide-react';
import { loyaltyApi } from '@/lib/api';
import { INITIAL_CUSTOMERS } from './customersMockData';

const money = (v) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(v || 0));

export default function CustomerProfilePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const customerId = id || 'CUST-7821';

  // Read customer list from localStorage or fallback to empty list
  const customerList = useMemo(() => {
    try {
      const saved = localStorage.getItem('klyro_customers');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return [];
  }, []);

  const customer = useMemo(() => {
    const found = customerList.find((c) => c && (c.id === customerId || c.id === id)) || customerList[0] || null;
    if (!found) return null;

    const safeName = found?.name || 'Customer';
    const initials =
      found?.initials ||
      safeName
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase() ||
      'CU';

    return {
      id: found.id || customerId,
      name: safeName,
      initials,
      phone: found.phone || '—',
      email: found.email || '—',
      city: found.city || '—',
      joinedDate: found.joinedDate || 'Recent',
      tenure: found.tenure || 'Active',
      verified: found.verified !== false,
      tier: found.tier || 'Standard',
      tierCode: (found.tier || 'standard').toLowerCase(),
      pointsBalance: Number(found.pointsBalance ?? 0),
      lifetimeSpend: Number(found.lifetimeSpend ?? 0),
      visitsCount: Number(found.visitsCount ?? 0),
      avgOrderValue: Number(found.avgOrderValue ?? 0),
      lastVisitDate: found.lastVisitDate || '—',
      lastLocation: found.lastLocation || 'Main Store',
      primaryUnit: found.primaryUnit || 'Retail & POS',
      status: found.status || 'ACTIVE',
      tags: Array.isArray(found.tags) && found.tags.length > 0 ? found.tags : ['Customer'],
      preferredRoom: found.preferredRoom || '—',
      dietaryNotes: found.dietaryNotes || '—',
      recentTransactions: Array.isArray(found.recentTransactions) ? found.recentTransactions : [],
      vouchers: Array.isArray(found.vouchers) ? found.vouchers : []
    };
  }, [customerList, customerId, id]);

  const [activeTab, setActiveTab] = useState('TRANSACTIONS'); // 'TRANSACTIONS' | 'LEDGER' | 'VOUCHERS'
  const [pointsBalance, setPointsBalance] = useState(customer?.pointsBalance || 0);
  const [transactions, setTransactions] = useState(customer?.recentTransactions || []);
  const [vouchers, setVouchers] = useState(customer?.vouchers || []);
  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false);
  const [isWhatsAppModalOpen, setIsWhatsAppModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  // Manual points form
  const [adjustForm, setAdjustForm] = useState({
    type: 'ADD', // 'ADD' or 'DEDUCT'
    amount: '200',
    reason: 'Complimentary loyalty adjustment'
  });

  // WhatsApp form
  const [whatsappMessage, setWhatsappMessage] = useState(
    customer ? `Hello ${customer.name}! You currently hold ${customer.pointsBalance} reward points.` : ''
  );

  // Sync state reactively whenever customer changes
  useEffect(() => {
    if (customer) {
      setPointsBalance(customer.pointsBalance);
      setTransactions(customer.recentTransactions);
      setVouchers(customer.vouchers);
      setWhatsappMessage(
        `Hello ${customer.name}! You currently hold ${customer.pointsBalance} reward points.`
      );
    }
  }, [customer]);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleAdjustPoints = (e) => {
    e.preventDefault();
    const pts = Number(adjustForm.amount || 0);
    const newBal = adjustForm.type === 'ADD' ? pointsBalance + pts : Math.max(0, pointsBalance - pts);
    setPointsBalance(newBal);

    const newTxn = {
      id: `TXN-${Math.floor(1000 + Math.random() * 9000)}`,
      date: 'Today, Just now',
      outlet: 'Front Desk Administration',
      billNo: '#ADJ-MANUAL',
      amount: 0,
      pointsEarned: adjustForm.type === 'ADD' ? pts : 0,
      pointsRedeemed: adjustForm.type === 'DEDUCT' ? pts : 0,
      status: 'PAID'
    };

    setTransactions([newTxn, ...transactions]);
    setIsAdjustModalOpen(false);
    showToast(`Points balance updated to ${newBal.toLocaleString()} pts!`);
  };

  const handleSendWhatsApp = (e) => {
    e.preventDefault();
    setIsWhatsAppModalOpen(false);
    showToast(`WhatsApp message dispatched to ${customer?.phone || 'customer'}!`);
  };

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
            This customer is not yet enrolled in your directory. You can add them from the Customers directory.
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
        <div className="flex items-center gap-3">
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
        </div>

        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1.5 rounded-full bg-teal-50 border border-teal-200 px-3 py-1 text-[11px] font-bold text-teal-800">
            <span className="h-2 w-2 rounded-full bg-teal-500 animate-pulse"></span>
            POS Synced: All 3 Puri Outlets
          </span>
        </div>
      </div>

      {/* Header Profile Card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 p-6 md:p-8 text-white shadow-xl shadow-slate-900/10 border border-slate-700/50">
        <div className="relative z-10 flex flex-col xl:flex-row xl:items-center justify-between gap-6">
          <div className="flex items-start md:items-center gap-5">
            <div className="relative shrink-0">
              <div className="h-20 w-20 rounded-2xl bg-gradient-to-br from-amber-400 to-yellow-600 p-0.5 shadow-lg">
                <div className="h-full w-full rounded-[14px] bg-slate-900 flex items-center justify-center font-black text-2xl text-amber-300">
                  {customer.initials}
                </div>
              </div>
              <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-yellow-400 text-slate-950 shadow">
                <Award className="h-3.5 w-3.5" />
              </span>
            </div>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-black tracking-tight text-white">{customer.name}</h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-yellow-400/20 border border-yellow-400/30 px-2.5 py-0.5 text-xs font-black text-yellow-300">
                  <Award className="h-3.5 w-3.5" />
                  <span>VIP {customer.tier} Member</span>
                </span>
                <span className="inline-flex items-center gap-1 rounded bg-teal-500/20 px-2 py-0.5 text-[11px] font-bold text-teal-300">
                  <ShieldCheck className="h-3 w-3" />
                  <span>Verified Guest</span>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-1 pt-1 text-xs text-slate-300">
                <span className="flex items-center gap-1.5 font-semibold text-white">
                  <Phone className="h-3.5 w-3.5 text-teal-400" />
                  {customer.phone}
                </span>
                <span className="flex items-center gap-1.5 text-slate-400">
                  <Mail className="h-3.5 w-3.5 text-slate-400" />
                  {customer.email}
                </span>
                <span className="flex items-center gap-1.5 text-slate-400">
                  <MapPin className="h-3.5 w-3.5 text-slate-400" />
                  {customer.city}
                </span>
                <span className="flex items-center gap-1.5 text-slate-400">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" />
                  Member since {customer.joinedDate} ({customer.tenure})
                </span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={() => setIsWhatsAppModalOpen(true)}
              className="flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-black text-white shadow-lg shadow-emerald-600/20 transition-all"
            >
              <MessageSquare className="h-4 w-4" />
              <span>Send WhatsApp</span>
            </button>
            <button
              onClick={() => setIsAdjustModalOpen(true)}
              className="flex items-center gap-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 px-3.5 py-2 text-xs font-bold text-white border border-slate-700 transition-colors"
            >
              <SlidersHorizontal className="h-4 w-4 text-purple-400" />
              <span>Adjust Points</span>
            </button>
            <button
              onClick={() => showToast(`Issued voucher FLAT10-RESTO to ${customer.name}!`)}
              className="flex items-center gap-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 px-3.5 py-2 text-xs font-bold text-white border border-slate-700 transition-colors"
            >
              <Gift className="h-4 w-4 text-amber-400" />
              <span>Issue Reward</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI 4-Card Ribbon */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Lifetime Spend</div>
          <div className="mt-2 text-2xl font-black text-emerald-700">{money(customer.lifetimeSpend)}</div>
          <div className="mt-1 text-[11px] font-semibold text-slate-400">Across 3 hospitality outlets</div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Visits</div>
          <div className="mt-2 text-2xl font-black text-slate-900">{customer.visitsCount} Check-ins</div>
          <div className="mt-1 text-[11px] font-semibold text-slate-400">Avg {money(customer.avgOrderValue)} per visit</div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Active Points Balance</div>
          <div className="mt-2 text-2xl font-black text-purple-700">{pointsBalance.toLocaleString()} pts</div>
          <div className="mt-1 text-[11px] font-semibold text-purple-600 font-bold">
            Redeemable for {money(pointsBalance * 0.25)}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Tier Progression</div>
          <div className="mt-2 text-2xl font-black text-yellow-700">VIP {customer.tier}</div>
          <div className="mt-1 text-[11px] font-semibold text-slate-500">
            {money(Math.max(0, 150000 - Number(customer.lifetimeSpend || 0)))} to Platinum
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
              <span>Orders & Stays History ({transactions.length})</span>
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
              <span>Unlocked Vouchers ({vouchers.length})</span>
            </button>
          </div>

          {activeTab === 'TRANSACTIONS' && (
            <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
              {transactions.length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-xs font-semibold">
                  No orders or stay history recorded for this guest yet.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {transactions.map((tx) => (
                    <div key={tx.id || Math.random()} className="p-4 hover:bg-slate-50/60 transition-colors flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-xs shrink-0">
                          {(tx.outlet || '').includes('Hotel') || (tx.outlet || '').includes('Kalinga') ? (
                            <Hotel className="h-5 w-5 text-teal-600" />
                          ) : (tx.outlet || '').includes('Spice') ? (
                            <UtensilsCrossed className="h-5 w-5 text-amber-600" />
                          ) : (
                            <Pill className="h-5 w-5 text-rose-600" />
                          )}
                        </div>
                        <div>
                          <div className="font-bold text-slate-900 text-xs flex items-center gap-2">
                            <span>{tx.outlet || 'Counter Billing'}</span>
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-600">{tx.billNo || '#POS-001'}</span>
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">{tx.date || 'Recent'}</div>
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="font-black text-slate-900 text-sm">{money(tx.amount)}</div>
                        <div className="text-[11px] font-semibold text-emerald-600">
                          +{tx.pointsEarned || 0} pts earned {Number(tx.pointsRedeemed) > 0 && <span className="text-purple-600">(-{tx.pointsRedeemed} pts used)</span>}
                        </div>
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
              {transactions.length === 0 ? (
                <div className="p-6 text-center text-slate-400 text-xs font-semibold">
                  No points statement ledger entries logged yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {transactions.map((tx, idx) => (
                    <div key={idx} className="flex items-center justify-between text-xs py-2 border-b border-slate-50 last:border-none">
                      <div>
                        <div className="font-bold text-slate-800">{tx.outlet || 'Billing Outlet'} ({tx.billNo || '#TXN'})</div>
                        <div className="text-[10px] text-slate-400">{tx.date || 'Recent'}</div>
                      </div>
                      <div className="text-right font-black">
                        {Number(tx.pointsEarned) > 0 && <span className="text-emerald-600">+{tx.pointsEarned} pts</span>}
                        {Number(tx.pointsRedeemed) > 0 && <span className="text-purple-600 ml-2">-{tx.pointsRedeemed} pts</span>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'VOUCHERS' && (
            vouchers.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center text-slate-400 text-xs font-semibold">
                No active unlocked vouchers for this member yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {vouchers.map((v) => (
                  <div key={v.code || Math.random()} className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50/50 to-orange-50/30 p-5 shadow-xs flex flex-col justify-between space-y-3">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="rounded-md bg-amber-200/80 px-2 py-0.5 font-mono text-[10px] font-black text-amber-900">{v.code}</span>
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">ACTIVE</span>
                      </div>
                      <h4 className="mt-2 text-sm font-bold text-slate-900">{v.title}</h4>
                      <p className="text-[11px] text-slate-500 mt-1">Valid till {v.validTill}</p>
                    </div>
                    <button
                      onClick={() => showToast(`Voucher ${v.code} applied to live billing draft!`)}
                      className="w-full rounded-xl bg-slate-900 py-2 text-xs font-bold text-white hover:bg-slate-800 transition-colors"
                    >
                      Apply at POS
                    </button>
                  </div>
                ))}
              </div>
            )
          )}
        </div>

        {/* Right Column (4 cols): Preferences, Stamp Card, Notes */}
        <div className="lg:col-span-4 space-y-6">
          {/* Digital Stamp Card Progression */}
          <div className="rounded-3xl border border-teal-200 bg-gradient-to-br from-teal-50/80 via-emerald-50/50 to-white p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-teal-900 uppercase tracking-wider">Digital Stamp Card</span>
              <span className="rounded-full bg-teal-200/80 px-2 py-0.5 text-[10px] font-extrabold text-teal-900">4 / 6 Stamps</span>
            </div>
            <div className="grid grid-cols-3 gap-2 py-1">
              {[1, 2, 3, 4, 5, 6].map((num) => (
                <div
                  key={num}
                  className={`h-12 rounded-xl flex items-center justify-center font-black text-xs border ${
                    num <= 4
                      ? 'bg-teal-600 text-white border-teal-600 shadow-sm'
                      : 'bg-white text-slate-300 border-dashed border-slate-300'
                  }`}
                >
                  {num <= 4 ? '✓ STAMP' : `#${num}`}
                </div>
              ))}
            </div>
            <p className="text-[11px] text-teal-800 font-medium">
              2 more visits needed to unlock <strong>Free Chef Signature Starter or ₹400 Off Hotel Tariff</strong>.
            </p>
          </div>

          {/* Guest Preferences */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <h3 className="font-bold text-slate-900 text-xs uppercase tracking-wider">Guest Preferences & Dossier</h3>
            <div className="space-y-3 text-xs">
              <div>
                <span className="text-slate-400 block text-[10px] font-bold">PREFERRED ROOM</span>
                <span className="font-semibold text-slate-800">{customer.preferredRoom}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] font-bold">DIETARY REQUIREMENTS</span>
                <span className="font-semibold text-slate-800">{customer.dietaryNotes}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] font-bold">MEMBERSHIP TAGS</span>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {(customer.tags || []).map((tag) => (
                    <span key={tag} className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                      {tag}
                    </span>
                  ))}
                </div>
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
                  value={adjustForm.amount}
                  onChange={(e) => setAdjustForm({ ...adjustForm, amount: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700">Reason / Audit Note</label>
                <textarea
                  rows={2}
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
                  className="px-5 py-2 rounded-xl bg-teal-600 text-xs font-black text-white hover:bg-teal-500 shadow-md shadow-teal-600/20"
                >
                  Save Points
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* WhatsApp Modal */}
      {isWhatsAppModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-emerald-600" />
                <h3 className="font-bold text-slate-900">Send WhatsApp Message</h3>
              </div>
              <button onClick={() => setIsWhatsAppModalOpen(false)} className="rounded-lg p-1 hover:bg-slate-100 text-slate-400">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSendWhatsApp} className="mt-4 space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700">Recipient</label>
                <div className="mt-1 font-bold text-slate-900 text-xs">{customer.name} ({customer.phone})</div>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700">Message Content</label>
                <textarea
                  rows={4}
                  required
                  value={whatsappMessage}
                  onChange={(e) => setWhatsappMessage(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 font-sans"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsWhatsAppModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 text-xs font-black text-white hover:bg-emerald-500 shadow-md shadow-emerald-600/20 flex items-center gap-1.5"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Send via Cloud API</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
