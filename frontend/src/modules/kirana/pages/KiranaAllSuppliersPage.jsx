import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Truck,
  Store,
  Building2,
  Phone,
  Mail,
  MapPin,
  FileText,
  Search,
  Filter,
  ArrowUpDown,
  Plus,
  Edit,
  Trash2,
  Eye,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  CreditCard,
  Receipt,
  Download,
  Printer,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  X,
  ExternalLink,
  ShieldCheck,
  ShieldAlert,
  Wallet,
  IndianRupee,
  Clock,
  Sparkles,
  ArrowRight,
  Copy,
  Check
} from 'lucide-react';
import { kiranaSupplierService } from '../services/kiranaSupplierService';

// Format Indian Rupee currency
const formatINR = (val) => {
  const num = Number(val) || 0;
  return '₹' + num.toLocaleString('en-IN');
};

// Format Indian Mobile Number (+91 XXXXX XXXXX)
const formatMobile = (mobile) => {
  if (!mobile) return 'N/A';
  const clean = String(mobile).replace(/[^0-9]/g, '');
  if (clean.length === 10) {
    return `+91 ${clean.slice(0, 5)} ${clean.slice(5)}`;
  }
  return mobile;
};

// Validate 10-digit Indian Mobile Number
const isValidIndianMobile = (mobile) => {
  const clean = String(mobile || '').replace(/[^0-9]/g, '');
  return clean.length === 10 && /^[6-9]/.test(clean);
};

// Validate 15-char Indian GSTIN
const isValidGSTIN = (gstin) => {
  if (!gstin || gstin === 'N/A') return true;
  const clean = gstin.trim().toUpperCase();
  return /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(clean);
};

