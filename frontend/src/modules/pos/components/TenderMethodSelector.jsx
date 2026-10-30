import React from 'react';
import { QrCode, Banknote, CreditCard, Split } from 'lucide-react';

const DEFAULT_METHODS = [
  { id: 'UPI', label: 'UPI / QR', icon: QrCode },
  { id: 'CASH', label: 'Cash', icon: Banknote },
  { id: 'CARD', label: 'Card', icon: CreditCard },
  { id: 'SPLIT', label: 'Split', icon: Split },
];

export function TenderMethodSelector({
  tenderMethod,
  setTenderMethod,
  cashReceived,
  setCashReceived,
  changeDue,
  methods = DEFAULT_METHODS,
}) {
  return (
    <div className="space-y-2 mb-2.5">
      {/* Method Buttons */}
      <div className="grid grid-cols-4 gap-1.5">
        {methods.map((m) => {
          const Icon = m.icon;
          const isActive = tenderMethod === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setTenderMethod(m.id)}
              className={`py-2 px-1 rounded-xl text-xs font-bold flex flex-col items-center justify-center gap-1 transition-all ${
                isActive
                  ? 'bg-teal-600 text-white shadow-sm'
                  : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200 shadow-2xs'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="text-[10px]">{m.label}</span>
            </button>
          );
        })}
      </div>

      {/* Cash Tender Calculator Strip (if Cash selected) */}
      {tenderMethod === 'CASH' && (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs flex items-center justify-between shadow-2xs animate-in fade-in duration-100">
          <div className="flex items-center gap-1.5">
            <span className="text-slate-600 text-[11px] font-bold">Recd:</span>
            <input
              type="number"
              value={cashReceived}
              onChange={(e) => setCashReceived(Number(e.target.value))}
              className="w-16 h-7 px-1.5 bg-white border border-slate-300 rounded-lg text-right font-mono font-bold text-slate-900 text-xs shadow-2xs focus:outline-none focus:border-teal-500"
            />
          </div>

          <div className="flex gap-1">
            {[100, 200, 500].map((note) => (
              <button
                key={note}
                type="button"
                onClick={() => setCashReceived(note)}
                className="px-2 py-0.5 rounded-md bg-white hover:bg-slate-100 border border-slate-200 text-[10px] font-mono font-bold text-slate-700 shadow-2xs active:scale-95"
              >
                ₹{note}
              </button>
            ))}
          </div>

          <div className="text-right">
            <span className="text-[10px] text-slate-500 block font-medium">Change:</span>
            <span className="font-mono font-extrabold text-teal-700">₹{changeDue}</span>
          </div>
        </div>
      )}
    </div>
  );
}

