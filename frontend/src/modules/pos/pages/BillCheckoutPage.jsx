import { safeErrorMessage } from '@/core/api/apiError';
import { money } from '../utils/money';
import Toast from '@/shared/components/Toast';
import { createSecureId } from '@/shared/utils/secureId';
import PageBreadcrumbTrail from '@/shared/components/layout/PageBreadcrumbTrail';
import { tenantStorageKey } from '@/shared/api/tenantStorage';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { readCheckoutDraft } from '../utils/checkoutDraft';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { useAuthStore } from '@/shared/store/authStore';
import { brandFoodPanelText, getFoodPanelBrand } from '@/shared/utils/businessPanel';
import PosSwitch from '../components/PosSwitch';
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
  const [discountType, setDiscountType] = useState(draft.discountType || 'PERCENT'); // 'PERCENT' | 'FLAT'
  const [discountValue, setDiscountValue] = useState(draft.discountValue || 0); // 0, 5, 10, 15, 20 etc.
  const couponCode = draft.couponCode || null;
  const [customPercent, setCustomPercent] = useState('');
  // Points and stamp reward the guest chose to spend on this bill.
  const [redeemPoints, setRedeemPoints] = useState(0);
  const [stampClaimId, setStampClaimId] = useState('');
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

  // The invoice is filed under the guest's number, so both details are needed.
  const [customerMissed, setCustomerMissed] = useState(false);
  const phoneOk = customerPhone.replace(/\D/g, '').length >= 10;
  const nameOk = customerName.trim().length >= 2;

  // Until it is paid the bill is kept on the server as a draft, so leaving this page loses nothing.
  const unsaved = useRef(null);
  const saveDraft = useRef(() => {});
  saveDraft.current = () => {
    const next = unsaved.current;
    unsaved.current = null;
    if (!next) return;
    const key = tenantStorageKey('heylane_pending_bill');
    if (next.items.length) localStorage.setItem(key, JSON.stringify(next));
    else localStorage.removeItem(key);
    const request = next.items.length
      ? restaurantApi.saveBillDraft(checkoutId, { branchId: activeBranch.id, tableId: next.tableId, payload: next })
      : restaurantApi.removeBillDraft(checkoutId);
    request.catch(() => showPaymentNotice('This bill could not be saved as a draft. Finish it before leaving the page.'));
  };
  useEffect(() => {
    if (!activeBranch?.id || finalReceipt || isProcessingPayment) return undefined;
    unsaved.current = { ...draft, checkoutId, items: billItems, customerPhone, customerName, discountType, discountValue };
    const timer = setTimeout(() => saveDraft.current(), 500);
    return () => clearTimeout(timer);
  }, [activeBranch?.id, billItems, customerPhone, customerName, discountType, discountValue, finalReceipt, isProcessingPayment]);
  useEffect(() => () => saveDraft.current(), []);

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
    ...(stampClaimId ? { stampClaimId } : {}),
  }), [activeBranch?.id, isExistingTableOrder, selectedTableId, billItems, discountType, discountValue, customerPhone, redeemPoints, stampClaimId]);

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
    if (!phoneOk || !nameOk) {
      setCustomerMissed(true);
      showPaymentNotice("Enter the customer's 10-digit mobile number and name.");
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
    unsaved.current = null;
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
    <div className="owner-page-container w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-12 text-[#2B1409] font-sans select-none space-y-3 lg:flex lg:min-h-0 lg:flex-1 lg:flex-col lg:pt-3 lg:pb-3">
      <div className="flex flex-wrap items-center gap-2.5">
        <PageBreadcrumbTrail className="flex items-center gap-1.5 text-xs font-medium text-[#7D6252] mb-1.5">
            <span className="text-[#4A200D] font-bold">{t('☕ Café Operations')}</span>
            <span>/</span>
            <span className="text-[#6F5444]">POS & Billing System</span>
            <span>/</span>
            <span className="text-[#2B1409] font-extrabold">Bill (Checkout)</span>
          </PageBreadcrumbTrail>
        <h1 className="sr-only">Checkout</h1>
        <button type="button" onClick={() => navigate(sourcePath)} aria-label="Back" className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 hover:bg-slate-100 lg:h-10">
          <ArrowLeft className="h-4 w-4" />Back
        </button>
        <p className="min-w-0 truncate text-base font-extrabold text-slate-900">
          {draft.tableId === 'COUNTER' ? 'Takeaway' : currentTable?.name}
          {draft.tableId !== 'COUNTER' && currentTable?.area && <span className="ml-2 text-xs font-semibold text-slate-500">{currentTable.area}</span>}
        </p>
        <div className="ml-auto"><PosSwitch current={sourcePath} /></div>
      </div>

      <Toast message={paymentNotice?.message} tone={paymentNotice?.type === 'success' ? 'success' : 'error'} onClose={() => setPaymentNotice(null)} />

      {/* ── MAIN TWO-COLUMN BILLING LAYOUT ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start lg:min-h-[340px] lg:flex-1 lg:grid-rows-1 lg:items-stretch">
        {/* ════════ LEFT COLUMN (7 COLS): ITEMS & ADJUSTMENTS ════════ */}
        <div className="space-y-3 lg:col-span-7 lg:min-h-0 lg:overflow-y-auto lg:pr-1">
          {/* 1. Customer Information Card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-3 space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="relative">
                <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input type="tel" required aria-label="Customer mobile (required)" aria-invalid={customerMissed && !phoneOk} placeholder="Customer mobile *" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} className={`w-full h-10 pl-9 pr-3 rounded-xl border bg-slate-50 text-xs text-slate-900 focus:outline-none focus:bg-white ${customerMissed && !phoneOk ? 'border-rose-500' : 'border-slate-200 focus:border-slate-400'}`} />
              </div>
              <div className="relative">
                <User className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input type="text" required aria-label="Customer name (required)" aria-invalid={customerMissed && !nameOk} placeholder="Customer name *" value={customerName} onChange={(e) => setCustomerName(e.target.value)} className={`w-full h-10 pl-9 pr-3 rounded-xl border bg-slate-50 text-xs text-slate-900 focus:outline-none focus:bg-white ${customerMissed && !nameOk ? 'border-rose-500' : 'border-slate-200 focus:border-slate-400'}`} />
              </div>
            </div>
            <CustomerRewards
              phone={customerPhone}
              billAmount={subtotalForRewards}
              redeemPoints={redeemPoints}
              onRedeemPoints={setRedeemPoints}
              stampClaimId={stampClaimId}
              onStampClaim={setStampClaimId}
              onVipApplied={() => setQuoteRevision((value) => value + 1)}
            />
          </div>

          {/* 2. Order Items Table Card */}
          <div className="bg-[#FFFDFB] border border-[#EFE2D3] rounded-2xl p-3 space-y-2">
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
                    className="px-2.5 py-1.5 bg-[#FAF3EB]/70 border border-[#EAD7C4] rounded-xl flex items-center justify-between text-xs"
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
                          {money(item.price)} each
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono font-black text-[#4A1D0A] text-sm">
                        {money(item.price * item.qty)}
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
        </div>

        {/* ════════ RIGHT COLUMN (5 COLS): PAYMENT & FINAL SUMMARY ════════ */}
        <div className="lg:col-span-5 lg:min-h-0 lg:overflow-y-auto">
          {/* Final Bill Breakdown Card */}
          <div className="bg-[#FFFDFB] border border-[#EFE2D3] rounded-2xl p-3 space-y-2">


            {/* Financial Details */}
            <div className="space-y-0.5 text-xs">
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
              <div className="pt-1.5 border-t border-[#F2E5D7] flex items-center justify-between">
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

          <fieldset disabled={isProcessingPayment} className="flex flex-wrap items-center gap-1 border-t border-slate-200 pt-2">
            <legend className="sr-only">Discount</legend>
            <Percent aria-hidden="true" className="mr-0.5 h-4 w-4 text-slate-500" />
            {[0, 5, 10, 15, 20].map((pct) => {
              const active = discountType === 'PERCENT' && discountValue === pct;
              return (
                <button key={pct} type="button" aria-pressed={active} onClick={() => { setCustomPercent(''); setDiscountType('PERCENT'); setDiscountValue(pct); }} className={`h-9 !min-h-0 rounded-lg px-2 text-xs font-bold ${active ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
                  {pct === 0 ? 'None' : `${pct}%`}
                </button>
              );
            })}
            <div className="ml-auto flex items-center gap-1.5">
              <label className="flex items-center gap-1 text-xs font-bold text-slate-600">
                <input type="number" min="0" max="100" step="any" aria-label="Own discount percent" placeholder="Other" value={discountType === 'PERCENT' && ![0, 5, 10, 15, 20].includes(discountValue) ? discountValue : customPercent} onChange={(e) => { const value = e.target.value === '' ? '' : String(Math.min(100, Math.max(0, Number(e.target.value)))); setCustomPercent(value); setDiscountType('PERCENT'); setDiscountValue(Number(value) || 0); }} className="h-9 w-16 rounded-lg border border-slate-200 bg-slate-50 px-2 font-mono text-xs font-bold text-slate-900 focus:outline-none focus:border-slate-400" />
                %
              </label>
              <label className="flex items-center gap-1 text-xs font-bold text-slate-600">
                <input type="number" min="0" aria-label="Discount in rupees" placeholder="0" value={discountType === 'FLAT' ? discountValue || '' : ''} onChange={(e) => { setCustomPercent(''); setDiscountType('FLAT'); setDiscountValue(Math.max(0, Number(e.target.value) || 0)); }} className="h-9 w-16 rounded-lg border border-slate-200 bg-slate-50 px-2 font-mono text-xs font-bold text-slate-900 focus:outline-none focus:border-slate-400" />
                ₹
              </label>
            </div>
          </fieldset>

            {!quote && billItems.length > 0 && (currentQuote?.error ? (
              <p role="alert" className="text-xs font-semibold text-red-700">
                {currentQuote.error} <button type="button" className="underline" onClick={() => setQuoteRevision(value => value + 1)}>Retry bill total</button>
              </p>
            ) : <p role="status" className="text-xs text-[#6F5444]">Calculating bill total…</p>)}

            {/* Payment Method Selector */}
            <div className="pt-2 border-t border-[#F2E5D7] space-y-2">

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
                      className={`h-10 px-2 rounded-xl flex items-center justify-center gap-1.5 text-xs font-extrabold border transition-all cursor-pointer ${paymentMode === m.id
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
                <div className="p-2 bg-[#FAF6F0] border border-[#E6D5C4] rounded-xl space-y-1.5">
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
              className="w-full h-11 bg-gradient-to-r from-[#8B3E12] to-[#6E2E0B] hover:from-[#7A350E] hover:to-[#592306] disabled:opacity-50 text-white text-sm font-black rounded-2xl shadow-md flex items-center justify-center gap-2 transition-all transform active:scale-98 tracking-wide uppercase cursor-pointer"
            >
              <CheckCircle2 className="w-5 h-5 stroke-[2.5]" />
              <span>
                {isProcessingPayment ? 'Saving payment…' : 'Confirm Payment'}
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

