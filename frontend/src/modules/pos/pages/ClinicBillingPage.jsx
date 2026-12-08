import React, { useState, useEffect } from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  Stethoscope,
  User,
  Printer,
  CheckCircle2,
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
import { posApi, getItemUnitPrice } from '@/modules/pos/api/posApi';
import {
  sanitizePersonNameInput,
  validatePersonName,
  sanitizeBasicPhoneInput,
  validateBasicPhone,
} from '@/shared/utils/validation';

const isConsultation = (item) => /consult|opd/i.test(item.category?.name || '') || /consult/i.test(item.name || '');

export default function ClinicBillingPage() {
  const [setup, setSetup] = useState(null);
  const [consultations, setConsultations] = useState([]);
  const [procedures, setProcedures] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Patient & prescriber (free text; no patient-records backend yet)
  const [patient, setPatient] = useState({ name: '', phone: '' });
  const [doctorName, setDoctorName] = useState('');

  // Selected Services
  const [selectedConsultation, setSelectedConsultation] = useState(null);
  const [selectedProcedures, setSelectedProcedures] = useState([]);

  const [tenderMethod, setTenderMethod] = useState('UPI');
  const [tokenGenerated, setTokenGenerated] = useState(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [setupRes, itemsRes] = await Promise.all([
          posApi.getSetupStatus(),
          posApi.getCatalogueItems({ kind: 'SERVICE' })
        ]);
        if (cancelled) return;
        const services = (Array.isArray(itemsRes) ? itemsRes : []).map((item) => ({
          id: item.id,
          item,
          name: item.name,
          category: item.category?.name || 'Service',
          fee: getItemUnitPrice(item),
          gst: Number(item.taxRate?.rate || 0),
          inclusive: Boolean(item.priceIncludesTax)
        }));
        const consults = services.filter((x) => isConsultation(x.item));
        setSetup(setupRes);
        setConsultations(consults);
        setProcedures(services.filter((x) => !isConsultation(x.item)));
        setSelectedConsultation(consults[0] || null);
      } catch (err) {
        if (!cancelled) setLoadError(err?.message || 'Could not load services from the catalogue.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, []);

  const toggleProcedure = (proc) => {
    setSelectedProcedures((prev) => {
      const exists = prev.find((p) => p.id === proc.id);
      if (exists) {
        return prev.filter((p) => p.id !== proc.id);
      }
      return [...prev, proc];
    });
  };

  const selectedServices = [...(selectedConsultation ? [selectedConsultation] : []), ...selectedProcedures];

  const calculateTotal = () => {
    let taxable = 0;
    let tax = 0;
    selectedServices.forEach((svc) => {
      const net = svc.inclusive ? (svc.fee * 100) / (100 + svc.gst) : svc.fee;
      taxable += net;
      tax += (net * svc.gst) / 100;
    });
    const consultFee = selectedConsultation?.fee || 0;
    const procedureFee = selectedProcedures.reduce((sum, x) => sum + x.fee, 0);
    return {
      consultFee,
      procedureFee,
      tax: Math.round(tax * 100) / 100,
      grandTotal: Math.round((taxable + tax) * 100) / 100
    };
  };

  const totals = calculateTotal();

  const handleGenerateToken = async () => {
    if (selectedServices.length === 0 || submitting) return;
    if (patient.name.trim()) {
      const nameErr = validatePersonName(patient.name, 'Patient name');
      if (nameErr) { setSubmitError(nameErr); return; }
    }
    if (patient.phone.trim()) {
      const phoneErr = validateBasicPhone(patient.phone, 'Patient phone number');
      if (phoneErr) { setSubmitError(phoneErr); return; }
    }
    if (doctorName.trim()) {
      const docErr = validatePersonName(doctorName, 'Doctor name');
      if (docErr) { setSubmitError(docErr); return; }
    }
    setSubmitting(true);
    setSubmitError('');
    try {
      const doc = await posApi.finalizeCatalogueSale({
        lines: selectedServices.map((svc) => ({ item: svc.item, quantity: 1, unitPrice: svc.fee })),
        method: tenderMethod
      });
      setTokenGenerated({
        slipDoc: doc.docNo,
        patient: patient.name || 'Walk-in Patient',
        phone: patient.phone,
        doctor: doctorName,
        consultation: selectedConsultation,
        procedures: [...selectedProcedures],
        total: Number(doc.grandTotal),
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        date: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
        paymentMethod: tenderMethod
      });
    } catch (e) {
      setSubmitError(e?.response?.data?.message || e?.message || 'Could not complete the bill.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-50 text-slate-900 overflow-hidden font-sans">
      {/* Clinical OPD Header */}
      <header className="h-12 bg-white border-b border-slate-200 px-4 flex items-center justify-between shrink-0 text-xs shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-teal-700 font-bold">
            <Stethoscope className="w-4 h-4 text-teal-600" />
            <span>{setup?.business?.name || 'Clinic'} OPD Billing</span>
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

      </header>

      {/* Main Clinical Layout: 58% Patient & Services / 42% OPD Token Slip */}
      <div className="flex-1 flex overflow-hidden">
        {/* ================= LEFT SECTION: PATIENT & PROCEDURES ================= */}
        <section className="flex-1 flex flex-col border-r border-slate-200 p-4 overflow-y-auto bg-slate-50/70 space-y-3.5">
          {/* Patient details */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <User className="w-4 h-4 text-teal-600" />
                <span>Patient & Doctor</span>
              </span>
              <span className="text-[10px] text-slate-500 font-medium">Patient records are not available yet</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                maxLength={80}
                value={patient.name}
                onChange={(e) => setPatient((prev) => ({ ...prev, name: sanitizePersonNameInput(e.target.value, 80) }))}
                placeholder="Patient name"
                className="h-9 px-3 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-teal-600 focus:ring-1 focus:ring-teal-600 shadow-2xs font-medium"
              />
              <input
                type="tel"
                inputMode="numeric"
                maxLength={11}
                value={patient.phone}
                onChange={(e) => setPatient((prev) => ({ ...prev, phone: sanitizeBasicPhoneInput(e.target.value, 11) }))}
                placeholder="10 or 11-digit phone"
                className="h-9 px-3 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-teal-600 focus:ring-1 focus:ring-teal-600 shadow-2xs font-mono"
              />
              <input
                type="text"
                maxLength={80}
                value={doctorName}
                onChange={(e) => setDoctorName(sanitizePersonNameInput(e.target.value, 80))}
                placeholder="Consulting doctor"
                className="h-9 px-3 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-teal-600 focus:ring-1 focus:ring-teal-600 shadow-2xs font-medium"
              />
            </div>
          </div>

          {loading && <p className="text-xs text-slate-500">Loading services...</p>}
          {loadError && (
            <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-3">{loadError}</p>
          )}

          {/* Consultation Fee Tier */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
            <span className="text-xs font-bold text-slate-900 uppercase tracking-wider block mb-2.5">
              1. Doctor Consultation Tier
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {!loading && !loadError && consultations.length === 0 && (
                <p className="text-xs text-slate-500 sm:col-span-3">
                  No consultation services yet. Add a service item (for example in a "Consultation" category) in{' '}
                  <Link to="/inventory/items/new" className="font-bold text-teal-700 hover:text-teal-800">Inventory</Link>.
                </p>
              )}
              {consultations.map((c) => {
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
                    <div className="text-[10px] text-slate-500 mb-1">{c.category}</div>
                    <div className="text-sm font-black text-teal-700 font-mono">₹{c.fee.toFixed(2)}</div>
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
              {!loading && !loadError && procedures.length === 0 && (
                <p className="text-xs text-slate-500 sm:col-span-2">
                  No procedures or diagnostics yet. Add service items in{' '}
                  <Link to="/inventory/items/new" className="font-bold text-teal-700 hover:text-teal-800">Inventory</Link>.
                </p>
              )}
              {procedures.map((proc) => {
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
                    <span className="text-xs font-black font-mono text-teal-700">₹{proc.fee.toFixed(2)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ================= RIGHT SECTION: OPD SLIP & TOKEN ================= */}
        <aside className="w-[380px] lg:w-[420px] flex flex-col bg-white border-l border-slate-200 p-3.5 shrink-0 shadow-2xs">
          {/* Slip Header Card */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 mb-2.5 text-center relative overflow-hidden shadow-2xs">
            <div className="text-[10px] font-extrabold text-teal-700 uppercase tracking-widest mb-1">
              {setup?.business?.name || 'Clinic'} OPD BILL
            </div>
            <p className="text-xs text-slate-600 font-medium">
              Invoice number is assigned when the bill is generated. Token queue is not available yet.
            </p>
          </div>

          {/* Itemized Clinical Charges */}
          <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 mb-2">
            {selectedConsultation && (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs flex justify-between items-center shadow-2xs">
                <div>
                  <span className="font-bold text-slate-900 block">{selectedConsultation.name}</span>
                  <span className="text-[10px] text-slate-500">Doctor Consultation Fee</span>
                </div>
                <span className="font-mono font-extrabold text-teal-700">₹{selectedConsultation.fee.toFixed(2)}</span>
              </div>
            )}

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
                  <span className="font-mono font-extrabold text-teal-700">₹{proc.fee.toFixed(2)}</span>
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

          {/* Charges Summary */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 space-y-1.5 text-xs mb-2.5 shadow-2xs">
            <div className="flex justify-between text-slate-600">
              <span>Consultation Charges</span>
              <span className="font-mono font-bold text-slate-900">₹{totals.consultFee.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Diagnostic & Procedures</span>
              <span className="font-mono font-bold text-slate-900">₹{totals.procedureFee.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>GST (as per item tax rate)</span>
              <span className="font-mono text-slate-900 font-bold">₹{totals.tax.toFixed(2)}</span>
            </div>
            <div className="border-t border-slate-200 pt-2 flex justify-between items-baseline font-bold">
              <span className="text-slate-900 text-sm">Total Payable</span>
              <span className="text-2xl text-teal-700 font-black font-mono">₹{totals.grandTotal.toFixed(2)}</span>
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

          {submitError && (
            <p className="mb-2 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-2.5 font-medium">{submitError}</p>
          )}

          {/* Generate bill CTA */}
          <button
            onClick={handleGenerateToken}
            disabled={selectedServices.length === 0 || submitting}
            className="w-full h-12 bg-teal-600 hover:bg-teal-700 text-white font-black text-sm rounded-xl flex items-center justify-center gap-2 disabled:opacity-40 shadow-md shadow-teal-600/30 transition-all select-none"
          >
            <Printer className="w-4 h-4" />
            <span>{submitting ? 'Processing...' : 'Generate Bill & Print OPD Slip'}</span>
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
                  <h3 className="text-sm font-black text-slate-900">OPD Bill Generated</h3>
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
                      {setup?.business?.name}
                    </div>
                    <div className="text-[10px] text-slate-700">
                      {[setup?.branch?.addressLine1, setup?.branch?.city, setup?.branch?.state, setup?.branch?.postalCode].filter(Boolean).join(', ')}
                    </div>
                    {setup?.taxProfile?.gstin && (
                      <div className="text-[10px] font-bold text-black mt-1">GSTIN: {setup.taxProfile.gstin}</div>
                    )}
                  </div>

                  {/* Invoice Headline */}
                  <div className="py-2.5 border-b border-dashed border-black/50 text-center">
                    <div className="text-base font-black text-black font-mono">{tokenGenerated.slipDoc}</div>
                    {tokenGenerated.doctor && <div className="text-xs font-bold text-black mt-0.5">{tokenGenerated.doctor}</div>}
                  </div>

                  {/* Patient Info */}
                  <div className="py-2 border-b border-dashed border-black/50 space-y-0.5 text-[10px]">
                    <div className="flex justify-between font-bold">
                      <span>Date: {tokenGenerated.date}</span>
                      <span>Time: {tokenGenerated.time}</span>
                    </div>
                    <div className="flex justify-between pt-0.5">
                      <span>Patient: {tokenGenerated.patient}</span>
                    </div>
                    <div className="flex justify-between text-slate-700">
                      <span>Contact: {tokenGenerated.phone || 'N/A'}</span>
                      <span>Paid via: {tokenGenerated.paymentMethod}</span>
                    </div>
                  </div>

                  {/* Charges */}
                  <div className="py-2 border-b border-dashed border-black/50 space-y-1 text-[10px]">
                    <div className="flex justify-between font-bold">
                      <span>{tokenGenerated.consultation?.name}:</span>
                      <span>₹{tokenGenerated.consultation?.fee.toFixed(2)}</span>
                    </div>
                    {tokenGenerated.procedures.map((p, i) => (
                      <div key={i} className="flex justify-between text-slate-700">
                        <span>• {p.name}:</span>
                        <span>₹{p.fee.toFixed(2)}</span>
                      </div>
                    ))}
                    <div className="border-t border-black/40 pt-1 flex justify-between font-black text-xs">
                      <span>TOTAL FEES PAID:</span>
                      <span>₹{tokenGenerated.total.toFixed(2)}</span>
                    </div>
                  </div>

                  {/* Notice & Footer */}
                  <div className="pt-2 text-center text-[9px] text-slate-700 space-y-1">
                    <div className="pt-1 font-mono tracking-widest text-xs font-bold text-black">
                      ||| |||| || ||||| ||| ||||
                    </div>
                    <div className="text-[8px] text-slate-500 font-mono">*{tokenGenerated.slipDoc}*</div>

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
