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
  ShieldCheck,
  CalendarCheck,
  LogIn,
  LogOut,
  Activity,
  ArrowUpRight,
  Info,
  Wrench,
  UtensilsCrossed,
  Scale,
  Moon,
  Tag
} from 'lucide-react';
import { getStaffPrimaryRoute } from '@/config/sidebarConfig';
import { hotelApi } from '@/modules/hotel/api/hotelApi';
import { safeErrorMessage } from '@/core/api/apiError';
import { useAuthStore } from '@/shared/store/authStore';

export default function HotelDashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [properties, setProperties] = useState([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState('');
  const [currentProperty, setCurrentProperty] = useState(null);
  const [error, setError] = useState('');
  const [stats, setStats] = useState({
    totalRooms: 0,
    occupiedRooms: 0,
    vacantRooms: 0,
    cleaningRooms: 0,
    maintenanceRooms: 0,
    todayBookings: 0,
    todayRevenue: 0,
    pendingPayments: 0,
    todayCheckIns: 0,
    todayCheckOuts: 0,
    todayArrivals: 0,
    todayDepartures: 0,
    occupancyPct: 0,
    revPar: 0,
    adr: 0,
    vipGuestsCount: 0,
    activeBookingsCount: 0
  });

  const [selectedRevenueDay, setSelectedRevenueDay] = useState(() => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return days[new Date().getDay()];
  });

  const [revenueDays, setRevenueDays] = useState([
    { day: 'Mon', revenue: 0, label: '₹0', heightPct: 6 },
    { day: 'Tue', revenue: 0, label: '₹0', heightPct: 6 },
    { day: 'Wed', revenue: 0, label: '₹0', heightPct: 6 },
    { day: 'Thu', revenue: 0, label: '₹0', heightPct: 6 },
    { day: 'Fri', revenue: 0, label: '₹0', heightPct: 6 },
    { day: 'Sat', revenue: 0, label: '₹0', heightPct: 6 },
    { day: 'Sun', revenue: 0, label: '₹0', heightPct: 6 }
  ]);

  const currentRevenueItem = revenueDays.find(r => r.day === selectedRevenueDay) || revenueDays[0] || {
    day: selectedRevenueDay,
    label: '₹0',
    revenue: 0,
    isPeak: false
  };

  const maxRevenueVal = Math.max(...revenueDays.map((r) => r.revenue || 0), 0);
  const yAxisLabels = React.useMemo(() => {
    if (maxRevenueVal === 0) {
      return ['₹50K', '₹35K', '₹20K', '₹10K', '₹0'];
    }
    const step = Math.ceil(maxRevenueVal / 4);
    const formatY = (v) => (v >= 1000 ? `₹${Math.round(v / 1000)}K` : `₹${v}`);
    return [
      formatY(step * 4),
      formatY(step * 3),
      formatY(step * 2),
      formatY(step),
      '₹0'
    ];
  }, [maxRevenueVal]);

  const hotelDisplayName = React.useMemo(() => {
    const raw = currentProperty?.name || user?.business?.name || 'Hotel Property';
    return String(raw).replace(/\s*Dashboard$/i, '').trim();
  }, [currentProperty, user]);

  const [recentActivities, setRecentActivities] = useState([]);

  const quickActions = [
    {
      id: 'new-booking',
      title: 'New Booking',
      desc: 'Room reservation & walk-ins',
      path: '/hotel/bookings',
      icon: PlusCircle
    },
    {
      id: 'add-guest',
      title: 'Add Guest',
      desc: 'Fast digital ID & check-in',
      path: '/hotel/front-desk/today',
      icon: UserPlus
    },
    {
      id: 'assign-room',
      title: 'Assign Room',
      desc: 'Front desk floor matrix',
      path: '/hotel/front-desk',
      icon: BedDouble
    },
    {
      id: 'create-invoice',
      title: 'Create Invoice',
      desc: 'Folio billing & settlement',
      path: '/pos/counter',
      icon: Receipt
    }
  ];

  const [recentBookings, setRecentBookings] = useState([]);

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

  const selectedPropertyIdRef = React.useRef(selectedPropertyId);
  useEffect(() => {
    selectedPropertyIdRef.current = selectedPropertyId;
  }, [selectedPropertyId]);

  const loadDashboardData = React.useCallback(async (targetPropertyId) => {
    setLoading(true);
    setError('');
    try {
      const props = await hotelApi.getProperties();
      const list = Array.isArray(props) ? props : (props?.data || []);
      setProperties(list);

      const propId = targetPropertyId || selectedPropertyIdRef.current || list[0]?.id;
      if (propId) {
        setSelectedPropertyId(propId);
        selectedPropertyIdRef.current = propId;
        const activeProp = list.find((p) => p.id === propId) || list[0];
        setCurrentProperty(activeProp);

        const ops = await hotelApi.getOperationsDashboard(propId);
        if (ops?.stats) {
          setStats(ops.stats);
        } else {
          const rooms = ops?.rooms || [];
          const occupied = rooms.filter((room) =>
            room.assignments?.some((assignment) => assignment.status === 'ACTIVE')).length;
          const unavailable = rooms.filter((room) => room.status === 'OUT_OF_ORDER').length;
          const total = rooms.length;
          setStats({
            totalRooms: total,
            occupiedRooms: occupied,
            vacantRooms: Math.max(0, total - occupied - unavailable),
            cleaningRooms: rooms.filter((r) => r.housekeepingStatus === 'DIRTY').length,
            maintenanceRooms: unavailable,
            todayBookings: ops?.arrivals?.length || 0,
            todayRevenue: 0,
            pendingPayments: 0,
            todayCheckIns: ops?.arrivals?.length || 0,
            todayCheckOuts: ops?.departures?.length || 0,
            todayArrivals: ops?.arrivals?.length || 0,
            todayDepartures: ops?.departures?.length || 0,
            occupancyPct: total > 0 ? Number(((occupied / total) * 100).toFixed(1)) : 0,
            revPar: 0,
            adr: 0,
            vipGuestsCount: 0,
            activeBookingsCount: (ops?.arrivals?.length || 0) + (ops?.inHouse?.length || 0)
          });
        }

        if (Array.isArray(ops?.revenueDays) && ops.revenueDays.length === 7) {
          setRevenueDays(ops.revenueDays);
        }

        if (Array.isArray(ops?.recentActivities)) {
          setRecentActivities(ops.recentActivities);
        } else {
          setRecentActivities([]);
        }

        if (Array.isArray(ops?.recentBookings)) {
          setRecentBookings(ops.recentBookings.map((b) => ({
            id: b.bookingNumber || b.id,
            guestName: b.guestName || b.customer?.name || 'Hotel Guest',
            phone: b.guestPhone || b.phone || '—',
            roomType: b.rooms?.[0]?.assignment?.room?.roomType?.name || b.roomType || 'Standard',
            roomNumber: b.rooms?.[0]?.assignment?.room?.number || b.roomNumber || '—',
            checkInDate: String(b.checkIn || '').slice(0, 10),
            checkOutDate: String(b.checkOut || '').slice(0, 10),
            nights: Number(b.nightsCount || b.nights || 1),
            grandTotal: Number(b.grandTotal || b.roomTotal || 0),
            status: b.status || 'CONFIRMED',
            sourceChannel: b.channel || 'HeyLane App',
          })));
        } else {
          setRecentBookings([]);
        }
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
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  // ── 5 Main Sections Requested by User ────────────────────────────────
  const HOTEL_SECTIONS = [
    {
      number: '1',
      id: 'front-office',
      title: '1. Front Desk',
      subtitle: 'Reception, Bookings, Check-in/Out, Room Allocation, Revenue KPIs & Reports',
      icon: Hotel,
      color: 'blue',
      badge: 'Live Reception',
      description: 'Reception dashboard, reservations, guest check-in (GRC), departures & folio settlement, room allocation, visual calendar, guest profiles, mandatory police register, revenue metrics, and performance analytics.',
      primaryAction: {
        label: 'Open Front Desk Suite',
        path: '/hotel/front-desk/dashboard',
        icon: Hotel,
        primary: true
      },
      subsections: [
        { label: '1.1 Front Desk Dashboard', path: '/hotel/front-desk/dashboard', icon: Hotel },
        { label: '1.2 Bookings & Reservations', path: '/hotel/front-desk/bookings', icon: BedDouble },
        { label: '1.3 Guest Check-in', path: '/hotel/front-desk/check-in', icon: LogIn },
        { label: '1.4 Guest Check-out', path: '/hotel/front-desk/check-out', icon: LogOut },
        { label: '1.5 Room Allocation', path: '/hotel/front-desk/room-allocation', icon: DoorOpen },
        { label: '1.6 Booking Calendar', path: '/hotel/front-desk/calendar', icon: CalendarDays },
        { label: '1.7 Guest Management', path: '/hotel/front-desk/guests', icon: Users },
        { label: '1.8 Guest Verification & Police Register', path: '/hotel/front-desk/police-register', icon: ShieldCheck },
        { label: '1.9 Revenue Dashboard', path: '/hotel/front-desk/revenue-dashboard', icon: TrendingUp },
        { label: '1.10 Revenue Reports', path: '/hotel/front-desk/revenue-reports', icon: FileText }
      ],
      kpis: [
        { label: 'Active Bookings', value: stats.activeBookingsCount },
        { label: "Today's Arrivals", value: stats.todayArrivals, highlight: 'blue' },
        { label: "Today's Departures", value: stats.todayDepartures },
        { label: 'Occupancy Rate', value: `${stats.occupancyPct}%`, highlight: 'emerald' }
      ]
    },
    {
      number: '2',
      id: 'rooms-inventory',
      title: '2. Room Management',
      subtitle: 'Rooms, Types, Availability, Housekeeping, Tariffs, Seasonal Rates & Packages',
      icon: BedDouble,
      color: 'teal',
      badge: 'Core Operations',
      description: 'Manage individual hotel rooms, room categories & facilities, live room availability, housekeeping cleaning schedules, repair requests, room inspections, base tariffs, seasonal rates, and discount packages.',
      primaryAction: {
        label: '+ Add New Room',
        path: '/hotel/rooms?action=add-room',
        icon: PlusCircle,
        primary: true
      },
      subsections: [
        { label: '2.1 Manage Rooms', path: '/hotel/rooms', icon: BedDouble },
        { label: '2.2 Room Types & Facilities', path: '/hotel/room-types', icon: Layers },
        { label: '2.3 Room Availability', path: '/hotel/room-availability', icon: CalendarDays },
        { label: '2.4 Housekeeping & Cleaning', path: '/hotel/housekeeping', icon: Sparkles },
        { label: '2.5 Room Maintenance', path: '/hotel/room-maintenance', icon: Wrench },
        { label: '2.6 Room Inspection', path: '/hotel/room-inspection', icon: ClipboardCheck },
        { label: '2.7 Room Pricing', path: '/hotel/room-pricing', icon: DollarSign },
        { label: '2.8 Seasonal Pricing', path: '/hotel/seasonal-pricing', icon: CalendarDays },
        { label: '2.9 Discounts & Packages', path: '/hotel/discounts-packages', icon: Tag }
      ],
      kpis: [
        { label: 'Total Rooms', value: stats.totalRooms },
        { label: 'Occupied', value: stats.occupiedRooms, highlight: 'emerald' },
        { label: 'Available', value: stats.vacantRooms, highlight: 'teal' },
        { label: 'Cleaning/Maint', value: stats.maintenanceRooms + stats.cleaningRooms, highlight: 'amber' }
      ]
    },
    {
      number: '3',
      id: 'billing-backoffice',
      title: '3. Finance & Accounts',
      subtitle: 'Guest Bills, Damage Claims, Daily Closing & Night Audit',
      icon: Receipt,
      color: 'emerald',
      badge: 'Financial Suite',
      description: 'Complete guest folio billing, checkout settlements, room damage claims, security deposit deductions, and daily closing night audit.',
      primaryAction: {
        label: 'Open Finance Suite',
        path: '/hotel/finance',
        icon: CreditCard,
        primary: true
      },
      subsections: [
        { label: '3.1 Guest Bills & Checkout Payments', path: '/hotel/finance/guest-bills', icon: Receipt },
        { label: '3.2 Refunds & Damage Claims', path: '/hotel/finance/refunds-damage', icon: Scale },
        { label: '3.3 Daily Closing & Night Audit', path: '/hotel/finance/daily-closing', icon: Moon }
      ],
      kpis: [
        { label: "Today's Collections", value: `₹${Number(stats.todayRevenue || 0).toLocaleString('en-IN')}` },
        { label: 'Pending Dues', value: `₹${Number(stats.pendingPayments || 0).toLocaleString('en-IN')}` },
        { label: 'GST Ready', value: 'Active', highlight: 'emerald' },
        { label: 'Shift Status', value: 'Open Float' }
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
        { label: 'VIP Members', value: stats.vipGuestsCount || 0 },
        { label: 'Base Earn Rate', value: '1 Pt / ₹100' },
        { label: 'Redeem Value', value: '₹1 / Pt' },
        { label: 'Active Tiers', value: 'Silver / Gold / Plat' }
      ]
    },
    {
      number: '5',
      id: 'staff-roles',
      title: '5. Staff & Role Management',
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
        { label: 'Access Control', value: 'Role-Based RBAC' },
        { label: 'Staff Isolation', value: 'Active', highlight: 'emerald' },
        { label: 'Role Presets', value: '4 Configured' },
        { label: 'Security Level', value: 'Owner Strict' }
      ]
    }
  ];

  return (
    <div className="w-full space-y-6 pb-14 font-sans">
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

      {/* ── 🌟 Hotel Dashboard: 3D Pop-Out Hero Banner (matching Reference Image 2 & 3) ── */}
      <div className="w-full">
        <div className="relative rounded-3xl bg-gradient-to-r from-[#00271D] via-[#00382B] to-[#004A37] border border-emerald-600/35 shadow-xl min-h-[240px] lg:min-h-[275px] overflow-hidden flex items-center">
          {/* Subtle Organic Background Waves */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-3xl">
            <svg
              className="absolute -bottom-2 left-0 w-full h-24 sm:h-32 text-[#001D14] opacity-60"
              viewBox="0 0 1440 120"
              fill="none"
              preserveAspectRatio="none"
            >
              <path
                d="M0,60 C320,110 500,20 740,60 C980,100 1200,30 1440,75 L1440,120 L0,120 Z"
                fill="currentColor"
              />
              <path
                d="M0,85 C380,30 640,110 920,50 C1160,10 1340,70 1440,85 L1440,120 L0,120 Z"
                fill="#00140E"
                fillOpacity="0.75"
              />
            </svg>
            {/* Warm Ambient Radial Glow Behind Hotel Model */}
            <div className="absolute top-1/2 right-12 -translate-y-1/2 w-80 sm:w-96 h-80 sm:h-96 bg-amber-400/15 rounded-full blur-3xl" />
            <div className="absolute bottom-0 right-0 w-72 h-72 bg-emerald-400/10 rounded-full blur-2xl" />
          </div>

          <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 px-6 sm:px-8 lg:px-12 py-7 sm:py-8 lg:py-10 w-full">
            {/* Left Content Column - Constrained to 45% width to prevent any overlap with the 3D model */}
            <div className="w-full lg:w-[46%] xl:w-[44%] max-w-md lg:max-w-[430px] xl:max-w-[480px] space-y-3 z-20 relative">
              <div>
                <div className="inline-block">
                  <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight drop-shadow-sm leading-tight">
                    <span className="bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-400 bg-clip-text text-transparent">
                      {hotelDisplayName}
                    </span>
                  </h1>
                  {/* Yellow/Golden Curved Underline Swoosh from Image 2 */}
                  <svg
                    className="w-48 sm:w-60 md:w-72 h-3 sm:h-3.5 mt-1"
                    viewBox="0 0 240 16"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M4 13C65 2 175 2 236 13C185 6 75 6 4 13Z"
                      fill="url(#goldUnderlineSwoosh)"
                    />
                    <defs>
                      <linearGradient id="goldUnderlineSwoosh" x1="4" y1="8" x2="236" y2="8" gradientUnits="userSpaceOnUse">
                        <stop stopColor="#EAB308" />
                        <stop offset="0.5" stopColor="#FDE047" />
                        <stop offset="1" stopColor="#EAB308" stopOpacity="0.85" />
                      </linearGradient>
                    </defs>
                  </svg>
                </div>

                {/* Subtitle matching Image 2, cleanly contained */}
                <p className="text-emerald-100/90 text-xs sm:text-sm font-normal leading-relaxed mt-2.5 max-w-sm sm:max-w-md">
                  Manage your hotel operations, bookings, rooms, guests, staff, and revenue all in one place.
                </p>
              </div>

              {/* Dynamic Live Status & Sync Toolbar - Compact and Non-overlapping */}
              <div className="flex flex-wrap items-center gap-2 pt-1.5 max-w-md">
                {properties.length > 1 && (
                  <select
                    value={selectedPropertyId}
                    onChange={(e) => {
                      const id = e.target.value;
                      setSelectedPropertyId(id);
                      loadDashboardData(id);
                    }}
                    className="inline-flex items-center rounded-xl bg-black/30 hover:bg-black/45 px-3 py-1.5 text-xs font-semibold text-emerald-100 border border-white/15 focus:outline-none focus:ring-1 focus:ring-emerald-400 cursor-pointer transition-all"
                  >
                    {properties.map((p) => (
                      <option key={p.id} value={p.id} className="bg-slate-900 text-white">
                        {p.name} {p.city ? `· ${p.city}` : ''}
                      </option>
                    ))}
                  </select>
                )}

                <div className="px-3 py-1.5 rounded-xl bg-black/25 backdrop-blur-md border border-white/10 text-xs font-medium text-emerald-100 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-emerald-300" />
                  <span>Today · Business Summary</span>
                </div>

                <div className="px-3 py-1.5 rounded-xl bg-emerald-500/15 backdrop-blur-md border border-emerald-400/25 text-xs font-bold text-emerald-200 flex items-center gap-1.5">
                  <BedDouble className="w-3.5 h-3.5 text-emerald-300" />
                  <span>
                    Occupancy: {stats.occupancyPct}% ({stats.occupiedRooms}/{stats.totalRooms || '—'})
                  </span>
                </div>
              </div>
            </div>

            {/* Right: 3D Pop-out Luxury Hotel Model - Fully Contained with Complete Roof Clearance */}
            <div className="relative lg:absolute lg:inset-y-0 lg:right-4 xl:right-8 z-10 flex items-end justify-end pointer-events-none select-none w-full lg:w-[50%] xl:w-[52%] pb-3 sm:pb-4 lg:pb-5">
              <img
                src="/hotel_resort_illustration.png"
                alt="3D Hotel Resort Model"
                className="w-auto h-auto max-h-48 sm:max-h-56 md:max-h-60 lg:max-h-[225px] xl:max-h-[240px] max-w-full object-contain object-right-bottom drop-shadow-[0_20px_35px_rgba(0,0,0,0.65)] filter contrast-[1.04] brightness-[1.02]"
                loading="eager"
              />
            </div>
          </div>
        </div>
      </div>

      {/* ── 🌟 Hotel Dashboard: Live Operations & Today's Business Summary Cards ── */}
      <div className="w-full rounded-3xl bg-white border border-slate-200/90 shadow-sm overflow-hidden">
        {/* Inner Content Body */}
        <div className="p-6 sm:p-8 space-y-8">
          {/* Section 1: Today · Business Summary (6 KPI Cards) */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-1.5 h-4.5 rounded-full bg-[#007F5F]" />
                <h2 className="text-base font-extrabold text-slate-900 tracking-tight">
                  Today · Business Summary
                </h2>
              </div>
              <span className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200/80 px-3 py-1 rounded-full">
                Today
              </span>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
              {/* Total Rooms */}
              <div className="bg-slate-50/80 hover:bg-slate-50 border border-slate-200/90 rounded-2xl p-4 transition-all hover:shadow-xs group">
                <div className="flex items-center justify-between text-slate-500 mb-2">
                  <span className="text-xs font-bold text-slate-600">Total Rooms</span>
                  <div className="w-8 h-8 rounded-xl bg-emerald-100/70 text-[#007F5F] flex items-center justify-center font-bold">
                    <Hotel className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight font-mono">
                  {stats.totalRooms}
                </div>
                <div className="text-[11px] text-slate-500 font-medium mt-1">
                  100% Total Rooms
                </div>
              </div>

              {/* Occupied Rooms */}
              <div className="bg-emerald-50/50 hover:bg-emerald-50/80 border border-emerald-200/80 rounded-2xl p-4 transition-all hover:shadow-xs group">
                <div className="flex items-center justify-between text-slate-500 mb-2">
                  <span className="text-xs font-bold text-emerald-900">Occupied Rooms</span>
                  <div className="w-8 h-8 rounded-xl bg-[#007F5F] text-white flex items-center justify-center font-bold shadow-xs">
                    <BedDouble className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-2xl sm:text-3xl font-black text-emerald-800 tracking-tight font-mono">
                  {stats.occupiedRooms}
                </div>
                <div className="text-[11px] text-emerald-700 font-semibold mt-1 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span>{stats.occupancyPct}% Occupancy</span>
                </div>
              </div>

              {/* Today's Bookings */}
              <div className="bg-blue-50/50 hover:bg-blue-50/80 border border-blue-200/80 rounded-2xl p-4 transition-all hover:shadow-xs group">
                <div className="flex items-center justify-between text-slate-500 mb-2">
                  <span className="text-xs font-bold text-blue-900">Today's Bookings</span>
                  <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold shadow-xs">
                    <CalendarCheck className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-2xl sm:text-3xl font-black text-blue-900 tracking-tight font-mono">
                  {stats.todayBookings}
                </div>
                <div className="text-[11px] text-blue-700 font-medium mt-1">
                  Confirmed & Active
                </div>
              </div>

              {/* Today's Revenue */}
              <div className="bg-gradient-to-br from-emerald-50/80 via-emerald-100/40 to-teal-50/50 border border-emerald-300/80 rounded-2xl p-4 transition-all hover:shadow-xs group">
                <div className="flex items-center justify-between text-slate-500 mb-2">
                  <span className="text-xs font-bold text-[#004D39]">Today's Revenue</span>
                  <div className="w-8 h-8 rounded-xl bg-[#007F5F] text-white flex items-center justify-center font-bold shadow-xs">
                    <Receipt className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-2xl sm:text-3xl font-black text-[#004D39] tracking-tight font-mono">
                  ₹{Number(stats.todayRevenue || 0).toLocaleString('en-IN')}
                </div>
                <div className="text-[11px] text-emerald-700 font-semibold mt-1 flex items-center gap-1">
                  <TrendingUp className="w-3 h-3 text-emerald-600" />
                  <span>Tariff & Collections</span>
                </div>
              </div>

              {/* Available Rooms */}
              <div className="bg-teal-50/50 hover:bg-teal-50/80 border border-teal-200/80 rounded-2xl p-4 transition-all hover:shadow-xs group">
                <div className="flex items-center justify-between text-slate-500 mb-2">
                  <span className="text-xs font-bold text-teal-900">Available Rooms</span>
                  <div className="w-8 h-8 rounded-xl bg-teal-600 text-white flex items-center justify-center font-bold shadow-xs">
                    <DoorOpen className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-2xl sm:text-3xl font-black text-teal-900 tracking-tight font-mono">
                  {stats.vacantRooms}
                </div>
                <div className="text-[11px] text-teal-700 font-medium mt-1">
                  Ready for Guests
                </div>
              </div>

              {/* Pending Payments */}
              <div className="bg-amber-50/50 hover:bg-amber-50/80 border border-amber-200/80 rounded-2xl p-4 transition-all hover:shadow-xs group">
                <div className="flex items-center justify-between text-slate-500 mb-2">
                  <span className="text-xs font-bold text-amber-900">Pending Payments</span>
                  <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center font-bold shadow-xs">
                    <CreditCard className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-2xl sm:text-3xl font-black text-amber-900 tracking-tight font-mono">
                  ₹{Number(stats.pendingPayments || 0).toLocaleString('en-IN')}
                </div>
                <div className="text-[11px] text-amber-700 font-medium mt-1">
                  Due on Checkout
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Dual-Column Core Operational Hub */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left 7 Columns: Room Status Overview, Today's Front Desk, Revenue Overview */}
            <div className="lg:col-span-7 space-y-6">
              {/* Room Status Overview */}
              <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <BedDouble className="w-4 h-4 text-[#007F5F]" />
                    <h3 className="text-sm font-extrabold text-slate-900">
                      Room Status Overview
                    </h3>
                  </div>
                  <span className="text-xs font-bold text-slate-500">
                    {stats.totalRooms} Rooms
                  </span>
                </div>

                {/* Multi-segment progress bar */}
                {stats.totalRooms > 0 ? (
                  <div className="w-full h-3.5 bg-slate-100 rounded-full overflow-hidden flex p-0.5 gap-0.5">
                    {stats.occupiedRooms > 0 && (
                      <div
                        style={{ width: `${(stats.occupiedRooms / stats.totalRooms) * 100}%` }}
                        className="bg-[#007F5F] rounded-l-full transition-all duration-500"
                        title={`Occupied: ${stats.occupiedRooms}`}
                      />
                    )}
                    {stats.vacantRooms > 0 && (
                      <div
                        style={{ width: `${(stats.vacantRooms / stats.totalRooms) * 100}%` }}
                        className="bg-teal-500 transition-all duration-500"
                        title={`Available: ${stats.vacantRooms}`}
                      />
                    )}
                    {stats.cleaningRooms > 0 && (
                      <div
                        style={{ width: `${(stats.cleaningRooms / stats.totalRooms) * 100}%` }}
                        className="bg-amber-400 transition-all duration-500"
                        title={`Cleaning: ${stats.cleaningRooms}`}
                      />
                    )}
                    {stats.maintenanceRooms > 0 && (
                      <div
                        style={{ width: `${(stats.maintenanceRooms / stats.totalRooms) * 100}%` }}
                        className="bg-slate-400 rounded-r-full transition-all duration-500"
                        title={`Maintenance: ${stats.maintenanceRooms}`}
                      />
                    )}
                  </div>
                ) : (
                  <div className="w-full h-3.5 bg-slate-100 rounded-full flex items-center justify-center text-[10px] text-slate-400 font-medium">
                    No physical rooms added yet
                  </div>
                )}

                {/* Legend Pills with Counts */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                  <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-50/70 border border-emerald-200/60 text-xs">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#007F5F] shrink-0" />
                    <span className="text-slate-600 font-medium">Occupied</span>
                    <span className="font-extrabold text-slate-900 ml-auto font-mono">{stats.occupiedRooms}</span>
                  </div>

                  <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-teal-50/70 border border-teal-200/60 text-xs">
                    <span className="w-2.5 h-2.5 rounded-full bg-teal-500 shrink-0" />
                    <span className="text-slate-600 font-medium">Available</span>
                    <span className="font-extrabold text-slate-900 ml-auto font-mono">{stats.vacantRooms}</span>
                  </div>

                  <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-50/70 border border-amber-200/60 text-xs">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0" />
                    <span className="text-slate-600 font-medium">Cleaning</span>
                    <span className="font-extrabold text-slate-900 ml-auto font-mono">{stats.cleaningRooms}</span>
                  </div>

                  <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/70 text-xs">
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-400 shrink-0" />
                    <span className="text-slate-600 font-medium">Maintenance</span>
                    <span className="font-extrabold text-slate-900 ml-auto font-mono">{stats.maintenanceRooms}</span>
                  </div>
                </div>
              </div>

              {/* Today's Front Desk: Check-ins & Check-outs */}
              <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ClipboardCheck className="w-4 h-4 text-blue-600" />
                    <h3 className="text-sm font-extrabold text-slate-900">
                      Today's Front Desk
                    </h3>
                  </div>
                  <Link
                    to="/hotel/front-desk/today"
                    className="text-xs font-bold text-[#007F5F] hover:underline flex items-center gap-1"
                  >
                    <span>Desk Live View</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Check-ins: 8 */}
                  <div className="p-4 rounded-xl border border-blue-100 bg-blue-50/30 flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-blue-900 uppercase tracking-wider">
                        Check-ins
                      </span>
                      <div className="text-3xl font-black text-blue-900 font-mono mt-0.5">
                        {stats.todayCheckIns}
                      </div>
                      <span className="text-[11px] text-blue-700 font-medium">
                        Expected arrivals for today
                      </span>
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                      <LogIn className="w-5 h-5" />
                    </div>
                  </div>

                  {/* Check-outs: 5 */}
                  <div className="p-4 rounded-xl border border-amber-100 bg-amber-50/30 flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-amber-900 uppercase tracking-wider">
                        Check-outs
                      </span>
                      <div className="text-3xl font-black text-amber-900 font-mono mt-0.5">
                        {stats.todayCheckOuts}
                      </div>
                      <span className="text-[11px] text-amber-700 font-medium">
                        Due departures & folio settling
                      </span>
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
                      <LogOut className="w-5 h-5" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Revenue Overview (7-Day Interactive Bar Chart) */}
              <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-[#007F5F]" />
                      <span>Revenue Overview</span>
                    </h3>
                    <p className="text-xs text-slate-500">7-Day Weekly Tariff Collections</p>
                  </div>

                  {/* Highlight pill showing e.g. Sat Revenue ₹52K */}
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold">
                    <span className="px-1.5 py-0.5 rounded bg-[#007F5F] text-white text-[10px] font-black uppercase">
                      {currentRevenueItem.day}
                    </span>
                    <span>Revenue</span>
                    <span className="font-black text-emerald-800 font-mono">
                      {currentRevenueItem.label}
                    </span>
                    {currentRevenueItem.isPeak && (
                      <span className="text-[10px] font-bold text-amber-600 bg-amber-100/70 px-1.5 py-0.5 rounded">
                        ★ Peak
                      </span>
                    )}
                  </div>
                </div>

                {/* Visual Chart with Y-Axis and Bars */}
                <div className="pt-2">
                  <div className="flex items-end gap-3 h-48 sm:h-52 w-full pt-6 pb-2 px-2 border-b border-slate-200">
                    {/* Y-Axis scale */}
                    <div className="flex flex-col justify-between h-full text-[10px] font-bold font-mono text-slate-400 select-none pr-1">
                      {yAxisLabels.map((lbl, idx) => (
                        <span key={idx}>{lbl}</span>
                      ))}
                    </div>

                    {/* 7 Bars */}
                    <div className="flex-1 grid grid-cols-7 gap-2 sm:gap-4 h-full items-end">
                      {revenueDays.map((item) => {
                        const isSelected = item.day === selectedRevenueDay;
                        return (
                          <div
                            key={item.day}
                            onClick={() => setSelectedRevenueDay(item.day)}
                            className="group flex flex-col items-center h-full justify-end cursor-pointer"
                          >
                            {/* Hover tooltip value */}
                            <span
                              className={`text-[10px] font-mono font-bold mb-1.5 transition-all ${
                                isSelected
                                  ? 'text-emerald-700 opacity-100 scale-105'
                                  : 'text-slate-400 opacity-0 group-hover:opacity-100'
                              }`}
                            >
                              {item.label}
                            </span>

                            {/* Bar Pill */}
                            <div className="w-full bg-slate-100 rounded-t-xl h-full flex items-end overflow-hidden p-0.5">
                              <div
                                style={{ height: `${item.heightPct}%` }}
                                className={`w-full rounded-t-lg transition-all duration-300 ${
                                  isSelected
                                    ? 'bg-gradient-to-t from-[#004D39] via-[#007F5F] to-emerald-400 shadow-md shadow-emerald-700/20'
                                    : 'bg-emerald-600/50 hover:bg-emerald-600/70'
                                }`}
                              />
                            </div>

                            {/* Day Label */}
                            <span
                              className={`text-[11px] font-bold mt-2 transition-colors ${
                                isSelected ? 'text-[#007F5F] font-black' : 'text-slate-500 group-hover:text-slate-800'
                              }`}
                            >
                              {item.day}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right 5 Columns: Quick Actions & Recent Activities */}
            <div className="lg:col-span-5 space-y-6">
              {/* Quick Actions Hub */}
              <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    <h3 className="text-sm font-extrabold text-slate-900">
                      Quick Actions
                    </h3>
                  </div>
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    Instant Desk
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {quickActions.map((qa) => {
                    const Icon = qa.icon;
                    return (
                      <button
                        key={qa.id}
                        type="button"
                        onClick={() => navigate(qa.path)}
                        className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-emerald-50/50 hover:border-emerald-300 transition-all text-left group flex flex-col justify-between active:scale-[0.98]"
                      >
                        <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 group-hover:border-emerald-300 text-[#007F5F] flex items-center justify-center font-bold shadow-xs transition-colors mb-2">
                          <Icon className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-xs font-black text-slate-900 group-hover:text-[#007F5F] transition-colors flex items-center justify-between">
                            <span>{qa.title}</span>
                            <ArrowUpRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-[#007F5F]" />
                          </div>
                          <p className="text-[10px] text-slate-500 line-clamp-1 mt-0.5">
                            {qa.desc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Recent Activities Feed */}
              <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Activity className="w-4 h-4 text-emerald-600" />
                    <h3 className="text-sm font-extrabold text-slate-900">
                      Recent Activities
                    </h3>
                  </div>
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                    Live Stream
                  </span>
                </div>

                {recentActivities.length > 0 ? (
                  <div className="space-y-3">
                    {recentActivities.map((act) => (
                      <div
                        key={act.id}
                        className="p-3 rounded-xl bg-slate-50/70 border border-slate-100 hover:border-slate-200 transition-all flex items-start gap-3"
                      >
                        <div className="w-2 h-2 rounded-full bg-[#007F5F] mt-1.5 shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="text-xs font-extrabold text-slate-900 truncate">
                              {act.title}
                            </h4>
                            <span className="text-[10px] font-semibold text-slate-400 shrink-0">
                              {act.time}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 mt-0.5 font-medium">
                            {act.desc}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-7 text-center text-slate-400 flex flex-col items-center justify-center gap-1.5 bg-slate-50/60 rounded-xl border border-dashed border-slate-200">
                    <Activity className="w-5 h-5 text-slate-300" />
                    <span className="text-xs font-semibold text-slate-600">No Recent Activities Recorded</span>
                    <span className="text-[11px] text-slate-400 max-w-xs">
                      Reservations, guest check-ins, and payments will appear here live.
                    </span>
                  </div>
                )}
              </div>

              {/* Live Database Connected Card */}
              <div className="p-3.5 rounded-2xl bg-emerald-50/60 border border-emerald-200/70 flex items-start gap-2.5 text-xs text-emerald-800">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-slate-900">Live Database Connected</span>
                  <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                    All metrics and statistics are loaded directly from {currentProperty?.name || user?.business?.name || 'hotel'} records.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── 6 Main Sections Grid (1. Rooms, 2. Front Office, 3. Rates, etc.) ── */}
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
              {recentBookings.length > 0 ? (
                recentBookings.map((b) => (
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
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="py-12 text-center">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <CalendarCheck className="w-9 h-9 text-slate-300" />
                      <span className="text-sm font-extrabold text-slate-700">No Reservations Found in Database</span>
                      <p className="text-xs text-slate-400 max-w-sm">
                        New bookings created at the front desk or via the customer app will show here in real-time.
                      </p>
                      <Link
                        to="/hotel/bookings"
                        className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#007F5F] hover:bg-[#004D39] text-white text-xs font-bold shadow-sm transition-all"
                      >
                        <PlusCircle className="w-3.5 h-3.5" />
                        <span>Create First Booking</span>
                      </Link>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

