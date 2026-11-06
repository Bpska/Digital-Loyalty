import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Truck,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Building2,
  Phone,
  MapPin,
  FileText,
  IndianRupee,
  Save,
  RotateCcw,
  Plus,
  Eye,
  Check,
  Sparkles
} from 'lucide-react';
import { kiranaSupplierService } from '../services/kiranaSupplierService';

// Validate 10-digit Indian Mobile Number (starts with 6, 7, 8, 9)
const isValidIndianMobile = (mobile) => {
  const clean = String(mobile || '').replace(/[^0-9]/g, '');
  return clean.length === 10 && /^[6-9]/.test(clean);
};

// Validate 15-character Indian GSTIN
const isValidGSTIN = (gstin) => {
  if (!gstin) return true;
  const clean = gstin.trim().toUpperCase();
  return /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(clean);
};

export default function KiranaAddSupplierPage() {
  const navigate = useNavigate();

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    businessName: '',
    mobileNumber: '',
    address: '',
    gstin: '',
    openingBalance: '0',
    openingBalanceType: 'PAYABLE', // 'PAYABLE' (We owe supplier) | 'ADVANCE' (Supplier owes us / advance credit)
    notes: ''
  });

  const [formErrors, setFormErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdSupplier, setCreatedSupplier] = useState(null);
  const [toastMessage, setToastMessage] = useState('');

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  // Field validation
  const validateForm = () => {
    const errors = {};

    // 1. Supplier Name (Required)
    if (!formData.name.trim()) {
      errors.name = 'Supplier Name is required.';
    }

    // 2. Mobile Number (Required, 10-digit Indian mobile)
    const cleanMobile = formData.mobileNumber.replace(/[^0-9]/g, '');
    if (!cleanMobile) {
      errors.mobileNumber = 'Mobile Number is required.';
    } else if (!isValidIndianMobile(cleanMobile)) {
      errors.mobileNumber = 'Enter a valid 10-digit Indian mobile number (e.g. 98201 12345).';
    }

    // 3. Address (Required)
    if (!formData.address.trim()) {
      errors.address = 'Address is required for purchase deliveries.';
    }

    // 4. GSTIN (Optional, validate format if entered)
    if (formData.gstin.trim() && !isValidGSTIN(formData.gstin)) {
      errors.gstin = 'Invalid GSTIN format. Must be 15 alphanumeric characters (e.g. 06AABCI1234F1Z8).';
    }

    // 5. Opening Balance (Optional, cannot be negative)
    const numBalance = Number(formData.openingBalance);
    if (isNaN(numBalance) || numBalance < 0) {
      errors.openingBalance = 'Opening balance must be zero or a positive amount.';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Handle Submit
  const handleSaveSupplier = (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSubmitting(true);
    setFormErrors({});

    try {
      const cleanMobile = formData.mobileNumber.replace(/[^0-9]/g, '');
      const cleanGstin = formData.gstin.trim().toUpperCase() || 'N/A';
      const balance = Math.max(0, Number(formData.openingBalance) || 0);

      const newSupplier = kiranaSupplierService.createSupplier({
        name: formData.name.trim(),
        businessName: formData.businessName.trim() || formData.name.trim(),
        mobileNumber: cleanMobile,
        address: formData.address.trim(),
        gstin: cleanGstin,
        openingBalance: balance,
        openingBalanceType: formData.openingBalanceType,
        notes: formData.notes.trim(),
        status: 'ACTIVE'
      });

      setCreatedSupplier(newSupplier);
      showToast(`Supplier "${newSupplier.name}" (${newSupplier.code}) registered successfully!`);
    } catch (err) {
      setFormErrors({ submit: err.message || 'Failed to save supplier. Please check your inputs.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Reset form to add another
  const handleAddAnother = () => {
    setFormData({
      name: '',
      businessName: '',
      mobileNumber: '',
      address: '',
      gstin: '',
      openingBalance: '0',
      openingBalanceType: 'PAYABLE',
      notes: ''
    });
    setFormErrors({});
    setCreatedSupplier(null);
  };

  return (
    <div className="min-h-screen bg-slate-50/70 p-4 sm:p-6 text-slate-800 pb-20 font-sans">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-2xl bg-slate-950 px-5 py-3.5 text-sm font-semibold text-white shadow-2xl border border-slate-800 animate-in fade-in slide-in-from-bottom-3">
          <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="max-w-4xl mx-auto space-y-6">
        {/* ── BREADCRUMB & PAGE HEADER ── */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
              <Link to="/kirana/suppliers" className="hover:text-indigo-600 transition-colors">
                Supplier Management
              </Link>
              <span>/</span>
              <span className="text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-200">
                Subsection 2: Add New Supplier
              </span>
            </div>

            <h1 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
              <Truck className="w-7 h-7 text-indigo-600" />
              <span>Add New Supplier</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Register a new supplier and manage their business information.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              to="/kirana/suppliers"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs shadow-2xs transition-all active:scale-95"
            >
              <ArrowLeft className="w-4 h-4 text-slate-500" />
              <span>Back to All Suppliers</span>
            </Link>

            {!createdSupplier && (
              <button
                type="button"
                onClick={handleSaveSupplier}
                disabled={isSubmitting}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs shadow-md shadow-indigo-600/20 transition-all hover:scale-105 active:scale-95 disabled:opacity-60"
              >
                <Save className="w-4 h-4 stroke-[2.5]" />
                <span>{isSubmitting ? 'Saving...' : 'Save Supplier'}</span>
              </button>
            )}
          </div>
        </div>

        {/* ── SUCCESS STATE CARD (Post-Registration) ── */}
        {createdSupplier ? (
          <div className="bg-white rounded-2xl p-6 md:p-8 border-2 border-emerald-300 shadow-md animate-in fade-in zoom-in-95">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 pb-6 border-b border-emerald-100">
              <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-700 font-black flex items-center justify-center text-2xl shrink-0 shadow-sm">
                <CheckCircle2 className="w-8 h-8 text-emerald-600" />
              </div>
              <div>
                <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-black bg-emerald-100 text-emerald-800 border border-emerald-200 uppercase tracking-wide">
                  Registration Successful
                </span>
                <h2 className="text-xl md:text-2xl font-black text-slate-900 mt-1">
                  {createdSupplier.name}
                </h2>
                <p className="text-xs text-slate-500">
                  Supplier ID: <strong className="font-mono text-slate-800">{createdSupplier.code}</strong> • Status:{' '}
                  <span className="text-emerald-700 font-bold">Active</span>
                </p>
              </div>
            </div>

            {/* Saved Supplier Details Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 py-6">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Mobile Number</span>
                <span className="font-mono font-bold text-slate-900 text-sm">
                  +91 {createdSupplier.mobileNumber}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Business Name</span>
                <span className="font-medium text-slate-800 text-xs truncate block" title={createdSupplier.businessName}>
                  {createdSupplier.businessName}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">GSTIN</span>
                <span className="font-mono font-bold text-slate-900 text-xs">
                  {createdSupplier.gstin || 'N/A'}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Opening Balance</span>
                <span className="font-black text-slate-900 text-sm">
                  ₹{Number(createdSupplier.openingBalance || 0).toLocaleString('en-IN')}{' '}
                  <span className="text-[10px] font-bold text-slate-500">
                    ({createdSupplier.openingBalanceType === 'ADVANCE' ? 'Advance Credit' : 'Payable Due'})
                  </span>
                </span>
              </div>
            </div>

            {/* Quick Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to="/kirana/suppliers"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-600/20 transition-all hover:scale-105 active:scale-95"
              >
                <Eye className="w-4 h-4" />
                <span>View in All Suppliers</span>
              </Link>

              <button
                type="button"
                onClick={handleAddAnother}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-xs transition-all active:scale-95"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
                <span>+ Add Another Supplier</span>
              </button>

              <Link
                to="/kirana/dashboard"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs transition-colors"
              >
                <span>Back to Dashboard</span>
              </Link>
            </div>
          </div>
        ) : (
          /* ── SUPPLIER REGISTRATION FORM ── */
          <form onSubmit={handleSaveSupplier} className="space-y-6">
            {formErrors.submit && (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 font-bold text-xs flex items-center gap-2">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <span>{formErrors.submit}</span>
              </div>
            )}

            {/* ── SECTION 1: SUPPLIER INFORMATION ── */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-xs space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-indigo-600" />
                  <span>1. Supplier Information</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Basic contact and business details of the wholesale vendor or distributor.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                {/* A. Supplier Name (Required) */}
                <div className="md:col-span-2 sm:col-span-1">
                  <label className="block font-bold text-slate-700 mb-1">
                    Supplier Name <span className="text-rose-600 font-black">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. ITC Foods Direct / M/s Agarwal Mandi Wholesalers"
                    className={`w-full px-3.5 py-2.5 rounded-xl border bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all ${
                      formErrors.name ? 'border-rose-400 bg-rose-50/30' : 'border-slate-200'
                    }`}
                  />
                  {formErrors.name && (
                    <p className="text-rose-600 mt-1 font-semibold flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      <span>{formErrors.name}</span>
                    </p>
                  )}
                </div>

                {/* B. Business / Company Name (Optional) */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Business / Company Name <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <input
                    type="text"
                    value={formData.businessName}
                    onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
                    placeholder="e.g. ITC Limited - FMCG & Staples Division"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                  />
                </div>

                {/* C. Mobile Number (Required, 10-digit Indian Mobile) */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Mobile Number <span className="text-rose-600 font-black">*</span>
                  </label>
                  <div className="flex">
                    <span className="inline-flex items-center px-3.5 rounded-l-xl border border-r-0 border-slate-200 bg-slate-50 text-slate-500 font-bold">
                      +91
                    </span>
                    <input
                      type="tel"
                      maxLength={10}
                      value={formData.mobileNumber}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          mobileNumber: e.target.value.replace(/[^0-9]/g, '')
                        })
                      }
                      placeholder="98201 12345"
                      className={`w-full px-3.5 py-2.5 rounded-r-xl border bg-white text-slate-800 placeholder-slate-400 font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all ${
                        formErrors.mobileNumber ? 'border-rose-400 bg-rose-50/30' : 'border-slate-200'
                      }`}
                    />
                  </div>
                  {formErrors.mobileNumber && (
                    <p className="text-rose-600 mt-1 font-semibold flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      <span>{formErrors.mobileNumber}</span>
                    </p>
                  )}
                </div>

                {/* D. Address (Required, multiline input) */}
                <div className="md:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">
                    Complete Address <span className="text-rose-600 font-black">*</span>
                  </label>
                  <textarea
                    rows={2}
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    placeholder="Enter warehouse, shop or mandi delivery address (plot, market, city, state, pin code)..."
                    className={`w-full px-3.5 py-2.5 rounded-xl border bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all ${
                      formErrors.address ? 'border-rose-400 bg-rose-50/30' : 'border-slate-200'
                    }`}
                  />
                  {formErrors.address && (
                    <p className="text-rose-600 mt-1 font-semibold flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      <span>{formErrors.address}</span>
                    </p>
                  )}
                </div>

                {/* E. GSTIN (Optional) */}
                <div className="md:col-span-2 sm:col-span-1">
                  <label className="block font-bold text-slate-700 mb-1">
                    GSTIN <span className="text-slate-400 font-normal">(Optional, 15 chars)</span>
                  </label>
                  <input
                    type="text"
                    maxLength={15}
                    value={formData.gstin}
                    onChange={(e) => setFormData({ ...formData, gstin: e.target.value.toUpperCase() })}
                    placeholder="e.g. 06AABCI1234F1Z8 (leave blank if unregistered)"
                    className={`w-full px-3.5 py-2.5 rounded-xl border bg-white text-slate-800 placeholder-slate-400 font-mono uppercase focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all ${
                      formErrors.gstin ? 'border-rose-400 bg-rose-50/30' : 'border-slate-200'
                    }`}
                  />
                  {formErrors.gstin && (
                    <p className="text-rose-600 mt-1 font-semibold flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      <span>{formErrors.gstin}</span>
                    </p>
                  )}
                  <p className="text-[10px] text-slate-400 mt-1">
                    If not provided, GSTIN will be automatically recorded as <strong>N/A</strong> in invoices and reports.
                  </p>
                </div>
              </div>
            </div>

            {/* ── SECTION 2: ACCOUNT INFORMATION ── */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-xs space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-emerald-600" />
                  <span>2. Account Information</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Opening financial ledger balance and supplier delivery notes.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                {/* F. Opening Balance & Balance Type */}
                <div className="md:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">
                    Opening Balance (₹) <span className="text-slate-400 font-normal">(Default ₹0)</span>
                  </label>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-2">
                    {/* Numerical Amount */}
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-slate-400">
                        ₹
                      </span>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={formData.openingBalance}
                        onChange={(e) => setFormData({ ...formData, openingBalance: e.target.value })}
                        placeholder="0"
                        className={`w-full pl-8 pr-3.5 py-2.5 rounded-xl border bg-white text-slate-800 font-black text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all ${
                          formErrors.openingBalance ? 'border-rose-400 bg-rose-50/30' : 'border-slate-200'
                        }`}
                      />
                    </div>

                    {/* Balance Type Selector: Payable vs Advance */}
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, openingBalanceType: 'PAYABLE' })}
                        className={`flex-1 py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                          formData.openingBalanceType === 'PAYABLE'
                            ? 'bg-rose-50 border-rose-300 text-rose-800 shadow-2xs'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <span className="block text-[11px]">To Pay (Payable)</span>
                        <span className="text-[9px] font-normal text-slate-500">We owe supplier</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, openingBalanceType: 'ADVANCE' })}
                        className={`flex-1 py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                          formData.openingBalanceType === 'ADVANCE'
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-800 shadow-2xs'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <span className="block text-[11px]">Advance Paid</span>
                        <span className="text-[9px] font-normal text-slate-500">Supplier holds credit</span>
                      </button>
                    </div>
                  </div>

                  {formErrors.openingBalance && (
                    <p className="text-rose-600 mt-1 font-semibold flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      <span>{formErrors.openingBalance}</span>
                    </p>
                  )}
                  <p className="text-[10px] text-slate-400 mt-1">
                    Opening balance reflects past financial status before using this software. It is <strong>not</strong> treated as a new purchase or new payment transaction.
                  </p>
                </div>

                {/* G. Notes (Optional multiline input) */}
                <div className="md:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">
                    Supplier Notes <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <textarea
                    rows={2}
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    placeholder="Enter delivery schedule, credit terms, sales executive contact number, or special instructions..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                  />
                </div>
              </div>
            </div>

            {/* ── FORM ACTIONS FOOTER ── */}
            <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-xs flex items-center justify-between">
              <Link
                to="/kirana/suppliers"
                className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs transition-colors"
              >
                Cancel
              </Link>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleAddAnother}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 font-bold text-xs transition-colors"
                >
                  Clear Form
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs shadow-md shadow-indigo-600/20 transition-all hover:scale-105 active:scale-95 disabled:opacity-60"
                >
                  <Save className="w-4 h-4 stroke-[2.5]" />
                  <span>{isSubmitting ? 'Saving Supplier...' : 'Save Supplier'}</span>
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

