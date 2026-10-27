import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, NavLink } from 'react-router-dom';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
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
  Split,
  X,
  CreditCard as POSIcon,
  ShoppingBag,
  Sparkles,
  Maximize2,
  Minimize2,
  Clock,
  Check,
  Receipt,
  RotateCcw,
  CheckCircle,
  FileCheck
} from 'lucide-react';
import { KeyHint } from '@/shared/components/ui/KeyHint';
import { posApi } from '@/modules/pos/api/posApi';

const PHARMACY_CATEGORIES = [
  'All Medicines',
  'Antibiotics & Anti-Infective',
  'Pain & Analgesics',
  'Antacids & GI',
  'Cardiac & Hypertension',
  'Diabetes Care',
  'Vitamins & Supplements'
];

const PHARMACY_MEDICINES = [
  {
    id: 'MED-01',
    name: 'Augmentin 625 Duo',
    category: 'Antibiotics & Anti-Infective',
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
    category: 'Antacids & GI',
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
    category: 'Pain & Analgesics',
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
    category: 'Antibiotics & Anti-Infective',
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
    category: 'Cardiac & Hypertension',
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
    category: 'Diabetes Care',
    composition: 'Glimepiride (2mg) + Metformin (1000mg)',
    manufacturer: 'USV Pvt Ltd',
    scheduleH: true,
    hsn: '300490',
    gstRate: 12,
    batches: [
      { batchNo: 'GLY-3211', exp: '2027-01-10', expDays: 90, stockStrips: 30, mrp: 220, rate: 205, fefo: true }
    ]
  },
  {
    id: 'MED-07',
    name: 'Becosules Z Capsule',
    category: 'Vitamins & Supplements',
    composition: 'B-Complex Vitamins + Vitamin C + Zinc',
    manufacturer: 'Pfizer Ltd',
    scheduleH: false,
    hsn: '300450',
    gstRate: 12,
    batches: [
      { batchNo: 'BCS-8901', exp: '2027-06-30', expDays: 255, stockStrips: 85, mrp: 52, rate: 45, fefo: true }
    ]
  },
  {
    id: 'MED-08',
    name: 'Combiflam Tablet',
    category: 'Pain & Analgesics',
    composition: 'Ibuprofen (400mg) + Paracetamol (325mg)',
    manufacturer: 'Sanofi India',
    scheduleH: false,
    hsn: '300490',
    gstRate: 12,
    batches: [
      { batchNo: 'CMB-4420', exp: '2027-03-31', expDays: 165, stockStrips: 90, mrp: 48, rate: 40, fefo: true }
    ]
  }
];

