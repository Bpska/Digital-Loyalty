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
  Tag,
  Save,
  RotateCcw,
  Plus
} from 'lucide-react';
import { kiranaSupplierService } from '../services/kiranaSupplierService';

// Validate 10-digit Indian Mobile Number (starts with 6, 7, 8, 9)
const isValidIndianMobile = (mobile) => {
  const clean = String(mobile || '').replace(/[^0-9]/g, '');
  return clean.length === 10 && /^[6-9]/.test(clean);
};

// Validate 15-character Indian GSTIN (Optional)
const isValidGSTIN = (gstin) => {
  if (!gstin) return true;
  const clean = gstin.trim().toUpperCase();
  return /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(clean);
};

const SUPPLIER_CATEGORIES = [
  'Grocery & Staples',
  'Biscuits & Snacks',
  'Dairy Products',
  'Oil & Ghee',
  'Personal Care',
  'Household Items',
  'Beverages',
  'Spices & Masala',
  'Stationery',
  'Frozen Foods',
  'General Wholesale'
];

export default function KiranaAddSupplierPage() {
  const navigate = useNavigate();

  // Form State: Strictly Name, Phone No, Business Name, Address, Category, and GST (Optional)
  const [formData, setFormData] = useState({
    name: '',
    mobileNumber: '',
    businessName: '',
    address: '',
    category: 'Grocery & Staples',
    gstin: ''
  });

  const [formErrors, setFormErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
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

    // 2. Phone / Mobile Number (Required, 10-digit Indian mobile)
    const cleanMobile = formData.mobileNumber.replace(/[^0-9]/g, '');
    if (!cleanMobile) {
      errors.mobileNumber = 'Phone / Mobile Number is required.';
    } else if (!isValidIndianMobile(cleanMobile)) {
      errors.mobileNumber = 'Enter a valid 10-digit mobile number (e.g. 98201 12345).';
    }

    // 3. Business Name (Required)
    if (!formData.businessName.trim()) {
      errors.businessName = 'Business Name is required.';
    }

    // 4. Address (Required)
    if (!formData.address.trim()) {
      errors.address = 'Address is required for deliveries.';
    }

    // 5. GSTIN (Optional)
    if (formData.gstin.trim() && !isValidGSTIN(formData.gstin)) {
      errors.gstin = 'Invalid GSTIN format. Must be 15 alphanumeric characters (e.g. 06AABCI1234F1Z8).';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Handle Save Supplier -> creates supplier and goes straight to All Suppliers page
  const handleSaveSupplier = (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSubmitting(true);
    setFormErrors({});

    try {
      const cleanMobile = formData.mobileNumber.replace(/[^0-9]/g, '');
      const cleanGstin = formData.gstin.trim().toUpperCase() || 'N/A';

      const newSupplier = kiranaSupplierService.createSupplier({
        name: formData.name.trim(),
        mobileNumber: cleanMobile,
        businessName: formData.businessName.trim(),
        address: formData.address.trim(),
        category: formData.category || 'Grocery & Staples',
        gstin: cleanGstin,
        status: 'ACTIVE'
      });

      // Redirect directly to All Suppliers page with created supplier id
      navigate(`/kirana/suppliers?created=${encodeURIComponent(newSupplier.id)}&name=${encodeURIComponent(newSupplier.name)}`);
    } catch (err) {
      setFormErrors({ submit: err.message || 'Failed to save supplier. Please check your inputs.' });
      setIsSubmitting(false);
    }
  };

  // Reset form
  const handleClear = () => {
    setFormData({
      name: '',
      mobileNumber: '',
      businessName: '',
      address: '',
      category: 'Grocery & Staples',
      gstin: ''
    });
    setFormErrors({});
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

      <div className="max-w-3xl mx-auto space-y-6">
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
              Enter supplier details to register a new vendor. Once saved, you will be redirected to All Suppliers.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              to="/kirana/suppliers"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs shadow-2xs transition-all active:scale-95"
            >
              <ArrowLeft className="w-4 h-4 text-slate-500" />
              <span>All Suppliers</span>
            </Link>
          </div>
        </div>

        {/* ── SUPPLIER REGISTRATION FORM ── */}
        <form onSubmit={handleSaveSupplier} className="space-y-6">
          {formErrors.submit && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 font-bold text-xs flex items-center gap-2">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{formErrors.submit}</span>
            </div>
          )}

          <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-xs space-y-5">
            <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
              <div>
                <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-indigo-600" />
                  <span>Supplier Information</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Fields required to add and manage this supplier.
                </p>
              </div>
              <span className="text-[11px] font-bold text-slate-400">
                <span className="text-rose-500 font-black">*</span> Required Fields
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              {/* 1. Supplier Name (Required) */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Supplier Name <span className="text-rose-600 font-black">*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Ramesh Kumar / ITC Foods Direct"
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

              {/* 2. Phone No (Required) */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Phone No <span className="text-rose-600 font-black">*</span>
                </label>
                <div className="flex">
                  <span className="inline-flex items-center px-3 rounded-l-xl border border-r-0 border-slate-200 bg-slate-50 text-slate-500 font-bold">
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

              {/* 3. Business Name (Required) */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Business Name <span className="text-rose-600 font-black">*</span>
                </label>
                <input
                  type="text"
                  value={formData.businessName}
                  onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
                  placeholder="e.g. ITC Limited / Agarwal Mandi Wholesalers"
                  className={`w-full px-3.5 py-2.5 rounded-xl border bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all ${
                    formErrors.businessName ? 'border-rose-400 bg-rose-50/30' : 'border-slate-200'
                  }`}
                />
                {formErrors.businessName && (
                  <p className="text-rose-600 mt-1 font-semibold flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    <span>{formErrors.businessName}</span>
                  </p>
                )}
              </div>

              {/* 4. Category (Required) */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Category <span className="text-rose-600 font-black">*</span>
                </label>
                <div className="relative">
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all appearance-none"
                  >
                    {SUPPLIER_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                  <Tag className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              {/* 5. Complete Address (Required) */}
              <div className="md:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">
                  Address <span className="text-rose-600 font-black">*</span>
                </label>
                <textarea
                  rows={2}
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Warehouse, shop, or mandi delivery address (plot, market, city, pin code)..."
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

              {/* 6. GST (Optional) */}
              <div className="md:col-span-2 sm:col-span-1">
                <label className="block font-bold text-slate-700 mb-1">
                  GST <span className="text-slate-400 font-normal">(Optional)</span>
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
                  If left blank, GSTIN will be saved as <strong>N/A</strong>.
                </p>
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
                onClick={handleClear}
                className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 font-bold text-xs transition-colors"
              >
                Clear
              </button>

              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs shadow-md shadow-indigo-600/20 transition-all hover:scale-105 active:scale-95 disabled:opacity-60"
              >
                <Save className="w-4 h-4 stroke-[2.5]" />
                <span>{isSubmitting ? 'Saving...' : 'Save & Go to All Suppliers'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
