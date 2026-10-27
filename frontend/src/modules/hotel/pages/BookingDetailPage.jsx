import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  BedDouble,
  User,
  Users,
  Phone,
  Mail,
  MapPin,
  ShieldCheck,
  Calendar,
  Clock,
  ReceiptIndianRupee,
  CreditCard,
  Printer,
  Share2,
  ChevronLeft,
  CheckCircle2,
  AlertTriangle,
  Plus,
  X,
  FileText
} from 'lucide-react';
import HotelNavHeader from '@/modules/hotel/components/HotelNavHeader';
import { hotelApi } from '@/modules/hotel/api/hotelApi';

export default function BookingDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const bookingId = id || 'HTL-9402';

  const [booking, setBooking] = useState({
    id: bookingId,
    guestName: 'Hotel Guest',
    guestPhone: '+91 98000 00000',
    guestEmail: 'guest@example.com',
    roomNumber: 'Auto',
    nights: 1,
    balanceDue: 0,
    checkInDate: 'Today',
    checkOutDate: 'Tomorrow',
    status: 'CONFIRMED',
    folioCharges: [],
    payments: []
  });

  const [charges, setCharges] = useState([]);
  const [payments, setPayments] = useState([]);
  const [isAddChargeOpen, setIsAddChargeOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadBooking() {
      setLoading(true);
      try {
        const res = await hotelApi.getBookingDetail(bookingId);
        if (res) {
          setBooking(prev => ({
            ...prev,
            ...res,
            id: res.id || bookingId,
            guestName: res.guestName || res.customer?.name || prev.guestName,
            status: res.status || prev.status
          }));
          if (res.folioCharges) setCharges(res.folioCharges);
          if (res.payments) setPayments(res.payments);
        }
      } catch (e) {
        console.warn('Booking detail fallback:', e);
      } finally {
        setLoading(false);
      }
    }
    loadBooking();
  }, [bookingId]);

  // New charge form state
  const [newCharge, setNewCharge] = useState({
    desc: 'Airport Taxi Transfer (Innova Crysta)',
    amount: '1200',
    gst: '60',
    code: 'SAC 996412'
  });

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleAddCharge = (e) => {
    e.preventDefault();
    const chargeItem = {
      id: `fc_${Date.now()}`,
      date: 'Today, Just now',
      desc: newCharge.desc,
      code: newCharge.code,
      amount: Number(newCharge.amount),
      gst: Number(newCharge.gst),
      total: Number(newCharge.amount) + Number(newCharge.gst)
    };
    setCharges([...charges, chargeItem]);
    showToast(`Added charge: ₹${chargeItem.total} to folio.`);
    setIsAddChargeOpen(false);
  };

  const totalCharges = charges.reduce((acc, c) => acc + (c.total || c.amount), 0);
  const totalPaid = payments.reduce((acc, p) => acc + p.amount, 0);
  const netBalance = Math.max(0, totalCharges - totalPaid);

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
      <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
        <Link to="/hotel/bookings" className="hover:text-slate-900 flex items-center gap-1">
          <ChevronLeft className="h-3.5 w-3.5" />
          <span>Back to Bookings</span>
        </Link>
        <span>/</span>
        <span className="text-slate-900 font-mono">{booking.id}</span>
      </div>

      {/* Booking Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-3xl bg-slate-900 p-6 text-white shadow-xl">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="font-mono text-sm font-black text-teal-400">{booking.id}</span>
            <span className="rounded-full bg-teal-500/20 text-teal-300 border border-teal-500/40 text-[10px] font-black uppercase px-2.5 py-0.5">
              {booking.status}
            </span>
            {booking.vipStatus && (
              <span className="rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-black uppercase px-2 py-0.5">
                {booking.vipStatus}
              </span>
            )}
          </div>
          <h1 className="text-2xl md:text-3xl font-black text-white">{booking.guestName}</h1>
          <p className="text-xs text-slate-400">
            Assigned Room #{booking.roomNumber} • {booking.roomType} • {booking.nights} Nights
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => showToast('Printing GRC / Form C Guest Registration Card...')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-700 border border-slate-700 transition-colors"
          >
            <Printer className="h-4 w-4 text-slate-400" />
            <span>Print GRC Form</span>
          </button>
          <button
            onClick={() => showToast('Dispatched WhatsApp reservation confirmation & folio link.')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-700 border border-slate-700 transition-colors"
          >
            <Share2 className="h-4 w-4 text-emerald-400" />
            <span>WhatsApp Slip</span>
          </button>
          <Link
            to={`/hotel/bookings/${booking.id}/folio`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-extrabold text-white shadow-lg shadow-teal-600/20 hover:bg-teal-500 transition-all"
          >
            <ReceiptIndianRupee className="h-4 w-4" />
            <span>Checkout Folio Settlement</span>
          </Link>
        </div>
      </div>

      {/* 2-Column Layout: Left Guest KYC & Stay, Right Folio Ledger */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Col: KYC & Stay Details */}
        <div className="lg:col-span-5 space-y-5">
          {/* KYC Card */}
          <div className="rounded-2xl bg-white p-5 shadow-sm border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-teal-600" />
                <span>Guest KYC & Identity Verification</span>
              </h3>
              <span className="rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black px-2 py-0.5">
                Verified
              </span>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-bold">Document Type:</span>
                <span className="font-extrabold text-slate-900">{booking.idType || 'Aadhaar Card'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-bold">Document Number:</span>
                <span className="font-mono font-bold text-slate-900">{booking.idNumber || 'XXXX-XXXX-4819'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-bold">Contact Phone:</span>
                <span className="font-bold text-slate-900 flex items-center gap-1">
                  <Phone className="h-3 w-3 text-slate-400" /> {booking.phone}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-bold">Email Address:</span>
                <span className="font-bold text-slate-900">{booking.email}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-bold">Permanent City:</span>
                <span className="font-bold text-slate-900 flex items-center gap-1">
                  <MapPin className="h-3 w-3 text-slate-400" /> {booking.city}
                </span>
              </div>
            </div>
          </div>

          {/* Stay Details Card */}
          <div className="rounded-2xl bg-white p-5 shadow-sm border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <Calendar className="h-4 w-4 text-teal-600" />
                <span>Stay & Room Configuration</span>
              </h3>
              <span className="rounded bg-slate-100 text-slate-700 text-[10px] font-mono px-2 py-0.5 font-bold">
                Room #{booking.roomNumber}
              </span>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-bold">Check-in:</span>
                <span className="font-bold text-slate-900">{booking.checkInDate} (14:00 PM)</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-bold">Check-out:</span>
                <span className="font-bold text-slate-900">{booking.checkOutDate} (11:00 AM)</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-bold">Length of Stay:</span>
                <span className="font-extrabold text-teal-800">{booking.nights} Nights</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-bold">Guests Occupancy:</span>
                <span className="font-bold text-slate-900">{booking.adults} Adults, {booking.children || 0} Children</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-bold">Meal Plan:</span>
                <span className="font-extrabold text-slate-900">{booking.mealPlan}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-bold">Channel Origin:</span>
                <span className="font-extrabold text-slate-900">{booking.source}</span>
              </div>
            </div>

            {booking.notes && (
              <div className="mt-3 rounded-xl bg-amber-50 p-3 text-xs font-semibold text-amber-800 border border-amber-200">
                <strong>Special Request:</strong> {booking.notes}
              </div>
            )}
          </div>
        </div>

        {/* Right Col: Live Folio Ledger */}
        <div className="lg:col-span-7 space-y-5">
          <div className="rounded-2xl bg-white shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-slate-900">Live Guest Folio Ledger</h3>
                <p className="text-xs font-bold text-slate-500">Itemized billing lines, taxes, payments, and running balance</p>
              </div>
              <button
                onClick={() => setIsAddChargeOpen(true)}
                className="flex items-center gap-1.5 rounded-xl bg-teal-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-teal-500 transition-all"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Charge</span>
              </button>
            </div>

            {/* Charges Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-[11px] font-black uppercase tracking-wider text-slate-500 border-b border-slate-200">
                    <th className="py-2.5 px-4">Date</th>
                    <th className="py-2.5 px-4">Description</th>
                    <th className="py-2.5 px-4">SAC Code</th>
                    <th className="py-2.5 px-4">Amount</th>
                    <th className="py-2.5 px-4">GST</th>
                    <th className="py-2.5 px-4 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs font-semibold text-slate-700">
                  {charges.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <td className="py-2.5 px-4 text-slate-500">{c.date}</td>
                      <td className="py-2.5 px-4 font-bold text-slate-900">{c.desc}</td>
                      <td className="py-2.5 px-4 font-mono text-[11px] text-slate-400">{c.code}</td>
                      <td className="py-2.5 px-4">₹{c.amount.toLocaleString('en-IN')}</td>
                      <td className="py-2.5 px-4 text-slate-500">₹{c.gst || 0}</td>
                      <td className="py-2.5 px-4 font-extrabold text-slate-900 text-right">
                        ₹{(c.total || c.amount).toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Payments Subledger */}
            <div className="border-t border-slate-200 p-4 bg-slate-50 space-y-2">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-500">
                Advance Deposits & Payments Received
              </h4>
              {payments.map((p) => (
                <div key={p.id} className="flex items-center justify-between text-xs font-bold text-emerald-800 bg-emerald-50/60 p-2.5 rounded-xl border border-emerald-100">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    <span>{p.method} • Ref: {p.ref} ({p.date})</span>
                  </div>
                  <span className="font-black">-₹{p.amount.toLocaleString('en-IN')}</span>
                </div>
              ))}
            </div>

            {/* Folio Summary Totals */}
            <div className="p-4 border-t border-slate-200 bg-white space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-600">
                <span>Total Folio Incurred (incl. GST)</span>
                <span>₹{totalCharges.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex items-center justify-between text-xs font-bold text-emerald-700">
                <span>Total Advances Collected</span>
                <span>-₹{totalPaid.toLocaleString('en-IN')}</span>
              </div>
              <div className="border-t border-slate-200 pt-2 flex items-center justify-between text-base font-black text-slate-900">
                <span>Net Outstanding Balance Payable</span>
                <span className={netBalance > 0 ? 'text-rose-600' : 'text-emerald-600'}>
                  ₹{netBalance.toLocaleString('en-IN')}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Add Charge Modal */}
      {isAddChargeOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-xl font-black text-slate-900">Add Incidental Charge</h3>
                <p className="text-xs font-bold text-slate-500">Post item to Room #{booking.roomNumber} folio</p>
              </div>
              <button
                onClick={() => setIsAddChargeOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddCharge} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Description *</label>
                <input
                  type="text"
                  required
                  value={newCharge.desc}
                  onChange={(e) => setNewCharge({ ...newCharge, desc: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Amount (₹) *</label>
                  <input
                    type="number"
                    required
                    value={newCharge.amount}
                    onChange={(e) => setNewCharge({ ...newCharge, amount: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">GST (₹)</label>
                  <input
                    type="number"
                    value={newCharge.gst}
                    onChange={(e) => setNewCharge({ ...newCharge, gst: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">GST SAC Code</label>
                <input
                  type="text"
                  value={newCharge.code}
                  onChange={(e) => setNewCharge({ ...newCharge, code: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddChargeOpen(false)}
                  className="rounded-xl px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-teal-600 px-5 py-2 text-xs font-extrabold text-white shadow-lg shadow-teal-600/20 hover:bg-teal-500 transition-all"
                >
                  Add Charge
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
