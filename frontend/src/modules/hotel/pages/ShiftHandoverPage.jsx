import React, { useState } from 'react';
import {
  Users, IndianRupee as DollarSign, CreditCard, ArrowRightLeft,
  CheckCircle2, AlertTriangle, Printer, Clock, ShieldCheck
} from 'lucide-react';
import { hotelApi } from '../api/hotelApi';

export default function ShiftHandoverPage() {
  const [openingCash, setOpeningCash] = useState(5000);
  const [cashCollected, setCashCollected] = useState(8400);
  const [upiCollected, setUpiCollected] = useState(16200);
  const [cardCollected, setCardCollected] = useState(9800);
  const [pettyCashPaid, setPettyCashPaid] = useState(450);

  const [actualCashEntered, setActualCashEntered] = useState(12950);
  const [varianceReason, setVarianceReason] = useState('');

  const [outgoingStaff, setOutgoingStaff] = useState('Pooja (Morning Shift)');
  const [incomingStaff, setIncomingStaff] = useState('Rajesh (Evening / Night Shift)');
  const [shiftNotes, setShiftNotes] = useState('Room 201 requested wakeup call at 6 AM. Room 104 AC serviced.');

  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);

  // Expected Cash = Opening Cash + Cash Collected - Petty Cash Paid
  const expectedCash = openingCash + cashCollected - pettyCashPaid;
  const variance = actualCashEntered - expectedCash;

  const handleSubmitHandover = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await hotelApi.submitShiftHandover({
        openingCash,
        cashCollected,
        upiCollected,
        cardCollected,
        pettyCashPaid,
        actualCashCount: actualCashEntered,
        cashVariance: variance,
        varianceReason: variance !== 0 ? varianceReason : null,
        outgoingStaffName: outgoingStaff,
        incomingStaffName: incomingStaff,
        shiftNotes,
      });
      setSubmitted(true);
    } catch (err) {
      console.error(err);
      window.alert('Unable to save the shift handover. Please retry.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="owner-page-container p-6 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-teal-50 text-teal-700 rounded-xl">
            <ArrowRightLeft className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Front Desk Shift Handover</h1>
            <p className="text-sm text-slate-500">
              Reconcile drawer cash, digital payments, petty expenses, and execute shift custody transfer
            </p>
          </div>
        </div>

        <button
          onClick={() => window.print()}
          className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold rounded-xl flex items-center gap-2 transition"
        >
          <Printer className="w-4 h-4" /> Print Handover Receipt
        </button>
      </div>

      {submitted && (
        <div className="p-5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl flex items-center justify-between">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
            <div>
              <p className="font-bold">Shift Handover Completed & Signed Off</p>
              <p className="text-xs text-emerald-700">
                Custody transferred from {outgoingStaff} to {incomingStaff}. Entry logged to immutable system audit.
              </p>
            </div>
          </div>
          <button
            onClick={() => setSubmitted(false)}
            className="text-xs font-semibold bg-white border border-emerald-300 text-emerald-800 px-3 py-1.5 rounded-lg hover:bg-emerald-100"
          >
            Start New Shift
          </button>
        </div>
      )}

      <form onSubmit={handleSubmitHandover} className="space-y-6">
        {/* Payment Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-4 bg-white border border-slate-200 rounded-2xl">
            <span className="text-xs font-semibold text-slate-500 uppercase">Opening Float</span>
            <div className="flex items-center gap-1.5 mt-2">
              <span className="text-slate-400 font-bold">₹</span>
              <input
                type="number"
                value={openingCash}
                onChange={(e) => setOpeningCash(Number(e.target.value))}
                className="w-full text-xl font-bold text-slate-900 focus:outline-none border-b border-transparent focus:border-teal-500"
              />
            </div>
            <p className="text-xs text-slate-400 mt-1">Cash drawer base float</p>
          </div>

          <div className="p-4 bg-white border border-slate-200 rounded-2xl">
            <span className="text-xs font-semibold text-slate-500 uppercase">Cash Collected</span>
            <div className="flex items-center gap-1.5 mt-2">
              <span className="text-emerald-500 font-bold">₹</span>
              <input
                type="number"
                value={cashCollected}
                onChange={(e) => setCashCollected(Number(e.target.value))}
                className="w-full text-xl font-bold text-emerald-600 focus:outline-none border-b border-transparent focus:border-teal-500"
              />
            </div>
            <p className="text-xs text-slate-400 mt-1">Direct cash settlements</p>
          </div>

          <div className="p-4 bg-white border border-slate-200 rounded-2xl">
            <span className="text-xs font-semibold text-slate-500 uppercase">UPI / QR Code</span>
            <div className="flex items-center gap-1.5 mt-2">
              <span className="text-blue-500 font-bold">₹</span>
              <input
                type="number"
                value={upiCollected}
                onChange={(e) => setUpiCollected(Number(e.target.value))}
                className="w-full text-xl font-bold text-blue-600 focus:outline-none border-b border-transparent focus:border-teal-500"
              />
            </div>
            <p className="text-xs text-slate-400 mt-1">Direct to hotel bank QR</p>
          </div>

          <div className="p-4 bg-white border border-slate-200 rounded-2xl">
            <span className="text-xs font-semibold text-slate-500 uppercase">Card Swipe / POS</span>
            <div className="flex items-center gap-1.5 mt-2">
              <span className="text-purple-500 font-bold">₹</span>
              <input
                type="number"
                value={cardCollected}
                onChange={(e) => setCardCollected(Number(e.target.value))}
                className="w-full text-xl font-bold text-purple-600 focus:outline-none border-b border-transparent focus:border-teal-500"
              />
            </div>
            <p className="text-xs text-slate-400 mt-1">POS EDC machine batch</p>
          </div>
        </div>

        {/* Drawer Reconciliation */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
          <h3 className="text-base font-bold text-slate-900 border-b pb-3">Cash Drawer Physical Audit</h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="text-xs font-bold text-slate-600 uppercase">Petty Expenses Paid (Cash Out)</label>
              <div className="relative mt-1">
                <span className="absolute left-3 top-2.5 text-slate-400 font-bold">₹</span>
                <input
                  type="number"
                  value={pettyCashPaid}
                  onChange={(e) => setPettyCashPaid(Number(e.target.value))}
                  className="w-full pl-8 pr-4 py-2 border border-slate-200 rounded-xl font-semibold text-slate-800 focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <p className="text-xs text-slate-400 mt-1">Minor repairs, staff tea, delivery tip</p>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-600 uppercase">System Calculated Expected Cash</label>
              <div className="mt-1 px-4 py-2 bg-slate-100 rounded-xl font-bold text-lg text-slate-800">
                ₹{expectedCash.toLocaleString()}
              </div>
              <p className="text-xs text-slate-400 mt-1">Float + Cash Collected − Petty Cash</p>
            </div>

            <div>
              <label className="text-xs font-bold text-teal-700 uppercase">Actual Physical Cash Counted</label>
              <div className="relative mt-1">
                <span className="absolute left-3 top-2.5 text-slate-400 font-bold">₹</span>
                <input
                  type="number"
                  value={actualCashEntered}
                  onChange={(e) => setActualCashEntered(Number(e.target.value))}
                  className="w-full pl-8 pr-4 py-2 border-2 border-teal-500 rounded-xl font-bold text-lg text-slate-900 focus:ring-2 focus:ring-teal-500"
                  required
                />
              </div>
              <p className="text-xs text-slate-400 mt-1">Enter banknotes and coins in drawer</p>
            </div>
          </div>

          {/* Variance Notice */}
          <div
            className={`p-4 rounded-xl border flex items-center justify-between ${
              variance === 0
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            <div className="flex items-center gap-2">
              {variance === 0 ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-rose-600" />
              )}
              <div>
                <span className="text-sm font-bold">
                  {variance === 0
                    ? 'Drawer Perfectly Balanced (₹0.00 Variance)'
                    : `Cash Discrepancy: ${variance > 0 ? '+₹' : '-₹'}${Math.abs(variance).toLocaleString()}`}
                </span>
                {variance !== 0 && (
                  <p className="text-xs mt-0.5">Please provide an explanation for the cash discrepancy below.</p>
                )}
              </div>
            </div>
            <div className="text-lg font-mono font-bold">
              {variance > 0 ? `+₹${variance}` : variance < 0 ? `-₹${Math.abs(variance)}` : 'MATCH'}
            </div>
          </div>

          {variance !== 0 && (
            <div>
              <label className="text-xs font-bold text-rose-700 uppercase">Variance Reason *</label>
              <textarea
                value={varianceReason}
                onChange={(e) => setVarianceReason(e.target.value)}
                placeholder="Explain the reason for cash shortage/excess (e.g., guest gave ₹50 extra tip kept in drawer, rounding change on Room 203 bill)..."
                className="w-full mt-1 p-3 border border-rose-300 rounded-xl text-sm focus:ring-2 focus:ring-rose-500"
                rows={2}
                required
              />
            </div>
          )}
        </div>

        {/* Handover Sign-off Staff */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <h3 className="text-base font-bold text-slate-900 border-b pb-3">Staff Custody Sign-Off</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="text-xs font-bold text-slate-600 uppercase">Outgoing Staff (Handing Over)</label>
              <input
                type="text"
                value={outgoingStaff}
                onChange={(e) => setOutgoingStaff(e.target.value)}
                className="w-full mt-1 px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:ring-2 focus:ring-teal-500"
                required
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-600 uppercase">Incoming Staff (Receiving Custody)</label>
              <input
                type="text"
                value={incomingStaff}
                onChange={(e) => setIncomingStaff(e.target.value)}
                className="w-full mt-1 px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:ring-2 focus:ring-teal-500"
                required
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-600 uppercase">Shift Briefing Notes & Guest Requests</label>
            <textarea
              value={shiftNotes}
              onChange={(e) => setShiftNotes(e.target.value)}
              placeholder="Pending guest requests, early morning arrivals, key reminders..."
              className="w-full mt-1 p-3 border border-slate-200 rounded-xl text-sm text-slate-800 focus:ring-2 focus:ring-teal-500"
              rows={3}
            />
          </div>

          <div className="flex justify-end pt-4">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-3 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-sm font-bold flex items-center gap-2 shadow-lg shadow-teal-600/20 transition"
            >
              <ShieldCheck className="w-5 h-5" />
              {saving ? 'Recording Custody Transfer...' : 'Sign Off & Transfer Custody'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

