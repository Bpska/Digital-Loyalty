import React from 'react';
import { createPortal } from 'react-dom';
import { Check, Download, Printer, X } from 'lucide-react';
import { jsPDF } from 'jspdf';

const amount = (value) => Number(value || 0).toFixed(2);

/** "@ 9%" when the tax matches a GST half-rate, nothing otherwise. */
const rate = (tax, taxable) => {
  const value = taxable > 0 ? (tax / taxable) * 100 : 0;
  const slab = [2.5, 6, 9, 14, 20].find((entry) => Math.abs(entry - value) < 0.05);
  return slab ? ` @ ${slab}%` : '';
};

const saleType = (bill) => {
  if (bill.orderType === 'DELIVERY' || bill.deliveryApp) return `Delivery (${bill.deliveryApp})`;
  const table = String(bill.tableName || '');
  if (bill.orderType === 'TAKEAWAY' || !table || /takeaway|counter/i.test(table)) return 'Takeaway';
  return `Table ${table.replace(/^table\s*/i, '')}`;
};

/** What is printed, in order. The screen, the printout and the PDF all use this. */
export function billContent(bill) {
  const tax = ['cgstAmount', 'sgstAmount', 'igstAmount', 'cessAmount'].reduce((sum, key) => sum + Number(bill[key] || 0), 0);
  const taxable = Number(bill.taxableAmount ?? bill.subtotal ?? 0);
  const serial = /\/(\d+)$/.exec(bill.invoiceNo || '')?.[1];
  const name = ['Walk-in Guest', 'Valued Customer'].includes(bill.customerName) ? '' : bill.customerName;
  return {
    cafe: bill.businessName || bill.branchName || '',
    address: bill.address || '',
    gstin: bill.gstin || '',
    phone: bill.phone || '',
    // GST: tax is shown on a tax invoice; a registered business charging none issues a bill of supply.
    title: tax > 0 ? 'TAX INVOICE' : bill.gstin ? 'BILL OF SUPPLY' : 'INVOICE',
    details: [
      ['Invoice No', bill.invoiceNo],
      ['Bill No', serial ? String(Number(serial)) : ''],
      ['Customer', name],
      ['Date', [bill.date, bill.time].filter(Boolean).join(', ')],
      ['Cashier', bill.cashier || 'Staff'],
      ['Sale type', saleType(bill)],
    ].filter(([, value]) => value),
    items: (bill.items || []).map((item) => {
      const qty = Number(item.qty ?? item.quantity ?? 1);
      const price = Number(item.price || 0);
      return { name: item.name || 'Item', qty, price, total: qty * price };
    }),
    totals: [
      ['Total amount', amount(bill.subtotal)],
      Number(bill.discountAmount) > 0 && ['Discount', `-${amount(bill.discountAmount)}`],
      Math.abs(taxable - Number(bill.subtotal || 0)) > 0.005 && ['Taxable value', amount(taxable)],
      Number(bill.cgstAmount) > 0 && [`CGST${rate(Number(bill.cgstAmount), taxable)}`, amount(bill.cgstAmount)],
      Number(bill.sgstAmount) > 0 && [`SGST${rate(Number(bill.sgstAmount), taxable)}`, amount(bill.sgstAmount)],
      Number(bill.igstAmount) > 0 && ['IGST', amount(bill.igstAmount)],
      Number(bill.cessAmount) > 0 && ['Cess', amount(bill.cessAmount)],
      Number(bill.paidTotal) > 0 && ['Already paid', amount(bill.paidTotal)],
    ].filter(Boolean),
    grandTotal: amount(bill.grandTotal),
  };
}

export function downloadBillPdf(bill) {
  const content = billContent(bill);
  const width = 80;
  const right = width - 5;
  const doc = new jsPDF({ unit: 'mm', format: [width, Math.max(130, 95 + content.items.length * 9)] });
  let y = 9;
  const centred = (text, size, bold) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    const lines = doc.splitTextToSize(String(text), width - 10);
    doc.text(lines, width / 2, y, { align: 'center' });
    y += lines.length * size * 0.45;
  };
  const rule = () => { doc.line(5, y, right, y); y += 4; };
  const row = (label, value, bold = false) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.text(label, 5, y);
    doc.text(String(value), right, y, { align: 'right' });
    y += 4;
  };

  centred(content.cafe, 13, true);
  if (content.address) centred(content.address, 8);
  if (content.gstin) centred(`GSTIN: ${content.gstin}`, 8);
  if (content.phone) centred(`Phone: ${content.phone}`, 8);
  y += 1;
  rule();
  centred(content.title, 9, true);
  y += 1;
  rule();
  doc.setFontSize(8);
  content.details.forEach(([label, value]) => row(label, value));
  rule();
  doc.setFont('helvetica', 'bold');
  doc.text('Item', 5, y); doc.text('Qty', 44, y, { align: 'right' }); doc.text('Price', 59, y, { align: 'right' }); doc.text('Amount', right, y, { align: 'right' });
  y += 4;
  doc.setFont('helvetica', 'normal');
  content.items.forEach((item) => {
    const lines = doc.splitTextToSize(item.name, 32);
    doc.text(lines, 5, y);
    doc.text(String(item.qty), 44, y, { align: 'right' });
    doc.text(amount(item.price), 59, y, { align: 'right' });
    doc.text(amount(item.total), right, y, { align: 'right' });
    y += lines.length * 3.8 + 0.5;
  });
  rule();
  content.totals.forEach(([label, value]) => row(label, value));
  rule();
  doc.setFontSize(11);
  row('Grand total', `Rs. ${content.grandTotal}`, true);
  y += 3;
  centred('Thank you. Please visit again.', 8);
  doc.save(`Bill_${String(bill.invoiceNo || 'receipt').replace(/\//g, '-')}.pdf`);
}

