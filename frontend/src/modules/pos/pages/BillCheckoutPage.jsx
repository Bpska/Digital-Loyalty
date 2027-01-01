import { safeErrorMessage } from '@/core/api/apiError';
import { createSecureId } from '@/shared/utils/secureId';
import PageBreadcrumbTrail from '@/shared/components/layout/PageBreadcrumbTrail';
import { tenantStorageKey } from '@/shared/api/tenantStorage';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { readCheckoutDraft } from '../utils/checkoutDraft';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { useAuthStore } from '@/shared/store/authStore';
import { brandFoodPanelText, getFoodPanelBrand } from '@/shared/utils/businessPanel';
import PosHeaderMenu from '../components/PosHeaderMenu';
import CafeTaxInvoiceReceipt from '../components/CafeTaxInvoiceReceipt';
import {
  ReceiptIndianRupee as Receipt,
  UtensilsCrossed,
  CreditCard,
  IndianRupee as DollarSign,
  QrCode,
  Printer,
  Download,
  Share2,
  CheckCircle2,
  CircleAlert,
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
import CustomerRewards from '../components/CustomerRewards';

export default function BillCheckoutPage() {
  const [params] = useSearchParams();
  const [draft] = useState(() => readCheckoutDraft(localStorage, tenantStorageKey('heylane_pending_bill'), params.get('tableId')));
  if (!draft) return <Navigate to="/pos/items" replace />;
  return <ConfirmedBillCheckoutPage draft={draft} />;
}

function ConfirmedBillCheckoutPage({ draft }) {
  const navigate = useNavigate();
  const { getActiveBranch, businessCategory } = useMockSessionStore();
  const user = useAuthStore((s) => s.user);
  const userCategory = user?.businessCategory || user?.business?.category;
  const resolvedCategory = businessCategory || userCategory || 'CAFE';
  const foodBrand = getFoodPanelBrand(resolvedCategory);
  const t = (text) => brandFoodPanelText(text, resolvedCategory);
  const activeBranch = getActiveBranch();

  const selectedTableId = draft.tableId;
  const [currentTable] = useState(() => ({ id: draft.tableId, name: draft.tableName, area: draft.area, kotId: draft.kotId, guestCount: draft.guestCount }));
  const sourcePath = draft.tableId === 'COUNTER' ? '/pos/items' : '/pos/tables';
  const [billItems, setBillItems] = useState(() => draft.items.map(item => ({ ...item })));
  const [customerPhone, setCustomerPhone] = useState(draft.customerPhone || '');
  const [customerName, setCustomerName] = useState(draft.customerName || '');

  // Discount & Tax settings
  const [discountType, setDiscountType] = useState('PERCENT'); // 'PERCENT' | 'FLAT'
  const [discountValue, setDiscountValue] = useState(0); // 0, 5, 10, 15, 20 etc.
  const couponCode = draft.couponCode || null;
  // Points and stamp reward the guest chose to spend on this bill.
  const [redeemPoints, setRedeemPoints] = useState(0);
  const [useStampReward, setUseStampReward] = useState(false);
  const isExistingTableOrder = Boolean(selectedTableId && selectedTableId !== 'COUNTER');
  // Payment method
  const [paymentMode, setPaymentMode] = useState('CASH'); // 'CASH' | 'UPI' | 'CARD'
  const [cashTendered, setCashTendered] = useState('');
  const [upiQrDataUrl, setUpiQrDataUrl] = useState('');
  const [upiMeta, setUpiMeta] = useState(null);
  const [upiQrError, setUpiQrError] = useState('');
  const [upiReference, setUpiReference] = useState('');
  const [upiConfirmed, setUpiConfirmed] = useState(false);

  // Generated receipt modal
  const [finalReceipt, setFinalReceipt] = useState(null);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [paymentNotice, setPaymentNotice] = useState(null);
  const [quoteResult, setQuoteResult] = useState(null);
  const [quoteRevision, setQuoteRevision] = useState(0);
  const [checkoutId] = useState(() => draft.checkoutId || createSecureId());
  const paymentInFlight = useRef(false);
  const branchAddress = [
    activeBranch?.addressLine1,
    activeBranch?.addressLine2,
    activeBranch?.city,
    activeBranch?.state,
    activeBranch?.postalCode,
  ].filter(Boolean).join(', ') || activeBranch?.address || '';
  const cashierName = user?.name || user?.fullName || 'Staff';

  const showPaymentNotice = (message, type = 'error') => {
    setPaymentNotice({ message, type, at: new Date() });
  };

  // Modify item quantity
  const handleUpdateItemQty = (index, delta) => {
    const updated = [...billItems];
    const newQty = Number(updated[index].qty) + delta;
    if (newQty <= 0) {
      updated.splice(index, 1);
    } else {
      updated[index] = { ...updated[index], qty: newQty };
    }
    setBillItems(updated);
  };

  // ── FINANCIAL CALCULATIONS ──
  const pricingRequest = useMemo(() => ({
    branchId: activeBranch?.id,
    ...(isExistingTableOrder ? { tableId: selectedTableId } : {
      items: billItems.map(item => ({
        id: item.id, itemId: item.itemId || item.id, variantId: item.variantId || undefined, qty: Number(item.qty),
      })),
    }),
    ...(discountType === 'PERCENT'
      ? { discountPercent: Number(discountValue) || 0 }
      : { discountAmount: Math.max(0, Number(discountValue) || 0) }),
    // A full mobile number lets a verified VIP pass come off the bill.
    ...(customerPhone.replace(/\D/g, '').length >= 10 ? { customerPhone } : {}),
    ...(redeemPoints > 0 ? { redeemPoints } : {}),
    ...(useStampReward ? { useStampReward } : {}),
  }), [activeBranch?.id, isExistingTableOrder, selectedTableId, billItems, discountType, discountValue, customerPhone, redeemPoints, useStampReward]);

  useEffect(() => {
    if (!isExistingTableOrder && !billItems.length) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const result = await restaurantApi.previewBill(pricingRequest, controller.signal);
        const quote = result?.data ?? result;
        if (!Array.isArray(quote?.items) || !Number.isFinite(quote.grandTotal)) throw new Error('Billing returned an invalid total.');
        if (!controller.signal.aborted) setQuoteResult({ request: pricingRequest, revision: quoteRevision, quote });
      } catch (error) {
        if (!controller.signal.aborted) setQuoteResult({ request: pricingRequest, revision: quoteRevision, error: safeErrorMessage(error, 'Could not load the bill total.') });
      }
    }, 150);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [pricingRequest, quoteRevision, isExistingTableOrder, billItems.length]);

  const currentQuote = quoteResult?.request === pricingRequest && quoteResult.revision === quoteRevision ? quoteResult : null;
  const quote = currentQuote?.quote;
  const displayItems = quote?.items ?? billItems;
  const { subtotal = 0, discountAmount = 0, taxableAmount = 0, cgst = 0, sgst = 0, igst = 0, cess = 0, grandTotal = 0, paidTotal = 0 } = quote ?? {};
  const gstAmount = cgst + sgst + igst + cess;
  // Kept while a new total loads, so the reward buttons do not flicker or reset.
  const subtotalForRewards = quote?.subtotal ?? billItems.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.qty || 0), 0);
  const taxRows = [['CGST', cgst], ['SGST', sgst], ['IGST', igst], ['Cess', cess]].filter(([, amount]) => amount > 0);

  const parsedCashTendered = cashTendered === '' ? NaN : Number(cashTendered);
  const isCashInsufficient =
    paymentMode === 'CASH' &&
    grandTotal > 0 &&
    (!Number.isFinite(parsedCashTendered) || parsedCashTendered < grandTotal);
  const changeDue = Number.isFinite(parsedCashTendered) ? Math.max(0, Number((parsedCashTendered - grandTotal).toFixed(2))) : 0;

  // Fetch branch-configured UPI QR from backend whenever Grand Total or branch updates
  useEffect(() => {
    let cancelled = false;
    if (paymentMode !== 'UPI' || !quote || grandTotal <= 0) {
      setUpiQrDataUrl('');
      setUpiMeta(null);
      setUpiQrError('');
      return;
    }
    setUpiQrError('');
    setUpiMeta(null);
    setUpiQrDataUrl('');
    setUpiConfirmed(false);
    setUpiReference('');
    (async () => {
      try {
        const res = await restaurantApi.getUpiQr({
          branchId: activeBranch?.id,
          amount: grandTotal.toFixed(2),
          tableCode: currentTable?.name,
          orderId: draft?.orderRef,
        });
        const data = res?.data || res;
        if (!data?.upiUri) {
          throw new Error('Branch UPI ID (VPA) is not configured.');
        }
        const url = await QRCode.toDataURL(data.upiUri, {
          width: 200,
          margin: 2,
          color: { dark: '#0f172a', light: '#ffffff' },
        });
        if (!cancelled) {
          setUpiMeta(data);
          setUpiQrDataUrl(url);
        }
      } catch (err) {
        if (!cancelled) {
          setUpiMeta(null);
          setUpiQrDataUrl('');
          setUpiQrError(
            err?.error?.message ||
            err?.response?.data?.message ||
            err?.message ||
            'Branch UPI ID (VPA) is not configured.',
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [paymentMode, quote, grandTotal, activeBranch?.id, currentTable?.name, draft?.orderRef]);

  // ── CLICK "PAYMENT SUCCESS" BUTTON ──
  const handlePaymentSuccess = async () => {
    if (!quote || paymentInFlight.current || finalReceipt) return;
    if (billItems.length === 0) {
      showPaymentNotice('Add an item before confirming payment.');
      return;
    }
    if (paymentMode === 'CASH') {
      if (cashTendered === '' || !Number.isFinite(parsedCashTendered)) {
        showPaymentNotice('Enter the actual cash amount received from the customer.');
        return;
      }
      if (parsedCashTendered < grandTotal) {
        showPaymentNotice(`Insufficient cash received: ₹${parsedCashTendered.toFixed(2)} is less than bill total ₹${grandTotal.toFixed(2)}.`);
        return;
      }
    }
    if (paymentMode === 'UPI' && grandTotal > 0) {
      if (upiQrError || !upiMeta?.payeeVpa || Number(upiMeta.amount) !== grandTotal) {
        showPaymentNotice(upiQrError || 'Wait for the UPI QR for this bill total.');
        return;
      }
      if (!upiReference.trim() || upiReference.trim().length < 4) {
        showPaymentNotice('Enter the customer UPI transaction reference / UTR before confirming.');
        return;
      }
      if (!upiConfirmed) {
        showPaymentNotice('Confirm that UPI payment is verified before issuing the receipt.');
        return;
      }
    }

    paymentInFlight.current = true;
    setIsProcessingPayment(true);
    setPaymentNotice(null);

    const now = new Date();

    let settleData = null;
    // Save payment before clearing the confirmed bill or releasing its table.
    try {
      const res = await restaurantApi.settleBill(
        {
          ...pricingRequest,
          expectedTotal: grandTotal,
          paymentMode,
          upiConfirmed: paymentMode === 'UPI' ? upiConfirmed : undefined,
          paymentReference: paymentMode === 'UPI' ? upiReference.trim() : undefined,
          cashTendered: paymentMode === 'CASH' ? parsedCashTendered : undefined,
          amountPaid: paymentMode === 'CASH' ? parsedCashTendered : grandTotal,
          couponCode: couponCode || undefined,
          customerPhone,
          customerName,
          checkoutId,
        },
        checkoutId,
      );
      settleData = res?.data || res;
      if (typeof settleData?.invoiceNo !== 'string' || !settleData.invoiceNo.trim()) {
        throw new Error('The server did not return a receipt number. Retry this bill to recover the receipt.');
      }
    } catch (e) {
      paymentInFlight.current = false;
      setIsProcessingPayment(false);
      if ((e?.statusCode ?? e?.response?.status) === 409 && /bill total changed/i.test(e.message)) setQuoteRevision(value => value + 1);
      const message = safeErrorMessage(e, 'Payment could not be confirmed. Please try again.');
      showPaymentNotice(message === 'Request validation failed' ? 'The server rejected the checkout details. Review the bill and payment details, then try again.' : message);
      return;
    }

    const authoritativeInvoiceNo = settleData.invoiceNo;
    const receiptPayload = {
      invoiceNo: authoritativeInvoiceNo,
      date: now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      time: now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }),
      branchName: settleData?.branchName || activeBranch?.name || foodBrand.defaultBusinessName,
      gstin: settleData.gstin,
      address: settleData?.address || branchAddress,
      phone: settleData?.phone || activeBranch?.phone || '',
      tableName: currentTable?.name || 'Counter Sale',
      area: currentTable?.area || (isExistingTableOrder ? 'Dine-In' : 'Counter Takeaway'),
      customerPhone: customerPhone || 'Walk-in Guest',
      customerName: customerName || 'Valued Customer',
      cashier: settleData?.cashier || cashierName,
      items: displayItems,
      subtotal,
      discountAmount,
      couponCode,
      discountPercent: discountType === 'PERCENT' ? discountValue : 0,
      taxableAmount,
      gstAmount,
      cgstAmount: cgst,
      sgstAmount: sgst,
      igstAmount: igst,
      cessAmount: cess,
      paidTotal,
      grandTotal: settleData?.grandTotal !== undefined ? Number(settleData.grandTotal) : grandTotal,
      paymentMode,
      paymentReference: settleData?.paymentReference || (paymentMode === 'UPI' ? upiReference.trim() : undefined),
      cashTendered: paymentMode === 'CASH' ? parsedCashTendered : null,
      changeDue: paymentMode === 'CASH' ? Number(settleData.changeDue ?? changeDue) : null
    };

    // Update the local table cache after successful settlement.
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

      } catch (err) {
        console.warn('Free table notice:', err);
      }

    }

    // 3. Save completed invoice to storage
    try {
      const invoiceKey = tenantStorageKey('heylane_invoices');
      const invoices = JSON.parse(localStorage.getItem(invoiceKey) || '[]');
      localStorage.setItem(invoiceKey, JSON.stringify([receiptPayload, ...invoices.filter(invoice => invoice.invoiceNo !== authoritativeInvoiceNo)]));
    } catch { }

    try {
      const draftKey = tenantStorageKey('heylane_pending_bill');
      const pending = JSON.parse(localStorage.getItem(draftKey) || 'null');
      if (pending?.tableId === draft.tableId && pending.checkoutId === draft.checkoutId) localStorage.removeItem(draftKey);
    } catch { }

    // Cross-tab broadcast
    window.dispatchEvent(new Event('heylane_table_updated'));
    window.dispatchEvent(new Event('storage'));

    setIsProcessingPayment(false);
    setFinalReceipt(receiptPayload);
    showPaymentNotice(`Receipt ${authoritativeInvoiceNo} generated.`, 'success');
  };

  // Start Next Bill / Reset
  const handleStartNewBill = () => {
    setFinalReceipt(null);
    setBillItems([]);
    setCustomerPhone('');
    setCustomerName('');
    setDiscountValue(0);
    setCashTendered('');
    navigate(sourcePath);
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
        const addrLines = doc.splitTextToSize(String(receipt.address), pageWidth - 10);
        doc.text(addrLines, pageWidth / 2, y, { align: 'center' });
        y += addrLines.length * 3.8;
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
        doc.text(`${price.toFixed(2)}`, 58, y, { align: 'right' });
        doc.text(`${itemLinePrice.toFixed(2)}`, pageWidth - 5, y, { align: 'right' });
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
        doc.text(`CGST (${Number(((receipt.gstRate || 0) / 2).toFixed(3))}%):`, 5, y);
        doc.text(`Rs. ${receipt.cgstAmount || (receipt.gstAmount / 2).toFixed(2)}`, pageWidth - 5, y, { align: 'right' });
        y += 4;
        doc.text(`SGST (${Number(((receipt.gstRate || 0) / 2).toFixed(3))}%):`, 5, y);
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


  return (
    <div className="owner-page-container w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-12 text-[#2B1409] font-sans select-none space-y-4">
      {/* ── BREADCRUMB & HEADER ── */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3.5">
        <div>
          <PageBreadcrumbTrail className="flex items-center gap-1.5 text-xs font-medium text-[#7D6252] mb-1.5">
            <span className="text-[#4A200D] font-bold">{t('☕ Café Operations')}</span>
            <span>/</span>
            <span className="text-[#6F5444]">POS & Billing System</span>
            <span>/</span>
            <span className="text-[#2B1409] font-extrabold">Bill (Checkout)</span>
          </PageBreadcrumbTrail>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl sm:text-[26px] font-extrabold text-[#4A1D0A] tracking-tight">
              Create Final Bill & Payment
            </h1>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E6F6EC] border border-[#C0E7CE] text-[#146C3B] text-xs font-bold">
              <ShieldCheck className="w-3.5 h-3.5 text-[#16A34A]" />
              GST Tax Billing
            </span>
          </div>
          <p className="text-xs sm:text-[13px] text-[#6F5444] font-medium mt-0.5">
            Review the bill total and confirm the payment to generate a receipt.
          </p>
        </div>

        {/* Navigation Quick Menu */}
        <PosHeaderMenu
          items={[
            { label: 'Table Billing', to: '/pos/tables', icon: UtensilsCrossed, highlight: true },
            { label: 'Items (Counter Menu)', to: '/pos/items', icon: ShoppingBag },
            { label: 'Bill History', to: '/pos/history', icon: Receipt },
          ]}
        />
      </div>

      {paymentNotice && (
        <div
          role={paymentNotice.type === 'error' ? 'alert' : 'status'}
          className={`mb-5 flex items-start gap-2 rounded-2xl border p-3.5 text-xs sm:text-sm ${paymentNotice.type === 'error' ? 'border-red-200 bg-red-50 text-red-900' : 'border-emerald-200 bg-emerald-50 text-emerald-900'}`}
        >
          {paymentNotice.type === 'error' ? <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" /> : <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}
          <div className="flex-1">
            <p className="font-bold">{paymentNotice.type === 'error' ? 'Receipt not confirmed' : 'Payment saved'}</p>
            <p>{paymentNotice.message}</p>
            <time dateTime={paymentNotice.at.toISOString()} className="mt-1 block text-xs">
              {paymentNotice.at.toLocaleTimeString('en-IN', { timeStyle: 'short', timeZone: 'Asia/Kolkata' })} IST
            </time>
          </div>
          <button type="button" onClick={() => setPaymentNotice(null)} aria-label="Dismiss payment notice"><X className="h-4 w-4" /></button>
        </div>
      )}

      {/* ── TABLE SWITCHER QUICK BAR ── */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 mb-6 flex flex-wrap items-center justify-between gap-4 shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#F7E6D5] border border-[#EAD7C4] flex items-center justify-center text-[#8B3E12] font-bold">
            <UtensilsCrossed className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold text-[#8C6D5B] uppercase tracking-wider block">
              Currently Billing:
            </span>
            <div className="flex items-center gap-2">
              <span className="text-base font-extrabold text-[#2B1409]">
                {currentTable?.name || 'No Table Selected'}
              </span>
              {currentTable?.area && (
                <span className="px-2 py-0.2 rounded-md bg-[#FAF3EB] border border-[#EAD7C4] text-[10px] font-bold text-[#6E391B]">
                  {currentTable.area}
                </span>
              )}
            </div>
          </div>
        </div>

        <button type="button" onClick={() => navigate(sourcePath)} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold hover:bg-slate-50">
          <ArrowLeft className="h-4 w-4" /> Back to {draft.tableId === 'COUNTER' ? 'Quick Items' : 'Table Billing'}
        </button>
      </div>

      {/* ── MAIN TWO-COLUMN BILLING LAYOUT ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* ════════ LEFT COLUMN (7 COLS): ITEMS & ADJUSTMENTS ════════ */}
        <div className="lg:col-span-7 space-y-4">
          {/* 1. Customer Information Card */}
          <div className="bg-[#FFFDFB] border border-[#EFE2D3] rounded-2xl p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] space-y-3">
            <span className="text-xs font-extrabold text-[#4A1D0A] uppercase tracking-wider block">
              Customer Information
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-[#5A3419] mb-1">
                  Customer Mobile (Optional)
                </label>
                <div className="relative">
                  <Phone className="w-3.5 h-3.5 text-[#8C6D5B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="tel"
                    placeholder="e.g. 98765 43210"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="w-full h-9 pl-9 pr-3 bg-[#FAF6F0] border border-[#E6D5C4] rounded-xl text-xs text-[#2B1409] placeholder-[#9C8171] focus:outline-none focus:bg-white focus:border-[#B85219] transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#5A3419] mb-1">
                  Customer Name (Optional)
                </label>
                <div className="relative">
                  <User className="w-3.5 h-3.5 text-[#8C6D5B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="e.g. Rahul Sharma"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full h-9 pl-9 pr-3 bg-[#FAF6F0] border border-[#E6D5C4] rounded-xl text-xs text-[#2B1409] placeholder-[#9C8171] focus:outline-none focus:bg-white focus:border-[#B85219] transition-colors"
                  />
                </div>
              </div>
            </div>
            <CustomerRewards
              phone={customerPhone}
              billAmount={subtotalForRewards}
              redeemPoints={redeemPoints}
              onRedeemPoints={setRedeemPoints}
              useStampReward={useStampReward}
              onStampReward={setUseStampReward}
              onVipApplied={() => setQuoteRevision((value) => value + 1)}
            />
          </div>

          {/* 2. Order Items Table Card */}
          <div className="bg-[#FFFDFB] border border-[#EFE2D3] rounded-2xl p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] space-y-3">
            <div className="flex items-center justify-between pb-2.5 border-b border-[#F2E5D7]">
              <span className="text-xs font-extrabold text-[#4A1D0A] uppercase tracking-wider">
                Bill Items ({displayItems.length})
              </span>
              {quote && <span className="text-xs font-mono font-bold text-[#6F5444]">Subtotal: ₹{subtotal.toFixed(2)}</span>}
            </div>

            {billItems.length === 0 ? (
              <div className="py-10 text-center text-[#7D6252]">
                <Coffee className="w-10 h-10 mx-auto mb-2 text-[#C89F7E]" />
                <p className="text-xs font-extrabold text-[#3B1A0B]">No items on this bill</p>
                <p className="text-[11px] text-[#8C6D5B] mt-0.5">
                  Select a table from the Tables section to load its ordered dishes.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {displayItems.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-[#FAF3EB]/70 border border-[#EAD7C4] rounded-2xl flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {isExistingTableOrder ? <span className="shrink-0 font-mono font-bold">×{item.qty}</span> : <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={isProcessingPayment}
                          onClick={() => handleUpdateItemQty(idx, -1)}
                          className="w-6 h-6 rounded-lg bg-white border border-[#DFC8B0] flex items-center justify-center font-bold text-[#4A200D] hover:bg-[#FAF1E6] cursor-pointer"
                        >
                          -
                        </button>
                        <span className="font-mono font-black text-[#2B1409] w-5 text-center">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          disabled={isProcessingPayment}
                          onClick={() => handleUpdateItemQty(idx, 1)}
                          className="w-6 h-6 rounded-lg bg-white border border-[#DFC8B0] flex items-center justify-center font-bold text-[#4A200D] hover:bg-[#FAF1E6] cursor-pointer"
                        >
                          +
                        </button>
                      </div>}

                      <div className="truncate">
                        <span className="font-extrabold text-[#2B1409] truncate block">
                          {item.name}
                        </span>
                        <span className="text-[11px] text-[#7D6252] font-mono">
                          ₹{item.price} each
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono font-black text-[#4A1D0A] text-sm">
                        ₹{item.price * item.qty}
                      </span>
                      {!isExistingTableOrder && <button
                        type="button"
                        disabled={isProcessingPayment}
                        onClick={() => handleUpdateItemQty(idx, -item.qty)}
                        className="text-[#9C8171] hover:text-[#DC2626] p-1 cursor-pointer"
                        title="Remove item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {quote?.pointsDiscount > 0 && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-xs font-bold text-emerald-800">Points used: ₹{quote.pointsDiscount.toFixed(2)} off</p>}
          {quote?.stampDiscount > 0 && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-xs font-bold text-emerald-800">Stamp card reward: ₹{quote.stampDiscount.toFixed(2)} off</p>}
          {quote?.vipDiscount > 0 && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-xs font-bold text-emerald-800">VIP pass applied: ₹{quote.vipDiscount.toFixed(2)} off</p>}
          {isExistingTableOrder && <p className="text-xs text-[#6F5444]">Edit items on the table’s active order before returning to checkout.</p>}
          <fieldset disabled={isProcessingPayment} className="bg-[#FFFDFB] border border-[#EFE2D3] rounded-2xl p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] space-y-4">
            <span className="text-xs font-extrabold text-[#4A1D0A] uppercase tracking-wider block">
              Discounts & Tax Configuration
            </span>

            {/* Discount Quick Pills */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-[11px] font-bold text-[#5A3419]">
                  Discount Options
                </label>
                {discountAmount > 0 && (
                  <span className="text-xs font-bold text-[#15803D]">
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
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${discountType === 'PERCENT' && discountValue === pct
                        ? 'bg-gradient-to-r from-[#8B3E12] to-[#6E2E0B] text-white shadow-xs'
                        : 'bg-[#FAF3EB] hover:bg-[#F3E3D2] border border-[#EAD7C4] text-[#4A200D]'
                      }`}
                  >
                    {pct === 0 ? 'No Discount' : `${pct}% Off`}
                  </button>
                ))}

                {/* Custom Flat Discount Input */}
                <div className="flex items-center gap-1.5 ml-auto">
                  <span className="text-[11px] font-semibold text-[#6F5444]">Flat:</span>
                  <div className="relative w-24">
                    <span className="text-xs font-bold text-[#8C6D5B] absolute left-2 top-1.5">₹</span>
                    <input
                      type="number"
                      min="0"
                      placeholder="0"
                      value={discountType === 'FLAT' ? discountValue : ''}
                      onChange={(e) => {
                        setDiscountType('FLAT');
                        setDiscountValue(Number(e.target.value) || 0);
                      }}
                      className="w-full pl-6 pr-2 py-1 bg-[#FAF6F0] border border-[#E6D5C4] rounded-lg text-xs font-mono font-bold text-[#2B1409] focus:outline-none focus:border-[#B85219]"
                    />
                  </div>
                </div>
              </div>
            </div>

          </fieldset>
        </div>

        {/* ════════ RIGHT COLUMN (5 COLS): PAYMENT & FINAL SUMMARY ════════ */}
        <div className="lg:col-span-5 space-y-5">
          {/* Final Bill Breakdown Card */}
          <div className="bg-[#FFFDFB] border border-[#EFE2D3] rounded-2xl p-6 shadow-[0_6px_22px_rgba(74,35,15,0.06)] space-y-4">
            <span className="text-xs font-extrabold text-[#4A1D0A] uppercase tracking-wider block pb-2.5 border-b border-[#F2E5D7]">
              Payment & Settlement
            </span>

            {/* Financial Details */}
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between text-[#7D6252]">
                <span>Items Subtotal</span>
                <span className="font-mono font-bold text-[#2B1409]">₹{subtotal.toFixed(2)}</span>
              </div>

              {discountAmount > 0 && (
                <div className="flex items-center justify-between text-[#15803D] font-bold">
                  <span>Discount{couponCode ? ` (${couponCode})` : ''}</span>
                  <span className="font-mono">-₹{discountAmount.toFixed(2)}</span>
                </div>
              )}

              <div className="flex items-center justify-between text-[#7D6252]">
                <span>Taxable Amount</span>
                <span className="font-mono font-bold text-[#2B1409]">₹{taxableAmount.toFixed(2)}</span>
              </div>

              {taxRows.map(([label, amount]) => (
                <div key={label} className="flex items-center justify-between text-[#7D6252] text-[11px]">
                  <span>{label}</span>
                  <span className="font-mono font-bold text-[#4A200D]">₹{amount.toFixed(2)}</span>
                </div>
              ))}
              {paidTotal > 0 && <div className="flex justify-between"><span>Already paid</span><span>₹{paidTotal.toFixed(2)}</span></div>}

              {/* Grand Total */}
              <div className="pt-3 border-t border-[#F2E5D7] flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-[#6F5444] block uppercase">Grand Total Due</span>
                  <span className="text-[10px] text-[#15803D] font-bold">Incl. all taxes</span>
                </div>
                <div className="text-right">
                  <span className="text-2xl sm:text-3xl font-black font-mono tracking-tight text-[#8B3E12]">
                    {quote ? `₹${grandTotal.toFixed(2)}` : '—'}
                  </span>
                </div>
              </div>
            </div>

            {!quote && billItems.length > 0 && (currentQuote?.error ? (
              <p role="alert" className="text-xs font-semibold text-red-700">
                {currentQuote.error} <button type="button" className="underline" onClick={() => setQuoteRevision(value => value + 1)}>Retry bill total</button>
              </p>
            ) : <p role="status" className="text-xs text-[#6F5444]">Calculating bill total…</p>)}

            {/* Payment Method Selector */}
            <div className="pt-3 border-t border-[#F2E5D7] space-y-2.5">
              <label className="text-[11px] font-bold text-[#5A3419] uppercase tracking-wider block">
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
                      className={`py-2.5 px-2 rounded-2xl flex flex-col items-center justify-center gap-1 text-xs font-extrabold border transition-all cursor-pointer ${paymentMode === m.id
                          ? 'bg-gradient-to-r from-[#8B3E12] to-[#6E2E0B] border-[#6E2E0B] text-white shadow-xs'
                          : 'bg-[#FAF3EB] border-[#EAD7C4] text-[#4A200D] hover:bg-[#F3E3D2]'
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
                <div className="p-3 bg-[#FAF6F0] border border-[#E6D5C4] rounded-2xl space-y-2 animate-in fade-in">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#5A3419]">Cash Received (₹):</span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder={grandTotal.toFixed(2)}
                      value={cashTendered}
                      onChange={(e) => setCashTendered(e.target.value)}
                      className="w-28 px-2.5 py-1 bg-white border border-[#DFC8B0] rounded-lg text-right font-mono font-extrabold text-sm text-[#2B1409] focus:outline-none focus:border-[#B85219]"
                    />
                  </div>

                  {isCashInsufficient && cashTendered !== '' && (
                    <div className="p-2 bg-rose-50 border border-rose-200 rounded-xl text-[11px] font-bold text-rose-700">
                      Insufficient cash: ₹{Number(parsedCashTendered || 0).toFixed(2)} received for ₹{grandTotal.toFixed(2)} bill.
                    </div>
                  )}

                  {changeDue > 0 && (
                    <div className="p-2 bg-[#E6F6EC] border border-[#C0E7CE] rounded-xl flex items-center justify-between text-xs">
                      <span className="font-bold text-[#146C3B]">Change to return:</span>
                      <span className="font-mono font-black text-[#15803D] text-sm">₹{changeDue.toFixed(2)}</span>
                    </div>
                  )}
                </div>
              )}

              {/* UPI DYNAMIC QR SCAN */}
              {paymentMode === 'UPI' && (
                <div className="p-4 bg-[#FAF6F0] border border-[#E6D5C4] rounded-2xl text-center space-y-2.5 animate-in fade-in">
                  {upiQrError ? (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-left space-y-2">
                      <p className="text-xs font-bold text-amber-900">{upiQrError}</p>
                      <button
                        type="button"
                        onClick={() => navigate('/settings/business')}
                        className="text-xs font-extrabold text-amber-800 underline cursor-pointer"
                      >
                        Go to Business Profile to configure UPI ID →
                      </button>
                    </div>
                  ) : (
                    <>
                      <span className="text-[11px] font-bold text-[#6F5444] uppercase tracking-wider block">
                        Customer Can Scan at Counter:
                      </span>
                      {upiQrDataUrl ? (
                        <img
                          src={upiQrDataUrl}
                          alt="UPI QR Code"
                          className="w-36 h-36 mx-auto bg-white p-2 rounded-xl border border-[#EAD7C4] shadow-2xs"
                        />
                      ) : (
                        <div className="w-36 h-36 mx-auto bg-white rounded-xl flex items-center justify-center text-[#8C6D5B] text-xs">
                          Generating...
                        </div>
                      )}
                      {upiMeta?.payeeVpa && (
                        <div className="text-[11px] text-[#5A3419] font-semibold">
                          Paying <span className="font-bold">{upiMeta.payeeName}</span> ({upiMeta.payeeVpa})
                        </div>
                      )}
                      <div className="text-left space-y-2 pt-1">
                        <label className="block text-[11px] font-bold text-[#5A3419]">
                          UPI Transaction Ref / UTR *
                          <input
                            type="text"
                            placeholder="Enter 12-digit UTR / Ref ID"
                            value={upiReference}
                            onChange={(e) => setUpiReference(e.target.value)}
                            className="mt-1 w-full px-2.5 py-1.5 bg-white border border-[#DFC8B0] rounded-lg text-xs font-mono text-[#2B1409] focus:outline-none focus:border-[#B85219]"
                          />
                        </label>
                        <label className="flex items-center gap-2 text-[11px] font-semibold text-[#5A3419] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={upiConfirmed}
                            onChange={(e) => setUpiConfirmed(e.target.checked)}
                            className="rounded border-[#DFC8B0]"
                          />
                          I verified payment credit in our UPI app
                        </label>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* ── THE PROMINENT "PAYMENT SUCCESS" BUTTON ── */}
            <button
              type="button"
              onClick={handlePaymentSuccess}
              disabled={!quote || isProcessingPayment || Boolean(finalReceipt)}
              className="w-full py-3.5 bg-gradient-to-r from-[#8B3E12] to-[#6E2E0B] hover:from-[#7A350E] hover:to-[#592306] disabled:opacity-50 text-white text-sm font-black rounded-2xl shadow-md flex items-center justify-center gap-2 transition-all transform active:scale-98 tracking-wide uppercase cursor-pointer"
            >
              <CheckCircle2 className="w-5 h-5 stroke-[2.5]" />
              <span>
                {isProcessingPayment ? 'Saving payment…' : 'Confirm Payment & Generate Receipt'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* ── FINAL BILL RECEIPT MODAL (MATCHES REFERENCE BILL FORMAT EXACTLY) ── */}
      {finalReceipt && (
        <CafeTaxInvoiceReceipt
          receipt={finalReceipt}
          onClose={handleStartNewBill}
          onNextTable={handleStartNewBill}
          nextTableLabel="Next Table"
        />
      )}
    </div>
  );
}

