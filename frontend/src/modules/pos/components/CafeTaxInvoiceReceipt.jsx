import React, { useState, useEffect } from 'react';
import {
  X,
  Printer,
  Download,
  Check,
  Coffee,
  ShoppingBag,
  FileText,
  Calendar,
  UtensilsCrossed,
  User,
  ShieldCheck,
  MapPin,
  Phone,
  CreditCard,
  QrCode
} from 'lucide-react';
import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { useAuthStore } from '@/shared/store/authStore';
import { brandFoodPanelText } from '@/shared/utils/businessPanel';

// Fallback culinary icons when no food image is provided
const getItemEmoji = (name = '', category = '') => {
  const n = (name + ' ' + category).toLowerCase();
  if (n.includes('naan') || n.includes('roti') || n.includes('bread') || n.includes('paratha')) return '🫓';
  if (n.includes('brownie') || n.includes('cake') || n.includes('chocolate') || n.includes('dessert') || n.includes('sweet') || n.includes('fudge')) return '🍫';
  if (n.includes('coffee') || n.includes('latte') || n.includes('cappuccino') || n.includes('frappe') || n.includes('tea')) return '☕';
  if (n.includes('soda') || n.includes('juice') || n.includes('lime') || n.includes('shake') || n.includes('beverage')) return '🥤';
  if (n.includes('water')) return '💧';
  if (n.includes('burger')) return '🍔';
  if (n.includes('pizza')) return '🍕';
  if (n.includes('snack') || n.includes('roll') || n.includes('spring') || n.includes('fries')) return '🌯';
  if (n.includes('dal') || n.includes('thali') || n.includes('curry') || n.includes('rice') || n.includes('paneer')) return '🍲';
  return '🍽️';
};

