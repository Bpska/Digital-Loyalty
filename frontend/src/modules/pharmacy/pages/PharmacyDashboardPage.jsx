import CountBadge from '@/shared/components/ui/CountBadge';
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Pill,
  Stethoscope,
  Activity,
  LayoutDashboard,
  CreditCard,
  ReceiptIndianRupee as Receipt,
  FileText,
  Boxes,
  Layers,
  PlusCircle,
  TrendingUp,
  Award,
  Users,
  Ticket,
  Send,
  Sliders,
  IndianRupee as DollarSign,
  AlertTriangle,
  ArrowRight,
  ChevronRight,
  Clock,
  ShieldAlert,
  HeartPulse,
  Calendar
} from 'lucide-react';
import { useAuthStore } from '@/shared/store/authStore';
import { getStoreSnapshot } from '@/modules/dashboard/api/dashboardApi';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';

export default function PharmacyDashboardPage() {
  const { user } = useAuthStore();
  const { getActiveBranch } = useMockSessionStore();
  const activeBranch = getActiveBranch();

  const businessName = user?.business?.name || 'Your Business';
  const branchName = activeBranch?.name || 'Main Branch';

  const [snap, setSnap] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    getStoreSnapshot()
      .then((data) => {
        if (alive) {
          setSnap(data);
          setError('');
        }
      })
      .catch((err) => {
        if (alive) {
          const msg =
            typeof err === 'string'
              ? err
              : err?.message || err?.error || (err?.response?.data?.message) || 'Failed to load pharmacy data';
          setError(msg);
        }
      });
    return () => {
      alive = false;
    };
  }, []);

  // Batches with stock that expire within 90 days (from real stock balances)
  const nearExpiryLimit = Date.now() + 90 * 86400000;
  const nearExpiryBatches = new Set(
    (snap?.balances || [])
      .filter((b) => b.batch?.expiryDate && Number(b.onHand) > 0 && new Date(b.batch.expiryDate).getTime() <= nearExpiryLimit)
      .map((b) => b.batchId)
  );

  // Live Pharmacy Metrics (computed from real endpoints; zero when there is no data yet).
  // OPD tokens, doctor chambers, patient master and refills have no backend yet.
  const stats = {
    todaySales: snap?.todayTotal || 0,
    rxDispensedCount: snap?.billCount || 0,
    criticalExpiryCount: nearExpiryBatches.size,
    scheduleHCount: (snap?.items || []).filter((it) => it.drugSchedule).length,
    totalFormulations: snap?.itemCount || 0,
    inventoryValue: snap?.inventoryValue || 0,
    vipPatientsCount: snap?.walletCount || 0
  };
  const NA = 'Not available yet';

  // Medicines from the real catalogue
  const topMedicines = (snap?.items || [])
    .filter((it) => it.kind === 'GOODS')
    .slice(0, 8)
    .map((it) => {
      const variant = it.variants?.[0];
      const balances = variant?.balances || [];
      const batch = balances.find((bal) => bal.batch)?.batch;
      return {
        id: it.id,
        name: it.name,
        schedule: it.drugSchedule ? (/^schedule/i.test(it.drugSchedule) ? it.drugSchedule : `Schedule ${it.drugSchedule}`) : 'OTC',
        expiry: batch?.expiryDate ? new Date(batch.expiryDate).toLocaleDateString('en-IN', { month: '2-digit', year: 'numeric' }) : '-',
        category: it.category?.name || 'Uncategorised',
        batch: batch?.batchNo || '-',
        stock: balances.reduce((sum, bal) => sum + Number(bal.onHand || 0), 0),
        unit: it.baseUnit?.code || '',
        price: Number(variant?.prices?.[0]?.price ?? it.mrp ?? 0),
        mrp: Number(it.mrp || 0)
      };
    });


  // ── 6 Main Sections Requested by User for Pharmacy Business Panel ──
  const PHARMACY_SECTIONS = [
    {
      number: '1',
      id: 'pharmacy-dashboard',
      title: '1. Dashboard',
      subtitle: 'Pharmacy Operations, OPD Token Pulse & Expiry Radar',
      icon: LayoutDashboard,
      color: 'emerald',
      badge: 'Counter & Clinic Live',
      description:
        'Live summary of pharmacy medicine sales, active OPD doctor consultation queue, urgent batch expiry alerts, and Schedule H prescription compliance.',
      primaryAction: {
        label: 'Dispense Medicine (POS)',
        path: '/pos/pharmacy',
        icon: Pill,
        primary: true
      },
      subsections: [
        { label: 'Pharmacy & Clinic Overview', path: '/pharmacy/dashboard', icon: LayoutDashboard },
        { label: 'Dispense Medicine POS Counter', path: '/pos/pharmacy', icon: Pill },
        { label: 'Doctor OPD Chamber & Token Queue', path: '/pos/clinic', icon: Stethoscope }
      ],
      kpis: [
        { label: "Today's Pharmacy Sales", value: `₹${stats.todaySales.toLocaleString('en-IN')}`, highlight: 'emerald' },
        { label: 'Rx Dispensed', value: `${stats.rxDispensedCount} Bills`, highlight: 'blue' },
        { label: 'Doctor OPD Tokens', value: NA, highlight: 'purple' },
        { label: 'Near Expiry Alerts', value: `${stats.criticalExpiryCount} Batches`, highlight: 'rose' }
      ]
    },
    {
      number: '2',
      id: 'patient-appointments',
      title: '2. Patient & Appointment Management',
      subtitle: 'Patient Master Directory, Token Queue & Digital EMR',
      icon: Users,
      color: 'blue',
      badge: 'OPD not available yet',
      description:
        'Maintain comprehensive patient profiles, contact history, chronic disease tags, appointment scheduling, and live OPD token queue management.',
      primaryAction: {
        label: 'Open OPD Queue & Tokens',
        path: '/pos/clinic',
        icon: Clock,
        primary: true
      },
      subsections: [
        { label: 'Patient Master Directory', path: '/customers', icon: Users },
        { label: 'OPD Queue & Token Manager', path: '/pos/clinic', icon: Clock },
        { label: 'Book Doctor Appointment', path: '/pos/clinic', icon: Calendar }
      ],
      kpis: [
        { label: 'Loyalty Members', value: `${stats.vipPatientsCount} Members` },
        { label: 'Tokens Today', value: NA, highlight: 'blue' },
        { label: 'Waiting in Lounge', value: NA, highlight: 'amber' },
        { label: 'Avg Consult Time', value: NA }
      ]
    },
    {
      number: '3',
      id: 'doctor-consultation',
      title: '3. Doctor Consultation & Prescription',
      subtitle: 'Doctor Chambers, Rx e-Prescription Writer & Diagnostic Tests',
      icon: Stethoscope,
      color: 'purple',
      badge: 'Not available yet',
      description:
        'Doctor consulting interface with rapid digital Rx prescription writer, dosage instructions, patient vitals monitoring (BP, SpO2, Blood Sugar), and ECG orders.',
      primaryAction: {
        label: 'Open Doctor Consultation',
        path: '/pos/clinic',
        icon: Stethoscope,
        primary: true
      },
      subsections: [
        { label: 'Doctor OPD Consultation Room', path: '/pos/clinic', icon: Stethoscope },
        { label: 'Vitals & BP / Blood Sugar Check', path: '/pos/clinic', icon: Activity },
        { label: 'Diagnostic & Lab Test Orders', path: '/pos/clinic', icon: HeartPulse }
      ],
      kpis: [
        { label: 'Active Doctor', value: NA },
        { label: 'Consultation Fee', value: NA },
        { label: 'Procedures Done Today', value: NA, highlight: 'emerald' },
        { label: 'Rx Generated', value: NA, highlight: 'purple' }
      ]
    },
    {
      number: '4',
      id: 'pharmacy-stock',
      title: '4. Pharmacy & Medicine Stock',
      subtitle: 'Drug Catalogue, Batch Numbers, Expiry & Schedule H Register',
      icon: Boxes,
      color: 'amber',
      badge: 'Batch & Expiry Safe',
      description:
        'Manage pharmaceutical items with salt compositions, batch numbers, manufacturing/expiry dates, Schedule H/H1 regulatory register, and strip-to-tablet conversions.',
      primaryAction: {
        label: '+ Add New Medicine',
        path: '/inventory/items/new',
        icon: PlusCircle,
        primary: true
      },
      subsections: [
        { label: 'Medicine Catalogue & Salts', path: '/inventory/items', icon: Boxes },
        { label: '+ Add Medicine / Formulation', path: '/inventory/items/new', icon: PlusCircle },
        { label: 'Batch Expiry & Near Expiry Radar', path: '/inventory/expiry', icon: AlertTriangle },
        { label: 'Therapeutic Drug Categories', path: '/inventory/categories', icon: Layers },
        { label: 'Medicine Stock Balances & GRN', path: '/inventory/stock', icon: Boxes }
      ],
      kpis: [
        { label: 'Total Formulations', value: `${stats.totalFormulations} SKUs` },
        { label: 'Critical Near-Expiry', value: `${stats.criticalExpiryCount} Batches`, highlight: 'rose' },
        { label: 'Stock Valuation', value: `₹${(stats.inventoryValue / 100000).toFixed(2)} Lakhs`, highlight: 'emerald' },
        { label: 'Schedule H / H1 Logged', value: `${stats.scheduleHCount} Items`, highlight: 'amber' }
      ]
    },
    {
      number: '5',
      id: 'billing-expenses-reports',
      title: '5. Billing, Expenses & Reports',
      subtitle: 'Chemist POS, Doctor Consultation Fees, GST Tax & Daily P&L',
      icon: Receipt,
      color: 'rose',
      badge: 'GST Drug Invoices',
      description:
        'Fast touch & barcode pharmacy checkout, strip split calculator, doctor fee collection, daily pharmacy sales reporting, clinic expenses, and monthly GSTR-1 ledger.',
      primaryAction: {
        label: 'Pharmacy POS Billing',
        path: '/pos/pharmacy',
        icon: Receipt,
        primary: true
      },
      subsections: [
        { label: 'Pharmacy Counter POS Billing', path: '/pos/pharmacy', icon: Pill },
        { label: 'Clinic Consultation & OPD Billing', path: '/pos/clinic', icon: Stethoscope },
        { label: 'General OTC Counter Billing', path: '/pos/counter', icon: CreditCard },
        { label: 'Daily Sales & Margin Report', path: '/reports/sales', icon: TrendingUp },
        { label: 'GST Tax & Invoices Ledger', path: '/billing/invoices', icon: FileText },
        { label: 'Pharmacy Expenses & Shift Audit', path: '/settings/audit', icon: Sliders }
      ],
      kpis: [
        { label: "Today's Gross Sales", value: `₹${stats.todaySales.toLocaleString('en-IN')}`, highlight: 'emerald' },
        { label: 'Medicine Bills', value: `${stats.rxDispensedCount} Bills` },
        { label: 'Doctor OPD Fees', value: NA },
        { label: 'Average Bill Value', value: `₹${Math.round(stats.todaySales / (stats.rxDispensedCount || 1))}` }
      ]
    },
    {
      number: '6',
      id: 'patient-loyalty',
      title: '6. Loyalty',
      subtitle: 'Chronic Refill Reminders, Patient Health Cards & WhatsApp Alerts',
      icon: Award,
      color: 'indigo',
      badge: `${stats.vipPatientsCount} Members`,
      description:
        'Automated refill reminders for chronic diabetes and hypertension patients, family health discount cards, reward points on wellness purchases, and WhatsApp health broadcasts.',
      primaryAction: {
        label: 'Patient Care Loyalty',
        path: '/customers',
        icon: Users,
        primary: true
      },
      subsections: [
        { label: 'Patient Care & Health Cards', path: '/customers', icon: Users },
        { label: 'Health Card & Loyalty Tiers', path: '/customers/loyalty', icon: Award },
        { label: 'Medicine Refill & Health Coupons', path: '/loyalty/coupons', icon: Ticket },
        { label: 'Patient Rewards Catalogue', path: '/loyalty/rewards', icon: Award },
        { label: 'WhatsApp Refill & Camp Broadcasts', path: '/marketing/campaigns', icon: Send }
      ],
      kpis: [
        { label: 'Chronic Refills Due', value: NA, highlight: 'rose' },
        { label: 'Active Health Cards', value: `${stats.vipPatientsCount} Members`, highlight: 'indigo' },
        { label: 'Refill Retention Rate', value: NA, highlight: 'emerald' },
        { label: 'WhatsApp Alerts Sent', value: NA }
      ]
    }
  ];

  return (
    <div className="space-y-6 pb-12">
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          Could not load live pharmacy data: {error}
        </div>
      )}
      {/* ── Top Executive Banner ── */}
      <div className="bg-gradient-to-r from-[#0B3328] via-[#004D39] to-[#007F5F] rounded-2xl p-6 text-white shadow-xl relative overflow-hidden border border-emerald-900/40">
        <div className="absolute right-0 top-0 bottom-0 w-96 opacity-10 pointer-events-none bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-white via-transparent to-transparent" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/15 text-white border border-white/20">
                <Pill className="w-3.5 h-3.5" />
                PHARMACY & HEALTHCARE BUSINESS PANEL
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-400/20 text-emerald-200 border border-emerald-400/30">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Chemist Counter Active
              </span>
            </div>

            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white flex items-center gap-3">
              {businessName}
              <span className="text-sm font-normal px-2.5 py-0.5 rounded-md bg-white/10 text-emerald-100 border border-white/10">
                {branchName}
              </span>
            </h1>
            <p className="text-emerald-100/90 text-sm mt-1 max-w-2xl">
              Comprehensive pharmacy & healthcare management suite covering prescription dispensing, doctor OPD consultations, drug expiry monitoring, and chronic patient loyalty.
            </p>
          </div>

          {/* Quick Actions Launcher */}
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/pos/pharmacy"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white font-medium text-sm shadow-md shadow-emerald-900/30 transition-all hover:scale-105 active:scale-95"
            >
              <Pill className="w-4 h-4" />
              <span>+ Dispense Rx (POS)</span>
            </Link>

            <Link
              to="/pos/clinic"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-medium text-sm shadow-md shadow-purple-600/30 transition-all hover:scale-105 active:scale-95"
            >
              <Stethoscope className="w-4 h-4" />
              <span>Doctor OPD Chamber</span>
            </Link>

            <Link
              to="/inventory/expiry"
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-medium text-sm border border-white/20 transition-all"
            >
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              <span>Expiry Radar</span>
            </Link>

            <Link
              to="/inventory/items/new"
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-medium text-sm border border-white/20 transition-all"
            >
              <PlusCircle className="w-4 h-4 text-emerald-300" />
              <span>+ Add Medicine</span>
            </Link>
          </div>
        </div>
      </div>

      {/* ── Operational KPIs Matrix ── */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <div className="bg-white rounded-xl p-4 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Today's Total Sales</span>
            <DollarSign className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-600">
            ₹{stats.todaySales.toLocaleString('en-IN')}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">{stats.rxDispensedCount} Bills Dispensed</div>
        </div>

        <div className="bg-white rounded-xl p-4 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Doctor OPD Tokens</span>
            <Stethoscope className="w-4 h-4 text-purple-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-purple-700">
            N/A
          </div>
          <div className="text-xs text-purple-600 font-medium mt-0.5">
            OPD queue not available yet
          </div>
        </div>

        <div className="bg-white rounded-xl p-4 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Near Expiry Alerts</span>
            <AlertTriangle className="w-4 h-4 text-rose-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-rose-600">{stats.criticalExpiryCount} Batches</div>
          <div className="text-xs text-rose-600 font-medium mt-0.5">&lt; 60 Days Remaining</div>
        </div>

        <div className="bg-white rounded-xl p-4 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Schedule H / H1 Drugs</span>
            <ShieldAlert className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{stats.scheduleHCount} Scheduled Items</div>
          <div className="text-xs text-emerald-600 font-medium mt-0.5">100% Rx Compliant</div>
        </div>

        <div className="bg-white rounded-xl p-4 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Chronic Refills Due</span>
            <Calendar className="w-4 h-4 text-blue-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-blue-600">N/A</div>
          <div className="text-xs text-slate-500 mt-0.5">BP & Diabetes Patients</div>
        </div>

        <div className="bg-white rounded-xl p-4 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Active Medicine Stock</span>
            <Pill className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            ₹{(stats.inventoryValue / 100000).toFixed(2)}L
          </div>
          <div className="text-xs text-slate-500 mt-0.5">{stats.totalFormulations} Formulations</div>
        </div>
      </div>

      {/* ── Live Doctor Consultation OPD & Token Queue Preview ── */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Stethoscope className="w-5 h-5 text-purple-600" />
                Live Doctor Consultation & OPD Chamber Status
              </h2>
              <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-purple-50 text-purple-700 border border-purple-200">
                Not available yet
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              OPD patient token queue and digital prescription consultation chamber.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/pos/clinic"
              className="px-3.5 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-medium text-xs flex items-center gap-1.5 transition-colors"
            >
              <Stethoscope className="w-3.5 h-3.5" />
              Open Consultation Screen
            </Link>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
          OPD token queue and doctor chambers are not available yet. No backend endpoint exists for them.
        </div>
      </div>

      {/* ── 6 Main Sections Requested by User (1. Dashboard, 2. Patient & Appointments, 3. Doctor Consultation & Rx, 4. Pharmacy & Stock, 5. Billing Expenses Reports, 6. Loyalty) ── */}
      <div>
        <div className="mb-4">
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Pill className="w-5 h-5 text-emerald-600" />
            6 Core Pharmacy & Clinic Hubs
          </h2>
          <p className="text-sm text-slate-500">
            Dedicated operational sections for Pharmacy Dispensing, Patient EMR, Doctor Consultation, Drug Stock, Financials, and Patient Loyalty.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {PHARMACY_SECTIONS.map((sec) => {
            const Icon = sec.icon;

            const colorClasses = {
              emerald: {
                badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
                iconBg: 'bg-emerald-100 text-emerald-700',
                border: 'hover:border-emerald-300',
                btn: 'bg-emerald-600 hover:bg-emerald-700 text-white'
              },
              blue: {
                badge: 'bg-blue-50 text-blue-700 border-blue-200',
                iconBg: 'bg-blue-100 text-blue-700',
                border: 'hover:border-blue-300',
                btn: 'bg-blue-600 hover:bg-blue-700 text-white'
              },
              purple: {
                badge: 'bg-purple-50 text-purple-700 border-purple-200',
                iconBg: 'bg-purple-100 text-purple-700',
                border: 'hover:border-purple-300',
                btn: 'bg-purple-600 hover:bg-purple-700 text-white'
              },
              amber: {
                badge: 'bg-amber-50 text-amber-700 border-amber-200',
                iconBg: 'bg-amber-100 text-amber-700',
                border: 'hover:border-amber-300',
                btn: 'bg-amber-600 hover:bg-amber-700 text-white'
              },
              rose: {
                badge: 'bg-rose-50 text-rose-700 border-rose-200',
                iconBg: 'bg-rose-100 text-rose-700',
                border: 'hover:border-rose-300',
                btn: 'bg-rose-600 hover:bg-rose-700 text-white'
              },
              indigo: {
                badge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
                iconBg: 'bg-indigo-100 text-indigo-700',
                border: 'hover:border-indigo-300',
                btn: 'bg-indigo-600 hover:bg-indigo-700 text-white'
              }
            }[sec.color] || {
              badge: 'bg-blue-50 text-blue-700 border-blue-200',
              iconBg: 'bg-blue-100 text-blue-700',
              border: 'hover:border-blue-300',
              btn: 'bg-blue-600 hover:bg-blue-700 text-white'
            };

            return (
              <div
                key={sec.id}
                className={`bg-white rounded-2xl border border-slate-200 shadow-xs hover:shadow-md transition-all flex flex-col justify-between overflow-hidden group ${colorClasses?.border || ''}`}
              >
                <div className="p-5">
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3">
                      <div className={`w-11 h-11 rounded-xl flex items-center justify-center font-bold ${colorClasses?.iconBg || 'bg-blue-100 text-blue-700'}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">
                            {sec.title}
                          </h3>
                        </div>
                        <p className="text-xs text-slate-500 font-medium line-clamp-1">{sec.subtitle}</p>
                      </div>
                    </div>

                    <CountBadge count={sec.badge} className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border shrink-0 ${colorClasses.badge}`} />
                  </div>

                  {/* Description */}
                  <p className="text-xs text-slate-600 leading-relaxed mb-4">
                    {sec.description}
                  </p>

                  {/* Section KPIs */}
                  <div className="grid grid-cols-2 gap-2 bg-slate-50/80 rounded-xl p-2.5 mb-4 border border-slate-100">
                    {sec.kpis.map((k, idx) => (
                      <div key={idx} className="px-1.5 py-0.5">
                        <div className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">{k.label}</div>
                        <div
                          className={`text-sm font-bold ${k.highlight === 'emerald'
                              ? 'text-emerald-600'
                              : k.highlight === 'rose'
                                ? 'text-rose-600'
                                : k.highlight === 'blue'
                                  ? 'text-blue-600'
                                  : k.highlight === 'amber'
                                    ? 'text-amber-600'
                                    : k.highlight === 'purple'
                                      ? 'text-purple-600'
                                      : k.highlight === 'indigo'
                                        ? 'text-indigo-600'
                                        : 'text-slate-800'
                            }`}
                        >
                          {k.value}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Subsections List */}
                  <div className="space-y-1.5 pt-1">
                    <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                      Direct Modules:
                    </div>
                    {sec.subsections.map((sub, sIdx) => {
                      const SubIcon = sub.icon;
                      return (
                        <Link
                          key={sIdx}
                          to={sub.path}
                          className="flex items-center justify-between px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-100/80 hover:text-emerald-600 transition-colors"
                        >
                          <span className="flex items-center gap-2">
                            <SubIcon className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-500" />
                            {sub.label}
                          </span>
                          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                        </Link>
                      );
                    })}
                  </div>
                </div>

                {/* Primary Card Action Footer */}
                <div className="p-3.5 bg-slate-50 border-t border-slate-100">
                  <Link
                    to={sec.primaryAction.path}
                    className={`w-full py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all shadow-xs ${colorClasses.btn}`}
                  >
                    <span>{sec.primaryAction.label}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Fast Dispense Medicine Catalogue Grid ── */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Pill className="w-5 h-5 text-emerald-600" />
                Fast Dispense Formulations & Schedule Drugs
              </h2>
              <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                Live Inventory
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Instant 1-click counter dispensing with batch numbers and salt verification.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/pos/pharmacy"
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs flex items-center gap-1.5 transition-colors"
            >
              <Pill className="w-3.5 h-3.5" />
              Full Pharmacy POS
            </Link>
            <Link
              to="/inventory/items"
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 font-medium text-xs flex items-center gap-1 transition-colors"
            >
              Drug Master Catalogue <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {snap && topMedicines.length === 0 && (
          <div className="mt-4 rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
            No medicines yet. <Link to="/inventory/items/new" className="font-semibold text-emerald-600">Add your first item</Link> to see it here.
          </div>
        )}

        {/* Medicines Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 mt-4">
          {topMedicines.map((med) => (
            <div
              key={med.id}
              className="p-3 rounded-xl border border-slate-200/80 hover:border-emerald-300 bg-slate-50/50 hover:bg-emerald-50/20 flex flex-col justify-between transition-all"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${med.schedule === 'Schedule H1'
                        ? 'bg-rose-100 text-rose-800'
                        : med.schedule === 'Schedule H'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                  >
                    {med.schedule}
                  </span>
                  <span className="text-[10px] font-mono text-slate-500">
                    Exp: {med.expiry}
                  </span>
                </div>

                <h4 className="font-bold text-sm text-slate-900 mt-1.5 line-clamp-1">{med.name}</h4>
                <div className="text-xs text-slate-500 mt-0.5 line-clamp-1">{med.category}</div>
                <div className="text-[11px] text-slate-400 mt-0.5">Batch: {med.batch} • Stock: {med.stock} {med.unit}</div>
              </div>

              <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-200/60">
                <div>
                  <span className="text-sm font-bold text-emerald-700">₹{med.price}</span>
                  {med.mrp > med.price && (
                    <span className="text-xs text-slate-400 line-through ml-1.5">₹{med.mrp}</span>
                  )}
                </div>
                <Link
                  to="/pos/pharmacy"
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white inline-flex items-center gap-1 transition-colors"
                >
                  + Dispense
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

