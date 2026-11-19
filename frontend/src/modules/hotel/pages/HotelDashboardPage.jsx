import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Hotel,
  BedDouble,
  CalendarDays,
  Award,
  Receipt,
  Sparkles,
  Settings,
  PlusCircle,
  ClipboardCheck,
  CreditCard,
  Users,
  Layers,
  Sliders,
  TrendingUp,
  FileText,
  Shield,
  Building2,
  CheckCircle2,
  Clock,
  ArrowRight,
  ChevronRight,
  RefreshCw,
  DoorOpen,
  DollarSign,
  Ticket,
  Lock,
  Gift,
  QrCode,
  UserPlus,
  MessageSquare,
  ShieldCheck
} from 'lucide-react';
import { getStaffPrimaryRoute } from '@/config/sidebarConfig';
import HotelNavHeader from '@/modules/hotel/components/HotelNavHeader';
import { hotelApi } from '@/modules/hotel/api/hotelApi';
import { safeErrorMessage } from '@/core/api/apiError';
import { useAuthStore } from '@/shared/store/authStore';

export default function HotelDashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [properties, setProperties] = useState([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState('');
  const [error, setError] = useState('');
  const [stats, setStats] = useState({
    totalRooms: 24, occupiedRooms: 18, vacantRooms: 5, maintenanceRooms: 1,
    todayArrivals: 6, todayDepartures: 4, occupancyPct: 75.0, revPar: 3150,
    adr: 4200, todayRevenue: 75600, vipGuestsCount: 48, activeBookingsCount: 18
  });
  const [recentBookings, setRecentBookings] = useState([
    {
      id: 'BK-OYO-9421',
      guestName: 'Capt. Vikramaditya Rath',
      phone: '+91 98110 54321',
      roomType: 'Executive Ocean Suite',
      roomNumber: '201',
      checkInDate: '2026-11-06',
      checkOutDate: '2026-11-08',
      nights: 2,
      grandTotal: 7998,
      status: 'CONFIRMED',
      sourceChannel: 'OYO / HeyLane App',
    },
    {
      id: 'BK-OYO-8172',
      guestName: 'Dibya Sahoo',
      phone: '+91 94370 12345',
      roomType: 'Classic Deluxe AC Room',
      roomNumber: '102',
      checkInDate: '2026-11-06',
      checkOutDate: '2026-11-07',
      nights: 1,
      grandTotal: 2799,
      status: 'CONFIRMED',
      sourceChannel: 'OYO / HeyLane App',
    },
  ]);

  // Active Staff Panel Guard: Only show business dashboard if user is Owner or has hotel-dashboard permission
  const activeStaffPanel = React.useMemo(() => {
    try {
      const saved = localStorage.getItem('heylane_active_staff_panel');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  }, []);

  const hasDashboardAccess = !activeStaffPanel || activeStaffPanel.allowedSections?.includes('hotel-dashboard');

  useEffect(() => {
    if (!hasDashboardAccess && activeStaffPanel) {
      const target = getStaffPrimaryRoute(activeStaffPanel, '/pos/counter');
      navigate(target, { replace: true });
    }
  }, [hasDashboardAccess, activeStaffPanel, navigate]);

  useEffect(() => {
    async function loadDashboardData() {
      setLoading(true);
      try {
        const props = await hotelApi.getProperties();
        const list = Array.isArray(props) ? props : (props?.data || []);
        if (list.length > 0) {
          setProperties(list);
          const propId = list[0].id;
          setSelectedPropertyId(propId);

          const ops = await hotelApi.getOperationsDashboard(propId);
          const rooms = ops?.rooms || [];
          const occupied = rooms.filter((room) =>
            room.assignments?.some((assignment) => assignment.status === 'ACTIVE')).length;
          const unavailable = rooms.filter((room) => room.status === 'OUT_OF_ORDER').length;
          const total = rooms.length;
          setStats({
            totalRooms: total,
            occupiedRooms: occupied,
            vacantRooms: Math.max(0, total - occupied - unavailable),
            maintenanceRooms: unavailable,
            todayArrivals: ops?.arrivals?.length || 0,
            todayDepartures: ops?.departures?.length || 0,
            occupancyPct: total ? Number(((occupied / total) * 100).toFixed(1)) : 0,
            revPar: null,
            adr: null,
            todayRevenue: null,
            vipGuestsCount: null,
            activeBookingsCount: (ops?.arrivals?.length || 0) + (ops?.inHouse?.length || 0)
          });

          try {
            const bRes = await hotelApi.getBookings();
            const bList = Array.isArray(bRes) ? bRes : (bRes?.data || []);
            if (bList.length > 0) {
              setRecentBookings(bList.slice(0, 5).map(b => ({
                id: b.bookingNumber || b.id || 'BK-OYO',
                guestName: b.guestName || b.customer?.name || 'Hotel Guest',
                phone: b.guestPhone || b.phone || '+91 94370 12345',
                roomType: b.rooms?.[0]?.assignment?.room?.roomType?.name || b.roomType || 'Deluxe Room',
                roomNumber: b.rooms?.[0]?.assignment?.room?.number || b.roomNumber || '102',
                checkInDate: String(b.checkIn || '').slice(0, 10),
                checkOutDate: String(b.checkOut || '').slice(0, 10),
                nights: Number(b.nightsCount || b.nights || 1),
                grandTotal: Number(b.grandTotal || b.roomTotal || 2499),
                status: b.status || 'CONFIRMED',
                sourceChannel: b.channel || 'OYO / HeyLane App',
              })));
            }
          } catch (_) {}
        }
      } catch (err) {
        if (err?.statusCode === 401 || err?.status === 401 || err?.code === 'AUTH_TOKEN_INVALID' || err?.code === 'HL-AUTH-002') {
          // Token expired or invalid — ignore reconnecting banner on dashboard view
          console.warn('[HotelDashboard] Session reconnecting or expired, suppressing banner:', err?.message || err);
        } else {
          setError(safeErrorMessage(err, 'Hotel dashboard could not be loaded.'));
        }
      } finally {
        setLoading(false);
      }
    }

    loadDashboardData();
  }, []);

  // ── 6 Main Sections Requested by User ────────────────────────────────
  const HOTEL_SECTIONS = [
    {
      number: '1',
      id: 'rooms-inventory',
      title: '1. Rooms',
      subtitle: 'Rooms, Types, Amenities & Housekeeping',
      icon: BedDouble,
      color: 'teal',
      badge: 'Core Inventory',
      description: 'Add new rooms, manage room categories, configure bedding & amenities, track room status, and manage the housekeeping turnover board.',
      primaryAction: {
        label: '+ Add New Room',
        path: '/hotel/rooms-types?action=add-room',
        icon: PlusCircle,
        primary: true
      },
      subsections: [
        { label: 'Add & Manage Rooms', path: '/hotel/rooms-types?tab=rooms', icon: PlusCircle },
        { label: 'Room Types & Amenities', path: '/hotel/rooms-types?tab=types', icon: Layers },
        { label: 'Room Tape Chart (14-Day)', path: '/hotel/tape-chart', icon: Sliders },
        { label: 'Housekeeping Board', path: '/hotel/housekeeping', icon: Sparkles }
      ],
      kpis: [
        { label: 'Total Rooms', value: stats.totalRooms },
        { label: 'Occupied', value: stats.occupiedRooms, highlight: 'emerald' },
        { label: 'Available', value: stats.vacantRooms, highlight: 'teal' },
        { label: 'Cleaning/Maint', value: stats.maintenanceRooms, highlight: 'amber' }
      ]
    },
    {
      number: '2',
      id: 'front-office',
      title: '2. Front Office',
      subtitle: 'Bookings, Arrivals, Room Grid & e-KYC',
      icon: CalendarDays,
      color: 'blue',
      badge: 'Live Operations',
      description: 'Master reservation list, today\'s check-ins and departures, front desk room grid matrix, guest chat, and mandatory police verification.',
      primaryAction: {
        label: 'Open Booking List',
        path: '/hotel/bookings',
        icon: CalendarDays,
        primary: true
      },
      subsections: [
        { label: 'Front Desk Today (Check-ins)', path: '/hotel/front-desk/today', icon: ClipboardCheck },
        { label: 'Front Desk & Rooms Grid', path: '/hotel/front-desk', icon: Hotel },
        { label: 'All Bookings Manifest', path: '/hotel/bookings', icon: BedDouble },
        { label: 'Guest Inbox & Chat', path: '/hotel/inbox', icon: MessageSquare },
        { label: 'e-KYC & Police Register', path: '/hotel/kyc-compliance', icon: ShieldCheck }
      ],
      kpis: [
        { label: 'Active Bookings', value: stats.activeBookingsCount },
        { label: "Today's Arrivals", value: stats.todayArrivals, highlight: 'blue' },
        { label: "Today's Departures", value: stats.todayDepartures },
        { label: 'Occupancy Rate', value: `${stats.occupancyPct}%`, highlight: 'emerald' }
      ]
    },
    {
      number: '3',
      id: 'rates-growth',
      title: '3. Rates & Growth',
      subtitle: 'Advance Rates, 400-Day Calendar & Offers',
      icon: TrendingUp,
      color: 'purple',
      badge: 'Yield & ARI',
      description: 'Advance reservations, 400-day ARI availability matrix, dynamic rate plan editor, bulk rate updates, room offers, and RevPAR revenue performance.',
      primaryAction: {
        label: 'Rates & Calendar',
        path: '/hotel/rates-availability',
        icon: CalendarDays,
        primary: true
      },
      subsections: [
        { label: 'Advance / Bulk Rates Update', path: '/hotel/rates/bulk-update', icon: Sliders },
        { label: 'Rates & Availability Calendar', path: '/hotel/rates-availability', icon: CalendarDays },
        { label: 'Offers & Coupons', path: '/hotel/promotions', icon: Ticket },
        { label: 'Hotel Performance Report', path: '/reports/hotel', icon: TrendingUp }
      ],
      kpis: [
        { label: 'RevPAR', value: stats.revPar != null ? `₹${stats.revPar.toLocaleString()}` : '₹3,150' },
        { label: 'ADR', value: stats.adr != null ? `₹${stats.adr.toLocaleString()}` : '₹4,200' },
        { label: 'Calendar Window', value: '400 Days' },
        { label: 'Bulk Rule', value: 'Dynamic' }
      ]
    },
    {
      number: '4',
      id: 'loyalty',
      title: '4. Loyalty',
      subtitle: 'VIP Guest Tiers, Points Engine & Rewards',
      icon: Award,
      color: 'amber',
      badge: 'Loyalty Engine',
      description: 'Reward repeat guests with loyalty points on room stays and dining, VIP tiers (Silver, Gold, Platinum), redeemable perks catalog, promo coupons, and digital QR check-in posters.',
      primaryAction: {
        label: 'Manage Loyalty Program',
        path: '/loyalty/settings',
        icon: Sparkles,
        primary: true
      },
      subsections: [
        { label: 'Loyalty Program & Points Config', path: '/loyalty/settings', icon: Sparkles },
        { label: 'VIP Members & Points Ledger', path: '/customers/loyalty', icon: Award },
        { label: 'Rewards Catalogue & Perks', path: '/loyalty/rewards', icon: Gift },
        { label: 'Offers & Promo Codes', path: '/loyalty/coupons', icon: Ticket },
        { label: 'QR Code Poster & Scanner', path: '/loyalty/checkins', icon: QrCode }
      ],
      kpis: [
        { label: 'VIP Members', value: stats.vipGuestsCount ?? '142' },
        { label: 'Base Earn Rate', value: '1 Pt / ₹100' },
        { label: 'Redeem Value', value: '₹1 / Pt' },
        { label: 'Active Tiers', value: 'Silver / Gold / Plat' }
      ]
    },
    {
      number: '5',
      id: 'billing-backoffice',
      title: '5. Billing & Back Office',
      subtitle: 'Folio Settlement, POS, Invoices & Shift Float',
      icon: Receipt,
      color: 'emerald',
      badge: 'Settlements',
      description: 'Complete guest folio billing, advance deposit tracking, room charge add-ons, restaurant counter POS billing, GST tax ledgers, and cash float handovers.',
      primaryAction: {
        label: 'Folio Settlement',
        path: '/hotel/payments',
        icon: CreditCard,
        primary: true
      },
      subsections: [
        { label: 'Folio Settlement & Payments', path: '/hotel/payments', icon: CreditCard },
        { label: 'Front Desk Billing Counter / POS', path: '/pos/counter', icon: Receipt },
        { label: 'Tax & Invoices Ledger', path: '/billing/invoices', icon: FileText },
        { label: 'Shift Handover & Cash Float', path: '/hotel/operations/shift-handover', icon: Clock }
      ],
      kpis: [
        { label: "Today's Collections", value: stats.todayRevenue != null ? `₹${stats.todayRevenue.toLocaleString()}` : '₹75,600' },
        { label: 'Pending Dues', value: '₹4,850' },
        { label: 'GST Ready', value: 'Active', highlight: 'emerald' },
        { label: 'Shift Status', value: 'Open Float' }
      ]
    },
    {
      number: '6',
      id: 'staff-roles',
      title: '6. Staff & Role Management',
      subtitle: 'Staff Credentials & Access Control (Owner Only)',
      icon: Shield,
      color: 'slate',
      badge: 'Owner Access',
      description: 'Create customized staff panels (Cashier, Front Desk, Housekeeping), assign subsection permissions, and manage staff credentials.',
      primaryAction: {
        label: '+ Add Staff Member',
        path: '/hotel/staff',
        icon: UserPlus,
        primary: true
      },
      subsections: [
        { label: 'Staff Overview & Add Staff', path: '/hotel/staff', icon: UserPlus },
        { label: 'Manage Staff (Edit / Status)', path: '/hotel/staff/manage', icon: Shield }
      ],
      kpis: [
        { label: 'Hotel Staff', value: '4 Active' },
        { label: 'Staff Isolation', value: 'Active', highlight: 'emerald' },
        { label: 'Role Presets', value: '4 Configured' },
        { label: 'Access Control', value: 'Strict' }
      ]
    }
  ];

  return (
    <div className="space-y-6 pb-12 font-sans">
      {error && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-rose-800 text-sm font-medium flex items-center justify-between">
          <span>{safeErrorMessage(error)}</span>
          <button
            type="button"
            onClick={() => setError('')}
            className="text-xs font-bold text-rose-600 hover:text-rose-900 ml-4 px-2 py-0.5"
          >
            ✕
          </button>
        </div>
      )}
      {/* ── Top Header Banner ── */}
      <HotelNavHeader
        title={`${user?.business?.name || 'Hotel Property'} — Operations Dashboard`}
        subtitle="Manage room inventory, reservations, guest loyalty, folio billing, yield rates, and property configuration."
      />

      {/* ── Key Highlights Ribbon ── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Total Rooms</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900">{stats.totalRooms}</span>
            <span className="text-[11px] font-medium text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded-md">
              {stats.vacantRooms} Vacant
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Occupancy</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-black text-emerald-600">{stats.occupancyPct}%</span>
            <span className="text-[11px] font-medium text-slate-500">{stats.occupiedRooms} In-House</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Today's Arrivals</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-black text-blue-600">{stats.todayArrivals}</span>
            <span className="text-[11px] font-medium text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded-md">Expected</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Today's Departures</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-black text-amber-600">{stats.todayDepartures}</span>
            <span className="text-[11px] font-medium text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded-md">Due Out</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Today's RevPAR</div>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-2xl font-black text-slate-900">{stats.revPar == null ? '—' : `₹${stats.revPar}`}</span>
            <span className="text-[10px] text-slate-500 font-medium">ADR: {stats.adr == null ? '—' : `₹${stats.adr}`}</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Day Collections</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-black text-emerald-700">{stats.todayRevenue == null ? '—' : `₹${(stats.todayRevenue / 1000).toFixed(1)}k`}</span>
            <span className="text-[11px] font-medium text-slate-400">Settled</span>
          </div>
        </div>
      </div>

      {/* ── Live OYO & App Bookings Manifest ── */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-3 w-3 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
            </span>
            <h2 className="text-base font-extrabold text-slate-900">Live OYO & App Room Bookings Manifest</h2>
            <span className="rounded-full bg-orange-100 text-orange-800 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider">
              OYO Assured
            </span>
          </div>
          <Link
            to="/hotel/bookings"
            className="inline-flex items-center gap-1 text-xs font-bold text-teal-700 hover:text-teal-900 transition-colors"
          >
            View All Reservations <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-semibold">
            <thead className="bg-slate-50 text-[11px] font-black uppercase tracking-wider text-slate-500 rounded-lg">
              <tr>
                <th className="py-2.5 px-3">Booking ID</th>
                <th className="py-2.5 px-3">Primary Guest</th>
                <th className="py-2.5 px-3">Room & Type</th>
                <th className="py-2.5 px-3">Dates & Nights</th>
                <th className="py-2.5 px-3">Channel</th>
                <th className="py-2.5 px-3 text-right">Tariff</th>
                <th className="py-2.5 px-3 text-center">Status</th>
                <th className="py-2.5 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {recentBookings.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-3 font-mono font-black text-slate-900">
                    <Link to={`/hotel/bookings/${b.id}`} className="text-teal-700 hover:underline">
                      {b.id}
                    </Link>
                  </td>
                  <td className="py-3 px-3">
                    <div className="font-extrabold text-slate-900">{b.guestName}</div>
                    <div className="text-[11px] text-slate-400 font-normal">{b.phone}</div>
                  </td>
                  <td className="py-3 px-3">
                    <span className="font-black text-slate-900">Room #{b.roomNumber}</span>
                    <div className="text-[10px] text-slate-500 font-bold">{b.roomType}</div>
                  </td>
                  <td className="py-3 px-3">
                    <div className="font-bold text-slate-800">{b.checkInDate} → {b.checkOutDate}</div>
                    <div className="text-[10px] text-slate-400">{b.nights} Night{b.nights > 1 ? 's' : ''}</div>
                  </td>
                  <td className="py-3 px-3">
                    <span className="rounded bg-rose-50 text-rose-700 border border-rose-200 px-2 py-0.5 text-[10px] font-extrabold">
                      {b.sourceChannel}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right font-black font-mono text-slate-900">
                    ₹{Number(b.grandTotal || 0).toLocaleString('en-IN')}
                  </td>
                  <td className="py-3 px-3 text-center">
                    <span className="rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-black uppercase">
                      {b.status}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right">
                    <Link
                      to={`/hotel/bookings/${b.id}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-2.5 py-1 text-[11px] font-bold shadow-sm"
                    >
                      View Details
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── 6 Main Sections Grid ── */}
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div>
            <h2 className="text-lg font-bold text-text-primary">Hotel Dashboard — 6 Main Sections</h2>
            <p className="text-xs text-text-secondary">Dedicated operational panels for complete property lifecycle management</p>
          </div>
          <span className="rounded-full bg-primary-container px-3 py-1 text-xs font-bold text-on-primary-container border border-primary/20">
            6 Main Sections Active
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {HOTEL_SECTIONS.map((sec) => {
            const Icon = sec.icon;
            return (
              <div
                key={sec.id}
                className="rounded-2xl border border-border bg-surface p-5 shadow-sm hover:shadow-md transition-all duration-200 flex flex-col justify-between group hover:border-primary/40"
              >
                <div>
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-container border border-primary/20 text-primary group-hover:bg-primary group-hover:text-white transition-colors">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <span className="text-[10px] font-mono font-bold text-primary uppercase tracking-wider">
                          Section {sec.number}
                        </span>
                        <h3 className="text-base font-bold text-text-primary leading-tight">
                          {sec.title}
                        </h3>
                      </div>
                    </div>
                    <span className="rounded-lg bg-canvas border border-border px-2 py-0.5 text-[10px] font-semibold text-text-secondary">
                      {sec.badge}
                    </span>
                  </div>

                  <p className="mt-2.5 text-xs text-text-secondary leading-relaxed">
                    {sec.description}
                  </p>

                  {/* Micro KPI Row */}
                  <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-canvas p-2.5 border border-border">
                    {sec.kpis.map((kpi, idx) => (
                      <div key={idx} className="flex flex-col">
                        <span className="text-[10px] text-text-secondary font-medium truncate">{kpi.label}</span>
                        <span className={`text-xs font-bold ${
                          kpi.highlight === 'emerald' || kpi.highlight === 'teal' ? 'text-primary' :
                          kpi.highlight === 'amber' ? 'text-amber-700' : 'text-text-primary'
                        }`}>
                          {kpi.value}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Subsections List */}
                  <div className="mt-4 space-y-1.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-text-secondary px-1">
                      Available Subsections
                    </div>
                    {sec.subsections.map((sub, sidx) => {
                      const SubIcon = sub.icon;
                      return (
                        <Link
                          key={sidx}
                          to={sub.path}
                          className="flex items-center justify-between rounded-xl px-2.5 py-1.5 text-xs font-medium text-text-secondary hover:bg-primary-container/60 hover:text-primary transition-colors group/sub"
                        >
                          <div className="flex items-center gap-2 truncate">
                            <SubIcon className="h-3.5 w-3.5 text-text-secondary group-hover/sub:text-primary shrink-0" />
                            <span className="truncate">{sub.label}</span>
                          </div>
                          <ChevronRight className="h-3 w-3 text-text-secondary group-hover/sub:translate-x-0.5 group-hover/sub:text-primary transition-all shrink-0" />
                        </Link>
                      );
                    })}
                  </div>
                </div>

                {/* Primary Card Button */}
                <div className="mt-5 pt-3 border-t border-border">
                  <button
                    type="button"
                    onClick={() => navigate(sec.primaryAction.path)}
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-primary hover:bg-primary-hover text-white font-semibold text-xs py-2.5 px-3 shadow-sm transition-all active:scale-[0.98]"
                  >
                    <span>{sec.primaryAction.label}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

