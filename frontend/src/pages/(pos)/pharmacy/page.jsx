import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMockSessionStore } from '@/store/mockSessionStore';
import {
  Pill,
  Search,
  Barcode,
  ShieldAlert,
  Calendar,
  AlertTriangle,
  User,
  Stethoscope,
  FileText,
  Printer,
  Plus,
  Minus,
  Trash2,
  CheckCircle2,
  BadgeCheck,
  Building,
  QrCode,
  Banknote,
  CreditCard,
  X
} from 'lucide-react';
import { KeyHint } from '@/components/ui/KeyHint';
import { inventoryApi, posApi } from '@/lib/api';

const PHARMACY_MEDICINES = [
  {
    id: 'MED-01',
    name: 'Augmentin 625 Duo',
    composition: 'Amoxicillin (500mg) + Clavulanic Acid (125mg)',
    manufacturer: 'GSK Pharmaceuticals',
    scheduleH: true,
    hsn: '300410',
    gstRate: 12,
    batches: [
      { batchNo: 'AUG-2491', exp: '2026-11-30', expDays: 48, stockStrips: 25, mrp: 210, rate: 195, fefo: true },
      { batchNo: 'AUG-2510', exp: '2027-04-15', expDays: 185, stockStrips: 40, mrp: 215, rate: 200, fefo: false }
    ]
  },
  {
    id: 'MED-02',
    name: 'Pan-D Capsule',
    composition: 'Pantoprazole (40mg) + Domperidone (30mg)',
    manufacturer: 'Alkem Laboratories',
    scheduleH: true,
    hsn: '300490',
    gstRate: 12,
    batches: [
      { batchNo: 'PND-9120', exp: '2026-12-15', expDays: 63, stockStrips: 55, mrp: 198, rate: 180, fefo: true }
    ]
  },
  {
    id: 'MED-03',
    name: 'Dolo 650mg Tablet',
    composition: 'Paracetamol (650mg)',
    manufacturer: 'Micro Labs',
    scheduleH: false,
    hsn: '300490',
    gstRate: 12,
    batches: [
      { batchNo: 'DOL-4011', exp: '2027-08-20', expDays: 310, stockStrips: 120, mrp: 34, rate: 30, fefo: true }
    ]
  },
  {
    id: 'MED-04',
    name: 'Azithral 500mg',
    composition: 'Azithromycin (500mg)',
    manufacturer: 'Alembic Pharma',
    scheduleH: true,
    hsn: '300420',
    gstRate: 12,
    batches: [
      { batchNo: 'AZI-1802', exp: '2026-10-30', expDays: 18, stockStrips: 14, mrp: 135, rate: 125, fefo: true }
    ]
  },
  {
    id: 'MED-05',
    name: 'Telma 40mg',
    composition: 'Telmisartan (40mg)',
    manufacturer: 'Glenmark Pharma',
    scheduleH: true,
    hsn: '300490',
    gstRate: 12,
    batches: [
      { batchNo: 'TLM-7012', exp: '2027-02-28', expDays: 140, stockStrips: 45, mrp: 110, rate: 100, fefo: true }
    ]
  },
  {
    id: 'MED-06',
    name: 'Glycomet-GP 2 Forte',
    composition: 'Glimepiride (2mg) + Metformin (1000mg)',
    manufacturer: 'USV Pvt Ltd',
    scheduleH: true,
    hsn: '300490',
    gstRate: 12,
    batches: [
      { batchNo: 'GLY-3211', exp: '2027-01-10', expDays: 90, stockStrips: 30, mrp: 220, rate: 205, fefo: true }
    ]
  }
];

