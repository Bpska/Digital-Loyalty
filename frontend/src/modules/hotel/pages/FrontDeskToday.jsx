import CountBadge from '@/shared/components/ui/CountBadge';
import { countSuffix } from '@/shared/utils/countDisplay';
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Luggage,
  LogIn,
  LogOut,
  Clock,
  User,
  Users,
  Search,
  CheckCircle2,
  AlertTriangle,
  ReceiptIndianRupee,
  CreditCard,
  Key,
  ShieldCheck,
  Calendar,
  Phone,
  FileText,
  ChevronRight,
  ExternalLink
} from 'lucide-react';
import HotelNavHeader from '@/modules/hotel/components/HotelNavHeader';
import { hotelApi } from '@/modules/hotel/api/hotelApi';
import HotelQuickActionDrawer from '../components/HotelQuickActionDrawer';

export default function FrontDeskTodayPage() {
  const [activeTab, setActiveTab] = useState('ARRIVALS');
  const [searchQuery, setSearchQuery] = useState('');
  const [toastMessage, setToastMessage] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [drawerBooking, setDrawerBooking] = useState(null);
  const [drawerTab, setDrawerTab] = useState('grc');

  useEffect(() => {
    async function loadBookings() {
      setLoading(true);
      try {
        const res = await hotelApi.getBookings();
        const list = Array.isArray(res) ? res : (res?.data || []);
        if (list) {
          const formatted = list.map((b) => {
            const firstRoom = b.rooms?.[0];
            const assignedRoomNumber = firstRoom?.assignment?.room?.number || b.roomNumber;
            const roomTypeName = firstRoom?.assignment?.room?.roomType?.name || b.roomType?.name || 'Deluxe Heritage Room';
            const adults = firstRoom?.adults ?? 2;
            const children = firstRoom?.childAges?.length ?? 0;
            const personsText = `${adults} Adult${adults > 1 ? 's' : ''}${children > 0 ? `, ${children} Child` : ''}`;

            return {
              id: b.bookingNumber || b.id,
              actualBookingId: b.id,
              bookingRoomId: firstRoom?.id,
              roomTypeId: firstRoom?.roomTypeId,
              guestName: b.guestName || b.customer?.name || 'Hotel Guest',
              guestPhone: b.guestPhone || b.customer?.phone || 'Not provided',
              phone: b.guestPhone || b.customer?.phone || 'Not provided',
              roomNumber: assignedRoomNumber || 'Auto-assign',
              roomType: roomTypeName,
              nights: b.nightsCount || b.nights || 2,
              checkIn: b.checkIn ? String(b.checkIn).slice(0, 10) : (b.checkInDate ? b.checkInDate.slice(0, 10) : 'Today'),
              checkOut: b.checkOut ? String(b.checkOut).slice(0, 10) : (b.checkOutDate ? b.checkOutDate.slice(0, 10) : 'Tomorrow'),
              status: b.status || 'CONFIRMED',
              paidAmount: Number(b.paidAmount || b.paidTotal || b.advancePaid || 0),
              balanceAmount: Number(b.balanceAmount || b.balanceDue || 0),
              balanceDue: Number(b.balanceAmount || b.balanceDue || 0),
              vip: Boolean(b.isVip),
              vipStatus: b.isVip ? 'VIP Gold' : null,
              persons: personsText,
              mealPlan: firstRoom?.ratePlanId ? 'EP (Room Only)' : 'EP (Room Only)',
              city: b.property?.city || 'Puri'
            };
          });
          setBookings(formatted);
        }
      } catch (err) {
        if (err?.statusCode === 401 || err?.status === 401 || err?.code === 'AUTH_TOKEN_INVALID' || err?.code === 'HL-AUTH-002') {
          console.warn('[FrontDeskToday] Auth token invalid or reconnecting:', err?.message);
        } else {
          setError(err?.message || 'Bookings could not be loaded.');
        }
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

  const handleFastCheckIn = async (bookingId, roomNumber) => {
    try {
      const bk = bookings.find(b => b.id === bookingId || b.actualBookingId === bookingId);
      const targetId = bk?.actualBookingId || bookingId;
      await hotelApi.checkInGuest(targetId, { identityVerified: true });
      setBookings((prev) =>
        prev.map((b) =>
          (b.id === bookingId || b.actualBookingId === bookingId) ? { ...b, status: 'CHECKED_IN', roomNumber } : b
        )
      );
      showToast(`Checked in ${bookingId} to Room #${roomNumber}. Keycard issued!`);
    } catch (e) {
      setError(e?.message || 'Check-in failed. The booking was not changed.');
    }
  };

  const arrivalsList = bookings.filter(
    (b) => b.status === 'EXPECTED_ARRIVAL' || b.status === 'CONFIRMED'
  );

  const departuresList = bookings.filter(
    (b) => b.status === 'DUE_OUT' || b.status === 'CHECKED_OUT'
  );

  const inHouseList = bookings.filter((b) => b.status === 'CHECKED_IN');

  return (
    <div className="space-y-6 pb-12">
      {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-rose-800">{error}</div>}
      {/* Toast */}
      {toastMessage && (
        <div className="fixed top-20 right-8 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-2xl border border-teal-500/30 animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="h-5 w-5 text-teal-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Header */}
      <HotelNavHeader
        title="Front Desk Today"
        subtitle="Operational arrival queues, departure inspections, guest fast check-in, keycard issuance, and shift collections."
        actionSlot={
          <div className="flex items-center gap-2">
            <Link
              to="/hotel/front-desk"
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-700 border border-slate-700 transition-colors"
            >
              <span>Room Grid Matrix</span>
              <ChevronRight className="h-4 w-4 text-slate-400" />
            </Link>
          </div>
        }
      />

      {/* Shift Overview Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white p-4 shadow-sm border border-slate-200">
          <div className="flex items-center justify-between text-slate-500 text-xs font-black uppercase tracking-wider">
            <span>Expected Arrivals</span>
            <LogIn className="h-4 w-4 text-blue-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-900">08</span>
            <span className="text-xs font-bold text-slate-500">Guests</span>
          </div>
          <div className="mt-2 text-xs font-bold text-blue-600">
            2 Pre-checked in online
          </div>
        </div>

        <div className="rounded-2xl bg-white p-4 shadow-sm border border-slate-200">
          <div className="flex items-center justify-between text-slate-500 text-xs font-black uppercase tracking-wider">
            <span>Due Departures</span>
            <LogOut className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-900">06</span>
            <span className="text-xs font-bold text-slate-500">Rooms</span>
          </div>
          <div className="mt-2 text-xs font-bold text-amber-600">
            3 With pending folios
          </div>
        </div>

        <div className="rounded-2xl bg-white p-4 shadow-sm border border-slate-200">
          <div className="flex items-center justify-between text-slate-500 text-xs font-black uppercase tracking-wider">
            <span>In-House Guests</span>
            <Users className="h-4 w-4 text-teal-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-900">38</span>
            <span className="text-xs font-bold text-slate-500">Occupied</span>
          </div>
          <div className="mt-2 text-xs font-bold text-teal-600">
            90.5% Occupancy
          </div>
        </div>

        <div className="rounded-2xl bg-white p-4 shadow-sm border border-slate-200">
          <div className="flex items-center justify-between text-slate-500 text-xs font-black uppercase tracking-wider">
            <span>Shift Collections</span>
            <ReceiptIndianRupee className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-3xl font-black text-slate-900">₹42,850</span>
          </div>
          <div className="mt-2 text-xs font-bold text-emerald-600">
            ₹31,000 UPI • ₹11,850 Cash
          </div>
        </div>
      </div>

      {/* Tabs Bar & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-white p-4 shadow-sm border border-slate-200">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('ARRIVALS')}
            className={`rounded-xl px-4 py-2 text-xs font-black transition-all ${
              activeTab === 'ARRIVALS'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Arrivals Today (8)
          </button>
          <button
            onClick={() => setActiveTab('DEPARTURES')}
            className={`rounded-xl px-4 py-2 text-xs font-black transition-all ${
              activeTab === 'DEPARTURES'
                ? 'bg-amber-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Departures Today (6)
          </button>
          <button
            onClick={() => setActiveTab('IN_HOUSE')}
            className={`rounded-xl px-4 py-2 text-xs font-black transition-all ${
              activeTab === 'IN_HOUSE'
                ? 'bg-teal-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            In-House Guests {countSuffix(inHouseList.length)}
          </button>
        </div>

        <div className="relative max-w-xs w-full">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search guest or room..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-1.5 text-xs font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
          />
        </div>
      </div>

      {/* Content based on Active Tab */}
      {activeTab === 'ARRIVALS' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-slate-900">Expected Arrivals Schedule</h3>
                <p className="text-xs font-bold text-slate-500">Check in guests, issue digital/RFID keycards, and verify KYC proof</p>
              </div>
              <span className="rounded-full bg-blue-100 text-blue-800 text-xs font-extrabold px-3 py-1">
                Standard Check-in 14:00 hrs
              </span>
            </div>

            <div className="divide-y divide-slate-100">
              {arrivalsList.map((item) => (
                <div key={item.id} className="p-4 hover:bg-slate-50 transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="h-10 w-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-black text-sm shrink-0">
                      {item.guestName.split(' ').map((n) => n[0]).join('')}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-black text-slate-900">{item.guestName}</span>
                        {item.vipStatus && (
                          <span className="rounded bg-amber-100 text-amber-800 px-2 py-0.5 text-[10px] font-black">
                            {item.vipStatus}
                          </span>
                        )}
                        <span className="rounded bg-slate-100 text-slate-600 px-1.5 py-0.5 text-[10px] font-mono font-bold">
                          {item.id}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-slate-500 mt-1">
                        <span className="flex items-center gap-1">
                          <Phone className="h-3 w-3 text-slate-400" /> {item.phone}
                        </span>
                        <span>•</span>
                        <span>{item.city}</span>
                        <span>•</span>
                        <span className="text-teal-700 font-extrabold">{item.roomType}</span>
                        <span>•</span>
                        <span className="rounded bg-teal-50 text-teal-700 px-1.5 py-0.5 text-[11px] font-bold flex items-center gap-1">
                          <Users className="h-3 w-3" />
                          <span>{item.persons}</span>
                        </span>
                        <span>•</span>
                        <span>Plan: {item.mealPlan?.split(' ')[0]}</span>
                      </div>
                    </div>
                  </div>

                  {/* Room Assignment & Actions */}
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="text-right">
                      <div className="text-xs font-black text-slate-900">
                        Room #{item.roomNumber}
                      </div>
                      <div className="text-[11px] font-bold text-slate-500">
                        {item.nights} Nights • Balance: <span className="text-slate-900 font-extrabold">₹{item.balanceDue}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => { setDrawerBooking(item); setDrawerTab('grc'); }}
                        className="rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-bold text-teal-700 hover:bg-teal-100 transition-colors flex items-center gap-1"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        <span>Quick Actions</span>
                      </button>
                      <Link
                        to={`/hotel/bookings/${item.id}`}
                        className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition-colors"
                      >
                        GRC KYC
                      </Link>
                      <button
                        onClick={() => handleFastCheckIn(item.id, item.roomNumber)}
                        className="flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-teal-500 transition-all"
                      >
                        <Key className="h-3.5 w-3.5" />
                        <span>Fast Check-in</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'DEPARTURES' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-slate-900">Departures & Checkout Desk</h3>
                <p className="text-xs font-bold text-slate-500">Verify room mini-bar, inspect keys, settle outstanding folio balance, and issue GST tax invoice</p>
              </div>
              <span className="rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold px-3 py-1">
                Standard Check-out 11:00 hrs
              </span>
            </div>

            <div className="divide-y divide-slate-100">
              {departuresList.map((item) => (
                <div key={item.id} className="p-4 hover:bg-slate-50 transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="h-10 w-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-black text-sm shrink-0">
                      #{item.roomNumber}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-black text-slate-900">{item.guestName}</span>
                        <span className="rounded bg-slate-100 text-slate-600 px-1.5 py-0.5 text-[10px] font-mono font-bold">
                          {item.id}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-xs font-semibold text-slate-500 mt-1">
                        <span>Room #{item.roomNumber} ({item.roomType})</span>
                        <span>•</span>
                        <span>Checked-in: {item.checkInDate}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-4">
                    <div className="text-right">
                      <div className="text-xs font-black text-slate-900">
                        Folio Balance: <span className="text-rose-600 font-black">₹{item.balanceDue || 1450}</span>
                      </div>
                      <div className="text-[11px] font-bold text-emerald-600 flex items-center gap-1 justify-end">
                        <CheckCircle2 className="h-3 w-3" /> Keycard Returned
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => { setDrawerBooking(item); setDrawerTab('claim'); }}
                      className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 transition-colors flex items-center gap-1"
                    >
                      <AlertTriangle className="h-3.5 w-3.5" />
                      <span>Damage Claim</span>
                    </button>
                    <Link
                      to={`/hotel/bookings/${item.id}/folio`}
                      className="flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-teal-500 transition-all"
                    >
                      <ReceiptIndianRupee className="h-3.5 w-3.5" />
                      <span>Settle & Check-out</span>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'IN_HOUSE' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-slate-900">Active In-House Guests Directory</h3>
                <p className="text-xs font-bold text-slate-500">Live guest folios, dietary preferences, and room service charge postings</p>
              </div>
              <CountBadge count={inHouseList.length} className="rounded-full bg-teal-100 text-teal-800 text-xs font-extrabold px-3 py-1">
                {inHouseList.length} In-House Folios
              </CountBadge>
            </div>

            <div className="divide-y divide-slate-100">
              {inHouseList.map((item) => (
                <div key={item.id} className="p-4 hover:bg-slate-50 transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="h-10 w-10 rounded-xl bg-teal-100 text-teal-800 flex items-center justify-center font-black text-sm shrink-0">
                      #{item.roomNumber}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-black text-slate-900">{item.guestName}</span>
                        {item.vipStatus && (
                          <span className="rounded bg-amber-100 text-amber-800 px-2 py-0.5 text-[10px] font-black">
                            {item.vipStatus}
                          </span>
                        )}
                        <span className="text-xs text-slate-400 font-mono">({item.id})</span>
                      </div>
                      <div className="flex items-center gap-3 text-xs font-semibold text-slate-500 mt-1">
                        <span>Departure: {item.checkOutDate}</span>
                        <span>•</span>
                        <span>Source: {item.source}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="text-xs font-bold text-slate-500">Unsettled Charges</div>
                      <div className="text-sm font-black text-slate-900">₹{item.balanceDue}</div>
                    </div>
                    <Link
                      to={`/hotel/bookings/${item.id}`}
                      className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition-colors"
                    >
                      Inspect Folio
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      {/* Quick Action Drawer */}
      <HotelQuickActionDrawer
        isOpen={Boolean(drawerBooking)}
        onClose={() => setDrawerBooking(null)}
        booking={drawerBooking}
        initialTab={drawerTab}
      />
    </div>
  );
}