// Validate Email
const isValidEmail = (email) => {
  if (!email) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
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

export default function KiranaAllSuppliersPage() {
  const navigate = useNavigate();

  // State: Suppliers & Financials
  const [suppliers, setSuppliers] = useState(() => kiranaSupplierService.getSuppliersWithFinancials());
  const [summary, setSummary] = useState(() => kiranaSupplierService.getSupplierSummary());
  const [toastMessage, setToastMessage] = useState('');
  const [copiedId, setCopiedId] = useState('');

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  // Selected supplier for view/edit/delete/payment
  const [selectedSupplier, setSelectedSupplier] = useState(null);
  const [deleteValidationResult, setDeleteValidationResult] = useState(null);

  // Search & Filter controls
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'ACTIVE' | 'INACTIVE' | 'DUE' | 'CLEARED'
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('NAME_ASC'); // 'NAME_ASC' | 'NAME_DESC' | 'PURCHASE_HIGH' | 'DUE_HIGH' | 'RECENT' | 'OLDEST'

  // Pagination controls
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Form State: Add / Edit Supplier
  const [formData, setFormData] = useState({
    name: '',
    mobileNumber: '',
    businessName: '',
    address: '',
    gstin: '',
    email: '',
    openingBalance: '',
    category: 'Grocery & Staples',
    notes: '',
    status: 'ACTIVE'
  });
  const [formErrors, setFormErrors] = useState({});

  // Payment Form State
  const [paymentForm, setPaymentForm] = useState({
    supplierId: '',
    amount: '',
    paymentMethod: 'UPI',
    transactionReference: '',
    paymentDate: new Date().toISOString().split('T')[0],
    notes: ''
  });
  const [paymentErrors, setPaymentErrors] = useState({});

  // Show Toast
  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  // Copy helper
  const handleCopy = (text, id) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedId(id);
      showToast(`Copied "${text}" to clipboard.`);
      setTimeout(() => setCopiedId(''), 2000);
    }
  };

  // Sync data from centralized service
  const refreshData = () => {
    const list = kiranaSupplierService.getSuppliersWithFinancials();
    const sum = kiranaSupplierService.getSupplierSummary();
    setSuppliers(list);
    setSummary(sum);

    // If a supplier is currently open in View modal, keep their details fresh
    if (selectedSupplier) {
      const refreshedSelected = list.find((s) => s.id === selectedSupplier.id);
      if (refreshedSelected) setSelectedSupplier(refreshedSelected);
    }
  };

  useEffect(() => {
    refreshData();

    const handleDataChanged = () => refreshData();
    window.addEventListener('storage', handleDataChanged);
    window.addEventListener('kirana_suppliers_changed', handleDataChanged);
    window.addEventListener('kirana_purchases_changed', handleDataChanged);
    window.addEventListener('kirana_supplier_payments_changed', handleDataChanged);

    return () => {
      window.removeEventListener('storage', handleDataChanged);
      window.removeEventListener('kirana_suppliers_changed', handleDataChanged);
      window.removeEventListener('kirana_purchases_changed', handleDataChanged);
      window.removeEventListener('kirana_supplier_payments_changed', handleDataChanged);
    };
  }, [selectedSupplier?.id]);

  // ── FILTERING & SORTING LOGIC ──
  const filteredSuppliers = useMemo(() => {
    return suppliers.filter((sup) => {
      // Search matching (Name, Mobile, Business, GSTIN)
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesName = (sup.name || '').toLowerCase().includes(q);
        const matchesMobile = String(sup.mobileNumber || '').includes(q);
        const matchesBusiness = (sup.businessName || '').toLowerCase().includes(q);
        const matchesGst = (sup.gstin || '').toLowerCase().includes(q);
        const matchesId = (sup.code || sup.id || '').toLowerCase().includes(q);
        if (!matchesName && !matchesMobile && !matchesBusiness && !matchesGst && !matchesId) {
          return false;
        }
      }

      // Filter by Status & Due Balance
      if (statusFilter === 'ACTIVE' && sup.status !== 'ACTIVE') return false;
      if (statusFilter === 'INACTIVE' && sup.status !== 'INACTIVE') return false;
      if (statusFilter === 'DUE' && sup.outstandingBalance <= 0) return false;
      if (statusFilter === 'CLEARED' && sup.outstandingBalance > 0) return false;

      // Filter by Category
      if (categoryFilter !== 'ALL' && sup.category !== categoryFilter) return false;

      return true;
    });
  }, [suppliers, searchQuery, statusFilter, categoryFilter]);

  const sortedSuppliers = useMemo(() => {
    const list = [...filteredSuppliers];
    switch (sortBy) {
      case 'NAME_ASC':
        return list.sort((a, b) => a.name.localeCompare(b.name));
      case 'NAME_DESC':
        return list.sort((a, b) => b.name.localeCompare(a.name));
      case 'PURCHASE_HIGH':
        return list.sort((a, b) => b.totalPurchases - a.totalPurchases);
      case 'DUE_HIGH':
        return list.sort((a, b) => b.outstandingBalance - a.outstandingBalance);
      case 'RECENT':
        return list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      case 'OLDEST':
        return list.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      default:
        return list;
    }
  }, [filteredSuppliers, sortBy]);

  // Pagination calculation
  const totalRecords = sortedSuppliers.length;
  const totalPages = Math.ceil(totalRecords / pageSize) || 1;
  const paginatedSuppliers = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return sortedSuppliers.slice(startIndex, startIndex + pageSize);
  }, [sortedSuppliers, currentPage, pageSize]);

  // Reset page when search or filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter, categoryFilter, sortBy, pageSize]);

  // ── FORM VALIDATION & SUBMISSION ──
  const validateSupplierForm = () => {
    const errors = {};
    if (!formData.name.trim()) {
      errors.name = 'Supplier Name is required.';
    }

    if (!formData.mobileNumber.trim()) {
      errors.mobileNumber = 'Mobile Number is required.';
    } else if (!isValidIndianMobile(formData.mobileNumber)) {
      errors.mobileNumber = 'Enter a valid 10-digit Indian mobile number (starting with 6-9).';
    }

    if (!formData.address.trim()) {
      errors.address = 'Address is required for delivery logistics.';
    }

    if (formData.gstin.trim() && !isValidGSTIN(formData.gstin)) {
      errors.gstin = 'Invalid GSTIN format (must be 15 alphanumeric characters).';
    }

    if (formData.email.trim() && !isValidEmail(formData.email)) {
      errors.email = 'Enter a valid email address.';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleOpenAddModal = () => {
    setFormData({
      name: '',
      mobileNumber: '',
      businessName: '',
      address: '',
      gstin: '',
      email: '',
      openingBalance: '',
      category: 'Grocery & Staples',
      notes: '',
      status: 'ACTIVE'
    });
    setFormErrors({});
    setIsAddModalOpen(true);
  };

  const handleSaveNewSupplier = (e) => {
    e.preventDefault();
    if (!validateSupplierForm()) return;

    try {
      const created = kiranaSupplierService.createSupplier(formData);
      showToast(`Supplier "${created.name}" (${created.code}) registered successfully!`);
      setIsAddModalOpen(false);
      refreshData();
    } catch (err) {
      setFormErrors({ submit: err.message || 'Failed to save supplier.' });
    }
  };

  const handleOpenEditModal = (supplier) => {
    setSelectedSupplier(supplier);
    setFormData({
      name: supplier.name || '',
      mobileNumber: supplier.mobileNumber || '',
      businessName: supplier.businessName || '',
      address: supplier.address || '',
      gstin: supplier.gstin && supplier.gstin !== 'N/A' ? supplier.gstin : '',
      email: supplier.email || '',
      openingBalance: supplier.openingBalance || 0,
      category: supplier.category || 'Grocery & Staples',
      notes: supplier.notes || '',
      status: supplier.status || 'ACTIVE'
    });
    setFormErrors({});
    setIsEditModalOpen(true);
  };

  const handleSaveEditSupplier = (e) => {
    e.preventDefault();
    if (!validateSupplierForm()) return;

    try {
      const updated = kiranaSupplierService.updateSupplier(selectedSupplier.id, formData);
      showToast(`Supplier "${updated.name}" details updated successfully!`);
      setIsEditModalOpen(false);
      refreshData();
    } catch (err) {
      setFormErrors({ submit: err.message || 'Failed to update supplier.' });
    }
  };

  // Toggle Status directly
  const handleToggleStatus = (supplier) => {
    const next = supplier.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    if (!window.confirm(`Are you sure you want to change status of "${supplier.name}" to ${next === 'ACTIVE' ? 'Active' : 'Inactive'}?`)) {
      return;
    }
    kiranaSupplierService.toggleSupplierStatus(supplier.id);
    showToast(`Supplier "${supplier.name}" is now ${next === 'ACTIVE' ? 'Active' : 'Inactive'}.`);
    refreshData();
  };

  // Open Safe Delete Modal
  const handleOpenDeleteModal = (supplier) => {
    setSelectedSupplier(supplier);
    const purchases = kiranaSupplierService.getPurchasesBySupplier(supplier.id);
    const payments = kiranaSupplierService.getPaymentsBySupplier(supplier.id);

    if (purchases.length > 0 || payments.length > 0) {
      setDeleteValidationResult({
        blocked: true,
        purchasesCount: purchases.length,
        paymentsCount: payments.length,
        message: `Supplier "${supplier.name}" has ${purchases.length} recorded purchases and ${payments.length} payment records. To safeguard historical accounting records and GST tax reports, permanent deletion is prevented.`
      });
    } else {
      setDeleteValidationResult({
        blocked: false,
        message: `Are you sure you want to permanently delete supplier "${supplier.name}"? This supplier has no linked financial transactions.`
      });
    }
    setIsDeleteModalOpen(true);
  };

  const handleConfirmDelete = () => {
    if (!selectedSupplier) return;
    const res = kiranaSupplierService.deleteSupplier(selectedSupplier.id);
    if (!res.blocked) {
      showToast(`Supplier "${selectedSupplier.name}" deleted.`);
      setIsDeleteModalOpen(false);
      refreshData();
    }
  };

  const handleDeactivateInstead = () => {
    if (!selectedSupplier) return;
    kiranaSupplierService.updateSupplier(selectedSupplier.id, { status: 'INACTIVE' });
    showToast(`Supplier "${selectedSupplier.name}" status updated to Inactive.`);
    setIsDeleteModalOpen(false);
    refreshData();
  };

  // Open View Modal
  const handleOpenViewModal = (supplier) => {
    setSelectedSupplier(supplier);
    setIsViewModalOpen(true);
  };

  // Open Payment Modal
  const handleOpenPaymentModal = (supplier) => {
    setSelectedSupplier(supplier);
    setPaymentForm({
      supplierId: supplier.id,
      amount: supplier.outstandingBalance > 0 ? String(supplier.outstandingBalance) : '',
      paymentMethod: 'UPI',
      transactionReference: '',
      paymentDate: new Date().toISOString().split('T')[0],
      notes: `Payment remittance for ${supplier.name}`
    });
    setPaymentErrors({});
    setIsPaymentModalOpen(true);
  };

  const handleSavePayment = (e) => {
    e.preventDefault();
    const amount = Number(paymentForm.amount);
    if (!amount || amount <= 0) {
      setPaymentErrors({ amount: 'Enter a valid payment amount greater than zero.' });
      return;
    }

    try {
      kiranaSupplierService.recordPayment(paymentForm);
      showToast(`Recorded payment of ${formatINR(amount)} to "${selectedSupplier?.name || 'Supplier'}"!`);
      setIsPaymentModalOpen(false);
      refreshData();
    } catch (err) {
      setPaymentErrors({ submit: err.message || 'Failed to record payment.' });
    }
  };

  // Export CSV
  const handleExportCSV = () => {
    const headers = [
      'Supplier ID',
      'Supplier Name',
      'Business Name',
      'Mobile Number',
      'Email',
      'Address',
      'GSTIN',
      'Category',
      'Status',
      'Total Purchases (INR)',
      'Total Paid (INR)',
      'Outstanding Balance (INR)',
      'Registration Date'
    ];

    const rows = sortedSuppliers.map((s) => [
      `"${s.code || s.id}"`,
      `"${s.name.replace(/"/g, '""')}"`,
      `"${(s.businessName || '').replace(/"/g, '""')}"`,
      `"${s.mobileNumber}"`,
      `"${s.email || ''}"`,
      `"${(s.address || '').replace(/"/g, '""')}"`,
      `"${s.gstin || 'N/A'}"`,
      `"${s.category || 'General'}"`,
      `"${s.status}"`,
      s.totalPurchases,
      s.totalPaid,
      s.outstandingBalance,
      `"${s.createdAt ? s.createdAt.split('T')[0] : ''}"`
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Kirana_All_Suppliers_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Exported suppliers CSV successfully.');
  };

  return (
    <div className="space-y-6 pb-16 min-h-screen bg-slate-50/70 p-4 sm:p-6 text-slate-800">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-2xl bg-slate-950 px-5 py-3.5 text-sm font-semibold text-white shadow-2xl border border-slate-800 animate-in fade-in slide-in-from-bottom-3">
          <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ── BREADCRUMB & HEADER ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
            <span>Supplier Management</span>
            <span>/</span>
            <span className="text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-200">
              Subsection 1: All Suppliers
            </span>
          </div>

          <h1 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
            <Truck className="w-7 h-7 text-indigo-600" />
            <span>All Suppliers</span>
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
              {summary.totalSuppliers} Vendors
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-2xl">
            Manage your suppliers, contact information, purchases, and outstanding payments. Centralized single source of truth connected to purchases and inventory.
          </p>
        </div>

        {/* Action Buttons Header */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={refreshData}
            title="Refresh Suppliers"
            className="p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 transition-colors shadow-2xs"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs shadow-2xs transition-all active:scale-95"
          >
            <Download className="w-4 h-4 text-slate-500" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs shadow-2xs transition-all active:scale-95"
          >
            <Printer className="w-4 h-4 text-slate-500" />
            <span>Print Sheet</span>
          </button>

          {/* Subsection 3: Purchase Records */}
          <Link
            to="/kirana/purchases"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs shadow-2xs transition-all active:scale-95"
          >
            <Receipt className="w-4 h-4 text-indigo-600" />
            <span>Purchase Records</span>
          </Link>

          {/* Subsection 4: Supplier Payments */}
          <Link
            to="/kirana/payments"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-xs shadow-2xs transition-all active:scale-95"
          >
            <CreditCard className="w-4 h-4 text-emerald-600" />
            <span>Supplier Payments</span>
          </Link>

          {/* Subsection 5: Due / Outstanding */}
          <Link
            to="/kirana/due"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs shadow-2xs transition-all active:scale-95"
          >
            <AlertTriangle className="w-4 h-4 text-rose-600" />
            <span>Due / Outstanding</span>
          </Link>

          {/* Primary Action: Add Supplier (Goes to Subsection 2: Add New Supplier) */}
          <Link
            to="/kirana/suppliers/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs shadow-md shadow-indigo-600/20 transition-all hover:scale-105 active:scale-95"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>+ Add Supplier</span>
          </Link>
        </div>
      </div>

      {/* ── 5 DYNAMIC SUMMARY CARDS (Actual records, no hardcoding) ── */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {/* Card 1: Total Suppliers */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-xs hover:border-indigo-300 transition-all">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider">
            <span>Total Suppliers</span>
            <Truck className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="mt-2 text-2xl font-black text-slate-900">
            {summary.totalSuppliers}
          </div>
          <div className="text-xs text-slate-500 mt-1 flex items-center justify-between">
            <span>Registered Vendors</span>
            <span className="font-semibold text-indigo-600">Master</span>
          </div>
        </div>

        {/* Card 2: Active Suppliers */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-xs hover:border-emerald-300 transition-all">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider">
            <span>Active Suppliers</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-black text-emerald-600">
            {summary.activeSuppliers}
          </div>
          <div className="text-xs text-slate-500 mt-1 flex items-center justify-between">
            <span>Eligible for Orders</span>
            {summary.inactiveSuppliers > 0 && (
              <span className="text-[11px] font-bold text-slate-400">
                {summary.inactiveSuppliers} Inactive
              </span>
            )}
          </div>
        </div>

        {/* Card 3: Total Purchase Value */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-xs hover:border-blue-300 transition-all">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider">
            <span>Total Purchases</span>
            <Receipt className="w-4 h-4 text-blue-600" />
          </div>
          <div className="mt-2 text-2xl font-black text-blue-600">
            {formatINR(summary.totalPurchaseValue)}
          </div>
          <div className="text-xs text-slate-500 mt-1 flex items-center justify-between">
            <span>Gross Invoiced Value</span>
            <span className="text-blue-700 font-semibold">PO Total</span>
          </div>
        </div>

        {/* Card 4: Total Paid */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-xs hover:border-emerald-300 transition-all">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider">
            <span>Total Paid</span>
            <CreditCard className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-black text-emerald-600">
            {formatINR(summary.totalPaid)}
          </div>
          <div className="text-xs text-slate-500 mt-1 flex items-center justify-between">
            <span>Settled Payments</span>
            <span className="font-semibold text-emerald-700">Bank & Cash</span>
          </div>
        </div>

        {/* Card 5: Outstanding Balance */}
        <div className="bg-white rounded-2xl p-4 border border-rose-200/90 shadow-xs hover:border-rose-400 transition-all bg-gradient-to-br from-rose-50/20 to-white col-span-2 md:col-span-1">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider">
            <span>Outstanding Balance</span>
            <AlertTriangle className="w-4 h-4 text-rose-600" />
          </div>
          <div className="mt-2 text-2xl font-black text-rose-600">
            {formatINR(summary.totalOutstandingBalance)}
          </div>
          <div className="text-xs text-slate-500 mt-1 flex items-center justify-between">
            <span>{summary.suppliersWithBalanceCount} Vendors Due</span>
            <span className="font-semibold text-rose-700">Payables</span>
          </div>
        </div>
      </div>

      {/* ── SEARCH, FILTERS & CONTROLS BAR ── */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-xs space-y-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[280px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by supplier name, mobile, business, GSTIN, or ID..."
              className="w-full pl-10 pr-9 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Filter Pills & Sorting */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Category Filter */}
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="ALL">All Categories ({summary.totalSuppliers})</option>
              {SUPPLIER_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            {/* Sorting Dropdown */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="NAME_ASC">Supplier Name (A–Z)</option>
              <option value="NAME_DESC">Supplier Name (Z–A)</option>
              <option value="PURCHASE_HIGH">Highest Purchase Value</option>
              <option value="DUE_HIGH">Highest Outstanding Balance</option>
              <option value="RECENT">Recently Added</option>
              <option value="OLDEST">Oldest Added</option>
            </select>

            {/* Page Size */}
            <select
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
              className="px-2.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 focus:outline-none"
            >
              <option value={10}>10 / page</option>
              <option value={25}>25 / page</option>
              <option value={50}>50 / page</option>
              <option value={100}>100 / page</option>
            </select>
          </div>
        </div>

        {/* Secondary Filter Tabs */}
        <div className="flex items-center gap-1.5 flex-wrap pt-2 border-t border-slate-100">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1">
            Status Filter:
          </span>

          <button
            type="button"
            onClick={() => setStatusFilter('ALL')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
              statusFilter === 'ALL'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All Suppliers ({suppliers.length})
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter('ACTIVE')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
              statusFilter === 'ACTIVE'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-slate-100 text-emerald-700 hover:bg-emerald-50'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Active ({summary.activeSuppliers})</span>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter('INACTIVE')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
              statusFilter === 'INACTIVE'
                ? 'bg-slate-700 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <XCircle className="w-3.5 h-3.5" />
            <span>Inactive ({summary.inactiveSuppliers})</span>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter('DUE')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
              statusFilter === 'DUE'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'bg-slate-100 text-rose-700 hover:bg-rose-50'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Has Outstanding Due ({summary.suppliersWithBalanceCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter('CLEARED')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
              statusFilter === 'CLEARED'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Zero Balance / Cleared ({suppliers.length - summary.suppliersWithBalanceCount})
          </button>
        </div>
      </div>

      {/* ── 11-COLUMN SUPPLIER LIST TABLE ── */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100/80 border-b border-slate-200 text-slate-600 font-extrabold uppercase tracking-wider text-[11px] whitespace-nowrap">
                <th className="py-3.5 px-4 w-12"># / ID</th>
                <th className="py-3.5 px-4 min-w-[200px]">Supplier Name</th>
                <th className="py-3.5 px-4 min-w-[130px]">Mobile Number</th>
                <th className="py-3.5 px-4 min-w-[180px]">Business Name</th>
                <th className="py-3.5 px-4 min-w-[220px]">Address</th>
                <th className="py-3.5 px-4 min-w-[150px]">GSTIN</th>
                <th className="py-3.5 px-4 text-right min-w-[120px]">Total Purchases</th>
                <th className="py-3.5 px-4 text-right min-w-[120px]">Total Paid</th>
                <th className="py-3.5 px-4 text-right min-w-[140px]">Outstanding Balance</th>
                <th className="py-3.5 px-4 text-center min-w-[100px]">Status</th>
                <th className="py-3.5 px-4 text-center min-w-[140px]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedSuppliers.length > 0 ? (
                paginatedSuppliers.map((supplier, idx) => {
                  const hasDue = supplier.outstandingBalance > 0;
                  const rowNumber = (currentPage - 1) * pageSize + idx + 1;

                  return (
                    <tr
                      key={supplier.id}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        supplier.status === 'INACTIVE' ? 'opacity-70 bg-slate-50/40' : ''
                      }`}
                    >
                      {/* 1. Supplier ID */}
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-600">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] text-slate-400 font-normal">#{rowNumber}</span>
                          <span
                            onClick={() => handleCopy(supplier.code || supplier.id, supplier.id)}
                            className="cursor-pointer hover:text-indigo-600 hover:underline"
                            title="Click to copy supplier ID"
                          >
                            {supplier.code || supplier.id}
                          </span>
                          {copiedId === supplier.id ? (
                            <Check className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <Copy
                              onClick={() => handleCopy(supplier.code || supplier.id, supplier.id)}
                              className="w-3 h-3 text-slate-300 hover:text-slate-600 cursor-pointer"
                            />
                          )}
                        </div>
                      </td>

                      {/* 2. Supplier Name */}
                      <td className="py-3.5 px-4 font-semibold text-slate-900">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 font-extrabold flex items-center justify-center shrink-0 text-xs">
                            {supplier.name.charAt(0)}
                          </div>
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => handleOpenViewModal(supplier)}
                              className="font-bold text-slate-900 hover:text-indigo-600 transition-colors text-left truncate block max-w-[200px]"
                            >
                              {supplier.name}
                            </button>
                            <span className="text-[10px] font-normal text-slate-400 block truncate max-w-[190px]">
                              {supplier.email || supplier.category}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* 3. Mobile Number */}
                      <td className="py-3.5 px-4 font-mono text-slate-700 whitespace-nowrap">
                        <a
                          href={`tel:${supplier.mobileNumber}`}
                          className="hover:text-indigo-600 hover:underline inline-flex items-center gap-1"
                        >
                          <Phone className="w-3 h-3 text-slate-400" />
                          <span>{formatMobile(supplier.mobileNumber)}</span>
                        </a>
                      </td>

                      {/* 4. Business Name */}
                      <td className="py-3.5 px-4 text-slate-700 font-medium">
                        <div className="truncate max-w-[180px]" title={supplier.businessName}>
                          {supplier.businessName || supplier.name}
                        </div>
                      </td>

                      {/* 5. Address */}
                      <td className="py-3.5 px-4 text-slate-600">
                        <div
                          className="truncate max-w-[220px] cursor-pointer hover:text-slate-900"
                          title={supplier.address}
                          onClick={() => handleOpenViewModal(supplier)}
                        >
                          {supplier.address}
                        </div>
                      </td>

                      {/* 6. GSTIN */}
                      <td className="py-3.5 px-4 font-mono text-[11px] whitespace-nowrap">
                        {supplier.gstin && supplier.gstin !== 'N/A' ? (
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200 font-bold">
                            {supplier.gstin}
                          </span>
                        ) : (
                          <span className="text-slate-400 italic">N/A</span>
                        )}
                      </td>

                      {/* 7. Total Purchases */}
                      <td className="py-3.5 px-4 text-right font-black text-slate-900 whitespace-nowrap">
                        <div>{formatINR(supplier.totalPurchases)}</div>
                        <div className="text-[10px] font-normal text-slate-400">
                          {supplier.purchaseCount || 0} Invoices
                        </div>
                      </td>

                      {/* 8. Total Paid */}
                      <td className="py-3.5 px-4 text-right font-bold text-emerald-700 whitespace-nowrap">
                        <div>{formatINR(supplier.totalPaid)}</div>
                        <div className="text-[10px] font-normal text-slate-400">
                          {supplier.paymentCount || 0} Payments
                        </div>
                      </td>

                      {/* 9. Outstanding Balance */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div
                          className={`font-black text-xs ${
                            hasDue ? 'text-rose-600' : 'text-emerald-700'
                          }`}
                        >
                          {formatINR(supplier.outstandingBalance)}
                        </div>
                        {hasDue ? (
                          <span className="inline-block px-1.5 py-0.2 rounded-full text-[9px] font-extrabold bg-rose-100 text-rose-800 border border-rose-200">
                            Balance Due
                          </span>
                        ) : (
                          <span className="inline-block px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                            Cleared
                          </span>
                        )}
                      </td>

                      {/* 10. Status */}
                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(supplier)}
                          title="Click to toggle Active/Inactive"
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold transition-all ${
                            supplier.status === 'ACTIVE'
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200 hover:bg-emerald-200'
                              : 'bg-slate-200 text-slate-700 border border-slate-300 hover:bg-slate-300'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              supplier.status === 'ACTIVE' ? 'bg-emerald-600' : 'bg-slate-500'
                            }`}
                          />
                          <span>{supplier.status === 'ACTIVE' ? 'Active' : 'Inactive'}</span>
                        </button>
                      </td>

                      {/* 11. Actions */}
                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1.5">
                          {/* View */}
                          <button
                            type="button"
                            onClick={() => handleOpenViewModal(supplier)}
                            title="View Supplier Profile & Financials"
                            className="p-1.5 rounded-lg border border-slate-200 hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-300 text-slate-600 transition-all"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          {/* Record Payment */}
                          {hasDue && (
                            <button
                              type="button"
                              onClick={() => handleOpenPaymentModal(supplier)}
                              title="Record Supplier Payment"
                              className="p-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 transition-all"
                            >
                              <CreditCard className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {/* Edit */}
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(supplier)}
                            title="Edit Supplier Details"
                            className="p-1.5 rounded-lg border border-slate-200 hover:bg-amber-50 hover:text-amber-700 hover:border-amber-300 text-slate-600 transition-all"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>

                          {/* Delete */}
                          <button
                            type="button"
                            onClick={() => handleOpenDeleteModal(supplier)}
                            title="Delete or Deactivate Supplier"
                            className="p-1.5 rounded-lg border border-slate-200 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-300 text-slate-500 transition-all"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={11} className="py-12 text-center text-slate-500">
                    <Truck className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                    <p className="text-base font-bold text-slate-700">No Suppliers Found</p>
                    <p className="text-xs text-slate-400 mt-1">
                      {searchQuery || statusFilter !== 'ALL' || categoryFilter !== 'ALL'
                        ? 'Try adjusting your search query or filters.'
                        : 'Get started by adding your first FMCG distributor or wholesaler.'}
                    </p>
                    <button
                      type="button"
                      onClick={handleOpenAddModal}
                      className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700 shadow-xs"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add New Supplier</span>
                    </button>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* ── PAGINATION CONTROLS ── */}
        <div className="p-4 bg-slate-50/80 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600">
          <div>
            Showing{' '}
            <strong className="text-slate-900">
              {totalRecords > 0 ? (currentPage - 1) * pageSize + 1 : 0}
            </strong>{' '}
            to{' '}
            <strong className="text-slate-900">
              {Math.min(currentPage * pageSize, totalRecords)}
            </strong>{' '}
            of <strong className="text-slate-900">{totalRecords}</strong> suppliers
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none transition-colors"
            >
              Previous
            </button>

            <span className="px-3 py-1.5 font-bold text-slate-700">
              Page {currentPage} of {totalPages}
            </span>

            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none transition-colors"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────── */}
      {/* ── MODAL 1: ADD SUPPLIER FORM ── */}
      {/* ────────────────────────────────────────────────────────── */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-5 border-b border-slate-200 bg-slate-50/80 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                  <Plus className="w-5 h-5 text-indigo-600" />
                  <span>Register New Supplier</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Enter distributor information, mobile number, address, and GSTIN details.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveNewSupplier} className="p-6 overflow-y-auto space-y-4 text-xs">
              {formErrors.submit && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-semibold">
                  {formErrors.submit}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* 1. Supplier Name * */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Supplier Name <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. ITC Foods Direct"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                  {formErrors.name && <p className="text-rose-600 mt-1 font-semibold">{formErrors.name}</p>}
                </div>

                {/* 2. Mobile Number * */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Mobile Number <span className="text-rose-600">*</span>
                  </label>
                  <div className="flex">
                    <span className="inline-flex items-center px-3 rounded-l-xl border border-r-0 border-slate-200 bg-slate-50 text-slate-500 font-bold">
                      +91
                    </span>
                    <input
                      type="tel"
                      maxLength={10}
                      value={formData.mobileNumber}
                      onChange={(e) => setFormData({ ...formData, mobileNumber: e.target.value.replace(/[^0-9]/g, '') })}
                      placeholder="98201 12345"
                      className="w-full px-3.5 py-2.5 rounded-r-xl border border-slate-200 bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-mono"
                    />
                  </div>
                  {formErrors.mobileNumber && (
                    <p className="text-rose-600 mt-1 font-semibold">{formErrors.mobileNumber}</p>
                  )}
                </div>

                {/* 3. Business / Trade Name */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Business / Firm Name <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <input
                    type="text"
                    value={formData.businessName}
                    onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
                    placeholder="e.g. ITC Limited FMCG Division"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>

                {/* 4. GSTIN */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    GSTIN <span className="text-slate-400 font-normal">(Optional, 15 chars)</span>
                  </label>
                  <input
                    type="text"
                    maxLength={15}
                    value={formData.gstin}
                    onChange={(e) => setFormData({ ...formData, gstin: e.target.value.toUpperCase() })}
                    placeholder="e.g. 06AABCI1234F1Z8"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-mono uppercase"
                  />
                  {formErrors.gstin && <p className="text-rose-600 mt-1 font-semibold">{formErrors.gstin}</p>}
                </div>

                {/* 5. Email */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Email Address <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="orders@itcfoods.in"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                  {formErrors.email && <p className="text-rose-600 mt-1 font-semibold">{formErrors.email}</p>}
                </div>

                {/* 6. Opening Balance */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Opening Balance (₹) <span className="text-slate-400 font-normal">(Initial payable)</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={formData.openingBalance}
                    onChange={(e) => setFormData({ ...formData, openingBalance: e.target.value })}
                    placeholder="0"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>

                {/* 7. Category */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Primary Category <span className="text-rose-600">*</span>
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  >
                    {SUPPLIER_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 8. Status */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Supplier Status <span className="text-rose-600">*</span>
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  >
                    <option value="ACTIVE">Active (Available for Purchase Orders)</option>
                    <option value="INACTIVE">Inactive (Temporarily on hold)</option>
                  </select>
                </div>
              </div>

              {/* 9. Address * */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Full Warehouse / Billing Address <span className="text-rose-600">*</span>
                </label>
                <textarea
                  rows={2}
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Plot number, industrial area, road, city, state, pin code..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
                {formErrors.address && <p className="text-rose-600 mt-1 font-semibold">{formErrors.address}</p>}
              </div>

              {/* 10. Notes */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Supplier Notes <span className="text-slate-400 font-normal">(Payment terms, delivery days)</span>
                </label>
                <textarea
                  rows={2}
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="e.g. Tuesday morning deliveries. Payment term: 15-day credit."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold shadow-md shadow-indigo-600/20 transition-all active:scale-95"
                >
                  Save Supplier
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────── */}
      {/* ── MODAL 2: EDIT SUPPLIER FORM ── */}
      {/* ────────────────────────────────────────────────────────── */}
      {isEditModalOpen && selectedSupplier && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-5 border-b border-slate-200 bg-slate-50/80 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                  <Edit className="w-5 h-5 text-amber-600" />
                  <span>Edit Supplier: {selectedSupplier.name}</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Supplier ID: <span className="font-mono font-bold text-slate-700">{selectedSupplier.code || selectedSupplier.id}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditSupplier} className="p-6 overflow-y-auto space-y-4 text-xs">
              {formErrors.submit && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-semibold">
                  {formErrors.submit}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* 1. Supplier Name */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Supplier Name <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                  {formErrors.name && <p className="text-rose-600 mt-1 font-semibold">{formErrors.name}</p>}
                </div>

                {/* 2. Mobile Number */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Mobile Number <span className="text-rose-600">*</span>
                  </label>
                  <div className="flex">
                    <span className="inline-flex items-center px-3 rounded-l-xl border border-r-0 border-slate-200 bg-slate-50 text-slate-500 font-bold">
                      +91
                    </span>
                    <input
                      type="tel"
                      maxLength={10}
                      value={formData.mobileNumber}
                      onChange={(e) => setFormData({ ...formData, mobileNumber: e.target.value.replace(/[^0-9]/g, '') })}
                      className="w-full px-3.5 py-2.5 rounded-r-xl border border-slate-200 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-mono"
                    />
                  </div>
                  {formErrors.mobileNumber && (
                    <p className="text-rose-600 mt-1 font-semibold">{formErrors.mobileNumber}</p>
                  )}
                </div>

                {/* 3. Business Name */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Business Name</label>
                  <input
                    type="text"
                    value={formData.businessName}
                    onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>

                {/* 4. GSTIN */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">GSTIN</label>
                  <input
                    type="text"
                    maxLength={15}
                    value={formData.gstin}
                    onChange={(e) => setFormData({ ...formData, gstin: e.target.value.toUpperCase() })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 font-mono uppercase focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                  {formErrors.gstin && <p className="text-rose-600 mt-1 font-semibold">{formErrors.gstin}</p>}
                </div>

                {/* 5. Email */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Email Address</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>

                {/* 6. Status */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  >
                    <option value="ACTIVE">Active</option>
                    <option value="INACTIVE">Inactive</option>
                  </select>
                </div>
              </div>

              {/* 7. Address */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Full Warehouse / Delivery Address <span className="text-rose-600">*</span>
                </label>
                <textarea
                  rows={2}
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
                {formErrors.address && <p className="text-rose-600 mt-1 font-semibold">{formErrors.address}</p>}
              </div>

              {/* 8. Notes */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">Supplier Notes</label>
                <textarea
                  rows={2}
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold shadow-md shadow-amber-500/20 transition-all active:scale-95"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────── */}
      {/* ── MODAL 3: VIEW SUPPLIER DETAILS & LEDGER ── */}
      {/* ────────────────────────────────────────────────────────── */}
      {isViewModalOpen && selectedSupplier && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-200 bg-slate-50/80 flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white font-black flex items-center justify-center text-xl shadow-md shadow-indigo-600/20 shrink-0">
                  {selectedSupplier.name.charAt(0)}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-xl font-black text-slate-900">{selectedSupplier.name}</h3>
                    <span
                      className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border ${
                        selectedSupplier.status === 'ACTIVE'
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                          : 'bg-slate-200 text-slate-700 border-slate-300'
                      }`}
                    >
                      {selectedSupplier.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {selectedSupplier.businessName} • Code: <strong className="font-mono text-slate-700">{selectedSupplier.code || selectedSupplier.id}</strong>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsViewModalOpen(false);
                    handleOpenEditModal(selectedSupplier);
                  }}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-xs flex items-center gap-1.5 transition-colors"
                >
                  <Edit className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleOpenPaymentModal(selectedSupplier)}
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all"
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>+ Record Payment</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsViewModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-6 text-xs">
              {/* Financial Summary 4-Box Matrix */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-xl bg-blue-50/60 border border-blue-200">
                  <div className="text-[10px] font-bold uppercase text-blue-700 tracking-wider">Total Purchases</div>
                  <div className="text-lg font-black text-blue-800 mt-1">{formatINR(selectedSupplier.totalPurchases)}</div>
                  <div className="text-[10px] text-blue-600 mt-0.5">{selectedSupplier.purchaseCount || 0} Invoices</div>
                </div>

                <div className="p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-200">
                  <div className="text-[10px] font-bold uppercase text-emerald-700 tracking-wider">Total Paid</div>
                  <div className="text-lg font-black text-emerald-800 mt-1">{formatINR(selectedSupplier.totalPaid)}</div>
                  <div className="text-[10px] text-emerald-600 mt-0.5">{selectedSupplier.paymentCount || 0} Payments</div>
                </div>

                <div className="p-3.5 rounded-xl bg-rose-50/60 border border-rose-200">
                  <div className="text-[10px] font-bold uppercase text-rose-700 tracking-wider">Outstanding Balance</div>
                  <div className="text-lg font-black text-rose-700 mt-1">{formatINR(selectedSupplier.outstandingBalance)}</div>
                  <div className="text-[10px] text-rose-600 mt-0.5">
                    {selectedSupplier.outstandingBalance > 0 ? 'Payable Due' : 'All Settled'}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-100/80 border border-slate-200">
                  <div className="text-[10px] font-bold uppercase text-slate-600 tracking-wider">Opening Balance</div>
                  <div className="text-lg font-black text-slate-800 mt-1">{formatINR(selectedSupplier.openingBalance)}</div>
                  <div className="text-[10px] text-slate-500 mt-0.5">Initial Ledger</div>
                </div>
              </div>

              {/* Contact Information & Metadata */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div className="space-y-2">
                  <div className="flex items-start gap-2">
                    <Phone className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    <div>
                      <span className="text-slate-400 block text-[10px]">Mobile Number</span>
                      <span className="font-bold text-slate-900 font-mono text-sm">{formatMobile(selectedSupplier.mobileNumber)}</span>
                    </div>
                  </div>

                  <div className="flex items-start gap-2">
                    <Mail className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    <div>
                      <span className="text-slate-400 block text-[10px]">Email Address</span>
                      <span className="font-medium text-slate-800">{selectedSupplier.email || 'N/A'}</span>
                    </div>
                  </div>

                  <div className="flex items-start gap-2">
                    <Building2 className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    <div>
                      <span className="text-slate-400 block text-[10px]">GSTIN</span>
                      <span className="font-mono font-bold text-slate-900">{selectedSupplier.gstin || 'N/A'}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    <div>
                      <span className="text-slate-400 block text-[10px]">Delivery / Billing Address</span>
                      <span className="text-slate-800 font-medium leading-relaxed">{selectedSupplier.address}</span>
                    </div>
                  </div>

                  <div className="flex items-start gap-2">
                    <Clock className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    <div>
                      <span className="text-slate-400 block text-[10px]">Registered On</span>
                      <span className="text-slate-700">
                        {selectedSupplier.createdAt ? new Date(selectedSupplier.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'N/A'}
                      </span>
                    </div>
                  </div>

                  {selectedSupplier.notes && (
                    <div className="text-[11px] text-slate-600 bg-white p-2 rounded-lg border border-slate-200">
                      <strong>Notes:</strong> {selectedSupplier.notes}
                    </div>
                  )}
                </div>
              </div>

              {/* Purchase History Table */}
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <h4 className="font-black text-slate-900 text-sm flex items-center gap-2">
                    <Receipt className="w-4 h-4 text-indigo-600" />
                    <span>Purchase History ({kiranaSupplierService.getPurchasesBySupplier(selectedSupplier.id).length} Records)</span>
                  </h4>
                  <Link
                    to="/kirana/purchases"
                    className="text-xs font-bold text-indigo-600 hover:text-indigo-800 hover:underline flex items-center gap-1"
                  >
                    <span>View All Purchase Records</span>
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>

                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs divide-y divide-slate-200">
                    <thead className="bg-slate-100/90 text-slate-600 text-[10px] font-extrabold uppercase">
                      <tr>
                        <th className="py-2.5 px-3">Invoice No</th>
                        <th className="py-2.5 px-3">Date</th>
                        <th className="py-2.5 px-3">Products / Items</th>
                        <th className="py-2.5 px-3 text-right">Amount</th>
                        <th className="py-2.5 px-3 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {kiranaSupplierService.getPurchasesBySupplier(selectedSupplier.id).length > 0 ? (
                        kiranaSupplierService.getPurchasesBySupplier(selectedSupplier.id).map((p) => (
                          <tr key={p.id} className="hover:bg-slate-50">
                            <td className="py-2 px-3 font-mono font-bold text-indigo-700">{p.invoiceNumber}</td>
                            <td className="py-2 px-3 text-slate-600">{p.purchaseDate}</td>
                            <td className="py-2 px-3 text-slate-800">{p.itemsDescription}</td>
                            <td className="py-2 px-3 text-right font-black text-slate-900">{formatINR(p.totalAmount)}</td>
                            <td className="py-2 px-3 text-center">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                                  p.paymentStatus === 'PAID'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : p.paymentStatus === 'PARTIAL'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-rose-100 text-rose-800'
                                }`}
                              >
                                {p.paymentStatus}
                              </span>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={5} className="py-4 text-center text-slate-400">
                            No purchases recorded yet for this supplier.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Payment History Table */}
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <h4 className="font-black text-slate-900 text-sm flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-emerald-600" />
                    <span>Payment History ({kiranaSupplierService.getPaymentsBySupplier(selectedSupplier.id).length} Records)</span>
                  </h4>
                  <Link
                    to="/kirana/payments"
                    className="text-xs font-bold text-emerald-600 hover:text-emerald-800 hover:underline flex items-center gap-1"
                  >
                    <span>View All Payments</span>
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>

                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs divide-y divide-slate-200">
                    <thead className="bg-slate-100/90 text-slate-600 text-[10px] font-extrabold uppercase">
                      <tr>
                        <th className="py-2.5 px-3">Date</th>
                        <th className="py-2.5 px-3">Mode</th>
                        <th className="py-2.5 px-3">Reference</th>
                        <th className="py-2.5 px-3 text-right">Amount Paid</th>
                        <th className="py-2.5 px-3">Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {kiranaSupplierService.getPaymentsBySupplier(selectedSupplier.id).length > 0 ? (
                        kiranaSupplierService.getPaymentsBySupplier(selectedSupplier.id).map((py) => (
                          <tr key={py.id} className="hover:bg-slate-50">
                            <td className="py-2 px-3 text-slate-600">{py.paymentDate}</td>
                            <td className="py-2 px-3 font-semibold text-slate-700">{py.paymentMethod}</td>
                            <td className="py-2 px-3 font-mono text-slate-600">{py.transactionReference}</td>
                            <td className="py-2 px-3 text-right font-black text-emerald-700">{formatINR(py.amount)}</td>
                            <td className="py-2 px-3 text-slate-500">{py.notes || '-'}</td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={5} className="py-4 text-center text-slate-400">
                            No payments recorded yet for this supplier.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
              <div className="text-slate-500 text-xs">
                {selectedSupplier.lastPurchaseDate && (
                  <span>Last Purchase: <strong>{selectedSupplier.lastPurchaseDate}</strong> • </span>
                )}
                {selectedSupplier.lastPaymentDate && (
                  <span>Last Payment: <strong>{selectedSupplier.lastPaymentDate}</strong></span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setIsViewModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white font-bold text-xs hover:bg-slate-800 transition-colors"
              >
                Close Profile
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────── */}
      {/* ── MODAL 4: RECORD PAYMENT MODAL ── */}
      {/* ────────────────────────────────────────────────────────── */}
      {isPaymentModalOpen && selectedSupplier && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-5 border-b border-slate-200 bg-slate-50/80 flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-emerald-600" />
                  <span>Record Payment: {selectedSupplier.name}</span>
                </h3>
                <p className="text-xs text-rose-600 font-bold mt-0.5">
                  Current Due: {formatINR(selectedSupplier.outstandingBalance)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsPaymentModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePayment} className="p-5 space-y-3.5 text-xs">
              {paymentErrors.submit && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-semibold">
                  {paymentErrors.submit}
                </div>
              )}

              {/* Amount to Pay */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Payment Amount (₹) <span className="text-rose-600">*</span>
                </label>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  value={paymentForm.amount}
                  onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
                  placeholder="e.g. 5000"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 font-black text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
                {paymentErrors.amount && <p className="text-rose-600 mt-1 font-semibold">{paymentErrors.amount}</p>}
              </div>

              {/* Payment Method */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">Payment Method</label>
                <select
                  value={paymentForm.paymentMethod}
                  onChange={(e) => setPaymentForm({ ...paymentForm, paymentMethod: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 font-semibold focus:outline-none"
                >
                  <option value="UPI">UPI (Google Pay, PhonePe, Paytm QR)</option>
                  <option value="NEFT">NEFT / RTGS / IMPS Net Banking</option>
                  <option value="CASH">Cash Drawer Counter Payment</option>
                  <option value="CHEQUE">Bank Cheque / Draft</option>
                </select>
              </div>

              {/* Transaction Reference */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Reference / UTR / Cheque Number <span className="text-slate-400 font-normal">(Optional)</span>
                </label>
                <input
                  type="text"
                  value={paymentForm.transactionReference}
                  onChange={(e) => setPaymentForm({ ...paymentForm, transactionReference: e.target.value })}
                  placeholder="e.g. UTR-9821872190 or CHQ-001290"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 font-mono focus:outline-none"
                />
              </div>

              {/* Payment Date */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">Payment Date</label>
                <input
                  type="date"
                  value={paymentForm.paymentDate}
                  onChange={(e) => setPaymentForm({ ...paymentForm, paymentDate: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 font-semibold focus:outline-none"
                />
              </div>

              {/* Notes */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">Payment Notes</label>
                <input
                  type="text"
                  value={paymentForm.notes}
                  onChange={(e) => setPaymentForm({ ...paymentForm, notes: e.target.value })}
                  placeholder="Remarks or invoice reference"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 focus:outline-none"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsPaymentModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-bold hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold shadow-md shadow-emerald-600/20 transition-all active:scale-95"
                >
                  Confirm & Save Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────── */}
      {/* ── MODAL 5: SAFE DELETE & AUDIT VALIDATION MODAL ── */}
      {/* ────────────────────────────────────────────────────────── */}
      {isDeleteModalOpen && selectedSupplier && deleteValidationResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-5 border-b border-slate-200 bg-slate-50/80 flex items-center justify-between">
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                {deleteValidationResult.blocked ? (
                  <>
                    <ShieldAlert className="w-5 h-5 text-rose-600" />
                    <span>Permanent Deletion Blocked</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-5 h-5 text-rose-600" />
                    <span>Delete Supplier</span>
                  </>
                )}
              </h3>
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              {deleteValidationResult.blocked ? (
                <>
                  <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 leading-relaxed font-medium">
                    <p className="font-bold mb-1">Financial Integrity & Audit Protection</p>
                    <p>{deleteValidationResult.message}</p>
                  </div>

                  <p className="text-slate-600">
                    To prevent this supplier from appearing in new purchase dropdowns while protecting all past invoices and tax records, you can <strong>Deactivate</strong> the supplier.
                  </p>

                  <div className="pt-2 flex items-center justify-end gap-2.5">
                    <button
                      type="button"
                      onClick={() => setIsDeleteModalOpen(false)}
                      className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-bold hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleDeactivateInstead}
                      className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black shadow-md shadow-amber-500/20"
                    >
                      Deactivate Supplier Instead
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p className="text-slate-700 leading-relaxed">
                    {deleteValidationResult.message}
                  </p>
                  <p className="text-slate-500">This action cannot be undone.</p>

                  <div className="pt-2 flex items-center justify-end gap-2.5">
                    <button
                      type="button"
                      onClick={() => setIsDeleteModalOpen(false)}
                      className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-bold hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmDelete}
                      className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black shadow-md shadow-rose-600/20"
                    >
                      Yes, Delete Supplier
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

