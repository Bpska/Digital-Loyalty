import React from 'react';
import { CheckCircle2, X, Printer, Store, Phone, Calendar, ShoppingCart } from 'lucide-react';

export function KiranaOrderReceiptModal({
  isOpen,
  onClose,
  order,
  business,
}) {
  if (!isOpen || !order) return null;

  const items = Array.isArray(order.items) ? order.items : [];
  const billNumber = order.billNumber || `INV-KIR-${order.id?.slice(0, 6) || '2001'}`;
  const orderNumber = order.orderNumber || 'KRN-ORD-XXXX';
  const orderDate = order.billedAt
    ? new Date(order.billedAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
    : order.createdAt
    ? new Date(order.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
    : new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

  const totalAmount = Number(order.totalAmount || order.total || 0);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs z-50 flex items-center justify-center p-3 overflow-y-auto no-print-backdrop">
      <div className="bg-white border border-slate-200 rounded-3xl p-5 max-w-md w-full shadow-2xl relative flex flex-col max-h-[94vh] animate-in zoom-in-95">
        {/* Modal Non-Print Header */}
        <div className="no-print flex items-center justify-between pb-3 mb-2 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-200">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900">Kirana Bill Generated</h3>
              <p className="text-[11px] text-slate-500 font-mono">
                Bill #{billNumber} • Order #{orderNumber}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Printable Bill Slip */}
        <div className="flex-1 overflow-y-auto pr-1 pb-1">
          <div id="printable-bill" className="font-mono text-[11px] leading-tight text-black max-w-[340px] mx-auto p-4 bg-white border border-slate-200 rounded-2xl shadow-2xs print:border-none print:shadow-none print:p-0 print:max-w-none">
            {/* Store Identity */}
            <div className="text-center pb-2.5 border-b border-dashed border-black/50">
              <div className="font-black text-sm uppercase tracking-wider text-black flex items-center justify-center gap-1">
                <Store className="w-4 h-4 inline" />
                <span>{business?.name || order.businessName || 'Kirana Store & Supermarket'}</span>
              </div>
              <div className="text-[10px] text-slate-700 mt-0.5">
                {business?.address || order.customerAddress || 'Local FMCG & Kirana Counter'}
              </div>
              <div className="text-[10px] text-slate-600 mt-0.5 font-bold">
                RETAIL TAX INVOICE / CASH MEMO
              </div>
            </div>

            {/* Bill Details */}
            <div className="py-2 border-b border-dashed border-black/50 space-y-1 text-[10px]">
              <div className="flex justify-between font-bold">
                <span>INVOICE NO:</span>
                <span className="font-black text-emerald-800">{billNumber}</span>
              </div>
              <div className="flex justify-between">
                <span>App Order:</span>
                <span className="font-bold">{orderNumber}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Date & Time:</span>
                <span>{orderDate}</span>
              </div>
              <div className="flex justify-between font-bold pt-1 border-t border-dotted border-black/25">
                <span>Customer:</span>
                <span>{order.customerName || 'Mobile App Customer'}</span>
              </div>
              <div className="flex justify-between text-slate-700">
                <span>Phone:</span>
                <span>{order.customerPhone || 'N/A'}</span>
              </div>
            </div>

            {/* Itemized Table */}
            <div className="py-2 border-b border-dashed border-black/50">
              <div className="grid grid-cols-12 text-[10px] font-black border-b border-black/50 pb-1 mb-1 text-slate-900">
                <span className="col-span-6">ITEM</span>
                <span className="col-span-3 text-center">QTY</span>
                <span className="col-span-3 text-right">AMOUNT</span>
              </div>
              {items.map((it, idx) => {
                const qty = Number(it.quantity || 1);
                const price = Number(it.price || it.sellingPrice || 0);
                const lineTotal = Number(it.lineTotal || (price * qty));
                const unit = it.unit || 'PCS';

                return (
                  <div key={idx} className="flex justify-between py-1 text-[10px] border-b border-slate-100 last:border-b-0">
                    <div className="flex flex-col truncate max-w-[170px]">
                      <span className="font-bold text-slate-900 truncate">{it.name}</span>
                      <span className="text-[9px] text-slate-500">₹{price}/{unit}</span>
                    </div>
                    <span className="text-slate-700 font-bold self-center">×{qty}</span>
                    <span className="font-bold text-slate-900 self-center">₹{lineTotal.toFixed(0)}</span>
                  </div>
                );
              })}
            </div>

            {/* Totals Calculation */}
            <div className="py-2 space-y-1 text-[10px] border-b border-dashed border-black/50">
              <div className="flex justify-between text-slate-600">
                <span>Total Items:</span>
                <span className="font-bold">{items.reduce((sum, it) => sum + (Number(it.quantity) || 1), 0)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Subtotal:</span>
                <span>₹{totalAmount.toFixed(0)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>GST (Inclusive):</span>
                <span>₹0.00</span>
              </div>
              <div className="flex justify-between font-black text-xs text-black pt-1 border-t border-black/30">
                <span>GRAND TOTAL:</span>
                <span className="text-emerald-700 font-extrabold">₹{totalAmount.toFixed(0)}</span>
              </div>
            </div>

            {/* Status Footer */}
            <div className="pt-2 text-center text-[10px] space-y-1">
              <div className="inline-block px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-black text-[9px]">
                STATUS: BILLED • READY FOR PICKUP
              </div>
              <p className="text-[9px] text-slate-500 mt-1">
                Thank you for shopping! Mobile notification sent to customer.
              </p>
            </div>
          </div>
        </div>

        {/* Modal Actions */}
        <div className="no-print pt-3 mt-2 border-t border-slate-200 flex gap-2">
          <button
            type="button"
            onClick={handlePrint}
            className="flex-1 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors shadow-sm"
          >
            <Printer className="w-4 h-4" />
            <span>Print Receipt</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="py-2.5 px-4 border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold rounded-xl text-xs transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

