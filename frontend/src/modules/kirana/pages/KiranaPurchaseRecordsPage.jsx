import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FileSpreadsheet,
  Plus,
  Search,
  Filter,
  Eye,
  Edit,
  Printer,
  Calendar,
  IndianRupee,
  CheckCircle2,
  AlertCircle,
  Clock,
  Truck,
  Package,
  PackageCheck,
  PackagePlus,
  Trash2,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  RefreshCw,
  X,
  CreditCard,
  Building2,
  Phone,
  MapPin,
  FileText,
  AlertTriangle,
  ArrowRight
} from 'lucide-react';
import { kiranaSupplierService } from '../services/kiranaSupplierService';
import { kiranaInventoryService, DEFAULT_FMCG_CATEGORIES } from '../services/kiranaInventoryService';

export default function KiranaPurchaseRecordsPage() {
  const navigate = useNavigate();

  // ── State ──
  const [purchases, setPurchases] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [summary, setSummary] = useState({
    totalPurchases: 0,
    totalPurchaseAmount: 0,
    totalPaid: 0,
    remainingAmount: 0
  });

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('ALL'); // ALL, PAID, PARTIAL, UNPAID
  const [receivingStatusFilter, setReceivingStatusFilter] = useState('ALL'); // ALL, RECEIVED, PENDING
  const [supplierFilter, setSupplierFilter] = useState('ALL');
  const [dateRangeFilter, setDateRangeFilter] = useState('ALL'); // ALL, TODAY, THIS_WEEK, THIS_MONTH, CUSTOM
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [sortBy, setSortBy] = useState('NEWEST'); // NEWEST, OLDEST, HIGHEST_AMOUNT, LOWEST_AMOUNT

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

  const [selectedPurchase, setSelectedPurchase] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);

  // Toast helper
  const showToast = (text, type = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  // ── Load Data ──
  const loadData = () => {
    const pList = kiranaSupplierService.getPurchases();
    const sList = kiranaSupplierService.getSuppliers();
    const prodList = kiranaInventoryService.getProducts();
    const sum = kiranaSupplierService.getPurchaseSummary();

    setPurchases(pList);
    setSuppliers(sList);
    setProducts(prodList);
    setSummary(sum);
  };

  useEffect(() => {
    loadData();

    const handleDataChange = () => loadData();
    window.addEventListener('kirana_purchases_changed', handleDataChange);
    window.addEventListener('kirana_suppliers_changed', handleDataChange);
    window.addEventListener('kirana_inventory_changed', handleDataChange);
    window.addEventListener('storage', handleDataChange);

    return () => {
      window.removeEventListener('kirana_purchases_changed', handleDataChange);
      window.removeEventListener('kirana_suppliers_changed', handleDataChange);
      window.removeEventListener('kirana_inventory_changed', handleDataChange);
      window.removeEventListener('storage', handleDataChange);
    };
  }, []);

  // ── Filtered & Sorted Purchases ──
  const filteredPurchases = useMemo(() => {
    return purchases
      .filter((p) => {
        // Search
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          const matchesId = p.id?.toLowerCase().includes(q);
          const matchesInv = p.invoiceNumber?.toLowerCase().includes(q);
          const matchesSup = p.supplierName?.toLowerCase().includes(q);
          const matchesDesc = p.itemsDescription?.toLowerCase().includes(q);
          if (!matchesId && !matchesInv && !matchesSup && !matchesDesc) return false;
        }

        // Payment Status
        if (paymentStatusFilter !== 'ALL' && p.paymentStatus !== paymentStatusFilter) {
          return false;
        }

        // Receiving Status
        if (receivingStatusFilter !== 'ALL' && p.receivingStatus !== receivingStatusFilter) {
          return false;
        }

        // Supplier
        if (supplierFilter !== 'ALL' && p.supplierId !== supplierFilter) {
          return false;
        }

        // Date Filter
        if (dateRangeFilter !== 'ALL' && p.purchaseDate) {
          const pDate = new Date(p.purchaseDate);
          const today = new Date();
          today.setHours(0, 0, 0, 0);

          if (dateRangeFilter === 'TODAY') {
            const isToday = pDate.toISOString().split('T')[0] === today.toISOString().split('T')[0];
            if (!isToday) return false;
          } else if (dateRangeFilter === 'THIS_WEEK') {
            const startOfWeek = new Date(today);
            startOfWeek.setDate(today.getDate() - today.getDay());
            if (pDate < startOfWeek) return false;
          } else if (dateRangeFilter === 'THIS_MONTH') {
            if (pDate.getMonth() !== today.getMonth() || pDate.getFullYear() !== today.getFullYear()) {
              return false;
            }
          } else if (dateRangeFilter === 'CUSTOM') {
            if (customStartDate && new Date(p.purchaseDate) < new Date(customStartDate)) return false;
            if (customEndDate && new Date(p.purchaseDate) > new Date(customEndDate)) return false;
          }
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'NEWEST') {
          return new Date(b.purchaseDate || b.createdAt) - new Date(a.purchaseDate || a.createdAt);
        }
        if (sortBy === 'OLDEST') {
          return new Date(a.purchaseDate || a.createdAt) - new Date(b.purchaseDate || b.createdAt);
        }
        if (sortBy === 'HIGHEST_AMOUNT') {
          return (Number(b.totalAmount) || 0) - (Number(a.totalAmount) || 0);
        }
        if (sortBy === 'LOWEST_AMOUNT') {
          return (Number(a.totalAmount) || 0) - (Number(b.totalAmount) || 0);
        }
        return 0;
      });
  }, [
    purchases,
    searchQuery,
    paymentStatusFilter,
    receivingStatusFilter,
    supplierFilter,
    dateRangeFilter,
    customStartDate,
    customEndDate,
    sortBy
  ]);

  // Paginated Purchases
  const totalPages = Math.ceil(filteredPurchases.length / itemsPerPage) || 1;
  const paginatedPurchases = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredPurchases.slice(start, start + itemsPerPage);
  }, [filteredPurchases, currentPage]);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, paymentStatusFilter, receivingStatusFilter, supplierFilter, dateRangeFilter, sortBy]);

  // ── FORM STATE: ADD NEW PURCHASE ──
  const [addForm, setAddForm] = useState({
    supplierId: '',
    invoiceNumber: '',
    purchaseDate: new Date().toISOString().split('T')[0],
    paidAmount: '',
    paymentMethod: 'UPI',
    receivingStatus: 'RECEIVED', // 'RECEIVED' or 'PENDING'
    notes: '',
    items: [
      {
        id: `item-${Date.now()}-1`,
        productId: '',
        category: '',
        productName: '',
        unit: 'pcs',
        quantity: 1,
        purchasePrice: 0,
        totalAmount: 0
      }
    ]
  });

  const [addErrors, setAddErrors] = useState({});

  // Reset add form
  const handleOpenAddModal = () => {
    // Default to first active supplier if available
    const activeSuppliers = suppliers.filter((s) => s.status === 'ACTIVE');
    const firstSup = activeSuppliers[0];

    const initialItem = products[0]
      ? {
          id: `item-${Date.now()}-1`,
          productId: products[0].id,
          category: products[0].category || 'Grocery & Staples',
          productName: products[0].name,
          unit: products[0].unitType || 'pcs',
          quantity: 10,
          purchasePrice: Number(products[0].purchasePrice) || 0,
          totalAmount: 10 * (Number(products[0].purchasePrice) || 0)
        }
      : {
          id: `item-${Date.now()}-1`,
          productId: '',
          category: 'Grocery & Staples',
          productName: '',
          unit: 'pcs',
          quantity: 1,
          purchasePrice: 0,
          totalAmount: 0
        };

    const initialTotal = initialItem.totalAmount || 0;

    setAddForm({
      supplierId: firstSup ? firstSup.id : '',
      invoiceNumber: '',
      purchaseDate: new Date().toISOString().split('T')[0],
      paidAmount: String(initialTotal),
      paymentMethod: 'UPI',
      receivingStatus: 'RECEIVED',
      notes: '',
      items: [initialItem]
    });
    setAddErrors({});
    setIsAddModalOpen(true);
  };

  // Add Item row to form
  const handleAddItemRow = () => {
    const firstProd = products[0];
    const newItem = {
      id: `item-${Date.now()}-${Math.random().toString().slice(-4)}`,
      productId: firstProd ? firstProd.id : '',
      category: firstProd ? firstProd.category : 'Grocery & Staples',
      productName: firstProd ? firstProd.name : '',
      unit: firstProd ? (firstProd.unitType || 'pcs') : 'pcs',
      quantity: 1,
      purchasePrice: firstProd ? (Number(firstProd.purchasePrice) || 0) : 0,
      totalAmount: firstProd ? (Number(firstProd.purchasePrice) || 0) : 0
    };

    const updatedItems = [...addForm.items, newItem];
    const newTotal = updatedItems.reduce((sum, it) => sum + (Number(it.totalAmount) || 0), 0);

    setAddForm((prev) => ({
      ...prev,
      items: updatedItems,
      paidAmount: String(newTotal) // default paid to full
    }));
  };

  // Remove Item row from form
  const handleRemoveItemRow = (itemId) => {
    if (addForm.items.length <= 1) {
      showToast('A purchase must contain at least one item.', 'error');
      return;
    }
    const updatedItems = addForm.items.filter((it) => it.id !== itemId);
    const newTotal = updatedItems.reduce((sum, it) => sum + (Number(it.totalAmount) || 0), 0);

    setAddForm((prev) => ({
      ...prev,
      items: updatedItems,
      paidAmount: String(Math.min(Number(prev.paidAmount) || 0, newTotal))
    }));
  };

  // Update Item in form
  const handleItemFieldChange = (itemId, field, value) => {
    const updatedItems = addForm.items.map((it) => {
      if (it.id !== itemId) return it;

      const updated = { ...it, [field]: value };

      // If user selected a new product
      if (field === 'productId') {
        const prod = products.find((p) => p.id === value);
        if (prod) {
          updated.productId = prod.id;
          updated.productName = prod.name;
          updated.category = prod.category || 'Grocery & Staples';
          updated.unit = prod.unitType || 'pcs';
          updated.purchasePrice = Number(prod.purchasePrice) || 0;
          updated.totalAmount = (Number(updated.quantity) || 1) * (Number(prod.purchasePrice) || 0);
        }
      }

      // If quantity or price changed, recompute item total
      if (field === 'quantity' || field === 'purchasePrice') {
        const qty = Math.max(0, Number(field === 'quantity' ? value : updated.quantity) || 0);
        const price = Math.max(0, Number(field === 'purchasePrice' ? value : updated.purchasePrice) || 0);
        updated.totalAmount = qty * price;
      }

      return updated;
    });

    const newTotal = updatedItems.reduce((sum, it) => sum + (Number(it.totalAmount) || 0), 0);

    setAddForm((prev) => ({
      ...prev,
      items: updatedItems,
      paidAmount: String(newTotal)
    }));
  };

  // Compute live totals for Add Form
  const addFormTotalAmount = useMemo(() => {
    return addForm.items.reduce((sum, it) => sum + (Number(it.totalAmount) || 0), 0);
  }, [addForm.items]);

  const addFormPaidAmount = Math.max(0, Number(addForm.paidAmount) || 0);
  const addFormRemainingAmount = Math.max(0, addFormTotalAmount - addFormPaidAmount);

  const addFormPaymentStatus = useMemo(() => {
    if (addFormPaidAmount >= addFormTotalAmount && addFormTotalAmount > 0) return 'PAID';
    if (addFormPaidAmount > 0) return 'PARTIAL';
    return 'UNPAID';
  }, [addFormPaidAmount, addFormTotalAmount]);

  // Selected supplier details for Add Form
  const selectedSupplier = useMemo(() => {
    return suppliers.find((s) => s.id === addForm.supplierId) || null;
  }, [suppliers, addForm.supplierId]);

  // ── SAVE PURCHASE ──
  const handleSavePurchase = (e) => {
    e.preventDefault();
    const errors = {};

    if (!addForm.supplierId) {
      errors.supplierId = 'Please select a registered supplier.';
    }

    if (!addForm.purchaseDate) {
      errors.purchaseDate = 'Purchase date is required.';
    }

    if (addForm.items.length === 0) {
      errors.items = 'Add at least one product.';
    }

    // Validate items
    addForm.items.forEach((it, idx) => {
      if (!it.productId && !it.productName.trim()) {
        errors[`item_${idx}_product`] = 'Select or enter a product.';
      }
      if (Number(it.quantity) <= 0) {
        errors[`item_${idx}_qty`] = 'Quantity must be > 0.';
      }
      if (Number(it.purchasePrice) < 0) {
        errors[`item_${idx}_price`] = 'Price cannot be negative.';
      }
    });

    if (addFormPaidAmount > addFormTotalAmount) {
      errors.paidAmount = 'Paid amount cannot exceed total purchase amount.';
    }

    if (Object.keys(errors).length > 0) {
      setAddErrors(errors);
      return;
    }

    try {
      // 1. Record purchase in central supplier service
      const newPurchase = kiranaSupplierService.recordPurchase({
        supplierId: addForm.supplierId,
        invoiceNumber: addForm.invoiceNumber.trim() || undefined,
        purchaseDate: addForm.purchaseDate,
        totalAmount: addFormTotalAmount,
        paidAmount: addFormPaidAmount,
        paymentMethod: addForm.paymentMethod,
        receivingStatus: addForm.receivingStatus,
        notes: addForm.notes.trim(),
        items: addForm.items.map((it) => ({
          productId: it.productId,
          productName: it.productName,
          category: it.category,
          quantity: Number(it.quantity) || 1,
          unit: it.unit || 'pcs',
          purchasePrice: Number(it.purchasePrice) || 0,
          totalAmount: Number(it.totalAmount) || 0
        }))
      });

      // 2. If receiving status is RECEIVED, replenish inventory immediately!
      if (addForm.receivingStatus === 'RECEIVED') {
        try {
          kiranaInventoryService.receivePurchaseGoods(newPurchase);
        } catch (invErr) {
          console.warn('Inventory replenishment warning:', invErr);
        }
      }

      showToast(`Purchase transaction ${newPurchase.id} (${newPurchase.invoiceNumber}) recorded successfully!`);
      setIsAddModalOpen(false);
      loadData();
    } catch (err) {
      setAddErrors({ submit: err.message || 'Failed to save purchase transaction.' });
    }
  };

  // ── QUICK ACTIONS: RECEIVE STOCK ──
  const handleQuickReceive = (purchase) => {
    if (!purchase) return;
    if (purchase.receivingStatus === 'RECEIVED') {
      showToast('This purchase stock has already been received.', 'info');
      return;
    }

    try {
      const updated = kiranaSupplierService.receivePurchaseStock(purchase.id);
      kiranaInventoryService.receivePurchaseGoods(updated);

      showToast(`Stock for purchase ${purchase.invoiceNumber} marked as RECEIVED. Inventory balances updated!`);
      loadData();
      if (selectedPurchase && selectedPurchase.id === purchase.id) {
        setSelectedPurchase(updated);
      }
    } catch (err) {
      showToast(err.message || 'Failed to receive purchase stock.', 'error');
    }
  };

  // ── QUICK ACTIONS: RECORD PAYMENT MODAL ──
  const [paymentForm, setPaymentForm] = useState({
    amount: '',
    paymentDate: new Date().toISOString().split('T')[0],
    paymentMethod: 'UPI',
    transactionReference: '',
    notes: ''
  });
  const [paymentErrors, setPaymentErrors] = useState({});

  const handleOpenPaymentModal = (purchase) => {
    setSelectedPurchase(purchase);
    const rem = Math.max(0, Number(purchase.totalAmount || 0) - Number(purchase.paidAmount || 0));
    setPaymentForm({
      amount: String(rem),
      paymentDate: new Date().toISOString().split('T')[0],
      paymentMethod: 'UPI',
      transactionReference: `TXN-PO-${purchase.id}-${Date.now().toString().slice(-4)}`,
      notes: `Installment for purchase ${purchase.invoiceNumber}`
    });
    setPaymentErrors({});
    setIsPaymentModalOpen(true);
  };

  const handleSubmitPayment = (e) => {
    e.preventDefault();
    if (!selectedPurchase) return;

    const amt = Number(paymentForm.amount);
    const remaining = Math.max(0, selectedPurchase.totalAmount - selectedPurchase.paidAmount);

    if (!amt || amt <= 0) {
      setPaymentErrors({ amount: 'Payment amount must be greater than zero.' });
      return;
    }
    if (amt > remaining) {
      setPaymentErrors({ amount: `Amount cannot exceed remaining balance (₹${remaining.toLocaleString('en-IN')}).` });
      return;
    }

    try {
      kiranaSupplierService.recordPurchasePayment(selectedPurchase.id, {
        amount: amt,
        paymentDate: paymentForm.paymentDate,
        paymentMethod: paymentForm.paymentMethod,
        transactionReference: paymentForm.transactionReference,
        notes: paymentForm.notes
      });

      showToast(`Payment of ₹${amt.toLocaleString('en-IN')} recorded for invoice ${selectedPurchase.invoiceNumber}!`);
      setIsPaymentModalOpen(false);
      loadData();
    } catch (err) {
      setPaymentErrors({ submit: err.message || 'Failed to record payment.' });
    }
  };

  // ── VIEW PURCHASE MODAL ──
  const handleOpenViewModal = (purchase) => {
    setSelectedPurchase(purchase);
    setIsViewModalOpen(true);
  };

  // ── PRINT PURCHASE STATEMENT ──
  const handleOpenPrintModal = (purchase) => {
    setSelectedPurchase(purchase);
    setIsPrintModalOpen(true);
  };

  // ── EDIT PURCHASE MODAL ──
  const [editForm, setEditForm] = useState(null);
  const [editErrors, setEditErrors] = useState({});

  const handleOpenEditModal = (purchase) => {
    setSelectedPurchase(purchase);
    setEditForm({
      invoiceNumber: purchase.invoiceNumber || '',
      purchaseDate: purchase.purchaseDate || new Date().toISOString().split('T')[0],
      notes: purchase.notes || '',
      items: purchase.items && purchase.items.length > 0 ? JSON.parse(JSON.stringify(purchase.items)) : []
    });
    setEditErrors({});
    setIsEditModalOpen(true);
  };

  const handleSaveEditPurchase = (e) => {
    e.preventDefault();
    if (!selectedPurchase || !editForm) return;

    try {
      const computedTotal = editForm.items.reduce(
        (sum, it) => sum + (Number(it.quantity || 0) * Number(it.purchasePrice || 0)),
        0
      );

      kiranaSupplierService.updatePurchase(selectedPurchase.id, {
        invoiceNumber: editForm.invoiceNumber.trim() || selectedPurchase.invoiceNumber,
        purchaseDate: editForm.purchaseDate,
        notes: editForm.notes.trim(),
        items: editForm.items,
        totalAmount: computedTotal
      });

      showToast(`Purchase transaction ${selectedPurchase.id} updated successfully!`);
      setIsEditModalOpen(false);
      loadData();
    } catch (err) {
      setEditErrors({ submit: err.message || 'Failed to update purchase.' });
    }
  };

  // Export CSV
  const handleExportCSV = () => {
    if (!filteredPurchases.length) {
      showToast('No purchase transactions to export.', 'info');
      return;
    }

    const headers = [
      'Purchase ID',
      'Supplier Name',
      'Invoice Number',
      'Purchase Date',
      'Items Count',
      'Items Description',
      'Total Amount (Rs)',
      'Paid Amount (Rs)',
      'Remaining Balance (Rs)',
      'Payment Status',
      'Receiving Status'
    ];

    const rows = filteredPurchases.map((p) => [
      `"${p.id}"`,
      `"${p.supplierName}"`,
      `"${p.invoiceNumber}"`,
      `"${p.purchaseDate}"`,
      p.itemsCount || p.items?.length || 1,
      `"${(p.itemsDescription || '').replace(/"/g, '""')}"`,
      p.totalAmount,
      p.paidAmount,
      p.remainingAmount,
      `"${p.paymentStatus}"`,
      `"${p.receivingStatus}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Kirana_Purchase_Records_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showToast(`Exported ${filteredPurchases.length} purchase records to CSV.`);
  };

  return (
    <div className="min-h-screen bg-slate-50/70 p-4 sm:p-6 text-slate-800 pb-20 font-sans">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-2xl px-5 py-3.5 text-sm font-semibold text-white shadow-2xl border animate-in fade-in slide-in-from-bottom-3 ${
            toastMessage.type === 'error'
              ? 'bg-rose-950 border-rose-800 text-rose-100'
              : 'bg-slate-950 border-slate-800'
          }`}
        >
          {toastMessage.type === 'error' ? (
            <AlertCircle className="h-5 w-5 text-rose-400 shrink-0" />
          ) : (
            <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
          )}
          <span>{toastMessage.text}</span>
        </div>
      )}

      <div className="max-w-7xl mx-auto space-y-6">
        {/* ── 1. PAGE HEADER ── */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
              <Link to="/kirana/suppliers" className="hover:text-indigo-600 transition-colors">
                Supplier Management
              </Link>
              <span>/</span>
              <span className="text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-200">
                Subsection 3: Purchase Records
              </span>
            </div>

            <h1 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
              <FileSpreadsheet className="w-7 h-7 text-indigo-600" />
              <span>Purchase Records</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Manage supplier purchases, purchased items, payments, and purchase history.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={loadData}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs shadow-2xs transition-all active:scale-95"
            >
              <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
              <span>Refresh</span>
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

            {/* Subsection 4: Supplier Payments */}
            <Link
              to="/kirana/payments"
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-xs shadow-2xs transition-all active:scale-95"
            >
              <CreditCard className="w-4 h-4 text-emerald-600" />
              <span>Payments</span>
            </Link>

            {/* Subsection 5: Due / Outstanding */}
            <Link
              to="/kirana/due"
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs shadow-2xs transition-all active:scale-95"
            >
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              <span>Due Balance</span>
            </Link>

            {/* Primary Action: Add New Purchase */}
            <button
              type="button"
              onClick={handleOpenAddModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs shadow-md shadow-indigo-600/20 transition-all hover:scale-105 active:scale-95"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>Add New Purchase</span>
            </button>
          </div>
        </div>

        {/* ── 2. FOUR SUMMARY CARDS ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {/* Card 1: Total Purchases */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Purchases</span>
              <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                <FileSpreadsheet className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-black text-slate-900">{summary.totalPurchases}</div>
              <p className="text-[11px] text-slate-500 mt-0.5">Recorded purchase transactions</p>
            </div>
          </div>

          {/* Card 2: Total Purchase Amount */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Purchase Amount</span>
              <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
                <IndianRupee className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-black text-blue-700">
                ₹{Number(summary.totalPurchaseAmount || 0).toLocaleString('en-IN')}
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">Total value of all purchases</p>
            </div>
          </div>

          {/* Card 3: Total Paid */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Paid</span>
              <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-black text-emerald-700">
                ₹{Number(summary.totalPaid || 0).toLocaleString('en-IN')}
              </div>
              <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">
                {summary.totalPurchaseAmount > 0
                  ? `${Math.round((summary.totalPaid / summary.totalPurchaseAmount) * 100)}% settled`
                  : 'Settled to suppliers'}
              </p>
            </div>
          </div>

          {/* Card 4: Remaining Amount */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Remaining Amount</span>
              <div className="p-2 bg-rose-50 text-rose-600 rounded-xl">
                <AlertCircle className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-black text-rose-700">
                ₹{Number(summary.remainingAmount || 0).toLocaleString('en-IN')}
              </div>
              <p className="text-[11px] text-rose-600 font-semibold mt-0.5">Outstanding balance payable</p>
            </div>
          </div>
        </div>

        {/* ── 3. SEARCH & FILTERS BAR ── */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs space-y-3">
          <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search by Supplier Name, Purchase ID, Invoice Number..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 bg-slate-50/50"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Payment Status Filter */}
            <div className="flex items-center gap-2">
              <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <select
                value={paymentStatusFilter}
                onChange={(e) => setPaymentStatusFilter(e.target.value)}
                className="py-2.5 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              >
                <option value="ALL">All Payment Statuses</option>
                <option value="PAID">Paid (Full)</option>
                <option value="PARTIAL">Partially Paid</option>
                <option value="UNPAID">Unpaid (Full Due)</option>
              </select>
            </div>

            {/* Receiving Status Filter */}
            <select
              value={receivingStatusFilter}
              onChange={(e) => setReceivingStatusFilter(e.target.value)}
              className="py-2.5 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
            >
              <option value="ALL">All Receiving Statuses</option>
              <option value="RECEIVED">Received in Store</option>
              <option value="PENDING">Pending Goods Receipt</option>
            </select>

            {/* Date Range Filter */}
            <select
              value={dateRangeFilter}
              onChange={(e) => setDateRangeFilter(e.target.value)}
              className="py-2.5 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
            >
              <option value="ALL">All Time</option>
              <option value="TODAY">Today</option>
              <option value="THIS_WEEK">This Week</option>
              <option value="THIS_MONTH">This Month</option>
              <option value="CUSTOM">Custom Date Range</option>
            </select>

            {/* Sort Selector */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="py-2.5 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
            >
              <option value="NEWEST">Newest First</option>
              <option value="OLDEST">Oldest First</option>
              <option value="HIGHEST_AMOUNT">Highest Purchase Amount</option>
              <option value="LOWEST_AMOUNT">Lowest Purchase Amount</option>
            </select>
          </div>

          {/* Custom Date Inputs if selected */}
          {dateRangeFilter === 'CUSTOM' && (
            <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100">
              <span className="text-xs font-bold text-slate-500">From:</span>
              <input
                type="date"
                value={customStartDate}
                onChange={(e) => setCustomStartDate(e.target.value)}
                className="py-1.5 px-2.5 rounded-lg border border-slate-200 text-xs bg-white"
              />
              <span className="text-xs font-bold text-slate-500">To:</span>
              <input
                type="date"
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
                className="py-1.5 px-2.5 rounded-lg border border-slate-200 text-xs bg-white"
              />
            </div>
          )}
        </div>

        {/* ── 4. PURCHASE HISTORY TABLE ── */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50/90 text-slate-500 font-bold uppercase tracking-wider text-[11px] border-b border-slate-200">
                  <th className="py-3 px-3.5">Purchase ID</th>
                  <th className="py-3 px-3.5">Supplier Name</th>
                  <th className="py-3 px-3.5">Invoice #</th>
                  <th className="py-3 px-3.5">Date</th>
                  <th className="py-3 px-3.5 text-center">Items</th>
                  <th className="py-3 px-3.5 text-right">Amount (₹)</th>
                  <th className="py-3 px-3.5 text-right">Paid (₹)</th>
                  <th className="py-3 px-3.5 text-right">Remaining (₹)</th>
                  <th className="py-3 px-3.5 text-center">Status</th>
                  <th className="py-3 px-3.5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedPurchases.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-12 text-center text-slate-400">
                      <div className="max-w-xs mx-auto space-y-2">
                        <FileSpreadsheet className="w-8 h-8 text-slate-300 mx-auto" />
                        <div className="font-bold text-slate-700">No purchase records found</div>
                        <p className="text-xs text-slate-400">
                          {searchQuery || paymentStatusFilter !== 'ALL'
                            ? 'Try clearing your filters or search keywords.'
                            : 'Click "Add New Purchase" to record your first supplier bill.'}
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginatedPurchases.map((p) => {
                    const isPaid = p.paymentStatus === 'PAID';
                    const isPartial = p.paymentStatus === 'PARTIAL';
                    const isUnpaid = p.paymentStatus === 'UNPAID';
                    const isReceived = p.receivingStatus === 'RECEIVED';

                    return (
                      <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                        {/* 1. Purchase ID */}
                        <td className="py-3 px-3.5 font-bold font-mono text-indigo-700">
                          {p.id.toUpperCase()}
                        </td>

                        {/* 2. Supplier Name */}
                        <td className="py-3 px-3.5">
                          <div className="font-bold text-slate-900">{p.supplierName}</div>
                          {p.supplierBusiness && p.supplierBusiness !== p.supplierName && (
                            <div className="text-[10px] text-slate-400">{p.supplierBusiness}</div>
                          )}
                        </td>

                        {/* 3. Invoice Number */}
                        <td className="py-3 px-3.5 font-mono text-slate-700 font-medium">
                          {p.invoiceNumber || 'N/A'}
                        </td>

                        {/* 4. Purchase Date */}
                        <td className="py-3 px-3.5 text-slate-600 font-medium whitespace-nowrap">
                          {p.purchaseDate}
                        </td>

                        {/* 5. Total Items */}
                        <td className="py-3 px-3.5 text-center">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-bold text-[11px] border border-slate-200">
                            {p.itemsCount || p.items?.length || 1} items
                          </span>
                        </td>

                        {/* 6. Purchase Amount */}
                        <td className="py-3 px-3.5 text-right font-black text-slate-900 font-mono">
                          ₹{Number(p.totalAmount || 0).toLocaleString('en-IN')}
                        </td>

                        {/* 7. Paid Amount */}
                        <td className="py-3 px-3.5 text-right font-bold text-emerald-700 font-mono">
                          ₹{Number(p.paidAmount || 0).toLocaleString('en-IN')}
                        </td>

                        {/* 8. Remaining Amount */}
                        <td className="py-3 px-3.5 text-right font-black font-mono">
                          {p.remainingAmount > 0 ? (
                            <span className="text-rose-700">₹{Number(p.remainingAmount).toLocaleString('en-IN')}</span>
                          ) : (
                            <span className="text-slate-400 font-normal">₹0</span>
                          )}
                        </td>

                        {/* 9. Status Badges */}
                        <td className="py-3 px-3.5 text-center">
                          <div className="flex flex-col items-center gap-1">
                            {/* Payment Status Badge */}
                            {isPaid && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                                Paid
                              </span>
                            )}
                            {isPartial && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-50 text-amber-700 border border-amber-200">
                                Partial
                              </span>
                            )}
                            {isUnpaid && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-rose-50 text-rose-700 border border-rose-200">
                                Unpaid
                              </span>
                            )}

                            {/* Receiving Status Badge */}
                            {isReceived ? (
                              <span className="text-[10px] text-blue-600 font-bold flex items-center gap-0.5">
                                <PackageCheck className="w-3 h-3" />
                                <span>Received</span>
                              </span>
                            ) : (
                              <span className="text-[10px] text-purple-600 font-bold flex items-center gap-0.5">
                                <Clock className="w-3 h-3" />
                                <span>Pending</span>
                              </span>
                            )}
                          </div>
                        </td>

                        {/* 10. Actions */}
                        <td className="py-3 px-3.5 text-center">
                          <div className="flex items-center justify-center gap-1">
                            {/* View Button */}
                            <button
                              type="button"
                              onClick={() => handleOpenViewModal(p)}
                              title="View Details"
                              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-indigo-50 hover:text-indigo-600 text-slate-600 transition-colors shadow-2xs"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>

                            {/* Edit Button */}
                            <button
                              type="button"
                              onClick={() => handleOpenEditModal(p)}
                              title="Edit Record"
                              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-amber-50 hover:text-amber-600 text-slate-600 transition-colors shadow-2xs"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>

                            {/* Quick Receive Stock Button if Pending */}
                            {!isReceived && (
                              <button
                                type="button"
                                onClick={() => handleQuickReceive(p)}
                                title="Mark Goods as Received"
                                className="p-1.5 rounded-lg border border-purple-200 bg-purple-50 hover:bg-purple-100 text-purple-700 font-bold transition-colors shadow-2xs"
                              >
                                <PackagePlus className="w-3.5 h-3.5" />
                              </button>
                            )}

                            {/* Record Payment Button if Balance Due */}
                            {p.remainingAmount > 0 && (
                              <button
                                type="button"
                                onClick={() => handleOpenPaymentModal(p)}
                                title="Record Payment"
                                className="p-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold transition-colors shadow-2xs"
                              >
                                <IndianRupee className="w-3.5 h-3.5" />
                              </button>
                            )}

                            {/* Print Voucher Button */}
                            <button
                              type="button"
                              onClick={() => handleOpenPrintModal(p)}
                              title="Print Statement"
                              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 transition-colors shadow-2xs"
                            >
                              <Printer className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 border-t border-slate-200 bg-slate-50/50 text-xs text-slate-500">
            <div>
              Showing {filteredPurchases.length === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1} to{' '}
              {Math.min(currentPage * itemsPerPage, filteredPurchases.length)} of {filteredPurchases.length} purchase
              transactions
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed font-bold text-slate-700 shadow-2xs"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <span className="px-3 py-1 font-bold text-slate-800">
                Page {currentPage} of {totalPages}
              </span>

              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed font-bold text-slate-700 shadow-2xs"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────── */}
      {/* ── MODAL 1: ADD NEW PURCHASE (3 CLEAN SECTIONS) ── */}
      {/* ────────────────────────────────────────────────────────── */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in overflow-y-auto">
          <div className="bg-white rounded-3xl border border-slate-200 max-w-4xl w-full my-8 shadow-2xl overflow-hidden animate-in zoom-in-95">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-5 border-b border-slate-200 bg-slate-50/80">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-indigo-600 text-white rounded-xl">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900">Add New Purchase</h3>
                  <p className="text-xs text-slate-500">
                    Record supplier purchase bill, items received, and payment details
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePurchase} className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
              {addErrors.submit && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{addErrors.submit}</span>
                </div>
              )}

              {/* ── SECTION A: PURCHASE INFORMATION ── */}
              <div className="p-4 rounded-2xl border border-slate-200 bg-white space-y-4">
                <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-indigo-700 pb-2 border-b border-slate-100">
                  <Truck className="w-4 h-4" />
                  <span>Section A: Purchase & Supplier Information</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* 1. Select Supplier */}
                  <div className="space-y-1.5 md:col-span-1">
                    <label className="text-xs font-bold text-slate-700">
                      Select Supplier <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={addForm.supplierId}
                      onChange={(e) => {
                        setAddForm({ ...addForm, supplierId: e.target.value });
                        if (addErrors.supplierId) setAddErrors({ ...addErrors, supplierId: null });
                      }}
                      className="w-full py-2.5 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-900 bg-slate-50/50 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="">-- Choose Supplier --</option>
                      {suppliers
                        .filter((s) => s.status === 'ACTIVE')
                        .map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name} ({s.mobileNumber})
                          </option>
                        ))}
                    </select>
                    {addErrors.supplierId && (
                      <p className="text-[11px] text-rose-600 font-semibold">{addErrors.supplierId}</p>
                    )}

                    {selectedSupplier && (
                      <div className="text-[11px] text-slate-500 bg-indigo-50/50 p-2 rounded-lg border border-indigo-100">
                        <div className="font-bold text-indigo-900">{selectedSupplier.businessName}</div>
                        <div>📱 +91 {selectedSupplier.mobileNumber}</div>
                        <div>📍 {selectedSupplier.address}</div>
                        {selectedSupplier.gstin && selectedSupplier.gstin !== 'N/A' && (
                          <div>GSTIN: {selectedSupplier.gstin}</div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* 2. Purchase Invoice Number */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      Purchase Invoice # <span className="text-slate-400 font-normal">(Optional)</span>
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. INV-ITC-9901"
                      value={addForm.invoiceNumber}
                      onChange={(e) => setAddForm({ ...addForm, invoiceNumber: e.target.value })}
                      className="w-full py-2.5 px-3 rounded-xl border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 bg-slate-50/50 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                    />
                    <p className="text-[10px] text-slate-400">Leave blank to auto-generate voucher ID.</p>
                  </div>

                  {/* 3. Purchase Date */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      Purchase Date <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="date"
                      value={addForm.purchaseDate}
                      onChange={(e) => setAddForm({ ...addForm, purchaseDate: e.target.value })}
                      className="w-full py-2.5 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-900 bg-slate-50/50 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>
              </div>

              {/* ── SECTION B: PURCHASED ITEMS ── */}
              <div className="p-4 rounded-2xl border border-slate-200 bg-white space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-indigo-700">
                    <Package className="w-4 h-4" />
                    <span>Section B: Purchased Items ({addForm.items.length})</span>
                  </div>

                  <button
                    type="button"
                    onClick={handleAddItemRow}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                    <span>Add Item</span>
                  </button>
                </div>

                {addErrors.items && (
                  <p className="text-[11px] text-rose-600 font-semibold">{addErrors.items}</p>
                )}

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px]">
                        <th className="py-2.5 px-3 w-40">Category</th>
                        <th className="py-2.5 px-3">Product / Item Name *</th>
                        <th className="py-2.5 px-3 w-24">Qty *</th>
                        <th className="py-2.5 px-3 w-28">Price (₹) *</th>
                        <th className="py-2.5 px-3 w-28 text-right">Total (₹)</th>
                        <th className="py-2.5 px-2 w-12 text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {addForm.items.map((item, idx) => {
                        // Category products filter
                        const filteredCategoryProducts = item.category
                          ? products.filter((p) => p.category === item.category)
                          : products;

                        return (
                          <tr key={item.id} className="align-middle">
                            {/* 1. Category */}
                            <td className="py-2 px-2">
                              <select
                                value={item.category}
                                onChange={(e) => handleItemFieldChange(item.id, 'category', e.target.value)}
                                className="w-full py-1.5 px-2 rounded-lg border border-slate-200 text-xs bg-slate-50"
                              >
                                {DEFAULT_FMCG_CATEGORIES.map((c) => (
                                  <option key={c.id} value={c.name}>
                                    {c.name}
                                  </option>
                                ))}
                              </select>
                            </td>

                            {/* 2. Product Name / Selector */}
                            <td className="py-2 px-2">
                              <select
                                value={item.productId}
                                onChange={(e) => handleItemFieldChange(item.id, 'productId', e.target.value)}
                                className="w-full py-1.5 px-2 rounded-lg border border-slate-200 text-xs font-semibold bg-white"
                              >
                                <option value="">-- Choose Existing Product --</option>
                                {filteredCategoryProducts.map((p) => (
                                  <option key={p.id} value={p.id}>
                                    {p.name} ({p.unitType || 'pcs'}, MRP ₹{p.mrp})
                                  </option>
                                ))}
                              </select>
                              {addErrors[`item_${idx}_product`] && (
                                <p className="text-[10px] text-rose-500 font-semibold mt-0.5">
                                  {addErrors[`item_${idx}_product`]}
                                </p>
                              )}
                            </td>

                            {/* 3. Quantity */}
                            <td className="py-2 px-2">
                              <div className="flex items-center gap-1">
                                <input
                                  type="number"
                                  min="1"
                                  value={item.quantity}
                                  onChange={(e) => handleItemFieldChange(item.id, 'quantity', e.target.value)}
                                  className="w-full py-1.5 px-2 rounded-lg border border-slate-200 text-xs font-mono font-bold text-center"
                                />
                                <span className="text-[10px] text-slate-400 shrink-0">{item.unit || 'pcs'}</span>
                              </div>
                            </td>

                            {/* 4. Purchase Price */}
                            <td className="py-2 px-2">
                              <div className="relative">
                                <span className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400 text-[10px]">
                                  ₹
                                </span>
                                <input
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  value={item.purchasePrice}
                                  onChange={(e) => handleItemFieldChange(item.id, 'purchasePrice', e.target.value)}
                                  className="w-full pl-5 pr-2 py-1.5 rounded-lg border border-slate-200 text-xs font-mono font-bold"
                                />
                              </div>
                            </td>

                            {/* 5. Total Amount */}
                            <td className="py-2 px-3 text-right font-black font-mono text-slate-900">
                              ₹{Number(item.totalAmount || 0).toLocaleString('en-IN')}
                            </td>

                            {/* 6. Action */}
                            <td className="py-2 px-2 text-center">
                              <button
                                type="button"
                                onClick={() => handleRemoveItemRow(item.id)}
                                className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Subtotal preview banner */}
                <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="text-xs text-slate-500">
                    Total Items: <span className="font-bold text-slate-800">{addForm.items.length} products</span>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-slate-500 mr-2">Purchased Items Total:</span>
                    <span className="text-base font-black text-slate-900 font-mono">
                      ₹{addFormTotalAmount.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              </div>

              {/* ── SECTION C: PURCHASE PAYMENT & STOCK RECEIVING ── */}
              <div className="p-4 rounded-2xl border border-slate-200 bg-white space-y-4">
                <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-indigo-700 pb-2 border-b border-slate-100">
                  <CreditCard className="w-4 h-4" />
                  <span>Section C: Payment & Goods Receipt Status</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  {/* Total Purchase Amount (Read only display) */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500">Total Purchase Amount</label>
                    <div className="py-2 px-3 rounded-xl bg-slate-100 border border-slate-200 text-sm font-black font-mono text-slate-900">
                      ₹{addFormTotalAmount.toLocaleString('en-IN')}
                    </div>
                  </div>

                  {/* Paid Amount Input */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">
                      Paid Amount (₹) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="number"
                      min="0"
                      max={addFormTotalAmount}
                      value={addForm.paidAmount}
                      onChange={(e) => setAddForm({ ...addForm, paidAmount: e.target.value })}
                      placeholder="0"
                      className="w-full py-2 px-3 rounded-xl border border-slate-200 text-sm font-black font-mono text-emerald-700 bg-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                    />
                    {addErrors.paidAmount && (
                      <p className="text-[10px] text-rose-500 font-semibold">{addErrors.paidAmount}</p>
                    )}
                  </div>

                  {/* Remaining Amount (Auto computed) */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500">Remaining Balance</label>
                    <div className="py-2 px-3 rounded-xl bg-rose-50/50 border border-rose-100 text-sm font-black font-mono text-rose-700">
                      ₹{addFormRemainingAmount.toLocaleString('en-IN')}
                    </div>
                  </div>

                  {/* Payment Status (Auto calculated) */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500">Payment Status</label>
                    <div className="py-2 px-3 rounded-xl border flex items-center justify-center gap-1.5 font-bold text-xs uppercase tracking-wider bg-slate-50 border-slate-200">
                      {addFormPaymentStatus === 'PAID' && (
                        <span className="text-emerald-700 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Fully Paid
                        </span>
                      )}
                      {addFormPaymentStatus === 'PARTIAL' && (
                        <span className="text-amber-700 flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" /> Partially Paid
                        </span>
                      )}
                      {addFormPaymentStatus === 'UNPAID' && (
                        <span className="text-rose-700 flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5" /> Unpaid (100% Due)
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                  {/* Payment Method */}
                  {addFormPaidAmount > 0 && (
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700">Payment Mode</label>
                      <select
                        value={addForm.paymentMethod}
                        onChange={(e) => setAddForm({ ...addForm, paymentMethod: e.target.value })}
                        className="w-full py-2 px-3 rounded-xl border border-slate-200 text-xs bg-slate-50 font-semibold"
                      >
                        <option value="UPI">Instant UPI Transfer / QR</option>
                        <option value="CASH">Counter Cash Payment</option>
                        <option value="NEFT">Bank Transfer (NEFT / IMPS)</option>
                        <option value="CHEQUE">Bank Cheque</option>
                      </select>
                    </div>
                  )}

                  {/* Goods Receipt / Inventory sync */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">Stock Receiving Action</label>
                    <select
                      value={addForm.receivingStatus}
                      onChange={(e) => setAddForm({ ...addForm, receivingStatus: e.target.value })}
                      className="w-full py-2 px-3 rounded-xl border border-slate-200 text-xs bg-slate-50 font-semibold text-slate-800"
                    >
                      <option value="RECEIVED">
                        📦 Received Now: Update Available Stock & Log Stock In
                      </option>
                      <option value="PENDING">
                        ⏳ Pending Receipt: Stock In Transit / Dock Verification Pending
                      </option>
                    </select>
                    <p className="text-[10px] text-slate-400">
                      Selecting &ldquo;Received Now&rdquo; immediately updates product stocks in Available Stock.
                    </p>
                  </div>
                </div>

                {/* Notes */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">
                    Remarks / Purchase Notes <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <textarea
                    rows={2}
                    placeholder="e.g. Received at store dock, verified batch numbers, credit cycle 15 days..."
                    value={addForm.notes}
                    onChange={(e) => setAddForm({ ...addForm, notes: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-xs bg-slate-50/50"
                  />
                </div>
              </div>

              {/* Actions Footer */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black shadow-md shadow-indigo-600/20 transition-all hover:scale-105 active:scale-95"
                >
                  Save Purchase Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────── */}
      {/* ── MODAL 2: VIEW PURCHASE DETAILS ── */}
      {/* ────────────────────────────────────────────────────────── */}
      {isViewModalOpen && selectedPurchase && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in overflow-y-auto">
          <div className="bg-white rounded-3xl border border-slate-200 max-w-3xl w-full my-8 shadow-2xl overflow-hidden animate-in zoom-in-95">
            <div className="flex items-center justify-between p-5 border-b border-slate-200 bg-slate-50/80">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-indigo-600 text-white rounded-xl">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                    <span>Purchase Transaction: {selectedPurchase.id.toUpperCase()}</span>
                    <span className="text-xs px-2 py-0.5 rounded-md font-mono bg-indigo-50 text-indigo-700 border border-indigo-200">
                      {selectedPurchase.invoiceNumber}
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500">Recorded on {selectedPurchase.purchaseDate}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsViewModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
              {/* Supplier & Voucher Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200 space-y-1.5">
                  <div className="text-[11px] font-bold uppercase text-slate-400 tracking-wider flex items-center gap-1.5">
                    <Truck className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Supplier Information</span>
                  </div>
                  <div className="text-sm font-black text-slate-900">{selectedPurchase.supplierName}</div>
                  {selectedPurchase.supplierBusiness && (
                    <div className="text-xs text-slate-600">{selectedPurchase.supplierBusiness}</div>
                  )}
                  {selectedPurchase.supplierMobile && (
                    <div className="text-xs text-slate-500">📱 +91 {selectedPurchase.supplierMobile}</div>
                  )}
                </div>

                <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200 space-y-1.5">
                  <div className="text-[11px] font-bold uppercase text-slate-400 tracking-wider flex items-center gap-1.5">
                    <PackageCheck className="w-3.5 h-3.5 text-blue-600" />
                    <span>Purchase & Stock Status</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500">Receiving:</span>
                    {selectedPurchase.receivingStatus === 'RECEIVED' ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                        Stock Received In Store
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                        Pending Dock Receiving
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500">Payment:</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        selectedPurchase.paymentStatus === 'PAID'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : selectedPurchase.paymentStatus === 'PARTIAL'
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : 'bg-rose-50 text-rose-700 border-rose-200'
                      }`}
                    >
                      {selectedPurchase.paymentStatus}
                    </span>
                  </div>
                </div>
              </div>

              {/* Items Table */}
              <div className="border border-slate-200 rounded-2xl overflow-hidden">
                <div className="bg-slate-50 p-3 font-bold text-xs text-slate-700 uppercase tracking-wider border-b border-slate-200">
                  Purchased Items ({selectedPurchase.items?.length || 1})
                </div>
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50/50 text-slate-500 text-[10px] uppercase font-bold border-b border-slate-200">
                      <th className="py-2.5 px-3">Item / Description</th>
                      <th className="py-2.5 px-3">Category</th>
                      <th className="py-2.5 px-3 text-center">Quantity</th>
                      <th className="py-2.5 px-3 text-right">Price (₹)</th>
                      <th className="py-2.5 px-3 text-right">Total (₹)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedPurchase.items && selectedPurchase.items.length > 0 ? (
                      selectedPurchase.items.map((it, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/50">
                          <td className="py-2.5 px-3 font-bold text-slate-900">{it.productName}</td>
                          <td className="py-2.5 px-3 text-slate-500">{it.category || 'General'}</td>
                          <td className="py-2.5 px-3 text-center font-bold font-mono">
                            {it.quantity} {it.unit || 'units'}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono">
                            ₹{Number(it.purchasePrice || 0).toLocaleString('en-IN')}
                          </td>
                          <td className="py-2.5 px-3 text-right font-black font-mono text-slate-900">
                            ₹{Number(it.totalAmount || 0).toLocaleString('en-IN')}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className="py-3 px-3 text-slate-600">
                          {selectedPurchase.itemsDescription || 'Kirana items'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Financial Breakdown */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex justify-between text-xs text-slate-600">
                  <span>Total Purchase Amount:</span>
                  <span className="font-black text-slate-900 font-mono">
                    ₹{Number(selectedPurchase.totalAmount || 0).toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between text-xs text-slate-600">
                  <span>Amount Paid to Date:</span>
                  <span className="font-bold text-emerald-700 font-mono">
                    ₹{Number(selectedPurchase.paidAmount || 0).toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between text-xs text-slate-900 font-bold pt-2 border-t border-slate-200">
                  <span>Remaining Outstanding Due:</span>
                  <span className="font-black text-rose-700 font-mono text-sm">
                    ₹{Number(selectedPurchase.remainingAmount || 0).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              {selectedPurchase.notes && (
                <div className="p-3 rounded-xl bg-amber-50/50 border border-amber-200/60 text-xs text-amber-900">
                  <span className="font-bold">Notes: </span>
                  {selectedPurchase.notes}
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
                <div className="flex items-center gap-2">
                  {selectedPurchase.receivingStatus === 'PENDING' && (
                    <button
                      type="button"
                      onClick={() => handleQuickReceive(selectedPurchase)}
                      className="px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs"
                    >
                      <PackageCheck className="w-3.5 h-3.5" />
                      <span>Receive Stock</span>
                    </button>
                  )}

                  {selectedPurchase.remainingAmount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsViewModalOpen(false);
                        handleOpenPaymentModal(selectedPurchase);
                      }}
                      className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs"
                    >
                      <IndianRupee className="w-3.5 h-3.5" />
                      <span>Record Payment</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsViewModalOpen(false);
                      handleOpenPrintModal(selectedPurchase);
                    }}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-1.5"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print Statement</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsViewModalOpen(false)}
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────── */}
      {/* ── MODAL 3: RECORD PAYMENT AGAINST PURCHASE ── */}
      {/* ────────────────────────────────────────────────────────── */}
      {isPaymentModalOpen && selectedPurchase && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl border border-slate-200 max-w-md w-full shadow-2xl overflow-hidden animate-in zoom-in-95">
            <div className="flex items-center justify-between p-5 border-b border-slate-200 bg-slate-50/80">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-emerald-600 text-white rounded-xl">
                  <IndianRupee className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">Record Purchase Payment</h3>
                  <p className="text-xs text-slate-500">Invoice: {selectedPurchase.invoiceNumber}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsPaymentModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitPayment} className="p-5 space-y-4">
              {paymentErrors.submit && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                  {paymentErrors.submit}
                </div>
              )}

              {/* Outstanding balance preview */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex justify-between items-center text-xs">
                <span className="text-slate-600">Total Due:</span>
                <span className="text-base font-black text-rose-700 font-mono">
                  ₹{Number(selectedPurchase.remainingAmount || 0).toLocaleString('en-IN')}
                </span>
              </div>

              {/* Payment Amount */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Payment Amount (₹) *</label>
                <input
                  type="number"
                  min="1"
                  max={selectedPurchase.remainingAmount}
                  step="0.01"
                  value={paymentForm.amount}
                  onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
                  className="w-full py-2.5 px-3 rounded-xl border border-slate-200 text-sm font-black font-mono text-slate-900 bg-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                />
                {paymentErrors.amount && (
                  <p className="text-[11px] text-rose-600 font-semibold">{paymentErrors.amount}</p>
                )}
              </div>

              {/* Payment Date & Mode */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Date *</label>
                  <input
                    type="date"
                    value={paymentForm.paymentDate}
                    onChange={(e) => setPaymentForm({ ...paymentForm, paymentDate: e.target.value })}
                    className="w-full py-2 px-2.5 rounded-xl border border-slate-200 text-xs bg-slate-50"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Mode</label>
                  <select
                    value={paymentForm.paymentMethod}
                    onChange={(e) => setPaymentForm({ ...paymentForm, paymentMethod: e.target.value })}
                    className="w-full py-2 px-2.5 rounded-xl border border-slate-200 text-xs bg-slate-50 font-semibold"
                  >
                    <option value="UPI">UPI</option>
                    <option value="CASH">Cash</option>
                    <option value="NEFT">Bank (NEFT)</option>
                    <option value="CHEQUE">Cheque</option>
                  </select>
                </div>
              </div>

              {/* Transaction Ref */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">
                  Transaction Reference <span className="text-slate-400 font-normal">(Optional)</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. UPI-AXIS-770129"
                  value={paymentForm.transactionReference}
                  onChange={(e) => setPaymentForm({ ...paymentForm, transactionReference: e.target.value })}
                  className="w-full py-2 px-3 rounded-xl border border-slate-200 text-xs"
                />
              </div>

              {/* Notes */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Notes</label>
                <input
                  type="text"
                  placeholder="Remarks"
                  value={paymentForm.notes}
                  onChange={(e) => setPaymentForm({ ...paymentForm, notes: e.target.value })}
                  className="w-full py-2 px-3 rounded-xl border border-slate-200 text-xs"
                />
              </div>

              {/* Submit Button */}
              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsPaymentModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-md shadow-emerald-600/20"
                >
                  Submit Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────── */}
      {/* ── MODAL 4: PRINT PURCHASE STATEMENT (A4 FORMAT) ── */}
      {/* ────────────────────────────────────────────────────────── */}
      {isPrintModalOpen && selectedPurchase && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in overflow-y-auto">
          <div className="bg-white rounded-3xl border border-slate-200 max-w-3xl w-full my-8 shadow-2xl overflow-hidden animate-in zoom-in-95 print:m-0 print:border-none print:shadow-none">
            {/* Toolbar */}
            <div className="flex items-center justify-between p-4 border-b border-slate-200 bg-slate-50 print:hidden">
              <span className="text-xs font-bold text-slate-700">Purchase Voucher Statement</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-600/20"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print A4 Voucher</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsPrintModalOpen(false)}
                  className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Printable Content */}
            <div className="p-8 space-y-6 text-slate-900 font-sans" id="printable-purchase-voucher">
              {/* Header */}
              <div className="flex justify-between items-start border-b-2 border-slate-900 pb-4">
                <div>
                  <h2 className="text-xl font-black tracking-tight text-slate-900">
                    HeyLane Kirana & Supermarket
                  </h2>
                  <p className="text-xs text-slate-600">Main Market Branch, Station Road, Delhi NCR - 110001</p>
                  <p className="text-xs text-slate-600">GSTIN: 07AAAAA0000A1Z5 | Phone: +91 98765 43210</p>
                </div>
                <div className="text-right">
                  <div className="inline-block px-3 py-1 bg-slate-900 text-white font-black text-xs uppercase tracking-widest rounded-md">
                    Purchase Voucher
                  </div>
                  <div className="text-xs font-bold text-slate-600 mt-1">PO ID: {selectedPurchase.id.toUpperCase()}</div>
                  <div className="text-xs text-slate-500">Date: {selectedPurchase.purchaseDate}</div>
                </div>
              </div>

              {/* Details Grid */}
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/50">
                  <div className="font-bold uppercase text-[10px] text-slate-400 mb-1">Supplier Details:</div>
                  <div className="font-bold text-slate-900 text-sm">{selectedPurchase.supplierName}</div>
                  {selectedPurchase.supplierBusiness && <div>{selectedPurchase.supplierBusiness}</div>}
                  {selectedPurchase.supplierMobile && <div>Mobile: +91 {selectedPurchase.supplierMobile}</div>}
                </div>

                <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/50 text-right">
                  <div className="font-bold uppercase text-[10px] text-slate-400 mb-1">Invoice & Payment Info:</div>
                  <div>Invoice Ref: <span className="font-mono font-bold">{selectedPurchase.invoiceNumber}</span></div>
                  <div>Receiving Status: <span className="font-bold">{selectedPurchase.receivingStatus}</span></div>
                  <div>Payment Status: <span className="font-bold">{selectedPurchase.paymentStatus}</span></div>
                </div>
              </div>

              {/* Items Table */}
              <table className="w-full text-left text-xs border border-slate-200">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 font-bold uppercase text-[10px] border-b border-slate-200">
                    <th className="py-2 px-3">#</th>
                    <th className="py-2 px-3">Item Description</th>
                    <th className="py-2 px-3">Category</th>
                    <th className="py-2 px-3 text-center">Quantity</th>
                    <th className="py-2 px-3 text-right">Rate (₹)</th>
                    <th className="py-2 px-3 text-right">Amount (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {selectedPurchase.items && selectedPurchase.items.length > 0 ? (
                    selectedPurchase.items.map((it, idx) => (
                      <tr key={idx}>
                        <td className="py-2 px-3 font-mono text-slate-500">{idx + 1}</td>
                        <td className="py-2 px-3 font-semibold">{it.productName}</td>
                        <td className="py-2 px-3 text-slate-500">{it.category}</td>
                        <td className="py-2 px-3 text-center font-mono">
                          {it.quantity} {it.unit || 'units'}
                        </td>
                        <td className="py-2 px-3 text-right font-mono">
                          ₹{Number(it.purchasePrice || 0).toLocaleString('en-IN')}
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-bold">
                          ₹{Number(it.totalAmount || 0).toLocaleString('en-IN')}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="py-2 px-3">
                        {selectedPurchase.itemsDescription}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>

              {/* Totals */}
              <div className="flex justify-end">
                <div className="w-64 space-y-1.5 text-xs">
                  <div className="flex justify-between py-1 border-b border-slate-200">
                    <span className="text-slate-600">Total Purchase:</span>
                    <span className="font-black font-mono">
                      ₹{Number(selectedPurchase.totalAmount || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200">
                    <span className="text-slate-600">Paid Amount:</span>
                    <span className="font-bold text-emerald-700 font-mono">
                      ₹{Number(selectedPurchase.paidAmount || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex justify-between py-1 font-bold text-slate-900 border-b-2 border-slate-900">
                    <span>Balance Due:</span>
                    <span className="font-black text-rose-700 font-mono">
                      ₹{Number(selectedPurchase.remainingAmount || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              </div>

              {/* Signatures */}
              <div className="pt-12 grid grid-cols-2 gap-8 text-xs text-center border-t border-dashed border-slate-300">
                <div>
                  <div className="border-t border-slate-400 pt-1 font-bold text-slate-700">
                    Goods Received by Store Keeper
                  </div>
                </div>
                <div>
                  <div className="border-t border-slate-400 pt-1 font-bold text-slate-700">
                    Authorized Signatory / Store Manager
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────── */}
      {/* ── MODAL 5: EDIT PURCHASE RECORD ── */}
      {/* ────────────────────────────────────────────────────────── */}
      {isEditModalOpen && selectedPurchase && editForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in overflow-y-auto">
          <div className="bg-white rounded-3xl border border-slate-200 max-w-2xl w-full shadow-2xl overflow-hidden animate-in zoom-in-95">
            <div className="flex items-center justify-between p-5 border-b border-slate-200 bg-slate-50/80">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-amber-600 text-white rounded-xl">
                  <Edit className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">Edit Purchase: {selectedPurchase.id.toUpperCase()}</h3>
                  <p className="text-xs text-slate-500">Update invoice number, date, items, or notes</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditPurchase} className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
              {editErrors.submit && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                  {editErrors.submit}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Invoice Number</label>
                  <input
                    type="text"
                    value={editForm.invoiceNumber}
                    onChange={(e) => setEditForm({ ...editForm, invoiceNumber: e.target.value })}
                    className="w-full py-2 px-3 rounded-xl border border-slate-200 text-xs font-medium"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Purchase Date</label>
                  <input
                    type="date"
                    value={editForm.purchaseDate}
                    onChange={(e) => setEditForm({ ...editForm, purchaseDate: e.target.value })}
                    className="w-full py-2 px-3 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
              </div>

              {/* Edit Items List */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700">Items & Quantities</label>
                <div className="space-y-2 border border-slate-200 rounded-xl p-3 bg-slate-50/50">
                  {editForm.items.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-2 bg-white p-2 rounded-lg border border-slate-200">
                      <div className="flex-1 font-bold text-xs truncate">{item.productName}</div>
                      <div className="flex items-center gap-1 w-20">
                        <input
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(e) => {
                            const newQty = Number(e.target.value) || 1;
                            const updatedItems = [...editForm.items];
                            updatedItems[idx].quantity = newQty;
                            updatedItems[idx].totalAmount = newQty * (Number(updatedItems[idx].purchasePrice) || 0);
                            setEditForm({ ...editForm, items: updatedItems });
                          }}
                          className="w-full py-1 px-1.5 rounded border border-slate-200 text-xs text-center font-mono font-bold"
                        />
                        <span className="text-[10px] text-slate-400">{item.unit || 'pcs'}</span>
                      </div>
                      <div className="w-24">
                        <input
                          type="number"
                          min="0"
                          value={item.purchasePrice}
                          onChange={(e) => {
                            const newPrice = Number(e.target.value) || 0;
                            const updatedItems = [...editForm.items];
                            updatedItems[idx].purchasePrice = newPrice;
                            updatedItems[idx].totalAmount = (Number(updatedItems[idx].quantity) || 1) * newPrice;
                            setEditForm({ ...editForm, items: updatedItems });
                          }}
                          className="w-full py-1 px-1.5 rounded border border-slate-200 text-xs text-right font-mono font-bold"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Notes */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Notes / Remarks</label>
                <textarea
                  rows={2}
                  value={editForm.notes}
                  onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs"
                />
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black shadow-md shadow-amber-600/20"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

