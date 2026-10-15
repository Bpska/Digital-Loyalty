import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useMockSessionStore } from '@/store/mockSessionStore';
import {
  UtensilsCrossed,
  Hotel,
  ShoppingBag,
  Pill,
  Stethoscope,
  Check,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  ShieldCheck,
  Building2,
  Headphones,
  Save,
  CheckCircle2,
  HelpCircle
} from 'lucide-react';

const VERTICAL_OPTIONS = [
  {
    id: 'restaurant',
    title: 'Café, Restaurant & Dining',
    badge: 'Popular',
    badgeColor: 'teal',
    description: 'Dine-in tables, captain order punch, kitchen display (KDS), Zomato/Swiggy order sync.',
    features: ['Table Floor Plan & KOT', 'Split Bill & Modifiers', 'Kitchen Display Terminal (KDS)'],
    icon: UtensilsCrossed
  },
  {
    id: 'hotel',
    title: 'Hotel, Resort & Homestays',
    badge: 'PMS Ready',
    badgeColor: 'amber',
    description: 'Room inventory grid, 45-second guest check-in, Aadhaar scanner, and consolidated folios.',
    features: ['Room Assignment Tape Chart', 'Rates & Availability Matrix', 'Direct & OTA Channel Sync'],
    icon: Hotel
  },
  {
    id: 'retail',
    title: 'Retail, Supermarket & Kirana',
    badge: 'High Speed',
    badgeColor: 'blue',
    description: 'Rapid barcode scanner checkout (F2 Blitz), weighing scale integration, and barcode printing.',
    features: ['Barcode Scanner Blitz', 'Weighing Scale Integration', 'Low-Stock Reorder Triggers'],
    icon: ShoppingBag
  },
  {
    id: 'pharmacy',
    title: 'Pharmacy & Chemists (Rx)',
    badge: 'Compliance',
    badgeColor: 'rose',
    description: 'Batch-wise expiry alerts, Schedule H1 drug compliance notes, and supplier credit registers.',
    features: ['Batch & Expiry Date Matrix', 'Schedule H Drug Registers', 'Near-Expiry Return to Vendor'],
    icon: Pill
  },
  {
    id: 'clinic',
    title: 'Polyclinic & Doctor OPD',
    badge: 'Healthcare',
    badgeColor: 'purple',
    description: 'Doctor consultation tokens, patient visit history, procedure charges, and prescription slips.',
    features: ['Token Queue Management', 'Consultation Fee Splitting', 'Diagnostic Test Billing'],
    icon: Stethoscope
  }
];

