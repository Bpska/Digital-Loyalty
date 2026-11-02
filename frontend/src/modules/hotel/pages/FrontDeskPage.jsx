import React, { useState, useMemo, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Hotel,
  Calendar,
  CalendarDays,
  Clock,
  User,
  Users,
  Search,
  Plus,
  DoorOpen,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  ReceiptIndianRupee,
  Moon,
  Layers,
  BedDouble,
  Phone,
  FileText,
  Key,
  ShieldCheck,
  Luggage,
  X,
  ExternalLink,
  Loader2
} from 'lucide-react';
import HotelNavHeader from '@/modules/hotel/components/HotelNavHeader';
import { hotelApi } from '@/modules/hotel/api/hotelApi';

export default function HotelFrontDeskPage() {
  const navigate = useNavigate();
  const [currentDate, setCurrentDate] = useState('Today');
  const [activeFloorFilter, setActiveFloorFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [isWalkInModalOpen, setIsWalkInModalOpen] = useState(false);
  const [isChargeModalOpen, setIsChargeModalOpen] = useState(false);
  const [rooms, setRooms] = useState([]);
  const [toastMessage, setToastMessage] = useState(null);
  const [properties, setProperties] = useState([]);

  useEffect(() => {
    async function loadHotelRooms() {
      try {
        const props = await hotelApi.getProperties();
        const list = Array.isArray(props) ? props : (props?.data || []);
        setProperties(list);
        if (list && list.length > 0) {
          const full = await hotelApi.getProperty(list[0].id);
          if (full?.rooms && full.rooms.length > 0) {
            setRooms(full.rooms.map(r => ({
              id: r.id,
              roomNumber: r.number || r.roomNumber,
              type: r.roomType?.name || 'Deluxe',
              floor: r.floor || 1,
              status: r.status || 'AVAILABLE',
              tariff: Number(r.basePrice || 3200),
              guestName: null,
              ...r
            })));
          }
        }
      } catch (err) {
        console.warn('Could not load hotel rooms:', err);
      }
    }
    loadHotelRooms();
  }, []);

  // New charge form state
  const [chargeForm, setChargeForm] = useState({
    roomNumber: '302',
    category: 'Restaurant Dining',
    description: 'Room Service Dinner KOT #114',
    amount: '650',
    sacCode: 'SAC 996331'
  });

  // Walk-in form state
  const [walkInForm, setWalkInForm] = useState({
    guestName: '',
    phone: '',
    roomType: 'DLX-IND',
    roomNumber: '106',
    nights: 1,
    advancePaid: '3200'
  });

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const filteredRooms = useMemo(() => {
    return rooms.filter((r) => {
      const matchFloor = activeFloorFilter === 'ALL' || r.floor === Number(activeFloorFilter);
      const matchStatus = statusFilter === 'ALL' || r.status === statusFilter;
      return matchFloor && matchStatus;
    });
  }, [rooms, activeFloorFilter, statusFilter]);

  // Group rooms by floor
  const roomsByFloor = useMemo(() => {
    const grouped = { 1: [], 2: [], 3: [] };
    filteredRooms.forEach((r) => {
      const floorNum = r.floor || 1;
      if (!grouped[floorNum]) grouped[floorNum] = [];
      grouped[floorNum].push(r);
    });
    return grouped;
  }, [filteredRooms]);

  // Stats calculation
  const totalOccupied = rooms.filter((r) => r.status === 'OCCUPIED').length;
  const totalVacantClean = rooms.filter((r) => r.status === 'VACANT_CLEAN' || r.status === 'AVAILABLE').length;
  const totalDirty = rooms.filter((r) => r.status === 'DIRTY' || r.status === 'CLEANING').length;
  const totalMaintenance = rooms.filter((r) => r.status === 'MAINTENANCE').length;
  const occupancyPercent = rooms.length > 0 ? ((totalOccupied / rooms.length) * 100).toFixed(1) : '0.0';

  const getStatusStyle = (status) => {
    switch (status) {
      case 'OCCUPIED':
        return {
          bg: 'bg-teal-50 border-teal-200 text-teal-800',
          badge: 'bg-teal-700 text-white',
          label: 'Occupied',
          dot: 'bg-teal-600'
        };
      case 'VACANT_CLEAN':
        return {
          bg: 'bg-emerald-50 border-emerald-200 text-emerald-800',
          badge: 'bg-emerald-600 text-white',
          label: 'Vacant Clean',
          dot: 'bg-emerald-500'
        };
      case 'DIRTY':
      case 'CLEANING':
        return {
          bg: 'bg-amber-50 border-amber-200 text-amber-800',
          badge: 'bg-amber-600 text-white',
          label: status === 'CLEANING' ? 'Cleaning' : 'Dirty / Housekeeping',
          dot: 'bg-amber-500'
        };
      case 'MAINTENANCE':
        return {
          bg: 'bg-rose-50 border-rose-200 text-rose-800',
          badge: 'bg-rose-700 text-white',
          label: 'Out of Order',
          dot: 'bg-rose-600'
        };
      default:
        return {
          bg: 'bg-slate-50 border-slate-200 text-slate-800',
          badge: 'bg-slate-600 text-white',
          label: status,
          dot: 'bg-slate-400'
        };
    }
  };

  const handlePostCharge = (e) => {
    e.preventDefault();
    showToast(`Posted ₹${chargeForm.amount} charge to Room ${chargeForm.roomNumber}`);
    setIsChargeModalOpen(false);
  };

  const handleWalkInSubmit = (e) => {
    e.preventDefault();
    if (!walkInForm.guestName || !walkInForm.phone) return;
    
    // Allocate room
    setRooms((prev) =>
      prev.map((r) =>
        r.number === walkInForm.roomNumber
          ? {
              ...r,
              status: 'OCCUPIED',
              guest: walkInForm.guestName,
              bookingId: `HTL-94${Math.floor(Math.random() * 80 + 20)}`,
              checkOut: 'Tomorrow, 11:00 AM'
            }
          : r
      )
    );
    showToast(`Checked in ${walkInForm.guestName} to Room ${walkInForm.roomNumber}!`);
    setIsWalkInModalOpen(false);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-20 right-8 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-2xl border border-teal-500/30 animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="h-5 w-5 text-teal-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Header */}
      <HotelNavHeader
        title="Hotel Front Desk & Room Grid"
        subtitle="Live multi-floor room occupancy, guest check-in/out folios, quick walk-in reservation, and desk shift operations."
        actionSlot={
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setIsChargeModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-700 border border-slate-700 transition-colors"
            >
              <ReceiptIndianRupee className="h-4 w-4 text-amber-400" />
              <span>Folio Charge</span>
            </button>
            <button
              onClick={() => showToast('Night Audit started for 09 Oct shift! Revenue & GST ledgers closed.')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-700 border border-slate-700 transition-colors"
            >
              <Moon className="h-4 w-4 text-purple-400" />
              <span>Night Audit</span>
            </button>
            <button
              onClick={() => setIsWalkInModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-teal-600/20 hover:bg-teal-500 transition-all"
            >
              <Plus className="h-4 w-4" />
              <span>New Reservation</span>
              <kbd className="ml-1 rounded bg-teal-700/60 px-1 py-0.5 text-[10px] font-mono">N</kbd>
            </button>
          </div>
        }
      />

      {/* Operational Controls & Date Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-2xl bg-white p-4 shadow-sm border border-slate-200">
        <div className="flex flex-wrap items-center gap-3">
          {/* Date Navigator */}
          <div className="inline-flex items-center rounded-xl bg-slate-100 p-1 border border-slate-200">
            <button
              onClick={() => setCurrentDate('Wed, 8 Oct 2026')}
              className="flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-600 hover:bg-white hover:text-slate-900 transition-all"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Prev</span>
            </button>
            <div className="flex items-center gap-2 border-x border-slate-200 px-3 py-1">
              <Calendar className="h-4 w-4 text-teal-600" />
              <span className="text-xs font-extrabold text-slate-900">{currentDate}</span>
              <span className="rounded bg-teal-100 px-1.5 py-0.5 text-[10px] font-extrabold text-teal-800">Today</span>
            </div>
            <button
              onClick={() => setCurrentDate('Fri, 10 Oct 2026')}
              className="flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-600 hover:bg-white hover:text-slate-900 transition-all"
            >
              <span>Next</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Quick Route Buttons */}
          <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 border border-slate-200">
            <button
              className="rounded-lg bg-white px-3 py-1.5 text-xs font-extrabold text-teal-700 shadow-xs"
            >
              Room Grid Matrix
            </button>
            <Link
              to="/hotel/front-desk/today"
              className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 transition-colors"
            >
              <Luggage className="h-3.5 w-3.5 text-slate-500" />
              <span>Arrivals & Departures</span>
              <span className="rounded-full bg-amber-500 px-1.5 py-0.2 text-[10px] font-extrabold text-white">8</span>
            </Link>
            <Link
              to="/hotel/housekeeping"
              className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 transition-colors"
            >
              <Sparkles className="h-3.5 w-3.5 text-slate-500" />
              <span>Housekeeping</span>
            </Link>
          </div>
        </div>

        {/* Shift Badge & Floor Selector */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-1.5 border border-slate-200">
            <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></div>
            <div className="text-left">
              <div className="text-xs font-black text-slate-900 leading-none">Sunita Mohanty</div>
              <div className="text-[10px] font-bold text-slate-500">Front Desk Shift A</div>
            </div>
          </div>

          {/* Floor filter */}
          <div className="flex items-center gap-1 text-xs font-bold text-slate-600">
            <span>Floor:</span>
            {['ALL', '1', '2', '3'].map((fl) => (
              <button
                key={fl}
                onClick={() => setActiveFloorFilter(fl)}
                className={`rounded-lg px-2.5 py-1 transition-all ${
                  activeFloorFilter === fl
                    ? 'bg-slate-900 text-white font-extrabold'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                {fl === 'ALL' ? 'All' : `F${fl}`}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Live Occupancy KPI Tape */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
        {/* KPI 1 */}
        <div className="rounded-2xl bg-white p-4 shadow-sm border border-slate-200">
          <div className="flex items-center justify-between text-slate-500 text-[11px] font-black uppercase tracking-wider">
            <span>Occupancy</span>
            <Hotel className="h-4 w-4 text-teal-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900">{occupancyPercent}%</span>
            <span className="text-xs font-bold text-slate-500">{totalOccupied} / {rooms.length}</span>
          </div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div className="h-full rounded-full bg-teal-600" style={{ width: `${occupancyPercent}%` }}></div>
          </div>
        </div>

        {/* KPI 2 */}
        <div className="rounded-2xl bg-white p-4 shadow-sm border border-slate-200">
          <div className="flex items-center justify-between text-slate-500 text-[11px] font-black uppercase tracking-wider">
            <span>Vacant Clean</span>
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500"></span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-emerald-600">{String(totalVacantClean).padStart(2, '0')}</span>
            <span className="text-xs font-bold text-slate-500">Ready</span>
          </div>
          <div className="mt-2 text-[10px] font-black text-emerald-700 flex items-center gap-1">
            <CheckCircle2 className="h-3 w-3" /> Ready for Walk-in
          </div>
        </div>

        {/* KPI 3 */}
        <div className="rounded-2xl bg-white p-4 shadow-sm border border-slate-200">
          <div className="flex items-center justify-between text-slate-500 text-[11px] font-black uppercase tracking-wider">
            <span>Housekeeping</span>
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500"></span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-amber-600">{String(totalDirty).padStart(2, '0')}</span>
            <span className="text-xs font-bold text-slate-500">In Progress</span>
          </div>
          <div className="mt-2 text-[10px] font-bold text-slate-500">
            Anita & Subrat on duty
          </div>
        </div>

        {/* KPI 4 */}
        <div className="rounded-2xl bg-white p-4 shadow-sm border border-slate-200">
          <div className="flex items-center justify-between text-slate-500 text-[11px] font-black uppercase tracking-wider">
            <span>Maintenance</span>
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500"></span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-rose-600">{String(totalMaintenance).padStart(2, '0')}</span>
            <span className="text-xs font-bold text-slate-500">Out of Order</span>
          </div>
          <div className="mt-2 text-[10px] font-bold text-rose-700">
            Room 108 & 208
          </div>
        </div>

        {/* KPI 5 */}
        <div className="rounded-2xl bg-white p-4 shadow-sm border border-slate-200">
          <div className="flex items-center justify-between text-slate-500 text-[11px] font-black uppercase tracking-wider">
            <span>Arrivals Today</span>
            <Luggage className="h-4 w-4 text-blue-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900">08</span>
            <span className="text-xs font-bold text-slate-500">Expected</span>
          </div>
          <div className="mt-2 text-[10px] font-extrabold text-blue-700">
            3 VIPs By 2:30 PM
          </div>
        </div>

        {/* KPI 6 */}
        <div className="rounded-2xl bg-white p-4 shadow-sm border border-slate-200">
          <div className="flex items-center justify-between text-slate-500 text-[11px] font-black uppercase tracking-wider">
            <span>Today's Folio</span>
            <ReceiptIndianRupee className="h-4 w-4 text-teal-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-2xl font-black text-slate-900">₹1,48,250</span>
          </div>
          <div className="mt-2 text-[10px] font-bold text-slate-500">
            ADR ₹3,901 • RevPAR ₹3,530
          </div>
        </div>
      </div>

      {/* Multi-Floor Room Matrix Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Room Grid */}
        <div className="lg:col-span-8 xl:col-span-8 space-y-6">
          {[1, 2, 3].map((floorNumber) => {
            if (activeFloorFilter !== 'ALL' && activeFloorFilter !== String(floorNumber)) return null;
            const floorRooms = roomsByFloor[floorNumber] || [];
            if (!floorRooms.length) return null;

            return (
              <div key={floorNumber} className="rounded-2xl bg-white p-5 shadow-sm border border-slate-200 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-teal-100 px-2 py-0.5 text-xs font-black text-teal-900">
                      Floor {floorNumber}
                    </span>
                    <h3 className="text-sm font-black text-slate-800">
                      {floorNumber === 1 && 'Ground & Coastal Garden Wing (Rooms 101–110)'}
                      {floorNumber === 2 && 'Premium Deluxe & Suites Wing (Rooms 201–210)'}
                      {floorNumber === 3 && 'Ocean View Balcony & Royal Penthouses (Rooms 301–308)'}
                    </h3>
                  </div>
                  <span className="text-xs font-bold text-slate-500">
                    {floorRooms.filter((r) => r.status === 'OCCUPIED').length} / {floorRooms.length} Occupied
                  </span>
                </div>

                {/* Rooms Cards Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3">
                  {floorRooms.map((room) => {
                    const style = getStatusStyle(room.status);
                    const isSelected = selectedRoom?.number === room.number;

                    return (
                      <div
                        key={room.number}
                        onClick={() => setSelectedRoom(room)}
                        className={`group relative rounded-xl border p-3 cursor-pointer transition-all ${style.bg} ${
                          isSelected ? 'ring-2 ring-teal-600 shadow-md scale-[1.02]' : 'hover:shadow-sm hover:scale-[1.01]'
                        }`}
                      >
                        {/* Top room header */}
                        <div className="flex items-center justify-between">
                          <span className="text-lg font-black text-slate-900 tracking-tight">
                            #{room.number}
                          </span>
                          <span className={`h-2 w-2 rounded-full ${style.dot}`}></span>
                        </div>

                        {/* Room type code */}
                        <div className="mt-1 text-[11px] font-bold text-slate-600 truncate">
                          {room.type}
                        </div>

                        {/* Guest / State info */}
                        <div className="mt-3 min-h-[38px] flex flex-col justify-end">
                          {room.status === 'OCCUPIED' ? (
                            <>
                              <div className="text-xs font-extrabold text-slate-900 truncate">
                                {room.guest}
                              </div>
                              <div className="flex items-center justify-between text-[10px] text-slate-500 mt-0.5">
                                <span>Out: {room.checkOut?.split(',')[0]}</span>
                                {room.balance > 0 && (
                                  <span className="font-extrabold text-rose-600">₹{room.balance}</span>
                                )}
                              </div>
                            </>
                          ) : room.status === 'VACANT_CLEAN' ? (
                            <div className="flex items-center gap-1 text-[11px] font-black text-emerald-700">
                              <CheckCircle2 className="h-3 w-3" />
                              <span>Ready</span>
                            </div>
                          ) : room.status === 'MAINTENANCE' ? (
                            <div className="text-[10px] font-bold text-rose-700 truncate" title={room.reason}>
                              {room.reason || 'Under Repair'}
                            </div>
                          ) : (
                            <div className="text-[10px] font-bold text-amber-700">
                              Housekeeping req.
                            </div>
                          )}
                        </div>

                        {/* Bottom Pill */}
                        <div className="mt-2.5 pt-2 border-t border-slate-200/60 flex items-center justify-between">
                          <span className="text-[9px] font-black uppercase tracking-wider text-slate-500">
                            {style.label}
                          </span>
                          {room.bookingId && (
                            <span className="text-[9px] font-mono font-bold text-slate-400">
                              {room.bookingId}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Room Inspection & Fast Action Side Panel */}
        <div className="lg:col-span-4 xl:col-span-4 sticky top-20 space-y-4">
          {selectedRoom ? (
            <div className="rounded-2xl bg-white p-5 shadow-md border border-slate-200 space-y-4">
              <div className="flex items-start justify-between border-b border-slate-100 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-2xl font-black text-slate-900">Room #{selectedRoom.number}</h3>
                    <span className="rounded-lg bg-teal-100 px-2 py-0.5 text-xs font-black text-teal-800">
                      Floor {selectedRoom.floor}
                    </span>
                  </div>
                  <p className="text-xs font-bold text-slate-500 mt-1">{selectedRoom.typeName}</p>
                </div>
                <button
                  onClick={() => setSelectedRoom(null)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Status Banner */}
              <div
                className={`rounded-xl p-3 flex items-center justify-between text-xs font-bold border ${
                  getStatusStyle(selectedRoom.status).bg
                }`}
              >
                <span>Current State</span>
                <span className={`px-2 py-0.5 rounded-full text-xs font-extrabold ${getStatusStyle(selectedRoom.status).badge}`}>
                  {getStatusStyle(selectedRoom.status).label}
                </span>
              </div>

              {/* Guest Profile & Folio Ledger if Occupied */}
              {selectedRoom.status === 'OCCUPIED' ? (
                <div className="space-y-3">
                  <div className="rounded-xl bg-slate-50 p-3 space-y-1.5 border border-slate-200">
                    <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">Primary Guest</div>
                    <div className="text-sm font-extrabold text-slate-900">{selectedRoom.guest}</div>
                    <div className="text-xs font-semibold text-slate-600 flex items-center gap-2">
                      <Phone className="h-3 w-3 text-slate-400" />
                      <span>+91 98210 44891</span>
                      <span className="rounded bg-amber-100 text-amber-800 px-1 py-0.2 text-[10px] font-black">Gold VIP</span>
                    </div>
                    <div className="text-xs font-semibold text-slate-600 flex items-center gap-2">
                      <Clock className="h-3 w-3 text-slate-400" />
                      <span>Checkout: {selectedRoom.checkOut}</span>
                    </div>
                  </div>

                  {/* Folio ledger snapshot */}
                  <div className="rounded-xl bg-slate-50 p-3 space-y-2 border border-slate-200">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-slate-500">Booking Ref</span>
                      <span className="font-mono text-slate-900">{selectedRoom.bookingId || 'HTL-9402'}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-slate-500">Tariff Incurred</span>
                      <span className="text-slate-900">₹6,400</span>
                    </div>
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-slate-500">In-Room Dining / Extras</span>
                      <span className="text-slate-900">₹1,570</span>
                    </div>
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-slate-500">Advance Paid</span>
                      <span className="text-emerald-700">-₹4,000</span>
                    </div>
                    <div className="border-t border-slate-200 pt-2 flex items-center justify-between text-sm font-black">
                      <span className="text-slate-900">Balance Due</span>
                      <span className="text-rose-600">₹{selectedRoom.balance || 3970}</span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="space-y-2 pt-2">
                    <button
                      onClick={() => {
                        setChargeForm((prev) => ({ ...prev, roomNumber: selectedRoom.number }));
                        setIsChargeModalOpen(true);
                      }}
                      className="w-full flex items-center justify-center gap-2 rounded-xl bg-slate-100 hover:bg-slate-200 py-2.5 text-xs font-extrabold text-slate-900 transition-colors"
                    >
                      <ReceiptIndianRupee className="h-4 w-4 text-teal-600" />
                      <span>Post Room Charge</span>
                    </button>

                    <Link
                      to={`/hotel/bookings/${selectedRoom.bookingId || 'HTL-9402'}/folio`}
                      className="w-full flex items-center justify-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-700 py-2.5 text-xs font-extrabold text-white shadow-sm transition-all"
                    >
                      <CreditCard className="h-4 w-4" />
                      <span>Check-out & Settle Folio</span>
                    </Link>

                    <Link
                      to={`/hotel/bookings/${selectedRoom.bookingId || 'HTL-9402'}`}
                      className="w-full flex items-center justify-center gap-2 rounded-xl border border-slate-200 hover:bg-slate-50 py-2 text-xs font-bold text-slate-700 transition-colors"
                    >
                      <FileText className="h-3.5 w-3.5 text-slate-500" />
                      <span>Full Guest Booking Dossier</span>
                    </Link>
                  </div>
                </div>
              ) : selectedRoom.status === 'VACANT_CLEAN' ? (
                <div className="space-y-3">
                  <p className="text-xs font-semibold text-slate-600 leading-relaxed">
                    This unit is inspected and cleaned by Housekeeping. Available for immediate guest check-in or walk-in allotment.
                  </p>
                  <button
                    onClick={() => {
                      setWalkInForm((prev) => ({ ...prev, roomNumber: selectedRoom.number }));
                      setIsWalkInModalOpen(true);
                    }}
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-700 py-3 text-xs font-extrabold text-white shadow-md transition-all"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Check-in Walk-in Guest Now</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs font-semibold text-slate-600 leading-relaxed">
                    Room is marked as {selectedRoom.status}. Check Housekeeping Board to expedite turn-down.
                  </p>
                  <button
                    onClick={() => {
                      setRooms((prev) =>
                        prev.map((r) =>
                          r.number === selectedRoom.number
                            ? { ...r, status: 'VACANT_CLEAN', houseStatus: 'CLEAN' }
                            : r
                        )
                      );
                      setSelectedRoom((prev) => ({ ...prev, status: 'VACANT_CLEAN' }));
                      showToast(`Room #${selectedRoom.number} marked as Vacant Clean!`);
                    }}
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 py-2.5 text-xs font-extrabold text-white transition-all"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>Mark as Cleaned & Inspected</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-2xl border-2 border-dashed border-slate-200 p-8 text-center bg-slate-50/50">
              <DoorOpen className="h-10 w-10 text-slate-300 mx-auto mb-2" />
              <h4 className="text-sm font-black text-slate-700">Select any Room Card</h4>
              <p className="text-xs font-semibold text-slate-500 mt-1">
                Click any room block in the multi-floor grid to view guest details, balance ledger, or trigger rapid checkout.
              </p>
            </div>
          )}

          {/* Quick Operations Guide Card */}
          <div className="rounded-2xl bg-gradient-to-br from-slate-900 to-slate-800 p-4 text-white shadow-sm space-y-3">
            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-teal-400">
              <Key className="h-4 w-4" /> Front Desk Shortcuts
            </div>
            <div className="space-y-1.5 text-xs text-slate-300 font-semibold">
              <div className="flex items-center justify-between">
                <span>[N]</span>
                <span className="text-white">Walk-in Reservation</span>
              </div>
              <div className="flex items-center justify-between">
                <span>[F2]</span>
                <span className="text-white">Quick Billing / POS</span>
              </div>
              <div className="flex items-center justify-between">
                <span>[Ctrl+K]</span>
                <span className="text-white">Global Search Room/Guest</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL 1: New Walk-in / Reservation Modal */}
      {isWalkInModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 space-y-5 animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-xl font-black text-slate-900">New Guest Walk-in Check-in</h3>
                <p className="text-xs font-bold text-slate-500">Fast guest intake & instant room allotment</p>
              </div>
              <button
                onClick={() => setIsWalkInModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleWalkInSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Primary Guest Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Rahul Patnaik"
                  value={walkInForm.guestName}
                  onChange={(e) => setWalkInForm({ ...walkInForm, guestName: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Mobile Phone (+91) *</label>
                  <input
                    type="tel"
                    required
                    placeholder="98450 11223"
                    value={walkInForm.phone}
                    onChange={(e) => setWalkInForm({ ...walkInForm, phone: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Stay Duration</label>
                  <select
                    value={walkInForm.nights}
                    onChange={(e) => setWalkInForm({ ...walkInForm, nights: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                  >
                    <option value={1}>1 Night (Tomorrow)</option>
                    <option value={2}>2 Nights</option>
                    <option value={3}>3 Nights</option>
                    <option value={5}>5 Nights</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Room Allotment</label>
                  <select
                    value={walkInForm.roomNumber}
                    onChange={(e) => setWalkInForm({ ...walkInForm, roomNumber: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                  >
                    {rooms
                      .filter((r) => r.status === 'VACANT_CLEAN')
                      .map((r) => (
                        <option key={r.number} value={r.number}>
                          Room #{r.number} ({r.type} - Floor {r.floor})
                        </option>
                      ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Advance Deposit (₹)</label>
                  <input
                    type="number"
                    value={walkInForm.advancePaid}
                    onChange={(e) => setWalkInForm({ ...walkInForm, advancePaid: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="rounded-xl bg-teal-50 p-3 text-xs font-semibold text-teal-800 border border-teal-200 flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-teal-600 shrink-0" />
                <span>GSTIN and Aadhaar KYC will be automatically flagged for verification upon check-in.</span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsWalkInModalOpen(false)}
                  className="rounded-xl px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-extrabold text-white shadow-lg shadow-teal-600/20 hover:bg-teal-500 transition-all"
                >
                  Confirm Check-in
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Folio Charge Modal */}
      {isChargeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 space-y-5 animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-xl font-black text-slate-900">Post Room Charge</h3>
                <p className="text-xs font-bold text-slate-500">Attach dining, laundry or minibar charge to guest folio</p>
              </div>
              <button
                onClick={() => setIsChargeModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handlePostCharge} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Target In-House Room</label>
                <select
                  value={chargeForm.roomNumber}
                  onChange={(e) => setChargeForm({ ...chargeForm, roomNumber: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                >
                  {rooms
                    .filter((r) => r.status === 'OCCUPIED')
                    .map((r) => (
                      <option key={r.number} value={r.number}>
                        Room #{r.number} - {r.guest}
                      </option>
                    ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Department / Category</label>
                <select
                  value={chargeForm.category}
                  onChange={(e) => setChargeForm({ ...chargeForm, category: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                >
                  <option value="Restaurant Dining">In-Room Dining (KOT / Restaurant)</option>
                  <option value="Laundry">Laundry & Dry Cleaning</option>
                  <option value="Minibar">Minibar & Refreshments</option>
                  <option value="Airport Cab">Airport Cab Transfer</option>
                  <option value="Late Checkout">Late Check-out Fee</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Line Item Description</label>
                <input
                  type="text"
                  required
                  value={chargeForm.description}
                  onChange={(e) => setChargeForm({ ...chargeForm, description: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Amount (₹) *</label>
                  <input
                    type="number"
                    required
                    value={chargeForm.amount}
                    onChange={(e) => setChargeForm({ ...chargeForm, amount: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">GST SAC Code</label>
                  <input
                    type="text"
                    disabled
                    value={chargeForm.sacCode}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-semibold text-slate-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsChargeModalOpen(false)}
                  className="rounded-xl px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-extrabold text-white shadow-lg shadow-teal-600/20 hover:bg-teal-500 transition-all"
                >
                  Post to Folio
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
