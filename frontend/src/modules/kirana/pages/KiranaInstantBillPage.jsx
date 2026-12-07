import CountBadge from '@/shared/components/ui/CountBadge';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Zap,
  Search,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  ArrowLeft,
  ArrowRight,
  Printer,
  Download,
  CheckCircle2,
  User,
  Phone,
  FileText,
  CreditCard,
  QrCode,
  Banknote,
  RotateCcw,
  Sparkles,
  Package,
  Layers,
  Store,
  Calendar,
  Clock,
  Percent,
  Check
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

export default function KiranaInstantBillPage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const activeBusinessId =
    user?.business?.id ||
    user?.businessId ||
    user?.memberships?.[0]?.businessId ||
    user?.memberships?.[0]?.business?.id ||
    '01a183fb-9b37-7076-8714-677ac15e9a92';
  const businessName = user?.business?.name || 'Shree Ganesh Kirana & Supermarket';

  // Wizard Steps: 'SELECT_ITEMS' -> 'CONFIGURE_BILL' -> 'CONFIRMED'
  const [step, setStep] = useState('SELECT_ITEMS');

  // Products from Database
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [productError, setProductError] = useState(null);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');

  // Selected Items (Cart)
  // Map of { [productId]: { item, quantity } }
  const [cart, setCart] = useState({});

  // Bill Configuration State
  const [gstRate, setGstRate] = useState(5); // Default to 5% GST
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

  // Ref for thermal printing
  const printableReceiptRef = useRef(null);

  // ── 1. Fetch & Merge Real Products from Database, Local Inventory & POS ──
  useEffect(() => {
    let active = true;

    async function fetchDatabaseProducts() {
      setLoadingProducts(true);
      setProductError(null);
      try {
        const itemMap = new Map();

        // 1. Fetch from local Kirana inventory service (owner-created products take priority)
        try {
          const localItems = kiranaInventoryService.getProducts();
          if (Array.isArray(localItems)) {
            localItems.forEach((p) => {
              if (p && p.name) {
                const sp = Number(p.sellingPrice || p.price || p.mrp || 0);
                itemMap.set(String(p.id), {
                  id: String(p.id),
                  name: p.name,
                  category: p.category || 'General Kirana',
                  brand: p.brand || 'Kirana Store',
                  sellingPrice: sp,
                  price: sp,
                  mrp: Number(p.mrp || sp),
                  stock: Number(p.stock ?? 50),
                  barcode: p.barcode || '',
                  unit: p.unitType || p.unit || 'pcs'
                });
              }
            });
          }
        } catch (e) {
          console.warn('Kirana local products load error:', e);
        }

        // 2. Fetch from backend /customer/kirana/products API
        try {
          const res = await httpClient.get('/customer/kirana/products', {
            params: activeBusinessId ? { businessId: activeBusinessId } : {}
          });
          const list = res?.data?.products || (Array.isArray(res?.data) ? res.data : []);
          if (Array.isArray(list)) {
            list.forEach((item) => {
              if (item && item.name) {
                const sp = Number(item.sellingPrice || item.price || item.mrp || 0);
                const existing = itemMap.get(String(item.id));
                if (!existing) {
                  itemMap.set(String(item.id), {
                    id: String(item.id),
                    name: item.name,
                    category: item.category?.name || item.category || 'General Kirana',
                    brand: item.brand || 'Kirana Store',
                    sellingPrice: sp,
                    price: sp,
                    mrp: Number(item.mrp || sp),
                    stock: Number(item.stock ?? 50),
                    barcode: item.barcode || '',
                    unit: item.unit || 'pcs'
                  });
                }
              }
            });
          }
        } catch (custErr) {
          console.warn('Customer products API fetch failed:', custErr);
        }

        // 3. Fetch from POS items API as supplementary catalogue
        try {
          const res = await posApi.getItems();
          const list = Array.isArray(res) ? res : (res?.data || []);
          if (Array.isArray(list) && list.length > 0) {
            list.forEach((item) => {
              if (item && item.name) {
                const variant = (item.variants && item.variants[0]) || {};
                const priceObj = (variant.prices && variant.prices[0]) || {};
                const balanceObj = (variant.balances && variant.balances[0]) || {};
                const sellingPrice = Number(priceObj.price ?? item.mrp ?? 0);
                const stock = Number(balanceObj.onHand ?? item.stock ?? 100);
                const itemId = String(item.id || `pos-${item.name}`);

                if (!itemMap.has(itemId)) {
                  itemMap.set(itemId, {
                    id: itemId,
                    name: item.name,
                    category: item.category?.name || item.category || 'General Kirana',
                    brand: item.brand || 'Kirana Store',
                    sellingPrice,
                    price: sellingPrice,
                    mrp: Number(item.mrp || sellingPrice),
                    stock,
                    barcode: variant.barcode || item.barcode || '',
                    unit: item.unit || 'pcs'
                  });
                }
              }
            });
          }
        } catch (posErr) {
          console.warn('posApi.getItems fallback notice:', posErr);
        }

        const mergedList = Array.from(itemMap.values());
        if (active) {
          setProducts(mergedList);
        }
      } catch (err) {
        if (active) {
          console.error('Failed to load items:', err);
          setProductError('Unable to load items from database.');
        }
      } finally {
        if (active) setLoadingProducts(false);
      }
    }

    fetchDatabaseProducts();

    // Real-time synchronization when items or categories are added/updated anywhere
    const handleSync = () => {
      fetchDatabaseProducts();
    };
    window.addEventListener('kirana_items_changed', handleSync);
    window.addEventListener('kirana_categories_changed', handleSync);
    window.addEventListener('kirana_stock_changed', handleSync);
    window.addEventListener('storage', handleSync);

    return () => {
      active = false;
      window.removeEventListener('kirana_items_changed', handleSync);
      window.removeEventListener('kirana_categories_changed', handleSync);
      window.removeEventListener('kirana_stock_changed', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, [activeBusinessId]);

  // Extract all categories (from merged products + category catalogue)
  const categories = useMemo(() => {
    const set = new Set();
    // Categories from registered categories
    try {
      const savedCats = kiranaInventoryService.getCategories();
      if (Array.isArray(savedCats)) {
        savedCats.forEach((c) => {
          if (c && c.name && c.status !== 'INACTIVE') set.add(c.name.trim());
        });
      }
    } catch {}
    DEFAULT_KIRANA_CATEGORIES.forEach((c) => {
      if (c && c.name) set.add(c.name.trim());
    });
    // Categories from products
    products.forEach((p) => {
      if (p.category && p.category.trim()) set.add(p.category.trim());
    });
    return Array.from(set).filter(Boolean).sort();
  }, [products]);

  // Filtered Products for Search & Category
  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const matchCat = selectedCategory === 'ALL' || p.category === selectedCategory;
      if (!matchCat) return false;
      if (!q) return true;
      const matchName = (p.name || '').toLowerCase().includes(q);
      const matchBarcode = (p.barcode || '').toLowerCase().includes(q);
      const matchBrand = (p.brand || '').toLowerCase().includes(q);
      const matchCategory = (p.category || '').toLowerCase().includes(q);
      return matchName || matchBarcode || matchBrand || matchCategory;
    });
  }, [products, searchQuery, selectedCategory]);

  // Cart operations
  const addToCart = (product) => {
    setCart((prev) => {
      const existing = prev[product.id];
      const newQty = (existing?.quantity || 0) + 1;
      return {
        ...prev,
        [product.id]: {
          item: product,
          quantity: newQty
        }
      };
    });
  };

  const decrementInCart = (productId) => {
    setCart((prev) => {
      const existing = prev[productId];
      if (!existing) return prev;
      if (existing.quantity <= 1) {
        const next = { ...prev };
        delete next[productId];
        return next;
      }
      return {
        ...prev,
        [productId]: {
          ...existing,
          quantity: existing.quantity - 1
        }
      };
    });
  };

  const updateCartQty = (productId, qty) => {
    const parsed = parseInt(qty, 10);
    if (isNaN(parsed) || parsed <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart((prev) => {
      const existing = prev[productId];
      if (!existing) return prev;
      return {
        ...prev,
        [productId]: {
          ...existing,
          quantity: parsed
        }
      };
    });
  };

  const removeFromCart = (productId) => {
    setCart((prev) => {
      const next = { ...prev };
      delete next[productId];
      return next;
    });
  };

  const clearCart = () => {
    setCart({});
  };

  // Cart List & Totals
  const cartList = useMemo(() => Object.values(cart), [cart]);
  const totalCartCount = useMemo(() => cartList.reduce((acc, c) => acc + c.quantity, 0), [cartList]);
  const subtotal = useMemo(
    () => cartList.reduce((acc, c) => acc + (c.item.sellingPrice || c.item.price || 0) * c.quantity, 0),
    [cartList]
  );

  // Live GST and Grand Total Calculation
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

  // Handle Preset GST Selection
  const handleSelectGstPreset = (rate) => {
    setGstRate(rate);
    setCustomGstInput(String(rate));
    setIsCustomGst(false);
  };

  // Handle Manual Typing of GST Percentage
  const handleCustomGstChange = (e) => {
    const val = e.target.value.replace(/[^0-9.]/g, '');
    setCustomGstInput(val);
    const parsed = parseFloat(val);
    if (!isNaN(parsed)) {
      setGstRate(parsed);
      setIsCustomGst(!GST_PRESETS.includes(parsed));
    }
  };

  // Transition: "Create Bill" -> step 2
  const handleProceedToCreateBill = () => {
    if (cartList.length === 0) {
      setValidationError('Please select at least 1 item to create a bill.');
      return;
    }
    setValidationError('');
    setStep('CONFIGURE_BILL');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Action: "Confirm Bill"
  const handleConfirmBill = async () => {
    if (cartList.length === 0) {
      setValidationError('No items in the bill.');
      return;
    }

    const cleanPhone = customerPhone.replace(/[^0-9]/g, '');
    if (cleanPhone && cleanPhone.length !== 10) {
      setValidationError('Please enter a valid 10-digit mobile number, or leave it blank for walk-in counter cash.');
      return;
    }

    setSubmitting(true);
    setValidationError('');

    try {
      const itemsPayload = cartList.map((entry) => {
        const unitPrice = Number(entry.item.sellingPrice || entry.item.price || 0);
        return {
          id: entry.item.id,
          name: entry.item.name,
          price: unitPrice,
          quantity: entry.quantity,
          lineTotal: unitPrice * entry.quantity,
          unit: entry.item.unit || 'pcs'
        };
      });

      const payload = {
        businessId: activeBusinessId,
        customerName: customerName.trim() || (cleanPhone ? `Customer (${cleanPhone.slice(-4)})` : 'Walk-in Counter Customer'),
        customerPhone: cleanPhone ? `+91${cleanPhone}` : '+919999999999',
        items: itemsPayload,
        subtotal: subtotal,
        gstRate: activeGstRate,
        taxAmount: gstAmount,
        totalAmount: grandTotal,
        paymentMethod: paymentMethod,
        notes: orderNotes.trim() || 'Instant Counter Bill'
      };

      const result = await kiranaOrderService.recordManualBill(payload);

      // Decrement inventory stock locally
      itemsPayload.forEach((it) => {
        try {
          kiranaInventoryService.recordStockMovement({
            productId: it.id,
            movementType: 'SALE',
            quantity: it.quantity,
            referenceType: 'COUNTER_BILL',
            referenceId: result?.billNumber || 'INSTANT-BILL',
            notes: `Instant Bill ${result?.billNumber || ''}`
          });
        } catch (e) {
          console.warn('Inventory record sale failed:', e);
        }
      });

      setConfirmedBill(result || {
        ...payload,
        billNumber: `INV-KIR-${Math.floor(1000 + Math.random() * 9000)}`,
        orderNumber: `KRN-ORD-${Math.floor(1000 + Math.random() * 9000)}`,
        billedAt: new Date().toISOString(),
        businessName: businessName
      });

      setStep('CONFIRMED');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      console.error('Failed to confirm bill:', err);
      setValidationError('Failed to record bill in database. Please check connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // ── Print Bill Feature ───────────────────────────────────────────────────
  const handlePrintBill = () => {
    window.print();
  };

  // ── Download Bill PDF Feature (jsPDF) ───────────────────────────────────
  const handleDownloadBillPDF = () => {
    if (!confirmedBill) return;

    try {
      const billItems = confirmedBill.items || [];
      const totalHeight = Math.max(160, 115 + billItems.length * 6.5);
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
      doc.text('GST / TAX INVOICE - RETAIL COUNTER', pageWidth / 2, y + 3.8, { align: 'center' });
      y += 8.5;

      // Invoice & Customer Info
      doc.setFontSize(7.5);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text(`Bill No: ${confirmedBill.billNumber || 'INV-KIR-2001'}`, 5, y);
      y += 3.8;

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 116, 139);
      const dateStr = new Date(confirmedBill.billedAt || Date.now()).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
      doc.text(`Date: ${dateStr}`, 5, y);
      y += 3.8;

      if (confirmedBill.customerPhone && confirmedBill.customerPhone !== '+919999999999') {
        doc.text('Customer: ', 5, y);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(0, 77, 57);
        doc.text(confirmedBill.customerName || 'Customer', 20, y);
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
      billItems.forEach((it, idx) => {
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
      doc.text('THANK YOU FOR SHOPPING WITH US!', pageWidth / 2, y, { align: 'center' });
      y += 3.5;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.5);
      doc.setTextColor(100, 116, 139);
      doc.text('Visit Again! Digital Loyalty App Powered', pageWidth / 2, y, { align: 'center' });

      // Save PDF
      const fileName = `Bill_${confirmedBill.billNumber || 'Instant'}.pdf`;
      doc.save(fileName);
    } catch (err) {
      console.error('PDF generation error:', err);
      alert('Error generating PDF bill. You can use Print Bill option.');
    }
  };

  // Reset and start new bill
  const handleStartNewBill = () => {
    setCart({});
    setCustomerPhone('');
    setCustomerName('');
    setOrderNotes('');
    setValidationError('');
    setConfirmedBill(null);
    setStep('SELECT_ITEMS');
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
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                <h1 className="text-base sm:text-lg font-black text-slate-900 tracking-tight flex items-center gap-1.5">
                  <span>Instant Bill</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold border border-emerald-200">
                    Counter POS
                  </span>
                </h1>
              </div>
              <p className="text-[11px] text-slate-500 font-medium">
                {businessName} &bull; Section 2 Instant Billing Terminal
              </p>
            </div>
          </div>

          {/* Stepper Indicator */}
          <div className="hidden md:flex items-center gap-2 text-xs font-bold">
            <div
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border transition-all ${
                step === 'SELECT_ITEMS'
                  ? 'bg-emerald-50 border-emerald-400 text-emerald-800 ring-2 ring-emerald-500/10'
                  : 'bg-white border-slate-200 text-slate-500'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-black">
                1
              </span>
              <span>1. Select Items</span>
            </div>

            <ArrowRight className="w-3.5 h-3.5 text-slate-400" />

            <div
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border transition-all ${
                step === 'CONFIGURE_BILL'
                  ? 'bg-emerald-50 border-emerald-400 text-emerald-800 ring-2 ring-emerald-500/10'
                  : 'bg-white border-slate-200 text-slate-500'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black ${
                  step === 'CONFIGURE_BILL' || step === 'CONFIRMED' ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'
                }`}
              >
                2
              </span>
              <span>2. Review & Add GST</span>
            </div>

            <ArrowRight className="w-3.5 h-3.5 text-slate-400" />

            <div
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border transition-all ${
                step === 'CONFIRMED'
                  ? 'bg-emerald-50 border-emerald-400 text-emerald-800 ring-2 ring-emerald-500/10'
                  : 'bg-white border-slate-200 text-slate-500'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black ${
                  step === 'CONFIRMED' ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'
                }`}
              >
                3
              </span>
              <span>3. Print & Download</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/kirana/dashboard"
              className="text-xs font-bold text-slate-600 hover:text-slate-900 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors"
            >
              Dashboard
            </Link>
          </div>
        </div>
      </header>

      {/* ── STEP 1: ITEM SELECTION VIEW ── */}
      {step === 'SELECT_ITEMS' && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left 8 Cols: Item Catalog with Search & Filters */}
            <div className="lg:col-span-8 space-y-4">
              {/* Search Bar & Stats */}
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search items by name, barcode, brand, or category..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs sm:text-sm font-medium outline-none focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/15 transition-all"
                    />
                    {searchQuery && (
                      <button
                        onClick={() => setSearchQuery('')}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600 font-bold"
                      >
                        Clear
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2 text-xs font-bold text-slate-500 shrink-0">
                    <CountBadge count={filteredProducts.length} className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700">
                      {filteredProducts.length} {filteredProducts.length === 1 ? 'Product' : 'Products'} Available
                    </CountBadge>
                  </div>
                </div>

                {/* Category Chips Filter */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-1 scrollbar-none text-xs">
                  <button
                    onClick={() => setSelectedCategory('ALL')}
                    className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all ${
                      selectedCategory === 'ALL'
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                    }`}
                  >
                    All Categories
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-3 py-1.5 rounded-xl font-semibold whitespace-nowrap transition-all ${
                        selectedCategory === cat
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Validation Warning */}
              {validationError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-bold flex items-center justify-between">
                  <span>{validationError}</span>
                  <button onClick={() => setValidationError('')} className="text-rose-600 hover:underline">
                    Dismiss
                  </button>
                </div>
              )}

              {/* Loading State */}
              {loadingProducts ? (
                <div className="p-12 text-center bg-white rounded-2xl border border-slate-200">
                  <div className="w-8 h-8 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
                  <p className="text-xs font-bold text-slate-600">Loading products from Kirana database...</p>
                </div>
              ) : filteredProducts.length === 0 ? (
                /* Empty Products State */
                <div className="p-12 text-center bg-white rounded-2xl border border-dashed border-slate-300">
                  <Package className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                  <h3 className="text-sm font-bold text-slate-800">No items match your search</h3>
                  <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                    Try adjusting the search query or category filter. You can also add new items in Product & Stocks section.
                  </p>
                  <Link
                    to="/kirana/items/new"
                    className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add New Item to Store</span>
                  </Link>
                </div>
              ) : (
                /* Product Grid */
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {filteredProducts.map((product) => {
                    const cartItem = cart[product.id];
                    const selectedQty = cartItem?.quantity || 0;
                    const price = product.sellingPrice || product.price || 0;

                    return (
                      <div
                        key={product.id}
                        className={`bg-white rounded-2xl p-4 border transition-all flex flex-col justify-between ${
                          selectedQty > 0
                            ? 'border-emerald-500 ring-2 ring-emerald-500/15 shadow-sm bg-emerald-50/20'
                            : 'border-slate-200 hover:border-slate-300 hover:shadow-xs'
                        }`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2 mb-1.5">
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 truncate max-w-[130px]">
                              {product.category || 'General'}
                            </span>
                            {product.stock <= 5 && product.stock > 0 && (
                              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200">
                                Low Stock: {product.stock}
                              </span>
                            )}
                          </div>

                          <h4 className="text-xs font-black text-slate-900 line-clamp-2 leading-snug">
                            {product.name}
                          </h4>

                          <p className="text-[10px] text-slate-400 font-medium mt-0.5">
                            {product.brand && `${product.brand} • `}
                            {product.barcode ? `Barcode: ${product.barcode}` : 'Standard FMCG'}
                          </p>
                        </div>

                        <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                          <div>
                            <div className="text-sm font-black text-slate-900">{formatINR(price)}</div>
                            {product.mrp > price && (
                              <div className="text-[10px] text-slate-400 line-through">
                                MRP {formatINR(product.mrp)}
                              </div>
                            )}
                          </div>

                          {/* Add or Counter Controls */}
                          {selectedQty === 0 ? (
                            <button
                              type="button"
                              onClick={() => addToCart(product)}
                              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs transition-colors flex items-center gap-1 shadow-xs active:scale-95"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Add</span>
                            </button>
                          ) : (
                            <div className="flex items-center gap-1 bg-white border border-emerald-400 rounded-xl p-0.5 shadow-2xs">
                              <button
                                type="button"
                                onClick={() => decrementInCart(product.id)}
                                className="w-7 h-7 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold transition-colors"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="w-6 text-center text-xs font-black text-emerald-900">
                                {selectedQty}
                              </span>
                              <button
                                type="button"
                                onClick={() => addToCart(product)}
                                className="w-7 h-7 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center font-bold transition-colors"
                              >
                                <Plus className="w-3 h-3" />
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

            {/* Right 4 Cols: Current Bill Summary & "Create Bill" Trigger */}
            <div className="lg:col-span-4 sticky top-20 space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col max-h-[85vh]">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold">
                      <ShoppingCart className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-black text-slate-900">Current Selection</h3>
                      <p className="text-[10px] text-slate-500">{totalCartCount} items chosen</p>
                    </div>
                  </div>

                  {cartList.length > 0 && (
                    <button
                      type="button"
                      onClick={clearCart}
                      className="text-[11px] font-bold text-rose-600 hover:text-rose-800 flex items-center gap-1"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Clear</span>
                    </button>
                  )}
                </div>

                {/* Selected Items Scroll Area */}
                <div className="flex-1 overflow-y-auto py-3 space-y-2.5 min-h-[180px] max-h-[380px] scrollbar-thin">
                  {cartList.length === 0 ? (
                    <div className="h-44 flex flex-col items-center justify-center text-center text-slate-400 p-4">
                      <ShoppingCart className="w-8 h-8 stroke-1 text-slate-300 mb-2" />
                      <p className="text-xs font-semibold text-slate-500">No items selected yet</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        Tap "Add" on any item from the left catalog to start building the bill
                      </p>
                    </div>
                  ) : (
                    cartList.map((entry) => {
                      const itemPrice = entry.item.sellingPrice || entry.item.price || 0;
                      const lineTotal = itemPrice * entry.quantity;

                      return (
                        <div
                          key={entry.item.id}
                          className="p-2.5 rounded-xl bg-slate-50/80 border border-slate-100 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0 flex-1">
                            <h5 className="text-xs font-black text-slate-900 truncate">
                              {entry.item.name}
                            </h5>
                            <div className="text-[10px] text-slate-500 mt-0.5">
                              {formatINR(itemPrice)} &times; {entry.quantity} {entry.item.unit || 'pcs'}
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <div className="text-xs font-black text-slate-900">{formatINR(lineTotal)}</div>
                            <div className="flex items-center gap-1 mt-1">
                              <button
                                type="button"
                                onClick={() => decrementInCart(entry.item.id)}
                                className="w-5 h-5 rounded bg-white border border-slate-200 text-slate-700 flex items-center justify-center text-[10px] font-bold"
                              >
                                -
                              </button>
                              <span className="text-[11px] font-bold w-4 text-center">
                                {entry.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => addToCart(entry.item)}
                                className="w-5 h-5 rounded bg-white border border-slate-200 text-slate-700 flex items-center justify-center text-[10px] font-bold"
                              >
                                +
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Subtotal & Next Step Action */}
                <div className="pt-3 border-t border-slate-100 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-600">Selected Items ({totalCartCount}):</span>
                    <span className="font-black text-slate-900 text-sm">{formatINR(subtotal)}</span>
                  </div>

                  {/* Primary Trigger Button: EXACTLY "Create Bill" */}
                  <button
                    type="button"
                    disabled={cartList.length === 0}
                    onClick={handleProceedToCreateBill}
                    className={`w-full py-3 px-4 rounded-xl text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition-all shadow-md active:scale-98 ${
                      cartList.length > 0
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20 cursor-pointer'
                        : 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
                    }`}
                  >
                    <FileText className="w-4 h-4" />
                    <span>Create Bill &bull; {formatINR(subtotal)}</span>
                    <ArrowRight className="w-4 h-4 ml-auto" />
                  </button>

                  <p className="text-[10px] text-center text-slate-400 font-medium">
                    Next step opens bill review, GST addition (e.g. 5% / 10%), and customer phone.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── STEP 2: CONFIGURE & REVIEW BILL VIEW ── */}
      {step === 'CONFIGURE_BILL' && (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
          {/* Header & Back Button */}
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setStep('SELECT_ITEMS')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-xs transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>&larr; Back to Item Selection</span>
            </button>

            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
              Step 2 of 3: Bill Configuration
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
            {/* Left 7 Cols: Review Items Table */}
            <div className="md:col-span-7 bg-white rounded-3xl border border-slate-200 p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <h3 className="text-sm font-black text-slate-900">Review Selected Items</h3>
                  <p className="text-[11px] text-slate-500">{totalCartCount} items in this counter bill</p>
                </div>
                <button
                  type="button"
                  onClick={() => setStep('SELECT_ITEMS')}
                  className="text-xs font-bold text-emerald-600 hover:underline"
                >
                  + Add more
                </button>
              </div>

              {/* Items List */}
              <div className="space-y-2">
                {cartList.map((entry, idx) => {
                  const price = entry.item.sellingPrice || entry.item.price || 0;
                  const lineTotal = price * entry.quantity;

                  return (
                    <div
                      key={entry.item.id}
                      className="p-3 rounded-2xl bg-slate-50/70 border border-slate-100 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-5 h-5 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center text-[10px] font-black shrink-0">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <h4 className="font-black text-slate-900 truncate">{entry.item.name}</h4>
                          <p className="text-[10px] text-slate-500">
                            {formatINR(price)} &times; {entry.quantity} {entry.item.unit || 'pcs'}
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="font-black text-slate-900">{formatINR(lineTotal)}</div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Items Subtotal Row */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-slate-700">
                <span>Items Subtotal:</span>
                <span className="text-sm font-black text-slate-900">{formatINR(subtotal)}</span>
              </div>
            </div>

            {/* Right 5 Cols: GST & Customer Phone & "Confirm Bill" */}
            <div className="md:col-span-5 space-y-4">
              {/* GST Addition Card */}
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
                    <Phone className="w-4 h-4 text-emerald-600" />
                    <h3 className="text-sm font-black text-slate-900">Customer Phone Number</h3>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Bill will automatically appear in customer's mobile app history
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
                      placeholder="9876543210 (10 digits)"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value.replace(/[^0-9]/g, ''))}
                      className="w-full pl-11 pr-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs sm:text-sm font-black tracking-wide outline-none focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/15"
                    />
                  </div>
                  <p className="text-[10px] text-slate-400">
                    Optional for walk-in counter cash. Enter phone to link loyalty & send bill receipt.
                  </p>
                </div>

                {/* Customer Name (Optional) */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600">Customer Name (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Ramesh Kumar"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 text-xs font-medium outline-none focus:border-emerald-500 focus:bg-white"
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
                              ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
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
                  disabled={submitting || cartList.length === 0}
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
                      <span>Recording Bill in Database...</span>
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

      {/* ── STEP 3: BILL CONFIRMED VIEW (Print & Download Bill) ── */}
      {step === 'CONFIRMED' && confirmedBill && (
        <div className="max-w-xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
          {/* Success Banner */}
          <div className="bg-emerald-600 rounded-3xl p-6 text-white text-center shadow-lg space-y-2">
            <div className="w-12 h-12 rounded-full bg-white/20 border border-white/30 flex items-center justify-center mx-auto mb-1">
              <Check className="w-6 h-6 text-white stroke-[3]" />
            </div>
            <h2 className="text-lg font-black tracking-tight">Bill Confirmed Successfully!</h2>
            <p className="text-xs text-emerald-100 font-medium">
              Invoice #{confirmedBill.billNumber} has been recorded in the database.
              {confirmedBill.customerPhone && confirmedBill.customerPhone !== '+919999999999' && (
                <span> Synced to customer mobile app.</span>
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
                Official Retail Counter GST Tax Invoice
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

            {/* Customer Details if present */}
            {confirmedBill.customerPhone && confirmedBill.customerPhone !== '+919999999999' && (
              <div className="py-2 border-b border-dashed border-slate-300 text-[11px] space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Customer:</span>
                  <span className="font-bold">{confirmedBill.customerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Mobile:</span>
                  <span className="font-bold">{confirmedBill.customerPhone}</span>
                </div>
              </div>
            )}

            {/* Items Table */}
            <div className="py-2 border-b border-dashed border-slate-300 space-y-2">
              <div className="grid grid-cols-12 text-[10px] font-black text-slate-500 pb-1 border-b border-slate-200">
                <span className="col-span-6">ITEM</span>
                <span className="col-span-2 text-right">QTY</span>
                <span className="col-span-4 text-right">TOTAL</span>
              </div>
              {(confirmedBill.items || []).map((it, idx) => (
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

          {/* Action Buttons: Print Bill & Download Bill & New Bill */}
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

            {/* Create Another Bill */}
            <button
              type="button"
              onClick={handleStartNewBill}
              className="w-full py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Create Another Bill</span>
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
    </div>
  );
}

