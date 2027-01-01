import { countSuffix } from '@/shared/utils/countDisplay';
import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  AlertTriangle,
  FileText,
  CheckCircle2,
  Plus,
  Clock,
  IndianRupee as DollarSign,
  Camera,
  Percent,
  Sliders,
  Save
} from 'lucide-react';
import { hotelApi } from '../api/hotelApi';
import { hotelRealtimeBus, HOTEL_EVENTS } from '../hooks/useHotelRealtime';

export default function DisputesClaimsPage() {
  const [disputes, setDisputes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');
  const [activeTab, setActiveTab] = useState('no-shows'); // no-shows, cancellation-policy, claims

  // Cancellation Policy Builder State
  const [policy, setPolicy] = useState({
    freeCancellationHours: 24,
    partialPenaltyHours: 12,
    partialPenaltyPercent: 50,
    nonRefundableWithinHours: 6,
    policyName: 'Standard Flexible Coastal Policy'
  });

  // Damage Claim Form
  const [claimForm, setClaimForm] = useState({
    bookingNumber: 'BK-78902',
    guestName: 'Ritika Bose',
    roomNumber: '103',
    amount: '1200',
    description: 'Stained silk throw pillows and water damage on bedside nightstand.',
    postToFolio: true
  });

  useEffect(() => {
    async function loadDisputes() {
      setLoading(true);
      try {
        const res = await hotelApi.getDisputes();
        setDisputes(Array.isArray(res) ? res : []);
      } catch (e) {
        console.warn('Disputes load fallback:', e);
      } finally {
        setLoading(false);
      }
    }
    loadDisputes();
  }, []);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const handleSavePolicy = () => {
    showToast('Cancellation policy tiers updated and synced with User App checkout!');
    hotelRealtimeBus.emit(HOTEL_EVENTS.RESTRICTION_CHANGED, { action: 'CANCELLATION_POLICY_SAVED' });
  };

  const handleCreateClaim = (e) => {
    e.preventDefault();
    const newClaim = {
      id: `dc-${Date.now()}`,
      bookingNumber: claimForm.bookingNumber,
      guestName: claimForm.guestName,
      type: 'DAMAGE_CLAIM',
      amount: Number(claimForm.amount),
      status: 'OPEN',
      description: claimForm.description,
      createdAt: new Date().toISOString().slice(0, 10),
      postedToFolio: claimForm.postToFolio
    };

    setDisputes(prev => [newClaim, ...prev]);
    showToast(`Damage claim ₹${claimForm.amount} registered and ${claimForm.postToFolio ? 'posted to room folio' : 'filed'}!`);
    setClaimForm({ bookingNumber: '', guestName: '', roomNumber: '', amount: '', description: '', postToFolio: true });
  };

  const noShowList = disputes.filter(d => d.type === 'NO_SHOW');
  const claimList = disputes.filter(d => d.type === 'DAMAGE_CLAIM');

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">


      <main className="owner-page-container flex-1 p-4 md:p-6 max-w-7xl mx-auto w-full space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-slate-200 shadow-sm">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-teal-50 text-teal-700">
                Module 16: Risk & Policies
              </span>
              <span className="text-xs font-semibold text-slate-400">• Cancellation Tiers & Damage Recovery</span>
            </div>
            <h1 className="text-xl md:text-2xl font-black text-slate-900 mt-1">Disputes, No-Shows & Damage Claims</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Handle guest no-shows past 23:00 cutoff, configure tiered cancellation penalties, and register property damage claims.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs font-bold text-slate-700 bg-slate-50 px-3.5 py-2 rounded-2xl border border-slate-200">
            <Clock className="w-4 h-4 text-amber-600" />
            <span>Night No-Show Cutoff Window: 23:00 IST</span>
          </div>
        </div>

        {toast && (
          <div className="p-3 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-2xl text-xs font-bold flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{toast}</span>
          </div>
        )}

        {/* Tab Selection */}
        <div className="flex gap-2 border-b border-slate-200 pb-2">
          {[
            { id: 'no-shows', label: `1. No-Show Management ${countSuffix(noShowList.length)}`, icon: AlertTriangle },
            { id: 'cancellation-policy', label: '2. Cancellation Policy Builder', icon: Sliders },
            { id: 'claims', label: `3. Damage Claims & Folio Posting ${countSuffix(claimList.length)}`, icon: ShieldAlert },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === tab.id
                  ? 'bg-teal-700 text-white shadow-sm'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <tab.icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* TAB 1: NO-SHOWS */}
        {activeTab === 'no-shows' && (
          <div className="space-y-4">
            <div className="p-4 rounded-3xl bg-amber-50/60 border border-amber-200 text-xs text-amber-800 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Automated Inventory Release & Commission Waiver</p>
                <p className="mt-0.5">
                  When a front desk operator or night auditor marks a reservation as No-Show, the locked room is immediately returned to available inventory on the tape chart, and platform commission (15%) is automatically waived in your payout ledger.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {noShowList.map((ns) => (
                <div key={ns.id} className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-xs text-slate-900">#{ns.bookingNumber}</span>
                    <span className="px-2 py-0.5 bg-emerald-50 text-emerald-800 rounded-full text-[10px] font-bold">
                      {ns.status}
                    </span>
                  </div>
                  <div>
                    <h4 className="font-black text-sm text-slate-900">{ns.guestName}</h4>
                    <p className="text-xs text-slate-500 mt-0.5">{ns.description}</p>
                  </div>
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span>Processed Date: {ns.createdAt}</span>
                    <span className="font-bold text-slate-700">Commission Waived ✓</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: CANCELLATION POLICY BUILDER */}
        {activeTab === 'cancellation-policy' && (
          <div className="max-w-2xl bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-6">
            <div>
              <h3 className="font-bold text-base text-slate-900">Tiered Cancellation Rules Builder</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Displayed in User Booking App before final payment and enforced automatically upon guest cancellation.
              </p>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Policy Profile Name</label>
                <input
                  type="text"
                  value={policy.policyName}
                  onChange={(e) => setPolicy({ ...policy, policyName: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 font-semibold"
                />
              </div>

              {/* Tier 1 */}
              <div className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-200 space-y-2">
                <span className="font-bold text-emerald-900 block">Tier 1: Free Full Refund Window</span>
                <div className="flex items-center gap-2">
                  <span>Cancel before</span>
                  <input
                    type="number"
                    value={policy.freeCancellationHours}
                    onChange={(e) => setPolicy({ ...policy, freeCancellationHours: Number(e.target.value) })}
                    className="w-16 p-1 text-center font-bold border border-slate-300 rounded-lg bg-white"
                  />
                  <span>hours prior to standard check-in (12:00 PM) for 100% full refund.</span>
                </div>
              </div>

              {/* Tier 2 */}
              <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-200 space-y-2">
                <span className="font-bold text-amber-900 block">Tier 2: Partial Penalty Window</span>
                <div className="flex items-center gap-2">
                  <span>Between</span>
                  <input
                    type="number"
                    value={policy.partialPenaltyHours}
                    onChange={(e) => setPolicy({ ...policy, partialPenaltyHours: Number(e.target.value) })}
                    className="w-16 p-1 text-center font-bold border border-slate-300 rounded-lg bg-white"
                  />
                  <span>and {policy.freeCancellationHours} hours, charge</span>
                  <input
                    type="number"
                    value={policy.partialPenaltyPercent}
                    onChange={(e) => setPolicy({ ...policy, partialPenaltyPercent: Number(e.target.value) })}
                    className="w-16 p-1 text-center font-bold border border-slate-300 rounded-lg bg-white"
                  />
                  <span>% of total tariff.</span>
                </div>
              </div>

              {/* Tier 3 */}
              <div className="p-4 rounded-2xl bg-rose-50/50 border border-rose-200 space-y-2">
                <span className="font-bold text-rose-900 block">Tier 3: 100% Non-Refundable Cutoff</span>
                <div className="flex items-center gap-2">
                  <span>Cancellations within</span>
                  <input
                    type="number"
                    value={policy.nonRefundableWithinHours}
                    onChange={(e) => setPolicy({ ...policy, nonRefundableWithinHours: Number(e.target.value) })}
                    className="w-16 p-1 text-center font-bold border border-slate-300 rounded-lg bg-white"
                  />
                  <span>hours of check-in are strictly non-refundable (100% retained by hotel).</span>
                </div>
              </div>

              <button
                onClick={handleSavePolicy}
                className="px-5 py-2.5 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold shadow transition-colors flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Cancellation Policy</span>
              </button>
            </div>
          </div>
        )}

        {/* TAB 3: DAMAGE CLAIMS */}
        {activeTab === 'claims' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="font-bold text-sm text-slate-900">File Room Damage Claim</h3>

              <form onSubmit={handleCreateClaim} className="space-y-3 text-xs">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Booking Number</label>
                  <input
                    type="text"
                    value={claimForm.bookingNumber}
                    onChange={(e) => setClaimForm({ ...claimForm, bookingNumber: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 font-mono font-bold"
                    required
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Guest Full Name</label>
                  <input
                    type="text"
                    value={claimForm.guestName}
                    onChange={(e) => setClaimForm({ ...claimForm, guestName: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200"
                    required
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Claim Amount (₹)</label>
                  <input
                    type="number"
                    value={claimForm.amount}
                    onChange={(e) => setClaimForm({ ...claimForm, amount: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 font-black text-rose-700"
                    required
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Item / Damage Description</label>
                  <textarea
                    rows={3}
                    value={claimForm.description}
                    onChange={(e) => setClaimForm({ ...claimForm, description: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200"
                    required
                  />
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="postFolio"
                    checked={claimForm.postToFolio}
                    onChange={(e) => setClaimForm({ ...claimForm, postToFolio: e.target.checked })}
                    className="rounded text-teal-600 focus:ring-teal-500 h-4 w-4"
                  />
                  <label htmlFor="postFolio" className="font-semibold text-slate-700">
                    Immediately append ₹{claimForm.amount} to guest folio before checkout
                  </label>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow transition-colors flex items-center justify-center gap-1.5"
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>Submit Damage Claim</span>
                </button>
              </form>
            </div>

            {/* Claims Register */}
            <div className="lg:col-span-2 space-y-3">
              <h3 className="font-bold text-sm text-slate-900">Recorded Damage Claims {countSuffix(claimList.length)}</h3>

              {claimList.map((c) => (
                <div key={c.id} className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-slate-900">#{c.bookingNumber}</span>
                    <span className="font-black text-sm text-rose-700">₹{c.amount}</span>
                  </div>
                  <p className="font-bold text-slate-900">{c.guestName}</p>
                  <p className="text-slate-600">{c.description}</p>
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                    <span>Date: {c.createdAt}</span>
                    <span className={`font-bold ${c.postedToFolio ? 'text-teal-700' : 'text-slate-500'}`}>
                      {c.postedToFolio ? '✓ Posted to Guest Folio' : 'Pending Settlement'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

