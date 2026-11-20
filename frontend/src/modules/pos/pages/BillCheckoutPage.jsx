import { tenantStorageKey } from '@/shared/api/tenantStorage';
import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import {
  Receipt,
  UtensilsCrossed,
  CreditCard,
  DollarSign,
  QrCode,
  Printer,
  Download,
  Share2,
  CheckCircle2,
  ArrowLeft,
  Plus,
  Minus,
  Trash2,
  Percent,
  Check,
  RotateCcw,
  Coffee,
  X,
  Phone,
  User,
  ShieldCheck,
  ChevronDown,
  Building2,
  Sparkles,
  ShoppingBag
} from 'lucide-react';
import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';
import { restaurantApi } from '@/modules/restaurant/api/restaurantApi';

export default function BillCheckoutPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { getActiveBranch } = useMockSessionStore();
  const activeBranch = getActiveBranch();

  // All tables from storage
  const [allTables, setAllTables] = useState([]);

  // Active bill data
  const [selectedTableId, setSelectedTableId] = useState('');
  const [currentTable, setCurrentTable] = useState(null);
  const [billItems, setBillItems] = useState([]);
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerName, setCustomerName] = useState('');

  // Discount & Tax settings
  const [discountType, setDiscountType] = useState('PERCENT'); // 'PERCENT' | 'FLAT'
  const [discountValue, setDiscountValue] = useState(0); // 0, 5, 10, 15, 20 etc.
  const [applyGst, setApplyGst] = useState(true);
  const [gstRate, setGstRate] = useState(() => {
    try {
      const saved = localStorage.getItem('heylane_pos_default_gst');
      return saved !== null ? Number(saved) : 5;
    } catch {
      return 5;
    }
  });
  const [packagingCharge, setPackagingCharge] = useState(0);

  const handleGstRateChange = (val) => {
    const rate = Math.max(0, Number(val) || 0);
    setGstRate(rate);
    setApplyGst(rate > 0);
    try {
      localStorage.setItem('heylane_pos_default_gst', String(rate));
    } catch {}
  };

  // Payment method
  const [paymentMode, setPaymentMode] = useState('CASH'); // 'CASH' | 'UPI' | 'CARD'
  const [cashTendered, setCashTendered] = useState('');
  const [upiQrDataUrl, setUpiQrDataUrl] = useState('');

  // Generated receipt modal
  const [finalReceipt, setFinalReceipt] = useState(null);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // ── LOAD TABLES & PENDING BILL ──
  useEffect(() => {
    let tablesList = [];
    try {
      const stored = localStorage.getItem(tenantStorageKey('heylane_cafe_tables')) ||
                     localStorage.getItem(tenantStorageKey('heylane_restaurant_tables'));
      if (stored) {
        tablesList = JSON.parse(stored).filter((t) => t.id && !t.id.startsWith('tbl-'));
      }
    } catch {}

    setAllTables(tablesList);

    // Fetch fresh real tables from backend API
    if (activeBranch?.id) {
      restaurantApi.getTables({ branchId: activeBranch.id })
        .then((res) => {
          const list = Array.isArray(res?.data) ? res.data : (Array.isArray(res) ? res : []);
          const cleanTables = list.map((t) => ({
            id: t.id,
            code: t.code || t.name.replace(/[^0-9]/g, '') || 'T',
            name: t.name,
            seats: Number(t.capacity) || Number(t.seats) || 4,
            capacity: Number(t.capacity) || 4,
            area: t.area || 'Dining Floor',
            status: t.status || (t.activeOrder ? 'OCCUPIED' : 'AVAILABLE'),
            activeOrder: t.activeOrder || null,
            activeSession: t.activeSession || null
          }));
          setAllTables(cleanTables);
          try {
            localStorage.setItem(tenantStorageKey('heylane_cafe_tables'), JSON.stringify(cleanTables));
            localStorage.setItem(tenantStorageKey('heylane_restaurant_tables'), JSON.stringify(cleanTables));
          } catch {}
        })
        .catch((e) => console.warn('Could not refresh tables in BillCheckout:', e));
    }

    // Check if table passed via query param or pending_bill
    const paramTableId = searchParams.get('tableId');
    const pendingRaw = localStorage.getItem(tenantStorageKey('heylane_pending_bill'));
    let loadedFromPending = false;

    if (pendingRaw) {
      try {
        const pending = JSON.parse(pendingRaw);
        if (!paramTableId || pending.tableId === paramTableId) {
          setSelectedTableId(pending.tableId);
          setCurrentTable({
            id: pending.tableId,
            name: pending.tableName,
            area: pending.area,
            kotId: pending.kotId,
            guestCount: pending.guestCount
          });
          setBillItems(pending.items || []);
          if (pending.customerName) {
            setCustomerName(pending.customerName);
          }
          if (pending.customerPhone) {
            setCustomerPhone(pending.customerPhone);
          }
          if (pending.gstRate !== undefined && pending.gstRate !== null) {
            const parsed = Number(pending.gstRate);
            setGstRate(parsed);
            setApplyGst(parsed > 0);
          }
          loadedFromPending = true;
        }
      } catch {}
    }

    if (!loadedFromPending && paramTableId && tablesList.length > 0) {
      const found = tablesList.find((t) => t.id === paramTableId);
      if (found) {
        setSelectedTableId(found.id);
        setCurrentTable(found);
        if (found.activeOrder?.items) {
          setBillItems(found.activeOrder.items);
        }
        if (found.activeOrder?.customerName) {
          setCustomerName(found.activeOrder.customerName);
        }
        if (found.activeOrder?.customerPhone) {
          setCustomerPhone(found.activeOrder.customerPhone);
        }
      }
    } else if (!loadedFromPending && tablesList.length > 0) {
      // Default to first occupied table if available
      const firstOccupied = tablesList.find((t) => t.status === 'OCCUPIED' && t.activeOrder?.items?.length > 0);
      if (firstOccupied) {
        setSelectedTableId(firstOccupied.id);
        setCurrentTable(firstOccupied);
        setBillItems(firstOccupied.activeOrder.items || []);
      }
    }
  }, [searchParams]);

  // Handle switching table from dropdown
  const handleSelectTable = (tableId) => {
    setSelectedTableId(tableId);
    if (!tableId || tableId === 'COUNTER') {
      try {
        const pendingRaw = localStorage.getItem(tenantStorageKey('heylane_pending_bill'));
        if (pendingRaw) {
          const pending = JSON.parse(pendingRaw);
          if (pending.tableId === 'COUNTER') {
            setCurrentTable({
              id: 'COUNTER',
              name: pending.tableName || 'Takeaway / Counter Sale',
              area: pending.area || 'Takeaway',
              kotId: pending.kotId,
              guestCount: 1
            });
            setBillItems(pending.items || []);
            if (pending.customerPhone) setCustomerPhone(pending.customerPhone);
            if (pending.gstRate !== undefined && pending.gstRate !== null) {
              const parsed = Number(pending.gstRate);
              setGstRate(parsed);
              setApplyGst(parsed > 0);
            }
            return;
          }
        }
      } catch {}
      setCurrentTable({ id: 'COUNTER', name: 'Takeaway / Counter Sale', area: 'Takeaway' });
      setBillItems([]);
      return;
    }

    const found = allTables.find((t) => t.id === tableId);
    if (found) {
      setCurrentTable(found);
      if (found.activeOrder?.items) {
        setBillItems(found.activeOrder.items);
      } else {
        setBillItems([]);
      }
      if (found.activeOrder?.customerName) {
        setCustomerName(found.activeOrder.customerName);
      }
      if (found.activeOrder?.customerPhone) {
        setCustomerPhone(found.activeOrder.customerPhone);
      }
    }
  };

  // Modify item quantity
  const handleUpdateItemQty = (index, delta) => {
    const updated = [...billItems];
    const newQty = updated[index].qty + delta;
    if (newQty <= 0) {
      updated.splice(index, 1);
    } else {
      updated[index] = { ...updated[index], qty: newQty };
    }
    setBillItems(updated);
  };

  // ── FINANCIAL CALCULATIONS ──
  const subtotal = billItems.reduce((sum, item) => sum + (Number(item.price) || 0) * (Number(item.qty) || 1), 0);

  const discountAmount =
    discountType === 'PERCENT'
      ? Math.round((subtotal * (Number(discountValue) || 0)) / 100)
      : Math.min(subtotal, Math.max(0, Number(discountValue) || 0));

  const taxableAmount = Math.max(0, subtotal - discountAmount);

  const currentGstRate = applyGst ? Math.max(0, Number(gstRate) || 0) : 0;
  const gstAmount = Math.round((taxableAmount * currentGstRate) / 100);
  const halfRate = (currentGstRate / 2).toFixed(1);
  const cgstAmount = (gstAmount / 2).toFixed(2);
  const sgstAmount = (gstAmount / 2).toFixed(2);

  const grandTotal = Math.round(taxableAmount + gstAmount + (Number(packagingCharge) || 0));

  // Change return for cash
  const changeDue = Math.max(0, (Number(cashTendered) || 0) - grandTotal);

  // Generate UPI QR Code dynamically whenever Grand Total updates
  useEffect(() => {
    if (paymentMode === 'UPI' && grandTotal > 0) {
      const upiLink = `upi://pay?pa=billing@heylane&pn=HeyLane+Cafe&am=${grandTotal}.00&cu=INR&tn=Bill_${currentTable?.name || 'Walkin'}`;
      QRCode.toDataURL(upiLink, {
        width: 200,
        margin: 2,
        color: { dark: '#0f172a', light: '#ffffff' }
      })
        .then((url) => setUpiQrDataUrl(url))
        .catch(() => {});
    }
  }, [paymentMode, grandTotal, currentTable]);

  // ── CLICK "PAYMENT SUCCESS" BUTTON ──
  const handlePaymentSuccess = async () => {
    if (billItems.length === 0) {
      alert('Cannot process payment on an empty bill.');
      return;
    }

    setIsProcessingPayment(true);

    const now = new Date();
    const invoiceNo = `INV-${now.getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const receiptPayload = {
      invoiceNo,
      date: now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      time: now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }),
      branchName: activeBranch?.name || 'HeyLane Café & Lounge',
      gstin: '29ABCDE1234F1Z5',
      address: 'Shop 4-5, Ground Floor, Central Square, Bengaluru - 560001',
      phone: '+91 98765 43210',
      tableName: currentTable?.name || 'Counter Sale',
      area: currentTable?.area || 'Dine-In',
      customerPhone: customerPhone || 'Walk-in Guest',
      customerName: customerName || 'Valued Customer',
      cashier: 'Owner / Cashier',
      items: billItems,
      subtotal,
      discountAmount,
      discountPercent: discountType === 'PERCENT' ? discountValue : 0,
      taxableAmount,
      gstRate: currentGstRate,
      gstAmount,
      cgstAmount,
      sgstAmount,
      packagingCharge,
      grandTotal,
      paymentMode,
      cashTendered: paymentMode === 'CASH' ? Number(cashTendered) || grandTotal : null,
      changeDue: paymentMode === 'CASH' ? changeDue : null
    };

    // 1. FREE THE TABLE (Mark as AVAILABLE and clear active order)
    if (selectedTableId && selectedTableId !== 'COUNTER') {
      try {
        const stored = localStorage.getItem(tenantStorageKey('heylane_cafe_tables'));
        if (stored) {
          const parsed = JSON.parse(stored);
          const updated = parsed.map((t) =>
            t.id === selectedTableId
              ? { ...t, status: 'AVAILABLE', activeOrder: null }
              : t
          );
          localStorage.setItem(tenantStorageKey('heylane_cafe_tables'), JSON.stringify(updated));
          localStorage.setItem(tenantStorageKey('heylane_restaurant_tables'), JSON.stringify(updated));
        }

        // Call backend API to free table
        await restaurantApi.updateTableStatus(selectedTableId, 'AVAILABLE').catch(() => {});
      } catch (err) {
        console.warn('Free table notice:', err);
      }

      // 2. Mark order as settled in live orders
      try {
        const liveOrders = JSON.parse(localStorage.getItem(tenantStorageKey('heylane_live_orders')) || '[]');
        const updatedLive = liveOrders.map((lo) =>
          lo.table === currentTable?.name ? { ...lo, status: 'SERVED' } : lo
        );
        localStorage.setItem(tenantStorageKey('heylane_live_orders'), JSON.stringify(updatedLive));
      } catch {}
    }

    // 3. Save completed invoice to storage
    try {
      const invoices = JSON.parse(localStorage.getItem(tenantStorageKey('heylane_invoices')) || '[]');
      localStorage.setItem(tenantStorageKey('heylane_invoices'), JSON.stringify([receiptPayload, ...invoices]));
    } catch {}

    // 4. Settle bill in backend API
    try {
      await restaurantApi.settleBill({
        tableId: selectedTableId && selectedTableId !== 'COUNTER' ? selectedTableId : undefined,
        invoiceNo,
        grandTotal,
        paymentMode,
        customerPhone,
        customerName,
        branchId: activeBranch?.id
      });
    } catch (e) {
      console.warn('Could not settle bill via API:', e);
    }

    // Clear pending bill
    localStorage.removeItem(tenantStorageKey('heylane_pending_bill'));

    // Cross-tab broadcast
    window.dispatchEvent(new Event('heylane_table_updated'));
    window.dispatchEvent(new Event('storage'));

    setIsProcessingPayment(false);
    setFinalReceipt(receiptPayload);
    showToast(`✓ Payment Success! Invoice ${invoiceNo} generated.`);
  };

  // Start Next Bill / Reset
  const handleStartNewBill = () => {
    setFinalReceipt(null);
    setBillItems([]);
    setCustomerPhone('');
    setCustomerName('');
    setDiscountValue(0);
    setCashTendered('');
    navigate('/pos/tables');
  };

  // Print Receipt Action
  const handlePrintReceipt = () => {
    window.print();
  };

  // Download Receipt PDF Action
  const handleDownloadReceiptPdf = (receipt = finalReceipt) => {
    if (!receipt) return;
    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: [80, 200]
      });
      const pageWidth = 80;
      let y = 10;

      // Header: Store Name
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.text((receipt.branchName || 'CAFE & LOUNGE').toUpperCase(), pageWidth / 2, y, { align: 'center' });
      y += 5;

      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.text('OFFICIAL GST / TAX INVOICE', pageWidth / 2, y, { align: 'center' });
      y += 4;
      if (receipt.address) {
        doc.text(receipt.address.slice(0, 42), pageWidth / 2, y, { align: 'center' });
        y += 4;
      }
      if (receipt.gstin) {
        doc.setFont('helvetica', 'bold');
        doc.text(`GSTIN: ${receipt.gstin}`, pageWidth / 2, y, { align: 'center' });
        y += 5;
      }

      // Divider
      doc.setDrawColor(180, 180, 180);
      doc.setLineDashPattern([1, 1], 0);
      doc.line(5, y, pageWidth - 5, y);
      y += 5;

      // Invoice info
      doc.setFontSize(8);
      doc.setFont('helvetica', 'bold');
      doc.text(`Invoice No: ${receipt.invoiceNo}`, 5, y);
      y += 4;
      doc.text(`Table: ${receipt.tableName || 'Counter'} (${receipt.area || 'Dine-In'})`, 5, y);
      y += 4;

      doc.setFont('helvetica', 'normal');
      doc.text(`Date & Time: ${receipt.date} • ${receipt.time}`, 5, y);
      y += 4;

      if (receipt.customerName && receipt.customerName !== 'Valued Customer' && receipt.customerName !== 'Walk-in Guest') {
        doc.text(`Customer: ${receipt.customerName}`, 5, y);
        y += 4;
      }
      if (receipt.customerPhone && receipt.customerPhone !== 'Walk-in Guest') {
        doc.text(`Customer Phone: ${receipt.customerPhone}`, 5, y);
        y += 4;
      }
      doc.text(`Payment Mode: ${receipt.paymentMode} (PAID)`, 5, y);
      y += 5;

      // Items Table Header
      doc.line(5, y, pageWidth - 5, y);
      y += 4;
      doc.setFont('helvetica', 'bold');
      doc.text('ITEM', 5, y);
      doc.text('QTY', 42, y, { align: 'right' });
      doc.text('RATE', 58, y, { align: 'right' });
      doc.text('TOTAL', pageWidth - 5, y, { align: 'right' });
      y += 2;
      doc.line(5, y, pageWidth - 5, y);
      y += 4;

      // Items Rows
      doc.setFont('helvetica', 'normal');
      const itemsList = receipt.items || [];
      itemsList.forEach((it) => {
        const qty = Number(it.quantity || it.qty || 1);
        const price = Number(it.price || 0);
        const itemLinePrice = price * qty;
        const itemName = doc.splitTextToSize(String(it.name || it.title || 'Item'), 28)[0];
        doc.text(itemName, 5, y);
        doc.text(`${qty}`, 42, y, { align: 'right' });
        doc.text(`${price.toFixed(0)}`, 58, y, { align: 'right' });
        doc.text(`${itemLinePrice.toFixed(0)}`, pageWidth - 5, y, { align: 'right' });
        y += 4.5;
      });

      // Divider
      doc.line(5, y, pageWidth - 5, y);
      y += 5;

      // Financials
      doc.setFont('helvetica', 'normal');
      doc.text('Subtotal:', 5, y);
      doc.text(`Rs. ${Number(receipt.subtotal || 0).toFixed(2)}`, pageWidth - 5, y, { align: 'right' });
      y += 4;

      if (receipt.discountAmount > 0) {
        doc.text(`Discount:`, 5, y);
        doc.text(`-Rs. ${Number(receipt.discountAmount || 0).toFixed(2)}`, pageWidth - 5, y, { align: 'right' });
        y += 4;
      }

      if (receipt.gstAmount > 0) {
        doc.text(`CGST (${((receipt.gstRate || 0) / 2).toFixed(1)}%):`, 5, y);
        doc.text(`Rs. ${receipt.cgstAmount || (receipt.gstAmount / 2).toFixed(2)}`, pageWidth - 5, y, { align: 'right' });
        y += 4;
        doc.text(`SGST (${((receipt.gstRate || 0) / 2).toFixed(1)}%):`, 5, y);
        doc.text(`Rs. ${receipt.sgstAmount || (receipt.gstAmount / 2).toFixed(2)}`, pageWidth - 5, y, { align: 'right' });
        y += 4;
      }

      // Grand Total
      doc.line(5, y, pageWidth - 5, y);
      y += 5;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.text('GRAND TOTAL:', 5, y);
      doc.text(`Rs. ${Number(receipt.grandTotal || 0).toFixed(2)}`, pageWidth - 5, y, { align: 'right' });
      y += 7;

      // Footer
      doc.setFontSize(7.5);
      doc.setFont('helvetica', 'normal');
      doc.text('Thank you for dining with us!', pageWidth / 2, y, { align: 'center' });
      y += 3.5;
      doc.text('Please visit again • Have a great day!', pageWidth / 2, y, { align: 'center' });

      doc.save(`Bill_${receipt.invoiceNo}.pdf`);
    } catch (e) {
      console.error('Failed to generate PDF:', e);
      window.print();
    }
  };

  const occupiedTablesList = allTables.filter((t) => t.status === 'OCCUPIED');

  return (
    <div className="w-full min-h-screen bg-slate-50 text-slate-900 p-4 sm:p-6 lg:p-8 pb-28 font-sans select-none antialiased overflow-y-auto">
      {/* ── BREADCRUMB & HEADER ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-400 mb-1.5">
            <span className="text-amber-700 font-bold">☕ Café Operations</span>
            <span>/</span>
            <span>2. POS & Billing System</span>
            <span>/</span>
            <span className="text-slate-700 font-bold">Bill (Checkout)</span>
          </div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Create Final Bill & Payment
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-extrabold uppercase">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              GST Tax Billing
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Apply discounts, configure GST taxes, select payment method, and click <strong>Payment Success</strong> to issue the receipt.
          </p>
        </div>

        {/* Navigation Quick Links */}
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            onClick={() => navigate('/pos/tables')}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-100 border border-slate-200 text-slate-800 text-xs sm:text-sm font-bold rounded-xl shadow-2xs transition-colors"
          >
            <UtensilsCrossed className="w-4 h-4 text-emerald-600" />
            <span>Tables</span>
          </button>

          <button
            onClick={() => navigate('/pos/items')}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-100 border border-slate-200 text-slate-800 text-xs sm:text-sm font-bold rounded-xl shadow-2xs transition-colors"
          >
            <ShoppingBag className="w-4 h-4 text-emerald-600" />
            <span>Items (Counter Menu)</span>
          </button>

          <button
            onClick={() => navigate('/pos/history')}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-purple-50 hover:bg-purple-100 border border-purple-200 text-purple-900 text-xs sm:text-sm font-bold rounded-xl shadow-2xs transition-colors"
          >
            <Receipt className="w-4 h-4 text-purple-600" />
            <span>Bill History</span>
          </button>
        </div>
      </div>

      {/* ── TOAST ALERT ── */}
      {toastMessage && (
        <div className="mb-5 p-3.5 bg-emerald-600 text-white rounded-2xl flex items-center justify-center gap-2 text-xs sm:text-sm font-bold shadow-md animate-in fade-in slide-in-from-top-1">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ── TABLE SWITCHER QUICK BAR ── */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 mb-6 flex flex-wrap items-center justify-between gap-4 shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 font-bold">
            <UtensilsCrossed className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              Currently Billing:
            </span>
            <div className="flex items-center gap-2">
              <span className="text-base font-extrabold text-slate-900">
                {currentTable?.name || 'No Table Selected'}
              </span>
              {currentTable?.area && (
                <span className="px-2 py-0.2 rounded-md bg-slate-100 text-[10px] font-bold text-slate-700">
                  {currentTable.area}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Dropdown to switch to another occupied table directly */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-500">Switch Table:</span>
          <select
            value={selectedTableId}
            onChange={(e) => handleSelectTable(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-emerald-600"
          >
            {occupiedTablesList.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} (₹{t.activeOrder?.total || 0})
              </option>
            ))}
            <option value="COUNTER">Walk-in Counter (Direct Bill)</option>
          </select>
        </div>
      </div>

      {/* ── MAIN TWO-COLUMN BILLING LAYOUT ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ════════ LEFT COLUMN (7 COLS): ITEMS & ADJUSTMENTS ════════ */}
        <div className="lg:col-span-7 space-y-5">
          {/* 1. Customer Information Card */}
          <div className="bg-white border border-slate-200/90 rounded-3xl p-5 shadow-xs space-y-3">
            <span className="text-xs font-extrabold text-slate-800 uppercase tracking-wider block">
              Customer Information
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Customer Mobile (Optional)
                </label>
                <div className="relative">
                  <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="tel"
                    placeholder="e.g. 98765 43210"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Customer Name (Optional)
                </label>
                <div className="relative">
                  <User className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    placeholder="e.g. Rahul Sharma"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 transition-colors"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 2. Order Items Table Card */}
          <div className="bg-white border border-slate-200/90 rounded-3xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <span className="text-xs font-extrabold text-slate-800 uppercase tracking-wider">
                Bill Items ({billItems.length})
              </span>
              <span className="text-xs font-mono font-bold text-slate-500">
                Subtotal: ₹{subtotal}
              </span>
            </div>

            {billItems.length === 0 ? (
              <div className="py-12 text-center text-slate-400">
                <Coffee className="w-10 h-10 mx-auto mb-2 text-slate-300" />
                <p className="text-xs font-bold text-slate-700">No items on this bill</p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Select a table from the Tables section to load its ordered dishes.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {billItems.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-slate-50 border border-slate-200/80 rounded-2xl flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => handleUpdateItemQty(idx, -1)}
                          className="w-6 h-6 rounded-lg bg-white border border-slate-200 flex items-center justify-center font-bold text-slate-700 hover:bg-slate-100"
                        >
                          -
                        </button>
                        <span className="font-mono font-black text-slate-900 w-5 text-center">
                          {item.qty}
                        </span>
                        <button
                          onClick={() => handleUpdateItemQty(idx, 1)}
                          className="w-6 h-6 rounded-lg bg-white border border-slate-200 flex items-center justify-center font-bold text-slate-700 hover:bg-slate-100"
                        >
                          +
                        </button>
                      </div>

                      <div className="truncate">
                        <span className="font-extrabold text-slate-900 truncate block">
                          {item.name}
                        </span>
                        <span className="text-[11px] text-slate-500 font-mono">
                          ₹{item.price} each
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono font-black text-slate-900 text-sm">
                        ₹{item.price * item.qty}
                      </span>
                      <button
                        onClick={() => handleUpdateItemQty(idx, -item.qty)}
                        className="text-slate-400 hover:text-rose-600 p-1"
                        title="Remove item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 3. Discount & Tax Adjustments Card */}
          <div className="bg-white border border-slate-200/90 rounded-3xl p-5 shadow-xs space-y-4">
            <span className="text-xs font-extrabold text-slate-800 uppercase tracking-wider block">
              Discounts & Tax Configuration
            </span>

            {/* Discount Quick Pills */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-[11px] font-bold text-slate-600">
                  Discount Options
                </label>
                {discountAmount > 0 && (
                  <span className="text-xs font-bold text-emerald-600">
                    -₹{discountAmount} Off
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {[0, 5, 10, 15, 20].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => {
                      setDiscountType('PERCENT');
                      setDiscountValue(pct);
                    }}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                      discountType === 'PERCENT' && discountValue === pct
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                    }`}
                  >
                    {pct === 0 ? 'No Discount' : `${pct}% Off`}
                  </button>
                ))}

                {/* Custom Flat Discount Input */}
                <div className="flex items-center gap-1.5 ml-auto">
                  <span className="text-[11px] font-semibold text-slate-500">Flat:</span>
                  <div className="relative w-24">
                    <span className="text-xs font-bold text-slate-400 absolute left-2 top-1.5">₹</span>
                    <input
                      type="number"
                      min="0"
                      placeholder="0"
                      value={discountType === 'FLAT' ? discountValue : ''}
                      onChange={(e) => {
                        setDiscountType('FLAT');
                        setDiscountValue(Number(e.target.value) || 0);
                      }}
                      className="w-full pl-6 pr-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* GST Tax Configuration - Manual % Control */}
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                    <span>GST Tax Rate:</span>
                    <span className="px-2 py-0.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-black">
                      {applyGst ? `${gstRate}%` : '0% (Exempt)'}
                    </span>
                  </span>
                  <span className="text-[11px] text-slate-500 font-medium">
                    {applyGst && Number(gstRate) > 0 ? (
                      <>Split into CGST ({halfRate}%) + SGST ({halfRate}%)</>
                    ) : (
                      'Tax exempt order (No GST charged)'
                    )}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (applyGst) {
                      setApplyGst(false);
                    } else {
                      setApplyGst(true);
                      if (Number(gstRate) === 0) setGstRate(5);
                    }
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all ${
                    applyGst
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {applyGst ? '✓ GST Enabled' : 'Tax Exempt (0%)'}
                </button>
              </div>

              {/* GST Preset Buttons & Manual Input Box */}
              {applyGst && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {[0, 5, 12, 18, 28].map((rate) => (
                    <button
                      key={rate}
                      type="button"
                      onClick={() => handleGstRateChange(rate)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all ${
                        Number(gstRate) === rate
                          ? 'bg-slate-900 text-white shadow-xs'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                      }`}
                    >
                      {rate === 0 ? '0%' : `${rate}%`}
                    </button>
                  ))}

                  {/* Manual Cashier GST % Input */}
                  <div className="flex items-center gap-1.5 ml-auto">
                    <span className="text-xs font-bold text-slate-600">Manual GST:</span>
                    <div className="relative w-24">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.5"
                        placeholder="0"
                        value={gstRate}
                        onChange={(e) => handleGstRateChange(e.target.value)}
                        className="w-full pr-6 pl-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-black text-slate-900 text-center focus:outline-none focus:bg-white focus:border-emerald-600 transition-colors"
                      />
                      <span className="absolute right-2 top-1.5 text-xs font-bold text-slate-400">%</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ════════ RIGHT COLUMN (5 COLS): PAYMENT & FINAL SUMMARY ════════ */}
        <div className="lg:col-span-5 space-y-5">
          {/* Final Bill Breakdown Card */}
          <div className="bg-white border-2 border-slate-200/90 rounded-3xl p-6 shadow-sm space-y-4">
            <span className="text-xs font-extrabold text-slate-800 uppercase tracking-wider block pb-2 border-b border-slate-100">
              Payment & Settlement
            </span>

            {/* Financial Details */}
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between text-slate-500">
                <span>Items Subtotal</span>
                <span className="font-mono font-bold text-slate-800">₹{subtotal.toFixed(2)}</span>
              </div>

              {discountAmount > 0 && (
                <div className="flex items-center justify-between text-emerald-600 font-bold">
                  <span>Discount</span>
                  <span className="font-mono">-₹{discountAmount.toFixed(2)}</span>
                </div>
              )}

              <div className="flex items-center justify-between text-slate-500">
                <span>Taxable Amount</span>
                <span className="font-mono font-bold text-slate-800">₹{taxableAmount.toFixed(2)}</span>
              </div>

              {applyGst && currentGstRate > 0 && (
                <>
                  <div className="flex items-center justify-between text-slate-500 text-[11px]">
                    <span>CGST ({halfRate}%)</span>
                    <span className="font-mono font-bold text-slate-700">₹{cgstAmount}</span>
                  </div>
                  <div className="flex items-center justify-between text-slate-500 text-[11px]">
                    <span>SGST ({halfRate}%)</span>
                    <span className="font-mono font-bold text-slate-700">₹{sgstAmount}</span>
                  </div>
                </>
              )}

              {/* Grand Total */}
              <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-slate-500 block uppercase">Grand Total Due</span>
                  <span className="text-[10px] text-emerald-600 font-bold">Incl. all taxes</span>
                </div>
                <div className="text-right">
                  <span className="text-2xl sm:text-3xl font-black text-slate-900 font-mono tracking-tight text-emerald-700">
                    ₹{grandTotal}
                  </span>
                </div>
              </div>
            </div>

            {/* Payment Method Selector */}
            <div className="pt-3 border-t border-slate-100 space-y-2.5">
              <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                Select Payment Method
              </label>

              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'CASH', label: 'Cash', icon: DollarSign },
                  { id: 'UPI', label: 'UPI / QR', icon: QrCode },
                  { id: 'CARD', label: 'Card Swipe', icon: CreditCard }
                ].map((m) => {
                  const Icon = m.icon;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setPaymentMode(m.id)}
                      className={`py-2.5 px-2 rounded-2xl flex flex-col items-center justify-center gap-1 text-xs font-bold border transition-all ${
                        paymentMode === m.id
                          ? 'bg-slate-900 border-slate-900 text-white shadow-xs'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{m.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* CASH TENDER CONTROLS */}
              {paymentMode === 'CASH' && (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl space-y-2 animate-in fade-in">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-600">Cash Received (₹):</span>
                    <input
                      type="number"
                      placeholder={grandTotal.toString()}
                      value={cashTendered}
                      onChange={(e) => setCashTendered(e.target.value)}
                      className="w-28 px-2.5 py-1 bg-white border border-slate-300 rounded-lg text-right font-mono font-extrabold text-sm text-slate-900 focus:outline-none focus:border-emerald-600"
                    />
                  </div>

                  {changeDue > 0 && (
                    <div className="p-2 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between text-xs">
                      <span className="font-bold text-emerald-800">Change to return:</span>
                      <span className="font-mono font-black text-emerald-700 text-sm">₹{changeDue}</span>
                    </div>
                  )}
                </div>
              )}

              {/* UPI DYNAMIC QR SCAN */}
              {paymentMode === 'UPI' && (
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl text-center space-y-2 animate-in fade-in">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                    Customer Can Scan at Counter:
                  </span>
                  {upiQrDataUrl ? (
                    <img
                      src={upiQrDataUrl}
                      alt="UPI QR Code"
                      className="w-36 h-36 mx-auto bg-white p-2 rounded-xl border border-slate-200 shadow-2xs"
                    />
                  ) : (
                    <div className="w-36 h-36 mx-auto bg-white rounded-xl flex items-center justify-center text-slate-400">
                      Generating...
                    </div>
                  )}
                  <p className="text-[11px] font-semibold text-slate-600">
                    Supports Google Pay, PhonePe, Paytm, BHIM
                  </p>
                </div>
              )}
            </div>

            {/* ── THE PROMINENT "PAYMENT SUCCESS" BUTTON ── */}
            <button
              onClick={handlePaymentSuccess}
              disabled={billItems.length === 0 || isProcessingPayment}
              className="w-full py-4 bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 disabled:opacity-50 text-white text-sm sm:text-base font-black rounded-2xl shadow-lg shadow-emerald-950/20 flex items-center justify-center gap-2 transition-all transform active:scale-98 tracking-wide uppercase"
            >
              <CheckCircle2 className="w-5 h-5 stroke-[2.5]" />
              <span>
                {isProcessingPayment ? 'Processing...' : 'Payment Success (Create Receipt)'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* ── FINAL BILL RECEIPT MODAL (UPON CLICKING PAYMENT SUCCESS) ── */}
      {finalReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-md p-6 shadow-2xl relative text-slate-900 max-h-[95vh] overflow-y-auto">
            <button
              onClick={() => setFinalReceipt(null)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-700 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Thermal Tax Receipt Paper Preview */}
            <div
              id="printable-tax-receipt"
              className="bg-white text-slate-900 p-5 rounded-2xl border-2 border-slate-200 shadow-inner font-mono text-xs space-y-3"
            >
              {/* Header */}
              <div className="text-center pb-3 border-b-2 border-dashed border-slate-300">
                <h3 className="font-black text-base text-slate-900 tracking-tight">
                  {finalReceipt.branchName}
                </h3>
                <p className="text-[10px] text-slate-500">{finalReceipt.address}</p>
                <p className="text-[10px] text-slate-500">Phone: {finalReceipt.phone}</p>
                <p className="text-[10px] text-slate-600 font-bold mt-1">GSTIN: {finalReceipt.gstin}</p>
                <span className="inline-block px-2 py-0.5 rounded bg-slate-100 text-[9px] font-black uppercase mt-1">
                  Tax Invoice
                </span>
              </div>

              {/* Invoice Meta */}
              <div className="text-[11px] space-y-0.5 text-slate-700 pb-2 border-b border-dashed border-slate-200">
                <div className="flex justify-between">
                  <span>Invoice No:</span>
                  <span className="font-bold">{finalReceipt.invoiceNo}</span>
                </div>
                <div className="flex justify-between">
                  <span>Date & Time:</span>
                  <span>{finalReceipt.date} • {finalReceipt.time}</span>
                </div>
                <div className="flex justify-between">
                  <span>Table:</span>
                  <span className="font-bold">{finalReceipt.tableName} ({finalReceipt.area})</span>
                </div>
                {(finalReceipt.customerName || (finalReceipt.customerPhone && finalReceipt.customerPhone !== 'Walk-in Guest')) && (
                  <div className="flex justify-between">
                    <span>Customer:</span>
                    <span className="font-bold text-slate-900">
                      {finalReceipt.customerName || 'Guest'}{finalReceipt.customerPhone && finalReceipt.customerPhone !== 'Walk-in Guest' ? ` (${finalReceipt.customerPhone})` : ''}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Cashier:</span>
                  <span>{finalReceipt.cashier}</span>
                </div>
              </div>

              {/* Items Breakdown */}
              <div className="space-y-1 py-1 border-b-2 border-dashed border-slate-300">
                <div className="flex justify-between font-bold text-[10px] text-slate-500 uppercase pb-1">
                  <span>Item</span>
                  <span>Qty × Rate</span>
                  <span>Amt</span>
                </div>
                {finalReceipt.items.map((it, idx) => (
                  <div key={idx} className="flex justify-between text-xs">
                    <span className="truncate max-w-[140px] font-bold">{it.name}</span>
                    <span className="text-slate-500">{it.qty} × {it.price}</span>
                    <span className="font-bold">₹{it.price * it.qty}</span>
                  </div>
                ))}
              </div>

              {/* Totals & Tax Calculation */}
              <div className="space-y-1 text-xs pt-1">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal:</span>
                  <span>₹{finalReceipt.subtotal.toFixed(2)}</span>
                </div>

                {finalReceipt.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-bold">
                    <span>Discount:</span>
                    <span>-₹{finalReceipt.discountAmount.toFixed(2)}</span>
                  </div>
                )}

                <div className="flex justify-between text-slate-600">
                  <span>Taxable Value:</span>
                  <span>₹{finalReceipt.taxableAmount.toFixed(2)}</span>
                </div>

                {finalReceipt.gstAmount > 0 && (
                  <>
                    <div className="flex justify-between text-slate-500 text-[10px]">
                      <span>CGST ({((finalReceipt.gstRate || 0) / 2).toFixed(1)}%):</span>
                      <span>₹{finalReceipt.cgstAmount}</span>
                    </div>
                    <div className="flex justify-between text-slate-500 text-[10px]">
                      <span>SGST ({((finalReceipt.gstRate || 0) / 2).toFixed(1)}%):</span>
                      <span>₹{finalReceipt.sgstAmount}</span>
                    </div>
                  </>
                )}

                <div className="flex justify-between text-base font-black text-slate-900 pt-2 border-t-2 border-dashed border-slate-400">
                  <span>GRAND TOTAL:</span>
                  <span>₹{finalReceipt.grandTotal}</span>
                </div>

                <div className="flex justify-between text-xs font-bold text-emerald-700 pt-1">
                  <span>Payment Mode:</span>
                  <span className="uppercase">{finalReceipt.paymentMode} (PAID)</span>
                </div>
              </div>

              {/* Receipt Footer */}
              <div className="text-center pt-3 border-t-2 border-dashed border-slate-300 text-[10px] text-slate-500 space-y-0.5">
                <p className="font-bold text-slate-700">Thank you for dining with us!</p>
                <p>Please visit again • Have a great day</p>
              </div>
            </div>

            {/* Action Buttons: Print, Download, Start New Bill */}
            <div className="flex items-center gap-2 mt-5">
              <button
                type="button"
                onClick={handlePrintReceipt}
                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl shadow-xs transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                <Printer className="w-4 h-4 text-emerald-400" />
                <span>Print Bill</span>
              </button>

              <button
                type="button"
                onClick={() => handleDownloadReceiptPdf(finalReceipt)}
                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                <Download className="w-4 h-4" />
                <span>Download Bill</span>
              </button>

              <button
                type="button"
                onClick={handleStartNewBill}
                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold rounded-xl shadow-xs transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                <Check className="w-4 h-4 stroke-[3]" />
                <span>Next Table</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Print Stylesheet */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #printable-tax-receipt, #printable-tax-receipt * {
            visibility: visible;
          }
          #printable-tax-receipt {
            position: fixed;
            left: 50%;
            top: 50%;
            transform: translate(-50%, -50%) scale(1.1);
            box-shadow: none;
            border: none;
            width: 80mm;
          }
        }
      `}</style>
    </div>
  );
}

