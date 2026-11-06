import React, { useState, useEffect, useCallback } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  CreditCard,
  Hotel,
  ChefHat,
  Award,
  Store,
  User,
  Phone,
  Mail,
  Lock,
  Eye,
  EyeOff,
  MapPin,
  Crosshair,
  Loader2,
  Sparkles,
  Utensils,
  Coffee,
  ShoppingBag,
  Pill,
  Sliders,
  Building2,
  Check
} from "lucide-react";
import { useAuthStore } from "@/shared/store/authStore";
import { useMockSessionStore } from "@/shared/store/mockSessionStore";
import { getCategoryLandingRoute } from "@/config/sidebarConfig";
import { marketingHomeUrl } from "@/config/siteUrls";

// ── Business category definitions ──────────────────────────────
const CATEGORIES = [
  { id: "Restaurant", label: "Restaurant", Icon: Utensils },
  { id: "Cafe",       label: "Café",       Icon: Coffee },
  { id: "Hotel",      label: "Hotel",      Icon: Hotel },
  { id: "Kirana",     label: "Kirana",     Icon: ShoppingBag },
  { id: "Retail",     label: "Retail",     Icon: ShoppingBag },
  { id: "Pharmacy",   label: "Pharmacy",   Icon: Pill },
  { id: "Salon",      label: "Salon & Spa", Icon: Sparkles },
  { id: "Custom",     label: "Costume",    Icon: Sliders },
];

// ── Password strength helper ───────────────────────────────────
function getPasswordStrength(pw) {
  if (!pw) return { score: 0, label: "", color: "" };
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  const levels = [
    { label: "", color: "" },
    { label: "Weak", color: "bg-red-400" },
    { label: "Fair", color: "bg-amber-400" },
    { label: "Good", color: "bg-blue-400" },
    { label: "Strong", color: "bg-emerald-500" },
  ];
  return { score, ...levels[score] };
}