const ink = { color: '#000', backgroundColor: '#fff' };
const line = { borderTop: '1px dashed #000' };
const button = 'inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border text-sm font-bold';

export default function CafeTaxInvoiceReceipt({ receipt, onClose, onNextTable, nextTableLabel = 'Next table' }) {
  if (!receipt) return null;
  const content = billContent(receipt);
  return createPortal(
    <div id="bill-overlay" className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3">
      <div role="dialog" aria-modal="true" aria-label="Bill" className="relative flex max-h-[94vh] w-full max-w-sm flex-col overflow-hidden rounded-2xl shadow-2xl" style={ink}>
        <button type="button" onClick={onClose} aria-label="Close bill" className="no-print absolute right-3 top-3 grid h-9 w-9 !min-h-0 place-items-center rounded-full" style={ink}>
          <X className="h-4 w-4" />
        </button>
        <div id="printable-tax-receipt" className="overflow-y-auto px-5 py-4 text-xs leading-relaxed" style={ink}>
          <div className="text-center">
            <h2 className="px-6 text-lg font-black uppercase" style={ink}>{content.cafe}</h2>
            {content.address && <p>{content.address}</p>}
            {content.gstin && <p>GSTIN: {content.gstin}</p>}
            {content.phone && <p>Phone: {content.phone}</p>}
          </div>
          <p className="my-2 py-1 text-center font-bold tracking-widest" style={{ ...line, borderBottom: line.borderTop }}>{content.title}</p>
          <dl>
            {content.details.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-3"><dt>{label}</dt><dd className="text-right font-semibold">{value}</dd></div>
            ))}
          </dl>
          <table className="mt-2 w-full" style={line}>
            <thead><tr className="font-bold"><th className="py-1 text-left">Item</th><th className="text-right">Qty</th><th className="text-right">Price</th><th className="text-right">Amount</th></tr></thead>
            <tbody style={line}>
              {content.items.map((item, index) => (
                <tr key={index} className="align-top"><td className="py-0.5 pr-2">{item.name}</td><td className="text-right">{item.qty}</td><td className="pl-3 text-right">{amount(item.price)}</td><td className="pl-3 text-right">{amount(item.total)}</td></tr>
              ))}
            </tbody>
          </table>
          <dl className="mt-1 pt-1" style={line}>
            {content.totals.map(([label, value]) => (
              <div key={label} className="flex justify-between"><dt>{label}</dt><dd>{value}</dd></div>
            ))}
            <div className="mt-1 flex justify-between pt-1 text-base font-black" style={line}><dt>Grand total</dt><dd>₹{content.grandTotal}</dd></div>
          </dl>
          <p className="mt-3 text-center font-semibold">Thank you. Please visit again.</p>
        </div>
        <div className="no-print flex gap-2 p-3" style={{ borderTop: '1px solid #000' }}>
          <button type="button" onClick={() => window.print()} className={button} style={{ color: '#fff', backgroundColor: '#000', borderColor: '#000' }}><Printer className="h-4 w-4" />Print</button>
          <button type="button" onClick={() => downloadBillPdf(receipt)} className={button} style={{ ...ink, borderColor: '#000' }}><Download className="h-4 w-4" />Download</button>
          {onNextTable && <button type="button" onClick={onNextTable} className={button} style={{ ...ink, borderColor: '#000' }}><Check className="h-4 w-4" />{nextTableLabel}</button>}
        </div>
      </div>
      <style>{`
        @media print {
          body > *:not(#bill-overlay) { display: none !important; }
          #bill-overlay { position: static !important; display: block !important; padding: 0 !important; background: #fff !important; }
          #bill-overlay > div { max-height: none !important; overflow: visible !important; box-shadow: none !important; max-width: 80mm !important; }
          #printable-tax-receipt { overflow: visible !important; }
          .no-print { display: none !important; }
        }
      `}</style>
    </div>,
    document.body,
  );
}
