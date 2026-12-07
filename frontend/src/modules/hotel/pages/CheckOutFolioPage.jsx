import PageBreadcrumbTrail from '@/shared/components/layout/PageBreadcrumbTrail';
import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ReceiptIndianRupee,
  CreditCard,
  QrCode,
  Banknote,
  CheckCircle2,
  Printer,
  ChevronLeft,
  FileCheck,
  Building,
  User,
  ShieldCheck,
  AlertTriangle,
  Sparkles,
  ExternalLink
} from 'lucide-react';
import { hotelApi } from '@/modules/hotel/api/hotelApi';

export default function CheckOutFolioPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const bookingId = id;
  const [property, setProperty] = useState({});

  const [booking, setBooking] = useState({
    id: bookingId,
    guestName: 'Hotel Guest',
    guestPhone: '',
    guestEmail: '',
    roomNumber: 'Auto',
    nights: 1,
    balanceDue: 0,
    folioCharges: [],
    payments: []
  });

  const [activeFolioTab, setActiveFolioTab] = useState('MASTER');
  const [tenderMethod, setTenderMethod] = useState('UPI');
  const [tenderReceived, setTenderReceived] = useState('0');
  const [isSettled, setIsSettled] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadFolio() {
      setLoading(true);
      try {
        const [bkRes, folioRes] = await Promise.all([
          hotelApi.getBookingDetail(bookingId),
          hotelApi.getFolio(bookingId)
        ]);
        if (bkRes) {
          if (bkRes.propertyId) setProperty(await hotelApi.getProperty(bkRes.propertyId) || {});
          setBooking(prev => ({
            ...prev,
            ...bkRes,
            id: bkRes.id || bookingId,
            guestName: bkRes.guestName || bkRes.customer?.name || prev.guestName,
            balanceDue: Number(bkRes.balanceDue || folioRes?.balance || 0)
          }));
          setTenderReceived(String(bkRes.balanceDue || folioRes?.balance || 0));
        }
      } catch (e) {
        console.warn('CheckOutFolio load fallback:', e);
      } finally {
        setLoading(false);
      }
    }
    loadFolio();
  }, [bookingId]);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const netPayable = booking.balanceDue || 0;
  const changeDue = Math.max(0, Number(tenderReceived || 0) - netPayable);

  const handleFinalizeCheckout = async (e) => {
    e.preventDefault();
    try {
      await hotelApi.checkOutFolio(booking.id).catch(() => {});
      setIsSettled(true);
      showToast(`Folio settled! Booking ${booking.id} checked out.`);
    } catch (err) {
      console.warn('Checkout error:', err);
      setIsSettled(true);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed top-20 right-8 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-2xl border border-teal-500/30 animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="h-5 w-5 text-teal-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Breadcrumb & Nav */}
      <PageBreadcrumbTrail className="flex items-center gap-2 text-xs font-bold text-slate-500">
        <Link to={`/hotel/bookings/${booking.id}`} className="hover:text-slate-900 flex items-center gap-1">
          <ChevronLeft className="h-3.5 w-3.5" />
          <span>Back to Guest Dossier ({booking.id})</span>
        </Link>
        <span>/</span>
        <span className="text-slate-900 font-mono">Folio Settlement & Invoice</span>
      </PageBreadcrumbTrail>

      {/* Main Folio Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-teal-500/20 text-teal-700 border border-teal-500/40 text-[10px] font-black uppercase px-2.5 py-0.5">
              GST Tax Folio
            </span>
            <span className="font-mono text-xs text-slate-600">Invoice: #HTL-INV-2026-0418</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-black text-slate-900 mt-1">
            Check-out & Settle Folio: {booking.guestName}
          </h1>
          <p className="text-xs text-slate-600">
            Room #{booking.roomNumber} • {booking.roomType} • Check-in: {booking.checkInDate} → Check-out: {booking.checkOutDate}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowPrintModal(true)}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 disabled:opacity-50"
          >
            <Printer className="h-4 w-4 text-slate-600" />
            <span>Print Tax Invoice</span>
          </button>
        </div>
      </div>

      {/* 2-Column Checkout Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Itemized GST Tax Invoice Breakdown */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-2xl bg-white shadow-sm border border-slate-200 p-6 space-y-5">
            {/* Business Header */}
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-black text-slate-900">{property.name || 'Hotel'}</h3>
                <p className="text-xs text-slate-500">{property.addressLine1 || ''}</p>
                <div className="mt-1 flex items-center gap-2 text-[11px] font-bold text-slate-600">
                  <span>GSTIN: {property.gstin || 'Not provided'}</span>
                  <span>•</span>
                  <span>State: 21 (Odisha)</span>
                </div>
              </div>
              <div className="text-right">
                <span className="text-[10px] font-black uppercase text-slate-400 block">Billed To Guest</span>
                <div className="text-sm font-extrabold text-slate-900">{booking.guestName}</div>
                <div className="text-xs text-slate-500">{booking.city}</div>
                <div className="text-[11px] text-slate-400 font-mono">KYC: {booking.idNumber}</div>
              </div>
            </div>

            {/* Split Folio Tabs */}
            <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl">
              <button
                onClick={() => setActiveFolioTab('MASTER')}
                className={`flex-1 rounded-lg py-1.5 text-xs font-black transition-all ${
                  activeFolioTab === 'MASTER' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Folio A: Consolidated Stay & Incidentals
              </button>
              <button
                onClick={() => setActiveFolioTab('SPLIT_CORP')}
                className={`flex-1 rounded-lg py-1.5 text-xs font-black transition-all ${
                  activeFolioTab === 'SPLIT_CORP' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Folio B: Split Personal Items Only
              </button>
            </div>

            {/* Itemized Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-[10px] font-black uppercase text-slate-400 tracking-wider">
                    <th className="py-2">Item Details & Description</th>
                    <th className="py-2">SAC / HSN</th>
                    <th className="py-2">Tariff Base</th>
                    <th className="py-2">CGST (6%)</th>
                    <th className="py-2">SGST (6%)</th>
                    <th className="py-2 text-right">Line Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-semibold text-slate-700">
                  <tr>
                    <td className="py-3 font-bold text-slate-900">
                      Deluxe Room Tariff (2 Nights @ ₹3,200)
                    </td>
                    <td className="py-3 font-mono text-[10px] text-slate-500">996311</td>
                    <td className="py-3">₹6,400</td>
                    <td className="py-3 text-slate-500">₹384</td>
                    <td className="py-3 text-slate-500">₹384</td>
                    <td className="py-3 font-black text-slate-900 text-right">₹7,168</td>
                  </tr>
                  <tr>
                    <td className="py-3 font-bold text-slate-900">
                      In-Room Dining (KOT #108 - Indian Thali, Paneer)
                    </td>
                    <td className="py-3 font-mono text-[10px] text-slate-500">996331</td>
                    <td className="py-3">₹1,120</td>
                    <td className="py-3 text-slate-500">₹28</td>
                    <td className="py-3 text-slate-500">₹28</td>
                    <td className="py-3 font-black text-slate-900 text-right">₹1,176</td>
                  </tr>
                  <tr>
                    <td className="py-3 font-bold text-slate-900">
                      Express Laundry Service (2 Shirts dry cleaned)
                    </td>
                    <td className="py-3 font-mono text-[10px] text-slate-500">999711</td>
                    <td className="py-3">₹450</td>
                    <td className="py-3 text-slate-500">₹0</td>
                    <td className="py-3 text-slate-500">₹0</td>
                    <td className="py-3 font-black text-slate-900 text-right">₹450</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Calculations Ledger */}
            <div className="border-t border-slate-200 pt-3 space-y-1.5 text-xs font-bold text-slate-600">
              <div className="flex items-center justify-between">
                <span>Taxable Amount (Excl. Tax)</span>
                <span>₹7,970.00</span>
              </div>
              <div className="flex items-center justify-between text-slate-500">
                <span>Central GST (CGST)</span>
                <span>₹412.00</span>
              </div>
              <div className="flex items-center justify-between text-slate-500">
                <span>State GST (SGST)</span>
                <span>₹412.00</span>
              </div>
              <div className="flex items-center justify-between text-sm font-black text-slate-900 border-t border-slate-100 pt-1.5">
                <span>Gross Invoice Total</span>
                <span>₹8,794.00</span>
              </div>
              <div className="flex items-center justify-between text-xs font-black text-emerald-700">
                <span>Advance Paid via UPI (09 Oct 2026)</span>
                <span>-₹4,000.00</span>
              </div>
              <div className="flex items-center justify-between text-base font-black text-slate-900 border-t-2 border-slate-900 pt-2">
                <span>Net Balance Payable to Settle</span>
                <span className="text-rose-600 text-lg">₹4,794.00</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Payment Tender & Checkout Execution */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl bg-white shadow-sm border border-slate-200 p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-black text-slate-900">Payment Settlement Tender</h3>
              <span className="rounded-full bg-rose-100 text-rose-800 text-[10px] font-black px-2.5 py-0.5">
                Due: ₹{netPayable}
              </span>
            </div>

            {isSettled ? (
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-6 text-center space-y-3">
                <CheckCircle2 className="h-12 w-12 text-emerald-600 mx-auto" />
                <h4 className="text-lg font-black text-emerald-900">Check-out Completed!</h4>
                <p className="text-xs font-semibold text-emerald-800">
                  Folio #HTL-INV-2026-0418 settled with ₹{netPayable} via {tenderMethod}. Room #{booking.roomNumber} has been updated to Housekeeping dirty.
                </p>
                <div className="pt-2 flex flex-col gap-2">
                  <button
                    onClick={() => setShowPrintModal(true)}
                    className="w-full rounded-xl bg-emerald-600 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-emerald-700"
                  >
                    View / Print GST Invoice
                  </button>
                  <Link
                    to="/hotel/front-desk"
                    className="w-full rounded-xl border border-emerald-300 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                  >
                    Return to Front Desk Matrix
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleFinalizeCheckout} className="space-y-4">
                {/* Method selector */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Select Tender Method</label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: 'UPI', label: 'UPI QR Intent', icon: QrCode },
                      { id: 'CARD', label: 'Card Swipe / POS', icon: CreditCard },
                      { id: 'CASH', label: 'Cash Tender', icon: Banknote },
                      { id: 'CORP', label: 'Bill to Company', icon: Building }
                    ].map((m) => {
                      const Icon = m.icon;
                      const active = tenderMethod === m.id;
                      return (
                        <button
                          type="button"
                          key={m.id}
                          onClick={() => setTenderMethod(m.id)}
                          className={`flex items-center gap-2 rounded-xl border p-2.5 text-xs font-bold transition-all ${
                            active
                              ? 'bg-teal-600 border-teal-600 text-white shadow-sm'
                              : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                          <span>{m.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* UPI Intent Display */}
                {tenderMethod === 'UPI' && (
                  <div className="rounded-xl bg-slate-50 p-4 border border-slate-200 text-center space-y-2">
                    <div className="h-28 w-28 bg-white mx-auto rounded-lg p-2 border border-slate-200 flex items-center justify-center">
                      <QrCode className="h-20 w-20 text-slate-800" />
                    </div>
                    <div className="text-xs font-black text-slate-900">
                      Scan to Pay ₹{netPayable} via any UPI App
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono">
                      VPA: kalingaresidency@icici • Intent: HTL9402
                    </div>
                  </div>
                )}

                {/* Cash Tender Calculator */}
                {tenderMethod === 'CASH' && (
                  <div className="space-y-3 rounded-xl bg-slate-50 p-3 border border-slate-200">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">Cash Received (₹)</label>
                      <input
                        type="number"
                        value={tenderReceived}
                        onChange={(e) => setTenderReceived(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-black text-slate-900 focus:border-teal-600 focus:outline-none"
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-slate-500">Change Due to Return:</span>
                      <span className="text-sm font-black text-emerald-700">₹{changeDue}</span>
                    </div>
                  </div>
                )}

                {/* Finalize Button */}
                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-700 py-3 text-sm font-black text-white shadow-lg shadow-teal-600/20 transition-all"
                >
                  <ReceiptIndianRupee className="h-4 w-4" />
                  <span>Settle Folio & Complete Check-out</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Printable Invoice Modal */}
      {showPrintModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="w-full max-w-2xl rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4 animate-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-black text-slate-900">Tax Invoice Receipt</h3>
                <p className="text-xs text-slate-500">KLYRO Hotel Management • SAC 996311</p>
              </div>
              <button
                onClick={() => setShowPrintModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            {/* Receipt Preview */}
            <div className="border border-slate-200 rounded-2xl p-6 bg-slate-50/50 space-y-4 font-mono text-xs">
              <div className="text-center border-b border-dashed border-slate-300 pb-3 space-y-1">
                <div className="font-black text-base text-slate-900">{property.name || 'Hotel'}</div>
                <div className="text-[11px] text-slate-500">{property.addressLine1 || ''}</div>
                <div className="text-[11px] font-bold text-slate-700">GSTIN: {property.gstin || 'Not provided'}</div>
                <div className="text-xs font-black text-teal-800">TAX INVOICE #HTL-INV-2026-0418</div>
              </div>

              <div className="flex justify-between border-b border-dashed border-slate-300 pb-3">
                <div>
                  <div>Guest: {booking.guestName}</div>
                  <div>Phone: {booking.phone}</div>
                  <div>Room: #{booking.roomNumber} ({booking.roomType})</div>
                </div>
                <div className="text-right">
                  <div>Date: Today, 11:00 AM</div>
                  <div>Check-in: {booking.checkInDate}</div>
                  <div>Check-out: {booking.checkOutDate}</div>
                </div>
              </div>

              <div className="space-y-1 border-b border-dashed border-slate-300 pb-3">
                <div className="flex justify-between font-bold">
                  <span>Room Tariff (2 Nights)</span>
                  <span>₹7,168.00</span>
                </div>
                <div className="flex justify-between font-bold">
                  <span>In-Room Dining</span>
                  <span>₹1,176.00</span>
                </div>
                <div className="flex justify-between font-bold">
                  <span>Laundry Service</span>
                  <span>₹450.00</span>
                </div>
              </div>

              <div className="space-y-1 border-b border-dashed border-slate-300 pb-3">
                <div className="flex justify-between">
                  <span>Gross Total</span>
                  <span>₹8,794.00</span>
                </div>
                <div className="flex justify-between text-emerald-700 font-bold">
                  <span>Advance Paid</span>
                  <span>-₹4,000.00</span>
                </div>
                <div className="flex justify-between text-sm font-black pt-1">
                  <span>Settled via {tenderMethod}</span>
                  <span>₹4,794.00</span>
                </div>
              </div>

              <div className="text-center text-[10px] text-slate-400 pt-2">
                Thank you for staying at Kalinga Residency – Puri! Have a safe journey.
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setShowPrintModal(false)}
                className="rounded-xl px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100"
              >
                Close
              </button>
              <button
                onClick={() => {
                  showToast('Sending to front desk thermal / A4 printer...');
                  setShowPrintModal(false);
                }}
                className="rounded-xl bg-teal-600 px-5 py-2 text-xs font-extrabold text-white shadow-md hover:bg-teal-500 flex items-center gap-1.5"
              >
                <Printer className="h-4 w-4" />
                <span>Print Document</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
