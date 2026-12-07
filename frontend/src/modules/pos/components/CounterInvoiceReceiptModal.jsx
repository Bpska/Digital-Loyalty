import React from 'react';
import { CheckCircle2, X, Printer, Plus } from 'lucide-react';
import { KeyHint } from '@/shared/components/ui/KeyHint';

export function CounterInvoiceReceiptModal({
  isOpen,
  onClose,
  lastInvoice,
  onNextBill,
  business,
}) {
  if (!isOpen || !lastInvoice) return null;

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
              <h3 className="text-sm font-black text-slate-900">{lastInvoice.receiptTitle ? 'Payment receipt' : 'Payment Succeeded & Invoiced'}</h3>
              <p className="text-[11px] text-slate-500 font-mono">{lastInvoice.docNo} • {lastInvoice.time}</p>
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
          <div id="printable-bill" className="printable-bill-wrapper">
            <div className="font-mono text-[11px] leading-tight text-black max-w-[320px] mx-auto p-4 bg-white border border-slate-200 rounded-2xl shadow-2xs print:border-none print:shadow-none print:p-0 print:max-w-none">
              {/* Store Identity */}
              <div className="text-center pb-2.5 border-b border-dashed border-black/50">
                <div className="font-black text-sm uppercase tracking-wider text-black">
                  {business?.name || 'Tax Invoice'}
                </div>
                {business?.address && <div className="text-[10px] text-slate-700">{business.address}</div>}
                {business?.gstin && <div className="text-[10px] text-slate-700">GSTIN: {business.gstin}</div>}
              </div>

              {/* Invoice Meta */}
              <div className="py-2 border-b border-dashed border-black/50 space-y-0.5 text-[10px]">
                <div className="flex justify-between font-bold">
                  <span>{lastInvoice.receiptTitle || 'TAX INVOICE / CASH MEMO'}</span>
                  <span className="font-black">{lastInvoice.docNo}</span>
                </div>
                <div className="flex justify-between">
                  <span>Time: {lastInvoice.time}</span>
                  <span>{business?.terminal ? `Counter: ${business.terminal}` : ''}</span>
                </div>
                <div className="flex justify-between font-bold pt-1 border-t border-dotted border-black/25">
                  <span>Customer: {lastInvoice.customer}</span>
                  <span>Mode: {lastInvoice.method}</span>
                </div>
              </div>

              {lastInvoice.bookingNumber && <div className="space-y-1 border-b border-dashed border-black/50 py-2 text-[10px]">
                <p>Appointment: {lastInvoice.bookingNumber}</p>
                <p>Date: {lastInvoice.appointmentDate} · {lastInvoice.appointmentTime}</p>
                {lastInvoice.customerPhone && <p>Phone: {lastInvoice.customerPhone}</p>}
                {lastInvoice.staffName && <p>Stylist: {lastInvoice.staffName}</p>}
              </div>}

              {/* Items */}
              <div className="py-2 border-b border-dashed border-black/50">
                <div className="grid grid-cols-12 text-[10px] font-black border-b border-black/50 pb-1 mb-1">
                  <span className="col-span-7">ITEM</span>
                  <span className="col-span-2 text-right">QTY</span>
                  <span className="col-span-3 text-right">AMOUNT</span>
                </div>
                {(lastInvoice.items || []).map((it, idx) => (
                  <div key={idx} className="flex justify-between py-0.5 text-[10px]">
                    <span className="truncate max-w-[190px]">{it.name}</span>
                    <span className="text-slate-600">×{it.qty}</span>
                    <span className="font-bold">₹{(Number(it.price) * Number(it.qty)).toFixed(2)}</span>
                  </div>
                ))}
              </div>

              {/* Totals */}
              <div className="py-2 border-b border-dashed border-black/50 text-[10px] space-y-1">
                <div className="flex justify-between font-black text-xs pt-1">
                  <span>NET AMOUNT PAID:</span>
                  <span>₹{Number(lastInvoice.grandTotal).toFixed(2)}</span>
                </div>
              </div>

              {/* Barcode & Footer */}
              <div className="pt-2 text-center text-[9px] text-slate-700 space-y-1">
                <div className="pt-1 font-mono tracking-widest text-xs font-bold text-black">
                  ||| |||| || ||||| ||| ||||
                </div>
                <div className="text-[8px] text-slate-500 font-mono">*{lastInvoice.docNo}*</div>
                <div className="text-[9px] font-bold text-black pt-1">*** THANK YOU - VISIT AGAIN ***</div>
              </div>
            </div>
          </div>
        </div>

        {/* Non-print Footer Controls */}
        <div className="no-print pt-3 mt-2 border-t border-slate-200 flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={onNextBill}
            className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-2xs"
          >
            <Plus className="w-3.5 h-3.5 text-teal-700" />
            <span>+ Next Bill (F4)</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="py-2.5 px-3 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-xl text-xs font-semibold"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => {
                window.print();
              }}
              className="py-2.5 px-5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-md shadow-teal-600/30 transition-all active:scale-95"
            >
              <Printer className="w-4 h-4" />
              <span>Print Receipt</span>
              <KeyHint combo="Ctrl+P" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

