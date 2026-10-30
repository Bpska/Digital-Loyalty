import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Pill,
  Stethoscope,
  Activity,
  LayoutDashboard,
  CreditCard,
  Receipt,
  FileText,
  Boxes,
  Layers,
  PlusCircle,
  Truck,
  BarChart3,
  TrendingUp,
  Award,
  Users,
  Ticket,
  Send,
  Sliders,
  DollarSign,
  AlertTriangle,
  CheckCircle2,
  ScanLine,
  ArrowRight,
  ChevronRight,
  Clock,
  ShieldAlert,
  HeartPulse,
  Calendar,
  Sparkles,
  FileCheck2,
  Building2,
  BadgeAlert,
  Printer
} from 'lucide-react';
import { useAuthStore } from '@/shared/store/authStore';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';

export default function PharmacyDashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { getActiveBranch } = useMockSessionStore();
  const activeBranch = getActiveBranch();

  const businessName = user?.business?.name || 'Apollo Sanjeevani Pharmacy & Clinic';
  const branchName = activeBranch?.name || 'Main Chemist & OPD • PH-01';

  // Live Pharmacy & Clinic Metrics
  const [stats, setStats] = useState({
    todaySales: 34250,
    rxDispensedCount: 78,
    doctorTokensTotal: 28,
    doctorTokensConsulted: 14,
    doctorTokensWaiting: 14,
    currentOpdToken: 15,
    criticalExpiryCount: 3,
    scheduleHCount: 19,
    chronicRefillsPending: 12,
    totalFormulations: 248,
    inventoryValue: 560000,
    vipPatientsCount: 36
  });

  // Doctor OPD chamber status
  const doctorChamber = {
    name: 'Dr. S. Mishra',
    degree: 'MD, Gen. Medicine (Reg #MCI-29410)',
    chamber: 'Chamber #02',
    specialty: 'General Medicine & Diabetology',
    status: 'ACTIVE_CONSULTING',
    shift: 'Evening OPD (5:00 PM - 9:00 PM)'
  };

  // Top fast-dispensing medicines preview
  const [topMedicines] = useState([
    { code: 'MED-PCM-650', name: 'Dolo 650mg Paracetamol Tablets', salt: 'Paracetamol 650mg', batch: 'DL-8821', expiry: '11/2027', price: 34, mrp: 38, schedule: 'OTC', stock: 120 },
    { code: 'MED-PAN-40', name: 'Pan 40 Tablet', salt: 'Pantoprazole 40mg', batch: 'PN-4412', expiry: '08/2026', price: 155, mrp: 172, schedule: 'Schedule H', stock: 65 },
    { code: 'MED-AUG-625', name: 'Augmentin 625 Duo Tablet', salt: 'Amoxicillin + Clavulanic Acid', batch: 'AG-9021', expiry: '04/2026', price: 215, mrp: 238, schedule: 'Schedule H1', stock: 24 },
    { code: 'MED-TEL-40', name: 'Telma 40mg Tablet', salt: 'Telmisartan 40mg', batch: 'TL-1092', expiry: '01/2027', price: 130, mrp: 145, schedule: 'Schedule H', stock: 45 },
    { code: 'MED-GLY-500', name: 'Glycomet GP 1 Tablet', salt: 'Metformin + Glimepiride', batch: 'GL-5531', expiry: '09/2026', price: 112, mrp: 128, schedule: 'Schedule H', stock: 38 },
    { code: 'MED-AZI-500', name: 'Azithral 500mg Tablet', salt: 'Azithromycin 500mg', batch: 'AZ-7729', expiry: '06/2026', price: 125, mrp: 138, schedule: 'Schedule H', stock: 18 },
    { code: 'MED-MON-LC', name: 'Montair-LC Tablet', salt: 'Montelukast + Levocetirizine', batch: 'MT-3109', expiry: '12/2026', price: 180, mrp: 202, schedule: 'Schedule H', stock: 40 },
    { code: 'MED-D3-60K', name: 'Calcirol 60000 IU Sachet', salt: 'Cholecalciferol (Vitamin D3)', batch: 'CL-8803', expiry: '03/2027', price: 58, mrp: 65, schedule: 'OTC', stock: 90 }
  ]);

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
        { label: 'Doctor OPD Tokens', value: `Token #${stats.currentOpdToken} (${stats.doctorTokensConsulted}/${stats.doctorTokensTotal})`, highlight: 'purple' },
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
      badge: `${stats.doctorTokensWaiting} In OPD Queue`,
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
        { label: 'Patients Registered', value: '1,420 Master' },
        { label: 'Tokens Today', value: `${stats.doctorTokensTotal} Issued`, highlight: 'blue' },
        { label: 'Waiting in Lounge', value: `${stats.doctorTokensWaiting} Patients`, highlight: 'amber' },
        { label: 'Avg Consult Time', value: '12 mins' }
      ]
    },
    {
      number: '3',
      id: 'doctor-consultation',
      title: '3. Doctor Consultation & Prescription',
      subtitle: 'Doctor Chambers, Rx e-Prescription Writer & Diagnostic Tests',
      icon: Stethoscope,
      color: 'purple',
      badge: 'Dr. S. Mishra (MD)',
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
        { label: 'Active Doctor', value: 'Dr. S. Mishra (MD)' },
        { label: 'Consultation Fee', value: '₹500 / Visit' },
        { label: 'Procedures Done Today', value: '8 Vitals & ECG', highlight: 'emerald' },
        { label: 'Rx Generated', value: '14 e-Prescriptions', highlight: 'purple' }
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
        { label: 'Medicine Bills', value: '78 Bills' },
        { label: 'Doctor OPD Fees', value: '₹7,000' },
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
      badge: `${stats.chronicRefillsPending} Refills Due`,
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
        { label: 'Chronic Refills Due', value: `${stats.chronicRefillsPending} Patients`, highlight: 'rose' },
        { label: 'Active Health Cards', value: `${stats.vipPatientsCount} Members`, highlight: 'indigo' },
        { label: 'Refill Retention Rate', value: '82.4%', highlight: 'emerald' },
        { label: 'WhatsApp Alerts Sent', value: '45 Today' }
      ]
    }
  ];

  return (
    <div className="space-y-6 pb-12">
      {/* ── Top Executive Banner ── */}
      <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 rounded-2xl p-6 text-white shadow-xl relative overflow-hidden border border-emerald-900/40">
        <div className="absolute right-0 top-0 bottom-0 w-96 opacity-10 pointer-events-none bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-emerald-400 via-transparent to-transparent" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                <Pill className="w-3.5 h-3.5" />
                PHARMACY & HEALTHCARE BUSINESS PANEL
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Chemist Counter Active
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-500/20 text-purple-300 border border-purple-500/30">
                <Stethoscope className="w-3 h-3" />
                OPD Chamber In Session
              </span>
            </div>

            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white flex items-center gap-3">
              {businessName}
              <span className="text-sm font-normal px-2.5 py-0.5 rounded-md bg-white/10 text-slate-300 border border-white/10">
                {branchName}
              </span>
            </h1>
            <p className="text-slate-300 text-sm mt-1 max-w-2xl">
              Comprehensive pharmacy & healthcare management suite covering prescription dispensing, doctor OPD consultations, drug expiry monitoring, and chronic patient loyalty.
            </p>
          </div>

          {/* Quick Actions Launcher */}
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/pos/pharmacy"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-sm shadow-md shadow-emerald-600/30 transition-all hover:scale-105 active:scale-95"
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
          <div className="text-xs text-slate-500 mt-0.5">{stats.rxDispensedCount} Prescriptions Dispensed</div>
        </div>

        <div className="bg-white rounded-xl p-4 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Doctor OPD Tokens</span>
            <Stethoscope className="w-4 h-4 text-purple-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-purple-700">
            Token #{stats.currentOpdToken}
          </div>
          <div className="text-xs text-purple-600 font-medium mt-0.5">
            {stats.doctorTokensConsulted} Seen • {stats.doctorTokensWaiting} Waiting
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
          <div className="mt-2 text-2xl font-bold text-slate-900">{stats.scheduleHCount} Logged</div>
          <div className="text-xs text-emerald-600 font-medium mt-0.5">100% Rx Compliant</div>
        </div>

        <div className="bg-white rounded-xl p-4 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Chronic Refills Due</span>
            <Calendar className="w-4 h-4 text-blue-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-blue-600">{stats.chronicRefillsPending} Patients</div>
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
                Chamber #02 Active
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Real-time OPD patient token queue and digital prescription consultation chamber.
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

        {/* Doctor and Token Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-4">
          {/* Doctor Info Card */}
          <div className="p-4 rounded-xl border border-purple-100 bg-purple-50/30 flex items-start justify-between">
            <div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-800">
                Attending Physician
              </span>
              <h3 className="font-bold text-base text-slate-900 mt-1.5">{doctorChamber.name}</h3>
              <div className="text-xs text-purple-700 font-medium">{doctorChamber.degree}</div>
              <div className="text-xs text-slate-500 mt-1">{doctorChamber.specialty}</div>
              <div className="text-xs text-slate-500 mt-0.5 font-medium">{doctorChamber.shift}</div>
            </div>
            <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center text-purple-700">
              <Stethoscope className="w-5 h-5" />
            </div>
          </div>

          {/* Current Serving Token */}
          <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/30 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 flex items-center gap-1 w-fit">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Now In Chamber
              </span>
              <div className="text-3xl font-extrabold text-emerald-700 mt-2">
                Token #{stats.currentOpdToken}
              </div>
              <div className="text-xs text-slate-600 mt-1">Patient: <span className="font-semibold text-slate-900">Ramesh Chandra (48y / M)</span></div>
              <div className="text-xs text-slate-500 mt-0.5">Vitals: BP 130/84, SpO2 98%, Pulse 76</div>
            </div>
            <Link
              to="/pos/clinic"
              className="px-3 py-2 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              Write Rx
            </Link>
          </div>

          {/* Next in Queue */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700">Upcoming in Queue</span>
              <span className="text-xs font-medium text-slate-500">{stats.doctorTokensWaiting} waiting</span>
            </div>
            <div className="space-y-1.5 mt-2">
              <div className="flex items-center justify-between text-xs p-1.5 bg-white rounded border border-slate-100">
                <span className="font-bold text-slate-800">Token #{stats.currentOpdToken + 1}</span>
                <span className="text-slate-600">Sunita Devi (Follow-up)</span>
                <span className="text-[10px] font-semibold text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">Next</span>
              </div>
              <div className="flex items-center justify-between text-xs p-1.5 bg-white rounded border border-slate-100">
                <span className="font-bold text-slate-800">Token #{stats.currentOpdToken + 2}</span>
                <span className="text-slate-600">Alok Mohanty (Vitals Check)</span>
                <span className="text-[10px] text-slate-400">Waiting</span>
              </div>
            </div>
            <Link
              to="/pos/clinic"
              className="text-xs font-semibold text-purple-600 hover:text-purple-700 mt-2 text-right inline-block"
            >
              Call Next Patient &rarr;
            </Link>
          </div>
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
            }[sec.color];

            return (
              <div
                key={sec.id}
                className={`bg-white rounded-2xl border border-slate-200 shadow-xs hover:shadow-md transition-all flex flex-col justify-between overflow-hidden group ${colorClasses.border}`}
              >
                <div className="p-5">
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3">
                      <div className={`w-11 h-11 rounded-xl flex items-center justify-center font-bold ${colorClasses.iconBg}`}>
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

                    <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border shrink-0 ${colorClasses.badge}`}>
                      {sec.badge}
                    </span>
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
                          className={`text-sm font-bold ${
                            k.highlight === 'emerald'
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
                Fast Dispense Top Formulations & Schedule Drugs
              </h2>
              <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                Live Inventory (Apollo Sanjeevani)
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

        {/* Medicines Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 mt-4">
          {topMedicines.map((med, idx) => (
            <div
              key={idx}
              className="p-3 rounded-xl border border-slate-200/80 hover:border-emerald-300 bg-slate-50/50 hover:bg-emerald-50/20 flex flex-col justify-between transition-all"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                      med.schedule === 'Schedule H1'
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
                <div className="text-xs text-slate-500 mt-0.5 line-clamp-1">Salt: {med.salt}</div>
                <div className="text-[11px] text-slate-400 mt-0.5">Batch: {med.batch} • Stock: {med.stock} Tabs</div>
              </div>

              <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-200/60">
                <div>
                  <span className="text-sm font-bold text-emerald-700">₹{med.price}</span>
                  <span className="text-xs text-slate-400 line-through ml-1.5">₹{med.mrp}</span>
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

