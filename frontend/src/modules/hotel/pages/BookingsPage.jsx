import React, { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  BedDouble,
  Search,
  Filter,
  Phone,
  Calendar,
  ReceiptIndianRupee,
  FileText,
  CreditCard,
  CheckCircle2,
  AlertTriangle,
  User,
  Users,
  Printer,
  ChevronRight,
  Plus
} from 'lucide-react';
import HotelNavHeader from '@/modules/hotel/components/HotelNavHeader';
import { hotelApi } from '@/modules/hotel/api/hotelApi';

export default function HotelBookingsListPage() {
  const [bookings, setBookings] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [channelFilter, setChannelFilter] = useState('ALL');
  const [toastMessage, setToastMessage] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadBookings() {
      try {
        const res = await hotelApi.getBookings();
        const list = Array.isArray(res) ? res : (res?.data || []);
        if (list) {
          setBookings(list);
        }
      } catch (err) {
        console.warn('Could not load bookings:', err);
      } finally {
        setLoading(false);
      }
    }
    loadBookings();
  }, []);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      const matchSearch =
        b.guestName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        b.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        b.phone.includes(searchQuery);

      const matchStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'CHECKED_IN' && b.status === 'CHECKED_IN') ||
        (statusFilter === 'CONFIRMED' && (b.status === 'CONFIRMED' || b.status === 'EXPECTED_ARRIVAL')) ||
        (statusFilter === 'DUE_OUT' && b.status === 'DUE_OUT') ||
        b.status === statusFilter;

      const matchChannel =
        channelFilter === 'ALL' || b.sourceChannel === channelFilter;

      return matchSearch && matchStatus && matchChannel;
    });
  }, [bookings, searchQuery, statusFilter, channelFilter]);

  const getChannelBadge = (channel) => {
    switch (channel) {
      case 'mmt':
        return <span className="rounded bg-rose-100 text-rose-800 px-2 py-0.5 text-[10px] font-black">MakeMyTrip</span>;
      case 'booking_com':
        return <span className="rounded bg-blue-100 text-blue-800 px-2 py-0.5 text-[10px] font-black">Booking.com</span>;
      case 'website':
        return <span className="rounded bg-indigo-100 text-indigo-800 px-2 py-0.5 text-[10px] font-black">Website Engine</span>;
      case 'corporate':
        return <span className="rounded bg-purple-100 text-purple-800 px-2 py-0.5 text-[10px] font-black">Corporate Desk</span>;
      default:
        return <span className="rounded bg-teal-100 text-teal-800 px-2 py-0.5 text-[10px] font-black">Direct Walk-in</span>;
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

      {/* Top Header */}
      <HotelNavHeader
        title="Hotel Bookings Directory"
        subtitle="Manage master guest reservations, OTA channel bookings, advance deposits, check-in statuses, and guest folios."
        actionSlot={
          <div className="flex items-center gap-2">
            <button
              onClick={() => showToast('Exporting bookings CSV ledger...')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-700 border border-slate-700 transition-colors"
            >
              <FileText className="h-4 w-4 text-slate-400" />
              <span>Export CSV</span>
            </button>
            <Link
              to="/hotel/front-desk"
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-teal-600/20 hover:bg-teal-500 transition-all"
            >
              <Plus className="h-4 w-4" />
              <span>New Reservation</span>
            </Link>
          </div>
        }
      />

      {/* Filter Bar & Quick Metrics */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl bg-white p-4 shadow-sm border border-slate-200">
        <div className="flex flex-wrap items-center gap-2">
          {/* Status Tabs */}
          {[
            { id: 'ALL', label: 'All Bookings' },
            { id: 'CHECKED_IN', label: 'In-House (Checked-In)' },
            { id: 'CONFIRMED', label: 'Expected / Confirmed' },
            { id: 'DUE_OUT', label: 'Due Out' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-black transition-all ${
                statusFilter === tab.id
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search & Channel dropdown */}
        <div className="flex items-center gap-3">
          <select
            value={channelFilter}
            onChange={(e) => setChannelFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-800 focus:border-teal-600 focus:outline-none"
          >
            <option value="ALL">All Channels</option>
            <option value="direct">Direct Walk-in</option>
            <option value="mmt">MakeMyTrip</option>
            <option value="booking_com">Booking.com</option>
            <option value="website">Website Direct</option>
            <option value="corporate">Corporate Desk</option>
          </select>

          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search name, HTL ref, phone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-56 rounded-xl border border-slate-200 pl-9 pr-3 py-1.5 text-xs font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Bookings Master Data Table */}
      <div className="rounded-2xl bg-white shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-[11px] font-black uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <th className="py-3 px-4">Booking Ref</th>
                <th className="py-3 px-4">Primary Guest</th>
                <th className="py-3 px-4">Room & Category</th>
                <th className="py-3 px-4">Stay Dates</th>
                <th className="py-3 px-4">Channel</th>
                <th className="py-3 px-4">Total Amount</th>
                <th className="py-3 px-4">Folio Balance</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs font-semibold text-slate-700">
              {filteredBookings.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50 transition-colors">
                  {/* Ref */}
                  <td className="py-3 px-4 font-mono font-black text-slate-900">
                    <Link
                      to={`/hotel/bookings/${b.id}`}
                      className="text-teal-700 hover:underline flex items-center gap-1"
                    >
                      {b.id}
                    </Link>
                  </td>

                  {/* Guest */}
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-slate-900">{b.guestName}</span>
                      {b.vipStatus && (
                        <span className="rounded bg-amber-100 text-amber-800 px-1.5 py-0.2 text-[9px] font-black">
                          {b.vipStatus}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                      <Phone className="h-3 w-3" /> {b.phone}
                    </div>
                  </td>

                  {/* Room */}
                  <td className="py-3 px-4">
                    <div className="font-extrabold text-slate-900">Room #{b.roomNumber}</div>
                    <div className="text-[10px] text-slate-500 font-bold">{b.roomType}</div>
                  </td>

                  {/* Stay Dates */}
                  <td className="py-3 px-4">
                    <div className="font-bold text-slate-800">
                      {b.checkInDate} → {b.checkOutDate}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {b.nights} Nights ({b.adults} Adults)
                    </div>
                  </td>

                  {/* Channel */}
                  <td className="py-3 px-4">{getChannelBadge(b.sourceChannel)}</td>

                  {/* Amount */}
                  <td className="py-3 px-4 font-bold text-slate-900">
                    ₹{b.totalAmount.toLocaleString('en-IN')}
                  </td>

                  {/* Balance */}
                  <td className="py-3 px-4 font-black">
                    {b.balanceDue > 0 ? (
                      <span className="text-rose-600">₹{b.balanceDue.toLocaleString('en-IN')}</span>
                    ) : (
                      <span className="text-emerald-600">Settled (₹0)</span>
                    )}
                  </td>

                  {/* Status */}
                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-black ${
                        b.status === 'CHECKED_IN'
                          ? 'bg-teal-100 text-teal-800'
                          : b.status === 'EXPECTED_ARRIVAL' || b.status === 'CONFIRMED'
                          ? 'bg-blue-100 text-blue-800'
                          : b.status === 'DUE_OUT'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {b.status}
                    </span>
                  </td>

                  {/* Actions */}
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <Link
                        to={`/hotel/bookings/${b.id}`}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        title="View Full Booking Dossier"
                      >
                        <FileText className="h-3.5 w-3.5" />
                      </Link>
                      <Link
                        to={`/hotel/bookings/${b.id}/folio`}
                        className="rounded-lg bg-teal-600 p-1.5 text-white hover:bg-teal-500 shadow-xs"
                        title="Open Folio Settlement"
                      >
                        <ReceiptIndianRupee className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
