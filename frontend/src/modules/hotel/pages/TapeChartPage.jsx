import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Filter,
  User,
  BedDouble,
  Search,
  CheckCircle2,
  ExternalLink,
  Layers,
  Sparkles,
  Clock,
  Plus,
  Phone,
  ShieldCheck,
  AlertTriangle,
  Printer,
  ArrowRight,
  DoorClosed,
  X,
  CreditCard,
  RotateCcw
} from 'lucide-react';
import HotelNavHeader from '@/modules/hotel/components/HotelNavHeader';
import HotelQuickActionDrawer from '../components/HotelQuickActionDrawer';
import { hotelApi } from '@/modules/hotel/api/hotelApi';

export default function TapeChartPage() {
  const [timelineStart, setTimelineStart] = useState(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  });
  const [viewDays, setViewDays] = useState(14); // 7, 14, 21
  const [floorFilter, setFloorFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const [allRooms, setAllRooms] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Inspector & Fast Booking Modals
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [drawerBooking, setDrawerBooking] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);

  // Generate date array for the timeline
  const timelineDates = useMemo(() => {
    return Array.from({ length: viewDays }).map((_, i) => {
      const d = new Date(timelineStart);
      d.setDate(d.getDate() + i);
      const isToday = d.toDateString() === new Date().toDateString();
      const isWeekend = d.getDay() === 0 || d.getDay() === 6;
      const dateKey = d.toISOString().split('T')[0];
      return {
        date: d,
        dateKey,
        dayName: d.toLocaleDateString('en-US', { weekday: 'short' }),
        dayNum: d.getDate(),
        monthName: d.toLocaleDateString('en-US', { month: 'short' }),
        isToday,
        isWeekend,
      };
    });
  }, [timelineStart, viewDays]);

  // Load backend rooms & bookings
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [propsRes, bookRes] = await Promise.all([
        hotelApi.getProperties(),
        hotelApi.getBookings(),
      ]);

      const propList = Array.isArray(propsRes) ? propsRes : (propsRes?.data || []);
      if (propList.length > 0 && propList[0].id) {
        const detailed = await hotelApi.getProperty(propList[0].id);
        const fetchedRooms = [];
        if (detailed?.roomTypes && Array.isArray(detailed.roomTypes)) {
          detailed.roomTypes.forEach((rt) => {
            if (Array.isArray(rt.rooms)) {
              rt.rooms.forEach((r) => {
                fetchedRooms.push({
                  id: r.id,
                  number: String(r.number || r.roomNumber || r.name),
                  floor: Number(r.floor || 1),
                  type: rt.name,
                  roomTypeId: rt.id,
                  status: r.status || 'AVAILABLE',
                  housekeepingStatus: r.housekeepingStatus || 'CLEAN',
                  baseRate: rt.baseRatePaise ? Number(rt.baseRatePaise) / 100 : (rt.basePrice ? Number(rt.basePrice) : null)
                });
              });
            }
          });
        }
        fetchedRooms.sort((a, b) => a.number.localeCompare(b.number, undefined, { numeric: true }));
        setAllRooms(fetchedRooms);
      }

      const bList = Array.isArray(bookRes) ? bookRes : (bookRes?.data || []);
      setBookings(bList);
    } catch (err) {
      if (err?.statusCode === 401 || err?.status === 401 || err?.code === 'AUTH_TOKEN_INVALID' || err?.code === 'HL-AUTH-002') {
        console.warn('[TapeChart] Auth token invalid or reconnecting:', err?.message);
      } else {
        setError(err?.message || 'Tape chart could not be loaded.');
      }
    } finally {
      setLoading(false);
    }
  };

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Timeline Navigation Controls
  const handleShiftTimeline = (days) => {
    setTimelineStart((prev) => {
      const next = new Date(prev);
      next.setDate(next.getDate() + days);
      return next;
    });
  };

  const handleResetToToday = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    setTimelineStart(today);
  };

  // Filtered rooms
  const filteredRooms = useMemo(() => {
    return allRooms.filter((r) => {
      if (floorFilter !== 'ALL' && r.floor !== Number(floorFilter)) return false;
      if (typeFilter !== 'ALL' && r.type !== typeFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesRoom = r.number.toLowerCase().includes(q) || r.type.toLowerCase().includes(q);
        return matchesRoom;
      }
      return true;
    });
  }, [allRooms, floorFilter, typeFilter, searchQuery]);

  // Unique Room Types for dropdown
  const uniqueTypes = useMemo(() => {
    return Array.from(new Set(allRooms.map((r) => r.type)));
  }, [allRooms]);

  // KPI Metrics
  const stats = useMemo(() => {
    const total = allRooms.length;
    const ooo = allRooms.filter((r) => r.status === 'OUT_OF_ORDER').length;
    const occupied = allRooms.filter((r) => r.status === 'OCCUPIED').length;
    const vacant = total - occupied - ooo;
    const occPct = total > 0 ? Math.round((occupied / total) * 100) : 0;
    return { total, occupied, vacant, ooo, occPct };
  }, [allRooms]);

  // Calculate position & width for a booking span on the active timeline
  const getBookingSpanStyle = (booking) => {
    const checkIn = new Date(booking.checkInDate || booking.checkIn);
    const checkOut = new Date(booking.checkOutDate || booking.checkOut);
    checkIn.setHours(0, 0, 0, 0);
    checkOut.setHours(0, 0, 0, 0);

    const windowStart = new Date(timelineDates[0].date);
    const windowEnd = new Date(timelineDates[timelineDates.length - 1].date);
    windowEnd.setDate(windowEnd.getDate() + 1); // include full last day

    // If booking is completely outside current timeline window
    if (checkOut <= windowStart || checkIn >= windowEnd) {
      return null;
    }

    // Effective visible range
    const effectiveStart = checkIn < windowStart ? windowStart : checkIn;
    const effectiveEnd = checkOut > windowEnd ? windowEnd : checkOut;

    const msPerDay = 1000 * 60 * 60 * 24;
    const offsetDays = (effectiveStart - windowStart) / msPerDay;
    const spanDays = Math.max(1, (effectiveEnd - effectiveStart) / msPerDay);

    const totalDays = viewDays;
    const leftPct = (offsetDays / totalDays) * 100;
    const widthPct = (spanDays / totalDays) * 100;

    return {
      left: `${leftPct}%`,
      width: `calc(${widthPct}% - 4px)`,
    };
  };

  // Channel & Status styling helper
  const getChannelStyle = (channel, status) => {
    const ch = String(channel || '').toUpperCase();
    if (status === 'OUT_OF_ORDER') {
      return 'bg-gradient-to-r from-amber-500 to-amber-600 text-white border-amber-400';
    }
    if (ch.includes('BOOKING')) {
      return 'bg-gradient-to-r from-blue-600 to-blue-700 text-white border-blue-400 shadow-sm';
    }
    if (ch.includes('MAKE') || ch.includes('MMT')) {
      return 'bg-gradient-to-r from-rose-600 to-rose-700 text-white border-rose-400 shadow-sm';
    }
    if (ch.includes('AGODA')) {
      return 'bg-gradient-to-r from-indigo-600 to-indigo-700 text-white border-indigo-400 shadow-sm';
    }
    return 'bg-gradient-to-r from-teal-600 to-teal-700 text-white border-teal-400 shadow-sm';
  };

  return (
    <div className="space-y-5 pb-16 max-w-full">
      {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-rose-800">{error}</div>}
      {/* 1. Header Banner */}
      <HotelNavHeader
        title="Visual Room Tape Chart"
        subtitle="Room occupancy timeline from confirmed hotel bookings."
        actionSlot={
          <div className="flex items-center gap-2">
            <button
              onClick={handleResetToToday}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-500/20 text-teal-300 border border-teal-500/40 text-xs font-bold hover:bg-teal-500/30 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Jump to Today
            </button>
            <Link
              to="/hotel/bookings"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 text-white border border-slate-700 text-xs font-bold hover:bg-slate-700 transition"
            >
              <BedDouble className="w-3.5 h-3.5" /> Bookings List
            </Link>
          </div>
        }
      />

      {toastMessage && (
        <div className="p-4 bg-teal-50 border border-teal-200 text-teal-800 rounded-2xl flex items-center justify-between shadow-sm animate-fadeIn">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <CheckCircle2 className="w-5 h-5 text-teal-600 shrink-0" />
            <span>{toastMessage}</span>
          </div>
          <button onClick={() => setToastMessage(null)} className="text-xs text-teal-700 hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* 2. Operational KPI Stats Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Total Rooms</span>
            <div className="text-2xl font-black text-slate-900 mt-0.5">{stats.total}</div>
          </div>
          <div className="p-2.5 bg-slate-100 rounded-xl text-slate-700">
            <DoorClosed className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-teal-600 uppercase tracking-wide">Occupied</span>
            <div className="text-2xl font-black text-teal-700 mt-0.5">{stats.occupied} <span className="text-xs font-semibold text-teal-600">({stats.occPct}%)</span></div>
          </div>
          <div className="p-2.5 bg-teal-50 rounded-xl text-teal-700">
            <BedDouble className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-emerald-600 uppercase tracking-wide">Available Vacant</span>
            <div className="text-2xl font-black text-emerald-700 mt-0.5">{stats.vacant}</div>
          </div>
          <div className="p-2.5 bg-emerald-50 rounded-xl text-emerald-700">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-amber-600 uppercase tracking-wide">Turnaround Dirty</span>
            <div className="text-2xl font-black text-amber-700 mt-0.5">
              {allRooms.filter((r) => r.housekeepingStatus === 'DIRTY').length}
            </div>
          </div>
          <div className="p-2.5 bg-amber-50 rounded-xl text-amber-700">
            <Sparkles className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between col-span-2 sm:col-span-1">
          <div>
            <span className="text-[11px] font-bold text-rose-600 uppercase tracking-wide">Out of Order</span>
            <div className="text-2xl font-black text-rose-700 mt-0.5">{stats.ooo}</div>
          </div>
          <div className="p-2.5 bg-rose-50 rounded-xl text-rose-700">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* 3. Controls & Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          {/* Date Range Navigation */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center rounded-xl bg-slate-100 p-1 border border-slate-200">
              <button
                onClick={() => handleShiftTimeline(-7)}
                className="p-1.5 rounded-lg text-slate-700 hover:bg-white transition"
                title="Previous Week"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="px-3 text-xs font-black text-slate-800 flex items-center gap-1.5">
                <CalendarDays className="w-3.5 h-3.5 text-teal-600" />
                <span>
                  {timelineDates[0].monthName} {timelineDates[0].dayNum} — {timelineDates[timelineDates.length - 1].monthName} {timelineDates[timelineDates.length - 1].dayNum}, {timelineDates[0].date.getFullYear()}
                </span>
              </div>
              <button
                onClick={() => handleShiftTimeline(7)}
                className="p-1.5 rounded-lg text-slate-700 hover:bg-white transition"
                title="Next Week"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* View Duration Selector */}
            <div className="inline-flex items-center rounded-xl bg-slate-100 p-1 border border-slate-200 text-xs font-bold">
              {[7, 14, 21].map((days) => (
                <button
                  key={days}
                  onClick={() => setViewDays(days)}
                  className={`px-3 py-1 rounded-lg transition ${
                    viewDays === days ? 'bg-white text-slate-900 shadow-xs font-black' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {days} Days
                </button>
              ))}
            </div>
          </div>

          {/* Search & Select Filters */}
          <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
            {/* Search */}
            <div className="relative flex-1 sm:w-48">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search Room / Type..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            {/* Floor Filter */}
            <select
              value={floorFilter}
              onChange={(e) => setFloorFilter(e.target.value)}
              className="px-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              <option value="ALL">All Floors</option>
              <option value="1">Floor 1</option>
              <option value="2">Floor 2</option>
              <option value="3">Floor 3</option>
            </select>

            {/* Room Type Filter */}
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              <option value="ALL">All Categories</option>
              {uniqueTypes.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Channel & Status Legend */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <span className="font-bold text-slate-400 uppercase text-[10px]">Booking Channels:</span>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-teal-600"></span>
              <span className="text-slate-700 font-semibold">Direct Walk-In</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
              <span className="text-slate-700 font-semibold">Booking.com</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-600"></span>
              <span className="text-slate-700 font-semibold">MakeMyTrip / Goibibo</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-600"></span>
              <span className="text-slate-700 font-semibold">Agoda</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
              <span className="text-slate-700 font-semibold">Maintenance / OOO</span>
            </div>
          </div>

          <div className="text-slate-400 text-[11px] font-medium hidden sm:block">
            Tip: Click any empty cell to create a Fast Reservation
          </div>
        </div>
      </div>

      {/* 4. Professional Gantt Timeline Table Container */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <div style={{ minWidth: `${200 + viewDays * 72}px` }}>
            {/* Header: Date Row */}
            <div className="flex border-b border-slate-200 bg-slate-900 text-white">
              {/* Sticky Top-Left Corner Cell */}
              <div className="w-52 shrink-0 p-3 font-black text-xs uppercase tracking-wider text-slate-300 border-r border-slate-800 sticky left-0 bg-slate-900 z-20 flex items-center justify-between">
                <span>Room / Type</span>
                <span className="text-[10px] text-slate-400 font-normal">({filteredRooms.length} units)</span>
              </div>

              {/* Date Columns */}
              <div className="flex flex-1">
                {timelineDates.map((col, idx) => (
                  <div
                    key={col.dateKey}
                    style={{ width: `${100 / viewDays}%` }}
                    className={`py-2 px-1 text-center border-r border-slate-800 shrink-0 transition-colors ${
                      col.isToday ? 'bg-teal-900/60 ring-1 ring-teal-400 z-10' : col.isWeekend ? 'bg-slate-800/80' : ''
                    }`}
                  >
                    <div className="text-[11px] font-bold text-slate-300 uppercase tracking-tight">{col.dayName}</div>
                    <div className="text-sm font-black text-white mt-0.5">{col.dayNum}</div>
                    <div className="text-[9px] text-slate-400 font-semibold uppercase">{col.monthName}</div>
                    {col.isToday && (
                      <span className="inline-block mt-0.5 px-1 py-0.2 rounded-full bg-teal-400 text-slate-950 font-black text-[8px] uppercase tracking-wider">
                        Today
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Room Rows & Booking Gantt Spans */}
            <div className="divide-y divide-slate-100">
              {filteredRooms.length === 0 ? (
                <div className="p-12 text-center text-slate-400 text-sm">
                  No rooms found matching the selected filters.
                </div>
              ) : (
                filteredRooms.map((room) => {
                  const roomBookings = bookings.filter(
                    (b) =>
                      String(b.roomNumber) === String(room.number) ||
                      String(b.roomId) === String(room.id) ||
                      String(b.rooms?.[0]?.assignment?.room?.number) === String(room.number)
                  );

                  return (
                    <div key={room.id || room.number} className="flex hover:bg-slate-50/70 transition-colors h-14 group">
                      {/* Sticky Left Room Identification Cell */}
                      <div className="w-52 shrink-0 px-3 py-2 border-r border-slate-200 bg-white sticky left-0 z-20 flex items-center justify-between shadow-xs">
                        <div className="min-w-0 pr-2">
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-black text-slate-900">#{room.number}</span>
                            <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-slate-100 text-slate-600">
                              F{room.floor}
                            </span>
                            {room.housekeepingStatus === 'CLEAN' ? (
                              <span className="w-2 h-2 rounded-full bg-emerald-500" title="Clean & Ready"></span>
                            ) : room.housekeepingStatus === 'DIRTY' ? (
                              <span className="w-2 h-2 rounded-full bg-amber-500" title="Dirty / Turnaround"></span>
                            ) : (
                              <span className="w-2 h-2 rounded-full bg-rose-500" title="Out of Order"></span>
                            )}
                          </div>
                          <p className="text-[10px] text-slate-500 truncate font-medium mt-0.5" title={room.type}>
                            {room.type}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-[11px] font-mono font-bold text-slate-700">{room.baseRate == null ? '—' : `₹${room.baseRate}`}</span>
                          <span className="block text-[8px] text-slate-400">/night</span>
                        </div>
                      </div>

                      {/* Timeline Day Grid & Booking Bars */}
                      <div className="flex-1 relative flex h-full">
                        {/* Empty Grid Cells */}
                        {timelineDates.map((col) => (
                          <div
                            key={col.dateKey}
                            style={{ width: `${100 / viewDays}%` }}
                            className={`border-r border-slate-100 shrink-0 h-full relative flex items-center justify-center ${
                              col.isToday ? 'bg-teal-50/20' : col.isWeekend ? 'bg-slate-50/50' : ''
                            }`}
                          >
                          </div>
                        ))}

                        {/* Booking Overlay Gantt Bars */}
                        {roomBookings.map((b) => {
                          const spanStyle = getBookingSpanStyle(b);
                          if (!spanStyle) return null;

                          const channelStyle = getChannelStyle(b.channel, b.status);

                          return (
                            <div
                              key={b.id || b.bookingNumber}
                              style={spanStyle}
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedBooking(b);
                              }}
                              className={`absolute top-1.5 bottom-1.5 rounded-xl px-2.5 py-1 text-xs font-bold border transition-all duration-150 cursor-pointer hover:scale-[1.01] hover:brightness-105 shadow-sm flex items-center justify-between z-10 overflow-hidden ${channelStyle}`}
                            >
                              <div className="flex items-center gap-1.5 truncate">
                                {b.vip && (
                                  <span className="px-1 py-0.2 bg-amber-400 text-slate-900 rounded font-black text-[9px]">
                                    VIP
                                  </span>
                                )}
                                <span className="truncate text-white font-extrabold text-xs">
                                  {b.guestName}
                                </span>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0 ml-1.5">
                                <span className="text-[10px] opacity-90 font-mono hidden md:inline">
                                  {b.nightsCount || 2}N
                                </span>
                                {Number(b.balanceAmount) > 0 ? (
                                  <span className="text-[9px] px-1 py-0.5 rounded bg-rose-500/80 text-white font-mono font-bold">
                                    Due ₹{Number(b.balanceAmount).toLocaleString()}
                                  </span>
                                ) : (
                                  <span className="text-[9px] px-1 py-0.5 rounded bg-emerald-500/80 text-white font-semibold">
                                    Paid
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 5. Booking Dossier Quick Inspector Modal */}
      {selectedBooking && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-5 shadow-2xl border border-slate-200 animate-scaleUp">
            {/* Header */}
            <div className="flex justify-between items-start border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-md bg-teal-50 text-teal-700 border border-teal-200">
                    {selectedBooking.bookingNumber || selectedBooking.id}
                  </span>
                  <span className="text-xs font-extrabold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                    {selectedBooking.status}
                  </span>
                </div>
                <h3 className="text-xl font-black text-slate-900 mt-1">{selectedBooking.guestName}</h3>
              </div>
              <button
                onClick={() => setSelectedBooking(null)}
                className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 flex items-center justify-center transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Stay Details Grid */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl">
                <span className="text-slate-400 font-bold uppercase">Room Assigned</span>
                <p className="text-sm font-black text-slate-900 mt-0.5">Room #{selectedBooking.roomNumber}</p>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl">
                <span className="text-slate-400 font-bold uppercase">Phone Contact</span>
                <p className="text-sm font-black text-slate-900 mt-0.5">{selectedBooking.guestPhone || '+91 98000 00000'}</p>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl">
                <span className="text-slate-400 font-bold uppercase">Check-In Date</span>
                <p className="text-sm font-bold text-slate-800 mt-0.5">{selectedBooking.checkInDate || selectedBooking.checkIn}</p>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl">
                <span className="text-slate-400 font-bold uppercase">Check-Out Date</span>
                <p className="text-sm font-bold text-slate-800 mt-0.5">{selectedBooking.checkOutDate || selectedBooking.checkOut}</p>
              </div>
            </div>

            {/* Financial Ledger Summary */}
            <div className="p-4 bg-teal-50/60 rounded-2xl border border-teal-100 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-teal-800 uppercase">Folio Billing Total</span>
                <div className="text-lg font-black text-teal-950 font-mono">
                  ₹{Number(selectedBooking.grandTotal ?? selectedBooking.roomTotal ?? 0).toLocaleString()}
                </div>
              </div>
              <div className="text-right">
                <span className="text-xs font-bold text-slate-500 uppercase">Balance Due</span>
                <div className="text-lg font-black text-rose-600 font-mono">
                  ₹{Number(selectedBooking.balanceAmount || 0).toLocaleString()}
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                onClick={() => {
                  setDrawerBooking(selectedBooking);
                  setSelectedBooking(null);
                }}
                className="py-2.5 px-4 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition"
              >
                <ShieldCheck className="w-4 h-4" /> Quick Actions (GRC/Chat)
              </button>
              <Link
                to={`/hotel/bookings/${selectedBooking.id || selectedBooking.bookingNumber}/folio`}
                className="py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition text-center"
              >
                <CreditCard className="w-4 h-4" /> Checkout Folio
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* 7. Quick Action Slide-Over Drawer Integration */}
      <HotelQuickActionDrawer
        isOpen={Boolean(drawerBooking)}
        onClose={() => setDrawerBooking(null)}
        booking={drawerBooking}
        initialTab="grc"
      />
    </div>
  );
}
