import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  Database,
  FileText,
  Hotel,
  Laptop,
  Lock,
  Menu,
  MessageSquare,
  Pill,
  Printer,
  QrCode,
  Receipt,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  Users,
  Utensils,
  X,
  Zap
} from 'lucide-react';

export default function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('pos'); // 'pos' | 'hotel' | 'loyalty' | 'kds'
  const [billingCycle, setBillingCycle] = useState('annual'); // 'annual' | 'monthly'
  const [activeFaq, setActiveFaq] = useState(null);

  const toggleFaq = (idx) => {
    setActiveFaq(activeFaq === idx ? null : idx);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 font-sans selection:bg-[#FF6A00] selection:text-white antialiased">
      {/* ── TOP STICKY NAVBAR ────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-xl border-b border-slate-200/80 transition-all duration-200 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          {/* Brand Logo */}
          <Link to="/" className="flex items-center gap-3 group">
            <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-[#FF6A00] to-[#EA5A00] text-white flex items-center justify-center font-black text-2xl shadow-lg shadow-orange-500/30 group-hover:scale-105 transition-transform">
              S
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-slate-900 text-xl tracking-tight leading-none">
                  Scan<span className="text-[#FF6A00]">Loyal</span>
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-orange-50 text-[#FF6A00] border border-orange-200 font-extrabold uppercase tracking-wider">
                  ERP & POS
                </span>
              </div>
              <p className="text-[10px] text-slate-500 font-medium tracking-wide uppercase mt-0.5">
                KLYRO Commercial Platform
              </p>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-8 text-sm font-semibold text-slate-600">
            <a href="#features" className="hover:text-[#FF6A00] transition-colors">
              Platform
            </a>
            <a href="#pos-billing" className="hover:text-[#FF6A00] transition-colors">
              F2 POS Billing
            </a>
            <a href="#hotel-pms" className="hover:text-[#FF6A00] transition-colors">
              Hotel PMS
            </a>
            <a href="#solutions" className="hover:text-[#FF6A00] transition-colors">
              Solutions
            </a>
            <a href="#pricing" className="hover:text-[#FF6A00] transition-colors">
              Pricing
            </a>
            <a href="#security" className="hover:text-[#FF6A00] transition-colors">
              Security
            </a>
          </nav>

          {/* CTA Actions */}
          <div className="hidden sm:flex items-center gap-3">
            <Link
              to="/login"
              className="px-4 py-2 text-sm font-bold text-slate-700 hover:text-slate-950 hover:bg-slate-100 rounded-xl transition-all"
            >
              Sign In
            </Link>
            <Link
              to="/register-business"
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FF6A00] to-[#FF8A00] hover:from-[#EA5A00] hover:to-[#FF6A00] text-white font-extrabold text-sm shadow-lg shadow-orange-500/25 hover:shadow-orange-500/40 flex items-center gap-2 transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              <span>Start Free Trial</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Mobile Hamburger Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 rounded-xl bg-slate-100 text-slate-700 border border-slate-200 hover:text-slate-950"
            aria-label="Toggle Navigation Menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white/98 px-5 py-6 space-y-4 backdrop-blur-2xl shadow-xl">
            <nav className="grid gap-3 text-base font-medium text-slate-700">
              <a href="#features" onClick={() => setMobileMenuOpen(false)} className="py-2 hover:text-[#FF6A00]">
                Platform
              </a>
              <a href="#pos-billing" onClick={() => setMobileMenuOpen(false)} className="py-2 hover:text-[#FF6A00]">
                F2 POS Billing
              </a>
              <a href="#hotel-pms" onClick={() => setMobileMenuOpen(false)} className="py-2 hover:text-[#FF6A00]">
                Hotel PMS
              </a>
              <a href="#solutions" onClick={() => setMobileMenuOpen(false)} className="py-2 hover:text-[#FF6A00]">
                Solutions
              </a>
              <a href="#pricing" onClick={() => setMobileMenuOpen(false)} className="py-2 hover:text-[#FF6A00]">
                Pricing
              </a>
              <a href="#security" onClick={() => setMobileMenuOpen(false)} className="py-2 hover:text-[#FF6A00]">
                Security
              </a>
            </nav>
            <div className="pt-4 border-t border-slate-200 grid gap-3">
              <Link
                to="/login"
                className="w-full py-3 text-center rounded-xl bg-slate-100 text-slate-800 font-bold border border-slate-200"
              >
                Sign In
              </Link>
              <Link
                to="/register-business"
                className="w-full py-3 text-center rounded-xl bg-[#FF6A00] text-white font-bold shadow-md shadow-orange-500/30"
              >
                Start 14-Day Free Trial
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* ── HERO SECTION ────────────────────────────────────────────── */}
      <section className="relative pt-12 pb-20 lg:pt-20 lg:pb-32 overflow-hidden bg-gradient-to-b from-orange-50/60 via-white to-slate-50">
        {/* Subtle Warm Ambient Glows */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[750px] h-[450px] bg-orange-400/10 rounded-full blur-[140px] pointer-events-none" />
        <div className="absolute top-1/3 right-10 w-[350px] h-[350px] bg-amber-400/10 rounded-full blur-[120px] pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          {/* Top Pill Announcement */}
          <div className="flex justify-center mb-6">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-orange-200 text-[#FF6A00] text-xs font-bold shadow-sm">
              <span className="flex h-2 w-2 rounded-full bg-[#FF6A00] animate-pulse" />
              <span>ScanLoyal v4.2 · Sub-Second Thermal Billing · Automated WhatsApp Loyalty</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#FF6A00]" />
            </div>
          </div>

          {/* Headline and Copy */}
          <div className="text-center max-w-4xl mx-auto space-y-6">
            <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-slate-900 leading-[1.08]">
              The Operating System for Modern{' '}
              <span className="bg-gradient-to-r from-[#FF6A00] via-[#FF8A00] to-amber-600 bg-clip-text text-transparent">
                Retail, Dining & Hospitality
              </span>
            </h1>
            <p className="text-base sm:text-xl text-slate-600 max-w-2xl mx-auto leading-relaxed font-normal">
              Eliminate disconnected software. Synchronize high-speed thermal billing counters, live hotel room occupancy folios, GST e-invoicing, and automated WhatsApp rewards in one real-time workspace.
            </p>

            {/* Hero CTAs */}
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                to="/register-business"
                className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-gradient-to-r from-[#FF6A00] to-[#FF8A00] hover:from-[#EA5A00] hover:to-[#FF6A00] text-white font-extrabold text-base shadow-xl shadow-orange-500/30 hover:shadow-orange-500/40 flex items-center justify-center gap-3 transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                <span>Start 14-Day Free Trial</span>
                <ArrowRight className="w-5 h-5" />
              </Link>
              <Link
                to="/login"
                className="w-full sm:w-auto px-7 py-4 rounded-2xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-bold text-base flex items-center justify-center gap-2.5 transition-all shadow-sm hover:border-slate-400"
              >
                <Laptop className="w-5 h-5 text-[#FF6A00]" />
                <span>Explore Live Demo Store</span>
              </Link>
            </div>

            {/* Social Trust Guarantees */}
            <div className="pt-4 flex flex-wrap items-center justify-center gap-6 text-xs font-semibold text-slate-500">
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600" />
                <span>No Credit Card Required</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#FF6A00]" />
                <span>GST E-Invoicing & E-Way Ready</span>
              </div>
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-500" />
                <span>Setup in Under 2 Minutes</span>
              </div>
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-teal-600" />
                <span>ISO 27001 Certified Architecture</span>
              </div>
            </div>
          </div>

          {/* ── LIVE INTERACTIVE PRODUCT SHOWCASE ───────────────────── */}
          <div className="mt-14 max-w-5xl mx-auto rounded-3xl bg-[#07122A] text-white border border-slate-800 shadow-2xl shadow-slate-900/40 overflow-hidden">
            {/* Top Interactive Tabs Bar */}
            <div className="bg-[#050C1C] border-b border-slate-800 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <div className="flex gap-1.5">
                  <div className="w-3 h-3 rounded-full bg-rose-500/80" />
                  <div className="w-3 h-3 rounded-full bg-amber-500/80" />
                  <div className="w-3 h-3 rounded-full bg-emerald-500/80" />
                </div>
                <span className="text-xs font-mono font-bold text-slate-400 ml-2">
                  scanloyal://system-preview.app
                </span>
              </div>

              {/* Module Switcher Buttons */}
              <div className="flex items-center gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setActiveTab('pos')}
                  className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-2 ${
                    activeTab === 'pos'
                      ? 'bg-[#FF6A00] text-white shadow-xs'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Receipt className="w-3.5 h-3.5" />
                  <span>F2 Blitz POS</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('hotel')}
                  className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-2 ${
                    activeTab === 'hotel'
                      ? 'bg-[#FF6A00] text-white shadow-xs'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Hotel className="w-3.5 h-3.5" />
                  <span>Hotel Tape Chart</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('loyalty')}
                  className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-2 ${
                    activeTab === 'loyalty'
                      ? 'bg-[#FF6A00] text-white shadow-xs'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>WhatsApp Rewards</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('kds')}
                  className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-2 ${
                    activeTab === 'kds'
                      ? 'bg-[#FF6A00] text-white shadow-xs'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Utensils className="w-3.5 h-3.5" />
                  <span>Kitchen KDS</span>
                </button>
              </div>
            </div>

            {/* TAB CONTENT: F2 Blitz POS Billing */}
            {activeTab === 'pos' && (
              <div className="p-6 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 animate-in fade-in duration-200">
                {/* Left: Active Bill Cart (7 cols) */}
                <div className="lg:col-span-7 bg-[#0A1633] rounded-2xl border border-slate-800 p-5 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <div>
                      <div className="text-xs font-extrabold text-white flex items-center gap-2">
                        <span>Invoice #INV-2026-0842</span>
                        <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-400 text-[10px] font-bold">
                          TAX PAID
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">Counter 01 · Operator: Ramesh M.</p>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-mono text-[#FF8A00] bg-orange-950/40 px-2 py-1 rounded border border-orange-800/60 font-bold">
                        F2 SHORTCUT ACTIVE
                      </span>
                    </div>
                  </div>

                  {/* Items list */}
                  <div className="space-y-2 text-xs">
                    {[
                      { item: '1x Heritage Filter Coffee (Pour-over)', hsn: 'HSN 0901', price: '₹140.00', tax: '5% GST' },
                      { item: '2x Masala Dosa with Chutney Trio', hsn: 'HSN 2106', price: '₹320.00', tax: '5% GST' },
                      { item: '1x Puri Khaja Box (500g Sweet Box)', hsn: 'HSN 1905', price: '₹280.00', tax: '5% GST' },
                      { item: '1x Sparkling Mineral Water (750ml)', hsn: 'HSN 2201', price: '₹95.00', tax: '18% GST' },
                    ].map((row, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900/60 border border-slate-800/80 hover:border-slate-700 transition-colors"
                      >
                        <div>
                          <div className="font-semibold text-white">{row.item}</div>
                          <div className="text-[10px] text-slate-400 mt-0.5">{row.hsn} · {row.tax}</div>
                        </div>
                        <div className="font-mono font-bold text-slate-200 text-sm">{row.price}</div>
                      </div>
                    ))}
                  </div>

                  {/* Calculations */}
                  <div className="border-t border-slate-800 pt-3 space-y-1.5 text-xs text-slate-400">
                    <div className="flex justify-between">
                      <span>Taxable Value:</span>
                      <span className="font-mono text-slate-300">₹795.24</span>
                    </div>
                    <div className="flex justify-between">
                      <span>CGST (2.5%) + SGST (2.5%):</span>
                      <span className="font-mono text-slate-300">₹39.76</span>
                    </div>
                    <div className="flex justify-between text-base font-extrabold text-white pt-2 border-t border-slate-800/80">
                      <span>Grand Total:</span>
                      <span className="font-mono text-[#FF8A00]">₹835.00</span>
                    </div>
                  </div>
                </div>

                {/* Right: Payment Modes & Receipt Dispatch (5 cols) */}
                <div className="lg:col-span-5 flex flex-col justify-between space-y-4">
                  <div className="bg-[#0A1633] rounded-2xl border border-slate-800 p-5 space-y-3">
                    <div className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                      Instant Settlement Mode
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <button className="p-3 rounded-xl bg-[#FF6A00] text-white font-bold text-xs flex flex-col items-center gap-1 shadow-md shadow-orange-900/40 hover:bg-[#EA5A00] transition-colors">
                        <QrCode className="w-4 h-4" />
                        <span>UPI QR</span>
                      </button>
                      <button className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white font-bold text-xs flex flex-col items-center gap-1">
                        <CreditCard className="w-4 h-4" />
                        <span>Card POS</span>
                      </button>
                      <button className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white font-bold text-xs flex flex-col items-center gap-1">
                        <Receipt className="w-4 h-4" />
                        <span>Cash</span>
                      </button>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
                      <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
                        <span>WhatsApp E-Receipt Delivery</span>
                        <span className="text-[10px] text-[#FF8A00] bg-orange-950/60 px-2 py-0.5 rounded font-bold">
                          AUTO SYNC
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          readOnly
                          value="+91 98450 12345 (Vikram S.)"
                          className="w-full bg-[#050C1C] border border-slate-800 rounded-lg px-3 py-1.5 text-xs font-mono text-slate-200"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-orange-950/30 border border-orange-800/40 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs text-orange-300 font-semibold">
                      <Printer className="w-4 h-4 text-[#FF8A00]" />
                      <span>Thermal Print Latency: 0.8s</span>
                    </div>
                    <span className="text-[11px] font-mono text-emerald-400 font-bold">
                      ESC/POS Ready
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* TAB CONTENT: Hotel PMS & Room Tape Chart */}
            {activeTab === 'hotel' && (
              <div className="p-6 lg:p-8 space-y-5 animate-in fade-in duration-200">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
                  <div>
                    <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                      <span>Puri Grand Estate & Suites · Live Room Grid</span>
                      <span className="px-2 py-0.5 rounded-full bg-orange-500/20 text-[#FF8A00] text-[10px] font-bold">
                        94% OCCUPANCY TODAY
                      </span>
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">Real-time room occupancy, housekeeping states, and guest folios.</p>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="flex items-center gap-1.5 text-[#FF8A00] font-medium">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#FF6A00]" /> Occupied
                    </span>
                    <span className="flex items-center gap-1.5 text-emerald-400 font-medium">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Clean
                    </span>
                    <span className="flex items-center gap-1.5 text-amber-400 font-medium">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Turnover
                    </span>
                  </div>
                </div>

                {/* Room Matrix Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  {[
                    { room: 'Suite 101', type: 'Deluxe Sea Facing', guest: 'Dr. Debasis M.', status: 'Occupied', tag: 'orange' },
                    { room: 'Suite 102', type: 'Executive Suite', guest: 'Priya Narang', status: 'Occupied', tag: 'orange' },
                    { room: 'Room 103', type: 'Royal King Bed', guest: 'Vacant / Clean', status: 'Available', tag: 'emerald' },
                    { room: 'Room 104', type: 'Twin Superior', guest: 'Housekeeping Req.', status: 'Turnover', tag: 'amber' },
                    { room: 'Room 105', type: 'Royal King Bed', guest: 'Anand Verma', status: 'Occupied', tag: 'orange' },
                    { room: 'Suite 106', type: 'Presidential Suite', guest: 'Siddharth Rao', status: 'Occupied', tag: 'orange' },
                  ].map((rm, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-2xl bg-[#0A1633] border border-slate-800 space-y-2 hover:border-slate-700 transition-colors"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black text-white font-mono">{rm.room}</span>
                        <span
                          className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase ${
                            rm.tag === 'orange'
                              ? 'bg-orange-500/20 text-[#FF8A00]'
                              : rm.tag === 'emerald'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-amber-500/20 text-amber-300'
                          }`}
                        >
                          {rm.status}
                        </span>
                      </div>
                      <div className="text-[11px] font-medium text-slate-300 truncate">{rm.guest}</div>
                      <div className="text-[10px] text-slate-500 truncate">{rm.type}</div>
                    </div>
                  ))}
                </div>

                <div className="p-3.5 rounded-2xl bg-[#0A1633] border border-slate-800 flex flex-wrap items-center justify-between text-xs text-slate-400 gap-3">
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-slate-200">Express Aadhaar Check-in:</span>
                    <span className="text-[#FF8A00] font-mono">Completed in 42s with Digital Signature</span>
                  </div>
                  <Link
                    to="/register-business"
                    className="text-[#FF8A00] font-bold hover:underline flex items-center gap-1"
                  >
                    <span>Enable Hotel PMS for your property</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            )}

            {/* TAB CONTENT: WhatsApp Loyalty & Rewards */}
            {activeTab === 'loyalty' && (
              <div className="p-6 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center animate-in fade-in duration-200">
                <div className="lg:col-span-6 space-y-4">
                  <span className="px-2.5 py-1 rounded-full bg-orange-500/20 text-[#FF8A00] border border-orange-500/30 text-xs font-bold uppercase tracking-wider">
                    Zero Customer Friction
                  </span>
                  <h3 className="text-2xl font-extrabold text-white tracking-tight">
                    No Mobile Apps to Download. Everything Delivered on WhatsApp.
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    When a guest or diner settles their bill at your counter, ScanLoyal dispatches an official WhatsApp receipt and loyalty points update in under 2 seconds. Customers see real reward balances, festive scratch vouchers, and birthday perks.
                  </p>
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <div className="p-3 rounded-xl bg-[#0A1633] border border-slate-800">
                      <div className="text-xl font-black text-[#FF8A00] font-mono">3.8x</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">Repeat Footfall Retention</div>
                    </div>
                    <div className="p-3 rounded-xl bg-[#0A1633] border border-slate-800">
                      <div className="text-xl font-black text-amber-400 font-mono">92.4%</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">WhatsApp Message Open Rate</div>
                    </div>
                  </div>
                </div>

                {/* Right: Phone Simulation Mockup */}
                <div className="lg:col-span-6 flex justify-center">
                  <div className="w-full max-w-sm rounded-3xl bg-[#050C1C] border-4 border-slate-800 p-4 shadow-2xl space-y-3 font-sans">
                    <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
                      <div className="w-9 h-9 rounded-full bg-[#FF6A00] flex items-center justify-center text-white font-bold text-sm">
                        S
                      </div>
                      <div>
                        <div className="text-xs font-bold text-white flex items-center gap-1.5">
                          <span>Puri Grand Estate Loyalty</span>
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        </div>
                        <div className="text-[10px] text-slate-400">Official WhatsApp Verified Business</div>
                      </div>
                    </div>

                    {/* Chat Bubble */}
                    <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 text-xs space-y-2 text-slate-200">
                      <p className="font-semibold text-white">
                        Namaste Vikram! 🌟
                      </p>
                      <p className="text-[11px] leading-relaxed text-slate-300">
                        Thank you for dining with us today. Your thermal bill of <span className="font-bold text-white">₹835.00</span> has been verified.
                      </p>
                      <div className="p-2.5 rounded-xl bg-[#0A1633] border border-slate-800 text-[11px] space-y-1">
                        <div className="flex justify-between">
                          <span className="text-slate-400">Points Earned:</span>
                          <span className="font-bold text-emerald-400">+84 Coins</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Total Coins Balance:</span>
                          <span className="font-bold text-amber-400 font-mono">1,240 Coins</span>
                        </div>
                      </div>
                      <button className="w-full py-2 rounded-xl bg-[#FF6A00] hover:bg-[#EA5A00] text-white font-bold text-[11px] shadow-sm text-center transition-colors">
                        🎁 View 20% Privilege Voucher
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB CONTENT: Kitchen Display (KDS) */}
            {activeTab === 'kds' && (
              <div className="p-6 lg:p-8 space-y-5 animate-in fade-in duration-200">
                <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                  <div>
                    <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                      <span>Kitchen Display Terminal (KDS) · Hot Station 01</span>
                      <span className="px-2 py-0.5 rounded-full bg-orange-500/20 text-[#FF8A00] text-[10px] font-bold">
                        3 ACTIVE TICKETS
                      </span>
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">Sub-second order routing from table tablets & billing counter.</p>
                  </div>
                  <span className="text-xs font-mono text-emerald-400 bg-emerald-950/80 px-2.5 py-1 rounded border border-emerald-800/60 font-bold">
                    AVG PREP: 9 MIN
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {[
                    { ticket: 'KOT #104', table: 'Table 04 (4 Guests)', time: '04m ago', status: 'Cooking', items: ['2x Crispy Prawns Salt & Pepper', '1x Chilli Garlic Noodles', '2x Fresh Lime Soda'] },
                    { ticket: 'KOT #105', table: 'Table 09 (Dine-in)', time: '08m ago', status: 'Ready for Pickup', items: ['1x Hyderabadi Mutton Biryani', '2x Butter Naan', '1x Paneer Tikka Masala'] },
                    { ticket: 'KOT #106', table: 'Room 204 (Folio Dining)', time: '01m ago', status: 'New Order', items: ['1x Club Sandwich (Brown Bread)', '1x Cold Coffee with Ice Cream'] },
                  ].map((kot, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-2xl bg-[#0A1633] border border-slate-800 space-y-3"
                    >
                      <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                        <span className="font-extrabold text-white text-xs">{kot.ticket}</span>
                        <span className="text-[10px] text-amber-400 font-mono font-bold flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {kot.time}
                        </span>
                      </div>
                      <div className="text-xs font-bold text-[#FF8A00]">{kot.table}</div>
                      <ul className="text-xs space-y-1 text-slate-300">
                        {kot.items.map((it, i) => (
                          <li key={i} className="flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-600" />
                            <span>{it}</span>
                          </li>
                        ))}
                      </ul>
                      <button className="w-full mt-2 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-850 text-slate-200 text-xs font-bold border border-slate-800 transition-colors">
                        Mark Station Ready
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ── METRICS & SCALE PROOF BAR ───────────────────────────────── */}
      <section className="border-y border-slate-200/80 bg-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 text-center">
            <div className="space-y-1">
              <div className="text-3xl lg:text-4xl font-black text-[#07122A] font-mono tracking-tight">
                ₹450 Cr+
              </div>
              <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Annual GMV Processed
              </div>
            </div>
            <div className="space-y-1">
              <div className="text-3xl lg:text-4xl font-black text-[#FF6A00] font-mono tracking-tight">
                12,000+
              </div>
              <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Active POS Registers
              </div>
            </div>
            <div className="space-y-1">
              <div className="text-3xl lg:text-4xl font-black text-amber-600 font-mono tracking-tight">
                &lt; 1.2s
              </div>
              <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Thermal Print Speed
              </div>
            </div>
            <div className="space-y-1">
              <div className="text-3xl lg:text-4xl font-black text-emerald-600 font-mono tracking-tight">
                99.98%
              </div>
              <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Enterprise Uptime SLA
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── CORE CAPABILITIES / FEATURES GRID ───────────────────────── */}
      <section id="features" className="py-20 lg:py-28 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto space-y-3 mb-16">
          <span className="text-xs font-bold text-[#FF6A00] uppercase tracking-widest bg-orange-50 px-3 py-1 rounded-full border border-orange-200">
            Unified Architecture
          </span>
          <h2 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight">
            Everything your business needs in one centralized control plane.
          </h2>
          <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
            Stop stitching together 5 different tools for billing, inventory, hotel bookings, and customer marketing. ScanLoyal handles all operations seamlessly.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Card 1 */}
          <div className="p-7 rounded-3xl bg-white border border-slate-200/90 hover:border-orange-200 hover:shadow-xl transition-all hover:-translate-y-1 shadow-sm group">
            <div className="w-12 h-12 rounded-2xl bg-orange-50 text-[#FF6A00] flex items-center justify-center font-bold mb-5 group-hover:scale-110 transition-transform">
              <Receipt className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">High-Speed Thermal POS Billing</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Engineered for grueling 16-hour shifts. F2 blitz shortcut keyboards, barcode scanning, split bills, and offline queueing that syncs seamlessly when connectivity resumes.
            </p>
          </div>

          {/* Card 2 */}
          <div className="p-7 rounded-3xl bg-white border border-slate-200/90 hover:border-orange-200 hover:shadow-xl transition-all hover:-translate-y-1 shadow-sm group">
            <div className="w-12 h-12 rounded-2xl bg-orange-50 text-[#FF6A00] flex items-center justify-center font-bold mb-5 group-hover:scale-110 transition-transform">
              <Hotel className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">Multi-Tier Hotel PMS & Folios</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Real-time room occupancy matrix, 45-second guest check-in with digital Aadhaar scan, housekeeping board status, and consolidated room-dining checkout folios.
            </p>
          </div>

          {/* Card 3 */}
          <div className="p-7 rounded-3xl bg-white border border-slate-200/90 hover:border-orange-200 hover:shadow-xl transition-all hover:-translate-y-1 shadow-sm group">
            <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold mb-5 group-hover:scale-110 transition-transform">
              <MessageSquare className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">Automated WhatsApp Loyalty</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Direct digital bill receipts on WhatsApp, points accrual, dynamic cashback vouchers, and automated anniversary greetings that boost customer retention by 3.8x.
            </p>
          </div>

          {/* Card 4 */}
          <div className="p-7 rounded-3xl bg-white border border-slate-200/90 hover:border-orange-200 hover:shadow-xl transition-all hover:-translate-y-1 shadow-sm group">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold mb-5 group-hover:scale-110 transition-transform">
              <Database className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">Live Inventory & Stock Alerts</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Automated recipe deduction (BOM), batch expiry tracking, Schedule H1 drug registers, supplier purchase orders, and real-time low-stock reorder triggers.
            </p>
          </div>

          {/* Card 5 */}
          <div className="p-7 rounded-3xl bg-white border border-slate-200/90 hover:border-orange-200 hover:shadow-xl transition-all hover:-translate-y-1 shadow-sm group">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold mb-5 group-hover:scale-110 transition-transform">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">GST E-Invoicing & E-Way Ready</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Auto-generate government compliant IRN and QR codes for B2B transactions. Consolidated sales registers ready for CA audit and GSTR-1 export in 1 click.
            </p>
          </div>

          {/* Card 6 */}
          <div className="p-7 rounded-3xl bg-white border border-slate-200/90 hover:border-orange-200 hover:shadow-xl transition-all hover:-translate-y-1 shadow-sm group">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold mb-5 group-hover:scale-110 transition-transform">
              <Building2 className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">Multi-Branch Head Office Hub</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Connect 100+ stores to one executive ledger. Push centralized menus and rate updates, compare city-wise sales performance, and audit cashier registers remotely.
            </p>
          </div>
        </div>
      </section>

      {/* ── INDUSTRY VERTICALS SECTION ──────────────────────────────── */}
      <section id="solutions" className="py-20 bg-slate-100/70 border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto space-y-3 mb-14">
            <span className="text-xs font-bold text-[#FF6A00] uppercase tracking-widest bg-orange-50 px-3 py-1 rounded-full border border-orange-200">
              Industry Tailored
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
              Pre-configured keyboard layouts for your specific industry.
            </h2>
            <p className="text-slate-600 text-sm">
              ScanLoyal instantly seeds your catalog, tax brackets, and workflow screens based on your business type.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="p-6 rounded-3xl bg-white border border-slate-200 space-y-3 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-10 h-10 rounded-xl bg-orange-50 text-[#FF6A00] flex items-center justify-center">
                <Utensils className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-slate-900 text-base">Restaurants & Cafes</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Table layouts, Kitchen Order Tickets (KOT), split checks, recipe costing, and server table tablets.
              </p>
            </div>

            <div className="p-6 rounded-3xl bg-white border border-slate-200 space-y-3 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-10 h-10 rounded-xl bg-orange-50 text-[#FF6A00] flex items-center justify-center">
                <Hotel className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-slate-900 text-base">Hotels & Resorts</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Live room matrix, Aadhaar guest registration, room service folios, advance deposits, and housekeeping boards.
              </p>
            </div>

            <div className="p-6 rounded-3xl bg-white border border-slate-200 space-y-3 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-10 h-10 rounded-xl bg-orange-50 text-[#FF6A00] flex items-center justify-center">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-slate-900 text-base">Retail & Supermarkets</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Barcode scanning, electronic weighing scale integration, MRP discounts, and multi-unit loose packing.
              </p>
            </div>

            <div className="p-6 rounded-3xl bg-white border border-slate-200 space-y-3 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-10 h-10 rounded-xl bg-orange-50 text-[#FF6A00] flex items-center justify-center">
                <Pill className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-slate-900 text-base">Pharmacies & Clinics</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Batch expiry alerts, Schedule H1 drug statutory registers, doctor prescription tags, and strip loose dispensing.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── TESTIMONIALS / REAL BUSINESS FEEDBACK ────────────────────── */}
      <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto space-y-3 mb-14">
          <span className="text-xs font-bold text-[#FF6A00] uppercase tracking-widest bg-orange-50 px-3 py-1 rounded-full border border-orange-200">
            Trusted Operators
          </span>
          <h2 className="text-3xl font-black text-slate-900 tracking-tight">
            Loved by hospitality & retail owners across India.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-7 rounded-3xl bg-white border border-slate-200 space-y-4 flex flex-col justify-between shadow-sm">
            <div className="space-y-3">
              <div className="flex gap-1 text-amber-500">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-amber-500" />
                ))}
              </div>
              <p className="text-xs text-slate-600 leading-relaxed italic">
                “During Sunday breakfast rushes, our billing counter lines were out of hand. ScanLoyal's F2 blitz mode and thermal print speed cut waiting times by 60%.”
              </p>
            </div>
            <div className="pt-3 border-t border-slate-100">
              <div className="font-bold text-slate-900 text-xs">Ramesh Mohanty</div>
              <div className="text-[11px] text-[#FF6A00] font-semibold">Managing Director · Puri Grand Estate & Suites</div>
            </div>
          </div>

          <div className="p-7 rounded-3xl bg-white border border-slate-200 space-y-4 flex flex-col justify-between shadow-sm">
            <div className="space-y-3">
              <div className="flex gap-1 text-amber-500">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-amber-500" />
                ))}
              </div>
              <p className="text-xs text-slate-600 leading-relaxed italic">
                “Replacing paper coupons with automatic WhatsApp rewards resulted in a 35% repeat customer rate in just our first month. Customers love not downloading another app.”
              </p>
            </div>
            <div className="pt-3 border-t border-slate-100">
              <div className="font-bold text-slate-900 text-xs">Vikramaditya Mohapatra</div>
              <div className="text-[11px] text-[#FF6A00] font-semibold">Owner · Hotel Kalinga Residency & Palace</div>
            </div>
          </div>

          <div className="p-7 rounded-3xl bg-white border border-slate-200 space-y-4 flex flex-col justify-between shadow-sm">
            <div className="space-y-3">
              <div className="flex gap-1 text-amber-500">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-amber-500" />
                ))}
              </div>
              <p className="text-xs text-slate-600 leading-relaxed italic">
                “GST e-invoicing auto-sync saves our accounts team 15 hours every single week. CA audit reports export in 1 click without reconciliation headaches.”
              </p>
            </div>
            <div className="pt-3 border-t border-slate-100">
              <div className="font-bold text-slate-900 text-xs">Ananya Pattnaik</div>
              <div className="text-[11px] text-[#FF6A00] font-semibold">Founder · Masala Brew Café Chain</div>
            </div>
          </div>
        </div>
      </section>

      {/* ── PRICING SECTION ─────────────────────────────────────────── */}
      <section id="pricing" className="py-20 lg:py-28 bg-slate-100/60 border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto space-y-3 mb-12">
            <span className="text-xs font-bold text-[#FF6A00] uppercase tracking-widest bg-orange-50 px-3 py-1 rounded-full border border-orange-200">
              Transparent Pricing
            </span>
            <h2 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight">
              Invest in higher retention, not hidden fees.
            </h2>
            <p className="text-slate-600 text-sm">
              All plans include complete POS billing, unlimited inventory SKUs, and GST compliance.
            </p>

            {/* Monthly / Annual Toggle */}
            <div className="pt-4 flex items-center justify-center gap-3">
              <div className="bg-white p-1 rounded-xl border border-slate-200 inline-flex items-center text-xs font-bold shadow-xs">
                <button
                  type="button"
                  onClick={() => setBillingCycle('monthly')}
                  className={`px-4 py-2 rounded-lg transition-all ${
                    billingCycle === 'monthly'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setBillingCycle('annual')}
                  className={`px-4 py-2 rounded-lg transition-all flex items-center gap-1.5 ${
                    billingCycle === 'annual'
                      ? 'bg-[#FF6A00] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>Annual Billing</span>
                  <span className="px-1.5 py-0.2 rounded bg-amber-400/30 text-amber-900 text-[10px] font-extrabold">
                    Save 20%
                  </span>
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-stretch">
            {/* Starter Plan */}
            <div className="p-8 rounded-3xl bg-white border border-slate-200 flex flex-col justify-between space-y-6 shadow-sm">
              <div className="space-y-4">
                <div className="space-y-1">
                  <h3 className="text-lg font-bold text-slate-900">Solo Starter</h3>
                  <p className="text-xs text-slate-500">For single-counter shops and independent cafes.</p>
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-extrabold text-slate-900 font-mono">
                    {billingCycle === 'annual' ? '₹999' : '₹1,249'}
                  </span>
                  <span className="text-xs text-slate-500">/ month / store</span>
                </div>
                <ul className="space-y-2.5 text-xs text-slate-700 pt-2 border-t border-slate-100">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-[#FF6A00] shrink-0" />
                    <span>Single Billing POS Terminal</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-[#FF6A00] shrink-0" />
                    <span>Unlimited Inventory & Barcode Scans</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-[#FF6A00] shrink-0" />
                    <span>Thermal Printing (ESC/POS & USB)</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-[#FF6A00] shrink-0" />
                    <span>500 Free WhatsApp E-Bills / month</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-[#FF6A00] shrink-0" />
                    <span>Standard GST Sales Registers</span>
                  </li>
                </ul>
              </div>
              <Link
                to="/register-business"
                className="w-full py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs text-center border border-slate-300 transition-colors"
              >
                Start Free Trial
              </Link>
            </div>

            {/* Growth Plan (Featured) */}
            <div className="p-8 rounded-3xl bg-white border-2 border-[#FF6A00] flex flex-col justify-between space-y-6 shadow-2xl shadow-orange-500/15 relative">
              <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3.5 py-1 rounded-full bg-gradient-to-r from-[#FF6A00] to-amber-500 text-white text-[11px] font-black uppercase tracking-wider shadow-md">
                Most Popular for Hotels & F&B
              </div>
              <div className="space-y-4">
                <div className="space-y-1">
                  <h3 className="text-lg font-bold text-slate-900">Commercial Growth</h3>
                  <p className="text-xs text-slate-500">For multi-counter restaurants, hotels & high-volume stores.</p>
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-extrabold text-slate-900 font-mono">
                    {billingCycle === 'annual' ? '₹2,499' : '₹2,999'}
                  </span>
                  <span className="text-xs text-slate-500">/ month / store</span>
                </div>
                <ul className="space-y-2.5 text-xs text-slate-800 pt-2 border-t border-slate-100 font-medium">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-[#FF6A00] shrink-0" />
                    <span>Up to 5 Billing Terminals + Kitchen KDS</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-[#FF6A00] shrink-0" />
                    <span>Full Hotel PMS & Room Tape Chart</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-[#FF6A00] shrink-0" />
                    <span>Automated WhatsApp Loyalty Engine</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-[#FF6A00] shrink-0" />
                    <span>Batch Expiry & Recipe Costing (BOM)</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-[#FF6A00] shrink-0" />
                    <span>GST E-Invoicing & E-Way Portal Auto-Sync</span>
                  </li>
                </ul>
              </div>
              <Link
                to="/register-business"
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#FF6A00] to-[#FF8A00] hover:from-[#EA5A00] hover:to-[#FF6A00] text-white font-extrabold text-xs text-center shadow-lg shadow-orange-500/25 transition-all hover:scale-[1.01]"
              >
                Start 14-Day Free Trial
              </Link>
            </div>

            {/* Enterprise Plan */}
            <div className="p-8 rounded-3xl bg-white border border-slate-200 flex flex-col justify-between space-y-6 shadow-sm">
              <div className="space-y-4">
                <div className="space-y-1">
                  <h3 className="text-lg font-bold text-slate-900">Multi-Branch Enterprise</h3>
                  <p className="text-xs text-slate-500">For retail chains, resort properties, and franchise groups.</p>
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-extrabold text-slate-900 font-mono">
                    {billingCycle === 'annual' ? '₹5,999' : '₹7,499'}
                  </span>
                  <span className="text-xs text-slate-500">/ month / 3 branches</span>
                </div>
                <ul className="space-y-2.5 text-xs text-slate-700 pt-2 border-t border-slate-100">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-[#FF6A00] shrink-0" />
                    <span>Unlimited POS Registers & Outlets</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-[#FF6A00] shrink-0" />
                    <span>Centralized Head Office Inventory & Ledger</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-[#FF6A00] shrink-0" />
                    <span>Custom WhatsApp Template Sender ID</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-[#FF6A00] shrink-0" />
                    <span>Auditor Access & Role-Based Permissions</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-[#FF6A00] shrink-0" />
                    <span>24/7 Dedicated Support & Onsite Setup</span>
                  </li>
                </ul>
              </div>
              <Link
                to="/register-business"
                className="w-full py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs text-center border border-slate-300 transition-colors"
              >
                Contact Enterprise Sales
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── FREQUENTLY ASKED QUESTIONS (FAQ) ─────────────────────────── */}
      <section className="py-20 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center space-y-3 mb-12">
          <span className="text-xs font-bold text-[#FF6A00] uppercase tracking-widest bg-orange-50 px-3 py-1 rounded-full border border-orange-200">
            Got Questions?
          </span>
          <h2 className="text-3xl font-black text-slate-900 tracking-tight">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="space-y-3">
          {[
            {
              q: 'Can ScanLoyal work offline if internet connectivity drops?',
              a: 'Yes! ScanLoyal includes an offline transaction ledger. Cashiers can continue scanning items, taking cash payments, and generating sub-second thermal bills even without internet. When connection is restored, transactions automatically sync to the cloud database.'
            },
            {
              q: 'Do customers need to install any mobile app to get loyalty points?',
              a: 'No app is required for your customers. When you punch a bill at the POS, the customer instantly receives an interactive digital receipt, points balance, and redeemable coupon via WhatsApp. They can claim rewards in store by showing their phone number.'
            },
            {
              q: 'Which thermal printers and barcode scanners are supported?',
              a: 'ScanLoyal supports all standard ESC/POS USB, Ethernet, and Bluetooth thermal printers (including TVS, Epson, NGX, Posiflex, and Everycom) as well as 1D/2D barcode scanners and electronic weighing scales.'
            },
            {
              q: 'How does GST E-invoicing and E-way bill generation work?',
              a: 'ScanLoyal directly formats and validates your B2B invoices against Rule 48(4) of the CGST Rules. With 1 click, invoices are uploaded to the NIC portal to generate valid IRN and QR codes.'
            },
            {
              q: 'Can I import my existing product catalog and customer database?',
              a: 'Absolutely. ScanLoyal has a 1-click Excel/CSV import tool that brings over your existing inventory with prices, HSN codes, opening stock, and previous customer loyalty balances.'
            }
          ].map((item, idx) => (
            <div
              key={idx}
              className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs"
            >
              <button
                type="button"
                onClick={() => toggleFaq(idx)}
                className="w-full p-5 text-left flex items-center justify-between text-sm font-bold text-slate-900 hover:text-[#FF6A00] transition-colors"
              >
                <span>{item.q}</span>
                <span className="text-[#FF6A00] text-lg font-mono ml-4">
                  {activeFaq === idx ? '−' : '+'}
                </span>
              </button>
              {activeFaq === idx && (
                <div className="px-5 pb-5 text-xs text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                  {item.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* ── HIGH CONVERTING FINAL CTA ───────────────────────────────── */}
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative rounded-3xl bg-gradient-to-r from-[#07122A] via-[#0D1F47] to-[#07122A] text-white p-8 lg:p-16 overflow-hidden text-center shadow-2xl">
          <div className="absolute top-0 right-0 w-80 h-80 bg-orange-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="relative z-10 max-w-2xl mx-auto space-y-6">
            <span className="px-3.5 py-1 rounded-full bg-orange-500/20 text-[#FF8A00] text-xs font-bold uppercase tracking-wider border border-orange-500/30">
              Ready When You Are
            </span>
            <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight">
              Transform your counter in under 2 minutes.
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed font-medium">
              Join thousands of Indian businesses powering their billing, guest reservations, and automated customer loyalty on ScanLoyal.
            </p>
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                to="/register-business"
                className="w-full sm:w-auto px-8 py-4 rounded-xl bg-gradient-to-r from-[#FF6A00] to-[#FF8A00] hover:from-[#EA5A00] hover:to-[#FF6A00] text-white font-extrabold text-sm shadow-xl shadow-orange-500/30 flex items-center justify-center gap-2 transition-all hover:scale-[1.02]"
              >
                <span>Create Your Store Workspace</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/login"
                className="w-full sm:w-auto px-6 py-4 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-slate-200 font-bold text-sm border border-slate-700 transition-colors"
              >
                Sign In to Existing Account
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── FOOTER ──────────────────────────────────────────────────── */}
      <footer className="border-t border-slate-200 bg-[#07122A] text-slate-400 py-14 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-8 mb-12">
            <div className="col-span-2 space-y-3">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-xl bg-[#FF6A00] text-white flex items-center justify-center font-black text-base">
                  S
                </div>
                <span className="font-extrabold text-white text-base">
                  Scan<span className="text-[#FF6A00]">Loyal</span> <span className="text-orange-400 font-semibold text-xs">ERP</span>
                </span>
              </div>
              <p className="text-xs text-slate-400 max-w-sm leading-relaxed">
                ScanLoyal ERP is a cloud-native commercial retail & hospitality platform engineered for sub-second POS billing, room tape charts, GST e-invoicing, and WhatsApp customer retention.
              </p>
              <div className="text-[11px] text-slate-300 font-mono">
                Support Helpline: 1800-KLYRO-99 (Toll Free)
              </div>
            </div>

            <div>
              <div className="font-bold text-white text-xs uppercase tracking-wider mb-3">
                Platform
              </div>
              <ul className="space-y-2">
                <li><a href="#pos-billing" className="hover:text-[#FF6A00] transition-colors">F2 POS Billing</a></li>
                <li><a href="#hotel-pms" className="hover:text-[#FF6A00] transition-colors">Hotel Tape Chart</a></li>
                <li><a href="#features" className="hover:text-[#FF6A00] transition-colors">WhatsApp Loyalty</a></li>
                <li><a href="#features" className="hover:text-[#FF6A00] transition-colors">Live Inventory</a></li>
                <li><a href="#features" className="hover:text-[#FF6A00] transition-colors">GST E-Invoicing</a></li>
              </ul>
            </div>

            <div>
              <div className="font-bold text-white text-xs uppercase tracking-wider mb-3">
                Solutions
              </div>
              <ul className="space-y-2">
                <li><a href="#solutions" className="hover:text-[#FF6A00] transition-colors">Restaurants & Bars</a></li>
                <li><a href="#solutions" className="hover:text-[#FF6A00] transition-colors">Hotels & Resorts</a></li>
                <li><a href="#solutions" className="hover:text-[#FF6A00] transition-colors">Retail & Supermarkets</a></li>
                <li><a href="#solutions" className="hover:text-[#FF6A00] transition-colors">Pharmacies & Clinics</a></li>
                <li><Link to="/onboarding/getting-started" className="hover:text-[#FF6A00] transition-colors">Hardware Guide</Link></li>
              </ul>
            </div>

            <div>
              <div className="font-bold text-white text-xs uppercase tracking-wider mb-3">
                Legal & Security
              </div>
              <ul className="space-y-2">
                <li><Link to="/privacy-policy" className="hover:text-[#FF6A00] transition-colors">Privacy Policy</Link></li>
                <li><Link to="/terms-of-service" className="hover:text-[#FF6A00] transition-colors">Terms of Service</Link></li>
                <li><a href="#security" className="hover:text-[#FF6A00] transition-colors">Security & Compliance</a></li>
                <li><Link to="/login" className="hover:text-[#FF6A00] transition-colors">Merchant Portal</Link></li>
                <li><Link to="/register-business" className="hover:text-[#FF6A00] transition-colors">New Store Setup</Link></li>
              </ul>
            </div>
          </div>

          <div className="border-t border-slate-800 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-slate-500">
            <div>
              © 2026 LogiSaar ScanLoyal (KLYRO ERP). All rights reserved.
            </div>
            <div className="flex gap-4">
              <span>Made with pride for Indian Retail & Hospitality</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