export default function PharmacyBillingPage() {
  const navigate = useNavigate();
  const { getActiveBranch } = useMockSessionStore();
  const activeBranch = getActiveBranch();

  // Search & Medicines
  const [medicines, setMedicines] = useState(PHARMACY_MEDICINES);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMed, setSelectedMed] = useState(PHARMACY_MEDICINES[0]);
  const [selectedBatch, setSelectedBatch] = useState(PHARMACY_MEDICINES[0].batches[0]);

  // Patient & Doctor Info
  const [patientName, setPatientName] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [doctorName, setDoctorName] = useState('');
  const [doctorRegNo, setDoctorRegNo] = useState('');

  // Cart (starts clean and empty)
  const [cart, setCart] = useState([]);

  // Payment
  const [tenderMethod, setTenderMethod] = useState('UPI');
  const [dispenseSuccess, setDispenseSuccess] = useState(null);

  useEffect(() => {
    async function loadMedicines() {
      try {
        const res = await inventoryApi.getItems();
        const list = Array.isArray(res) ? res : (res?.data || []);
        if (list && list.length > 0) {
          const mapped = list.map((item, idx) => ({
            id: item.id,
            name: item.name,
            composition: item.shortName || item.description || item.kind || 'Pharma Grade',
            manufacturer: item.brand || 'Standard Labs',
            scheduleH: Boolean(item.isNarcotic || item.requiresPrescription),
            hsn: item.hsn || '300490',
            gstRate: 12,
            batches: item.batches && item.batches.length > 0 ? item.batches.map(b => ({
              batchNo: b.batchNumber || b.batchNo || `LOT-${idx + 10}`,
              exp: b.expiresAt ? b.expiresAt.slice(0, 7) : '12/27',
              expDays: 365,
              stockStrips: Number(b.quantity || 50),
              mrp: Number(item.mrp || 100),
              rate: Number(item.costPrice || 90),
              fefo: true
            })) : [
              {
                batchNo: `LOT-${Date.now().toString().slice(-4)}`,
                exp: '2027-12',
                expDays: 365,
                stockStrips: 50,
                mrp: Number(item.mrp || 100),
                rate: Number(item.costPrice || 90),
                fefo: true
              }
            ]
          }));
          setMedicines(mapped);
          setSelectedMed(mapped[0]);
          setSelectedBatch(mapped[0].batches[0]);
        }
      } catch (err) {
        console.warn('Pharmacy medicines fallback:', err);
      }
    }
    loadMedicines();
  }, []);

  const handleSelectMedicine = (med) => {
    setSelectedMed(med);
    setSelectedBatch(med.batches[0]);
  };

  const handleAddBatchToCart = (batch) => {
    const item = {
      medId: selectedMed.id,
      name: selectedMed.name,
      batchNo: batch.batchNo,
      exp: batch.exp,
      rate: batch.rate,
      qtyStrips: 1,
      scheduleH: selectedMed.scheduleH,
      gst: selectedMed.gstRate
    };
    setCart((prev) => {
      const match = prev.find((i) => i.medId === item.medId && i.batchNo === item.batchNo);
      if (match) {
        return prev.map((i) =>
          i.medId === item.medId && i.batchNo === item.batchNo
            ? { ...i, qtyStrips: i.qtyStrips + 1 }
            : i
        );
      }
      return [...prev, item];
    });
  };

  const updateCartQty = (idx, delta) => {
    setCart((prev) =>
      prev
        .map((item, i) => {
          if (i === idx) {
            const next = item.qtyStrips + delta;
            return next > 0 ? { ...item, qtyStrips: next } : null;
          }
          return item;
        })
        .filter(Boolean)
    );
  };

  const calculateTotals = () => {
    const subtotal = cart.reduce((sum, item) => sum + item.rate * item.qtyStrips, 0);
    const gstAmount = Math.round(subtotal * 0.12);
    const grandTotal = subtotal + gstAmount;
    return { subtotal, gstAmount, grandTotal };
  };

  const totals = calculateTotals();

  const handleDispense = async () => {
    const bill = {
      rxDocNo: `RX-${Date.now().toString().slice(-6)}`,
      patient: patientName || 'Walk-in Patient',
      doctor: doctorName || 'Attending Physician',
      doctorReg: doctorRegNo || 'REG-NA',
      total: totals.grandTotal,
      items: cart,
      method: tenderMethod,
      time: new Date().toLocaleTimeString()
    };

    try {
      await posApi.createInvoice({
        docType: 'TAX_INVOICE',
        items: cart.map(i => ({
          itemId: i.medId,
          qty: i.qtyStrips,
          price: i.rate,
          batchNo: i.batchNo
        })),
        total: totals.grandTotal,
        paymentMethod: tenderMethod
      }).catch(() => {});
    } catch (e) {
      console.warn('Pharmacy invoice creation fallback:', e);
    }

    setDispenseSuccess(bill);
    setCart([]);
  };

  const filteredMedicines = medicines.filter(
    (m) =>
      m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (m.composition && m.composition.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (m.id && m.id.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-900 text-slate-100 overflow-hidden">
      {/* Statutory & Drug License Strip */}
      <header className="h-12 bg-slate-950 border-b border-slate-800 px-4 flex items-center justify-between shrink-0 text-xs">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-teal-400 font-semibold">
            <Pill className="w-4 h-4 text-teal-400" />
            <span>Sanjeevani Pharmacy POS</span>
          </div>

          <div className="h-4 w-px bg-slate-800" />

          <div className="flex items-center gap-2 text-[11px] text-slate-400">
            <span>Drug Lic: <strong className="text-white font-mono">DL-20B/3142</strong></span>
            <span>•</span>
            <span>GSTIN: <strong className="text-white font-mono">21AABCS9821K1Z2</strong></span>
            <span>•</span>
            <span>Pharmacist: <strong className="text-teal-300">Sunita Mohanty (#PH-98214)</strong></span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-900 border border-slate-800 rounded-lg text-[11px] text-slate-300">
            <Stethoscope className="w-3.5 h-3.5 text-teal-400" />
            <span>Prescriber: {doctorName}</span>
          </div>
        </div>
      </header>

      {/* Main Split: 60% Medicine Catalog & FEFO Batches / 40% Rx Bill Ledger */}
      <div className="flex-1 flex overflow-hidden">
        {/* ================= LEFT SECTION: MEDICINES & FEFO ================= */}
        <section className="flex-1 flex flex-col border-r border-slate-800 p-3 overflow-hidden bg-slate-900/60">
          {/* Medicine Search input */}
          <div className="relative mb-3">
            <Search className="w-5 h-5 text-teal-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search medicine by Brand, Salt / Composition (e.g. Amoxicillin, Paracetamol)... (F2)"
              className="w-full h-10 pl-10 pr-20 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white placeholder-slate-400 focus:outline-none focus:border-teal-500 font-medium"
            />
            <div className="absolute right-2.5 top-2">
              <KeyHint combo="F2" />
            </div>
          </div>

          {/* Medicine list & batch selector split */}
          <div className="flex-1 flex gap-3 overflow-hidden">
            {/* Medicine results column */}
            <div className="w-1/2 overflow-y-auto space-y-2 pr-1">
              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider px-1">
                Found {filteredMedicines.length} Formulations
              </div>
              {filteredMedicines.map((med) => {
                const isSelected = selectedMed?.id === med.id;
                return (
                  <div
                    key={med.id}
                    onClick={() => handleSelectMedicine(med)}
                    className={`p-3 rounded-xl border cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-slate-950 border-teal-500 shadow-md shadow-teal-950/30'
                        : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-1.5">
                        <Pill className={`w-4 h-4 ${isSelected ? 'text-teal-400' : 'text-slate-400'}`} />
                        <h4 className="text-xs font-bold text-white">{med.name}</h4>
                      </div>
                      {med.scheduleH && (
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-red-500/20 text-red-400 border border-red-500/30 uppercase">
                          Sched H
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1 line-clamp-1">{med.composition}</p>
                    <div className="mt-2 flex items-center justify-between text-[10px] text-slate-500">
                      <span>{med.manufacturer}</span>
                      <span className="font-mono text-teal-300 font-bold">{med.batches.length} batches avail</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* FEFO Batch Picker Column */}
            <div className="w-1/2 flex flex-col bg-slate-950 border border-slate-800 rounded-xl p-3 overflow-hidden">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h4 className="text-xs font-bold text-white">{selectedMed.name}</h4>
                  <span className="text-[10px] text-slate-400 font-mono">HSN: {selectedMed.hsn} • GST: {selectedMed.gstRate}%</span>
                </div>
                {selectedMed.scheduleH && (
                  <div className="flex items-center gap-1 text-[10px] text-red-400 font-semibold bg-red-500/10 px-2 py-0.5 rounded border border-red-500/20">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>Rx Mandate</span>
                  </div>
                )}
              </div>

              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Batches (FEFO Recommended)
              </div>

              <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                {selectedMed.batches.map((batch) => {
                  const isExpiringSoon = batch.expDays <= 60;
                  return (
                    <div
                      key={batch.batchNo}
                      className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-xs hover:border-teal-500/60 transition-all"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-teal-300">{batch.batchNo}</span>
                          {batch.fefo && (
                            <span className="text-[9px] px-1.5 py-0.2 bg-teal-500/20 text-teal-300 rounded font-semibold">
                              FEFO Best
                            </span>
                          )}
                        </div>
                        <span className="font-mono font-bold text-white">₹{batch.rate}.00</span>
                      </div>

                      <div className="flex items-center justify-between mt-1 text-[11px]">
                        <span className="flex items-center gap-1 text-slate-400">
                          <Calendar className="w-3 h-3 text-slate-500" />
                          <span>Exp: {batch.exp}</span>
                          {isExpiringSoon && (
                            <span className="text-[9px] text-amber-400 font-bold bg-amber-500/10 px-1 rounded">
                              ({batch.expDays}d left)
                            </span>
                          )}
                        </span>
                        <span className="text-slate-400 font-mono">{batch.stockStrips} strips in stock</span>
                      </div>

                      <button
                        onClick={() => handleAddBatchToCart(batch)}
                        className="w-full mt-2 py-1.5 bg-teal-600/30 hover:bg-teal-600 text-teal-300 hover:text-white rounded-md text-xs font-semibold flex items-center justify-center gap-1 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Dispense This Batch</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* ================= RIGHT SECTION: RX BILL & PATIENT DETAILS ================= */}
        <aside className="w-[380px] lg:w-[420px] flex flex-col bg-slate-950 border-l border-slate-800 p-3 shrink-0">
          {/* Patient Details Input */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 mb-2.5 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                <User className="w-4 h-4 text-teal-400" />
                <span>Patient Intake & Rx Info</span>
              </span>
              <span className="text-[10px] text-teal-300 font-mono">OPD #SAN-2048</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-slate-400 block mb-0.5">Patient Name</label>
                <input
                  type="text"
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  className="w-full h-8 px-2 bg-slate-950 border border-slate-700 rounded text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400 block mb-0.5">Phone (SMS Rx)</label>
                <input
                  type="text"
                  value={patientPhone}
                  onChange={(e) => setPatientPhone(e.target.value)}
                  className="w-full h-8 px-2 bg-slate-950 border border-slate-700 rounded text-xs text-white font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-slate-400 block mb-0.5">Doctor Name</label>
                <input
                  type="text"
                  value={doctorName}
                  onChange={(e) => setDoctorName(e.target.value)}
                  className="w-full h-8 px-2 bg-slate-950 border border-slate-700 rounded text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400 block mb-0.5">Medical Reg No</label>
                <input
                  type="text"
                  value={doctorRegNo}
                  onChange={(e) => setDoctorRegNo(e.target.value)}
                  className="w-full h-8 px-2 bg-slate-950 border border-slate-700 rounded text-xs text-white font-mono"
                />
              </div>
            </div>
          </div>

          {/* Rx Dispense Cart */}
          <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 mb-2">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-500 text-center py-12">
                <Pill className="w-9 h-9 stroke-[1.2] mb-2 opacity-50" />
                <p className="text-xs font-semibold">No medicines in prescription</p>
                <p className="text-[11px] text-slate-600">Select batch from catalog to add</p>
              </div>
            ) : (
              cart.map((item, idx) => (
                <div
                  key={`${item.medId}-${item.batchNo}`}
                  className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-xs"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-semibold text-white">{item.name}</div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        Batch: <span className="text-teal-300 font-bold">{item.batchNo}</span> • Exp: {item.exp}
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="font-bold text-teal-300 font-mono">₹{item.rate * item.qtyStrips}.00</div>
                      <span className="text-[9px] text-slate-500">{item.gst}% GST</span>
                    </div>
                  </div>

                  <div className="mt-2 pt-1 border-t border-slate-800 flex items-center justify-between">
                    <span className="text-[10px] text-slate-400">Qty (Strips):</span>
                    <div className="flex items-center gap-1">
                      <div className="flex items-center bg-slate-950 rounded border border-slate-800">
                        <button
                          onClick={() => updateCartQty(idx, -1)}
                          className="w-5 h-5 flex items-center justify-center text-slate-400 hover:text-white"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-6 text-center text-xs font-mono font-bold text-white">{item.qtyStrips}</span>
                        <button
                          onClick={() => updateCartQty(idx, 1)}
                          className="w-5 h-5 flex items-center justify-center text-slate-400 hover:text-white"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <button
                        onClick={() => setCart((prev) => prev.filter((_, i) => i !== idx))}
                        className="p-1 text-slate-500 hover:text-red-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Rx Bill Calculations */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-1.5 text-xs mb-2">
            <div className="flex justify-between text-slate-400">
              <span>Medicines Total</span>
              <span className="font-mono text-slate-200">₹{totals.subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>GST (6% CGST + 6% SGST)</span>
              <span className="font-mono text-slate-200">₹{totals.gstAmount.toFixed(2)}</span>
            </div>
            <div className="border-t border-slate-800 pt-1.5 flex justify-between items-baseline font-bold">
              <span className="text-white text-sm">Amount Due</span>
              <span className="text-xl text-teal-300 font-mono">₹{totals.grandTotal}.00</span>
            </div>
          </div>

          {/* Payment Method */}
          <div className="grid grid-cols-3 gap-1.5 mb-2.5">
            {[
              { id: 'UPI', label: 'UPI / QR', icon: QrCode },
              { id: 'CASH', label: 'Cash', icon: Banknote },
              { id: 'CARD', label: 'Card', icon: CreditCard }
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

          {/* Dispense CTA */}
          <button
            onClick={handleDispense}
            disabled={cart.length === 0}
            className="w-full h-11 bg-teal-600 hover:bg-teal-500 disabled:opacity-40 text-white font-bold rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-teal-950/40 transition-all"
          >
            <Printer className="w-4 h-4" />
            <span>Dispense & Print Rx Invoice</span>
            <KeyHint combo="F12" />
          </button>
        </aside>
      </div>

      {/* Dispense Success Modal */}
      {dispenseSuccess && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 max-w-sm w-full text-center">
            <div className="w-12 h-12 rounded-full bg-teal-500/20 text-teal-400 flex items-center justify-center mx-auto mb-3">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h3 className="text-lg font-bold text-white">Rx Bill Dispensed</h3>
            <p className="text-xs text-slate-400 mt-1 font-mono">{dispenseSuccess.rxDocNo}</p>
            <div className="my-4 p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs font-mono text-left space-y-1">
              <div className="flex justify-between text-slate-400">
                <span>Patient:</span>
                <span className="text-white">{dispenseSuccess.patient}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Prescriber:</span>
                <span className="text-white">{dispenseSuccess.doctor}</span>
              </div>
              <div className="flex justify-between font-bold text-white pt-1 border-t border-slate-800">
                <span>Total Settled:</span>
                <span className="text-teal-300">₹{dispenseSuccess.total}.00</span>
              </div>
            </div>
            <button
              onClick={() => setDispenseSuccess(null)}
              className="w-full py-2 bg-teal-600 hover:bg-teal-500 text-white font-bold rounded-lg text-xs"
            >
              Done (Next Patient)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