export default function RegisterBusinessPage() {
  const navigate = useNavigate();
  const { registerBusiness, loading, error: storeError, clearError } = useAuthStore();

  // ── Form state ────────────────────────────────────────────
  const [selectedCategory, setSelectedCategory] = useState("Restaurant");
  const [name,             setName]             = useState("");
  const [phone,            setPhone]            = useState("");
  const [email,            setEmail]            = useState("");
  const [businessName,     setBusinessName]     = useState("");
  const [address,          setAddress]          = useState("");
  const [password,         setPassword]         = useState("");
  const [confirmPassword,  setConfirmPassword]  = useState("");
  const [referralCode,     setReferralCode]     = useState("");
  const [showPw,           setShowPw]           = useState(false);
  const [showConfirmPw,    setShowConfirmPw]    = useState(false);
  const [locating,         setLocating]         = useState(false);
  const [errors,           setErrors]           = useState({});
  const [submitAttempted,  setSubmitAttempted]  = useState(false);

  useEffect(() => {
    clearError();
  }, [clearError]);

  // ── Geolocation ──────────────────────────────────────────
  const handleLocate = useCallback(() => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`
          );
          const data = await res.json();
          setAddress(data.display_name || `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`);
        } catch {
          setAddress(`${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`);
        }
        setLocating(false);
      },
      () => setLocating(false)
    );
  }, []);

  // ── Validation ──────────────────────────────────────────
  const validate = useCallback(() => {
    const errs = {};
    if (!selectedCategory) errs.category = "Please select a business category";
    if (!name.trim() || name.length < 2) errs.name = "Full name must be at least 2 characters";
    if (!/^\d{10}$/.test(phone.replace(/\D/g, ""))) errs.phone = "Enter a valid 10-digit mobile number";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errs.email = "Enter a valid email address";
    if (selectedCategory !== "Custom") {
      if (!businessName.trim() || businessName.length < 2) errs.businessName = "Business name must be at least 2 characters";
    }
    if (password.length < 8) errs.password = "Password must be at least 8 characters";
    if (password !== confirmPassword) errs.confirmPassword = "Passwords do not match";
    return errs;
  }, [selectedCategory, name, phone, email, businessName, password, confirmPassword]);

  const pwStrength = getPasswordStrength(password);
  const isCustom = selectedCategory === "Custom" || selectedCategory === "Costume";

  // ── Submit ───────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitAttempted(true);
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const fullPhone = `+91${phone.replace(/\D/g, "")}`;
    const finalCategory = selectedCategory || "Retail";

    const result = await registerBusiness(
      name.trim(),
      email.trim(),
      fullPhone,
      password,
      businessName.trim(),
      address.trim() || undefined,
      finalCategory || undefined,
      undefined,
      referralCode.trim() || undefined
    );

    if (result === true) {
      const cat = (finalCategory || selectedCategory || 'Cafe').toUpperCase();
      if (typeof window !== 'undefined') {
        localStorage.setItem('klyro_business_category', cat);
        // Clean start: clear old confirmed custom features so a newly registered Custom/Costume owner starts clean!
        if (cat === 'CUSTOM' || cat === 'COSTUME') {
          localStorage.removeItem('klyro_custom_confirmed');
          localStorage.setItem('klyro_custom_selected_features', JSON.stringify([]));
          localStorage.removeItem('klyro_custom_shop_details');
        }
      }
      try {
        useMockSessionStore.getState().setBusinessCategory(cat);
      } catch (_) {}
      const targetRoute = getCategoryLandingRoute(cat);
      navigate(targetRoute, { replace: true });
    } else if (result && result.requiresVerification) {
      navigate("/verify-email", {
        state: { userId: result.userId, email: result.email },
      });
    }
  };

  // Re-validate when submit attempted
  useEffect(() => {
    if (submitAttempted) {
      setErrors(validate());
    }
  }, [name, phone, email, businessName, password, confirmPassword, selectedCategory, submitAttempted, validate]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-8 sm:py-12 px-4 sm:px-6 lg:px-8 flex items-center justify-center font-sans text-slate-800">
      <div className="w-full max-w-6xl mx-auto rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[660px] animate-in fade-in duration-200">
        
        {/* ── LEFT PANEL: Hero & Value Proposition (matching Login Theme) ── */}
        <div className="lg:col-span-5 bg-slate-900 text-white p-8 lg:p-12 flex flex-col justify-between relative overflow-hidden">
          {/* Background Decorative Rings */}
          <div className="absolute inset-0 pointer-events-none opacity-10">
            <svg className="w-full h-full object-cover" fill="none" viewBox="0 0 800 800">
              <circle cx="400" cy="400" r="320" stroke="currentColor" strokeDasharray="8 8" strokeWidth="1.5" />
              <circle cx="400" cy="400" r="220" stroke="currentColor" strokeWidth="1" />
              <path d="M0 400H800M400 0V800" stroke="currentColor" strokeWidth="1.5" />
              <rect height="300" rx="40" stroke="currentColor" strokeWidth="2" width="300" x="250" y="250" />
            </svg>
          </div>
          <div className="absolute -top-32 -left-32 w-80 h-80 rounded-full bg-orange-500/10 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-32 -right-32 w-80 h-80 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />

          {/* Top Branding */}
          <div className="relative z-10 space-y-4">
            <a href={marketingHomeUrl} className="flex items-center gap-3 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400" aria-label="Back to HeyLane home">
              <div className="h-10 w-10 rounded-xl bg-slate-950 border border-slate-700/80 p-1 flex items-center justify-center shrink-0 shadow-lg shadow-emerald-950/40">
                <img
                  src="/brand/01-SVG/HeyLane-Symbol.svg"
                  alt="HeyLane"
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <img
                  src="/brand/01-SVG/HeyLane-Business-Reverse.svg"
                  alt="HeyLane Business"
                  className="h-6 w-auto object-contain"
                />
                <div className="text-[10px] text-emerald-400 font-medium tracking-wider uppercase mt-0.5">
                  Unified Commercial ERP & POS
                </div>
              </div>
            </a>

            <div className="pt-2">
              <span className="text-[11px] font-bold text-orange-400 uppercase tracking-widest block mb-1">
                New Merchant Onboarding
              </span>
              <h1 className="text-2xl lg:text-3xl font-extrabold text-white tracking-tight leading-snug">
                Power your store with intelligent billing and retention.
              </h1>
              <p className="text-xs lg:text-sm text-slate-300 mt-2 leading-relaxed max-w-md">
                Launch your cloud-synced POS counters, table management, live room charts, and automatic WhatsApp loyalty rewards in minutes.
              </p>
            </div>
          </div>

          {/* 3 High-Impact Value Proposition Cards */}
          <div className="relative z-10 space-y-3 my-6">
            <div className="p-3.5 rounded-2xl bg-slate-800/60 border border-slate-700/60 backdrop-blur-sm flex items-start gap-3">
              <div className="p-2 rounded-xl bg-orange-500/20 text-orange-400 shrink-0 mt-0.5">
                <CreditCard className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-bold text-white">Sub-Second POS Billing</h3>
                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 font-semibold">
                    F2 Blitz
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 mt-0.5 leading-relaxed">
                  Fast barcode scans, split tenders, ESC/POS thermal printing, and offline billing resilience.
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-800/60 border border-slate-700/60 backdrop-blur-sm flex items-start gap-3">
              <div className="p-2 rounded-xl bg-teal-500/20 text-teal-300 shrink-0 mt-0.5">
                <ChefHat className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-bold text-white">Kitchen Display (KDS) & KOT</h3>
                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-teal-500/20 text-teal-300 font-semibold">
                    Real-Time
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 mt-0.5 leading-relaxed">
                  Instant station ticket routing, item bump progress, prep SLAs, and waiter call bell notifications.
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-800/60 border border-slate-700/60 backdrop-blur-sm flex items-start gap-3">
              <div className="p-2 rounded-xl bg-purple-500/20 text-purple-300 shrink-0 mt-0.5">
                <Award className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-bold text-white">Automated WhatsApp Loyalty</h3>
                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-purple-500/20 text-purple-300 font-semibold">
                    3.8x Retention
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 mt-0.5 leading-relaxed">
                  Direct digital bill receipts on WhatsApp, points accrual, and festive rewards driving repeat footfalls.
                </p>
              </div>
            </div>
          </div>

          {/* Bottom Proof Metrics */}
          <div className="relative z-10 pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span className="text-[11px] text-slate-300">GST Ready · ISO 27001 Certified</span>
            </div>
            <div className="text-[11px] font-mono text-slate-400">
              HeyLane Core v4.2
            </div>
          </div>
        </div>

        {/* ── RIGHT PANEL: Register Form (matching Login Theme) ── */}
        <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-between bg-white overflow-y-auto">
          <div>
            {/* Header Title */}
            <div className="space-y-1 mb-6">
              <div className="flex items-center justify-between">
                <h2 className="text-xl lg:text-2xl font-black text-slate-900 tracking-tight">
                  Register your store
                </h2>
                <span className="text-[11px] font-bold text-[#FF6A00] bg-orange-50 border border-orange-200 px-3 py-1 rounded-full">
                  14-Day Free Trial
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Create your owner profile and configure your billing keyboards in under 2 minutes.
              </p>
            </div>

            {/* Error Banner */}
            {storeError && (
              <div className="mb-5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-rose-500 shrink-0" />
                <span>{storeError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {/* Category Picker Pills */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">
                  Select Business Category
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {CATEGORIES.map(({ id, label, Icon }) => {
                    const active = selectedCategory === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setSelectedCategory(id)}
                        className={`px-2.5 py-2 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 ${
                          active
                            ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                            : "bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                        }`}
                      >
                        <Icon className={`w-3.5 h-3.5 ${active ? "text-[#FF6A00]" : "text-slate-400"}`} />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
                {errors.category && (
                  <p className="text-[10px] text-red-500 font-semibold mt-1">{errors.category}</p>
                )}
              </div>

              {/* Custom Mode Notice */}
              {isCustom && (
                <div className="p-2.5 rounded-xl bg-purple-50 border border-purple-200 text-purple-900 text-xs flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-purple-600 shrink-0" />
                  <span><strong>Custom Mode:</strong> Enter your owner credentials below. You can select your workspace sections right on your Custom Dashboard.</span>
                </div>
              )}

              {/* Business Name & Owner Name (Custom hides Store Name) */}
              {isCustom ? (
                <div className="pt-1">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Owner Full Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Ramesh Mohanty"
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#FF6A00]/20 focus:border-[#FF6A00] transition-all"
                      required
                    />
                  </div>
                  {errors.name && (
                    <p className="text-[10px] text-red-500 font-semibold mt-0.5">{errors.name}</p>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Store / Business Name
                    </label>
                    <div className="relative">
                      <Store className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                      <input
                        type="text"
                        value={businessName}
                        onChange={(e) => setBusinessName(e.target.value)}
                        placeholder="e.g. Masala Brew Café"
                        className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#FF6A00]/20 focus:border-[#FF6A00] transition-all"
                        required
                      />
                    </div>
                    {errors.businessName && (
                      <p className="text-[10px] text-red-500 font-semibold mt-0.5">{errors.businessName}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Owner Full Name
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Ramesh Mohanty"
                        className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#FF6A00]/20 focus:border-[#FF6A00] transition-all"
                        required
                      />
                    </div>
                    {errors.name && (
                      <p className="text-[10px] text-red-500 font-semibold mt-0.5">{errors.name}</p>
                    )}
                  </div>
                </div>
              )}

              {/* Mobile Number & Email */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Registered Mobile Number
                  </label>
                  <div className="relative flex items-center">
                    <span className="absolute left-3 text-xs font-bold text-slate-400 border-r border-slate-200 pr-2">
                      +91
                    </span>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="98450 12345"
                      maxLength={10}
                      className="w-full pl-14 pr-3 py-2 rounded-xl border border-slate-300 text-xs font-mono text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#FF6A00]/20 focus:border-[#FF6A00] transition-all"
                      required
                    />
                  </div>
                  {errors.phone && (
                    <p className="text-[10px] text-red-500 font-semibold mt-0.5">{errors.phone}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Business Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="owner@yourstore.in"
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#FF6A00]/20 focus:border-[#FF6A00] transition-all"
                      required
                    />
                  </div>
                  {errors.email && (
                    <p className="text-[10px] text-red-500 font-semibold mt-0.5">{errors.email}</p>
                  )}
                </div>
              </div>

              {/* Password & Confirm Password */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-slate-700">
                      Password (min 8 chars)
                    </label>
                    {pwStrength.label && (
                      <span className="text-[10px] font-bold text-slate-500">
                        {pwStrength.label}
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type={showPw ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full pl-9 pr-9 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#FF6A00]/20 focus:border-[#FF6A00] transition-all"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw(!showPw)}
                      className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                    >
                      {showPw ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                  {errors.password && (
                    <p className="text-[10px] text-red-500 font-semibold mt-0.5">{errors.password}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type={showConfirmPw ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full pl-9 pr-9 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#FF6A00]/20 focus:border-[#FF6A00] transition-all"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPw(!showConfirmPw)}
                      className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                    >
                      {showConfirmPw ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                  {errors.confirmPassword && (
                    <p className="text-[10px] text-red-500 font-semibold mt-0.5">{errors.confirmPassword}</p>
                  )}
                </div>
              </div>

              {/* Address with Auto-Locate (hidden when Custom) */}
              {!isCustom && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-slate-700">
                      Store Location / City
                    </label>
                    <button
                      type="button"
                      onClick={handleLocate}
                      disabled={locating}
                      className="text-[10px] text-[#FF6A00] hover:underline font-bold flex items-center gap-1"
                    >
                      <Crosshair className={`w-3 h-3 ${locating ? "animate-spin" : ""}`} />
                      <span>{locating ? "Locating..." : "Auto Detect Location"}</span>
                    </button>
                  </div>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="e.g. Indiranagar, Bengaluru or Puri Sea Beach"
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#FF6A00]/20 focus:border-[#FF6A00] transition-all"
                    />
                  </div>
                </div>
              )}

              {/* Submit CTA Button */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#FF6A00] to-[#FF8A00] hover:from-[#EA5A00] hover:to-[#FF6A00] text-white font-extrabold text-xs tracking-wide shadow-md shadow-orange-500/25 flex items-center justify-center gap-2 transition-all hover:scale-[1.01] active:scale-[0.99] disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Creating Store Account...</span>
                    </>
                  ) : (
                    <>
                      <span>{isCustom ? "Launch Custom Panel & Dashboard" : "Launch Store & Loyalty (Free 14-Day Trial)"}</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </form>

            {/* Bottom Links matching Login */}
            <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-500">Already registered?</span>
              <Link
                to="/login"
                className="text-[#FF6A00] font-bold hover:underline flex items-center gap-1"
              >
                <span>Sign in to store</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Footer Support Notice */}
          <div className="pt-6 flex items-center justify-between text-[11px] text-slate-400">
            <span>Need setup help? Call 1800-HEYLANE</span>
            <Link to="/onboarding/getting-started" className="hover:text-slate-600">
              Hardware Checklist
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
}
