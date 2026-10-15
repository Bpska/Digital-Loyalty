import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { useMockSessionStore, ROLES } from '@/store/mockSessionStore';
import {
  Store,
  CreditCard,
  Hotel,
  Award,
  ArrowRight,
  ShieldCheck,
  Phone,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Sparkles,
  CheckCircle2,
  HelpCircle,
  KeyRound,
  FileCheck2
} from 'lucide-react';
import { KeyHint } from '@/components/ui/KeyHint';

export default function LoginPage() {
  const navigate = useNavigate();
  const { setRole } = useMockSessionStore();
  const { loginWithPassword, verifyOtp, sendOtp, clearError } = useAuthStore();

  const [authMode, setAuthMode] = useState('phone'); // 'phone' | 'password'
  const [phone, setPhone] = useState('9845012345');
  const [email, setEmail] = useState('ramesh.mohanty@puriestate.in');
  const [password, setPassword] = useState('Password@123');
  const [showPassword, setShowPassword] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState(['4', '8', '2', '6', '1', '9']);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [selectedRole, setSelectedRole] = useState('OWNER');

  const handleOtpChange = (index, val) => {
    if (val.length > 1) val = val[0];
    const newOtp = [...otp];
    newOtp[index] = val;
    setOtp(newOtp);
    // Auto focus next
    if (val && index < 5) {
      const nextInput = document.getElementById(`otp-${index + 1}`);
      nextInput?.focus();
    }
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage('');
    clearError();
    try {
      await sendOtp(phone);
      setOtpSent(true);
    } catch (err) {
      setErrorMessage(err?.message || 'Could not send OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage('');
    clearError();

    try {
      if (authMode === 'password') {
        const result = await loginWithPassword(email.trim(), password);
        if (result === true) {
          setRole(selectedRole || 'OWNER');
          navigate('/dashboard');
          return;
        } else if (result && result.requiresVerification) {
          navigate('/verify-email', {
            state: { userId: result.userId, email: result.email },
          });
          return;
        } else {
          setErrorMessage(useAuthStore.getState().error || 'Invalid email or password. Please try again.');
        }
      } else {
        const otpCode = otp.join('');
        if (otpCode.length < 6) {
          setErrorMessage('Please enter all 6 digits of the OTP code.');
          setLoading(false);
          return;
        }
        const success = await verifyOtp(phone, otpCode);
        if (success) {
          setRole(selectedRole || 'OWNER');
          navigate('/dashboard');
          return;
        } else {
          setErrorMessage(useAuthStore.getState().error || 'Invalid OTP verification code.');
        }
      }
    } catch (err) {
      setErrorMessage(err?.message || 'Authentication failed. Please verify credentials.');
    } finally {
      setLoading(false);
    }
  };

  const applyPreset = (presetEmail, presetPass, presetRole = 'OWNER') => {
    setAuthMode('password');
    setEmail(presetEmail);
    setPassword(presetPass);
    setSelectedRole(presetRole);
    setErrorMessage('');
  };

  return (
    <div className="w-full max-w-6xl mx-auto rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden font-sans text-slate-800 grid grid-cols-1 lg:grid-cols-12 min-h-[620px] animate-in fade-in duration-200">
      {/* ── LEFT PANEL: Hero & Value Proposition (6 cols) ── */}
      <div className="lg:col-span-6 bg-slate-900 text-white p-8 lg:p-12 flex flex-col justify-between relative overflow-hidden">
        {/* Background Decorative Rings */}
        <div className="absolute inset-0 pointer-events-none opacity-10">
          <svg className="w-full h-full object-cover" fill="none" viewBox="0 0 800 800">
            <circle cx="400" cy="400" r="320" stroke="currentColor" strokeDasharray="8 8" strokeWidth="1.5" />
            <circle cx="400" cy="400" r="220" stroke="currentColor" strokeWidth="1" />
            <path d="M0 400H800M400 0V800" stroke="currentColor" strokeWidth="1.5" />
            <rect height="300" rx="40" stroke="currentColor" strokeWidth="2" width="300" x="250" y="250" />
          </svg>
        </div>
        <div className="absolute -top-32 -left-32 w-80 h-80 rounded-full bg-teal-500/10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 -right-32 w-80 h-80 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />

        {/* Top Branding Pill */}
        <div className="relative z-10 space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-teal-600 text-white flex items-center justify-center font-black text-xl shadow-lg shadow-teal-900/40">
              K
            </div>
            <div>
              <div className="font-bold text-white text-lg tracking-tight leading-none">
                KLYRO <span className="text-teal-400 font-semibold text-xs">Business</span>
              </div>
              <div className="text-[10px] text-teal-300 font-medium tracking-wider uppercase mt-0.5">
                Unified Commercial ERP & POS
              </div>
            </div>
          </div>

          <div className="pt-2">
            <span className="text-[11px] font-semibold text-teal-400 uppercase tracking-widest block mb-1">
              Next-Gen POS & Hospitality Suite
            </span>
            <h1 className="text-2xl lg:text-3xl font-extrabold text-white tracking-tight leading-snug">
              All-in-one operating platform for modern Indian businesses.
            </h1>
            <p className="text-xs lg:text-sm text-slate-300 mt-2 leading-relaxed max-w-md">
              Purpose-built for resilient 16-hour shifts. Powering high-speed billing counters, multi-tier hotel room grids, GST e-invoicing, and customer retention.
            </p>
          </div>
        </div>

        {/* 3 High-Impact Value Proposition Cards */}
        <div className="relative z-10 space-y-3 my-6">
          {/* Item 1 */}
          <div className="p-3.5 rounded-2xl bg-slate-800/60 border border-slate-700/60 backdrop-blur-sm flex items-start gap-3">
            <div className="p-2 rounded-xl bg-teal-500/20 text-teal-300 shrink-0 mt-0.5">
              <CreditCard className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xs font-bold text-white">Fast Billing & Inventory</h3>
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 font-semibold">
                  F2 Blitz
                </span>
              </div>
              <p className="text-[11px] text-slate-300 mt-0.5 leading-relaxed">
                Sub-second thermal bill generation, GST e-invoicing auto-sync, kitchen display routing, and low-stock replenishment alerts.
              </p>
            </div>
          </div>

          {/* Item 2 */}
          <div className="p-3.5 rounded-2xl bg-slate-800/60 border border-slate-700/60 backdrop-blur-sm flex items-start gap-3">
            <div className="p-2 rounded-xl bg-teal-500/20 text-teal-300 shrink-0 mt-0.5">
              <Hotel className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xs font-bold text-white">Hotel PMS & Room Grid</h3>
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-teal-500/20 text-teal-300 font-semibold">
                  Live Tape Chart
                </span>
              </div>
              <p className="text-[11px] text-slate-300 mt-0.5 leading-relaxed">
                Real-time room occupancy matrix, 45-second guest check-in with digital Aadhaar scan, and consolidated checkout folios.
              </p>
            </div>
          </div>

          {/* Item 3 */}
          <div className="p-3.5 rounded-2xl bg-slate-800/60 border border-slate-700/60 backdrop-blur-sm flex items-start gap-3">
            <div className="p-2 rounded-xl bg-teal-500/20 text-teal-300 shrink-0 mt-0.5">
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
                Zero-friction digital bill receipts on WhatsApp, points accrual, and festive rewards driving repeat footfalls.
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
            KLYRO Core v4.2
          </div>
        </div>
      </div>

      {/* ── RIGHT PANEL: Sign In Form (6 cols) ── */}
      <div className="lg:col-span-6 p-8 lg:p-12 flex flex-col justify-between bg-white">
        <div>
          {/* Header Title */}
          <div className="space-y-1 mb-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl lg:text-2xl font-black text-slate-900 tracking-tight">
                Sign in to your store
              </h2>
              <span className="text-[11px] font-semibold text-teal-700 bg-teal-50 border border-teal-200 px-2.5 py-1 rounded-full">
                Business Admin
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Access your POS terminals, inventory ledger, and multi-vertical analytics.
            </p>
          </div>

          {/* Quick Simulated Role Picker for Testing */}
          <div className="mb-6 p-3 rounded-2xl bg-slate-50 border border-slate-200">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                Simulate Role Login
              </span>
              <span className="text-[10px] text-teal-700 font-mono font-semibold">
                Dev Session Preset
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {['OWNER', 'MANAGER', 'CASHIER', 'FRONT_DESK'].map((rId) => {
                const r = ROLES[rId];
                const active = selectedRole === rId;
                return (
                  <button
                    key={rId}
                    type="button"
                    onClick={() => setSelectedRole(rId)}
                    className={`px-2 py-1.5 rounded-xl text-[11px] font-semibold border transition-all truncate text-center ${
                      active
                        ? 'bg-teal-600 text-white border-teal-600 shadow-xs'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {r.badge.split(' ')[0]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick Demo Business Accounts Presets */}
          <div className="mb-4 p-2.5 rounded-xl bg-teal-50/70 border border-teal-200/60 text-xs">
            <div className="flex items-center justify-between mb-1.5">
              <span className="font-bold text-teal-900 text-[11px] flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-teal-600" /> Demo Business Credentials
              </span>
              <span className="text-[10px] text-teal-700 font-medium">1-Click Test</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => applyPreset('ramesh.mohanty@puriestate.in', 'Password@123', 'OWNER')}
                className="px-2 py-1 rounded-lg bg-white border border-teal-200 text-[10px] font-semibold text-slate-700 hover:bg-teal-100/50 hover:text-teal-900 transition-colors shadow-2xs"
              >
                🏨 Puri Grand Estate (Ramesh)
              </button>
              <button
                type="button"
                onClick={() => applyPreset('owner@kalingaresidency.com', 'Password@123', 'OWNER')}
                className="px-2 py-1 rounded-lg bg-white border border-teal-200 text-[10px] font-semibold text-slate-700 hover:bg-teal-100/50 hover:text-teal-900 transition-colors shadow-2xs"
              >
                👑 Kalinga Residency (Vikram)
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('phone');
                  setPhone('9845012345');
                  setOtp(['4', '8', '2', '6', '1', '9']);
                  setOtpSent(true);
                  setErrorMessage('');
                }}
                className="px-2 py-1 rounded-lg bg-white border border-teal-200 text-[10px] font-semibold text-slate-700 hover:bg-teal-100/50 hover:text-teal-900 transition-colors shadow-2xs"
              >
                📱 Demo OTP (482619)
              </button>
            </div>
          </div>

          {/* Error Banner */}
          {errorMessage && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-rose-500 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Mode Switcher Tabs (Phone OTP vs Password) */}
          <div className="flex rounded-xl bg-slate-100 p-1 mb-6 text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setAuthMode('phone');
                setOtpSent(false);
                setErrorMessage('');
              }}
              className={`flex-1 py-2 rounded-lg transition-all flex items-center justify-center gap-2 ${
                authMode === 'phone'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Instant OTP (WhatsApp / SMS)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('password');
                setErrorMessage('');
              }}
              className={`flex-1 py-2 rounded-lg transition-all flex items-center justify-center gap-2 ${
                authMode === 'password'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Email & Password</span>
            </button>
          </div>

          {/* Form Area */}
          {authMode === 'phone' ? (
            !otpSent ? (
              <form onSubmit={handleSendOtp} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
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
                      className="w-full pl-14 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm font-mono text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 transition-all"
                      required
                    />
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    An OTP will be delivered to your registered WhatsApp and SMS.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs tracking-wide shadow-md shadow-teal-700/20 flex items-center justify-center gap-2 transition-all hover:scale-[1.01]"
                >
                  <span>{loading ? 'Sending Verification Code...' : 'Get OTP Code'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            ) : (
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-xs font-bold text-slate-700">
                      Enter 6-Digit OTP Code
                    </label>
                    <button
                      type="button"
                      onClick={() => setOtpSent(false)}
                      className="text-[11px] text-teal-700 font-semibold hover:underline"
                    >
                      Change (+91 {phone})
                    </button>
                  </div>
                  <div className="flex gap-2 justify-between">
                    {otp.map((digit, i) => (
                      <input
                        key={i}
                        id={`otp-${i}`}
                        type="text"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => handleOtpChange(i, e.target.value)}
                        className="w-11 h-12 text-center font-mono font-bold text-lg rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-600 shadow-xs"
                      />
                    ))}
                  </div>
                  <div className="flex items-center justify-between mt-1.5">
                    <p className="text-[11px] text-emerald-600 flex items-center gap-1 font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Demo OTP: enter any 6 digits
                    </p>
                    <button
                      type="button"
                      onClick={() => setOtp(['4', '8', '2', '6', '1', '9'])}
                      className="text-[10px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded border border-emerald-200 hover:bg-emerald-100 font-semibold transition-colors"
                    >
                      Fill 482619
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs tracking-wide shadow-md shadow-teal-700/20 flex items-center justify-center gap-2 transition-all hover:scale-[1.01]"
                >
                  <span>{loading ? 'Verifying...' : `Continue to Dashboard (${selectedRole})`}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )
          ) : (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Business Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="owner@chaiandmore.in"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 transition-all"
                    required
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-slate-700">
                    Password
                  </label>
                  <Link to="/forgot-password" className="text-[11px] text-teal-700 hover:underline">
                    Forgot?
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 transition-all"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-3 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs tracking-wide shadow-md shadow-teal-700/20 flex items-center justify-center gap-2 transition-all hover:scale-[1.01]"
              >
                <span>{loading ? 'Authenticating...' : `Sign In as ${selectedRole}`}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {/* New to KLYRO Onboarding Link */}
          <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">Need a new business account?</span>
            <div className="flex items-center gap-3">
              <Link
                to="/register-business"
                className="text-teal-700 font-bold hover:underline flex items-center gap-1"
              >
                <span>Register Store</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <span className="text-slate-300">|</span>
              <Link
                to="/onboarding/create-business"
                className="text-slate-600 font-medium hover:underline"
              >
                Onboarding Wizard
              </Link>
            </div>
          </div>
        </div>

        {/* Footer Support Notice */}
        <div className="pt-6 flex items-center justify-between text-[11px] text-slate-400">
          <span>Need setup help? Call 1800-KLYRO-99</span>
          <Link to="/onboarding/getting-started" className="hover:text-slate-600">
            Hardware Checklist
          </Link>
        </div>
      </div>
    </div>
  );
}