export default function PharmacyBillingPage() {
  const navigate = useNavigate();
  const { getActiveBranch, modules } = useMockSessionStore();
  const activeBranch = getActiveBranch();

  // Search & Medicines
  const [medicines, setMedicines] = useState(PHARMACY_MEDICINES);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All Medicines');
  const [selectedMed, setSelectedMed] = useState(PHARMACY_MEDICINES[0]);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const searchInputRef = useRef(null);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
        setIsFullscreen(false);
      }
    }
  };

  // Patient & Doctor Info
  const [patientName, setPatientName] = useState('Ananya Senapati');
  const [patientPhone, setPatientPhone] = useState('9861023456');
  const [doctorName, setDoctorName] = useState('Dr. P. K. Patnaik, MD');
  const [doctorRegNo, setDoctorRegNo] = useState('MCI-74821');

  // Cart & Bill Sequence
  const [currentBillNo, setCurrentBillNo] = useState('RX-2026-0894');
  const [cart, setCart] = useState([]);
  const [printFormat, setPrintFormat] = useState('80MM'); // '80MM' or 'A4'
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [lastGeneratedBill, setLastGeneratedBill] = useState(null);
  const [notificationMessage, setNotificationMessage] = useState('');

  // Payment
  const [tenderMethod, setTenderMethod] = useState('UPI');
  const [cashReceived, setCashReceived] = useState(500);
  const [dispenseSuccess, setDispenseSuccess] = useState(null);

  // Initialize a fresh new bill
  const generateNewBill = (customBillNo) => {
    const nextSeq = customBillNo || `RX-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    setCurrentBillNo(nextSeq);
    setCart([]);
    setPatientName('');
    setPatientPhone('');
    setDoctorName('');
    setDoctorRegNo('');
    setTenderMethod('UPI');
    setCashReceived(0);
    setDispenseSuccess(null);
    setLastGeneratedBill(null);
    setShowPrintModal(false);
    setNotificationMessage(`New Bill #${nextSeq} initialized and ready`);
    setTimeout(() => setNotificationMessage(''), 3500);
    searchInputRef.current?.focus();
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'F2') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'F4') {
        e.preventDefault();
        if (cart.length > 0 && !window.confirm('Start a new bill? Unsaved items will be cleared.')) return;
        generateNewBill();
      } else if (e.key === 'F12') {
        e.preventDefault();
        if (cart.length > 0) {
          handleDispense();
        }
      } else if (e.key === 'Escape') {
        if (showPrintModal) {
          setShowPrintModal(false);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [cart, showPrintModal, currentBillNo]);

  useEffect(() => {
    async function loadMedicines() {
      try {
        const res = await posApi.getItems();
        const list = Array.isArray(res) ? res : (res?.data || []);
        if (list && list.length > 0) {
          const mapped = list.map((item, idx) => ({
            id: String(item.id || item.code || `MED-${idx + 1}`),
            name: item.name,
            category: item.category?.name || item.kind || 'Antibiotics & Anti-Infective',
            composition: item.shortName || item.description || item.kind || 'Pharmaceutical Formulation',
            manufacturer: item.brand || 'Standard Laboratories',
            scheduleH: Boolean(item.isNarcotic || item.requiresPrescription),
            hsn: item.hsn || '300490',
            gstRate: 12,
            batches: item.batches && item.batches.length > 0 ? item.batches.map(b => ({
              batchNo: b.batchNumber || b.batchNo || `LOT-${idx + 10}`,
              exp: b.expiresAt ? b.expiresAt.slice(0, 7) : '2027-12',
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
        }
      } catch (err) {
        console.warn('Pharmacy medicines fallback:', err);
      }
    }
    loadMedicines();
  }, []);

  const handleSelectMedicine = (med) => {
    setSelectedMed(med);
  };

  const handleAddBatchToCart = (batch) => {
    if (!selectedMed) return;
    const item = {
      medId: selectedMed.id,
      name: selectedMed.name,
      batchNo: batch.batchNo,
      exp: batch.exp,
      expDays: batch.expDays,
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
  const changeDue = Math.max(0, cashReceived - totals.grandTotal);

  const handleDispense = async () => {
    if (cart.length === 0) return;
    const bill = {
      rxDocNo: currentBillNo,
      date: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      patient: patientName || 'Walk-in Patient',
      patientPhone: patientPhone || 'N/A',
      doctor: doctorName || 'Attending Physician',
      doctorReg: doctorRegNo || 'REG-NA',
      items: [...cart],
      subtotal: totals.subtotal,
      gstAmount: totals.gstAmount,
      total: totals.grandTotal,
      method: tenderMethod,
      cashReceived: Number(cashReceived) || totals.grandTotal,
      changeDue
    };

    try {
      await posApi.createInvoice({
        docType: 'TAX_INVOICE',
        items: cart.map((i) => ({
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

    setLastGeneratedBill(bill);
    setDispenseSuccess(bill);
    setShowPrintModal(true);
  };

  const handlePreviewCurrentBill = () => {
    if (cart.length === 0) return;
    const bill = {
      rxDocNo: currentBillNo,
      date: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      patient: patientName || 'Walk-in Patient',
      patientPhone: patientPhone || 'N/A',
      doctor: doctorName || 'Attending Physician',
      doctorReg: doctorRegNo || 'REG-NA',
      items: [...cart],
      subtotal: totals.subtotal,
      gstAmount: totals.gstAmount,
      total: totals.grandTotal,
      method: tenderMethod,
      cashReceived: Number(cashReceived) || totals.grandTotal,
      changeDue,
      isPreview: true
    };
    setLastGeneratedBill(bill);
    setShowPrintModal(true);
  };

  const handlePrintNow = () => {
    window.print();
  };

  const filteredMedicines = medicines.filter((m) => {
    const matchCategory = selectedCategory === 'All Medicines' || m.category === selectedCategory;
    const matchQuery =
      m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (m.composition && m.composition.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (m.id && m.id.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchCategory && matchQuery;
  });

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-50 text-slate-900 overflow-hidden font-sans">
      {/* Top Quick Status Bar with Mode Switcher */}
      <header className="h-12 bg-white border-b border-slate-200 px-4 flex items-center justify-between shrink-0 text-xs shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-teal-700 font-bold tracking-wide">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shadow-xs" />
            <Pill className="w-4 h-4 text-teal-600" />
            <span>Live Pharmacy Register #01</span>
          </div>

          <div className="h-4 w-px bg-slate-200 hidden sm:block" />

          <div className="hidden lg:flex items-center gap-2 text-[11px] text-slate-500">
            <span>Drug Lic: <strong className="text-slate-900 font-mono">DL-20B/3142</strong></span>
            <span>•</span>
            <span>GSTIN: <strong className="text-slate-900 font-mono">21AABCS9821K1Z2</strong></span>
            <span>•</span>
            <span>Pharmacist: <strong className="text-teal-700">Sunita Mohanty (Reg #PH-98214)</strong></span>
          </div>
        </div>

        {/* Center: Mode Switcher Tabs matching Application Header */}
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
        </div>

        {/* Right side actions, New Bill & stats */}
        <div className="flex items-center gap-2.5">
          {/* Generate New Bill Button */}
          <button
            onClick={() => {
              if (cart.length > 0 && !window.confirm('Start a new bill? Unsaved items will be cleared.')) return;
              generateNewBill();
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition-all active:scale-95 shadow-sm"
            title="Generate a new prescription bill (F4)"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Bill</span>
            <KeyHint combo="F4" />
          </button>

          <div className="h-4 w-px bg-slate-200 hidden md:block" />

          <div className="hidden md:flex items-center gap-1.5 bg-slate-100 px-2 py-1 rounded-lg border border-slate-200 text-[11px] font-mono">
            <span className="text-slate-500">Bill:</span>
            <span className="font-bold text-teal-800">{currentBillNo}</span>
          </div>

          <div className="hidden xl:flex items-center gap-2 text-slate-500 text-[11px]">
            <span>•</span>
            <span>Rx Today: <strong className="text-slate-900 font-bold">89</strong></span>
            <span>•</span>
            <span>Sales: <strong className="text-teal-700 font-mono font-bold">₹34,680</strong></span>
          </div>

          <button
            onClick={toggleFullscreen}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Floating Notification Toast */}
      {notificationMessage && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 bg-slate-900 text-white px-4 py-2 rounded-2xl text-xs font-bold shadow-xl flex items-center gap-2 z-50 animate-bounce border border-slate-700">
          <CheckCircle className="w-4 h-4 text-teal-400" />
          <span>{notificationMessage}</span>
        </div>
      )}

      {/* Main Split Layout: 62% Medicine Catalog & Batches / 38% Rx Register */}
      <div className="flex-1 flex overflow-hidden">
        {/* ================= LEFT SECTION (62%): MEDICINES & FEFO ================= */}
        <section className="flex-1 flex flex-col border-r border-slate-200 p-4 overflow-hidden bg-slate-50/70">
          {/* Medicine Search input */}
          <div className="flex items-center gap-2.5 mb-3">
            <div className="relative flex-1">
              <Search className="w-5 h-5 text-teal-600 absolute left-3.5 top-2.5" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search medicine by Brand, Salt / Composition (e.g. Amoxicillin, Paracetamol)... (F2)"
                className="w-full h-10 pl-11 pr-20 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-teal-600 focus:ring-1 focus:ring-teal-600 font-medium shadow-xs"
              />
              <div className="absolute right-2.5 top-2 flex items-center gap-1">
                <KeyHint combo="F2" />
                {searchQuery && (
                  <button onClick={() => setSearchQuery('')} className="text-slate-400 hover:text-slate-700">
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center bg-slate-100 rounded-xl border border-slate-200 p-0.5 text-xs font-semibold">
              <button className="px-3 py-1.5 rounded-lg bg-white text-teal-700 font-bold flex items-center gap-1.5 shadow-2xs border border-slate-200/60">
                <Barcode className="w-3.5 h-3.5" />
                <span>Barcode / Rx</span>
              </button>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2 shrink-0 scrollbar-none">
            {PHARMACY_CATEGORIES.map((cat) => {
              const isSelected = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                    isSelected
                      ? 'bg-teal-600 text-white shadow-xs'
                      : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200 shadow-2xs'
                  }`}
                >
                  <Pill className="w-3.5 h-3.5 opacity-80" />
                  <span>{cat}</span>
                </button>
              );
            })}
          </div>

          {/* Quick Dispense Speed Keys Strip */}
          <div className="bg-white border border-slate-200 rounded-2xl p-2.5 mb-3 shrink-0 shadow-xs">
            <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1.5 px-1 font-bold uppercase tracking-wider">
              <span className="flex items-center gap-1 text-teal-700">
                <Sparkles className="w-3.5 h-3.5 text-teal-600" /> Top Prescribed Speed Keys
              </span>
              <span className="text-[10px] text-slate-400">1-click select</span>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {medicines.slice(0, 6).map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleSelectMedicine(item)}
                  className={`border rounded-xl p-2 text-left transition-all active:scale-95 flex flex-col justify-between h-14 group shadow-2xs ${
                    selectedMed?.id === item.id
                      ? 'bg-teal-50 border-teal-500 ring-1 ring-teal-500/30'
                      : 'bg-slate-50/80 hover:bg-teal-50/70 hover:border-teal-400 border-slate-200/90'
                  }`}
                >
                  <div className="text-[11px] font-bold text-slate-800 group-hover:text-teal-800 truncate">{item.name}</div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-teal-700 font-mono font-extrabold">₹{item.batches[0]?.rate || 100}</span>
                    <span className="text-[9px] text-slate-400 font-mono">{item.batches.length} batch</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Dual Column: Medicine formulations & FEFO Batch selector */}
          <div className="flex-1 flex gap-3 overflow-hidden">
            {/* Medicine results column */}
            <div className="w-1/2 overflow-y-auto space-y-2.5 pr-1">
              <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider px-1">
                Formulations ({filteredMedicines.length})
              </div>
              {filteredMedicines.map((med) => {
                const isSelected = selectedMed?.id === med.id;
                return (
                  <div
                    key={med.id}
                    onClick={() => handleSelectMedicine(med)}
                    className={`p-3.5 rounded-2xl border cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-white border-teal-500 shadow-md ring-2 ring-teal-500/20'
                        : 'bg-white border-slate-200/90 hover:border-slate-300 shadow-2xs'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${isSelected ? 'bg-teal-50 text-teal-700' : 'bg-slate-100 text-slate-500'}`}>
                          <Pill className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="text-xs font-bold text-slate-900 group-hover:text-teal-700">{med.name}</h4>
                          <span className="text-[10px] text-slate-400 font-mono">#{med.id}</span>
                        </div>
                      </div>
                      {med.scheduleH && (
                        <span className="text-[9px] font-bold px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200 uppercase tracking-wide">
                          Sched H
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-600 mt-2 line-clamp-1 font-medium">{med.composition}</p>
                    <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-500 font-medium">
                      <span>{med.manufacturer}</span>
                      <span className="font-mono text-teal-700 font-bold bg-teal-50 px-2 py-0.5 rounded-md border border-teal-200">
                        {med.batches.length} batches avail
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* FEFO Batch Picker Column */}
            <div className="w-1/2 flex flex-col bg-white border border-slate-200 rounded-2xl p-4 overflow-hidden shadow-2xs">
              <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-slate-100">
                <div>
                  <h4 className="text-sm font-bold text-slate-900">{selectedMed?.name || 'Select a medicine'}</h4>
                  {selectedMed && (
                    <span className="text-[11px] text-slate-500 font-mono block mt-0.5">
                      HSN: {selectedMed.hsn} • GST: {selectedMed.gstRate}%
                    </span>
                  )}
                </div>
                {selectedMed?.scheduleH && (
                  <div className="flex items-center gap-1 text-[10px] text-rose-700 font-bold bg-rose-50 px-2 py-1 rounded-lg border border-rose-200 shadow-2xs">
                    <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
                    <span>Rx Mandate</span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">
                <span>Available Batches</span>
                <span className="text-teal-700 font-semibold text-[10px]">FEFO Recommended First</span>
              </div>

              <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
                {selectedMed?.batches?.map((batch) => {
                  const isExpiringSoon = batch.expDays <= 60;
                  return (
                    <div
                      key={batch.batchNo}
                      className="p-3.5 rounded-xl bg-slate-50 hover:bg-slate-100/90 border border-slate-200/90 text-xs transition-all shadow-2xs"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-teal-700">{batch.batchNo}</span>
                          {batch.fefo && (
                            <span className="text-[9px] px-2 py-0.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-md font-bold">
                              FEFO Best
                            </span>
                          )}
                        </div>
                        <div className="text-right">
                          <span className="font-mono font-black text-slate-900 text-sm">₹{batch.rate}.00</span>
                          <span className="text-[10px] text-slate-400 block font-mono">MRP: ₹{batch.mrp}</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between mt-2 text-[11px]">
                        <span className="flex items-center gap-1 text-slate-500 font-medium">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          <span>Exp: {batch.exp}</span>
                          {isExpiringSoon && (
                            <span className="text-[9px] text-rose-800 font-bold bg-rose-50 border border-rose-200 px-1.5 py-0.2 rounded">
                              ({batch.expDays}d left)
                            </span>
                          )}
                        </span>
                        <span className="text-slate-600 font-mono font-semibold">{batch.stockStrips} strips left</span>
                      </div>

                      <button
                        onClick={() => handleAddBatchToCart(batch)}
                        className="w-full mt-3 py-2 bg-teal-600 hover:bg-teal-700 active:scale-95 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-xs"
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

        {/* ================= RIGHT SECTION (38%): RX BILL & PATIENT DETAILS ================= */}
        <aside className="w-[380px] lg:w-[420px] flex flex-col bg-white border-l border-slate-200 p-3.5 shrink-0 shadow-2xs">
          {/* Patient Details & Prescriber Info */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 mb-2.5 space-y-2 text-xs shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <User className="w-4 h-4 text-teal-600" />
                <span>Patient Intake & Rx Info</span>
              </span>
              <span className="text-[10px] text-teal-700 font-mono font-bold bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                OPD #SAN-2048
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-slate-500 font-medium block mb-0.5">Patient Name</label>
                <input
                  type="text"
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  className="w-full h-8 px-2.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 font-medium shadow-2xs focus:border-teal-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-500 font-medium block mb-0.5">Phone (SMS Rx)</label>
                <input
                  type="text"
                  value={patientPhone}
                  onChange={(e) => setPatientPhone(e.target.value)}
                  className="w-full h-8 px-2.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 font-mono shadow-2xs focus:border-teal-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-slate-500 font-medium block mb-0.5">Prescriber Doctor</label>
                <input
                  type="text"
                  value={doctorName}
                  onChange={(e) => setDoctorName(e.target.value)}
                  className="w-full h-8 px-2.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 font-medium shadow-2xs focus:border-teal-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-500 font-medium block mb-0.5">Doctor Reg No</label>
                <input
                  type="text"
                  value={doctorRegNo}
                  onChange={(e) => setDoctorRegNo(e.target.value)}
                  className="w-full h-8 px-2.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 font-mono shadow-2xs focus:border-teal-600 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Rx Dispense Cart */}
          <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 mb-2">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 text-center py-12">
                <Pill className="w-10 h-10 stroke-[1.2] mb-2 opacity-40 text-slate-400" />
                <p className="text-xs font-bold text-slate-600">Prescription cart is empty</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Select a formulation batch to dispense</p>
              </div>
            ) : (
              cart.map((item, idx) => (
                <div
                  key={`${item.medId}-${item.batchNo}`}
                  className="p-3 rounded-xl bg-slate-50 hover:bg-slate-100/80 border border-slate-200 text-xs shadow-2xs transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-bold text-slate-900">{item.name}</div>
                      <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                        Batch: <span className="text-teal-700 font-bold">{item.batchNo}</span> • Exp: {item.exp}
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="font-extrabold text-teal-700 font-mono">₹{item.rate * item.qtyStrips}.00</div>
                      <span className="text-[9px] text-slate-500">{item.gst}% GST</span>
                    </div>
                  </div>

                  <div className="mt-2.5 pt-2 border-t border-slate-200/80 flex items-center justify-between">
                    <span className="text-[10px] text-slate-500 font-medium">Strips:</span>
                    <div className="flex items-center gap-1.5">
                      <div className="flex items-center bg-white rounded-lg border border-slate-300 shadow-2xs">
                        <button
                          onClick={() => updateCartQty(idx, -1)}
                          className="w-5 h-5 flex items-center justify-center text-slate-500 hover:text-slate-900 rounded-l"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-6 text-center text-xs font-mono font-bold text-slate-900">{item.qtyStrips}</span>
                        <button
                          onClick={() => updateCartQty(idx, 1)}
                          className="w-5 h-5 flex items-center justify-center text-slate-500 hover:text-slate-900 rounded-r"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <button
                        onClick={() => setCart((prev) => prev.filter((_, i) => i !== idx))}
                        className="p-1 text-slate-400 hover:text-red-600 transition-colors"
                        title="Remove medicine"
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
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 space-y-1.5 text-xs mb-2 shadow-2xs">
            <div className="flex justify-between text-slate-600 font-medium">
              <span>Medicines Subtotal ({cart.reduce((s, i) => s + i.qtyStrips, 0)} strips)</span>
              <span className="font-mono text-slate-900 font-bold">₹{totals.subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-slate-600 font-medium">
              <span>GST (6% CGST + 6% SGST)</span>
              <span className="font-mono text-slate-900 font-bold">₹{totals.gstAmount.toFixed(2)}</span>
            </div>
            <div className="border-t border-slate-200 pt-2 flex justify-between items-baseline font-bold">
              <span className="text-slate-900 text-sm">Grand Total</span>
              <span className="text-2xl text-teal-700 font-black font-mono">₹{totals.grandTotal}.00</span>
            </div>
          </div>

          {/* Payment Method */}
          <div className="grid grid-cols-4 gap-1.5 mb-2.5">
            {[
              { id: 'UPI', label: 'UPI / QR', icon: QrCode },
              { id: 'CASH', label: 'Cash', icon: Banknote },
              { id: 'CARD', label: 'Card', icon: CreditCard },
              { id: 'SPLIT', label: 'Split', icon: Split }
            ].map((m) => {
              const Icon = m.icon;
              return (
                <button
                  key={m.id}
                  onClick={() => setTenderMethod(m.id)}
                  className={`py-2 px-1 rounded-xl text-xs font-bold flex flex-col items-center justify-center gap-1 transition-all ${
                    tenderMethod === m.id
                      ? 'bg-teal-600 text-white shadow-sm'
                      : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200 shadow-2xs'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="text-[10px]">{m.label}</span>
                </button>
              );
            })}
          </div>

          {/* Cash Tender Calculator Strip (if Cash selected) */}
          {tenderMethod === 'CASH' && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 mb-2 text-xs flex items-center justify-between shadow-2xs">
              <div className="flex items-center gap-1.5">
                <span className="text-slate-600 text-[11px] font-bold">Recd:</span>
                <input
                  type="number"
                  value={cashReceived}
                  onChange={(e) => setCashReceived(Number(e.target.value))}
                  className="w-16 h-7 px-1.5 bg-white border border-slate-300 rounded-lg text-right font-mono font-bold text-slate-900 text-xs shadow-2xs"
                />
              </div>

              <div className="flex gap-1">
                {[100, 200, 500].map((note) => (
                  <button
                    key={note}
                    onClick={() => setCashReceived(note)}
                    className="px-2 py-0.5 rounded-md bg-white hover:bg-slate-100 border border-slate-200 text-[10px] font-mono font-bold text-slate-700 shadow-2xs"
                  >
                    ₹{note}
                  </button>
                ))}
              </div>

              <div className="text-right">
                <span className="text-[10px] text-slate-500 block font-medium">Change:</span>
                <span className="font-mono font-extrabold text-teal-700">₹{changeDue}</span>
              </div>
            </div>
          )}

          {/* Active Bill Ribbon */}
          <div className="flex items-center justify-between bg-teal-50/70 border border-teal-200/80 rounded-xl px-3 py-2 mb-2 text-xs">
            <div className="flex items-center gap-2">
              <Receipt className="w-4 h-4 text-teal-600" />
              <span className="font-bold text-slate-800">Bill:</span>
              <span className="font-mono font-black text-teal-800">{currentBillNo}</span>
            </div>
            <button
              onClick={() => {
                if (cart.length > 0 && !window.confirm('Start a new bill? Unsaved items will be cleared.')) return;
                generateNewBill();
              }}
              className="flex items-center gap-1 text-[11px] font-bold text-teal-700 hover:text-teal-800 bg-white hover:bg-teal-100/60 border border-teal-200 px-2 py-0.5 rounded-lg transition-colors shadow-2xs"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset / New</span>
            </button>
          </div>

          {/* Dispense & Print Actions */}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handlePreviewCurrentBill}
              disabled={cart.length === 0}
              className="px-3.5 h-12 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 disabled:opacity-40 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-2xs transition-colors shrink-0"
              title="Preview Bill & Print Slip"
            >
              <Receipt className="w-4 h-4 text-teal-600" />
              <span>Preview</span>
            </button>

            <button
              onClick={handleDispense}
              disabled={cart.length === 0}
              className="flex-1 h-12 bg-teal-600 hover:bg-teal-700 disabled:opacity-40 text-white font-black text-sm rounded-xl flex items-center justify-center gap-2 shadow-md shadow-teal-600/30 transition-all select-none"
            >
              <Printer className="w-4 h-4" />
              <span>Dispense & Print Bill</span>
              <KeyHint combo="F12" />
            </button>
          </div>
        </aside>
      </div>

      {/* ================= FULL TAX INVOICE & PRINT MODAL ================= */}
      {showPrintModal && lastGeneratedBill && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs z-50 flex items-center justify-center p-3 overflow-y-auto no-print-backdrop">
          <div className="bg-white border border-slate-200 rounded-3xl p-5 max-w-2xl w-full shadow-2xl relative flex flex-col max-h-[94vh] animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Top Bar (Hidden during print) */}
            <div className="no-print flex items-center justify-between pb-3 mb-3 border-b border-slate-200 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center border border-teal-200">
                  <Receipt className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                    <span>Tax Invoice & Cash Memo</span>
                    <span className="font-mono text-teal-700 bg-teal-50 border border-teal-200 px-2 py-0.5 rounded text-xs font-bold">
                      {lastGeneratedBill.rxDocNo}
                    </span>
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Ready to print thermal receipt or A4 invoice
                  </p>
                </div>
              </div>

              {/* Format Switcher */}
              <div className="flex items-center gap-2">
                <div className="bg-slate-100 p-0.5 rounded-xl border border-slate-200 flex text-xs font-bold">
                  <button
                    onClick={() => setPrintFormat('80MM')}
                    className={`px-3 py-1 rounded-lg transition-all ${
                      printFormat === '80MM'
                        ? 'bg-teal-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    80mm Thermal
                  </button>
                  <button
                    onClick={() => setPrintFormat('A4')}
                    className={`px-3 py-1 rounded-lg transition-all ${
                      printFormat === 'A4'
                        ? 'bg-teal-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    A4 Tax Invoice
                  </button>
                </div>

                <button
                  onClick={() => setShowPrintModal(false)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Scrollable Printable Bill Preview Area */}
            <div className="flex-1 overflow-y-auto pr-1 pb-2">
              <div id="printable-bill" className="printable-bill-wrapper">
                {printFormat === '80MM' ? (
                  /* ── 80mm POS Thermal Receipt Slip ── */
                  <div className="font-mono text-[11px] leading-tight text-black max-w-[340px] mx-auto p-4 bg-white border border-slate-200 rounded-2xl shadow-xs print:border-none print:shadow-none print:p-0 print:max-w-none">
                    {/* Header */}
                    <div className="text-center pb-2.5 border-b border-dashed border-black/50">
                      <div className="font-black text-sm uppercase tracking-wider text-black">
                        LOGISAAR HEALTHCARE & PHARMACY
                      </div>
                      <div className="text-[10px] text-slate-700">Retail Chemist & Druggist (24x7)</div>
                      <div className="text-[10px] text-slate-700">Unit 4, Station Square, Bhubaneswar - 751001</div>
                      <div className="text-[10px] text-slate-700">Ph: +91 674 291 4820 | Mob: +91 98765 43210</div>
                      <div className="text-[10px] font-bold mt-1 text-black">
                        DL: DL-20B/3142, DL-21B/3143
                      </div>
                      <div className="text-[10px] font-bold text-black">
                        GSTIN: 21AABCS9821K1Z2 | FSSAI: 12022019000142
                      </div>
                    </div>

                    {/* Bill Info */}
                    <div className="py-2 border-b border-dashed border-black/50 space-y-0.5 text-[10px]">
                      <div className="flex justify-between font-bold">
                        <span>RETAIL CASH MEMO</span>
                        <span className="font-black">{lastGeneratedBill.rxDocNo}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Date: {lastGeneratedBill.date}</span>
                        <span>Time: {lastGeneratedBill.time}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Pharmacist: Sunita Mohanty</span>
                        <span>Reg #PH-98214</span>
                      </div>
                      <div className="flex justify-between font-bold pt-1 border-t border-dotted border-black/25">
                        <span>Patient: {lastGeneratedBill.patient}</span>
                        <span>Ph: {lastGeneratedBill.patientPhone}</span>
                      </div>
                      <div className="flex justify-between text-slate-800">
                        <span>Prescriber: {lastGeneratedBill.doctor}</span>
                        <span>Reg: {lastGeneratedBill.doctorReg}</span>
                      </div>
                    </div>

                    {/* Itemized Table */}
                    <div className="py-2 border-b border-dashed border-black/50">
                      <div className="grid grid-cols-12 text-[10px] font-black border-b border-black/50 pb-1 mb-1">
                        <span className="col-span-6">ITEM / BATCH</span>
                        <span className="col-span-2 text-right">QTY</span>
                        <span className="col-span-2 text-right">RATE</span>
                        <span className="col-span-2 text-right">AMT</span>
                      </div>
                      {lastGeneratedBill.items.map((it, idx) => (
                        <div key={idx} className="py-1 border-b border-dotted border-black/20 text-[10px]">
                          <div className="flex justify-between font-bold">
                            <span className="truncate max-w-[210px]">{idx + 1}. {it.name}</span>
                            <span>₹{(it.rate * it.qtyStrips).toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between text-[9px] text-slate-600 pl-2">
                            <span>Batch: {it.batchNo} • Exp: {it.exp}</span>
                            <span>{it.qtyStrips} × ₹{it.rate}</span>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Totals & Tax Breakdown */}
                    <div className="py-2 border-b border-dashed border-black/50 text-[10px] space-y-1">
                      <div className="flex justify-between">
                        <span>Taxable Subtotal:</span>
                        <span>₹{lastGeneratedBill.subtotal.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>CGST (6.0%):</span>
                        <span>₹{(lastGeneratedBill.gstAmount / 2).toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>SGST (6.0%):</span>
                        <span>₹{(lastGeneratedBill.gstAmount / 2).toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between font-black text-xs pt-1 border-t border-black/50">
                        <span>NET PAYABLE:</span>
                        <span>₹{lastGeneratedBill.total}.00</span>
                      </div>
                      <div className="flex justify-between text-[10px] text-slate-800 pt-0.5">
                        <span>Payment Mode ({lastGeneratedBill.method}):</span>
                        <span>₹{lastGeneratedBill.cashReceived || lastGeneratedBill.total}.00</span>
                      </div>
                      {lastGeneratedBill.changeDue > 0 && (
                        <div className="flex justify-between text-[10px] text-slate-800 font-bold">
                          <span>Change Returned:</span>
                          <span>₹{lastGeneratedBill.changeDue}.00</span>
                        </div>
                      )}
                    </div>

                    {/* Regulatory Caution Notice */}
                    <div className="pt-2 text-center text-[9px] text-slate-700 space-y-1">
                      <div className="font-bold text-black uppercase">
                        SCHEDULE H PRESCRIPTION DRUG - CAUTION:
                      </div>
                      <div>To be sold by retail on prescription of a Registered Medical Practitioner only.</div>
                      <div className="pt-2 flex justify-between items-end text-[9px] px-1 font-semibold">
                        <div>Customer: _____________</div>
                        <div>Pharmacist: _____________</div>
                      </div>
                      <div className="pt-2 font-mono tracking-widest text-xs font-bold text-black">
                        ||| || |||| ||| ||||| || |||
                      </div>
                      <div className="text-[8px] text-slate-500 font-mono">*{lastGeneratedBill.rxDocNo}*</div>
                      <div className="text-[9px] font-bold text-black pt-1">*** GET WELL SOON - VISIT AGAIN ***</div>
                    </div>
                  </div>
                ) : (
                  /* ── Full Page A4 Tax Invoice ── */
                  <div className="p-6 bg-white border border-slate-300 rounded-2xl text-slate-900 font-sans print:border-none print:p-0">
                    <div className="border-b-2 border-slate-900 pb-4 mb-4 flex justify-between items-start">
                      <div>
                        <h2 className="text-xl font-black text-slate-900 tracking-tight">LOGISAAR HEALTHCARE & PHARMACY</h2>
                        <p className="text-xs text-slate-600">Unit 4, Station Square, Bhubaneswar - 751001, Odisha</p>
                        <p className="text-xs text-slate-600">Phone: +91 674 291 4820 | Mobile: +91 98765 43210</p>
                        <p className="text-xs font-mono font-bold mt-1">
                          DL: DL-20B/3142, DL-21B/3143 | GSTIN: 21AABCS9821K1Z2
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="inline-block px-3 py-1 bg-slate-900 text-white font-bold text-xs rounded uppercase tracking-wider mb-1">
                          TAX INVOICE
                        </span>
                        <div className="text-xs font-mono font-bold text-slate-800">Invoice: {lastGeneratedBill.rxDocNo}</div>
                        <div className="text-xs text-slate-600">Date: {lastGeneratedBill.date} {lastGeneratedBill.time}</div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 p-3 bg-slate-50 rounded-xl mb-4 text-xs">
                      <div>
                        <div className="font-bold text-slate-500 uppercase text-[10px]">Patient Details</div>
                        <div className="font-bold text-slate-900">{lastGeneratedBill.patient}</div>
                        <div className="text-slate-600 font-mono">Phone: {lastGeneratedBill.patientPhone}</div>
                      </div>
                      <div>
                        <div className="font-bold text-slate-500 uppercase text-[10px]">Prescriber Info</div>
                        <div className="font-bold text-slate-900">{lastGeneratedBill.doctor}</div>
                        <div className="text-slate-600 font-mono">Reg No: {lastGeneratedBill.doctorReg}</div>
                      </div>
                    </div>

                    {/* Table */}
                    <table className="w-full text-xs mb-4 border border-slate-200">
                      <thead className="bg-slate-100 border-b border-slate-200 font-bold text-slate-700">
                        <tr>
                          <th className="p-2 text-left">#</th>
                          <th className="p-2 text-left">Medicine Description</th>
                          <th className="p-2 text-left">Batch</th>
                          <th className="p-2 text-left">Exp</th>
                          <th className="p-2 text-right">Qty</th>
                          <th className="p-2 text-right">Rate</th>
                          <th className="p-2 text-right">GST</th>
                          <th className="p-2 text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {lastGeneratedBill.items.map((it, idx) => (
                          <tr key={idx} className="border-b border-slate-100">
                            <td className="p-2 font-mono">{idx + 1}</td>
                            <td className="p-2 font-semibold text-slate-900">{it.name}</td>
                            <td className="p-2 font-mono text-slate-600">{it.batchNo}</td>
                            <td className="p-2 text-slate-600">{it.exp}</td>
                            <td className="p-2 text-right font-bold">{it.qtyStrips}</td>
                            <td className="p-2 text-right font-mono">₹{it.rate}</td>
                            <td className="p-2 text-right font-mono">{it.gst || 12}%</td>
                            <td className="p-2 text-right font-mono font-bold">₹{(it.rate * it.qtyStrips).toFixed(2)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    <div className="flex justify-end mb-4">
                      <div className="w-64 space-y-1.5 text-xs">
                        <div className="flex justify-between text-slate-600">
                          <span>Subtotal:</span>
                          <span className="font-mono font-bold">₹{lastGeneratedBill.subtotal.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-slate-600">
                          <span>CGST (6%):</span>
                          <span className="font-mono">₹{(lastGeneratedBill.gstAmount / 2).toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-slate-600">
                          <span>SGST (6%):</span>
                          <span className="font-mono">₹{(lastGeneratedBill.gstAmount / 2).toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between border-t-2 border-slate-900 pt-1 font-bold text-sm">
                          <span>Grand Total:</span>
                          <span className="font-mono text-teal-800 font-black">₹{lastGeneratedBill.total}.00</span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-slate-200 flex justify-between items-end text-[11px] text-slate-600">
                      <div>
                        <div className="font-bold text-slate-800">Schedule H Caution:</div>
                        <div>To be sold by retail on prescription only.</div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-slate-800">For Logisaar Healthcare</div>
                        <div className="mt-8">Authorized Signatory</div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Modal Bottom Action Controls (Hidden during printing) */}
            <div className="no-print pt-3 mt-2 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
              <button
                type="button"
                onClick={() => {
                  generateNewBill();
                }}
                className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition-all flex items-center gap-2 active:scale-95 shadow-2xs"
              >
                <Plus className="w-4 h-4 text-teal-700" />
                <span>+ Generate Next Bill</span>
                <KeyHint combo="F4" />
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowPrintModal(false)}
                  className="py-2.5 px-4 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
                >
                  Close
                </button>

                <button
                  type="button"
                  onClick={handlePrintNow}
                  className="py-2.5 px-6 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-md shadow-teal-600/30 transition-all active:scale-95"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Bill Now</span>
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
