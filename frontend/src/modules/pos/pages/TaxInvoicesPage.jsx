import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import {
  FileText,
  Building,
  CheckCircle2,
  ShieldCheck,
  Receipt,
  Printer,
  Save,
  QrCode,
  Sliders,
  Percent,
  Plus,
  Trash2,
  ExternalLink,
  Info,
  Server,
  Key,
  Eye,
  X
} from 'lucide-react';
import { KeyHint } from '@/shared/components/ui/KeyHint';

import { posApi } from '@/modules/pos/api/posApi';

export default function TaxInvoicesMasterPage() {
  const navigate = useNavigate();
  const { getActiveBranch } = useMockSessionStore();
  const activeBranch = getActiveBranch();

  // GST Registration Form State
  const [legalName, setLegalName] = useState(activeBranch?.name || 'Logisaar Business');
  const [gstin, setGstin] = useState(activeBranch?.gstin || '21AAAAA0000A1Z5');
  const [taxCategory, setTaxCategory] = useState('regular');
  const [stateCode, setStateCode] = useState('21');
  const [stateName, setStateName] = useState('Odisha');

  useEffect(() => {
    async function loadTenancy() {
      try {
        const t = await posApi.getCurrentTenancy();
        if (t?.business) {
          if (t.business.legalName || t.business.name) setLegalName(t.business.legalName || t.business.name);
          if (t.business.gstin) setGstin(t.business.gstin);
        }
      } catch (err) {
        console.warn('Could not load tenancy data:', err);
      }
    }
    loadTenancy();
  }, []);

  // Multi-Branch Numbering Series
  const [seriesList, setSeriesList] = useState([
    { id: '1', branch: 'Main Counter', prefix: 'KRP-2026-', currentSeq: 892, nextSeq: 'KRP-2026-0893', reset: 'FY' },
    { id: '2', branch: 'Sanjeevani Pharmacy', prefix: 'SAN-RX-', currentSeq: 1420, nextSeq: 'SAN-RX-1421', reset: 'FY' },
    { id: '3', branch: 'Restaurant Kitchen (KOT)', prefix: 'REST-', currentSeq: 450, nextSeq: 'REST-0451', reset: 'Daily' },
    { id: '4', branch: 'Offline Emergency Cache', prefix: 'OFF-KRP-', currentSeq: 3, nextSeq: 'OFF-KRP-0004', reset: 'Monthly' }
  ]);

  // Tax Slabs
  const [taxSlabs, setTaxSlabs] = useState([
    { rate: 0, label: '0% Nil / Exempt', hsnExamples: 'OPD Consultation, Fresh Produce', active: true },
    { rate: 5, label: '5% F&B / Standard Food', hsnExamples: 'Restaurant Dining, Takeaway Meals, Packaged Tea', active: true },
    { rate: 12, label: '12% Healthcare / Medical', hsnExamples: 'Prescription Drugs, Medical Formulations (HSN 3004)', active: true },
    { rate: 18, label: '18% Standard Services & Stays', hsnExamples: 'Hotel Room Tariff ₹1000–₹7500, General Retail', active: true },
    { rate: 28, label: '28% Luxury & Beverages', hsnExamples: 'Luxury Suites > ₹7500, Aerated Cold Drinks', active: true }
  ]);

  // E-Invoicing & NIC Portal settings
  const [enableEinvoice, setEnableEinvoice] = useState(true);
  const [enableDynamicQr, setEnableDynamicQr] = useState(true);
  const [nicApiEnvironment, setNicApiEnvironment] = useState('production');

  // Print Template Configuration
  const [printPaperSize, setPrintPaperSize] = useState('80mm'); // 80mm, 58mm, A4
  const [showLogo, setShowLogo] = useState(true);
  const [showFssai, setShowFssai] = useState(true);
  const [showDrugLic, setShowDrugLic] = useState(true);
  const [showLoyaltyQr, setShowLoyaltyQr] = useState(true);
  const [footerTerms, setFooterTerms] = useState(
    'Goods once sold cannot be returned. Please retain this invoice for HeyLane voucher rewards.'
  );

  // Sample Invoice Preview Modal
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [savedSuccessToast, setSavedSuccessToast] = useState(false);

  // Save handler
  const handleSaveSettings = () => {
    setSavedSuccessToast(true);
    setTimeout(() => setSavedSuccessToast(false), 3500);
  };

  // Keyboard shortcut Ctrl+S
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        handleSaveSettings();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div className="p-4 lg:p-6 max-w-7xl mx-auto space-y-6">
      {/* Toast Notification */}
      {savedSuccessToast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 bg-teal-900 border border-teal-500 text-teal-100 px-4 py-3 rounded-xl shadow-2xl animate-in slide-in-from-bottom duration-300">
          <CheckCircle2 className="w-5 h-5 text-teal-400 shrink-0" />
          <div>
            <div className="font-bold text-xs">Settings Synchronized Successfully</div>
            <div className="text-[11px] text-teal-200">GSTIN rules and branch invoice sequences saved to cloud.</div>
          </div>
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider bg-teal-500/10 text-teal-400 px-2 py-0.5 rounded border border-teal-500/20">
              Compliance & Fiscal Books
            </span>
            <span className="text-slate-500">•</span>
            <span className="text-[11px] text-slate-400">NIC / GSTN Certified Engine v2.8</span>
          </div>
          <h1 className="text-xl lg:text-2xl font-bold text-slate-900 dark:text-white">
            Tax Configuration & Invoice Numbering
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Manage GSTIN compliance, multi-branch invoice sequence series, thermal/A4 templates, and e-invoicing settings.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setShowPreviewModal(true)}
            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <Eye className="w-4 h-4 text-slate-500" />
            <span>Preview Sample Invoice</span>
          </button>

          <button
            onClick={handleSaveSettings}
            className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-teal-900/20 transition-all active:scale-95"
          >
            <Save className="w-4 h-4" />
            <span>Save Changes</span>
            <KeyHint combo="Ctrl+S" />
          </button>
        </div>
      </div>

      {/* Main Multi-Column Settings Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* ================= LEFT COLUMN (8 COLS): CORE CONFIGURATION ================= */}
        <div className="lg:col-span-8 space-y-6">
          {/* Section 1: GST Identification */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Building className="w-4 h-4 text-teal-500" />
                  <span>1. GST Identification & Legal Profile</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Primary statutory tax profile applied to POS terminals and fiscal ledger books.
                </p>
              </div>

              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[11px] font-bold border border-emerald-500/20">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>GSTIN Active</span>
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                  Legal Entity Trade Name
                </label>
                <input
                  type="text"
                  value={legalName}
                  onChange={(e) => setLegalName(e.target.value)}
                  className="w-full h-9 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-teal-500 font-medium"
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    GSTIN Number
                  </label>
                  <span className="text-[10px] text-teal-600 dark:text-teal-400 font-bold flex items-center gap-0.5">
                    <ShieldCheck className="w-3 h-3" /> Verified on GSTN
                  </span>
                </div>
                <input
                  type="text"
                  value={gstin}
                  onChange={(e) => setGstin(e.target.value.toUpperCase())}
                  className="w-full h-9 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono font-bold uppercase focus:outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                  Tax Registration Category
                </label>
                <select
                  value={taxCategory}
                  onChange={(e) => setTaxCategory(e.target.value)}
                  className="w-full h-9 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-teal-500"
                >
                  <option value="regular">Regular GST (Standard Input Tax Credit & E-Invoicing)</option>
                  <option value="composition">Composition Scheme (Quarterly Composite Rate, No ITC)</option>
                  <option value="sez">Special Economic Zone (SEZ Unit / Developer)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                  State of Registration (POS Default)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={stateCode}
                    onChange={(e) => setStateCode(e.target.value)}
                    className="w-14 h-9 px-2 text-center bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono font-bold"
                  />
                  <input
                    type="text"
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    className="flex-1 h-9 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-medium"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Section 2: Multi-Branch Invoice Series */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-teal-500" />
                  <span>2. Multi-Branch Invoice Series & Numbering Rules</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Sequential numbering rules preventing gaps or clashes across physical terminals and offline caches.
                </p>
              </div>

              <button
                onClick={() => {
                  const newEntry = {
                    id: String(seriesList.length + 1),
                    branch: 'New Outlet / Counter',
                    prefix: 'NEW-2026-',
                    currentSeq: 0,
                    nextSeq: 'NEW-2026-0001',
                    reset: 'FY'
                  };
                  setSeriesList([...seriesList, newEntry]);
                }}
                className="px-2.5 py-1.5 rounded-lg bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 text-xs font-semibold flex items-center gap-1 border border-teal-200 dark:border-teal-800"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Series</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 border-b border-slate-200 dark:border-slate-800 font-semibold">
                  <tr>
                    <th className="py-2.5 px-3">Branch / Channel</th>
                    <th className="py-2.5 px-3">Prefix Format</th>
                    <th className="py-2.5 px-3">Next Sequence</th>
                    <th className="py-2.5 px-3">Reset Cycle</th>
                    <th className="py-2.5 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-mono">
                  {seriesList.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 px-3 font-sans font-semibold text-slate-900 dark:text-white">
                        {s.branch}
                      </td>
                      <td className="py-2.5 px-3 font-bold text-teal-600 dark:text-teal-400">
                        {s.prefix}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300 font-bold">
                        {s.nextSeq}
                      </td>
                      <td className="py-2.5 px-3 font-sans text-slate-500">
                        {s.reset}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          onClick={() => setSeriesList(seriesList.filter((item) => item.id !== s.id))}
                          className="text-slate-400 hover:text-red-500 p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Section 3: Tax Rates & Slabs Matrix */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Percent className="w-4 h-4 text-teal-500" />
              <span>3. Tax Slabs & GST Matrix</span>
            </h3>

            <div className="space-y-2">
              {taxSlabs.map((slab) => (
                <div
                  key={slab.rate}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-10 h-10 rounded-lg bg-teal-500/10 text-teal-600 dark:text-teal-300 font-bold font-mono text-sm flex items-center justify-center border border-teal-500/20">
                      {slab.rate}%
                    </span>
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white">{slab.label}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        HSN Context: {slab.hsnExamples}
                      </div>
                    </div>
                  </div>

                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold text-[10px]">
                    Active
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Section 4: E-Invoicing & NIC Portal Setup */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Server className="w-4 h-4 text-teal-500" />
                  <span>4. E-Invoicing & NIC Portal API Gateway</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Automated IRN generation, digital signing, and QR code embossing for B2B transactions.
                </p>
              </div>

              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-teal-500/10 text-teal-600 dark:text-teal-400 font-bold">
                API Live
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">Auto IRN Generation</div>
                  <div className="text-[10px] text-slate-500">Real-time B2B invoice filing with IRP</div>
                </div>
                <input
                  type="checkbox"
                  checked={enableEinvoice}
                  onChange={(e) => setEnableEinvoice(e.target.checked)}
                  className="w-4 h-4 text-teal-600 rounded cursor-pointer"
                />
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">Dynamic UPI QR on B2C Bills</div>
                  <div className="text-[10px] text-slate-500">Compliant with NPCI / RBI mandate</div>
                </div>
                <input
                  type="checkbox"
                  checked={enableDynamicQr}
                  onChange={(e) => setEnableDynamicQr(e.target.checked)}
                  className="w-4 h-4 text-teal-600 rounded cursor-pointer"
                />
              </div>
            </div>
          </section>
        </div>

        {/* ================= RIGHT COLUMN (4 COLS): PRINT TEMPLATES ================= */}
        <aside className="lg:col-span-4 space-y-6">
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Printer className="w-4 h-4 text-teal-500" />
              <span>Thermal & Print Receipt Layout</span>
            </h3>

            {/* Paper Size Selector */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                Target Printer Paper Format
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: '80mm', label: '80mm Roll (3")' },
                  { id: '58mm', label: '58mm Roll (2")' },
                  { id: 'A4', label: 'A4 Full Page' }
                ].map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setPrintPaperSize(p.id)}
                    className={`py-2 px-1 text-center rounded-lg text-xs font-bold transition-all ${
                      printPaperSize === p.id
                        ? 'bg-teal-600 text-white shadow-sm'
                        : 'bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Template Header Toggles */}
            <div className="space-y-2.5 text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-slate-700 dark:text-slate-300 font-medium">Print Business Logo on Header</span>
                <input
                  type="checkbox"
                  checked={showLogo}
                  onChange={(e) => setShowLogo(e.target.checked)}
                  className="w-4 h-4 text-teal-600 rounded"
                />
              </label>

              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-slate-700 dark:text-slate-300 font-medium">Print FSSAI Lic Number</span>
                <input
                  type="checkbox"
                  checked={showFssai}
                  onChange={(e) => setShowFssai(e.target.checked)}
                  className="w-4 h-4 text-teal-600 rounded"
                />
              </label>

              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-slate-700 dark:text-slate-300 font-medium">Print Drug License on Rx</span>
                <input
                  type="checkbox"
                  checked={showDrugLic}
                  onChange={(e) => setShowDrugLic(e.target.checked)}
                  className="w-4 h-4 text-teal-600 rounded"
                />
              </label>

              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-slate-700 dark:text-slate-300 font-medium">Emboss HeyLane Points QR</span>
                <input
                  type="checkbox"
                  checked={showLoyaltyQr}
                  onChange={(e) => setShowLoyaltyQr(e.target.checked)}
                  className="w-4 h-4 text-teal-600 rounded"
                />
              </label>
            </div>

            {/* Receipt Footer Terms */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
              <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                Receipt Footer Terms & Disclaimer
              </label>
              <textarea
                rows={3}
                value={footerTerms}
                onChange={(e) => setFooterTerms(e.target.value)}
                className="w-full p-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:border-teal-500"
              />
            </div>

            <button
              onClick={() => setShowPreviewModal(true)}
              className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
            >
              <Eye className="w-4 h-4 text-teal-400" />
              <span>Launch Template Preview</span>
            </button>
          </section>
        </aside>
      </div>

      {/* Sample Invoice Preview Modal */}
      {showPreviewModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-2xl max-w-sm w-full p-5 shadow-2xl relative">
            <button
              onClick={() => setShowPreviewModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center pb-3 border-b border-dashed border-slate-300 dark:border-slate-700 font-mono">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white uppercase">{legalName}</h3>
              <p className="text-[10px] text-slate-500">Kalinga Residency, Marine Drive, Puri, Odisha</p>
              <p className="text-[10px] text-slate-500">GSTIN: {gstin} • State: 21</p>
              {showFssai && <p className="text-[10px] text-slate-500">FSSAI: 12022026000142</p>}
              {showDrugLic && <p className="text-[10px] text-slate-500">Drug Lic: DL-20B/3142</p>}
              <div className="mt-2 text-xs font-bold text-slate-900 dark:text-white">TAX INVOICE</div>
              <div className="text-[10px] text-slate-400">INV #KRP-2026-0892 • 12-Oct-2026 14:30</div>
            </div>

            {/* Bill Lines */}
            <div className="py-3 border-b border-dashed border-slate-300 dark:border-slate-700 font-mono text-[11px] space-y-1">
              <div className="flex justify-between text-slate-500 font-bold">
                <span>Item</span>
                <span>Qty x Rate</span>
                <span>Amount</span>
              </div>
              <div className="flex justify-between text-slate-800 dark:text-slate-200">
                <span>Paneer Butter Masala</span>
                <span>1 x 260.00</span>
                <span>260.00</span>
              </div>
              <div className="flex justify-between text-slate-800 dark:text-slate-200">
                <span>Butter Tandoori Naan</span>
                <span>3 x 50.00</span>
                <span>150.00</span>
              </div>
              <div className="flex justify-between text-slate-800 dark:text-slate-200">
                <span>Masala Chai Kulhad</span>
                <span>2 x 30.00</span>
                <span>60.00</span>
              </div>
            </div>

            {/* Totals & GST */}
            <div className="py-2.5 border-b border-dashed border-slate-300 dark:border-slate-700 font-mono text-[11px] space-y-1">
              <div className="flex justify-between text-slate-500">
                <span>Subtotal Taxable</span>
                <span>₹470.00</span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>CGST (2.5%)</span>
                <span>₹11.75</span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>SGST (2.5%)</span>
                <span>₹11.75</span>
              </div>
              <div className="flex justify-between font-bold text-sm text-slate-900 dark:text-white pt-1">
                <span>NET PAYABLE</span>
                <span>₹494.00</span>
              </div>
            </div>

            {/* QR Code and footer */}
            <div className="text-center pt-3 font-mono space-y-2">
              {showLoyaltyQr && (
                <div className="flex flex-col items-center">
                  <div className="w-20 h-20 bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg flex items-center justify-center">
                    <QrCode className="w-16 h-16 text-slate-900 dark:text-white" />
                  </div>
                  <span className="text-[9px] text-teal-600 dark:text-teal-400 font-bold mt-1">
                    Scan for 24 HeyLane Points
                  </span>
                </div>
              )}
              <p className="text-[9px] text-slate-400 leading-tight">{footerTerms}</p>
            </div>

            <button
              onClick={() => {
                window.print();
                setShowPreviewModal(false);
              }}
              className="w-full mt-4 py-2 bg-teal-600 hover:bg-teal-500 text-white font-bold rounded-lg text-xs flex items-center justify-center gap-1.5"
            >
              <Printer className="w-4 h-4" />
              <span>Print Test Receipt</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
