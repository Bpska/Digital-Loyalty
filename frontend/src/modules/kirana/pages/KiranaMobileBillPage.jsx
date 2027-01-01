import { countSuffix } from '@/shared/utils/countDisplay';
import CountBadge from '@/shared/components/ui/CountBadge';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Smartphone,
  ReceiptIndianRupee as Receipt,
  FileText,
  CheckCircle2,
  Clock,
  ArrowLeft,
  ArrowRight,
  Search,
  Plus,
  Minus,
  Trash2,
  Printer,
  Download,
  Percent,
  Phone,
  User,
  RefreshCw,
  Check,
  Banknote,
  QrCode,
  CreditCard,
  AlertTriangle,
  RotateCcw,
  Zap,
  ShoppingBag,
  X,
  Boxes,
  Layers
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { posApi } from '@/modules/pos/api/posApi';
import { httpClient } from '@/core/api/httpClient';
import { useAuthStore } from '@/shared/store/authStore';
import { kiranaOrderService } from '../services/kiranaOrderService';
import { kiranaInventoryService } from '../services/kiranaInventoryService';
import { DEFAULT_KIRANA_CATEGORIES } from './KiranaDashboardPage';

// Format Indian Rupee Currency
const formatINR = (val) => {
  const num = Number(val) || 0;
  return '₹' + num.toLocaleString('en-IN', { maximumFractionDigits: 2 });
};

// Standard GST Rate Presets
const GST_PRESETS = [0, 5, 10, 12, 18, 28];

