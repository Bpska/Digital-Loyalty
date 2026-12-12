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
  Plus,
  ArrowRight,
  ShieldCheck,
  RotateCcw,
  Sparkles,
  ExternalLink,
  X
} from 'lucide-react';
import HotelNavHeader from '@/modules/hotel/components/HotelNavHeader';
import HotelQuickActionDrawer from '../components/HotelQuickActionDrawer';
import { hotelApi } from '@/modules/hotel/api/hotelApi';

export default function HotelBookingsListPage() {
  const [bookings, setBookings] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [channelFilter, setChannelFilter] = useState('ALL');
  const [toastMessage, setToastMessage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [newBookingAlert, setNewBookingAlert] = useState(null);

  // Quick Action Drawer
  const [drawerBooking, setDrawerBooking] = useState(null);
  const [drawerTab, setDrawerTab] = useState('grc');

  useEffect(() => {
    let knownIds = new Set();
    let initialized = false;

    const formatBooking = (b) => {
      const firstRoom = b.rooms?.[0];
      const assignedRoomNumber =
        firstRoom?.assignment?.room?.number ||
        b.roomNumber ||
        b.room?.number ||
        'Unassigned';
      const roomTypeName =
        firstRoom?.assignment?.room?.roomType?.name ||
        b.roomType?.name ||
        b.roomType ||
        'Unspecified';
      const adults = firstRoom?.adults ?? b.adults ?? 0;

      return {
        id: b.bookingNumber || b.id || 'BK-HTL',
        actualBookingId: b.id,
        guestName: b.guestName || b.customer?.name || 'Hotel Guest',
        phone: b.guestPhone || b.phone || b.customer?.phone || '',
        email: b.guestEmail || b.email || b.customer?.email || '',
        roomNumber: assignedRoomNumber,
        roomType: roomTypeName,
        nights: Number(b.nightsCount ?? b.nights ?? 0),
        adults: Number(adults),
        checkInDate: b.checkIn ? String(b.checkIn).slice(0, 10) : (b.checkInDate ? String(b.checkInDate).slice(0, 10) : ''),
        checkOutDate: b.checkOut ? String(b.checkOut).slice(0, 10) : (b.checkOutDate ? String(b.checkOutDate).slice(0, 10) : ''),
        grandTotal: Number(b.grandTotal || b.roomTotal || b.totalAmount || 0),
        paidAmount: Number(b.paidAmount || b.paidTotal || 0),
        balanceDue: Number(b.balanceAmount || b.balanceDue || 0),
        status: b.status || 'UNKNOWN',
        sourceChannel: b.channel || b.sourceChannel || '',
        vipStatus: b.isVip || b.vip ? 'VIP Gold' : null,
      };
    };

    async function loadBookings(isPoll = false) {
      if (!isPoll) setLoading(true);
      try {
        const res = await hotelApi.getBookings();
        const list = Array.isArray(res) ? res : (res?.data || []);
        const formatted = list.map(formatBooking);
        if (initialized) {
          const newlyAdded = formatted.filter((b) => b.actualBookingId && !knownIds.has(b.actualBookingId));
          if (newlyAdded.length > 0) {
            const latest = newlyAdded[0];
            setNewBookingAlert(
              `New Booking: ${latest.guestName} (${latest.roomType}) • #${latest.id} • ₹${latest.grandTotal.toLocaleString('en-IN')}`
            );
          }
        }
        knownIds = new Set(formatted.map((b) => b.actualBookingId).filter(Boolean));
        initialized = true;
        setBookings(formatted);
      } catch (err) {
        if (err?.statusCode === 401 || err?.status === 401 || err?.code === 'AUTH_TOKEN_INVALID' || err?.code === 'HL-AUTH-002') {
          console.warn('[HotelBookings] Auth token invalid or reconnecting:', err?.message);
        } else if (!isPoll) {
          setError(err?.message || 'Bookings could not be loaded.');
        }
      } finally {
        if (!isPoll) setLoading(false);
      }
    }
    loadBookings(false);
    const interval = setInterval(() => loadBookings(true), 8000);
    return () => clearInterval(interval);
  }, []);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Safe search and filter
  const filteredBookings = useMemo(() => {
    const q = (searchQuery || '').trim().toLowerCase();

    return bookings.filter((b) => {
      const guest = (b.guestName || '').toLowerCase();
      const code = (b.id || '').toLowerCase();
      const ph = String(b.phone || '');
      const room = String(b.roomNumber || '');

      const matchSearch =
        !q ||
        guest.includes(q) ||
        code.includes(q) ||
        ph.includes(q) ||
        room.includes(q);

      const matchStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'CHECKED_IN' && b.status === 'CHECKED_IN') ||
        (statusFilter === 'CONFIRMED' && (b.status === 'CONFIRMED' || b.status === 'EXPECTED_ARRIVAL')) ||
        (statusFilter === 'DUE_OUT' && b.status === 'DUE_OUT') ||
        b.status === statusFilter;

      const normChannel = String(b.sourceChannel || '').toUpperCase();
      const matchChannel =
        channelFilter === 'ALL' ||
        normChannel.includes(channelFilter.toUpperCase());

      return matchSearch && matchStatus && matchChannel;
    });
  }, [bookings, searchQuery, statusFilter, channelFilter]);

  // Channel badge helper
  const getChannelBadge = (rawChannel) => {
    const ch = String(rawChannel || '').toUpperCase();
    if (ch.includes('APP') || ch === 'APP' || ch === 'WEB') {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-300 px-2.5 py-0.5 text-[10px] font-black uppercase">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          HeyLane App (Lead)
        </span>
      );
    }
    if (ch.includes('MMT') || ch.includes('MAKE')) {
      return <span className="rounded-full bg-rose-50 text-rose-700 border border-rose-200 px-2.5 py-0.5 text-[10px] font-black uppercase">MakeMyTrip</span>;
    }
    if (ch.includes('BOOKING')) {
      return <span className="rounded-full bg-blue-50 text-blue-700 border border-blue-200 px-2.5 py-0.5 text-[10px] font-black uppercase">Booking.com</span>;
    }
    if (ch.includes('AGODA')) {
      return <span className="rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 px-2.5 py-0.5 text-[10px] font-black uppercase">Agoda</span>;
    }
    if (ch.includes('CORP')) {
      return <span className="rounded-full bg-purple-50 text-purple-700 border border-purple-200 px-2.5 py-0.5 text-[10px] font-black uppercase">Corporate</span>;
    }
    return <span className="rounded-full bg-teal-50 text-teal-700 border border-teal-200 px-2.5 py-0.5 text-[10px] font-black uppercase">Direct Walk-In</span>;
  };

  // Status badge helper
  const getStatusBadge = (status) => {
    switch (status) {
      case 'CHECKED_IN':
        return <span className="rounded-full bg-emerald-100 text-emerald-800 px-2.5 py-0.5 text-[11px] font-black">In-House</span>;
      case 'CONFIRMED':
      case 'EXPECTED_ARRIVAL':
        return <span className="rounded-full bg-blue-100 text-blue-800 px-2.5 py-0.5 text-[11px] font-black">Confirmed</span>;
      case 'DUE_OUT':
        return <span className="rounded-full bg-amber-100 text-amber-800 px-2.5 py-0.5 text-[11px] font-black">Due Out</span>;
      case 'CHECKED_OUT':
        return <span className="rounded-full bg-slate-100 text-slate-700 px-2.5 py-0.5 text-[11px] font-semibold">Checked Out</span>;
      case 'CANCELLED':
        return <span className="rounded-full bg-rose-100 text-rose-800 px-2.5 py-0.5 text-[11px] font-semibold">Cancelled</span>;
      default:
        return <span className="rounded-full bg-slate-100 text-slate-700 px-2.5 py-0.5 text-[11px] font-semibold">{status}</span>;
    }
  };

  // Quick Metrics
  const metrics = useMemo(() => {
    const total = bookings.length;
    const inHouse = bookings.filter((b) => b.status === 'CHECKED_IN').length;
    const confirmed = bookings.filter((b) => b.status === 'CONFIRMED' || b.status === 'EXPECTED_ARRIVAL').length;
    const totalPendingBal = bookings.reduce((sum, b) => sum + (Number(b.balanceDue) || 0), 0);
    return { total, inHouse, confirmed, totalPendingBal };
  }, [bookings]);

  return (
    <div className="space-y-6 pb-16 max-w-full">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 right-8 z-50 flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-2xl border border-teal-500/30 animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="h-5 w-5 text-teal-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {newBookingAlert && (
        <div role="status" className="flex items-center justify-between gap-3 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-900 shadow-xs">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-emerald-600 flex-shrink-0" />
            <span>{newBookingAlert}</span>
          </div>
          <button
            type="button"
            onClick={() => setNewBookingAlert(null)}
            className="rounded-lg p-1 text-emerald-700 hover:bg-emerald-100"
            aria-label="Dismiss new booking notification"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-rose-800">{error}</div>}
      {/* 1. Header Banner */}
      <HotelNavHeader
        title="Hotel Bookings Directory"
        subtitle="Master guest reservations roster, channel origin tracking, advance payments, stay dates, and live folio statuses."
        actionSlot={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const rows = filteredBookings.length ? filteredBookings : bookings;
                const csvCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
                const header = 'Booking Number,Guest Name,Phone,Room Type,Room Number,Check-In,Check-Out,Nights,Channel,Total (INR),Paid (INR),Balance Due (INR),Status\n';
                const body = rows.map((b) => [
                  csvCell(b.id),
                  csvCell(b.guestName),
                  csvCell(b.phone),
                  csvCell(b.roomType),
                  csvCell(b.roomNumber),
                  csvCell(b.checkInDate),
                  csvCell(b.checkOutDate),
                  b.nights,
                  csvCell(b.sourceChannel),
                  Number(b.grandTotal || 0).toFixed(2),
                  Number(b.paidAmount || 0).toFixed(2),
                  Number(b.balanceDue || 0).toFixed(2),
                  csvCell(b.status),
                ].join(',')).join('\n');
                const blob = new Blob([`\uFEFF${header}${body}`], { type: 'text/csv;charset=utf-8;' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `hotel-bookings-${new Date().toISOString().slice(0, 10)}.csv`;
                a.click();
                setTimeout(() => URL.revokeObjectURL(url), 1000);
                showToast(`Exported ${rows.length} bookings to CSV.`);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-700 border border-slate-700 transition"
            >
              <FileText className="h-4 w-4 text-slate-400" />
              <span>Export CSV</span>
            </button>
          </div>
        }
      />

      {/* 2. Top Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Total Bookings</span>
            <div className="text-2xl font-black text-slate-900 mt-1">{metrics.total}</div>
          </div>
          <div className="p-2.5 bg-slate-100 rounded-xl text-slate-700">
            <Calendar className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-teal-600 uppercase tracking-wide">In-House Active</span>
            <div className="text-2xl font-black text-teal-700 mt-1">{metrics.inHouse}</div>
          </div>
          <div className="p-2.5 bg-teal-50 rounded-xl text-teal-700">
            <BedDouble className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-blue-600 uppercase tracking-wide">Expected / Confirmed</span>
            <div className="text-2xl font-black text-blue-700 mt-1">{metrics.confirmed}</div>
          </div>
          <div className="p-2.5 bg-blue-50 rounded-xl text-blue-700">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-rose-600 uppercase tracking-wide">Unsettled Folios</span>
            <div className="text-2xl font-black text-rose-700 font-mono mt-1">
              ₹{metrics.totalPendingBal.toLocaleString('en-IN')}
            </div>
          </div>
          <div className="p-2.5 bg-rose-50 rounded-xl text-rose-700">
            <ReceiptIndianRupee className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* 3. Filter Bar & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl bg-white p-4 shadow-sm border border-slate-200">
        {/* Status Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'ALL', label: 'All Records' },
            { id: 'CHECKED_IN', label: 'In-House' },
            { id: 'CONFIRMED', label: 'Confirmed Arrivals' },
            { id: 'DUE_OUT', label: 'Due Out' },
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

        {/* Channel Dropdown & Search Bar */}
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={channelFilter}
            onChange={(e) => setChannelFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 focus:ring-2 focus:ring-teal-500 focus:outline-none"
          >
            <option value="ALL">All Channels</option>
            <option value="APP">HeyLane App (New Leads)</option>
            <option value="DIRECT">Direct Walk-In</option>
            <option value="BOOKING">Booking.com</option>
            <option value="MAKE">MakeMyTrip</option>
            <option value="AGODA">Agoda</option>
            <option value="CORP">Corporate Desk</option>
          </select>

          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search guest, room, phone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full sm:w-56 rounded-xl border border-slate-200 pl-9 pr-3 py-1.5 text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-teal-500 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* 4. Bookings Master Table + Responsive Mobile Cards */}
      <div className="rounded-2xl bg-white shadow-sm border border-slate-200 overflow-hidden">
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-[11px] font-black uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <th className="py-3 px-4">Booking Ref</th>
                <th className="py-3 px-4">Primary Guest</th>
                <th className="py-3 px-4">Room & Unit</th>
                <th className="py-3 px-4">Stay Duration</th>
                <th className="py-3 px-4">Channel</th>
                <th className="py-3 px-4 text-right">Total Tariff</th>
                <th className="py-3 px-4 text-right">Balance Due</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Quick Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs font-semibold text-slate-700">
              {filteredBookings.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400 text-sm">
                    No reservations found matching your criteria.
                  </td>
                </tr>
              ) : (
                filteredBookings.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/70 transition-colors">
                    {/* Booking Reference */}
                    <td className="py-3 px-4 font-mono font-black text-slate-900">
                      <Link
                        to={`/hotel/bookings/${b.id}`}
                        className="text-teal-700 hover:underline flex items-center gap-1"
                      >
                        {b.id}
                      </Link>
                    </td>

                    {/* Guest Info */}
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

                    {/* Assigned Room */}
                    <td className="py-3 px-4">
                      <div className="font-black text-slate-900">Room #{b.roomNumber}</div>
                      <div className="text-[10px] text-slate-500 font-bold truncate max-w-[140px]">{b.roomType}</div>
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

                    {/* Total Tariff */}
                    <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                      ₹{Number(b.grandTotal || 0).toLocaleString('en-IN')}
                    </td>

                    {/* Balance Due */}
                    <td className="py-3 px-4 text-right font-mono font-bold">
                      {Number(b.balanceDue || 0) > 0 ? (
                        <span className="text-rose-600 font-black">₹{Number(b.balanceDue).toLocaleString('en-IN')}</span>
                      ) : (
                        <span className="text-emerald-600 font-bold">Settled (₹0)</span>
                      )}
                    </td>

                    {/* Status */}
                    <td className="py-3 px-4 text-center">
                      {getStatusBadge(b.status)}
                    </td>

                    {/* Quick Action Drawer Trigger & Links */}
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setDrawerBooking(b);
                            setDrawerTab('grc');
                          }}
                          className="rounded-xl border border-teal-200 bg-teal-50 px-2.5 py-1.5 text-xs font-bold text-teal-700 hover:bg-teal-100 transition flex items-center gap-1 shadow-xs"
                          title="Open Quick Action Drawer"
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                          <span>Actions</span>
                        </button>
                        <Link
                          to={`/hotel/bookings/${b.id}`}
                          className="rounded-xl border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition"
                          title="View Full Booking Dossier"
                        >
                          <FileText className="h-3.5 w-3.5" />
                        </Link>
                        <Link
                          to={`/hotel/bookings/${b.id}/folio`}
                          className="rounded-xl bg-teal-600 p-1.5 text-white hover:bg-teal-500 shadow-xs transition"
                          title="Open Folio Settlement"
                        >
                          <ReceiptIndianRupee className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="md:hidden divide-y divide-slate-100">
          {filteredBookings.length === 0 ? (
            <div className="py-10 px-4 text-center text-slate-400 text-xs">
              No reservations found matching your criteria.
            </div>
          ) : (
            filteredBookings.map((b) => (
              <article key={b.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link to={`/hotel/bookings/${b.id}`} className="font-mono text-xs font-black text-teal-700 hover:underline block truncate">
                      {b.id}
                    </Link>
                    <h3 className="font-extrabold text-sm text-slate-900 truncate">{b.guestName}</h3>
                    <p className="text-[11px] text-slate-500">{b.phone || 'Phone not provided'}</p>
                  </div>
                  <div className="shrink-0">{getStatusBadge(b.status)}</div>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="min-w-0">
                    <span className="block text-[10px] font-bold uppercase text-slate-400">Stay</span>
                    <span className="font-bold text-slate-800">{b.checkInDate} → {b.checkOutDate}</span>
                    <span className="block text-[10px] text-slate-500">{b.nights} Nights ({b.adults} Adults)</span>
                  </div>
                  <div className="min-w-0">
                    <span className="block text-[10px] font-bold uppercase text-slate-400">Room</span>
                    <span className="font-black text-slate-900">Room #{b.roomNumber}</span>
                    <span className="block text-[10px] text-slate-500 truncate">{b.roomType || 'Standard'}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between border-t border-slate-100 pt-2 text-xs font-mono">
                  <span className="font-bold text-slate-800">Total ₹{Number(b.grandTotal || 0).toLocaleString('en-IN')}</span>
                  {Number(b.balanceDue || 0) > 0 ? (
                    <span className="text-rose-600 font-black">Due ₹{Number(b.balanceDue).toLocaleString('en-IN')}</span>
                  ) : (
                    <span className="text-emerald-600 font-bold">Settled (₹0)</span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Link
                    to={`/hotel/bookings/${b.id}`}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700"
                  >
                    Details
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerBooking(b);
                      setDrawerTab('grc');
                    }}
                    className="px-3 py-1.5 rounded-xl border border-teal-200 bg-teal-50 text-xs font-bold text-teal-700"
                  >
                    Actions
                  </button>
                  <Link
                    to={`/hotel/bookings/${b.id}/folio`}
                    className="px-3 py-1.5 rounded-xl bg-teal-600 text-white text-xs font-bold"
                  >
                    Folio
                  </Link>
                </div>
              </article>
            ))
          )}
        </div>
      </div>

      {/* 6. Quick Action Slide-Over Drawer Integration */}
      <HotelQuickActionDrawer
        isOpen={Boolean(drawerBooking)}
        onClose={() => setDrawerBooking(null)}
        booking={drawerBooking}
        initialTab={drawerTab}
      />
    </div>
  );
}
