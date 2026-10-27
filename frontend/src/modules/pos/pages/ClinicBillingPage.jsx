import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import {
  Stethoscope,
  Search,
  User,
  Clock,
  Printer,
  CheckCircle2,
  AlertCircle,
  Activity,
  QrCode,
  Banknote,
  CreditCard,
  Plus,
  Trash2,
  CreditCard as POSIcon,
  ShoppingBag,
  Pill,
  X
} from 'lucide-react';
import { KeyHint } from '@/shared/components/ui/KeyHint';
import { posApi } from '@/modules/pos/api/posApi';

const CONSULTATION_TYPES = [
  { id: 'FIRST', name: 'First OPD Consultation', fee: 500, time: '15 mins' },
  { id: 'FOLLOWUP', name: 'Follow-up Consultation (within 7d)', fee: 300, time: '10 mins' },
  { id: 'EMERGENCY', name: 'Emergency / Priority Consultation', fee: 800, time: 'Immediate' }
];

const CLINIC_PROCEDURES = [
  { id: 'PROC-01', name: 'Vitals & BP / SpO2 Monitoring', fee: 50, category: 'Vitals' },
  { id: 'PROC-02', name: 'Random / Fasting Blood Glucose (Gluco)', fee: 100, category: 'Lab' },
  { id: 'PROC-03', name: '12-Lead Resting ECG with Interpretation', fee: 350, category: 'Diagnostics' },
  { id: 'PROC-04', name: 'Nebulization Therapy (1 Session)', fee: 150, category: 'Therapy' },
  { id: 'PROC-05', name: 'Wound Dressing & Antiseptic Care', fee: 200, category: 'Minor' },
  { id: 'PROC-06', name: 'Complete Blood Count (CBC) Routine', fee: 250, category: 'Lab' }
];

