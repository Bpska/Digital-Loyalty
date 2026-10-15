import React, { useState, useEffect } from 'react';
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
  Sparkles
} from 'lucide-react';
import HotelNavHeader from './HotelNavHeader';
import { hotelApi } from '@/lib/api';

// 14-day date sequence starting from today
const TAPE_DATES = Array.from({ length: 14 }).map((_, i) => {
  const d = new Date();
  d.setDate(d.getDate() + i);
  const dayStr = d.toLocaleDateString('en-US', { weekday: 'short' });
  const dateStr = d.toLocaleDateString('en-US', { day: '2-digit', month: 'short' });
  const isWeekend = d.getDay() === 0 || d.getDay() === 6;
  return { day: dayStr, date: dateStr, isToday: i === 0, isWeekend };
});

export default function TapeChartPage() {
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [floorFilter, setFloorFilter] = useState('ALL');
  const [allRooms, setAllRooms] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadTapeData() {
      setLoading(true);
      try {
        const [propsRes, bookRes] = await Promise.all([
          hotelApi.getProperties(),
          hotelApi.getBookings()
        ]);
        const propList = Array.isArray(propsRes) ? propsRes : (propsRes?.data || []);
        if (propList.length > 0 && propList[0].id) {
          const detailed = await hotelApi.getProperty(propList[0].id);
          if (detailed?.rooms && Array.isArray(detailed.rooms)) {
            setAllRooms(detailed.rooms.map(r => ({
              id: r.id,
              number: r.roomNumber || r.name,
              floor: Number(r.floor || 1),
              type: r.roomType?.name || 'Deluxe',
              status: r.status || 'AVAILABLE'
            })));
          }
        }
        const bList = Array.isArray(bookRes) ? bookRes : (bookRes?.data || []);
        if (bList) setBookings(bList);
      } catch (e) {
        console.warn('Tape chart load fallback:', e);
      } finally {
        setLoading(false);
      }
    }
    loadTapeData();
  }, []);

  // Rooms to display on Y-axis
  const rooms = allRooms.filter((r) => {
    if (floorFilter === 'ALL') return true;
    return r.floor === Number(floorFilter);
  });

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header */}
      <HotelNavHeader
        title="Room Assignment Tape Chart"
        subtitle="Visual Gantt-style 14-day reservation tape chart. Track multi-night stay spans, check-in gaps, and drag-and-drop room reassignments."
        actionSlot={
          <div className="flex items-center gap-2">
            <Link
              to="/hotel/bookings"
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-700 border border-slate-700 transition-colors"
            >
              <span>Bookings Directory</span>
              <ChevronRight className="h-4 w-4 text-slate-400" />
            </Link>
          </div>
        }
      />

      {/* Date Controls & Floor Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-white p-4 shadow-sm border border-slate-200">
        <div className="flex items-center gap-3">
          <div className="flex items-center rounded-xl bg-slate-100 p-1 border border-slate-200">
            <button className="rounded-lg p-1.5 text-slate-600 hover:bg-white hover:text-slate-900">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-3 text-xs font-black text-slate-900">08 Oct 2026 – 21 Oct 2026</span>
            <button className="rounded-lg p-1.5 text-slate-600 hover:bg-white hover:text-slate-900">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <span className="rounded-full bg-teal-100 text-teal-800 text-xs font-black px-2.5 py-1">
            Today: 09 Oct 2026
          </span>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-slate-600">
          <div className="flex items-center gap-1">
            <span className="h-3 w-3 rounded bg-teal-600"></span>
            <span>Direct Walk-in</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="h-3 w-3 rounded bg-rose-600"></span>
            <span>MakeMyTrip</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="h-3 w-3 rounded bg-blue-600"></span>
            <span>Booking.com</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="h-3 w-3 rounded bg-purple-600"></span>
            <span>Royal VIP</span>
          </div>

          <div className="flex items-center gap-1 ml-2">
            <span>Floor:</span>
            {['ALL', '1', '2', '3'].map((f) => (
              <button
                key={f}
                onClick={() => setFloorFilter(f)}
                className={`rounded-lg px-2 py-0.5 text-xs font-bold ${
                  floorFilter === f ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
                }`}
              >
                {f === 'ALL' ? 'All' : `F${f}`}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Gantt Tape Chart View */}
      <div className="rounded-2xl bg-white shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <div className="min-w-[1200px]">
            {/* Header row: dates */}
            <div className="grid grid-cols-15 bg-slate-900 text-white text-xs border-b border-slate-800">
              <div className="col-span-1 p-3 font-black border-r border-slate-800 sticky left-0 bg-slate-900 z-10">
                Room / Type
              </div>
              {TAPE_DATES.map((d, idx) => (
                <div
                  key={idx}
                  className={`col-span-1 p-2 text-center border-r border-slate-800 ${
                    d.isToday ? 'bg-teal-900/60 ring-1 ring-teal-500' : d.isWeekend ? 'bg-slate-800' : ''
                  }`}
                >
                  <div className="font-extrabold">{d.day}</div>
                  <div className="text-[10px] text-slate-400 font-bold">{d.date.split(' ')[0]}</div>
                  {d.isToday && (
                    <span className="inline-block mt-0.5 rounded bg-teal-400 text-slate-900 px-1 text-[8px] font-black uppercase">
                      Today
                    </span>
                  )}
                </div>
              ))}
            </div>

            {/* Room rows */}
            <div className="divide-y divide-slate-100 text-xs">
              {rooms.map((room) => {
                return (
                  <div key={room.number} className="grid grid-cols-15 hover:bg-slate-50/50 items-center h-12">
                    {/* Y-axis Room Label */}
                    <div className="col-span-1 px-3 py-2 border-r border-slate-200 font-black text-slate-900 bg-white sticky left-0 z-10 flex items-center justify-between">
                      <div>
                        <span>#{room.number}</span>
                        <span className="text-[9px] block text-slate-400 font-normal">{room.type}</span>
                      </div>
                      <span className="text-[9px] font-bold text-slate-500">F{room.floor}</span>
                    </div>

                    {/* 14 Date cells container with booking bars */}
                    <div className="col-span-14 grid grid-cols-14 h-full relative">
                      {/* Grid background lines */}
                      {TAPE_DATES.map((d, dIdx) => (
                        <div
                          key={dIdx}
                          className={`col-span-1 border-r border-slate-100 h-full ${
                            d.isToday ? 'bg-teal-50/30' : d.isWeekend ? 'bg-slate-50/40' : ''
                          }`}
                        ></div>
                      ))}

                      {/* Mock Booking Bars overlaying the grid */}
                      {room.number === '302' && (
                        <div
                          onClick={() =>
                            setSelectedBooking({
                              id: 'HTL-9402',
                              guest: 'Ramesh Kothari',
                              room: '302',
                              span: '09 Oct – 11 Oct (2N)',
                              balance: 4794,
                              source: 'Direct Walk-in'
                            })
                          }
                          style={{ left: '7.14%', width: '14.28%' }}
                          className="absolute top-1.5 bottom-1.5 rounded-lg bg-teal-600 text-white px-2 py-1 text-[11px] font-bold shadow-sm flex items-center justify-between cursor-pointer hover:bg-teal-700 transition-all z-5"
                        >
                          <span className="truncate">Ramesh Kothari (2N)</span>
                          <span className="text-[9px] bg-teal-800 px-1 rounded">₹4,794</span>
                        </div>
                      )}

                      {room.number === '105' && (
                        <div
                          onClick={() =>
                            setSelectedBooking({
                              id: 'HTL-9403',
                              guest: 'Priya Sundaram',
                              room: '105',
                              span: '08 Oct – 11 Oct (3N)',
                              balance: 0,
                              source: 'MakeMyTrip'
                            })
                          }
                          style={{ left: '0%', width: '21.42%' }}
                          className="absolute top-1.5 bottom-1.5 rounded-lg bg-rose-600 text-white px-2 py-1 text-[11px] font-bold shadow-sm flex items-center justify-between cursor-pointer hover:bg-rose-700 transition-all z-5"
                        >
                          <span className="truncate">Priya Sundaram (MMT - 3N)</span>
                          <span className="text-[9px] bg-rose-800 px-1 rounded">Paid</span>
                        </div>
                      )}

                      {room.number === '109' && (
                        <div
                          onClick={() =>
                            setSelectedBooking({
                              id: 'HTL-9404',
                              guest: 'Dr. Arvind Rao',
                              room: '109',
                              span: '09 Oct – 12 Oct (3N)',
                              balance: 0,
                              source: 'Website Engine'
                            })
                          }
                          style={{ left: '7.14%', width: '21.42%' }}
                          className="absolute top-1.5 bottom-1.5 rounded-lg bg-indigo-600 text-white px-2 py-1 text-[11px] font-bold shadow-sm flex items-center justify-between cursor-pointer hover:bg-indigo-700 transition-all z-5"
                        >
                          <span className="truncate">Dr. Arvind Rao (3N)</span>
                          <span className="text-[9px] bg-indigo-800 px-1 rounded">Paid</span>
                        </div>
                      )}

                      {room.number === '307' && (
                        <div
                          onClick={() =>
                            setSelectedBooking({
                              id: 'HTL-9418',
                              guest: 'Aditya Singhania',
                              room: '307',
                              span: '09 Oct – 14 Oct (5N)',
                              balance: 0,
                              source: 'Corporate VIP'
                            })
                          }
                          style={{ left: '7.14%', width: '35.7%' }}
                          className="absolute top-1.5 bottom-1.5 rounded-lg bg-purple-600 text-white px-2 py-1 text-[11px] font-bold shadow-sm flex items-center justify-between cursor-pointer hover:bg-purple-700 transition-all z-5"
                        >
                          <span className="truncate">Aditya Singhania (Royal Penthouse - 5N)</span>
                          <span className="text-[9px] bg-purple-800 px-1 rounded">VIP</span>
                        </div>
                      )}

                      {room.number === '204' && (
                        <div
                          style={{ left: '7.14%', width: '14.28%' }}
                          className="absolute top-1.5 bottom-1.5 rounded-lg bg-teal-600 text-white px-2 py-1 text-[11px] font-bold shadow-sm flex items-center justify-between cursor-pointer hover:bg-teal-700 transition-all z-5"
                        >
                          <span className="truncate">Manish Verma (2N)</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Booking Quick Inspector Modal when clicking a bar */}
      {selectedBooking && (
        <div className="fixed bottom-6 right-8 z-50 rounded-2xl bg-slate-900 text-white p-5 shadow-2xl border border-teal-500/40 w-96 animate-in slide-in-from-bottom-5 space-y-3">
          <div className="flex items-start justify-between border-b border-slate-800 pb-2">
            <div>
              <span className="font-mono text-xs text-teal-400">{selectedBooking.id}</span>
              <h4 className="text-base font-black text-white">{selectedBooking.guest}</h4>
            </div>
            <button
              onClick={() => setSelectedBooking(null)}
              className="text-slate-400 hover:text-white"
            >
              ✕
            </button>
          </div>

          <div className="text-xs space-y-1.5 text-slate-300">
            <div className="flex justify-between">
              <span className="text-slate-400">Assigned Unit:</span>
              <span className="font-bold text-white">Room #{selectedBooking.room}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Stay Duration:</span>
              <span className="font-bold text-white">{selectedBooking.span}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Channel Source:</span>
              <span className="font-bold text-white">{selectedBooking.source}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Folio Balance:</span>
              <span className="font-black text-rose-400">₹{selectedBooking.balance}</span>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-800 flex items-center gap-2">
            <Link
              to={`/hotel/bookings/${selectedBooking.id}`}
              className="flex-1 rounded-xl bg-teal-600 text-center py-2 text-xs font-black text-white hover:bg-teal-500"
            >
              Open Dossier
            </Link>
            <Link
              to={`/hotel/bookings/${selectedBooking.id}/folio`}
              className="flex-1 rounded-xl bg-slate-800 text-center py-2 text-xs font-bold text-slate-200 hover:bg-slate-700"
            >
              Folio Checkout
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