export default function CafeTaxInvoiceReceipt({
  receipt,
  onClose,
  onNextTable,
  nextTableLabel = 'Next Table'
}) {
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState('');
  const businessCategory = useMockSessionStore((s) => s.businessCategory);
  const userCategory = useAuthStore((s) => s.user?.businessCategory || s.user?.business?.category);
  const resolvedCategory = businessCategory || userCategory || 'CAFE';
  const t = (text) => brandFoodPanelText(text, resolvedCategory);

  useEffect(() => {
    if (receipt?.invoiceNo) {
      QRCode.toDataURL(
        `HEYLANEPOS://${receipt.invoiceNo}?total=${receipt.grandTotal || 0}&date=${encodeURIComponent(receipt.date || '')}`,
        {
          width: 160,
          margin: 1,
          color: {
            dark: '#2B1409',
            light: '#FFFFFF'
          }
        }
      )
        .then((url) => setQrCodeDataUrl(url))
        .catch((err) => {
          console.warn('QR code generation failed:', err);
          setQrCodeDataUrl('');
        });
    }
  }, [receipt?.invoiceNo, receipt?.grandTotal, receipt?.date]);

  if (!receipt) return null;

  // Print Bill handler
  const handlePrint = () => {
    window.print();
  };

  // High-Quality PDF Download Handler
  const handleDownloadPdf = () => {
    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: [85, 230]
      });
      const pageWidth = 85;
      let y = 8;

      // Brand Title
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(69, 26, 3);
      doc.text('Heylane', pageWidth / 2, y, { align: 'center' });
      y += 4;

      doc.setFontSize(7.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(140, 109, 91);
      doc.text(t('— Cafe Billing System —'), pageWidth / 2, y, { align: 'center' });
      y += 5;

      // Cafe Info
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(62, 26, 10);
      doc.text(String(receipt.branchName || 'CAFE TAX INVOICE').toUpperCase(), pageWidth / 2, y, { align: 'center' });
      y += 4;

      doc.setFontSize(7);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(85, 56, 43);
      if (receipt.address) {
        const addrLines = doc.splitTextToSize(String(receipt.address), 74);
        doc.text(addrLines, pageWidth / 2, y, { align: 'center' });
        y += addrLines.length * 3.5;
      }
      doc.text(`Phone: ${receipt.phone || 'N/A'}  |  GSTIN: ${receipt.gstin || 'Not registered'}`, pageWidth / 2, y, { align: 'center' });
      y += 5;

      // TAX INVOICE Pill
      doc.setFillColor(110, 46, 11);
      doc.roundedRect(pageWidth / 2 - 17, y - 3, 34, 5, 2, 2, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.text('TAX INVOICE', pageWidth / 2, y + 0.5, { align: 'center' });
      y += 6;

      // Metadata Box
      doc.setDrawColor(241, 228, 220);
      doc.setFillColor(255, 253, 251);
      doc.roundedRect(4, y, pageWidth - 8, 18, 2, 2, 'FD');
      y += 3.5;

      doc.setFontSize(6.5);
      doc.setTextColor(125, 98, 82);
      doc.text('Invoice No. :', 6, y);
      doc.setTextColor(43, 20, 9);
      doc.setFont('helvetica', 'bold');
      doc.text(`${receipt.invoiceNo}`, 24, y);

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(125, 98, 82);
      doc.text('Customer :', 50, y);
      doc.setTextColor(43, 20, 9);
      doc.setFont('helvetica', 'bold');
      const custVal = receipt.customerName || (receipt.customerPhone && receipt.customerPhone !== 'Walk-in Guest' ? receipt.customerPhone : 'Valued Customer');
      doc.text(doc.splitTextToSize(custVal, 26)[0], 64, y);
      y += 4;

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(125, 98, 82);
      doc.text('Date & Time :', 6, y);
      doc.setTextColor(43, 20, 9);
      doc.text(`${receipt.date} • ${receipt.time}`, 24, y);

      doc.setTextColor(125, 98, 82);
      doc.text('Cashier :', 50, y);
      doc.setTextColor(43, 20, 9);
      doc.text(doc.splitTextToSize(receipt.cashier || 'Staff', 26)[0], 64, y);
      y += 4;

      doc.setTextColor(125, 98, 82);
      doc.text('Table :', 6, y);
      doc.setTextColor(43, 20, 9);
      doc.setFont('helvetica', 'bold');
      const tableVal = `${receipt.tableName || 'Counter'} ${receipt.area ? `(${receipt.area})` : ''}`;
      doc.text(doc.splitTextToSize(tableVal, 70)[0], 24, y);
      y += 6;

      // Table Header Row
      doc.setFillColor(110, 46, 11);
      doc.roundedRect(4, y, pageWidth - 8, 5, 1, 1, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.5);
      doc.text('#', 6, y + 3.5);
      doc.text('Item', 12, y + 3.5);
      doc.text('Qty × Rate', 52, y + 3.5, { align: 'center' });
      doc.text('Amount', pageWidth - 6, y + 3.5, { align: 'right' });
      y += 6.5;

      // Table Items
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(43, 20, 9);
      (receipt.items || []).forEach((it, idx) => {
        const qty = Number(it.quantity || it.qty || 1);
        const price = Number(it.price || 0);
        const amount = qty * price;
        const itemName = doc.splitTextToSize(String(it.name || 'Dish'), 34)[0];

        doc.setFontSize(6.5);
        doc.text(`${idx + 1}`, 6, y);
        doc.setFont('helvetica', 'bold');
        doc.text(itemName, 12, y);
        doc.setFont('helvetica', 'normal');
        doc.text(`${qty} × Rs. ${price.toFixed(2)}`, 52, y, { align: 'center' });
        doc.setFont('helvetica', 'bold');
        doc.text(`Rs. ${amount.toFixed(2)}`, pageWidth - 6, y, { align: 'right' });

        y += 4;
        doc.setDrawColor(241, 228, 220);
        doc.line(4, y - 1, pageWidth - 4, y - 1);
      });
      y += 1.5;

      // Subtotals & Taxes
      doc.setFontSize(6.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(125, 98, 82);
      doc.text('Subtotal', 6, y);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(43, 20, 9);
      doc.text(`Rs. ${Number(receipt.subtotal || 0).toFixed(2)}`, pageWidth - 6, y, { align: 'right' });
      y += 3.5;

      if (receipt.discountAmount > 0) {
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(22, 101, 52);
        doc.text('Discount', 6, y);
        doc.setFont('helvetica', 'bold');
        doc.text(`-Rs. ${Number(receipt.discountAmount || 0).toFixed(2)}`, pageWidth - 6, y, { align: 'right' });
        y += 3.5;
      }

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(125, 98, 82);
      doc.text('Taxable Value', 6, y);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(43, 20, 9);
      doc.text(`Rs. ${Number(receipt.taxableAmount || receipt.subtotal || 0).toFixed(2)}`, pageWidth - 6, y, { align: 'right' });
      y += 3.5;

      if (receipt.cgstAmount !== undefined) {
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(125, 98, 82);
        doc.text(`CGST (${Number(((receipt.gstRate ?? 0) / 2).toFixed(3))}%)`, 6, y);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(43, 20, 9);
        doc.text(`Rs. ${Number(receipt.cgstAmount || 0).toFixed(2)}`, pageWidth - 6, y, { align: 'right' });
        y += 3.5;

        doc.setFont('helvetica', 'normal');
        doc.setTextColor(125, 98, 82);
        doc.text(`SGST (${Number(((receipt.gstRate ?? 0) / 2).toFixed(3))}%)`, 6, y);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(43, 20, 9);
        doc.text(`Rs. ${Number(receipt.sgstAmount || 0).toFixed(2)}`, pageWidth - 6, y, { align: 'right' });
        y += 4;
      }

      // Grand Total Ribbon
      doc.setFillColor(254, 234, 216);
      doc.roundedRect(4, y, pageWidth - 8, 8, 2, 2, 'F');
      doc.setFontSize(8);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(110, 46, 11);
      doc.text('GRAND TOTAL', 8, y + 5);

      doc.setFillColor(110, 46, 11);
      doc.roundedRect(pageWidth - 38, y, 34, 8, 2, 2, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.text(`Rs. ${Number(receipt.grandTotal || 0).toFixed(2)}`, pageWidth - 8, y + 5.5, { align: 'right' });
      y += 10.5;

      // Payment Mode Box
      doc.setFillColor(232, 248, 238);
      doc.setDrawColor(198, 239, 217);
      doc.roundedRect(4, y, pageWidth - 8, 6, 2, 2, 'FD');
      doc.setFontSize(6.5);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(22, 101, 52);
      doc.text('Payment Mode :', 7, y + 4);

      doc.setFillColor(21, 128, 61);
      doc.roundedRect(pageWidth - 34, y + 1, 30, 4, 1.5, 1.5, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(5.5);
      doc.text(`✓ ${String(receipt.paymentMode || 'CASH').toUpperCase()} (PAID)`, pageWidth - 19, y + 3.8, { align: 'center' });
      y += 8;

      // Footer
      if (qrCodeDataUrl) {
        doc.addImage(qrCodeDataUrl, 'PNG', 6, y, 14, 14);
      }
      doc.setFontSize(7.5);
      doc.setFont('times', 'italic');
      doc.setTextColor(110, 46, 11);
      doc.text('Thank you for dining with us!', 52, y + 5, { align: 'center' });
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6);
      doc.setTextColor(125, 98, 82);
      doc.text('Please visit again • Have a great day', 52, y + 9, { align: 'center' });

      doc.save(`Invoice_${receipt.invoiceNo}.pdf`);
    } catch (e) {
      console.error('PDF generation error, fallback to print:', e);
      window.print();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150 select-none">
      {/* ── EXPANDED MODAL CONTAINER (WIDER WIDTH FOR BEAUTIFUL BREATHING ROOM) ── */}
      <div className="bg-white border border-[#EEDFD5] rounded-[24px] sm:rounded-[28px] w-full max-w-[590px] shadow-2xl relative text-[#2B1409] max-h-[94vh] flex flex-col overflow-hidden">
        {/* Top-Right Circular Close Button (Elevated so it NEVER collides with scrollbar) */}
        <button
          onClick={onClose}
          type="button"
          className="absolute top-4 right-4 sm:top-5 sm:right-5 w-8 h-8 rounded-full border border-slate-200 text-slate-400 hover:text-slate-700 flex items-center justify-center hover:bg-slate-100 transition-colors z-30 cursor-pointer shadow-xs bg-white"
          title="Close Receipt"
        >
          <X className="w-4 h-4 stroke-[2.5]" />
        </button>

        {/* ── PRINTABLE RECEIPT CARD CONTENT ── */}
        <div id="printable-tax-receipt" className="overflow-y-auto px-5 sm:px-6 pt-5 pb-2 space-y-3 font-sans receipt-modal-scroll">
          {/* 1. Header: Heylane Brand & Cafe Billing System */}
          <div className="text-center pt-1">
            <div className="flex items-center justify-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#E27D38] to-[#C25E1A] flex items-center justify-center text-white shadow-xs">
                <ShoppingBag className="w-4 h-4 stroke-[2.4]" />
              </div>
              <h1 className="font-black text-2xl tracking-tight text-[#451A03]">Heylane</h1>
            </div>
            <div className="flex items-center justify-center gap-2.5 mt-1">
              <span className="h-[1px] w-12 bg-[#EAD8CD]"></span>
              <span className="text-[11px] font-semibold text-[#8C6D5B] tracking-wide">
                {t('Café Billing System')}
              </span>
              <span className="h-[1px] w-12 bg-[#EAD8CD]"></span>
            </div>
          </div>

          {/* 2. Cafe Info Card */}
          <div className="flex items-center gap-3.5 pt-1">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-[#FFF5EC] border border-[#FED7AA] flex items-center justify-center shrink-0 text-[#8B3E12] shadow-2xs">
              <Coffee className="w-7 h-7 sm:w-8 sm:h-8 stroke-[1.8]" />
            </div>
            <div className="flex-1 min-w-0 pr-8">
              <h2 className="font-black text-lg sm:text-xl text-[#3E1A0A] tracking-tight leading-snug truncate">
                {receipt.branchName || 'Tax Invoice'}
              </h2>
              {receipt.address && (
                <p className="text-[11px] text-[#55382B] flex items-center gap-1 mt-0.5 leading-tight">
                  <MapPin className="w-3.5 h-3.5 text-[#8B3E12] shrink-0" />
                  <span className="break-words">{receipt.address}</span>
                </p>
              )}
              <div className="flex items-center gap-2 text-[10px] text-[#55382B] font-medium mt-1 flex-wrap">
                {receipt.phone && (
                  <>
                    <span className="flex items-center gap-1">
                      <Phone className="w-3 h-3 text-[#8B3E12] shrink-0" />
                      Phone: {receipt.phone}
                    </span>
                    <span className="text-[#CDB5A5]">|</span>
                  </>
                )}
                <span className="font-bold text-[#3E1A0A]">
                  GSTIN: {receipt.gstin || 'Not registered'}
                </span>
              </div>
            </div>
          </div>

          {/* 3. TAX INVOICE Brown Pill Badge */}
          <div className="relative my-2.5 flex items-center justify-center">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#E8DCD5]"></div>
            </div>
            <span className="relative z-10 px-6 py-1 bg-[#6E2E0B] text-white text-[10px] sm:text-[11px] font-black tracking-widest rounded-full uppercase shadow-xs">
              TAX INVOICE
            </span>
          </div>

          {/* 4. Invoice Metadata Box (2 Columns with Single-Line Spacing & No Truncation) */}
          <div className="bg-[#FFFDFB] border border-[#F1E4DC] rounded-xl p-3.5 text-xs text-[#3E1A0A]">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
              {/* Left Column */}
              <div className="space-y-2">
                <div className="flex items-center gap-2 whitespace-nowrap">
                  <FileText className="w-3.5 h-3.5 text-[#8B3E12] shrink-0" />
                  <span className="text-[#7D6252] w-[80px] shrink-0">Invoice No.</span>
                  <span className="text-[#7D6252]">:</span>
                  <span className="font-black text-[#2B1409] tracking-tight">{receipt.invoiceNo}</span>
                </div>
                <div className="flex items-center gap-2 whitespace-nowrap">
                  <Calendar className="w-3.5 h-3.5 text-[#8B3E12] shrink-0" />
                  <span className="text-[#7D6252] w-[80px] shrink-0">Date & Time</span>
                  <span className="text-[#7D6252]">:</span>
                  <span className="text-[#3E1A0A] font-medium">{receipt.date} • {receipt.time}</span>
                </div>
                <div className="flex items-center gap-2">
                  <UtensilsCrossed className="w-3.5 h-3.5 text-[#8B3E12] shrink-0" />
                  <span className="text-[#7D6252] w-[80px] shrink-0">Table</span>
                  <span className="text-[#7D6252]">:</span>
                  <span className="font-bold text-[#2B1409]">
                    {receipt.tableName || 'Takeaway / Counter Sale'}{receipt.area ? ` (${receipt.area})` : ''}
                  </span>
                </div>
              </div>

              {/* Right Column */}
              <div className="space-y-2">
                <div className="flex items-center gap-2 whitespace-nowrap">
                  <User className="w-3.5 h-3.5 text-[#8B3E12] shrink-0" />
                  <span className="text-[#7D6252] w-[70px] shrink-0">Customer</span>
                  <span className="text-[#7D6252]">:</span>
                  <span className="font-bold text-[#2B1409]">
                    {receipt.customerName || (receipt.customerPhone && receipt.customerPhone !== 'Walk-in Guest' ? receipt.customerPhone : 'Valued Customer')}
                  </span>
                </div>
                <div className="flex items-center gap-2 whitespace-nowrap">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#8B3E12] shrink-0" />
                  <span className="text-[#7D6252] w-[70px] shrink-0">Cashier</span>
                  <span className="text-[#7D6252]">:</span>
                  <span className="text-[#3E1A0A] font-medium">
                    {receipt.cashier || 'Staff'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 5. Items Table with Solid Brown Header */}
          <div className="overflow-hidden rounded-xl border border-[#F1E4DC]">
            <div className="bg-[#6E2E0B] text-white text-xs font-bold py-2.5 px-4 flex items-center">
              <span className="w-8 text-center">#</span>
              <span className="flex-1 pl-3">Item</span>
              <span className="w-28 text-center">Qty × Rate</span>
              <span className="w-24 text-right pr-2">Amount</span>
            </div>
            <div className="divide-y divide-[#F1E4DC] bg-white max-h-56 overflow-y-auto receipt-modal-scroll">
              {(receipt.items || []).map((it, idx) => {
                const qty = Number(it.quantity || it.qty || 1);
                const price = Number(it.price || 0);
                const amount = qty * price;
                return (
                  <div key={idx} className="py-2.5 px-4 flex items-center text-xs text-[#2B1409] hover:bg-[#FFFDFB]">
                    <span className="w-8 text-center text-[#7D6252] font-semibold">{idx + 1}</span>
                    <div className="flex-1 pl-3 flex items-center gap-3 min-w-0">
                      {/* Food thumbnail image or culinary avatar */}
                      <div className="w-8 h-8 rounded-lg overflow-hidden bg-[#FFF5EC] border border-[#FED7AA]/70 flex items-center justify-center shrink-0">
                        {it.image ? (
                          <img src={it.image} alt={it.name} className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-sm select-none">{getItemEmoji(it.name, it.category)}</span>
                        )}
                      </div>
                      <span className="font-bold text-[#2B1409] text-[13px]">{it.name}</span>
                    </div>
                    <span className="w-28 text-center text-[#4A200D] font-medium text-xs">
                      {qty} × ₹{price.toFixed(2)}
                    </span>
                    <span className="w-24 text-right pr-2 font-black text-[#2B1409] text-[13px]">
                      ₹{amount.toFixed(2)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 6. Totals Breakdown */}
          <div className="px-3 pt-1 space-y-1.5 text-xs text-[#4A200D]">
            <div className="flex justify-between">
              <span className="text-[#7D6252] font-medium">Subtotal</span>
              <span className="font-bold text-[#2B1409]">₹{Number(receipt.subtotal || 0).toFixed(2)}</span>
            </div>
            {receipt.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700 font-bold">
                <span>Discount</span>
                <span>-₹{Number(receipt.discountAmount || 0).toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[#7D6252] font-medium">Taxable Value</span>
              <span className="font-bold text-[#2B1409]">₹{Number(receipt.taxableAmount || receipt.subtotal || 0).toFixed(2)}</span>
            </div>
            {receipt.cgstAmount !== undefined && (
              <>
                <div className="flex justify-between text-[#7D6252]">
                  <span>CGST ({Number(((receipt.gstRate ?? 0) / 2).toFixed(3))}%)</span>
                  <span className="font-semibold text-[#2B1409]">₹{Number(receipt.cgstAmount || 0).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-[#7D6252]">
                  <span>SGST ({Number(((receipt.gstRate ?? 0) / 2).toFixed(3))}%)</span>
                  <span className="font-semibold text-[#2B1409]">₹{Number(receipt.sgstAmount || 0).toFixed(2)}</span>
                </div>
              </>
            )}
          </div>

          {/* 7. GRAND TOTAL Banner (Warm Peach Banner + Dark Espresso Curved Badge) */}
          <div className="rounded-xl overflow-hidden flex items-stretch bg-[#FEEAD8] shadow-xs mt-1">
            <div className="bg-[#FEEAD8] text-[#6E2E0B] font-black text-sm sm:text-base tracking-wider px-5 py-2.5 flex items-center flex-1">
              GRAND TOTAL
            </div>
            <div className="bg-[#6E2E0B] text-white font-black text-xl sm:text-2xl px-7 py-2.5 flex items-center justify-end rounded-l-[30px] min-w-[140px] shadow-sm">
              ₹{Number(receipt.grandTotal || 0).toFixed(2)}
            </div>
          </div>

          {/* 8. Payment Mode Pill Bar */}
          <div className="bg-[#E8F8EE] border border-[#C6EFD9] rounded-xl px-4 py-2.5 flex items-center justify-between">
            <div className="flex items-center gap-1.5 font-bold text-[#166534] text-xs sm:text-sm">
              <CreditCard className="w-4 h-4 text-[#16803D]" />
              <span>Payment Mode :</span>
            </div>
            <div className="bg-[#15803D] text-white font-black text-[11px] sm:text-xs px-4 py-1.5 rounded-full flex items-center gap-1 shadow-2xs uppercase tracking-wide">
              <Check className="w-3.5 h-3.5 stroke-[3]" />
              <span>{receipt.paymentMode || 'CASH'} (PAID)</span>
            </div>
          </div>

          {/* 9. Footer with QR Code, Vertical Line & Calligraphy Script */}
          <div className="pt-2 border-t border-[#F1E4DC] flex items-center justify-between gap-4 bg-gradient-to-t from-[#FFF4EC]/70 via-[#FFF8F4]/40 to-transparent p-3 rounded-xl relative overflow-hidden">
            {/* Left QR Code Box */}
            <div className="w-16 h-16 sm:w-20 sm:h-20 bg-white p-1 rounded-lg border border-[#EAD8CD] flex items-center justify-center shrink-0 shadow-2xs">
              {qrCodeDataUrl ? (
                <img src={qrCodeDataUrl} alt="Receipt QR Code" className="w-full h-full object-contain" />
              ) : (
                <QrCode className="w-11 h-11 text-[#6E2E0B]" />
              )}
            </div>

            {/* Subtle Vertical Divider */}
            <div className="w-[1px] h-14 bg-[#EAD8CD] shrink-0"></div>

            {/* Right: Steaming Coffee Emblem + Cursive Script */}
            <div className="flex-1 text-center pr-2">
              <div className="flex items-center justify-center gap-2 mb-1">
                <span className="h-[1px] w-8 bg-[#CDB5A5]"></span>
                <Coffee className="w-4 h-4 text-[#8B3E12]" />
                <span className="h-[1px] w-8 bg-[#CDB5A5]"></span>
              </div>
              <p className="font-serif italic font-bold text-sm sm:text-base text-[#6E2E0B] tracking-tight">
                Thank you for dining with us!
              </p>
              <p className="text-[11px] text-[#7D6252] font-medium mt-0.5">
                Please visit again • Have a great day
              </p>
            </div>
          </div>
        </div>

        {/* ── 10. ACTION BUTTONS: PRINT BILL, DOWNLOAD BILL, NEXT TABLE ── */}
        <div className="no-print flex items-center gap-3 px-5 sm:px-6 py-3.5 border-t border-[#F1E4DC] bg-white">
          <button
            type="button"
            onClick={handlePrint}
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-[#6E2E0B] hover:bg-[#582407] text-white text-xs sm:text-sm font-bold rounded-xl shadow-xs transition-all hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
          >
            <Printer className="w-4 h-4 text-[#FDBA74]" />
            <span>Print Bill</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPdf}
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-white hover:bg-[#FFF5EB] border-2 border-[#6E2E0B] text-[#6E2E0B] text-xs sm:text-sm font-bold rounded-xl shadow-2xs transition-all hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Download Bill</span>
          </button>

          {onNextTable && (
            <button
              type="button"
              onClick={onNextTable}
              className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-[#15803D] hover:bg-[#166534] text-white text-xs sm:text-sm font-black rounded-xl shadow-xs transition-all hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
            >
              <Check className="w-4 h-4 stroke-[3]" />
              <span>{nextTableLabel}</span>
            </button>
          )}
        </div>
      </div>

      {/* ── CUSTOM SCROLLBAR & HIGH FIDELITY PRINT STYLESHEET ── */}
      <style>{`
        .receipt-modal-scroll {
          scrollbar-width: thin;
          scrollbar-color: #E2D2C7 transparent;
        }
        .receipt-modal-scroll::-webkit-scrollbar {
          width: 5px;
        }
        .receipt-modal-scroll::-webkit-scrollbar-track {
          background: transparent;
        }
        .receipt-modal-scroll::-webkit-scrollbar-thumb {
          background: #E2D2C7;
          border-radius: 9999px;
        }
        .receipt-modal-scroll::-webkit-scrollbar-thumb:hover {
          background: #CBB4A5;
        }

        @media print {
          body * {
            visibility: hidden !important;
          }
          #printable-tax-receipt, #printable-tax-receipt * {
            visibility: visible !important;
          }
          #printable-tax-receipt {
            position: fixed !important;
            left: 50% !important;
            top: 50% !important;
            transform: translate(-50%, -50%) !important;
            width: 95mm !important;
            max-width: 95mm !important;
            box-shadow: none !important;
            border: 1px solid #E8DCD5 !important;
            padding: 16px !important;
            margin: 0 !important;
            background: #ffffff !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            border-radius: 16px !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
}