export default function ClinicBillingPage() {
  const { getActiveBranch } = useMockSessionStore();
  const activeBranch = getActiveBranch();

  // Doctor & Queue Context
  const [currentToken, setCurrentToken] = useState(14);
  const totalTokens = 28;
  const doctor = { name: 'Dr. S. Mishra', degree: 'MD, Gen. Med (Reg #MCI-29410)', chamber: 'Chamber #02' };

  // Patient Info (populated by default)
  const [patientSearch, setPatientSearch] = useState('');
  const [patient, setPatient] = useState({
    id: 'OPD-2491',
    name: 'Ramesh Patnaik',
    phone: '9861044812',
    age: '46',
    gender: 'Male',
    bloodGroup: 'B+',
    allergies: 'Sulfa Drugs / Penicillin',
    history: 'Type 2 Diabetes, Mild HTN'
  });

  // Selected Services
  const [selectedConsultation, setSelectedConsultation] = useState(CONSULTATION_TYPES[0]);
  const [selectedProcedures, setSelectedProcedures] = useState([CLINIC_PROCEDURES[0]]);

  // Follow-up date
  const [nextFollowupDays, setNextFollowupDays] = useState('7 days');
  const [tenderMethod, setTenderMethod] = useState('UPI');
  const [tokenGenerated, setTokenGenerated] = useState(null);

  const toggleProcedure = (proc) => {
    setSelectedProcedures((prev) => {
      const exists = prev.find((p) => p.id === proc.id);
      if (exists) {
        return prev.filter((p) => p.id !== proc.id);
      }
      return [...prev, proc];
    });
  };

  const calculateTotal = () => {
    const consultFee = selectedConsultation?.fee || 0;
    const procedureFee = selectedProcedures.reduce((sum, p) => sum + p.fee, 0);
    const grandTotal = consultFee + procedureFee;
    return { consultFee, procedureFee, grandTotal };
  };

  const totals = calculateTotal();

  const handleGenerateToken = async () => {
    const nextTokenNum = currentToken + 1;
    setCurrentToken(nextTokenNum);
    const tokenSlip = {
      tokenNo: nextTokenNum,
      slipDoc: `OPD-${Date.now().toString().slice(-6)}`,
      patient: patient.name || 'Walk-in Patient',
      patientId: patient.id || 'PT-WALK',
      phone: patient.phone,
      doctor: doctor.name,
      degree: doctor.degree,
      chamber: doctor.chamber,
      consultation: selectedConsultation.name,
      consultationFee: selectedConsultation.fee,
      procedures: [...selectedProcedures],
      total: totals.grandTotal,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      date: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      paymentMethod: tenderMethod
    };

    try {
      await posApi.createInvoice({
        docType: 'TAX_INVOICE',
        items: [
          { name: selectedConsultation.name, qty: 1, price: selectedConsultation.fee },
          ...selectedProcedures.map(p => ({ name: p.name, qty: 1, price: p.fee }))
        ],
        total: totals.grandTotal,
        paymentMethod: tenderMethod
      }).catch(() => {});
    } catch (e) {
      console.warn('Clinic billing error:', e);
    }

    setTokenGenerated(tokenSlip);
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-50 text-slate-900 overflow-hidden font-sans">
      {/* Clinical OPD Header */}
      <header className="h-12 bg-white border-b border-slate-200 px-4 flex items-center justify-between shrink-0 text-xs shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-teal-700 font-bold">
            <Stethoscope className="w-4 h-4 text-teal-600" />
            <span>Sanjeevani Clinic OPD Billing</span>
          </div>

          <div className="h-4 w-px bg-slate-200 hidden sm:block" />

          <div className="hidden lg:flex items-center gap-2 text-[11px] text-slate-500">
            <span className="font-bold text-slate-900">{doctor.chamber}</span>
            <span>•</span>
            <span className="text-teal-700 font-semibold">{doctor.name}</span>
            <span>•</span>
            <span>Morning Shift (09:00 AM – 02:00 PM)</span>
          </div>
        </div>

        {/* Center: Mode Switcher Tabs */}
        <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-xl border border-slate-200">
          <NavLink
            to="/pos/counter"
            className={({ isActive }) =>
              `flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                isActive
                  ? 'bg-teal-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/80'
              }`
            }
          >
            <POSIcon className="w-3.5 h-3.5" />
            <span>Counter POS</span>
          </NavLink>
          <NavLink
            to="/pos/terminal"
            className={({ isActive }) =>
              `flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                isActive
                  ? 'bg-teal-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/80'
              }`
            }
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Fast Retail</span>
          </NavLink>
          <NavLink
            to="/pos/pharmacy"
            className={({ isActive }) =>
              `flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                isActive
                  ? 'bg-teal-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/80'
              }`
            }
          >
            <Pill className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Pharmacy (Rx)</span>
          </NavLink>
          <NavLink
            to="/pos/clinic"
            className={({ isActive }) =>
              `flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                isActive
                  ? 'bg-teal-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/80'
              }`
            }
          >
            <Stethoscope className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Clinic OPD</span>
          </NavLink>
        </div>

        {/* Live Queue Badge */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1 rounded-xl bg-teal-50 border border-teal-200 text-teal-800 text-[11px] font-bold">
            <Activity className="w-3.5 h-3.5 text-teal-600 animate-pulse" />
            <span>Token: #{currentToken} of {totalTokens}</span>
          </div>
        </div>
      </header>

      {/* Main Clinical Layout: 58% Patient & Services / 42% OPD Token Slip */}
      <div className="flex-1 flex overflow-hidden">
        {/* ================= LEFT SECTION: PATIENT & PROCEDURES ================= */}
        <section className="flex-1 flex flex-col border-r border-slate-200 p-4 overflow-y-auto bg-slate-50/70 space-y-3.5">
          {/* Patient Intake Search & Card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <User className="w-4 h-4 text-teal-600" />
                <span>Patient Intake & Medical Records</span>
              </span>
              <span className="text-[10px] text-slate-500 font-medium">Press F4 to search</span>
            </div>

            <div className="relative mb-3">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={patientSearch}
                onChange={(e) => setPatientSearch(e.target.value)}
                placeholder="Search patient by Name, Phone, or Patient ID..."
                className="w-full h-9 pl-9 pr-3 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-teal-600 focus:ring-1 focus:ring-teal-600 shadow-2xs font-medium"
              />
            </div>

            {/* Selected Patient Overview Card */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 shadow-2xs">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-teal-600 text-white font-bold flex items-center justify-center text-sm shadow-xs">
                    RP
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-xs font-bold text-slate-900">{patient.name}</h4>
                      <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-teal-100 text-teal-800 font-bold border border-teal-200">
                        {patient.id}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5 font-medium">
                      {patient.age} yrs • {patient.gender} • Blood Group: <strong className="text-slate-900">{patient.bloodGroup}</strong>
                    </p>
                  </div>
                </div>

                <div className="text-right text-[11px]">
                  <span className="text-slate-500">Contact:</span>
                  <div className="font-mono text-slate-900 font-bold">+91 {patient.phone}</div>
                </div>
              </div>

              {/* Clinical Flags */}
              <div className="mt-2.5 pt-2 border-t border-slate-200 flex items-center justify-between text-[11px]">
                <div className="flex items-center gap-1.5 text-rose-700">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>Allergies: <strong>{patient.allergies}</strong></span>
                </div>
                <div className="text-slate-500">
                  History: <span className="text-slate-800 font-medium">{patient.history}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Consultation Fee Tier */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
            <span className="text-xs font-bold text-slate-900 uppercase tracking-wider block mb-2.5">
              1. Doctor Consultation Tier
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {CONSULTATION_TYPES.map((c) => {
                const isSelected = selectedConsultation?.id === c.id;
                return (
                  <div
                    key={c.id}
                    onClick={() => setSelectedConsultation(c)}
                    className={`p-3 rounded-xl border cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-teal-50 border-teal-600 shadow-xs ring-1 ring-teal-600'
                        : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/60 shadow-2xs'
                    }`}
                  >
                    <div className="text-xs font-bold text-slate-900 mb-0.5">{c.name}</div>
                    <div className="text-[10px] text-slate-500 mb-1">{c.time} slot</div>
                    <div className="text-sm font-black text-teal-700 font-mono">₹{c.fee}.00</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Diagnostic & Clinic Procedures */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 flex-1 shadow-xs">
            <span className="text-xs font-bold text-slate-900 uppercase tracking-wider block mb-2.5">
              2. Diagnostics, Vitals & Minor Procedures
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {CLINIC_PROCEDURES.map((proc) => {
                const isChecked = selectedProcedures.some((p) => p.id === proc.id);
                return (
                  <div
                    key={proc.id}
                    onClick={() => toggleProcedure(proc)}
                    className={`p-3 rounded-xl border cursor-pointer flex items-center justify-between transition-all ${
                      isChecked
                        ? 'bg-teal-50 border-teal-500 shadow-xs'
                        : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/60 shadow-2xs'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-4 h-4 rounded-md flex items-center justify-center border text-[10px] font-bold ${
                          isChecked
                            ? 'bg-teal-600 border-teal-600 text-white'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {isChecked && '✓'}
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-900">{proc.name}</div>
                        <span className="text-[10px] text-slate-500 font-medium">{proc.category}</span>
                      </div>
                    </div>
                    <span className="text-xs font-black font-mono text-teal-700">₹{proc.fee}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ================= RIGHT SECTION: OPD SLIP & TOKEN ================= */}
        <aside className="w-[380px] lg:w-[420px] flex flex-col bg-white border-l border-slate-200 p-3.5 shrink-0 shadow-2xs">
          {/* Token Slip Header Card */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 mb-2.5 text-center relative overflow-hidden shadow-2xs">
            <div className="text-[10px] font-extrabold text-teal-700 uppercase tracking-widest mb-1">
              SANJEEVANI CLINIC OPD SLIP
            </div>
            <div className="text-3xl font-black text-slate-900 font-mono my-1">
              TOKEN #{currentToken + 1}
            </div>
            <p className="text-xs text-slate-600 font-medium">{doctor.chamber} • {doctor.name}</p>
            <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white text-[10px] text-slate-700 border border-slate-200 shadow-2xs">
              <Clock className="w-3 h-3 text-teal-600" />
              <span>Est. Consultation Time: ~10 mins</span>
            </div>
          </div>

          {/* Itemized Clinical Charges */}
          <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 mb-2">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs flex justify-between items-center shadow-2xs">
              <div>
                <span className="font-bold text-slate-900 block">{selectedConsultation.name}</span>
                <span className="text-[10px] text-slate-500">Doctor Consultation Fee</span>
              </div>
              <span className="font-mono font-extrabold text-teal-700">₹{selectedConsultation.fee}.00</span>
            </div>

            {selectedProcedures.map((proc) => (
              <div
                key={proc.id}
                className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs flex justify-between items-center shadow-2xs"
              >
                <div>
                  <span className="font-bold text-slate-900 block">{proc.name}</span>
                  <span className="text-[10px] text-slate-500">{proc.category} Procedure</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-extrabold text-teal-700">₹{proc.fee}.00</span>
                  <button
                    onClick={() => toggleProcedure(proc)}
                    className="text-slate-400 hover:text-rose-600 transition-colors p-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Follow-up Scheduler Pill */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 mb-2 text-xs flex items-center justify-between shadow-2xs">
            <span className="text-slate-600 font-semibold text-[11px]">Next Follow-up:</span>
            <div className="flex gap-1">
              {['3 days', '7 days', '14 days'].map((days) => (
                <button
                  key={days}
                  onClick={() => setNextFollowupDays(days)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                    nextFollowupDays === days
                      ? 'bg-teal-600 text-white shadow-2xs'
                      : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                  }`}
                >
                  {days}
                </button>
              ))}
            </div>
          </div>

          {/* Charges Summary */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 space-y-1.5 text-xs mb-2.5 shadow-2xs">
            <div className="flex justify-between text-slate-600">
              <span>Consultation Charges</span>
              <span className="font-mono font-bold text-slate-900">₹{totals.consultFee}.00</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Diagnostic & Procedures</span>
              <span className="font-mono font-bold text-slate-900">₹{totals.procedureFee}.00</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Healthcare GST Exemption</span>
              <span className="font-mono text-emerald-600 font-bold">0% (Exempt)</span>
            </div>
            <div className="border-t border-slate-200 pt-2 flex justify-between items-baseline font-bold">
              <span className="text-slate-900 text-sm">Total Payable</span>
              <span className="text-2xl text-teal-700 font-black font-mono">₹{totals.grandTotal}.00</span>
            </div>
          </div>

          {/* Payment Method */}
          <div className="grid grid-cols-3 gap-1.5 mb-2.5">
            {[
              { id: 'UPI', label: 'UPI / QR', icon: QrCode },
              { id: 'CASH', label: 'Cash', icon: Banknote },
              { id: 'CARD', label: 'Card / TPA', icon: CreditCard }
            ].map((m) => {
              const Icon = m.icon;
              return (
                <button
                  key={m.id}
                  onClick={() => setTenderMethod(m.id)}
                  className={`py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                    tenderMethod === m.id
                      ? 'bg-teal-600 text-white shadow-xs'
                      : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200 shadow-2xs'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>

          {/* Print Token CTA */}
          <button
            onClick={handleGenerateToken}
            className="w-full h-12 bg-teal-600 hover:bg-teal-700 text-white font-black text-sm rounded-xl flex items-center justify-center gap-2 shadow-md shadow-teal-600/30 transition-all select-none"
          >
            <Printer className="w-4 h-4" />
            <span>Generate Token & Print OPD Slip</span>
            <KeyHint combo="F12" />
          </button>
        </aside>
      </div>

      {/* Token Slip Generated Modal with Printable Wrapper */}
      {tokenGenerated && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs z-50 flex items-center justify-center p-3 overflow-y-auto no-print-backdrop">
          <div className="bg-white border border-slate-200 rounded-3xl p-5 max-w-md w-full shadow-2xl relative flex flex-col max-h-[94vh] animate-in zoom-in-95">
            {/* Non-print Header */}
            <div className="no-print flex items-center justify-between pb-3 mb-2 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center border border-teal-200">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">OPD Token Generated</h3>
                  <p className="text-[11px] text-slate-500 font-mono font-bold">Slip: {tokenGenerated.slipDoc}</p>
                </div>
              </div>
              <button
                onClick={() => setTokenGenerated(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Printable Bill Slip */}
            <div className="flex-1 overflow-y-auto pr-1 pb-1">
              <div id="printable-bill" className="printable-bill-wrapper">
                <div className="font-mono text-[11px] leading-tight text-black max-w-[320px] mx-auto p-4 bg-white border border-slate-200 rounded-2xl shadow-2xs print:border-none print:shadow-none print:p-0 print:max-w-none">
                  {/* Clinic Identity */}
                  <div className="text-center pb-2.5 border-b border-dashed border-black/50">
                    <div className="font-black text-sm uppercase tracking-wider text-black">
                      SANJEEVANI MULTISPECIALTY CLINIC
                    </div>
                    <div className="text-[10px] text-slate-700">Outpatient Consultation & Diagnostic Wing</div>
                    <div className="text-[10px] text-slate-700">Unit 4, Station Square, Bhubaneswar - 751001</div>
                    <div className="text-[10px] font-bold text-black mt-1">Clinical Registration: REG-OD-78219</div>
                  </div>

                  {/* Token Headline */}
                  <div className="py-2.5 border-b border-dashed border-black/50 text-center">
                    <div className="text-3xl font-black text-black font-mono">
                      TOKEN #{tokenGenerated.tokenNo}
                    </div>
                    <div className="text-xs font-bold text-black mt-0.5">{tokenGenerated.chamber} • {tokenGenerated.doctor}</div>
                    <div className="text-[10px] text-slate-700">{tokenGenerated.degree}</div>
                  </div>

                  {/* Patient Info */}
                  <div className="py-2 border-b border-dashed border-black/50 space-y-0.5 text-[10px]">
                    <div className="flex justify-between font-bold">
                      <span>Date: {tokenGenerated.date}</span>
                      <span>Time: {tokenGenerated.time}</span>
                    </div>
                    <div className="flex justify-between pt-0.5">
                      <span>Patient: {tokenGenerated.patient}</span>
                      <span>ID: {tokenGenerated.patientId}</span>
                    </div>
                    <div className="flex justify-between text-slate-700">
                      <span>Contact: +91 {tokenGenerated.phone}</span>
                      <span>Paid via: {tokenGenerated.paymentMethod}</span>
                    </div>
                  </div>

                  {/* Charges */}
                  <div className="py-2 border-b border-dashed border-black/50 space-y-1 text-[10px]">
                    <div className="flex justify-between font-bold">
                      <span>{tokenGenerated.consultation}:</span>
                      <span>₹{tokenGenerated.consultationFee}.00</span>
                    </div>
                    {tokenGenerated.procedures.map((p, i) => (
                      <div key={i} className="flex justify-between text-slate-700">
                        <span>• {p.name}:</span>
                        <span>₹{p.fee}.00</span>
                      </div>
                    ))}
                    <div className="border-t border-black/40 pt-1 flex justify-between font-black text-xs">
                      <span>TOTAL FEES PAID:</span>
                      <span>₹{tokenGenerated.total}.00</span>
                    </div>
                  </div>

                  {/* Notice & Footer */}
                  <div className="pt-2 text-center text-[9px] text-slate-700 space-y-1">
                    <div>Please take your seat in the waiting hall. Token will be called on OPD screen.</div>
                    <div className="pt-1 font-mono tracking-widest text-xs font-bold text-black">
                      ||| |||| || ||||| ||| ||||
                    </div>
                    <div className="text-[8px] text-slate-500 font-mono">*{tokenGenerated.slipDoc}*</div>
                    <div className="text-[9px] font-bold text-black pt-1">*** WISH YOU A SPEEDY RECOVERY ***</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Non-print Footer Controls */}
            <div className="no-print pt-3 mt-2 border-t border-slate-200 flex items-center justify-between gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setTokenGenerated(null)}
                className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-2xs"
              >
                <Plus className="w-3.5 h-3.5 text-teal-700" />
                <span>Next Patient</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTokenGenerated(null)}
                  className="py-2.5 px-3 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-xl text-xs font-semibold"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    window.print();
                  }}
                  className="py-2.5 px-5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-md shadow-teal-600/30 transition-all active:scale-95"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print OPD Slip</span>
                  <KeyHint combo="Ctrl+P" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
