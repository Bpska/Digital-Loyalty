import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMockSessionStore } from '@/store/mockSessionStore';
import {
  Stethoscope,
  Search,
  User,
  Phone,
  Calendar,
  Clock,
  Printer,
  CheckCircle2,
  AlertCircle,
  Activity,
  HeartPulse,
  Syringe,
  FileSpreadsheet,
  QrCode,
  Banknote,
  CreditCard,
  ShieldCheck,
  Plus,
  Trash2
} from 'lucide-react';
import { KeyHint } from '@/components/ui/KeyHint';
import { posApi } from '@/lib/api';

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
  const navigate = useNavigate();
  const { getActiveBranch } = useMockSessionStore();
  const activeBranch = getActiveBranch();

  // Doctor & Queue Context
  const [currentToken, setCurrentToken] = useState(14);
  const totalTokens = 28;
  const doctor = { name: 'Dr. S. Mishra', degree: 'MD, Gen. Med', chamber: 'Chamber #02' };

  // Patient Info
  const [patientSearch, setPatientSearch] = useState('');
  const [patient, setPatient] = useState({
    id: '',
    name: '',
    phone: '',
    age: '',
    gender: 'Male',
    bloodGroup: '',
    allergies: '',
    history: ''
  });

  // Selected Services
  const [selectedConsultation, setSelectedConsultation] = useState(CONSULTATION_TYPES[0]);
  const [selectedProcedures, setSelectedProcedures] = useState([]);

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
      doctor: doctor.name,
      chamber: doctor.chamber,
      total: totals.grandTotal,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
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
    <div className="flex-1 flex flex-col h-full bg-slate-900 text-slate-100 overflow-hidden">
      {/* Clinical OPD Header */}
      <header className="h-12 bg-slate-950 border-b border-slate-800 px-4 flex items-center justify-between shrink-0 text-xs">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-teal-400 font-semibold">
            <Stethoscope className="w-4 h-4 text-teal-400" />
            <span>Sanjeevani Clinic OPD Billing</span>
          </div>

          <div className="h-4 w-px bg-slate-800" />

          <div className="flex items-center gap-2 text-[11px] text-slate-400">
            <span className="font-semibold text-white">{doctor.chamber}</span>
            <span>•</span>
            <span className="text-teal-300 font-medium">{doctor.name} ({doctor.degree})</span>
            <span>•</span>
            <span>Morning Shift (09:00 AM – 02:00 PM)</span>
          </div>
        </div>

        {/* Live Queue Badge */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1 rounded-lg bg-teal-500/10 border border-teal-500/20 text-teal-300 text-[11px] font-semibold">
            <Activity className="w-3.5 h-3.5 animate-pulse" />
            <span>Current Token: #{currentToken} of {totalTokens}</span>
          </div>
        </div>
      </header>

      {/* Main Clinical Layout: 58% Patient & Services / 42% OPD Token Slip */}
      <div className="flex-1 flex overflow-hidden">
        {/* ================= LEFT SECTION: PATIENT & PROCEDURES ================= */}
        <section className="flex-1 flex flex-col border-r border-slate-800 p-3 overflow-y-auto bg-slate-900/60 space-y-3">
          {/* Patient Intake Search & Card */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                <User className="w-4 h-4 text-teal-400" />
                <span>Patient Intake & Medical Records</span>
              </span>
              <span className="text-[10px] text-slate-400">Press F4 to search</span>
            </div>

            <div className="relative mb-3">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={patientSearch}
                onChange={(e) => setPatientSearch(e.target.value)}
                placeholder="Search patient by Name, Phone, or Patient ID..."
                className="w-full h-9 pl-9 pr-3 bg-slate-900 border border-slate-700 rounded-lg text-xs text-white focus:outline-none focus:border-teal-500"
              />
            </div>

            {/* Selected Patient Overview Card */}
            <div className="bg-slate-900 border border-slate-800 rounded-lg p-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-lg bg-teal-600/20 text-teal-300 font-bold flex items-center justify-center text-sm border border-teal-500/30">
                    RP
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-xs font-bold text-white">{patient.name}</h4>
                      <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-teal-500/20 text-teal-300">
                        {patient.id}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {patient.age} yrs • {patient.gender} • Blood Group: <strong className="text-white">{patient.bloodGroup}</strong>
                    </p>
                  </div>
                </div>

                <div className="text-right text-[11px]">
                  <span className="text-slate-400">Contact:</span>
                  <div className="font-mono text-slate-200">+91 {patient.phone}</div>
                </div>
              </div>

              {/* Clinical Flags */}
              <div className="mt-2.5 pt-2 border-t border-slate-800 flex items-center justify-between text-[11px]">
                <div className="flex items-center gap-1.5 text-red-400">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>Allergies: <strong>{patient.allergies}</strong></span>
                </div>
                <div className="text-slate-400">
                  History: <span className="text-slate-300">{patient.history}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Consultation Fee Tier */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-3">
            <span className="text-xs font-bold text-white uppercase tracking-wider block mb-2">
              1. Doctor Consultation Tier
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {CONSULTATION_TYPES.map((c) => {
                const isSelected = selectedConsultation?.id === c.id;
                return (
                  <div
                    key={c.id}
                    onClick={() => setSelectedConsultation(c)}
                    className={`p-2.5 rounded-lg border cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-teal-950/40 border-teal-500 shadow-sm'
                        : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="text-xs font-bold text-white mb-0.5">{c.name}</div>
                    <div className="text-[10px] text-slate-400 mb-1">{c.time} slot</div>
                    <div className="text-sm font-bold text-teal-300 font-mono">₹{c.fee}.00</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Diagnostic & Clinic Procedures */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex-1">
            <span className="text-xs font-bold text-white uppercase tracking-wider block mb-2">
              2. Diagnostics, Vitals & Minor Procedures
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {CLINIC_PROCEDURES.map((proc) => {
                const isChecked = selectedProcedures.some((p) => p.id === proc.id);
                return (
                  <div
                    key={proc.id}
                    onClick={() => toggleProcedure(proc)}
                    className={`p-2.5 rounded-lg border cursor-pointer flex items-center justify-between transition-all ${
                      isChecked
                        ? 'bg-teal-950/30 border-teal-500'
                        : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <div
                        className={`w-4 h-4 rounded flex items-center justify-center border text-[10px] font-bold ${
                          isChecked
                            ? 'bg-teal-600 border-teal-500 text-white'
                            : 'border-slate-700 bg-slate-950'
                        }`}
                      >
                        {isChecked && '✓'}
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-white">{proc.name}</div>
                        <span className="text-[10px] text-slate-400">{proc.category}</span>
                      </div>
                    </div>
                    <span className="text-xs font-bold font-mono text-teal-300">₹{proc.fee}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ================= RIGHT SECTION: OPD SLIP & TOKEN ================= */}
        <aside className="w-[380px] lg:w-[420px] flex flex-col bg-slate-950 border-l border-slate-800 p-3 shrink-0">
          {/* Token Slip Header Card */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 mb-2.5 text-center relative overflow-hidden">
            <div className="text-[10px] font-bold text-teal-400 uppercase tracking-widest mb-1">
              SANJEEVANI CLINIC OPD SLIP
            </div>
            <div className="text-3xl font-extrabold text-white font-mono my-1">
              TOKEN #{currentToken + 1}
            </div>
            <p className="text-xs text-slate-400">{doctor.chamber} • {doctor.name}</p>
            <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-950 text-[10px] text-slate-300 border border-slate-800">
              <Clock className="w-3 h-3 text-teal-400" />
              <span>Est. Consultation Time: ~10 mins</span>
            </div>
          </div>

          {/* Itemized Clinical Charges */}
          <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 mb-2">
            <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-xs flex justify-between items-center">
              <div>
                <span className="font-semibold text-white block">{selectedConsultation.name}</span>
                <span className="text-[10px] text-slate-400">Doctor Consultation Fee</span>
              </div>
              <span className="font-mono font-bold text-teal-300">₹{selectedConsultation.fee}.00</span>
            </div>

            {selectedProcedures.map((proc) => (
              <div
                key={proc.id}
                className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-xs flex justify-between items-center"
              >
                <div>
                  <span className="font-semibold text-white block">{proc.name}</span>
                  <span className="text-[10px] text-slate-400">{proc.category} Procedure</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-teal-300">₹{proc.fee}.00</span>
                  <button
                    onClick={() => toggleProcedure(proc)}
                    className="text-slate-500 hover:text-red-400"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Follow-up Scheduler Pill */}
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5 mb-2 text-xs flex items-center justify-between">
            <span className="text-slate-400 font-medium">Next Follow-up:</span>
            <div className="flex gap-1">
              {['3 days', '7 days', '14 days'].map((days) => (
                <button
                  key={days}
                  onClick={() => setNextFollowupDays(days)}
                  className={`px-2 py-0.5 rounded text-[11px] font-semibold transition-colors ${
                    nextFollowupDays === days
                      ? 'bg-teal-600 text-white'
                      : 'bg-slate-950 text-slate-300 hover:bg-slate-800 border border-slate-800'
                  }`}
                >
                  {days}
                </button>
              ))}
            </div>
          </div>

          {/* Charges Summary */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-1.5 text-xs mb-2">
            <div className="flex justify-between text-slate-400">
              <span>Consultation Charges</span>
              <span className="font-mono text-slate-200">₹{totals.consultFee}.00</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Diagnostic & Procedures</span>
              <span className="font-mono text-slate-200">₹{totals.procedureFee}.00</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Healthcare GST Exemption</span>
              <span className="font-mono text-emerald-400">0% (Exempt)</span>
            </div>
            <div className="border-t border-slate-800 pt-1.5 flex justify-between items-baseline font-bold">
              <span className="text-white text-sm">Total Payable</span>
              <span className="text-xl text-teal-300 font-mono">₹{totals.grandTotal}.00</span>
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
                  className={`py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                    tenderMethod === m.id
                      ? 'bg-teal-600 text-white shadow'
                      : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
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
            className="w-full h-11 bg-teal-600 hover:bg-teal-500 text-white font-bold rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-teal-950/40 transition-all"
          >
            <Printer className="w-4 h-4" />
            <span>Generate Token & Print OPD Slip</span>
            <KeyHint combo="F12" />
          </button>
        </aside>
      </div>

      {/* Token Slip Generated Modal */}
      {tokenGenerated && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 max-w-sm w-full text-center">
            <div className="w-12 h-12 rounded-full bg-teal-500/20 text-teal-400 flex items-center justify-center mx-auto mb-3">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h3 className="text-lg font-bold text-white">OPD Token Generated</h3>
            <div className="my-3 p-4 bg-slate-950 rounded-xl border border-slate-800 font-mono">
              <div className="text-3xl font-extrabold text-teal-300">TOKEN #{tokenGenerated.tokenNo}</div>
              <div className="text-xs text-slate-400 mt-1">{tokenGenerated.chamber} • {tokenGenerated.doctor}</div>
              <div className="text-xs text-white mt-2 border-t border-slate-800 pt-2 flex justify-between">
                <span>Patient: {tokenGenerated.patient}</span>
                <span className="font-bold text-teal-300">₹{tokenGenerated.total}</span>
              </div>
            </div>
            <button
              onClick={() => setTokenGenerated(null)}
              className="w-full py-2 bg-teal-600 hover:bg-teal-500 text-white font-bold rounded-lg text-xs"
            >
              Done (Call Next Patient)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
