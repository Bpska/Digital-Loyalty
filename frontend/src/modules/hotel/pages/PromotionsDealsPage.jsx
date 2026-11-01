import React, { useState, useEffect } from 'react';
import {
  Tag,
  Clock,
  Sparkles,
  Percent,
  CheckCircle2,
  AlertTriangle,
  Plus,
  Trash2,
  Calendar,
  Lock,
  ArrowRight,
  ShieldCheck,
  ShieldAlert
} from 'lucide-react';
import HotelNavHeader from '../components/HotelNavHeader';
import { hotelApi } from '../api/hotelApi';
import { hotelRealtimeBus, HOTEL_EVENTS } from '../hooks/useHotelRealtime';

export default function PromotionsDealsPage() {
  const [promotions, setPromotions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');
  const [activeTab, setActiveTab] = useState('deals'); // deals, campaigns, coupons

  // New Promotion Form
  const [newPromo, setNewPromo] = useState({
    code: 'LASTMIN20',
    name: 'Same Day Check-In Deal',
    discountType: 'PERCENTAGE',
    discountValue: 20,
    minBookingValue: 1500,
    minNights: 1,
    advanceDays: 0,
    validFrom: '2026-11-01',
    validTo: '2026-12-31',
    isStackable: false,
    offerType: 'LAST_MINUTE'
  });

  // Effective rate preview calculator
  const [calculator, setCalculator] = useState({
    roomTypeName: 'Deluxe AC Heritage Room',
    baseTariff: 3200,
    discountType: 'PERCENTAGE',
    discountValue: 20,
    floorRate: 2400
  });

  useEffect(() => {
    async function loadPromos() {
      setLoading(true);
      try {
        const res = await hotelApi.getPromotions();
        setPromotions(Array.isArray(res) ? res : []);
      } catch (e) {
        console.warn('Promotions load fallback:', e);
      } finally {
        setLoading(false);
      }
    }
    loadPromos();
  }, []);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  // Live calculation
  const calculatedDiscount = calculator.discountType === 'PERCENTAGE'
    ? Math.round((calculator.baseTariff * calculator.discountValue) / 100)
    : Number(calculator.discountValue);
  const effectiveRate = Math.max(0, calculator.baseTariff - calculatedDiscount);
  const isFloorRateBlocked = effectiveRate < calculator.floorRate;

  const handleCreatePromo = async (e) => {
    e.preventDefault();
    if (isFloorRateBlocked) {
      showToast(`Blocked! Effective rate ₹${effectiveRate} drops below minimum floor rate ₹${calculator.floorRate}.`);
      return;
    }

    const created = {
      id: `p-${Date.now()}`,
      ...newPromo,
      status: 'ACTIVE'
    };

    setPromotions(prev => [created, ...prev]);
    showToast(`Promotion ${newPromo.code} created and live on User Booking App!`);
    hotelRealtimeBus.emit(HOTEL_EVENTS.RESTRICTION_CHANGED, { action: 'PROMOTION_CREATED', code: newPromo.code });
  };

  const handleDeletePromo = (id) => {
    setPromotions(prev => prev.filter(p => p.id !== id));
    showToast('Promotion removed from live app checkout.');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <HotelNavHeader />

      <main className="flex-1 p-4 md:p-6 max-w-7xl mx-auto w-full space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-slate-200 shadow-sm">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-teal-50 text-teal-700">
                Module 9: Offers & Growth
              </span>
              <span className="text-xs font-semibold text-slate-400">• Dynamic Pricing & Deals Engine</span>
            </div>
            <h1 className="text-xl md:text-2xl font-black text-slate-900 mt-1">Offers, Deals & Promo Codes</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Target last-minute bookers, early-birds, long-stays and manage stackable promo vouchers.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs font-bold text-slate-600 bg-slate-50 px-3 py-2 rounded-2xl border border-slate-200">
            <Lock className="w-4 h-4 text-amber-600" />
            <span>Floor Rate Guardrail: Active (Enforces Minimum ₹2,400)</span>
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
            { id: 'deals', label: '1. Flash & Last-Minute Deals', icon: Clock },
            { id: 'campaigns', label: '2. Early-Bird & Long-Stay', icon: Sparkles },
            { id: 'coupons', label: '3. Promo Vouchers & Codes', icon: Tag },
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

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Active Promotions List */}
          <div className="lg:col-span-2 space-y-4">
            <h3 className="font-bold text-sm text-slate-900 flex items-center justify-between">
              <span>Active Marketplace Promotions ({promotions.length})</span>
              <span className="text-[11px] text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full font-bold">
                Synced to App Checkout
              </span>
            </h3>

            <div className="space-y-3">
              {promotions.map((p) => (
                <div
                  key={p.id}
                  className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center font-black text-sm shrink-0">
                      {p.discountType === 'PERCENTAGE' ? `${p.discountValue}%` : `₹${p.discountValue}`}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-black text-xs text-slate-900">{p.code}</span>
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 uppercase">
                          {p.offerType || 'PROMO'}
                        </span>
                        {p.isStackable ? (
                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                            Stackable
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded">
                            Exclusive
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-semibold text-slate-700 mt-0.5">{p.name}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Min Booking ₹{p.minBookingValue} • Valid till {p.validTo}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleDeletePromo(p.id)}
                      className="p-2 text-slate-400 hover:text-rose-600 rounded-lg transition-colors"
                      title="Deactivate Offer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Create Promotion & Live Floor-Rate Guardrail Calculator */}
          <div className="space-y-4">
            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-teal-600" />
                <span>Create New Offer</span>
              </h3>

              <form onSubmit={handleCreatePromo} className="space-y-3 text-xs">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Offer Title</label>
                  <input
                    type="text"
                    value={newPromo.name}
                    onChange={(e) => setNewPromo({ ...newPromo, name: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 focus:outline-teal-600"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Coupon Code</label>
                    <input
                      type="text"
                      value={newPromo.code}
                      onChange={(e) => setNewPromo({ ...newPromo, code: e.target.value.toUpperCase() })}
                      className="w-full p-2.5 rounded-xl border border-slate-200 uppercase font-black focus:outline-teal-600"
                      required
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Discount Type</label>
                    <select
                      value={newPromo.discountType}
                      onChange={(e) => {
                        setNewPromo({ ...newPromo, discountType: e.target.value });
                        setCalculator({ ...calculator, discountType: e.target.value });
                      }}
                      className="w-full p-2.5 rounded-xl border border-slate-200 bg-white font-semibold focus:outline-teal-600"
                    >
                      <option value="PERCENTAGE">Percentage (%)</option>
                      <option value="FLAT">Flat Rupee (₹)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Discount Value</label>
                    <input
                      type="number"
                      value={newPromo.discountValue}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setNewPromo({ ...newPromo, discountValue: val });
                        setCalculator({ ...calculator, discountValue: val });
                      }}
                      className="w-full p-2.5 rounded-xl border border-slate-200 font-bold focus:outline-teal-600"
                      required
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Min Booking (₹)</label>
                    <input
                      type="number"
                      value={newPromo.minBookingValue}
                      onChange={(e) => setNewPromo({ ...newPromo, minBookingValue: Number(e.target.value) })}
                      className="w-full p-2.5 rounded-xl border border-slate-200 focus:outline-teal-600"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="isStackable"
                    checked={newPromo.isStackable}
                    onChange={(e) => setNewPromo({ ...newPromo, isStackable: e.target.checked })}
                    className="rounded text-teal-600 focus:ring-teal-500 h-4 w-4"
                  />
                  <label htmlFor="isStackable" className="font-semibold text-slate-700">
                    Stackable with other promo codes
                  </label>
                </div>

                {/* Live Effective-Rate Floor Guard Preview */}
                <div className={`p-4 rounded-2xl border transition-colors ${
                  isFloorRateBlocked
                    ? 'bg-rose-50 border-rose-300 text-rose-900'
                    : 'bg-emerald-50 border-emerald-300 text-emerald-900'
                }`}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold">Base Tariff:</span>
                    <span className="font-black">₹{calculator.baseTariff}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs mt-1">
                    <span className="font-bold">Calculated Discount:</span>
                    <span className="font-black text-rose-600">- ₹{calculatedDiscount}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs mt-1 border-t border-slate-200/50 pt-1 font-black">
                    <span>Effective Rate:</span>
                    <span className="text-sm">₹{effectiveRate} / night</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] mt-1 text-slate-500">
                    <span>Room Floor Rate Limit:</span>
                    <span className="font-bold text-slate-700">₹{calculator.floorRate}</span>
                  </div>

                  {isFloorRateBlocked ? (
                    <div className="mt-2.5 flex items-center gap-1.5 text-[11px] font-bold text-rose-700">
                      <ShieldAlert className="w-4 h-4 shrink-0 text-rose-600" />
                      <span>BLOCKED: Rate drops below ₹{calculator.floorRate} floor limit.</span>
                    </div>
                  ) : (
                    <div className="mt-2.5 flex items-center gap-1.5 text-[11px] font-bold text-emerald-700">
                      <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600" />
                      <span>APPROVED: Rate satisfies floor rate compliance.</span>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isFloorRateBlocked}
                  className={`w-full py-2.5 rounded-xl text-xs font-bold shadow flex items-center justify-center gap-1.5 transition-colors ${
                    isFloorRateBlocked
                      ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                      : 'bg-teal-700 hover:bg-teal-800 text-white'
                  }`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Publish Offer to App</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