export default function KiranaMobileBillPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const targetOrderIdFromUrl = searchParams.get('orderId');

  const user = useAuthStore((s) => s.user);
  const activeBusinessId =
    user?.business?.id ||
    user?.businessId ||
    user?.memberships?.[0]?.businessId ||
    user?.memberships?.[0]?.business?.id ||
    '01a183fb-9b37-7076-8714-677ac15e9a92';
  const businessName = user?.business?.name || 'Shree Ganesh Kirana & Supermarket';

  // Wizard Views: 'ORDERS_LIST' -> 'CONFIGURE_BILL' -> 'CONFIRMED'
  const [viewMode, setViewMode] = useState('ORDERS_LIST');

  // Database Orders from Mobile App
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [orderError, setOrderError] = useState(null);
  const [activeTab, setActiveTab] = useState('PENDING'); // 'PENDING' | 'BILLED' | 'ALL'
  const [searchQuery, setSearchQuery] = useState('');

  // Active Order being billed
  const [activeOrder, setActiveOrder] = useState(null);

  // Billing Configuration for Selected Order
  const [billItems, setBillItems] = useState([]);
  const [gstRate, setGstRate] = useState(5);
  const [customGstInput, setCustomGstInput] = useState('5');
  const [isCustomGst, setIsCustomGst] = useState(false);
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [orderNotes, setOrderNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [validationError, setValidationError] = useState('');

  // Confirmed Bill Result
  const [confirmedBill, setConfirmedBill] = useState(null);

  // Add Item to Bill from Store Catalogue State
  const [isAddItemModalOpen, setIsAddItemModalOpen] = useState(false);
  const [catalogueSearch, setCatalogueSearch] = useState('');
  const [catalogueCategory, setCatalogueCategory] = useState('ALL');
  const [storeProducts, setStoreProducts] = useState(() => kiranaInventoryService.getProducts());

  const reloadCatalogue = () => {
    setStoreProducts(kiranaInventoryService.getProducts());
  };

  useEffect(() => {
    window.addEventListener('kirana_items_changed', reloadCatalogue);
    window.addEventListener('kirana_categories_changed', reloadCatalogue);
    window.addEventListener('storage', reloadCatalogue);
    return () => {
      window.removeEventListener('kirana_items_changed', reloadCatalogue);
      window.removeEventListener('kirana_categories_changed', reloadCatalogue);
      window.removeEventListener('storage', reloadCatalogue);
    };
  }, []);

  const handleAddStoreProductToBill = (product) => {
    setBillItems((prev) => {
      const existingIdx = prev.findIndex(
        (it) => String(it.id) === String(product.id) || it.name.toLowerCase() === product.name.toLowerCase()
      );
      if (existingIdx !== -1) {
        const copy = [...prev];
        copy[existingIdx] = { ...copy[existingIdx], quantity: copy[existingIdx].quantity + 1 };
        return copy;
      }
      return [
        ...prev,
        {
          id: product.id,
          name: product.name,
          price: Number(product.sellingPrice || product.mrp || 0),
          quantity: 1,
          unit: product.unitType || 'pcs'
        }
      ];
    });
    setIsAddItemModalOpen(false);
  };

  // Printable receipt ref
  const printableReceiptRef = useRef(null);

  const allStoreCategories = useMemo(() => {
    const set = new Set();
    try {
      const saved = kiranaInventoryService.getCategories();
      if (Array.isArray(saved)) saved.forEach((c) => c?.name && set.add(c.name.trim()));
    } catch {}
    DEFAULT_KIRANA_CATEGORIES.forEach((c) => c?.name && set.add(c.name.trim()));
    storeProducts.forEach((p) => p.category && set.add(p.category.trim()));
    return ['ALL', ...Array.from(set).filter(Boolean).sort()];
  }, [storeProducts]);

  const filteredStoreProducts = useMemo(() => {
    const q = catalogueSearch.trim().toLowerCase();
    return storeProducts.filter((p) => {
      const matchCat =
        catalogueCategory === 'ALL' ||
        (p.category || '').toLowerCase() === catalogueCategory.toLowerCase();
      if (!matchCat) return false;
      if (!q) return true;
      return (
        (p.name || '').toLowerCase().includes(q) ||
        (p.brand || '').toLowerCase().includes(q) ||
        (p.barcode || '').includes(q)
      );
    });
  }, [storeProducts, catalogueSearch, catalogueCategory]);

  // ── 1. Fetch Real Mobile App Orders from Database ────────────────────────
  const fetchOrders = async (isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoadingOrders(true);
    setOrderError(null);

    try {
      const list = await kiranaOrderService.getOrders(activeBusinessId);
      const ordersArray = Array.isArray(list) ? list : (list?.orders || []);
      setOrders(ordersArray);

      // If URL has target orderId, auto-open it
      if (targetOrderIdFromUrl && !activeOrder) {
        const found = ordersArray.find((o) => String(o.id) === String(targetOrderIdFromUrl));
        if (found) {
          handleStartBilling(found);
        }
      }
    } catch (err) {
      console.error('Failed to load mobile orders:', err);
      setOrderError('Could not load mobile orders from database.');
    } finally {
      setLoadingOrders(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchOrders();

    // Polling interval every 12 seconds for incoming customer requests
    const interval = setInterval(() => {
      fetchOrders(true);
    }, 12000);

    return () => clearInterval(interval);
  }, [activeBusinessId, targetOrderIdFromUrl]);

  // Filtered Orders
  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((o) => {
      const isPending = o.status === 'PLACED' || o.status === 'PENDING' || !o.status;
      const isBilled = o.status === 'BILLED' || o.status === 'COMPLETED';

      if (activeTab === 'PENDING' && !isPending) return false;
      if (activeTab === 'BILLED' && !isBilled) return false;

      if (!q) return true;
      const matchOrderNum = (o.orderNumber || '').toLowerCase().includes(q);
      const matchBillNum = (o.billNumber || '').toLowerCase().includes(q);
      const matchCust = (o.customerName || '').toLowerCase().includes(q);
      const matchPhone = (o.customerPhone || '').toLowerCase().includes(q);
      return matchOrderNum || matchBillNum || matchCust || matchPhone;
    });
  }, [orders, activeTab, searchQuery]);

  const pendingCount = useMemo(() => {
    return orders.filter((o) => o.status === 'PLACED' || o.status === 'PENDING' || !o.status).length;
  }, [orders]);

  // ── 2. Start Billing for a Mobile Order ───────────────────────────────────
  const handleStartBilling = (order) => {
    setActiveOrder(order);

    // Parse items from mobile order
    let parsedItems = [];
    if (Array.isArray(order.items)) {
      parsedItems = order.items.map((it) => ({
        id: it.id || `it-${Math.random()}`,
        name: it.name || it.title || 'Kirana Item',
        price: Number(it.price || it.sellingPrice || it.rate || 0),
        quantity: Number(it.quantity || it.qty || 1),
        unit: it.unit || 'pcs'
      }));
    } else if (typeof order.items === 'string') {
      try {
        const decoded = JSON.parse(order.items);
        if (Array.isArray(decoded)) {
          parsedItems = decoded.map((it) => ({
            id: it.id || `it-${Math.random()}`,
            name: it.name || it.title || 'Kirana Item',
            price: Number(it.price || it.sellingPrice || it.rate || 0),
            quantity: Number(it.quantity || it.qty || 1),
            unit: it.unit || 'pcs'
          }));
        }
      } catch (e) {
        parsedItems = [];
      }
    }

    setBillItems(parsedItems);
    setCustomerPhone(order.customerPhone ? String(order.customerPhone).replace('+91', '') : '');
    setCustomerName(order.customerName || '');
    setPaymentMethod(order.paymentMethod || 'CASH');
    setOrderNotes(order.notes || `Mobile Order #${order.orderNumber || ''}`);
    setGstRate(5);
    setCustomGstInput('5');
    setIsCustomGst(false);
    setValidationError('');
    setViewMode('CONFIGURE_BILL');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Item adjustments
  const incrementItemQty = (index) => {
    setBillItems((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], quantity: copy[index].quantity + 1 };
      return copy;
    });
  };

  const decrementItemQty = (index) => {
    setBillItems((prev) => {
      const copy = [...prev];
      if (copy[index].quantity <= 1) {
        return copy.filter((_, i) => i !== index);
      }
      copy[index] = { ...copy[index], quantity: copy[index].quantity - 1 };
      return copy;
    });
  };

  const removeItem = (index) => {
    setBillItems((prev) => prev.filter((_, i) => i !== index));
  };

  // Live Totals
  const subtotal = useMemo(() => {
    return billItems.reduce((acc, it) => acc + (Number(it.price) || 0) * (Number(it.quantity) || 1), 0);
  }, [billItems]);

  const activeGstRate = useMemo(() => {
    const parsed = parseFloat(customGstInput);
    return isNaN(parsed) || parsed < 0 ? 0 : parsed;
  }, [customGstInput]);

  const gstAmount = useMemo(() => {
    return Math.round((subtotal * (activeGstRate / 100)) * 100) / 100;
  }, [subtotal, activeGstRate]);

  const grandTotal = useMemo(() => {
    return Math.round((subtotal + gstAmount) * 100) / 100;
  }, [subtotal, gstAmount]);

  const handleSelectGstPreset = (rate) => {
    setGstRate(rate);
    setCustomGstInput(String(rate));
    setIsCustomGst(false);
  };

  const handleCustomGstChange = (e) => {
    const val = e.target.value.replace(/[^0-9.]/g, '');
    setCustomGstInput(val);
    const parsed = parseFloat(val);
    if (!isNaN(parsed)) {
      setGstRate(parsed);
      setIsCustomGst(!GST_PRESETS.includes(parsed));
    }
  };

  // ── 3. Confirm Bill for Mobile Order ──────────────────────────────────────
  const handleConfirmBill = async () => {
    if (billItems.length === 0) {
      setValidationError('No items in this mobile bill. Please add at least 1 item.');
      return;
    }

    const cleanPhone = customerPhone.replace(/[^0-9]/g, '');
    if (cleanPhone && cleanPhone.length !== 10) {
      setValidationError('Please enter a valid 10-digit mobile number.');
      return;
    }

    setSubmitting(true);
    setValidationError('');

    try {
      const formattedItems = billItems.map((it) => ({
        id: it.id,
        name: it.name,
        price: Number(it.price || 0),
        quantity: Number(it.quantity || 1),
        lineTotal: Number(it.price || 0) * Number(it.quantity || 1),
        unit: it.unit || 'pcs'
      }));

      const payload = {
        businessId: activeBusinessId,
        customerName: customerName.trim() || activeOrder?.customerName || 'Customer',
        customerPhone: cleanPhone ? `+91${cleanPhone}` : (activeOrder?.customerPhone || '+919999999999'),
        items: formattedItems,
        subtotal: subtotal,
        gstRate: activeGstRate,
        taxAmount: gstAmount,
        totalAmount: grandTotal,
        paymentMethod: paymentMethod,
        notes: orderNotes.trim()
      };

      let result = null;
      if (activeOrder?.id) {
        // Update existing mobile order to status = BILLED
        result = await kiranaOrderService.createBill(activeOrder.id, activeBusinessId, payload);
      } else {
        // Fallback manual bill
        result = await kiranaOrderService.recordManualBill(payload);
      }

      // Decrement stock
      formattedItems.forEach((it) => {
        try {
          kiranaInventoryService.recordStockMovement({
            productId: it.id,
            movementType: 'SALE',
            quantity: it.quantity,
            referenceType: 'MOBILE_ORDER',
            referenceId: activeOrder?.orderNumber || 'MOBILE-BILL',
            notes: `Mobile Bill for #${activeOrder?.orderNumber || ''}`
          });
        } catch (e) {
          console.warn('Inventory record failed:', e);
        }
      });

      // Prepare confirmed bill state
      const confirmedData = result?.order || result?.bill || result || {
        ...payload,
        billNumber: `INV-KIR-${Math.floor(2000 + Math.random() * 8000)}`,
        orderNumber: activeOrder?.orderNumber || `KRN-ORD-${Math.floor(1000 + Math.random() * 9000)}`,
        billedAt: new Date().toISOString(),
        businessName: businessName
      };

      setConfirmedBill(confirmedData);
      setViewMode('CONFIRMED');

      // Refresh orders list in background
      fetchOrders(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      console.error('Failed to confirm mobile bill:', err);
      setValidationError('Failed to confirm bill in database. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // ── Print Bill Feature ───────────────────────────────────────────────────
  const handlePrintBill = () => {
    window.print();
  };

  // ── Download Bill PDF (jsPDF) ───────────────────────────────────────────
  const handleDownloadBillPDF = () => {
    if (!confirmedBill) return;

    try {
      const itemsList = confirmedBill.items || billItems || [];
      const totalHeight = Math.max(160, 115 + itemsList.length * 6.5);
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: [80, totalHeight]
      });

      const pageWidth = 80;
      let y = 0;

      // ── Dashboard Brand Header Banner (#004D39 Deep Forest Green with #007F5F Emerald Accent) ──
      doc.setFillColor(0, 77, 57);
      doc.rect(0, 0, pageWidth, 15, 'F');
      doc.setFillColor(0, 127, 95);
      doc.rect(0, 15, pageWidth, 1.2, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(255, 255, 255);
      doc.text(businessName.toUpperCase(), pageWidth / 2, 7, { align: 'center' });

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.5);
      doc.setTextColor(232, 245, 233);
      doc.text('KIRANA & RETAIL SUPERMARKET COUNTER', pageWidth / 2, 11.5, { align: 'center' });

      y = 19;

      // GST Badge Pill (#E8F5E9 Mint with #A7F3D0 Border & #007F5F Text)
      doc.setFillColor(232, 245, 233);
      doc.roundedRect(14, y, pageWidth - 28, 5.5, 1.5, 1.5, 'F');
      doc.setDrawColor(167, 243, 208);
      doc.roundedRect(14, y, pageWidth - 28, 5.5, 1.5, 1.5, 'S');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(0, 127, 95);
      doc.text('GST / TAX INVOICE - MOBILE APP ORDER', pageWidth / 2, y + 3.8, { align: 'center' });
      y += 8.5;

      // Invoice info
      doc.setFontSize(7.5);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text(`Bill No: ${confirmedBill.billNumber || 'INV-KIR-2001'}`, 5, y);
      y += 3.8;
      if (confirmedBill.orderNumber) {
        doc.text(`Order No: ${confirmedBill.orderNumber}`, 5, y);
        y += 3.8;
      }

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 116, 139);
      const dateStr = new Date(confirmedBill.billedAt || Date.now()).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
      doc.text(`Date & Time: ${dateStr}`, 5, y);
      y += 3.8;

      if (confirmedBill.customerPhone) {
        doc.text('Customer: ', 5, y);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(0, 77, 57);
        const safeCustName = doc.splitTextToSize(String(confirmedBill.customerName || 'Customer'), 52)[0];
        doc.text(safeCustName, 20, y);
        y += 3.8;

        doc.setFont('helvetica', 'normal');
        doc.setTextColor(100, 116, 139);
        doc.text(`Phone: ${confirmedBill.customerPhone}`, 5, y);
        y += 3.8;
      }
      doc.text(`Payment: ${confirmedBill.paymentMethod || 'CASH'} (PAID)`, 5, y);
      y += 5;

      // Items Table Header (Primary Emerald #007F5F)
      doc.setFillColor(0, 127, 95);
      doc.rect(5, y, pageWidth - 10, 5.5, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(255, 255, 255);
      doc.text('ITEM', 7, y + 3.8);
      doc.text('QTY', 42, y + 3.8, { align: 'right' });
      doc.text('RATE', 56, y + 3.8, { align: 'right' });
      doc.text('TOTAL', pageWidth - 7, y + 3.8, { align: 'right' });
      y += 5.5;

      // Items Rows
      itemsList.forEach((it, idx) => {
        const itemLinePrice = (Number(it.price) || 0) * (Number(it.quantity) || 1);
        const itemName = doc.splitTextToSize(String(it.name || 'Item'), 28)[0];

        if (idx % 2 === 1) {
          doc.setFillColor(244, 251, 247);
          doc.rect(5, y, pageWidth - 10, 4.5, 'F');
        }

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7);
        doc.setTextColor(15, 23, 42);
        doc.text(itemName, 7, y + 3.2);

        doc.setFont('helvetica', 'normal');
        doc.setTextColor(71, 85, 105);
        doc.text(`${it.quantity}`, 42, y + 3.2, { align: 'right' });
        doc.text(`Rs.${it.price}`, 56, y + 3.2, { align: 'right' });

        doc.setFont('helvetica', 'bold');
        doc.setTextColor(0, 77, 57);
        doc.text(`Rs.${itemLinePrice.toFixed(2)}`, pageWidth - 7, y + 3.2, { align: 'right' });
        y += 4.5;
      });

      // Divider
      y += 1.5;
      doc.setDrawColor(209, 231, 221);
      doc.line(5, y, pageWidth - 5, y);
      y += 4;

      // Financial Summary
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text('Subtotal:', 42, y, { align: 'right' });
      doc.setTextColor(15, 23, 42);
      doc.text(`Rs.${Number(confirmedBill.subtotal || subtotal).toFixed(2)}`, pageWidth - 7, y, { align: 'right' });
      y += 3.8;

      const billGstRate = confirmedBill.gstRate ?? activeGstRate;
      const billTax = confirmedBill.taxAmount ?? gstAmount;
      if (billGstRate) {
        doc.setTextColor(100, 116, 139);
        doc.text(`GST (${billGstRate}%):`, 42, y, { align: 'right' });
        doc.setTextColor(15, 23, 42);
        doc.text(`+ Rs.${Number(billTax).toFixed(2)}`, pageWidth - 7, y, { align: 'right' });
        y += 4.2;
      }

      // Grand Total Highlight Box (#E8F5E9 Mint with #007F5F Border)
      doc.setFillColor(232, 245, 233);
      doc.roundedRect(5, y, pageWidth - 10, 8.5, 1.5, 1.5, 'F');
      doc.setDrawColor(0, 127, 95);
      doc.roundedRect(5, y, pageWidth - 10, 8.5, 1.5, 1.5, 'S');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(0, 77, 57);
      doc.text('GRAND TOTAL:', 8, y + 5.5);

      doc.setFontSize(10.5);
      doc.setTextColor(0, 127, 95);
      doc.text(`Rs.${Number(confirmedBill.totalAmount || grandTotal).toFixed(2)}`, pageWidth - 7, y + 5.5, { align: 'right' });
      y += 12.5;

      // Footer
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(0, 127, 95);
      doc.text('ORDER PLACED THROUGH CUSTOMER APP', pageWidth / 2, y, { align: 'center' });
      y += 3.5;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.5);
      doc.setTextColor(100, 116, 139);
      doc.text('Thank you! Visit again & enjoy loyalty rewards.', pageWidth / 2, y, { align: 'center' });

      // Save PDF
      const fileName = `Mobile_Bill_${confirmedBill.billNumber || 'Order'}.pdf`;
      doc.save(fileName);
    } catch (err) {
      console.error('PDF generation error:', err);
      alert('Error generating PDF bill. You can use Print Bill option.');
    }
  };

  // Back to orders queue
  const handleReturnToOrdersList = () => {
    setActiveOrder(null);
    setBillItems([]);
    setConfirmedBill(null);
    setViewMode('ORDERS_LIST');
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans pb-16 text-slate-800">
      {/* ── TOP NAV HEADER ── */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              to="/kirana/dashboard"
              className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors"
              title="Back to Kirana Dashboard"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-pulse"></span>
                <h1 className="text-base sm:text-lg font-black text-slate-900 tracking-tight flex items-center gap-1.5">
                  <span>Mobile Bill</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-bold border border-blue-200">
                    Mobile App Orders
                  </span>
                </h1>
              </div>
              <p className="text-[11px] text-slate-500 font-medium">
                {businessName} &bull; Section 2 Mobile Orders Billing Queue
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/kirana/instant-bill"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-800 font-bold text-xs hover:bg-emerald-100 transition-colors"
            >
              <Zap className="w-3.5 h-3.5 text-emerald-600" />
              <span>Instant Bill</span>
            </Link>

            <Link
              to="/kirana/dashboard"
              className="text-xs font-bold text-slate-600 hover:text-slate-900 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors"
            >
              Dashboard
            </Link>
          </div>
        </div>
      </header>

      {/* ── VIEW 1: MOBILE APP ORDERS LIST ── */}
      {viewMode === 'ORDERS_LIST' && (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 space-y-4">
          {/* Header Controls & Filter Tabs */}
          <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <Smartphone className="w-5 h-5 text-blue-600" />
                  <span>Incoming Customer App Requests</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Customer orders placed via mobile app appear here for reviewing, applying GST, and 1-click bill creation.
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => fetchOrders(true)}
                  disabled={refreshing}
                  className="px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center gap-1.5 transition-colors"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-blue-600' : ''}`} />
                  <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
                </button>
              </div>
            </div>

            {/* Filter Tabs & Search */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-2xl text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setActiveTab('PENDING')}
                  className={`px-3 py-1.5 rounded-xl transition-all flex items-center gap-1.5 ${
                    activeTab === 'PENDING'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>Pending Bills</span>
                  {pendingCount > 0 && (
                    <CountBadge count={pendingCount} className="px-1.5 py-0.2 rounded-full bg-amber-500 text-white text-[10px] font-black" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('BILLED')}
                  className={`px-3 py-1.5 rounded-xl transition-all ${
                    activeTab === 'BILLED'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Billed Invoices
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('ALL')}
                  className={`px-3 py-1.5 rounded-xl transition-all ${
                    activeTab === 'ALL'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  All Orders {countSuffix(orders.length)}
                </button>
              </div>

              {/* Search Bar */}
              <div className="relative w-full sm:w-72">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search order #, customer, phone..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium outline-none focus:border-blue-500 focus:bg-white"
                />
              </div>
            </div>
          </div>

          {/* Orders Cards List */}
          {loadingOrders ? (
            <div className="p-16 text-center bg-white rounded-3xl border border-slate-200">
              <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
              <p className="text-xs font-bold text-slate-600">Loading mobile app orders from database...</p>
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="p-16 text-center bg-white rounded-3xl border border-dashed border-slate-300">
              <Smartphone className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="text-sm font-black text-slate-900">
                {activeTab === 'PENDING'
                  ? 'No pending mobile orders right now'
                  : 'No orders match your filter'}
              </h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                {activeTab === 'PENDING'
                  ? 'When customers select items in your Kirana store on their mobile app and place an order, they will appear here instantly.'
                  : 'Try selecting a different filter tab or search keyword.'}
              </p>
              <div className="mt-4 flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => fetchOrders(true)}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs"
                >
                  Refresh Now
                </button>
                <Link
                  to="/kirana/instant-bill"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5"
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>Create Instant Bill Instead</span>
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredOrders.map((order) => {
                const isPending = order.status === 'PLACED' || order.status === 'PENDING' || !order.status;
                const isBilled = order.status === 'BILLED' || order.status === 'COMPLETED';

                // Items list array
                let orderItems = [];
                if (Array.isArray(order.items)) {
                  orderItems = order.items;
                } else if (typeof order.items === 'string') {
                  try {
                    orderItems = JSON.parse(order.items) || [];
                  } catch (e) {
                    orderItems = [];
                  }
                }

                return (
                  <div
                    key={order.id}
                    className={`bg-white rounded-3xl border p-5 transition-all shadow-2xs ${
                      isPending
                        ? 'border-amber-300 ring-2 ring-amber-500/10 hover:shadow-md'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-10 h-10 rounded-2xl flex items-center justify-center font-bold ${
                            isPending ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          <Smartphone className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-black text-slate-900 text-sm">
                              Order #{order.orderNumber || order.id?.slice(0, 8)}
                            </h3>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                                isPending
                                  ? 'bg-amber-50 text-amber-800 border-amber-300'
                                  : 'bg-emerald-50 text-emerald-800 border-emerald-300'
                              }`}
                            >
                              {isPending ? 'Pending Bill' : 'Billed'}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                            <Clock className="w-3 h-3 text-slate-400" />
                            <span>
                              {new Date(order.createdAt || Date.now()).toLocaleString('en-IN', {
                                day: '2-digit',
                                month: 'short',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </span>
                          </p>
                        </div>
                      </div>

                      {/* Customer Info Box */}
                      <div className="flex items-center gap-3 text-xs bg-slate-50 px-3 py-2 rounded-2xl border border-slate-100">
                        <User className="w-3.5 h-3.5 text-slate-400" />
                        <div>
                          <div className="font-bold text-slate-900">{order.customerName || 'Customer'}</div>
                          <div className="text-[11px] text-slate-500">{order.customerPhone || 'N/A'}</div>
                        </div>
                      </div>
                    </div>

                    {/* Items List from Mobile Order */}
                    <div className="py-3 space-y-1.5">
                      <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                        Requested Items ({orderItems.length})
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                        {orderItems.map((it, idx) => (
                          <div
                            key={idx}
                            className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs"
                          >
                            <span className="font-bold text-slate-800 truncate mr-2">
                              {it.name || it.title || 'Item'}
                            </span>
                            <span className="text-[11px] font-black text-slate-600 shrink-0">
                              {it.quantity || it.qty || 1} &times; {formatINR(it.price || it.rate || 0)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Footer Actions & "Create Bill" Trigger */}
                    <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-4 text-xs font-bold text-slate-700">
                        <span>
                          Estimated Amount:{' '}
                          <strong className="text-sm font-black text-slate-900">
                            {formatINR(order.totalAmount || order.subtotal || 0)}
                          </strong>
                        </span>
                        {order.billNumber && (
                          <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 text-[11px]">
                            Bill: {order.billNumber}
                          </span>
                        )}
                      </div>

                      {/* Button explicitly named "Create Bill" */}
                      {isPending ? (
                        <button
                          type="button"
                          onClick={() => handleStartBilling(order)}
                          className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-xs transition-colors active:scale-98"
                        >
                          <Receipt className="w-4 h-4" />
                          <span>Create Bill</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      ) : (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveOrder(order);
                              setConfirmedBill(order);
                              setViewMode('CONFIRMED');
                            }}
                            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1.5 transition-colors"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>View Bill / Print</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── VIEW 2: STEP-BY-STEP BILL CREATION (Same process as Instant Bill) ── */}
      {viewMode === 'CONFIGURE_BILL' && activeOrder && (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
          {/* Header & Back Button */}
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={handleReturnToOrdersList}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-xs transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>&larr; Back to Mobile Orders</span>
            </button>

            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-blue-50 text-blue-800 border border-blue-200">
              Creating Bill for Order #{activeOrder.orderNumber}
            </span>
          </div>

          {/* Validation Warning */}
          {validationError && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-bold flex items-center justify-between">
              <span>{validationError}</span>
              <button onClick={() => setValidationError('')} className="text-rose-600 hover:underline">
                Dismiss
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            {/* Left 7 Cols: Review & Adjust Items Table */}
            <div className="md:col-span-7 bg-white rounded-3xl border border-slate-200 p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <h3 className="text-sm font-black text-slate-900">Review Requested Items</h3>
                  <p className="text-[11px] text-slate-500">
                    Verify items chosen by customer in mobile app. Adjust quantity if necessary.
                  </p>
                </div>
                <CountBadge count={billItems.length} className="text-xs font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                  {billItems.length} items
                </CountBadge>
              </div>

              {/* Items List */}
              <div className="space-y-2">
                {billItems.map((it, idx) => {
                  const lineTotal = (Number(it.price) || 0) * (Number(it.quantity) || 1);

                  return (
                    <div
                      key={it.id || idx}
                      className="p-3 rounded-2xl bg-slate-50/70 border border-slate-100 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-5 h-5 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center text-[10px] font-black shrink-0">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <h4 className="font-black text-slate-900 truncate">{it.name}</h4>
                          <p className="text-[10px] text-slate-500">
                            {formatINR(it.price)} &times; {it.quantity} {it.unit || 'pcs'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right">
                          <div className="font-black text-slate-900">{formatINR(lineTotal)}</div>
                        </div>

                        {/* Adjust Qty */}
                        <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-lg p-0.5">
                          <button
                            type="button"
                            onClick={() => decrementItemQty(idx)}
                            className="w-5 h-5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center text-[10px] font-bold"
                          >
                            -
                          </button>
                          <span className="w-4 text-center font-bold text-[11px]">{it.quantity}</span>
                          <button
                            type="button"
                            onClick={() => incrementItemQty(idx)}
                            className="w-5 h-5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center text-[10px] font-bold"
                          >
                            +
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeItem(idx)}
                          className="text-slate-400 hover:text-rose-600 transition-colors p-1"
                          title="Remove item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Add Item to Bill from Store Catalogue Trigger */}
              <button
                type="button"
                onClick={() => setIsAddItemModalOpen(true)}
                className="w-full mt-3 py-2.5 px-3 rounded-xl border border-dashed border-emerald-300 bg-emerald-50/60 hover:bg-emerald-100/60 text-emerald-800 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors shadow-2xs"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>+ Add Item from Store Catalogue</span>
              </button>

              {/* Items Subtotal Row */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-slate-700">
                <span>Subtotal ({billItems.length} items):</span>
                <span className="text-sm font-black text-slate-900">{formatINR(subtotal)}</span>
              </div>
            </div>

            {/* Right 5 Cols: GST & Customer Phone & "Confirm Bill" */}
            <div className="md:col-span-5 space-y-4">
              {/* Manual GST Card (Identical to Instant Bill) */}
              <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs space-y-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Percent className="w-4 h-4 text-emerald-600" />
                    <h3 className="text-sm font-black text-slate-900">Add GST Percentage</h3>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Select a preset or type any custom percentage (e.g. 5% or 10%)
                  </p>
                </div>

                {/* GST Presets */}
                <div className="grid grid-cols-3 gap-1.5">
                  {GST_PRESETS.map((rate) => (
                    <button
                      key={rate}
                      type="button"
                      onClick={() => handleSelectGstPreset(rate)}
                      className={`py-2 px-2 rounded-xl text-xs font-black transition-all border ${
                        gstRate === rate && !isCustomGst
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                          : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                      }`}
                    >
                      {rate}%
                    </button>
                  ))}
                </div>

                {/* Custom Manual GST Input */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600">
                    Or Type Custom GST %
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="e.g. 5, 10, 12, 18"
                      value={customGstInput}
                      onChange={handleCustomGstChange}
                      className="w-full pl-3 pr-8 py-2 rounded-xl border border-slate-200 bg-slate-50/70 text-xs font-black outline-none focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/15"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-black text-slate-400">
                      %
                    </span>
                  </div>
                </div>

                {/* Live Bill Totals Breakdown */}
                <div className="p-3.5 rounded-2xl bg-emerald-50/60 border border-emerald-200/80 space-y-2 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotal:</span>
                    <span className="font-bold text-slate-800">{formatINR(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-emerald-800 font-bold">
                    <span>GST ({activeGstRate}%):</span>
                    <span>+ {formatINR(gstAmount)}</span>
                  </div>
                  <div className="pt-2 border-t border-emerald-200/90 flex justify-between items-center">
                    <span className="font-black text-slate-900 text-sm">Grand Total:</span>
                    <span className="font-black text-emerald-700 text-base">{formatINR(grandTotal)}</span>
                  </div>
                </div>
              </div>

              {/* Customer Phone & Checkout Details */}
              <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs space-y-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-blue-600" />
                    <h3 className="text-sm font-black text-slate-900">Customer Mobile Details</h3>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Pre-filled from mobile order. Confirmed bill is synced to their app.
                  </p>
                </div>

                {/* Mobile Phone Input */}
                <div className="space-y-1">
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-black text-slate-500">
                      +91
                    </span>
                    <input
                      type="tel"
                      maxLength={10}
                      placeholder="9876543210"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value.replace(/[^0-9]/g, ''))}
                      className="w-full pl-11 pr-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs sm:text-sm font-black tracking-wide outline-none focus:border-blue-500 focus:bg-white"
                    />
                  </div>
                </div>

                {/* Customer Name */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600">Customer Name</label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 text-xs font-medium outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>

                {/* Payment Method Selector */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-600">Payment Mode</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { id: 'CASH', label: 'Cash', icon: Banknote },
                      { id: 'UPI', label: 'UPI / QR', icon: QrCode },
                      { id: 'CARD', label: 'Card', icon: CreditCard }
                    ].map((m) => {
                      const Icon = m.icon;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setPaymentMethod(m.id)}
                          className={`py-2 px-1.5 rounded-xl text-xs font-bold flex flex-col items-center justify-center gap-1 border transition-all ${
                            paymentMethod === m.id
                              ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                              : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          <span>{m.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Primary Button: EXACTLY "Confirm Bill" */}
                <button
                  type="button"
                  disabled={submitting || billItems.length === 0}
                  onClick={handleConfirmBill}
                  className={`w-full py-3.5 px-4 rounded-xl text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition-all shadow-md active:scale-98 ${
                    submitting
                      ? 'bg-emerald-400 text-white cursor-wait'
                      : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/25 cursor-pointer'
                  }`}
                >
                  {submitting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>Saving Bill in Database...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Confirm Bill &bull; {formatINR(grandTotal)}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── VIEW 3: BILL CONFIRMED VIEW (Print & Download Bill) ── */}
      {viewMode === 'CONFIRMED' && confirmedBill && (
        <div className="max-w-xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
          {/* Success Banner */}
          <div className="bg-emerald-600 rounded-3xl p-6 text-white text-center shadow-lg space-y-2">
            <div className="w-12 h-12 rounded-full bg-white/20 border border-white/30 flex items-center justify-center mx-auto mb-1">
              <Check className="w-6 h-6 text-white stroke-[3]" />
            </div>
            <h2 className="text-lg font-black tracking-tight">Mobile Bill Confirmed!</h2>
            <p className="text-xs text-emerald-100 font-medium">
              Invoice #{confirmedBill.billNumber} has been recorded in the database.
              {confirmedBill.customerPhone && (
                <span> Synced to customer mobile application ({confirmedBill.customerPhone}).</span>
              )}
            </p>
          </div>

          {/* Printable Receipt Card */}
          <div
            ref={printableReceiptRef}
            id="printable-bill"
            className="bg-white rounded-3xl border border-slate-200 p-6 shadow-md font-mono text-xs space-y-4 text-slate-800"
          >
            {/* Receipt Header */}
            <div className="text-center pb-3 border-b border-dashed border-slate-300 space-y-1">
              <h3 className="font-sans font-black text-base text-slate-900 uppercase">
                {businessName}
              </h3>
              <p className="text-[10px] text-slate-500 font-sans">
                Official Retail Counter GST Tax Invoice (Mobile Order)
              </p>
              <div className="text-[10px] text-slate-600 pt-1">
                <span>Bill: <strong>{confirmedBill.billNumber}</strong></span> &bull;{' '}
                <span>
                  {new Date(confirmedBill.billedAt || Date.now()).toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric'
                  })}
                </span>
              </div>
            </div>

            {/* Customer Details */}
            {confirmedBill.customerPhone && (
              <div className="py-2 border-b border-dashed border-slate-300 text-[11px] space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Customer:</span>
                  <span className="font-bold">{confirmedBill.customerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Mobile:</span>
                  <span className="font-bold">{confirmedBill.customerPhone}</span>
                </div>
                {confirmedBill.orderNumber && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Order Ref:</span>
                    <span className="font-bold">{confirmedBill.orderNumber}</span>
                  </div>
                )}
              </div>
            )}

            {/* Items Table */}
            <div className="py-2 border-b border-dashed border-slate-300 space-y-2">
              <div className="grid grid-cols-12 text-[10px] font-black text-slate-500 pb-1 border-b border-slate-200">
                <span className="col-span-6">ITEM</span>
                <span className="col-span-2 text-right">QTY</span>
                <span className="col-span-4 text-right">TOTAL</span>
              </div>
              {(confirmedBill.items || billItems || []).map((it, idx) => (
                <div key={idx} className="grid grid-cols-12 text-[11px] py-0.5">
                  <span className="col-span-6 truncate font-medium">{it.name}</span>
                  <span className="col-span-2 text-right font-bold">{it.quantity}</span>
                  <span className="col-span-4 text-right font-bold">
                    {formatINR(Number(it.lineTotal || (it.price * it.quantity)))}
                  </span>
                </div>
              ))}
            </div>

            {/* Totals Summary */}
            <div className="py-2 border-b border-dashed border-slate-300 space-y-1 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal:</span>
                <span className="font-bold">{formatINR(confirmedBill.subtotal || subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>GST Rate:</span>
                <span className="font-bold">{confirmedBill.gstRate ?? activeGstRate}%</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>GST Tax:</span>
                <span className="font-bold">+ {formatINR(confirmedBill.taxAmount ?? gstAmount)}</span>
              </div>
              <div className="flex justify-between text-sm font-black text-slate-900 pt-2 border-t border-slate-200">
                <span>TOTAL AMOUNT:</span>
                <span className="text-emerald-700">
                  {formatINR(confirmedBill.totalAmount || grandTotal)}
                </span>
              </div>
              <div className="flex justify-between text-[11px] text-slate-500 pt-1">
                <span>Payment Mode:</span>
                <span className="font-bold text-slate-700">{confirmedBill.paymentMethod || 'CASH'}</span>
              </div>
            </div>

            {/* Receipt Footer */}
            <div className="text-center pt-2 text-[10px] text-slate-400 font-sans">
              Thank you for shopping with us! &bull; Visit Again
            </div>
          </div>

          {/* Action Buttons: Print Bill & Download Bill & Return */}
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-3">
              {/* Print Bill */}
              <button
                type="button"
                onClick={handlePrintBill}
                className="py-3 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm transition-colors"
              >
                <Printer className="w-4 h-4" />
                <span>Print Bill</span>
              </button>

              {/* Download Bill PDF */}
              <button
                type="button"
                onClick={handleDownloadBillPDF}
                className="py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>Download Bill</span>
              </button>
            </div>

            {/* Return to Mobile Orders List */}
            <button
              type="button"
              onClick={handleReturnToOrdersList}
              className="w-full py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Back to Mobile Orders Queue</span>
            </button>

            {/* Back to Kirana Dashboard */}
            <Link
              to="/kirana/dashboard"
              className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Kirana Dashboard</span>
            </Link>
          </div>
        </div>
      )}

      {/* ── MODAL: ADD ITEM TO BILL FROM STORE CATALOGUE ── */}
      {isAddItemModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in duration-200">
            {/* Header */}
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
                  <Boxes className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 text-sm">Add Product to Mobile Bill</h3>
                  <p className="text-[11px] text-slate-500">Pick any item from your store catalogue</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddItemModalOpen(false)}
                className="p-1.5 rounded-xl hover:bg-slate-200 text-slate-400 hover:text-slate-700 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Search & Category Filter */}
            <div className="p-4 border-b border-slate-100 space-y-3 bg-white">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search products by name, brand or barcode..."
                  value={catalogueSearch}
                  onChange={(e) => setCatalogueSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium outline-none focus:border-emerald-600 focus:bg-white transition-all"
                  autoFocus
                />
              </div>

              {/* Category Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-[11px]">
                {allStoreCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCatalogueCategory(cat)}
                    className={`px-2.5 py-1 rounded-lg font-bold shrink-0 transition-all border ${
                      catalogueCategory === cat
                        ? 'bg-emerald-700 text-white border-emerald-700'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-600 border-slate-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Products List */}
            <div className="p-4 overflow-y-auto flex-1 space-y-2">
              {filteredStoreProducts.length === 0 ? (
                <div className="text-center py-12 text-slate-400 text-xs space-y-1">
                  <p className="font-bold text-sm text-slate-600">No matching products found</p>
                  <p>Try searching with another keyword or select All Categories.</p>
                </div>
              ) : (
                filteredStoreProducts.map((p) => (
                  <div
                    key={p.id}
                    className="p-3 rounded-2xl border border-slate-200 hover:border-emerald-300 bg-white hover:bg-emerald-50/20 flex items-center justify-between transition-all"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-slate-900">{p.name}</span>
                        {p.category && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                            {p.category}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 flex items-center gap-2">
                        {p.brand && <span>Brand: {p.brand}</span>}
                        <span>•</span>
                        <span>Stock: {p.stock ?? 20} {p.unitType || 'pcs'}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <div className="font-black text-sm text-slate-900">
                          {formatINR(p.sellingPrice || p.mrp || 0)}
                        </div>
                        {p.mrp && Number(p.mrp) > Number(p.sellingPrice || 0) && (
                          <div className="text-[10px] text-slate-400 line-through">
                            {formatINR(p.mrp)}
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleAddStoreProductToBill(p)}
                        className="px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs flex items-center gap-1 shadow-2xs transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add</span>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer */}
            <div className="p-3 border-t border-slate-100 bg-slate-50 text-right">
              <button
                type="button"
                onClick={() => setIsAddItemModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

