import CountBadge from '@/shared/components/ui/CountBadge';
import React, { useState, useEffect, useRef } from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  Pill,
  Search,
  Barcode,
  ShieldAlert,
  Calendar,
  User,
  Printer,
  Plus,
  Minus,
  Trash2,
  X,
  CreditCard as POSIcon,
  ShoppingBag,
  Sparkles,
  Maximize2,
  Minimize2,
  ReceiptIndianRupee as Receipt,
  RotateCcw,
  CheckCircle
} from 'lucide-react';
import { KeyHint } from '@/shared/components/ui/KeyHint';
import { posApi, getItemUnitPrice } from '@/modules/pos/api/posApi';
import { PharmacyInvoicePrintModal } from '@/modules/pos/components/PharmacyInvoicePrintModal';
import { TenderMethodSelector } from '@/modules/pos/components/TenderMethodSelector';
import {
  sanitizePersonNameInput,
  validatePersonName,
  sanitizeBasicPhoneInput,
  validateBasicPhone,
} from '@/shared/utils/validation';

export default function PharmacyBillingPage() {
  // Search & Medicines
  const [medicines, setMedicines] = useState([]);
  const [setup, setSetup] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [dispenseError, setDispenseError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All Medicines');
  const [selectedMed, setSelectedMed] = useState(null);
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
  const [patientName, setPatientName] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [doctorName, setDoctorName] = useState('');
  const [doctorRegNo, setDoctorRegNo] = useState('');

  // Cart & Bill Sequence
  const [currentBillNo, setCurrentBillNo] = useState('Draft');
  const [cart, setCart] = useState([]);
  const [printFormat, setPrintFormat] = useState('80MM'); // '80MM' or 'A4'
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [lastGeneratedBill, setLastGeneratedBill] = useState(null);
  const [notificationMessage, setNotificationMessage] = useState('');

  // Payment
  const [tenderMethod, setTenderMethod] = useState('UPI');
  const [cashReceived, setCashReceived] = useState(0);

  // Initialize a fresh new bill
  const generateNewBill = (customBillNo) => {
    const nextSeq = customBillNo || 'Draft';
    setCurrentBillNo(nextSeq);
    setDispenseError('');
    setCart([]);
    setPatientName('');
    setPatientPhone('');
    setDoctorName('');
    setDoctorRegNo('');
    setTenderMethod('UPI');
    setCashReceived(0);
    setLastGeneratedBill(null);
    setShowPrintModal(false);
    setNotificationMessage('New bill ready');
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
    let cancelled = false;
    async function loadMedicines() {
      setLoading(true);
      setLoadError('');
      try {
        const [setupRes, itemsRes] = await Promise.all([
          posApi.getSetupStatus(),
          posApi.getCatalogueItems({ kind: 'GOODS' })
        ]);
        if (cancelled) return;
        const locationId = setupRes?.terminal?.defaultLocationId;
        const list = Array.isArray(itemsRes) ? itemsRes : [];
        const mapped = list.map((item) => {
          const variant = item.variants?.[0];
          const balances = (variant?.balances || []).filter((b) => (!locationId || b.locationId === locationId) && Number(b.onHand) > 0);
          const batches = balances
            .map((b) => ({
              batchId: b.batchId || null,
              batchNo: b.batch?.batchNo || 'No batch',
              exp: b.batch?.expiryDate ? b.batch.expiryDate.slice(0, 10) : null,
              expDays: b.batch?.expiryDate ? Math.ceil((new Date(b.batch.expiryDate).getTime() - Date.now()) / 86400000) : null,
              stockStrips: Number(b.onHand),
              mrp: Number(b.batch?.mrp ?? item.mrp ?? 0),
              rate: Number(variant?.prices?.[0]?.price ?? b.batch?.mrp ?? item.mrp ?? 0)
            }))
            .sort((x, y) => (x.exp || '9999').localeCompare(y.exp || '9999'))
            .map((b, i) => ({ ...b, fefo: i === 0 && Boolean(b.exp) }));
          return {
            id: item.id,
            item,
            name: item.name,
            category: item.category?.name || 'Uncategorised',
            composition: item.shortName || '',
            schedule: item.drugSchedule || '',
            requiresRx: Boolean(item.requiresPrescription || item.drugSchedule),
            hsn: item.hsnSac || '-',
            gstRate: Number(item.taxRate?.rate || 0),
            inclusive: Boolean(item.priceIncludesTax),
            unitPrice: getItemUnitPrice(item),
            batches
          };
        });
        setSetup(setupRes);
        setMedicines(mapped);
        setSelectedMed(mapped[0] || null);
      } catch (err) {
        if (!cancelled) setLoadError(err?.message || 'Could not load medicines from the catalogue.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadMedicines();
    return () => { cancelled = true; };
  }, []);

  const categories = ['All Medicines', ...new Set(medicines.map((m) => m.category))];

  const handleSelectMedicine = (med) => {
    setSelectedMed(med);
  };

  const handleAddBatchToCart = (batch) => {
    if (!selectedMed) return;
    const item = {
      medId: selectedMed.id,
      catalogueItem: selectedMed.item,
      name: selectedMed.name,
      batchId: batch.batchId,
      batchNo: batch.batchNo,
      exp: batch.exp || 'N/A',
      expDays: batch.expDays,
      mrp: batch.mrp,
      rate: batch.rate,
      maxQty: batch.stockStrips,
      qtyStrips: 1,
      requiresRx: selectedMed.requiresRx,
      gst: selectedMed.gstRate,
      inclusive: selectedMed.inclusive
    };
    setCart((prev) => {
      const match = prev.find((i) => i.medId === item.medId && i.batchId === item.batchId);
      if (match) {
        return prev.map((i) =>
          i.medId === item.medId && i.batchId === item.batchId
            ? { ...i, qtyStrips: Math.min(i.maxQty, i.qtyStrips + 1) }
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
            const next = Math.min(item.maxQty, item.qtyStrips + delta);
            return next > 0 ? { ...item, qtyStrips: next } : null;
          }
          return item;
        })
        .filter(Boolean)
    );
  };

  const calculateTotals = () => {
    let subtotal = 0;
    let gstAmount = 0;
    cart.forEach((item) => {
      const gross = item.rate * item.qtyStrips;
      const taxable = item.inclusive ? (gross * 100) / (100 + item.gst) : gross;
      subtotal += taxable;
      gstAmount += (taxable * item.gst) / 100;
    });
    subtotal = Math.round(subtotal * 100) / 100;
    gstAmount = Math.round(gstAmount * 100) / 100;
    return { subtotal, gstAmount, grandTotal: Math.round((subtotal + gstAmount) * 100) / 100 };
  };

  const totals = calculateTotals();
  const changeDue = Math.max(0, cashReceived - totals.grandTotal);

  const buildBill = (overrides) => ({
    rxDocNo: currentBillNo,
    date: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
    time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
    patient: patientName || 'Walk-in Patient',
    patientPhone: patientPhone || 'N/A',
    doctor: doctorName || 'Not recorded',
    doctorReg: doctorRegNo || 'N/A',
    items: [...cart],
    subtotal: totals.subtotal,
    gstAmount: totals.gstAmount,
    total: totals.grandTotal,
    method: tenderMethod,
    paymentMethod: tenderMethod,
    cashReceived: Number(cashReceived) || totals.grandTotal,
    changeDue,
    ...overrides
  });

  const handleDispense = async () => {
    if (cart.length === 0 || submitting) return;
    if (patientName.trim()) {
      const nameErr = validatePersonName(patientName, 'Patient name');
      if (nameErr) { setDispenseError(nameErr); return; }
    }
    if (patientPhone.trim()) {
      const phoneErr = validateBasicPhone(patientPhone, 'Patient phone number');
      if (phoneErr) { setDispenseError(phoneErr); return; }
    }
    if (doctorName.trim()) {
      const docErr = validatePersonName(doctorName, 'Doctor name');
      if (docErr) { setDispenseError(docErr); return; }
    }
    if (tenderMethod === 'SPLIT') {
      setDispenseError('Split payments are not supported yet. Choose UPI, Cash or Card.');
      return;
    }
    setSubmitting(true);
    setDispenseError('');
    try {
      const doc = await posApi.finalizeCatalogueSale({
        lines: cart.map((i) => ({ item: i.catalogueItem, quantity: i.qtyStrips, unitPrice: i.rate, batchId: i.batchId })),
        method: tenderMethod
      });
      const gstAmount = ['cgst', 'sgst', 'igst', 'cess'].reduce((sum, k) => sum + Number(doc[k] || 0), 0);
      const bill = buildBill({
        rxDocNo: doc.docNo,
        subtotal: Number(doc.taxableTotal),
        gstAmount,
        total: Number(doc.grandTotal)
      });
      setCurrentBillNo(doc.docNo);
      setLastGeneratedBill(bill);
      setShowPrintModal(true);
    } catch (e) {
      setDispenseError(e?.response?.data?.message || e?.message || 'Could not complete the sale.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePreviewCurrentBill = () => {
    if (cart.length === 0) return;
    setLastGeneratedBill(buildBill({ isPreview: true }));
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
      (m.hsn && m.hsn.toLowerCase().includes(searchQuery.toLowerCase()));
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
            <span>{setup?.terminal?.name || 'Pharmacy Register'}</span>
          </div>

          <div className="h-4 w-px bg-slate-200 hidden sm:block" />

          <div className="hidden lg:flex items-center gap-2 text-[11px] text-slate-500">
            <span>{setup?.business?.name || ''}</span>
            <span>•</span>
            <span>GSTIN: <strong className="text-slate-900 font-mono">{setup?.taxProfile?.gstin || 'Not registered'}</strong></span>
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
                placeholder="Search medicine by name, composition or HSN... (F2)"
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
            {categories.map((cat) => {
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
                <Sparkles className="w-3.5 h-3.5 text-teal-600" /> Quick Select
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
                    <span className="text-[11px] text-teal-700 font-mono font-extrabold">₹{item.batches[0]?.rate ?? item.unitPrice}</span>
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
              {loading && <p className="text-xs text-slate-500 px-1">Loading medicines...</p>}
              {!loading && loadError && (
                <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-3">{loadError}</p>
              )}
              {!loading && !loadError && medicines.length === 0 && (
                <div className="text-xs text-slate-600 bg-white border border-slate-200 rounded-2xl p-4">
                  <p className="font-bold text-slate-900">No medicines yet</p>
                  <p className="mt-1 text-slate-500">Add medicines to your catalogue to start billing.</p>
                  <Link to="/inventory/items/new" className="inline-block mt-2 font-bold text-teal-700 hover:text-teal-800">
                    Add items in Inventory
                  </Link>
                </div>
              )}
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
                          <span className="text-[10px] text-slate-400 font-mono">{med.category}</span>
                        </div>
                      </div>
                      {med.requiresRx && (
                        <span className="text-[9px] font-bold px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200 uppercase tracking-wide">
                          {med.schedule ? `Sched ${med.schedule}` : 'Rx'}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-600 mt-2 line-clamp-1 font-medium">{med.composition}</p>
                    <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-500 font-medium">
                      <span>HSN {med.hsn}</span>
                      <CountBadge count={med.batches.length} className="font-mono text-teal-700 font-bold bg-teal-50 px-2 py-0.5 rounded-md border border-teal-200">
                        {med.batches.length} batches in stock
                      </CountBadge>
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
                {selectedMed?.requiresRx && (
                  <div className="flex items-center gap-1 text-[10px] text-rose-700 font-bold bg-rose-50 px-2 py-1 rounded-lg border border-rose-200 shadow-2xs">
                    <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
                    <span>Rx Mandate</span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">
                <span>Available Batches</span>
                <span className="text-teal-700 font-semibold text-[10px]">Earliest expiry first</span>
              </div>

              <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
                {selectedMed && selectedMed.batches.length === 0 && (
                  <p className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-xl p-3">
                    No stock available for this medicine at this register. Receive stock in Inventory first.
                  </p>
                )}
                {selectedMed?.batches?.map((batch) => {
                  const isExpiringSoon = batch.expDays !== null && batch.expDays <= 60;
                  return (
                    <div
                      key={batch.batchId || batch.batchNo}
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
                          <span className="font-mono font-black text-slate-900 text-sm">₹{batch.rate.toFixed(2)}</span>
                          <span className="text-[10px] text-slate-400 block font-mono">MRP: ₹{batch.mrp}</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between mt-2 text-[11px]">
                        <span className="flex items-center gap-1 text-slate-500 font-medium">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          <span>Exp: {batch.exp || 'N/A'}</span>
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
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-slate-500 font-medium block mb-0.5">Patient Name</label>
                <input
                  type="text"
                  maxLength={80}
                  value={patientName}
                  onChange={(e) => setPatientName(sanitizePersonNameInput(e.target.value, 80))}
                  placeholder="Letters only"
                  className="w-full h-8 px-2.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 font-medium shadow-2xs focus:border-teal-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-500 font-medium block mb-0.5">Phone (SMS Rx)</label>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={11}
                  value={patientPhone}
                  onChange={(e) => setPatientPhone(sanitizeBasicPhoneInput(e.target.value, 11))}
                  placeholder="10-11 digits"
                  className="w-full h-8 px-2.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 font-mono shadow-2xs focus:border-teal-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-slate-500 font-medium block mb-0.5">Prescriber Doctor</label>
                <input
                  type="text"
                  maxLength={80}
                  value={doctorName}
                  onChange={(e) => setDoctorName(sanitizePersonNameInput(e.target.value, 80))}
                  placeholder="Letters only"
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
                  key={`${item.medId}-${item.batchId || item.batchNo}`}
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
                      <div className="font-extrabold text-teal-700 font-mono">₹{(item.rate * item.qtyStrips).toFixed(2)}</div>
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
              <span>GST (as per item tax rate)</span>
              <span className="font-mono text-slate-900 font-bold">₹{totals.gstAmount.toFixed(2)}</span>
            </div>
            <div className="border-t border-slate-200 pt-2 flex justify-between items-baseline font-bold">
              <span className="text-slate-900 text-sm">Grand Total</span>
              <span className="text-2xl text-teal-700 font-black font-mono">₹{totals.grandTotal.toFixed(2)}</span>
            </div>
          </div>

          {/* Payment Method & Tender Drawer */}
          <TenderMethodSelector
            tenderMethod={tenderMethod}
            setTenderMethod={setTenderMethod}
            cashReceived={cashReceived}
            setCashReceived={setCashReceived}
            changeDue={changeDue}
          />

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

          {dispenseError && (
            <p className="mb-2 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-2.5 font-medium">{dispenseError}</p>
          )}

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
              disabled={cart.length === 0 || submitting}
              className="flex-1 h-12 bg-teal-600 hover:bg-teal-700 disabled:opacity-40 text-white font-black text-sm rounded-xl flex items-center justify-center gap-2 shadow-md shadow-teal-600/30 transition-all select-none"
            >
              <Printer className="w-4 h-4" />
              <span>{submitting ? 'Processing...' : 'Dispense & Print Bill'}</span>
              <KeyHint combo="F12" />
            </button>
          </div>
        </aside>
      </div>

      {/* Modular Tax Invoice & Thermal Print Modal */}
      <PharmacyInvoicePrintModal
        isOpen={showPrintModal}
        onClose={() => setShowPrintModal(false)}
        lastGeneratedBill={lastGeneratedBill}
        printFormat={printFormat}
        setPrintFormat={setPrintFormat}
        onGenerateNewBill={generateNewBill}
        onPrintNow={handlePrintNow}
        business={{
          name: setup?.business?.name,
          address: [setup?.branch?.addressLine1, setup?.branch?.city, setup?.branch?.state, setup?.branch?.postalCode].filter(Boolean).join(', '),
          gstin: setup?.taxProfile?.gstin
        }}
      />
    </div>
  );
}
