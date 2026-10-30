import React from 'react';
import { Receipt, X, Plus, Printer } from 'lucide-react';
import { KeyHint } from '@/shared/components/ui/KeyHint';

export function PharmacyInvoicePrintModal({
  isOpen,
  onClose,
  lastGeneratedBill,
  printFormat,
  setPrintFormat,
  onGenerateNewBill,
  onPrintNow,
}) {
  if (!isOpen || !lastGeneratedBill) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs z-50 flex items-center justify-center p-3 overflow-y-auto no-print-backdrop">
      <div className="bg-white border border-slate-200 rounded-3xl p-5 max-w-2xl w-full shadow-2xl relative flex flex-col max-h-[94vh] animate-in fade-in zoom-in-95 duration-150">
        {/* Modal Top Bar (Hidden during print) */}
        <div className="no-print flex items-center justify-between pb-3 mb-3 border-b border-slate-200 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center border border-teal-200">
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <span>Tax Invoice & Cash Memo</span>
                <span className="font-mono text-teal-700 bg-teal-50 border border-teal-200 px-2 py-0.5 rounded text-xs font-bold">
                  {lastGeneratedBill.rxDocNo}
                </span>
              </h3>
              <p className="text-[11px] text-slate-500">
                Ready to print thermal receipt or A4 invoice
              </p>
            </div>
          </div>

          {/* Format Switcher */}
          <div className="flex items-center gap-2">
            <div className="bg-slate-100 p-0.5 rounded-xl border border-slate-200 flex text-xs font-bold">
              <button
                type="button"
                onClick={() => setPrintFormat('80MM')}
                className={`px-3 py-1 rounded-lg transition-all ${
                  printFormat === '80MM'
                    ? 'bg-teal-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                80mm Thermal
              </button>
              <button
                type="button"
                onClick={() => setPrintFormat('A4')}
                className={`px-3 py-1 rounded-lg transition-all ${
                  printFormat === 'A4'
                    ? 'bg-teal-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                A4 Tax Invoice
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Printable Bill Preview Area */}
        <div className="flex-1 overflow-y-auto pr-1 pb-2">
          <div id="printable-bill" className="printable-bill-wrapper">
            {printFormat === '80MM' ? (
              /* ── 80mm POS Thermal Receipt Slip ── */
              <div className="font-mono text-[11px] leading-tight text-black max-w-[340px] mx-auto p-4 bg-white border border-slate-200 rounded-2xl shadow-xs print:border-none print:shadow-none print:p-0 print:max-w-none">
                {/* Header */}
                <div className="text-center pb-2.5 border-b border-dashed border-black/50">
                  <div className="font-black text-sm uppercase tracking-wider text-black">
                    LOGISAAR HEALTHCARE & PHARMACY
                  </div>
                  <div className="text-[10px] text-slate-700">Retail Chemist & Druggist (24x7)</div>
                  <div className="text-[10px] text-slate-700">Unit 4, Station Square, Bhubaneswar - 751001</div>
                  <div className="text-[10px] text-slate-700">Ph: +91 674 291 4820 | Mob: +91 98765 43210</div>
                  <div className="text-[10px] font-bold mt-1 text-black">
                    DL: DL-20B/3142, DL-21B/3143
                  </div>
                  <div className="text-[10px] font-bold text-black">
                    GSTIN: 21AABCS9821K1Z2
                  </div>
                </div>

                {/* Bill Meta */}
                <div className="py-2 border-b border-dashed border-black/50 space-y-0.5 text-[10px]">
                  <div className="flex justify-between font-bold">
                    <span>TAX INVOICE / CASH MEMO</span>
                    <span className="font-black">{lastGeneratedBill.rxDocNo}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Date: {lastGeneratedBill.date}</span>
                    <span>Time: {lastGeneratedBill.time}</span>
                  </div>
                  <div className="flex justify-between font-bold pt-1 border-t border-dotted border-black/25">
                    <span>Patient: {lastGeneratedBill.patient}</span>
                    <span>Phone: {lastGeneratedBill.patientPhone}</span>
                  </div>
                  <div className="flex justify-between text-[9px] text-slate-700">
                    <span>Dr: {lastGeneratedBill.doctor}</span>
                    <span>Reg: {lastGeneratedBill.doctorReg}</span>
                  </div>
                </div>

                {/* Items Table Header */}
                <div className="py-2 border-b border-dashed border-black/50">
                  <div className="grid grid-cols-12 text-[10px] font-black border-b border-black/50 pb-1 mb-1">
                    <span className="col-span-6">MEDICINE / BATCH</span>
                    <span className="col-span-2 text-center">EXP</span>
                    <span className="col-span-2 text-right">QTY</span>
                    <span className="col-span-2 text-right">AMT</span>
                  </div>

                  {/* Items List */}
                  {lastGeneratedBill.items.map((item, idx) => (
                    <div key={idx} className="mb-1.5 last:mb-0">
                      <div className="font-bold text-[10px] flex justify-between">
                        <span className="truncate max-w-[190px]">{item.name}</span>
                        <span>₹{item.rate * item.qtyStrips}.00</span>
                      </div>
                      <div className="flex justify-between text-[9px] text-slate-700">
                        <span>B:{item.batchNo} • MRP:₹{item.mrp || item.rate}</span>
                        <span>{item.exp}</span>
                        <span>×{item.qtyStrips}</span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Calculations & Totals */}
                <div className="py-2 border-b border-dashed border-black/50 space-y-1 text-[10px]">
                  <div className="flex justify-between text-slate-800">
                    <span>Medicines Subtotal:</span>
                    <span>₹{lastGeneratedBill.subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-slate-800">
                    <span>GST (CGST 6% + SGST 6%):</span>
                    <span>₹{lastGeneratedBill.gstAmount.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between font-black text-xs pt-1 border-t border-dashed border-black/50">
                    <span>NET AMOUNT PAYABLE:</span>
                    <span>₹{lastGeneratedBill.total}.00</span>
                  </div>
                  <div className="flex justify-between text-[9px] text-slate-700 pt-0.5">
                    <span>Tender Mode: {lastGeneratedBill.paymentMethod}</span>
                    {lastGeneratedBill.paymentMethod === 'CASH' && (
                      <span>Change Given: ₹{lastGeneratedBill.changeDue}</span>
                    )}
                  </div>
                </div>

                {/* Schedule H Caution & Regulatory Stamp */}
                <div className="pt-2 text-center text-[9px] text-slate-700 space-y-1">
                  <div className="font-bold text-black border border-black/40 p-1 rounded">
                    SCHEDULE H PRESCRIPTION DRUG - CAUTION: Not to be sold by retail without prescription of Registered Medical Practitioner.
                  </div>
                  <div className="pt-1 font-mono tracking-widest text-xs font-bold text-black">
                    ||| |||| || ||||| ||| ||||
                  </div>
                  <div className="text-[8px] text-slate-500 font-mono">*{lastGeneratedBill.rxDocNo}*</div>
                  <div className="text-[9px] font-bold text-black pt-1">*** WISH YOU A SPEEDY RECOVERY ***</div>
                </div>
              </div>
            ) : (
              /* ── Full Page A4 Tax Invoice ── */
              <div className="p-6 bg-white border border-slate-300 rounded-2xl text-slate-900 font-sans print:border-none print:p-0">
                <div className="border-b-2 border-slate-900 pb-4 mb-4 flex justify-between items-start">
                  <div>
                    <h2 className="text-xl font-black text-slate-900 tracking-tight">LOGISAAR HEALTHCARE & PHARMACY</h2>
                    <p className="text-xs text-slate-600">Unit 4, Station Square, Bhubaneswar - 751001, Odisha</p>
                    <p className="text-xs text-slate-600">Phone: +91 674 291 4820 | Mobile: +91 98765 43210</p>
                    <p className="text-xs font-mono font-bold mt-1">
                      DL: DL-20B/3142, DL-21B/3143 | GSTIN: 21AABCS9821K1Z2
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="inline-block px-3 py-1 bg-slate-900 text-white font-bold text-xs rounded uppercase tracking-wider mb-1">
                      TAX INVOICE
                    </span>
                    <div className="text-xs font-mono font-bold text-slate-800">Invoice: {lastGeneratedBill.rxDocNo}</div>
                    <div className="text-xs text-slate-600">Date: {lastGeneratedBill.date} {lastGeneratedBill.time}</div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 p-3 bg-slate-50 rounded-xl mb-4 text-xs">
                  <div>
                    <div className="font-bold text-slate-500 uppercase text-[10px]">Patient Details</div>
                    <div className="font-bold text-slate-900">{lastGeneratedBill.patient}</div>
                    <div className="text-slate-600 font-mono">Phone: {lastGeneratedBill.patientPhone}</div>
                  </div>
                  <div>
                    <div className="font-bold text-slate-500 uppercase text-[10px]">Prescriber Info</div>
                    <div className="font-bold text-slate-900">{lastGeneratedBill.doctor}</div>
                    <div className="text-slate-600 font-mono">Reg No: {lastGeneratedBill.doctorReg}</div>
                  </div>
                </div>

                {/* Table */}
                <table className="w-full text-xs mb-4 border border-slate-200">
                  <thead className="bg-slate-100 border-b border-slate-200 font-bold text-slate-700">
                    <tr>
                      <th className="p-2 text-left">#</th>
                      <th className="p-2 text-left">Medicine Description</th>
                      <th className="p-2 text-left">Batch</th>
                      <th className="p-2 text-left">Exp</th>
                      <th className="p-2 text-right">Qty</th>
                      <th className="p-2 text-right">Rate</th>
                      <th className="p-2 text-right">GST</th>
                      <th className="p-2 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lastGeneratedBill.items.map((it, idx) => (
                      <tr key={idx} className="border-b border-slate-100">
                        <td className="p-2 font-mono">{idx + 1}</td>
                        <td className="p-2 font-semibold text-slate-900">{it.name}</td>
                        <td className="p-2 font-mono text-slate-600">{it.batchNo}</td>
                        <td className="p-2 text-slate-600">{it.exp}</td>
                        <td className="p-2 text-right font-bold">{it.qtyStrips}</td>
                        <td className="p-2 text-right font-mono">₹{it.rate}</td>
                        <td className="p-2 text-right font-mono">{it.gst || 12}%</td>
                        <td className="p-2 text-right font-mono font-bold">₹{(it.rate * it.qtyStrips).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="flex justify-end mb-4">
                  <div className="w-64 space-y-1.5 text-xs">
                    <div className="flex justify-between text-slate-600">
                      <span>Subtotal:</span>
                      <span className="font-mono font-bold">₹{lastGeneratedBill.subtotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>CGST (6%):</span>
                      <span className="font-mono">₹{(lastGeneratedBill.gstAmount / 2).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>SGST (6%):</span>
                      <span className="font-mono">₹{(lastGeneratedBill.gstAmount / 2).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between border-t-2 border-slate-900 pt-1 font-bold text-sm">
                      <span>Grand Total:</span>
                      <span className="font-mono text-teal-800 font-black">₹{lastGeneratedBill.total}.00</span>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-200 flex justify-between items-end text-[11px] text-slate-600">
                  <div>
                    <div className="font-bold text-slate-800">Schedule H Caution:</div>
                    <div>To be sold by retail on prescription only.</div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-slate-800">For Logisaar Healthcare</div>
                    <div className="mt-8">Authorized Signatory</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Modal Bottom Action Controls (Hidden during printing) */}
        <div className="no-print pt-3 mt-2 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onGenerateNewBill}
            className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition-all flex items-center gap-2 active:scale-95 shadow-2xs"
          >
            <Plus className="w-4 h-4 text-teal-700" />
            <span>+ Generate Next Bill</span>
            <KeyHint combo="F4" />
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="py-2.5 px-4 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
            >
              Close
            </button>

            <button
              type="button"
              onClick={onPrintNow}
              className="py-2.5 px-6 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-md shadow-teal-600/30 transition-all active:scale-95"
            >
              <Printer className="w-4 h-4" />
              <span>Print Bill Now</span>
              <KeyHint combo="Ctrl+P" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