export default function CreateBusinessWizardPage() {
  const navigate = useNavigate();
  const { modules, toggleModule } = useMockSessionStore();

  const [step, setStep] = useState(2); // Step 2 (Type)
  const [selectedVerticals, setSelectedVerticals] = useState({
    restaurant: true,
    hotel: true,
    retail: false,
    pharmacy: false,
    clinic: false
  });

  const [businessName, setBusinessName] = useState('Kalinga Residency & Grand Dine');
  const [gstin, setGstin] = useState('29AABCK1234F1Z5');
  const [city, setCity] = useState('Bengaluru');

  const toggleSelection = (id) => {
    setSelectedVerticals((prev) => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const handleContinue = (e) => {
    e.preventDefault();
    if (step === 2) {
      setStep(3);
    } else if (step === 3) {
      setStep(4);
    } else {
      navigate('/onboarding/getting-started');
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6 font-sans text-slate-800 pb-12 animate-in fade-in duration-200">
      {/* Top Header */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-teal-600 text-white flex items-center justify-center font-black text-lg shadow-md shadow-teal-700/30">
            K
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-black text-slate-900 tracking-tight">
                Setup New Business Workspace
              </h1>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200">
                Step {step} of 4
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Configure verticals, catalog presets, and localized tax profiles
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500">
            <Headphones className="w-4 h-4 text-teal-600" />
            <span>Need help?</span>
            <a href="tel:+918000123456" className="font-bold text-teal-700 hover:underline">
              1800-KLYRO-99
            </a>
          </div>
          <button
            onClick={() => navigate('/dashboard')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save & Exit</span>
          </button>
        </div>
      </div>

      {/* Stepper Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {/* Step 1 */}
          <div className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-50">
            <div className="w-6 h-6 rounded-full bg-teal-600 text-white flex items-center justify-center text-xs font-bold shrink-0">
              <Check className="w-3.5 h-3.5" />
            </div>
            <div className="truncate">
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Step 1 · Account</div>
              <div className="text-xs font-semibold text-slate-800 truncate">Vikram Sharma · verified</div>
            </div>
          </div>

          {/* Step 2 */}
          <div
            className={`flex items-center gap-2.5 p-2 rounded-xl transition-all cursor-pointer ${
              step === 2 ? 'bg-teal-50 border border-teal-200' : 'bg-slate-50'
            }`}
            onClick={() => setStep(2)}
          >
            <div
              className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                step > 2
                  ? 'bg-teal-600 text-white'
                  : step === 2
                  ? 'bg-teal-600 text-white shadow-xs'
                  : 'bg-slate-200 text-slate-600'
              }`}
            >
              {step > 2 ? <Check className="w-3.5 h-3.5" /> : '2'}
            </div>
            <div className="truncate">
              <div className="text-[10px] font-bold text-teal-700 uppercase tracking-wider">Step 2 · Verticals</div>
              <div className="text-xs font-semibold text-slate-900 truncate">Select Modules</div>
            </div>
          </div>

          {/* Step 3 */}
          <div
            className={`flex items-center gap-2.5 p-2 rounded-xl transition-all cursor-pointer ${
              step === 3 ? 'bg-teal-50 border border-teal-200' : 'bg-slate-50 opacity-80'
            }`}
            onClick={() => setStep(3)}
          >
            <div
              className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                step > 3
                  ? 'bg-teal-600 text-white'
                  : step === 3
                  ? 'bg-teal-600 text-white'
                  : 'bg-slate-200 text-slate-600'
              }`}
            >
              {step > 3 ? <Check className="w-3.5 h-3.5" /> : '3'}
            </div>
            <div className="truncate">
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Step 3 · Details</div>
              <div className="text-xs font-semibold text-slate-800 truncate">GSTIN & Branches</div>
            </div>
          </div>

          {/* Step 4 */}
          <div
            className={`flex items-center gap-2.5 p-2 rounded-xl transition-all cursor-pointer ${
              step === 4 ? 'bg-teal-50 border border-teal-200' : 'bg-slate-50 opacity-70'
            }`}
            onClick={() => setStep(4)}
          >
            <div
              className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                step === 4 ? 'bg-teal-600 text-white' : 'bg-slate-200 text-slate-600'
              }`}
            >
              4
            </div>
            <div className="truncate">
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Step 4 · Finish</div>
              <div className="text-xs font-semibold text-slate-800 truncate">Launch Workspace</div>
            </div>
          </div>
        </div>
      </div>

      {/* Step 2 Content: Vertical Selector */}
      {step === 2 && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 md:p-8 shadow-sm space-y-6">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-teal-700 text-xs font-bold uppercase tracking-wider">
              <Building2 className="w-4 h-4" />
              <span>Multi-Vertical Hybrid Operating Engine</span>
            </div>
            <h2 className="text-xl md:text-2xl font-black text-slate-900 tracking-tight">
              What type of business do you run?
            </h2>
            <p className="text-xs md:text-sm text-slate-500 max-w-2xl">
              Select one or multiple categories. KLYRO will automatically configure your POS keyboards, inventory registers, and floor plans.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {VERTICAL_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const isSelected = !!selectedVerticals[opt.id];

              return (
                <div
                  key={opt.id}
                  onClick={() => toggleSelection(opt.id)}
                  className={`p-5 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between ${
                    isSelected
                      ? 'border-teal-600 bg-teal-50/40 shadow-sm'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex items-center gap-3">
                        <div
                          className={`p-2.5 rounded-xl ${
                            isSelected ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          <Icon className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="font-bold text-sm text-slate-900 leading-tight">
                            {opt.title}
                          </h3>
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                            {opt.badge}
                          </span>
                        </div>
                      </div>

                      <div
                        className={`w-6 h-6 rounded-lg flex items-center justify-center border transition-all ${
                          isSelected
                            ? 'bg-teal-600 border-teal-600 text-white shadow-xs'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {isSelected && <Check className="w-4 h-4 stroke-[2.5]" />}
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed mb-4">
                      {opt.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 space-y-1">
                    {opt.features.map((feat, idx) => (
                      <div key={idx} className="flex items-center gap-2 text-[11px] text-slate-500">
                        <div className="w-1.5 h-1.5 rounded-full bg-teal-600 shrink-0" />
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-4 flex items-center justify-between border-t border-slate-100">
            <button
              onClick={() => navigate('/auth/login')}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-slate-600 hover:text-slate-900 text-xs font-semibold transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back: Login</span>
            </button>

            <button
              onClick={handleContinue}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-md shadow-teal-700/20 transition-all hover:scale-[1.01]"
            >
              <span>Continue: GST & Branch Details</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step 3 Content: GST & Branch Setup */}
      {step === 3 && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 md:p-8 shadow-sm space-y-6">
          <div className="space-y-1">
            <span className="text-teal-700 text-xs font-bold uppercase tracking-wider block">
              Step 3 of 4 · Identity & Compliances
            </span>
            <h2 className="text-xl md:text-2xl font-black text-slate-900 tracking-tight">
              Business Legal Identity & First Outlet
            </h2>
            <p className="text-xs md:text-sm text-slate-500 max-w-2xl">
              We validate GSTIN with the GST Suvidha Provider (GSP) to automatically configure your tax rates, state codes, and legal billing headers.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Trade / Brand Name</label>
              <input
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">GSTIN Number (15 Digits)</label>
              <div className="relative">
                <input
                  type="text"
                  value={gstin}
                  onChange={(e) => setGstin(e.target.value.toUpperCase())}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 uppercase"
                />
                <span className="absolute right-3 top-2.5 px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                  Active Verified
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Primary Branch / Outlet</label>
              <input
                type="text"
                defaultValue="Indiranagar Flagship Cafe & Suites"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">City / State</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
              />
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-teal-50/60 border border-teal-200 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
            <div className="text-xs text-teal-900">
              <span className="font-bold">E-Way Bill & E-Invoicing Auto-Enabled:</span> Because your business has an active GSTIN in Karnataka (State 29), KLYRO will format invoices according to Rule 48(4) of the CGST Rules.
            </div>
          </div>

          <div className="pt-4 flex items-center justify-between border-t border-slate-100">
            <button
              onClick={() => setStep(2)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-slate-600 hover:text-slate-900 text-xs font-semibold"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back: Verticals</span>
            </button>

            <button
              onClick={handleContinue}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-md shadow-teal-700/20 transition-all hover:scale-[1.01]"
            >
              <span>Continue: Review Flow</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step 4 Content: Finish & Launch */}
      {step === 4 && (
        <div className="bg-white rounded-3xl border border-slate-200 p-8 shadow-sm text-center space-y-6">
          <div className="w-16 h-16 rounded-3xl bg-teal-50 border border-teal-200 text-teal-700 mx-auto flex items-center justify-center shadow-inner">
            <CheckCircle2 className="w-8 h-8" />
          </div>

          <div className="space-y-1 max-w-md mx-auto">
            <span className="text-[11px] font-bold text-teal-700 uppercase tracking-widest bg-teal-50 px-3 py-1 rounded-full">
              Ready to Launch
            </span>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight pt-2">
              Workspace Prepared for {businessName}
            </h2>
            <p className="text-xs text-slate-500">
              Your default billing registers, GST tax rates, room inventory templates, and WhatsApp loyalty rules have been seeded.
            </p>
          </div>

          <div className="max-w-lg mx-auto flex flex-col sm:flex-row gap-3 justify-center pt-4">
            <Link
              to="/onboarding/overview-flow"
              className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold transition-colors"
            >
              <span>View Interactive Architecture Flow</span>
            </Link>
            <Link
              to="/onboarding/getting-started"
              className="flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-md shadow-teal-700/20 transition-all"
            >
              <span>Open Hardware Checklist</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
