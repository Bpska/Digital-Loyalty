import { isHourlyStay, stayDateLabel, stayDurationLabel, stayIsOverdue } from '../utils/staySchedule';
import HotelBookingActions from '../components/HotelBookingActions';
import { countSuffix } from '@/shared/utils/countDisplay';
import CountBadge from '@/shared/components/ui/CountBadge';
import RoomAllocationBoard from '../components/RoomAllocationBoard';
import { activeAssignment, needsAllocation, isRoomOperationallyReady } from '../utils/roomAllocation';
import ExtendStayDialog from '../components/ExtendStayDialog';
import '../components/hotelBookings.css';
import HotelNavHeader from '../components/HotelNavHeader';
import {
  sanitizePersonNameInput,
  validatePersonName,
  sanitizeBasicPhoneInput,
  validateBasicPhone,
  validateEmail,
  validateNumberField,
} from '@/shared/utils/validation';
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useSearchParams, useNavigate, Link, useOutletContext, useLocation } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import {
  Hotel,
  Calendar,
  CalendarDays,
  CalendarCheck,
  Clock,
  User,
  Users,
  Search,
  Plus,
  PlusCircle,
  DoorOpen,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  CreditCard,
  ReceiptIndianRupee,
  IndianRupee,
  Layers,
  BedDouble,
  Phone,
  FileText,
  Key,
  ShieldCheck,
  Luggage,
  X,
  ExternalLink,
  RefreshCw,
  Building,
  Check,
  Eye,
  ArrowRight,
  Sliders,
  IndianRupee as DollarSign,
  Download,
  Printer,
  ShieldAlert,
  LogIn,
  LogOut,
  AlertCircle,
  HelpCircle,
  Mail,
  MapPin,
  FileCheck,
  UserPlus,
  Star,
  Activity,
  UserCheck,
  Filter,
  CheckSquare,
  Square,
  ArrowUpRight,
  Send,
  MessageSquare,
  ArrowLeftRight,
  Ban,
  Bell,
  Smartphone,
  Globe,
  Building2,
  History,
  TrendingUp,
  TrendingDown,
  Link2,
  Zap,
  Wrench,
  Target,
  BarChart3,
  ClipboardList
} from 'lucide-react';
import { hotelApi } from '@/modules/hotel/api/hotelApi';
import { createSecureId } from '@/shared/utils/secureId';
import { safeErrorMessage } from '@/core/api/apiError';
import { useAuthStore } from '@/shared/store/authStore';
import PricingRevenueSuitePage from './PricingRevenueSuitePage';

const formatINR = (val) => {
  const num = Math.round(Number(val) || 0);
  return `₹${num.toLocaleString('en-IN')}`;
};

const reservationStatuses = {
  CONFIRMED: { label: 'Confirmed', tone: 'bg-sky-100 text-sky-900' },
  PENDING_PAYMENT: { label: 'Pending payment', tone: 'bg-amber-100 text-amber-900' },
  CHECKED_IN: { label: 'Checked in', tone: 'bg-emerald-100 text-emerald-900' },
  CHECKED_OUT: { label: 'Checked out' },
  CANCELLED: { label: 'Cancelled', tone: 'bg-rose-100 text-rose-900' },
  NO_SHOW: { label: 'No show' },
  EXPIRED: { label: 'Expired' },
  CLOSED: { label: 'Closed' },
};

function ReservationStatus({ status }) {
  const { label, tone = 'bg-muted text-muted-foreground' } = reservationStatuses[status] ?? { label: status || 'Unknown' };
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${tone}`}>
      {status === 'CHECKED_IN' && <CheckCircle2 className="size-3.5" aria-hidden="true" />}
      {label}
    </span>
  );
}

function reservationRoomNumbers(booking) {
  const historical = ['CANCELLED', 'NO_SHOW', 'EXPIRED', 'CHECKED_OUT', 'CLOSED'].includes(booking.status);
  const assignments = (booking.rooms ?? []).map(room => room.assignment);
  return {
    historical,
    numbers: assignments.filter(assignment => historical || activeAssignment(assignment)).map(assignment => assignment?.room?.number).filter(Boolean),
  };
}

function getTimeGreeting() {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good Morning';
  if (hr < 17) return 'Good Afternoon';
  return 'Good Evening';
}

const isSameDay = (dateInput, refDate) => {
  if (!dateInput || !refDate) return false;
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return false;
  return (
    d.getFullYear() === refDate.getFullYear() &&
    d.getMonth() === refDate.getMonth() &&
    d.getDate() === refDate.getDate()
  );
};

const isWithinDays = (dateInput, days) => {
  if (!dateInput) return false;
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return false;
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  return diff >= -86400000 * 2 && diff <= days * 86400000;
};

function formatRelativeTime(dateInput) {
  if (!dateInput) return 'Live';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return String(dateInput);
  const diffSec = Math.max(0, Math.floor((Date.now() - d.getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} min ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays === 1) return 'Yesterday';
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
}

function MiniSparkline({ points = [] }) {
  const safe = points.length >= 2 ? points : [0, 0, 0, 0, 0, 0, 0];
  const max = Math.max(...safe, 1);
  const min = Math.min(...safe, 0);
  const span = max - min || 1;
  const coords = safe.map((v, i) => {
    const x = (i / (safe.length - 1)) * 46 + 3;
    const y = 20 - ((v - min) / span) * 15;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  return (
    <svg viewBox="0 0 52 24" className="w-13 h-6 shrink-0" fill="none">
      <polyline
        points={coords.join(' ')}
        stroke="#16A34A"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function OccupancyRingSvg({ pct = 0 }) {
  const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
  const radius = 14;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;
  return (
    <svg viewBox="0 0 36 36" className="w-9 h-9 shrink-0 -rotate-90">
      <circle cx="18" cy="18" r={radius} fill="none" stroke="#BBF7D0" strokeWidth="4" />
      <circle
        cx="18"
        cy="18"
        r={radius}
        fill="none"
        stroke="#16A34A"
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={dashOffset}
      />
    </svg>
  );
}

function MiniAdrBarsSvg({ values = [] }) {
  const pts = values.length === 4 ? values : [1, 2, 3, 4];
  const max = Math.max(...pts, 1);
  return (
    <svg viewBox="0 0 32 24" className="w-8 h-6 shrink-0" fill="none">
      {pts.map((v, idx) => {
        const h = Math.max(5, Math.round((v / max) * 18));
        const x = 3 + idx * 7;
        const y = 22 - h;
        return (
          <rect
            key={idx}
            x={x}
            y={y}
            width="4.5"
            height={h}
            rx="1.5"
            fill={idx === 3 ? '#E11D48' : '#FB7185'}
            fillOpacity={idx === 3 ? '1' : String(0.45 + idx * 0.16)}
          />
        );
      })}
    </svg>
  );
}

export default function FrontDeskSuitePage({ defaultTab = 'dashboard' }) {
  const [extensionBooking, setExtensionBooking] = useState(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { hash } = useLocation();
  const outletCtx = useOutletContext() || {};
  const { user } = useAuthStore();

  // Active Tab: 'dashboard' | 'bookings' | 'check-in' | 'check-out' | 'allocation' | 'calendar' | 'guests' | 'police-register' | 'revenue-dashboard' | 'revenue-reports'
  const tabFromQuery = searchParams.get('tab');
  const rawActiveTab = tabFromQuery || defaultTab;
  const activeTab = ['guests', 'check-in'].includes(rawActiveTab) ? 'bookings' : rawActiveTab === 'revenue-reports' ? 'revenue-dashboard' : rawActiveTab;

  const TAB_TO_ROUTE = {
    'dashboard': '/hotel/front-desk/dashboard',
    'bookings': '/hotel/front-desk/bookings',
    'check-in': '/hotel/front-desk/bookings#hotel-guest-check-in',
    'check-out': '/hotel/front-desk/check-out',
    'allocation': '/hotel/front-desk/room-allocation',
    'calendar': '/hotel/front-desk/calendar',
    'guests': '/hotel/front-desk/bookings',
    'police-register': '/hotel/front-desk/police-register',
    'revenue-dashboard': '/hotel/front-desk/revenue-dashboard',
    'revenue-reports': '/hotel/front-desk/revenue-dashboard#hotel-revenue-reports'
  };

  const setActiveTab = (tab) => {
    if (TAB_TO_ROUTE[tab]) {
      navigate(TAB_TO_ROUTE[tab]);
    } else {
      setSearchParams({ tab });
    }
  };

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notification, setNotification] = useState(null);

  // Core Data
  const [properties, setProperties] = useState([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState('');
  const [propertyDetails, setPropertyDetails] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [roomTypes, setRoomTypes] = useState([]);
  const [opsData, setOpsData] = useState(null);
  const [policeRegisterRecords, setPoliceRegisterRecords] = useState([]);
  const [kycQueue, setKycQueue] = useState([]);
  const [maintenanceTickets, setMaintenanceTickets] = useState([]);
  const [expensesList, setExpensesList] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  // Dashboard Interactive Scope & Popover States
  const [kpiScope, setKpiScope] = useState('today'); // 'today' | 'thisWeek' | 'allTime'
  const [dailyRevPeriod, setDailyRevPeriod] = useState('today'); // 'today' | 'yesterday' | 'allTime'
  const [occupancyTrendPeriod, setOccupancyTrendPeriod] = useState('thisWeek'); // 'thisWeek' | 'lastWeek' | 'last14Days'
  const [channelPeriod, setChannelPeriod] = useState('today'); // 'today' | 'thisWeek' | 'allTime'
  const [userChangedScope, setUserChangedScope] = useState(false);
  const [dateMenuOpen, setDateMenuOpen] = useState(false);
  const [propertyMenuOpen, setPropertyMenuOpen] = useState(false);
  const [quickActionsOpen, setQuickActionsOpen] = useState(false);
  const [showGuestRequestsModal, setShowGuestRequestsModal] = useState(false);
  const [guestReqSubmitting, setGuestReqSubmitting] = useState(false);
  const [guestReqForm, setGuestReqForm] = useState({
    roomId: '',
    taskType: 'DEEP_CLEAN',
    priority: 'NORMAL',
    notes: ''
  });
  const dateMenuRef = useRef(null);
  const propertyMenuRef = useRef(null);
  const quickActionsRef = useRef(null);

  const showNotice = (msg, type = 'success') => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 4000);
  };

  // ═════════════════════════════════════════════════════════════════════
  // ── LOAD ALL FRONT DESK DATA (100% LIVE DB) ─────────────────────────
  // ═════════════════════════════════════════════════════════════════════
  const loadFrontDeskData = useCallback(async (targetPropId, silent = false) => {
    if (silent) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError('');
    try {
      const isPreview = typeof window !== 'undefined' && window.location.search.includes('themePreview=1');
      // 1. Properties - get extranet and fallback to public catalog
      let propsRes = await hotelApi.getProperties();
      let propsList = Array.isArray(propsRes) ? propsRes : (propsRes?.data || propsRes?.properties || []);
      setProperties(propsList);

      const cachedPropId = typeof window !== 'undefined' ? localStorage.getItem('klyro_selected_hotel_property_id') : '';
      const propId = [targetPropId, selectedPropertyId, cachedPropId].find(id => propsList.some(p => p.id === id)) || propsList[0]?.id || '';
      if (!propId) {
        setLoading(false);
        setRefreshing(false);
        return;
      }
      setSelectedPropertyId(propId);
      if (typeof window !== 'undefined') {
        localStorage.setItem('klyro_selected_hotel_property_id', propId);
      }

      // 2. Parallel fetch for selected property (100% live database endpoints)
      const [propDetail, pricingTypes, bookingsRes, opsRes, policeRes, kycRes, maintRes, expRes] = await Promise.all([
        hotelApi.getProperty(propId).catch(() => null),
        hotelApi.getRoomTypes(propId).catch(() => []),
        hotelApi.getBookings({ propertyId: propId }),
        hotelApi.getOperationsDashboard(propId).catch(() => null),
        !isPreview ? hotelApi.getPoliceRegister(propId).catch(() => []) : Promise.resolve([]),
        !isPreview ? hotelApi.getKycQueue(propId).catch(() => []) : Promise.resolve([]),
        !isPreview ? hotelApi.getMaintenance(propId).catch(() => []) : Promise.resolve([]),
        !isPreview ? hotelApi.getExpenses(propId).catch(() => []) : Promise.resolve([])
      ]);

      setPropertyDetails(propDetail);

      const rTypes = (pricingTypes?.length ? pricingTypes : propDetail?.roomTypes || []).map((rt) => ({
        ...rt,
        basePrice: Number(rt.baseRate ?? rt.pricing?.baseRate ?? rt.basePrice ?? 0),
        pricing: rt.pricing || {}
      }));
      setRoomTypes(rTypes);

      // Extract physical rooms: from propDetail.rooms, or flatten from roomTypes.rooms, or fallback to opsRes.rooms
      let extractedRooms = [];
      if (Array.isArray(propDetail?.rooms) && propDetail.rooms.length > 0) {
        extractedRooms = propDetail.rooms.map((r) => ({
          ...r,
          roomType: r.roomType || rTypes.find((rt) => rt.id === r.roomTypeId),
          assignments: r.assignments || []
        }));
      }

      if (extractedRooms.length === 0 && Array.isArray(rTypes)) {
        rTypes.forEach((rt) => {
          if (Array.isArray(rt.rooms)) {
            rt.rooms.forEach((r) => {
              extractedRooms.push({
                id: r.id,
                propertyId: r.propertyId || propId,
                number: r.number,
                floor: r.floor || '1',
                roomTypeId: r.roomTypeId || rt.id,
                roomType: r.roomType || { id: rt.id, name: rt.name, maxAdults: rt.maxAdults, maxChildren: rt.maxChildren, maxOccupancy: rt.maxOccupancy },
                status: r.status || 'ACTIVE',
                housekeepingStatus: r.housekeepingStatus || 'CLEAN',
                assignments: r.assignments || [],
                updatedAt: r.updatedAt
              });
            });
          }
        });
      }

      if (extractedRooms.length === 0 && Array.isArray(opsRes?.rooms)) {
        extractedRooms = opsRes.rooms.map((r) => ({
          ...r,
          roomType: r.roomType || rTypes.find((rt) => rt.id === r.roomTypeId),
          assignments: r.assignments || []
        }));
      }

      const rawBookings = Array.isArray(bookingsRes)
        ? bookingsRes
        : (bookingsRes?.data || bookingsRes?.bookings || []);

      setRooms(extractedRooms);
      setBookings(rawBookings);
      setOpsData(opsRes);
      setPoliceRegisterRecords(Array.isArray(policeRes) ? policeRes : (policeRes?.data || []));
      setKycQueue(Array.isArray(kycRes) ? kycRes : (kycRes?.data || []));
      setMaintenanceTickets(
        Array.isArray(maintRes) ? maintRes : (maintRes?.tickets || maintRes?.data || [])
      );
      setExpensesList(
        Array.isArray(expRes) ? expRes : (expRes?.expenses || expRes?.data || [])
      );

      if (!userChangedScope) {
        const todayRev = Number(opsRes?.stats?.todayRevenue || 0);
        const hasTodayBooking = rawBookings.some((b) =>
          isSameDay(b.createdAt || b.checkInDate || b.checkIn, new Date())
        );
        if (todayRev === 0 && !hasTodayBooking && rawBookings.length > 0) {
          setDailyRevPeriod('allTime');
          setChannelPeriod('allTime');
        } else {
          setDailyRevPeriod('today');
          setChannelPeriod('today');
        }
      }
    } catch (err) {
      console.error('[FrontDeskSuite] Failed to load front desk data:', err);
      setError(safeErrorMessage(err, 'Failed to sync front desk records from database'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedPropertyId, userChangedScope]);

  useEffect(() => {
    loadFrontDeskData(undefined, false);
  }, []);

  useEffect(() => {
    if (activeTab !== 'dashboard') return undefined;
    const timer = setInterval(() => {
      loadFrontDeskData(selectedPropertyId || undefined, true);
    }, 20000);
    return () => clearInterval(timer);
  }, [activeTab, selectedPropertyId, loadFrontDeskData]);

  useEffect(() => {
    const handleDocClick = (e) => {
      if (dateMenuRef.current && !dateMenuRef.current.contains(e.target)) setDateMenuOpen(false);
      if (propertyMenuRef.current && !propertyMenuRef.current.contains(e.target)) setPropertyMenuOpen(false);
      if (quickActionsRef.current && !quickActionsRef.current.contains(e.target)) setQuickActionsOpen(false);
    };
    document.addEventListener('mousedown', handleDocClick);
    return () => document.removeEventListener('mousedown', handleDocClick);
  }, []);

  // ═════════════════════════════════════════════════════════════════════
  // ── COMPUTED METRICS & QUEUES (ZERO DUMMY DATA) ─────────────────────
  // ═════════════════════════════════════════════════════════════════════
  const todayStr = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const totalRoomsCount = rooms.length;
  const occupiedRoomsCount = useMemo(() => {
    return rooms.filter((r) => r.assignments?.some((a) => a.status === 'ACTIVE')).length;
  }, [rooms]);

  const availableRoomsCount = useMemo(() => {
    return rooms.filter((r) => r.status === 'ACTIVE' && r.housekeepingStatus === 'CLEAN' && !r.assignments?.some((a) => a.status === 'ACTIVE')).length;
  }, [rooms]);

  const dirtyRoomsCount = useMemo(() => {
    return rooms.filter((r) => r.housekeepingStatus === 'DIRTY').length;
  }, [rooms]);

  // Arrivals Queue
  const arrivalsQueue = useMemo(() => {
    return bookings.filter((b) => {
      const cIn = b.checkIn ? String(b.checkIn).slice(0, 10) : '';
      return (b.status === 'CONFIRMED' || b.status === 'PENDING_PAYMENT') && (cIn === todayStr || cIn <= todayStr);
    });
  }, [bookings, todayStr]);

  // Departures Queue
  const departuresQueue = useMemo(() => {
    return bookings.filter((b) => {
      const cOut = b.checkOut ? String(b.checkOut).slice(0, 10) : '';
      return b.status === 'CHECKED_IN' && (cOut === todayStr || cOut <= todayStr);
    });
  }, [bookings, todayStr]);

  // In-House List
  const inHouseGuests = useMemo(() => {
    return bookings.filter((b) => b.status === 'CHECKED_IN');
  }, [bookings]);

  // Today's Bookings
  const todayNewBookingsCount = useMemo(() => {
    return bookings.filter((b) => b.createdAt && String(b.createdAt).slice(0, 10) === todayStr).length;
  }, [bookings, todayStr]);

  const walkInTodayCount = useMemo(() => {
    return bookings.filter((b) => (b.channel === 'WALK_IN' || b.channel === 'DIRECT') && String(b.createdAt).slice(0, 10) === todayStr).length;
  }, [bookings, todayStr]);

  // Outstanding balances list (Pending Payments)
  const pendingPaymentsList = useMemo(() => {
    return bookings.filter(
      (b) =>
        (b.status === 'CONFIRMED' || b.status === 'CHECKED_IN') &&
        Number(b.balanceAmount || 0) > 0.01
    );
  }, [bookings]);

  const pendingPaymentsTotalAmount = useMemo(() => {
    return pendingPaymentsList.reduce((sum, b) => sum + Number(b.balanceAmount || 0), 0);
  }, [pendingPaymentsList]);

  // Room Change Requests (from DB opsData or bookings)
  const roomChangeRequestsList = useMemo(() => {
    const fromOps = opsData?.roomChangeTickets || [];
    const fromBookings = inHouseGuests.filter(
      (b) =>
        (b.specialRequests || '').toLowerCase().includes('change') ||
        (b.specialRequests || '').toLowerCase().includes('swap') ||
        (b.specialRequests || '').toLowerCase().includes('transfer')
    );
    return [...fromOps, ...fromBookings];
  }, [opsData, inHouseGuests]);

  // Guest Requests (from DB tasks or in-house bookings)
  const pendingGuestRequestsList = useMemo(() => {
    const tasks = (opsData?.tasks || []).filter((t) => t.taskType !== 'CHECKOUT_CLEAN');
    const bookingReqs = inHouseGuests.filter((b) => b.specialRequests && b.specialRequests.trim().length > 0);
    return [...tasks, ...bookingReqs];
  }, [opsData, inHouseGuests]);

  // Complete 13 Front Desk metrics calculated strictly from database
  const frontDeskMetrics = useMemo(() => {
    const stats = opsData?.stats || {};
    return {
      todayCheckIns: stats.todayCheckIns ?? arrivalsQueue.length,
      todayCheckOuts: stats.todayCheckOuts ?? departuresQueue.length,
      inHouseGuests: stats.inHouseGuests ?? inHouseGuests.length,
      availableRooms: stats.availableRooms ?? availableRoomsCount,
      occupiedRooms: stats.occupiedRooms ?? occupiedRoomsCount,
      todayBookings: stats.todayBookings ?? todayNewBookingsCount,
      pendingCheckIns: stats.pendingCheckIns ?? arrivalsQueue.length,
      pendingCheckOuts: stats.pendingCheckOuts ?? departuresQueue.length,
      walkInGuests: stats.walkInGuests ?? walkInTodayCount,
      pendingPayments: stats.pendingPayments ?? pendingPaymentsList.length,
      pendingPaymentsAmount: stats.pendingPaymentsAmount ?? pendingPaymentsTotalAmount,
      roomChangeRequests: stats.roomChangeRequests ?? roomChangeRequestsList.length,
      guestRequests: stats.guestRequests ?? pendingGuestRequestsList.length,
      receptionNotificationsCount: stats.receptionNotificationsCount ?? (opsData?.notifications?.length || 0)
    };
  }, [
    opsData,
    arrivalsQueue,
    departuresQueue,
    inHouseGuests,
    availableRoomsCount,
    occupiedRoomsCount,
    todayNewBookingsCount,
    walkInTodayCount,
    pendingPaymentsList,
    pendingPaymentsTotalAmount,
    roomChangeRequestsList,
    pendingGuestRequestsList
  ]);

  // ═════════════════════════════════════════════════════════════════════
  // ── 3.1 FRONT DESK DASHBOARD ANALYTICS (100% LIVE DB, ZERO MOCK) ────
  // ═════════════════════════════════════════════════════════════════════
  const activeProperty = useMemo(
    () => properties.find((p) => p.id === selectedPropertyId) || propertyDetails || properties[0] || null,
    [properties, selectedPropertyId, propertyDetails]
  );

  const ownerFirstName = useMemo(() => {
    const raw = user?.name || propertyDetails?.name || activeProperty?.name || user?.business?.name || 'Owner';
    return String(raw).trim().split(/\s+/)[0] || 'Owner';
  }, [user, propertyDetails, activeProperty]);

  const formattedToday = useMemo(() => {
    return new Date().toLocaleDateString('en-GB', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }, []);

  const fdDashboard = useMemo(() => {
    const now = new Date();
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const stats = opsData?.stats || {};
    const opsRevDays = Array.isArray(opsData?.revenueDays) ? opsData.revenueDays : [];

    const validBookings = bookings.filter(
      (b) => !['CANCELLED', 'VOID', 'REJECTED'].includes(String(b.status || '').toUpperCase())
    );

    const getBookingAmount = (b) =>
      Number(b.totalAmount ?? b.grandTotal ?? b.amount ?? b.roomTariff ?? b.paidAmount ?? 0);

    const getBookingPaid = (b) =>
      Number(
        b.paidAmount ??
        b.advanceAmount ??
        (String(b.paymentStatus || '').toUpperCase() === 'PAID' ? getBookingAmount(b) : 0)
      );

    const getBookingDate = (b) => b.createdAt || b.checkInDate || b.checkIn || b.updatedAt;

    const getRoomNumber = (b) =>
      b.rooms?.[0]?.assignment?.room?.number ||
      b.roomNumber ||
      b.assignedRoomNumber ||
      rooms.find((r) => r.id === b.rooms?.[0]?.assignment?.roomId)?.number ||
      '';

    const todayBookingsList = validBookings.filter(
      (b) => isSameDay(getBookingDate(b), now) || isSameDay(b.checkInDate || b.checkIn, now)
    );
    const yesterdayBookingsList = validBookings.filter(
      (b) => isSameDay(getBookingDate(b), yesterday) || isSameDay(b.checkInDate || b.checkIn, yesterday)
    );
    const weekBookingsList = validBookings.filter((b) => isWithinDays(getBookingDate(b), 7));

    const useLiveOps = Boolean(opsData?.stats);
    const calcTodayRev = todayBookingsList.reduce((s, b) => s + getBookingPaid(b), 0);
    const todayRevenue = useLiveOps ? Number(stats.todayRevenue || 0) : calcTodayRev;
    const yesterdayRevenue = yesterdayBookingsList.reduce((s, b) => s + getBookingPaid(b), 0);
    const weekRevenueFromOps = opsRevDays.reduce((s, d) => s + Number(d.revenue || 0), 0);
    const weekRevenue = opsRevDays.length > 0
      ? weekRevenueFromOps
      : weekBookingsList.reduce((s, b) => s + getBookingPaid(b), 0);
    const allTimeRevenue = Math.max(
      weekRevenue,
      validBookings.reduce((s, b) => s + getBookingPaid(b), 0)
    );

    const revGrowthPct =
      yesterdayRevenue > 0
        ? Math.round(((todayRevenue - yesterdayRevenue) / yesterdayRevenue) * 100)
        : todayRevenue > 0
          ? 100
          : 0;

    const sparkline7d =
      opsRevDays.length >= 2
        ? opsRevDays.map((d) => Number(d.revenue || 0))
        : (() => {
          const pts = [];
          for (let i = 6; i >= 0; i--) {
            const d = new Date(now);
            d.setDate(now.getDate() - i);
            pts.push(
              validBookings
                .filter((b) => isSameDay(getBookingDate(b), d))
                .reduce((s, b) => s + getBookingAmount(b), 0)
            );
          }
          return pts;
        })();

    // Room Status Live Counts
    const totalRooms =
      totalRoomsCount ||
      Number(stats.totalRooms) ||
      roomTypes.reduce((s, rt) => s + Number(rt.totalRooms || rt.roomCount || rt.rooms?.length || 0), 0);

    const occupiedRooms =
      occupiedRoomsCount ||
      Number(stats.occupiedRooms) ||
      inHouseGuests.length;

    const openMaintTickets = maintenanceTickets.filter(
      (t) => !['RESOLVED', 'COMPLETED', 'CLOSED'].includes(String(t.status || '').toUpperCase())
    );

    const maintenanceRooms = Math.max(
      Number(stats.maintenanceRooms || 0),
      rooms.filter((r) => {
        const st = String(r.status || r.housekeepingStatus || '').toUpperCase();
        return st.includes('MAINT') || st.includes('OOO') || st.includes('OUT_OF_ORDER');
      }).length
    );

    const cleaningRooms = Math.max(Number(stats.cleaningRooms || 0), dirtyRoomsCount);

    const availableRooms =
      rooms.length > 0
        ? availableRoomsCount
        : Math.max(0, Number(stats.vacantRooms ?? totalRooms - occupiedRooms - maintenanceRooms - cleaningRooms));

    const occupancyPct =
      Number(stats.occupancyPct) ||
      (totalRooms > 0 ? Math.min(100, Math.round((occupiedRooms / totalRooms) * 100)) : 0);

    // Upcoming & Active Reservations
    const upcomingCount = validBookings.filter((b) => {
      const st = String(b.status || '').toUpperCase();
      const cIn = b.checkIn ? String(b.checkIn).slice(0, 10) : '';
      return (st === 'CONFIRMED' || st === 'PENDING_PAYMENT') && cIn > todayStr;
    }).length;

    const activeStaysAndUpcomingCount = Math.max(
      todayBookingsList.length,
      inHouseGuests.length + arrivalsQueue.length + upcomingCount
    );

    // ADR & RevPAR strictly from DB (never fabricate ADR/RevPAR without real stayed room-nights)
    const adr = useLiveOps ? Number(stats.adr || 0) : 0;

    const revPar = useLiveOps
      ? Number(stats.revPar || 0)
      : 0;

    const adrBars = (() => {
      const rtRates = roomTypes
        .map((rt) => Number(rt.basePrice || rt.price || 0))
        .filter((v) => v > 0)
        .sort((a, b) => a - b);
      if (rtRates.length >= 2) return rtRates.slice(-4);
      if (adr > 0) return [adr];
      return [0, 0, 0, 0];
    })();

    // 1. Hourly Room & Folio Revenue (8 AM – 10 PM)
    const buildHourlySeries = (list) => {
      const slots = [
        { hour: '8 AM', start: 0, end: 9, revenue: 0 },
        { hour: '10 AM', start: 10, end: 11, revenue: 0 },
        { hour: '12 PM', start: 12, end: 13, revenue: 0 },
        { hour: '2 PM', start: 14, end: 15, revenue: 0 },
        { hour: '4 PM', start: 16, end: 17, revenue: 0 },
        { hour: '6 PM', start: 18, end: 19, revenue: 0 },
        { hour: '8 PM', start: 20, end: 21, revenue: 0 },
        { hour: '10 PM', start: 22, end: 24, revenue: 0 }
      ];
      list.forEach((b) => {
        const dt = new Date(getBookingDate(b));
        if (Number.isNaN(dt.getTime())) return;
        const hr = dt.getHours();
        const amt = getBookingAmount(b);
        const slot = slots.find((s) => hr >= s.start && hr <= s.end) || slots[3];
        slot.revenue += amt;
      });
      return slots;
    };

    const dailyRevSeries = {
      today: buildHourlySeries(todayBookingsList),
      yesterday: buildHourlySeries(yesterdayBookingsList),
      allTime: buildHourlySeries(validBookings)
    };

    // 2. Today at a Glance Financials
    const totalPropertyExpenses = expensesList.reduce((s, ex) => s + Number(ex.amount || 0), 0);
    const todayPropertyExpenses = expensesList
      .filter((ex) => isSameDay(ex.date || ex.expenseDate || ex.createdAt, now))
      .reduce((s, ex) => s + Number(ex.amount || 0), 0);

    const buildGlance = (list, fallbackGross = 0, useTodayExpenses = false) => {
      const gross = Math.max(
        fallbackGross,
        list.reduce((s, b) => s + getBookingAmount(b), 0)
      );
      const settledRaw = list.reduce((s, b) => s + getBookingPaid(b), 0);
      const pendingFromBookings = list.reduce((s, b) => s + Number(b.balanceAmount || 0), 0);
      const pending =
        pendingFromBookings > 0
          ? pendingFromBookings
          : list === todayBookingsList && pendingPaymentsTotalAmount > 0
            ? pendingPaymentsTotalAmount
            : Math.max(0, gross - settledRaw);
      const settled = settledRaw > 0 ? settledRaw : Math.max(0, gross - pending);
      const expensesVal =
        useTodayExpenses && todayPropertyExpenses > 0 ? todayPropertyExpenses : totalPropertyExpenses;
      return {
        gross,
        settled,
        pending,
        expenses: expensesVal
      };
    };

    // 3. Recent Arrivals (strictly from DB bookings)
    const seenArrivalIds = new Set();
    const recentArrivals = [];
    [
      ...arrivalsQueue,
      ...[...validBookings]
        .filter((b) => ['CONFIRMED', 'PENDING_PAYMENT', 'CHECKED_IN'].includes(String(b.status || '').toUpperCase()))
        .sort((a, b) => new Date(b.checkIn || b.createdAt || 0) - new Date(a.checkIn || a.createdAt || 0))
    ].forEach((b) => {
      if (b?.id && !seenArrivalIds.has(b.id) && recentArrivals.length < 4) {
        seenArrivalIds.add(b.id);
        recentArrivals.push({
          ...b,
          resolvedRoomNumber: getRoomNumber(b)
        });
      }
    });

    // 4. Recent Departures (strictly from DB bookings)
    const seenDepartureIds = new Set();
    const recentDepartures = [];
    [
      ...departuresQueue,
      ...[...inHouseGuests].sort((a, b) => new Date(a.checkOut || 0) - new Date(b.checkOut || 0)),
      ...[...validBookings]
        .filter((b) => String(b.status || '').toUpperCase() === 'CHECKED_OUT')
        .sort((a, b) => new Date(b.updatedAt || b.checkOut || 0) - new Date(a.updatedAt || a.checkOut || 0))
    ].forEach((b) => {
      if (b?.id && !seenDepartureIds.has(b.id) && recentDepartures.length < 4) {
        seenDepartureIds.add(b.id);
        recentDepartures.push({
          ...b,
          resolvedRoomNumber: getRoomNumber(b)
        });
      }
    });

    // 5. Occupancy Trend (0% - 100% per day strictly from DB stay dates & room inventory)
    const buildOccupancySeries = (numDays, offsetDays = 0) => {
      const series = [];
      const denom = Math.max(1, totalRooms);
      for (let i = numDays - 1; i >= 0; i--) {
        const d = new Date(now);
        d.setHours(12, 0, 0, 0);
        d.setDate(d.getDate() - i - offsetDays);
        const dayIso = d.toISOString().slice(0, 10);
        const label =
          numDays <= 7
            ? d.toLocaleDateString('en-GB', { weekday: 'short' })
            : d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });

        let stayedRooms = 0;
        if (totalRooms > 0) {
          validBookings.forEach((b) => {
            const cIn = b.checkIn ? String(b.checkIn).slice(0, 10) : '';
            const cOut = b.checkOut ? String(b.checkOut).slice(0, 10) : '';
            if (!cIn) return;
            const roomQty = Math.max(1, Array.isArray(b.rooms) && b.rooms.length > 0 ? b.rooms.length : 1);
            if ((cOut && cIn <= dayIso && dayIso < cOut) || (cIn === dayIso && (!cOut || cOut === cIn))) {
              stayedRooms += roomQty;
            }
          });
        }

        let pct = totalRooms > 0 ? Math.min(100, Math.round((stayedRooms / denom) * 100)) : 0;
        if (i === 0 && offsetDays === 0 && occupancyPct > pct) {
          pct = occupancyPct;
        }
        series.push({ day: label, occupancy: pct, roomsOccupied: stayedRooms });
      }
      return series;
    };

    // 6. Booking Channels Mix (Direct & Walk-In / HeyLane App & Web / OTA & Corporate)
    const buildChannelMix = (list) => {
      let walkIn = 0;
      let appWeb = 0;
      let otaCorp = 0;
      list.forEach((b) => {
        const ch = String(b.channel || b.source || b.bookingSource || 'WALK_IN').toUpperCase();
        if (
          ch.includes('OTA') ||
          ch.includes('CHANNEL') ||
          ch.includes('MMT') ||
          ch.includes('AGODA') ||
          ch.includes('BOOKING') ||
          ch.includes('CORP')
        ) {
          otaCorp += 1;
        } else if (ch.includes('APP') || ch.includes('WEB') || ch.includes('HEYLANE') || ch.includes('ONLINE')) {
          appWeb += 1;
        } else {
          walkIn += 1;
        }
      });
      const total = walkIn + appWeb + otaCorp;
      const denom = total || 1;
      return {
        total,
        walkIn,
        walkInPct: total > 0 ? Math.round((walkIn / denom) * 100) : 0,
        appWeb,
        appWebPct: total > 0 ? Math.round((appWeb / denom) * 100) : 0,
        otaCorp,
        otaCorpPct: total > 0 ? Math.round((otaCorp / denom) * 100) : 0
      };
    };

    // 7. Live Reception Activity Stream (strictly from DB bookings & opsData.recentActivities)
    const activityItems = [];
    const seenActKeys = new Set();

    if (Array.isArray(opsData?.recentActivities)) {
      opsData.recentActivities.forEach((act, idx) => {
        const key = act.id || `ops-act-${idx}`;
        if (seenActKeys.has(key)) return;
        seenActKeys.add(key);
        const rawTitle = String(act.title || 'Update');
        const lower = rawTitle.toLowerCase();
        const kind = lower.includes('check-in') || lower.includes('checked in')
          ? 'CHECK_IN'
          : lower.includes('check-out') || lower.includes('checked out')
            ? 'CHECK_OUT'
            : 'BOOKING';
        activityItems.push({
          id: key,
          kind,
          badgeLabel: kind === 'CHECK_IN' ? 'Check-in' : kind === 'CHECK_OUT' ? 'Check-out' : rawTitle,
          detail: act.desc || rawTitle,
          timeLabel: act.createdAt ? formatRelativeTime(act.createdAt) : (act.time || 'Recent'),
          sortTime: act.createdAt ? new Date(act.createdAt).getTime() : Date.now() - idx * 60000
        });
      });
    }

    [...validBookings]
      .sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0))
      .slice(0, 8)
      .forEach((b) => {
        const key = `bk-act-${b.id}-${b.status}`;
        if (seenActKeys.has(key)) return;
        seenActKeys.add(key);
        const st = String(b.status || '').toUpperCase();
        const rm = getRoomNumber(b);
        const cIn = new Date(b.checkIn);
        const cOut = new Date(b.checkOut);
        const nights =
          !Number.isNaN(cIn.getTime()) && !Number.isNaN(cOut.getTime())
            ? Math.max(1, Math.ceil((cOut - cIn) / 86400000))
            : 1;
        const ts = b.updatedAt || b.createdAt || b.checkIn;

        if (st === 'CHECKED_IN') {
          activityItems.push({
            id: key,
            kind: 'CHECK_IN',
            badgeLabel: 'Check-in',
            detail: `${b.guestName || 'Guest'}${rm ? ` – Room ${rm}` : ''}`,
            timeLabel: formatRelativeTime(ts),
            sortTime: new Date(ts || 0).getTime(),
            booking: b
          });
        } else if (st === 'CHECKED_OUT') {
          activityItems.push({
            id: key,
            kind: 'CHECK_OUT',
            badgeLabel: 'Check-out',
            detail: `${b.guestName || 'Guest'}${rm ? ` – Room ${rm}` : ''}`,
            timeLabel: formatRelativeTime(ts),
            sortTime: new Date(ts || 0).getTime(),
            booking: b
          });
        } else {
          activityItems.push({
            id: key,
            kind: 'BOOKING',
            badgeLabel: 'New Booking',
            detail: `${b.guestName || 'Guest'} – ${nights} ${nights === 1 ? 'Night' : 'Nights'}`,
            timeLabel: formatRelativeTime(b.createdAt || ts),
            sortTime: new Date(b.createdAt || ts || 0).getTime(),
            booking: b
          });
        }
      });

    activityItems.sort((a, b) => b.sortTime - a.sortTime);

    return {
      todayRevenue,
      weekRevenue,
      allTimeRevenue,
      revGrowthPct,
      sparkline7d,
      todayReservationsCount: activeStaysAndUpcomingCount,
      weekReservationsCount: weekBookingsList.length,
      allTimeReservationsCount: validBookings.length,
      upcomingCount,
      totalRooms,
      occupiedRooms,
      availableRooms,
      cleaningRooms,
      maintenanceRooms,
      openMaintenanceCount: openMaintTickets.length || maintenanceRooms,
      occupancyPct,
      adr,
      revPar,
      adrBars,
      dailyRevSeries,
      glance: {
        today: buildGlance(todayBookingsList, todayRevenue, true),
        thisWeek: buildGlance(weekBookingsList, weekRevenue, false),
        allTime: buildGlance(validBookings, allTimeRevenue, false)
      },
      recentArrivals,
      recentDepartures,
      occupancyTrend: {
        thisWeek: buildOccupancySeries(7, 0),
        lastWeek: buildOccupancySeries(7, 7),
        last14Days: buildOccupancySeries(14, 0)
      },
      channelMix: {
        today: buildChannelMix(todayBookingsList),
        thisWeek: buildChannelMix(weekBookingsList),
        allTime: buildChannelMix(validBookings)
      },
      receptionActivities: activityItems.slice(0, 4)
    };
  }, [
    opsData,
    bookings,
    rooms,
    roomTypes,
    maintenanceTickets,
    expensesList,
    totalRoomsCount,
    occupiedRoomsCount,
    availableRoomsCount,
    dirtyRoomsCount,
    inHouseGuests,
    arrivalsQueue,
    departuresQueue,
    pendingPaymentsTotalAmount,
    todayStr
  ]);

  const fdDisplayedRevenue =
    kpiScope === 'allTime'
      ? fdDashboard.allTimeRevenue
      : kpiScope === 'thisWeek'
        ? fdDashboard.weekRevenue
        : fdDashboard.todayRevenue;

  const fdRevenueLabel =
    kpiScope === 'allTime'
      ? 'Total Revenue'
      : kpiScope === 'thisWeek'
        ? 'Week Revenue'
        : "Today's Revenue";

  const fdDisplayedReservations =
    kpiScope === 'allTime'
      ? fdDashboard.allTimeReservationsCount
      : kpiScope === 'thisWeek'
        ? fdDashboard.weekReservationsCount
        : fdDashboard.todayReservationsCount;

  const fdDailyChartData = useMemo(() => {
    const series = fdDashboard.dailyRevSeries[dailyRevPeriod] || fdDashboard.dailyRevSeries.today || [];
    let maxVal = -1;
    let peakIndex = -1;
    series.forEach((pt, idx) => {
      if (pt.revenue > maxVal) {
        maxVal = pt.revenue;
        peakIndex = idx;
      }
    });
    return series.map((pt, idx) => ({
      ...pt,
      isPeak: maxVal > 0 && idx === peakIndex
    }));
  }, [fdDashboard, dailyRevPeriod]);

  const fdRoomStatusDonut = useMemo(() => {
    const occ = fdDashboard.occupiedRooms || 0;
    const avl = fdDashboard.availableRooms || 0;
    const cln = fdDashboard.cleaningRooms || 0;
    const mnt = fdDashboard.maintenanceRooms || 0;
    if (occ + avl + cln + mnt === 0) {
      return [{ name: 'No Rooms Yet', value: 1, color: '#E5DDD5' }];
    }
    return [
      { name: 'Occupied', value: occ, color: '#2563EB' },
      { name: 'Available', value: avl, color: '#22C55E' },
      { name: 'Cleaning', value: cln, color: '#F59E0B' },
      { name: 'Maint / OOO', value: mnt, color: '#EF4444' }
    ].filter((d) => d.value > 0);
  }, [fdDashboard]);

  const fdActiveGlance = useMemo(() => {
    if (kpiScope === 'allTime') return { ...fdDashboard.glance.allTime, label: 'Overall at a Glance' };
    if (kpiScope === 'thisWeek') return { ...fdDashboard.glance.thisWeek, label: 'This Week at a Glance' };
    if (fdDashboard.glance.today.gross === 0 && fdDashboard.glance.allTime.gross > 0 && !userChangedScope) {
      return { ...fdDashboard.glance.allTime, label: 'Today at a Glance' };
    }
    return { ...fdDashboard.glance.today, label: 'Today at a Glance' };
  }, [fdDashboard, kpiScope, userChangedScope]);

  const fdChannelStats = useMemo(() => {
    const todayMix = fdDashboard.channelMix.today;
    if (channelPeriod === 'today' && todayMix.total === 0 && fdDashboard.channelMix.allTime.total > 0 && !userChangedScope) {
      return fdDashboard.channelMix.allTime;
    }
    return fdDashboard.channelMix[channelPeriod] || fdDashboard.channelMix.allTime;
  }, [fdDashboard, channelPeriod, userChangedScope]);

  const fdChannelDonut = useMemo(() => {
    if (fdChannelStats.total === 0) {
      return [{ name: 'No Bookings', value: 1, color: '#E5DDD5' }];
    }
    return [
      { name: 'Direct & Walk-In', value: fdChannelStats.walkIn, color: '#16A34A' },
      { name: 'HeyLane App & Web', value: fdChannelStats.appWeb, color: '#8B5CF6' },
      { name: 'OTA & Corporate', value: fdChannelStats.otaCorp, color: '#2563EB' }
    ].filter((d) => d.value > 0);
  }, [fdChannelStats]);

  const fdOccupancyTrendData = useMemo(
    () => fdDashboard.occupancyTrend[occupancyTrendPeriod] || fdDashboard.occupancyTrend.thisWeek,
    [fdDashboard, occupancyTrendPeriod]
  );

  const renderFdPeakDot = (props) => {
    const { cx, cy, payload } = props;
    if (!cx || !cy) return null;
    if (!payload?.isPeak) {
      return <circle key={`dot-${payload?.hour}`} cx={cx} cy={cy} r={3.5} fill="#FFFFFF" stroke="#EA6C1E" strokeWidth={2} />;
    }
    const labelText = formatINR(payload.revenue);
    const pillW = Math.max(48, labelText.length * 7.2 + 16);
    return (
      <g key={`peak-${payload.hour}`}>
        <rect
          x={cx - pillW / 2}
          y={Math.max(4, cy - 32)}
          width={pillW}
          height={21}
          rx={10.5}
          fill="#FDEBD7"
          stroke="#F4C79B"
          strokeWidth={1}
        />
        <text
          x={cx}
          y={Math.max(18, cy - 18)}
          textAnchor="middle"
          fill="#9A3412"
          fontSize="10.5"
          fontWeight="800"
        >
          {labelText}
        </text>
        <circle cx={cx} cy={cy} r={5} fill="#EA6C1E" stroke="#FFFFFF" strokeWidth={2} />
      </g>
    );
  };

  const handleCreateGuestRequest = async (e) => {
    e.preventDefault();
    const targetRoomId = guestReqForm.roomId || rooms[0]?.id;
    if (!targetRoomId) {
      showNotice('Please add at least one room to log a room service / guest request', 'error');
      return;
    }
    if (!guestReqForm.notes.trim()) {
      showNotice('Please enter the guest request details', 'error');
      return;
    }
    setGuestReqSubmitting(true);
    try {
      await hotelApi.createHousekeepingTask({
        propertyId: selectedPropertyId,
        roomId: targetRoomId,
        priority: guestReqForm.priority || 'NORMAL',
        taskType: guestReqForm.taskType || 'DEEP_CLEAN',
        notes: guestReqForm.notes.trim()
      });
      const roomNum = rooms.find((r) => r.id === targetRoomId)?.number || '';
      showNotice(`Guest request logged for Room #${roomNum}!`);
      setGuestReqForm({ roomId: '', taskType: 'DEEP_CLEAN', priority: 'NORMAL', notes: '' });
      await loadFrontDeskData(selectedPropertyId, true);
    } catch (err) {
      showNotice(safeErrorMessage(err, 'Failed to log guest request'), 'error');
    } finally {
      setGuestReqSubmitting(false);
    }
  };

  const handleCompleteGuestRequestTask = async (taskId) => {
    try {
      await hotelApi.updateHousekeepingTask(taskId, { status: 'DONE' });
      showNotice('Guest request marked as resolved!');
      await loadFrontDeskData(selectedPropertyId, true);
    } catch (err) {
      showNotice(safeErrorMessage(err, 'Could not update request status'), 'error');
    }
  };

  // ═════════════════════════════════════════════════════════════════════
  // ── 3.5 ROOM ALLOCATION & TRANSFER COMPUTATIONS ─────────────────────
  // ═════════════════════════════════════════════════════════════════════

  // 1. Unallocated confirmed bookings waiting for physical room assignment
  const unallocatedBookings = useMemo(() => {
    return bookings.filter(
      (b) =>
        ['CONFIRMED', 'CHECKED_IN'].includes(b.status) &&
        b.rooms?.some((r) => !r.assignment || r.assignment?.status !== 'ACTIVE')
    );
  }, [bookings]);

  // 2. Room Allocation Tab State
  const allocationBookingFromUrl = searchParams.get('bookingId') || '';
  const [allocationTargetBookingId, setAllocationTargetBookingId] = useState(allocationBookingFromUrl);
  useEffect(() => {
    if (allocationBookingFromUrl) setAllocationTargetBookingId(allocationBookingFromUrl);
  }, [allocationBookingFromUrl]);
  const openBookingAllocation = (booking) => {
    setAllocationTargetBookingId(booking.id);
    navigate(`/hotel/front-desk/room-allocation?${new URLSearchParams({ bookingId: booking.id })}`);
  };
  const [allocationBookingFilterType, setAllocationBookingFilterType] = useState('UNALLOCATED'); // 'UNALLOCATED' | 'IN_HOUSE' | 'ALL'
  const [allocationCategoryFilter, setAllocationCategoryFilter] = useState('ALL');
  const [allocationFloorFilter, setAllocationFloorFilter] = useState('ALL');
  const [allocationStatusFilter, setAllocationStatusFilter] = useState('ALL');
  const [allocationSearchQuery, setAllocationSearchQuery] = useState('');
  const [allocationViewMode, setAllocationViewMode] = useState('table'); // 'table' | 'grid'
  const [allocationConnectingOnly, setAllocationConnectingOnly] = useState(false);
  const [roomChangeMode, setRoomChangeMode] = useState('TRANSFER'); // 'TRANSFER' | 'UPGRADE' | 'DOWNGRADE'
  const [roomChangeSelectedRoomId, setRoomChangeSelectedRoomId] = useState('');
  const [roomChangeReasonType, setRoomChangeReasonType] = useState('Guest requested room transfer');
  const [roomChangeCustomNotes, setRoomChangeCustomNotes] = useState('');
  const [allocationSubmitting, setAllocationSubmitting] = useState(false);
  const [multiRoomAssignments, setMultiRoomAssignments] = useState({});

  // 3. Bookings available for 3.5 Room Allocation selector
  const allocationBookingCandidates = useMemo(() => {
    if (allocationBookingFilterType === 'UNALLOCATED') {
      return unallocatedBookings;
    }
    if (allocationBookingFilterType === 'IN_HOUSE') {
      return inHouseGuests;
    }
    return bookings.filter((b) => ['CONFIRMED', 'CHECKED_IN'].includes(b.status));
  }, [allocationBookingFilterType, unallocatedBookings, inHouseGuests, bookings]);

  // 4. The active target booking for allocation or room change
  const allocationTargetBooking = useMemo(() => {
    if (allocationTargetBookingId) {
      return bookings.find((b) => b.id === allocationTargetBookingId) || null;
    }
    // Default fallback: first unallocated booking, or first in-house guest, or first confirmed
    return unallocatedBookings[0] || inHouseGuests[0] || bookings.find((b) => ['CONFIRMED', 'CHECKED_IN'].includes(b.status)) || null;
  }, [bookings, allocationTargetBookingId, unallocatedBookings, inHouseGuests]);

  // 5. Connecting rooms mapping: finds adjacent rooms on same floor with consecutive numbers
  const connectingRoomsMap = useMemo(() => {
    const map = {};
    rooms.forEach((r) => {
      const num = parseInt(r.number, 10);
      if (isNaN(num)) return;
      const partner = rooms.find(
        (other) =>
          other.id !== r.id &&
          String(other.floor || '1') === String(r.floor || '1') &&
          Math.abs(parseInt(other.number, 10) - num) === 1
      );
      if (partner) {
        map[r.id] = partner;
      }
    });
    return map;
  }, [rooms]);

  // 6. Evaluates physical room availability with strict date overlap and housekeeping checks
  const evaluateRoomAvailability = useCallback(
    (room, targetBooking) => {
      // 1. Maintenance / Out of Order / Blocked
      if (room.status === 'OUT_OF_ORDER' || room.housekeepingStatus === 'OUT_OF_SERVICE') {
        return {
          status: 'MAINTENANCE',
          label: 'Maintenance',
          actionText: 'Blocked',
          assignable: false,
          badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
          dotClass: 'bg-rose-500',
          reason: 'Room is Out of Order / Under Maintenance'
        };
      }

      // 2. Housekeeping / Cleaning (date-based future reservations allow rooms awaiting turnover; immediate check-in requires READY)
      if (!targetBooking?.allowDirtyFuture && !isRoomOperationallyReady(room)) {
        return {
          status: 'CLEANING',
          label: 'Cleaning',
          actionText: 'Not ready',
          assignable: false,
          badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
          dotClass: 'bg-amber-500',
          reason: 'Room needs cleaning before guest can be assigned'
        };
      }

      // 3. Check if this room is already allocated to the current target booking
      const isAlreadyTargetRoom = targetBooking?.rooms?.some(
        (r) => r.assignment?.roomId === room.id && r.assignment?.status !== 'CANCELLED'
      );
      if (isAlreadyTargetRoom) {
        return {
          status: 'CURRENT_ASSIGNMENT',
          label: 'Allocated to Guest',
          actionText: 'Current Room',
          assignable: false,
          badgeClass: 'bg-purple-100 text-purple-900 border-purple-300',
          dotClass: 'bg-purple-600',
          conflictBooking: targetBooking,
          reason: `Currently allocated to ${targetBooking.guestName}`
        };
      }

      // 4. Date Range Overlap Check against other confirmed or checked-in reservations
      if (targetBooking?.checkIn && targetBooking?.checkOut) {
        const targetIn = new Date(targetBooking.checkIn).getTime();
        const targetOut = new Date(targetBooking.checkOut).getTime();

        const conflict = bookings.find((b) => {
          if (b.id === targetBooking.id) return false;
          if (!['CONFIRMED', 'CHECKED_IN'].includes(b.status)) return false;
          const isAssigned = b.rooms?.some(
            (r) => r.assignment?.roomId === room.id && r.assignment?.status !== 'CANCELLED'
          );
          if (!isAssigned) return false;

          const bIn = new Date(b.checkIn).getTime();
          const bOut = new Date(b.checkOut).getTime();
          // Overlap: existing arrival < target departure && existing departure > target arrival
          return bIn < targetOut && bOut > targetIn;
        });

        if (conflict) {
          const isCheckedIn = conflict.status === 'CHECKED_IN';
          return {
            status: 'OCCUPIED',
            label: isCheckedIn ? 'Occupied' : 'Allocated / Reserved',
            actionText: 'Not available',
            assignable: false,
            badgeClass: isCheckedIn ? 'bg-rose-100 text-rose-900 border-rose-300' : 'bg-purple-100 text-purple-900 border-purple-300',
            dotClass: isCheckedIn ? 'bg-rose-600' : 'bg-purple-600',
            conflictBooking: conflict,
            reason: `${isCheckedIn ? 'Occupied by' : 'Reserved by'} ${conflict.guestName} (${String(conflict.checkIn).slice(0, 10)} to ${String(conflict.checkOut).slice(0, 10)})`
          };
        }
      }

      // 5. Current active physical occupant check (from bookings or room.assignments)
      const activeBookingOccupant = bookings.find((b) => {
        if (targetBooking && b.id === targetBooking.id) return false;
        if (!['CONFIRMED', 'CHECKED_IN'].includes(b.status)) return false;
        return b.rooms?.some(
          (r) => r.assignment?.roomId === room.id && r.assignment?.status !== 'CANCELLED'
        );
      });

      const activeAssignment = room.assignments?.find((a) => a.status === 'ACTIVE');
      const occupant = activeBookingOccupant || (activeAssignment && activeAssignment.bookingId !== targetBooking?.id ? bookings.find((b) => b.id === activeAssignment.bookingId) : null);

      if (occupant) {
        const isCheckedIn = occupant.status === 'CHECKED_IN';
        return {
          status: 'OCCUPIED',
          label: isCheckedIn ? 'Occupied' : 'Allocated / Reserved',
          actionText: 'Not available',
          assignable: false,
          badgeClass: isCheckedIn ? 'bg-rose-100 text-rose-900 border-rose-300' : 'bg-purple-100 text-purple-900 border-purple-300',
          dotClass: isCheckedIn ? 'bg-rose-600' : 'bg-purple-600',
          conflictBooking: occupant,
          reason: `${isCheckedIn ? 'Occupied by' : 'Allocated to'} ${occupant.guestName || 'In-House Guest'} (#${occupant.bookingNumber || occupant.id?.slice(0, 8)})`
        };
      }

      // 6. Clean, active, and zero date conflicts -> Available & Assignable!
      return {
        status: 'AVAILABLE',
        label: 'Available',
        actionText: 'Assign',
        assignable: true,
        badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        dotClass: 'bg-emerald-500',
        reason: 'Clean, verified, and 0 reservation date conflicts'
      };
    },
    [bookings]
  );

  // 7. Suggested Available Rooms for fast 1-click allocation (matches booked category, 0 conflicts, clean)
  const suggestedRooms = useMemo(() => {
    if (!allocationTargetBooking) return [];
    const bookedCategoryTypeId = allocationTargetBooking.rooms?.[0]?.roomTypeId;

    return rooms
      .filter((r) => {
        if (bookedCategoryTypeId && r.roomTypeId !== bookedCategoryTypeId) return false;
        const evalRes = evaluateRoomAvailability(r, allocationTargetBooking);
        return evalRes.assignable;
      })
      .slice(0, 4);
  }, [allocationTargetBooking, rooms, evaluateRoomAvailability]);

  // 8. Filtered rooms list for 3.5 Room Allocation table and floor grid
  const filteredAllocationRooms = useMemo(() => {
    return rooms.filter((r) => {
      // 1. Search Query
      if (allocationSearchQuery.trim()) {
        const q = allocationSearchQuery.toLowerCase();
        const matchesNum = String(r.number).toLowerCase().includes(q);
        const matchesType = (r.roomType?.name || '').toLowerCase().includes(q);
        if (!matchesNum && !matchesType) return false;
      }
      // 2. Category Filter
      if (allocationCategoryFilter !== 'ALL' && r.roomTypeId !== allocationCategoryFilter) {
        return false;
      }
      // 3. Floor Filter
      if (allocationFloorFilter !== 'ALL' && String(r.floor || '1') !== String(allocationFloorFilter)) {
        return false;
      }
      // 4. Connecting Rooms Filter
      if (allocationConnectingOnly && !connectingRoomsMap[r.id]) {
        return false;
      }
      // 5. Status Filter
      if (allocationStatusFilter !== 'ALL') {
        const evalRes = evaluateRoomAvailability(r, allocationTargetBooking);
        if (evalRes.status !== allocationStatusFilter) return false;
      }
      return true;
    });
  }, [
    rooms,
    allocationSearchQuery,
    allocationCategoryFilter,
    allocationFloorFilter,
    allocationConnectingOnly,
    connectingRoomsMap,
    allocationStatusFilter,
    evaluateRoomAvailability,
    allocationTargetBooking
  ]);

  // 9. Sync multi-room allocations whenever allocationTargetBooking changes
  useEffect(() => {
    if (allocationTargetBooking) {
      const initialMap = {};
      allocationTargetBooking.rooms?.forEach((br) => {
        initialMap[br.id] = br.assignment?.roomId || '';
      });
      setMultiRoomAssignments(initialMap);
      setRoomChangeSelectedRoomId('');
    }
  }, [allocationTargetBooking?.id]);

  // 10. Room Allocation & Transfer Audit History
  const roomAllocationAuditHistory = useMemo(() => {
    const list = opsData?.bookingHistories || [];
    const allocationOnly = list.filter((h) => {
      const r = (h.reason || '').toLowerCase();
      return (
        r.includes('room') ||
        r.includes('transfer') ||
        r.includes('upgrade') ||
        r.includes('downgrade') ||
        r.includes('assigned') ||
        r.includes('allocated')
      );
    });
    return allocationOnly.length > 0 ? allocationOnly : list.slice(0, 8);
  }, [opsData?.bookingHistories]);

  // ═════════════════════════════════════════════════════════════════════
  // ── MODALS STATE ───────────────────────────────────────────────────
  // ═════════════════════════════════════════════════════════════════════
  // 1. Create Booking / Walk-in Modal
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [hourlySlots, setHourlySlots] = useState(null);
  const [hourlyQuoteResult, setHourlyQuoteResult] = useState(null);
  const [hourlyLoading, setHourlyLoading] = useState(false);
  const [hourlyError, setHourlyError] = useState('');
  const [hourlyRefresh, setHourlyRefresh] = useState(0);
  const [stayModeFilter, setStayModeFilter] = useState('ALL');
  const [bookingPricingLoading, setBookingPricingLoading] = useState(false);
  const [bookingPricingError, setBookingPricingError] = useState('');
  const bookingIdempotencyKey = useRef(null);
  const pricingRequestId = useRef(0);
  const [bookingForm, setBookingForm] = useState({
    stayMode: 'NIGHTLY',
    checkInTime: '',
    guestName: '',
    guestPhone: '',
    guestEmail: '',
    roomTypeId: '',
    roomId: '',
    checkIn: new Date().toISOString().slice(0, 10),
    checkOut: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    adults: 1,
    children: 0,
    totalAmount: '',
    advanceAmount: '0',
    paymentMode: 'CASH',
    channel: 'WALK_IN',
    specialRequests: '',
    autoCheckIn: true,
    identityVerified: false
  });

  useEffect(() => {
    bookingIdempotencyKey.current = null;
    setBookingForm(prev => ({ ...prev, roomTypeId: '', roomId: '', checkInTime: '', advanceAmount: '0' }));
  }, [selectedPropertyId]);

  const hourlyBooking = bookingForm.stayMode === 'HOURLY';
  const hotelToday = new Intl.DateTimeFormat('en-CA', {
    timeZone: activeProperty?.timeZone || 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(new Date());
  const hourlyCategoryId = bookingForm.roomTypeId || roomTypes[0]?.id;
  const quotedAdults = bookingForm.checkInTime ? Number(bookingForm.adults) : undefined;
  const quotedChildren = bookingForm.checkInTime ? Number(bookingForm.children) : undefined;
  const hourlySlotKey = JSON.stringify([selectedPropertyId, hourlyCategoryId, bookingForm.checkIn]);
  const hourlyQuoteKey = JSON.stringify([hourlySlotKey, bookingForm.checkInTime, quotedAdults, quotedChildren]);
  const hourlyQuote = hourlyQuoteResult?.key === hourlyQuoteKey ? hourlyQuoteResult.quote : null;
  const currentHourlySlots = hourlySlots?.key === hourlySlotKey ? hourlySlots.data : null;
  const timeSlots = currentHourlySlots?.slots ?? [];
  const readyHourlyRooms = hourlyQuote?.rooms?.filter(room => room.ready) ?? [];
  const canCheckInHourly = Date.parse(hourlyQuote?.hourlySchedule?.startsAt) <= Date.now() && readyHourlyRooms.length > 0;
  const refreshHourlyTimes = () => {
    setHourlySlots(null);
    setHourlyQuoteResult(null);
    bookingIdempotencyKey.current = null;
    setBookingForm(prev => ({ ...prev, checkInTime: '', roomId: '', advanceAmount: '0', autoCheckIn: false, identityVerified: false }));
    setHourlyRefresh(value => value + 1);
  };
  const formatHourlyTime = (value, timeZone) => value
    ? new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone }).format(new Date(value))
    : '';

  useEffect(() => {
    if (!showBookingModal || !hourlyBooking || !selectedPropertyId || !hourlyCategoryId || !bookingForm.checkIn) {
      setHourlyLoading(false);
      setHourlyError('');
      return;
    }
    const request = new AbortController();
    setHourlyLoading(true);
    setHourlyError('');
    hotelApi.getHourlyAvailability({
      propertyId: selectedPropertyId, roomTypeId: hourlyCategoryId, checkIn: bookingForm.checkIn,
      ...(bookingForm.checkInTime ? { checkInTime: bookingForm.checkInTime, adults: quotedAdults, children: quotedChildren } : {}),
    }, request.signal).then(data => {
      if (request.signal.aborted) return;
      if (!data) throw new Error('Hourly availability is unavailable for this property.');
      if (bookingForm.checkInTime) setHourlyQuoteResult({ key: hourlyQuoteKey, quote: data });
      else setHourlySlots({ key: hourlySlotKey, data });
    }).catch(error => {
      if (request.signal.aborted) return;
      setHourlyError(['NETWORK_ERROR', 'TIMEOUT'].includes(error?.code)
        ? 'Could not reach the hotel availability service. Refresh times to retry.'
        : safeErrorMessage(error, 'Hourly availability could not be loaded.'));
    }).finally(() => { if (!request.signal.aborted) setHourlyLoading(false); });
    return () => request.abort();
  }, [showBookingModal, hourlyBooking, selectedPropertyId, hourlyCategoryId, bookingForm.checkIn, bookingForm.checkInTime, quotedAdults, quotedChildren, hourlySlotKey, hourlyQuoteKey, hourlyRefresh]);

  // Auto-calculated stay pricing breakdown for the booking form
  const bookingPricingPreview = useMemo(() => {
    if (hourlyBooking) return {
      nightlyRates: [],
      calculatedTotal: Number(hourlyQuote?.grandTotal ?? 0),
    };
    const cIn = bookingForm.checkIn ? new Date(bookingForm.checkIn) : new Date();
    const cOut = bookingForm.checkOut ? new Date(bookingForm.checkOut) : new Date(Date.now() + 86400000);
    const diffTime = Math.max(86400000, cOut.getTime() - cIn.getTime());
    const nights = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));

    let selectedRt = null;
    if (bookingForm.roomId) {
      const rm = rooms.find((r) => r.id === bookingForm.roomId);
      if (rm) {
        selectedRt = rm.roomType || roomTypes.find((rt) => rt.id === rm.roomTypeId);
      }
    }
    if (!selectedRt && bookingForm.roomTypeId) {
      selectedRt = roomTypes.find((rt) => rt.id === bookingForm.roomTypeId);
    }
    if (!selectedRt && roomTypes.length > 0) {
      selectedRt = roomTypes[0];
    }

    const rates = Array.from({ length: nights }, (_, offset) => {
      const night = new Date(`${bookingForm.checkIn || new Date().toISOString().slice(0, 10)}T00:00:00Z`);
      night.setUTCDate(night.getUTCDate() + offset);
      const dateKey = night.toISOString().slice(0, 10);
      const seasonalOverride = selectedRt?.seasonalRates?.[dateKey];
      if (Number.isFinite(Number(seasonalOverride)) && Number(seasonalOverride) > 0) {
        return Number(seasonalOverride);
      }
      const weekendRate = Number(selectedRt?.pricing?.weekendRate ?? 0);
      const isWeekend = night.getUTCDay() === 0 || night.getUTCDay() === 6;
      const dateRate = selectedRt?.dateRates?.[dateKey];
      if (selectedRt?.hasDateRates && Number(dateRate) > 0) return Number(dateRate);
      return isWeekend && weekendRate > 0 ? weekendRate : Number(selectedRt?.basePrice ?? 0);
    });
    const nightlyRate = rates.length ? rates[0] : 0;
    const calculatedTotal = rates.reduce((sum, rate) => sum + rate, 0);

    return {
      nights,
      nightlyRate,
      nightlyRates: rates,
      calculatedTotal,
      categoryName: selectedRt?.name || 'Selected Room'
    };
  }, [bookingForm.checkIn, bookingForm.checkOut, bookingForm.roomId, bookingForm.roomTypeId, rooms, roomTypes, hourlyBooking, hourlyQuote]);

  useEffect(() => {
    if (!showBookingModal || hourlyBooking || !selectedPropertyId || !bookingForm.checkIn || !bookingForm.checkOut || bookingForm.checkOut <= bookingForm.checkIn) return;
    const requestId = ++pricingRequestId.current;
    let cancelled = false;
    setBookingPricingLoading(true);
    setBookingPricingError('');
    hotelApi.getRoomTypes(selectedPropertyId, bookingForm.checkIn, bookingForm.checkOut)
      .then((types) => {
        if (cancelled || requestId !== pricingRequestId.current) return;
        if (!types?.length) {
          setBookingPricingError('No room categories or valid rates are available for these dates.');
          return;
        }
        setRoomTypes(types.map((rt) => ({ ...rt, basePrice: Number(rt.baseRate ?? rt.pricing?.baseRate ?? rt.basePrice ?? 0), pricing: rt.pricing || {} })));
      })
      .catch(() => {
        if (!cancelled && requestId === pricingRequestId.current) setBookingPricingError('Room pricing could not be loaded. Please retry before continuing.');
      })
      .finally(() => {
        if (!cancelled && requestId === pricingRequestId.current) setBookingPricingLoading(false);
      });
    return () => { cancelled = true; };
  }, [showBookingModal, selectedPropertyId, bookingForm.checkIn, bookingForm.checkOut, hourlyBooking]);

  // Sync automatic total price into bookingForm whenever category, room, or stay dates change
  useEffect(() => {
    if (showBookingModal) {
      const calculated = bookingPricingPreview.calculatedTotal;
      setBookingForm((prev) => {
        return {
          ...prev,
          roomTypeId: prev.roomTypeId || roomTypes[0]?.id || '',
          totalAmount: String(calculated),
          advanceAmount: prev.advanceAmount ?? '0'
        };
      });
    }
  }, [showBookingModal, bookingPricingPreview.calculatedTotal, roomTypes]);

  // 2. Check-in Modal
  const [checkInModalBooking, setCheckInModalBooking] = useState(null);
  const [checkInForm, setCheckInForm] = useState({
    idProofType: 'AADHAAR',
    idProofNumber: '',
    address: '',
    city: '',
    country: 'India',
    isForeignGuest: false,
    passportNumber: '',
    visaNumber: '',
    assignedRoomId: '',
    advancePayment: '',
    paymentMethod: 'CASH',
    keycardIssued: true
  });

  // 3. Check-out / Folio Modal
  const [checkOutModalBooking, setCheckOutModalBooking] = useState(null);
  const [checkOutFolioData, setCheckOutFolioData] = useState(null);
  const [folioLoading, setFolioLoading] = useState(false);
  const [extraChargeForm, setExtraChargeForm] = useState({
    type: 'FOOD',
    description: 'Room Dining / Food Order',
    amount: ''
  });
  const [settlementPaymentMethod, setSettlementPaymentMethod] = useState('CASH');
  const [checkoutFeedback, setCheckoutFeedback] = useState({ rating: 5, notes: '' });

  // 4. Room Transfer / Allocation Modal
  const [roomChangeModalBooking, setRoomChangeModalBooking] = useState(null);
  const [targetNewRoomId, setTargetNewRoomId] = useState('');
  const [roomChangeReason, setRoomChangeReason] = useState('Guest requested room transfer');


  // ═════════════════════════════════════════════════════════════════════
  // ── ACTIONS & API HANDLERS ──────────────────────────────────────────
  // ═════════════════════════════════════════════════════════════════════

  // Action: Create Booking / Walk-in
  const handleCreateBooking = async (e) => {
    e.preventDefault();
    if (hourlyBooking && (!hourlyQuote || hourlyLoading || hourlyError || (bookingForm.autoCheckIn && !canCheckInHourly))) return;
    const guestNameErr = validatePersonName(bookingForm.guestName, 'Guest full name');
    if (guestNameErr) {
      showNotice(guestNameErr, 'error');
      return;
    }
    const guestPhoneErr = validateBasicPhone(bookingForm.guestPhone, 'Guest mobile number');
    if (guestPhoneErr) {
      showNotice(guestPhoneErr, 'error');
      return;
    }
    if (bookingForm.guestEmail?.trim()) {
      const emailErr = validateEmail(bookingForm.guestEmail, 'Guest email');
      if (emailErr) {
        showNotice(emailErr, 'error');
        return;
      }
    }
    if (!hourlyBooking && bookingForm.checkIn && bookingForm.checkOut && bookingForm.checkOut <= bookingForm.checkIn) {
      showNotice('Check-out date must be after check-in date', 'error');
      return;
    }
    const adultsErr = validateNumberField(bookingForm.adults ?? 1, 'Adults count', { min: 1, max: 20, integer: true });
    if (adultsErr) {
      showNotice(adultsErr, 'error');
      return;
    }
    const rTypeId = bookingForm.roomTypeId || roomTypes[0]?.id;
    if (!rTypeId) {
      showNotice('Please create at least one room category in Section 1', 'error');
      return;
    }

    if (bookingSubmitting) return;
    setBookingSubmitting(true);
    try {
      const base = Number(bookingPricingPreview.calculatedTotal);
      if (!Number.isFinite(base) || base <= 0) {
        showNotice('No valid room rate is available for the selected category and dates. Please configure the room rate before continuing.', 'error');
        return;
      }
      const advanceVal = bookingForm.advanceAmount === '' ? 0 : Number(bookingForm.advanceAmount);
      if (!Number.isFinite(advanceVal) || advanceVal < 0 || advanceVal > base) {
        showNotice('Advance payment must be between ₹0 and the total bill', 'error');
        return;
      }

      if (bookingForm.autoCheckIn && !bookingForm.identityVerified) {
        showNotice('Confirm guest ID / KYC verification before instant check-in.', 'error');
        setBookingSubmitting(false);
        return;
      }

      bookingIdempotencyKey.current ||= createSecureId();
      const bookingResponse = await hotelApi.createBusinessBooking({
        propertyId: selectedPropertyId,
        roomTypeId: rTypeId,
        roomId: bookingForm.roomId || undefined,
        guestName: bookingForm.guestName.trim(),
        guestPhone: bookingForm.guestPhone.trim(),
        guestEmail: bookingForm.guestEmail?.trim() || undefined,
        checkIn: String(bookingForm.checkIn || new Date().toISOString().slice(0, 10)).slice(0, 10),
        checkOut: hourlyBooking ? bookingForm.checkIn : String(bookingForm.checkOut || new Date(Date.now() + 86400000).toISOString().slice(0, 10)).slice(0, 10),
        ...(hourlyBooking ? { stayMode: 'HOURLY', checkInTime: bookingForm.checkInTime, packHours: hourlyQuote?.hourlySchedule?.packHours } : {}),
        adults: Number(bookingForm.adults || 1),
        children: Number(bookingForm.children || 0),
        totalAmount: Number(base),
        advanceAmount: Number(advanceVal),
        paymentMode: bookingForm.paymentMode || 'CASH',
        channel: bookingForm.channel || 'WALK_IN',
        specialRequests: bookingForm.specialRequests || undefined,
        autoCheckIn: Boolean(bookingForm.autoCheckIn),
        identityVerified: Boolean(bookingForm.identityVerified)
      }, bookingIdempotencyKey.current);
      const createdBooking = bookingResponse?.data;
      const persistedRoom = createdBooking?.rooms?.find((item) => item?.assignment?.status === 'ACTIVE')?.assignment?.room;
      if (bookingForm.autoCheckIn && !persistedRoom?.number) {
        throw new Error('The server did not confirm a persisted room assignment. Refresh bookings before retrying.');
      }
      bookingIdempotencyKey.current = null;

      showNotice(
        bookingForm.autoCheckIn
          ? `Walk-in Guest ${bookingForm.guestName} checked in successfully! Room #${persistedRoom.number} assigned.`
          : `Reservation for ${bookingForm.guestName} created successfully!`
      );
      setShowBookingModal(false);
      setBookingForm({
        stayMode: 'NIGHTLY',
        checkInTime: '',
        guestName: '',
        guestPhone: '',
        guestEmail: '',
        roomTypeId: '',
        roomId: '',
        checkIn: new Date().toISOString().slice(0, 10),
        checkOut: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
        adults: 1,
        children: 0,
        totalAmount: '',
        advanceAmount: '0',
        paymentMode: 'CASH',
        channel: 'WALK_IN',
        specialRequests: '',
        autoCheckIn: true,
        identityVerified: false
      });
      await loadFrontDeskData(selectedPropertyId);
    } catch (err) {
      showNotice(safeErrorMessage(err, 'Failed to create booking'), 'error');
      if (hourlyBooking && ['SOLD_OUT', 'PRICE_CHANGED'].includes(err?.code)) refreshHourlyTimes();
    } finally {
      setBookingSubmitting(false);
    }
  };

  // Action: Open Check-in Modal
  const openCheckInModal = (booking) => {
    setCheckInModalBooking(booking);
    // Find already assigned room or default to first clean room
    const currentAssignment = booking.rooms?.[0]?.assignment?.roomId || '';
    const cleanRoom = rooms.find((r) => r.status === 'ACTIVE' && r.housekeepingStatus === 'CLEAN' && !r.assignments?.some((a) => a.status === 'ACTIVE'))?.id || '';
    setCheckInForm({
      idProofType: 'AADHAAR',
      idProofNumber: '',
      address: '',
      city: '',
      country: 'India',
      isForeignGuest: false,
      passportNumber: '',
      visaNumber: '',
      assignedRoomId: currentAssignment || cleanRoom,
      advancePayment: '',
      paymentMethod: 'CASH',
      keycardIssued: true
    });
  };

  // Action: Submit Check-in
  const handleExecuteCheckIn = async (e) => {
    e.preventDefault();
    if (!checkInModalBooking) return;
    try {
      const bId = checkInModalBooking.id;

      // 1. If physical room assignment needs to be set
      if (checkInForm.assignedRoomId) {
        const bookedRoomId = checkInModalBooking.rooms?.[0]?.id;
        if (bookedRoomId) {
          await hotelApi.assignRooms(bId, [
            { bookingRoomId: bookedRoomId, roomId: checkInForm.assignedRoomId }
          ]).catch((err) => console.warn('Assign room during checkin info:', err));
        }
      }

      // 2. Submit Digital GRC Record if provided
      if (checkInForm.idProofNumber || checkInForm.address) {
        await hotelApi.saveDigitalGrc({
          bookingId: bId,
          guestName: checkInModalBooking.guestName,
          address: checkInForm.address || 'Front desk check-in',
          city: checkInForm.city || 'Local',
          country: checkInForm.country || 'India',
          phone: checkInModalBooking.guestPhone || '',
          idProofType: checkInForm.idProofType,
          idProofNumber: checkInForm.idProofNumber,
          isForeignGuest: checkInForm.isForeignGuest,
          passportNumber: checkInForm.passportNumber,
          visaNumber: checkInForm.visaNumber,
          adults: checkInModalBooking.rooms?.[0]?.adults || 1,
          children: checkInModalBooking.rooms?.[0]?.childAges?.length || 0,
          arrivalDateTime: new Date().toISOString()
        }).catch((e) => console.warn('Save GRC warning:', e));
      }

      // 3. Record Advance Payment if any
      if (Number(checkInForm.advancePayment) > 0) {
        await hotelApi.addPayment(bId, {
          amount: Number(checkInForm.advancePayment),
          method: checkInForm.paymentMethod,
          reference: 'Check-in collection'
        }).catch((e) => console.warn('Add payment during checkin warning:', e));
      }

      // 4. Complete Check-In API
      await hotelApi.checkInGuest(bId, {
        identityVerified: true,
        guestNotes: checkInForm.idProofNumber ? `ID: ${checkInForm.idProofType} - ${checkInForm.idProofNumber}` : 'Verified at desk'
      });

      showNotice(`Guest ${checkInModalBooking.guestName} successfully checked in! Keycard issued.`);
      setCheckInModalBooking(null);
      await loadFrontDeskData(selectedPropertyId);
    } catch (err) {
      showNotice(safeErrorMessage(err, 'Check-in failed'), 'error');
    }
  };

  // Action: Open Check-out / Folio Modal
  const openCheckOutModal = async (booking) => {
    setCheckOutModalBooking(booking);
    setFolioLoading(true);
    setCheckOutFolioData(null);
    try {
      const folio = await hotelApi.getFolio(booking.id);
      setCheckOutFolioData(folio);
    } catch (err) {
      console.warn('Could not load folio:', err);
    } finally {
      setFolioLoading(false);
    }
  };

  // Action: Add Folio Extra Charge (Food, Laundry, etc.)
  const handleAddFolioCharge = async (e) => {
    e.preventDefault();
    if (!checkOutModalBooking || !extraChargeForm.amount) return;
    try {
      await hotelApi.addCharge(checkOutModalBooking.id, {
        type: extraChargeForm.type,
        description: extraChargeForm.description,
        quantity: 1,
        unitPrice: Number(extraChargeForm.amount),
        taxAmount: 0
      });
      showNotice(`Charge of ₹${extraChargeForm.amount} added to folio!`);
      setExtraChargeForm({ type: 'FOOD', description: 'Room Dining / Food Order', amount: '' });
      // Reload folio
      const updatedFolio = await hotelApi.getFolio(checkOutModalBooking.id);
      setCheckOutFolioData(updatedFolio);
      await loadFrontDeskData(selectedPropertyId);
    } catch (err) {
      showNotice(safeErrorMessage(err, 'Failed to add charge'), 'error');
    }
  };

  // Action: Settle Folio Balance & Checkout
  const handleExecuteCheckOut = async () => {
    if (!checkOutModalBooking) return;
    try {
      const bId = checkOutModalBooking.id;
      const currentBalance = Number(checkOutFolioData?.balance ?? checkOutModalBooking.balanceAmount ?? 0);

      // If pending balance > 0, settle it first
      if (currentBalance > 0) {
        await hotelApi.addPayment(bId, {
          amount: currentBalance,
          method: settlementPaymentMethod,
          reference: 'Final settlement at checkout'
        });
      }

      // Execute Checkout
      await hotelApi.checkOutFolio(bId);

      // Log review / feedback if provided
      if (checkoutFeedback.notes) {
        await hotelApi.createPropertyReview?.(selectedPropertyId, {
          bookingId: bId,
          rating: checkoutFeedback.rating,
          comments: checkoutFeedback.notes
        }).catch(() => null);
      }

      showNotice(`Guest ${checkOutModalBooking.guestName} checked out successfully. Room sent for housekeeping!`);
      setCheckOutModalBooking(null);
      await loadFrontDeskData(selectedPropertyId);
    } catch (err) {
      showNotice(safeErrorMessage(err, 'Check-out failed'), 'error');
    }
  };

  // Action: Transfer Room / Change Room
  const handleExecuteRoomTransfer = async (e) => {
    e.preventDefault();
    if (!roomChangeModalBooking || !targetNewRoomId) {
      showNotice('Please select the destination room', 'error');
      return;
    }
    try {
      const bookedRoomId = roomChangeModalBooking.rooms?.[0]?.id;
      if (!bookedRoomId) {
        showNotice('Invalid room record for this booking', 'error');
        return;
      }

      await hotelApi.assignRooms(roomChangeModalBooking.id, [
        { bookingRoomId: bookedRoomId, roomId: targetNewRoomId }
      ]);

      const targetRoomNum = rooms.find((r) => r.id === targetNewRoomId)?.number;
      showNotice(`Guest ${roomChangeModalBooking.guestName} moved to Room #${targetRoomNum}. Previous room released for cleaning.`);
      setRoomChangeModalBooking(null);
      setTargetNewRoomId('');
      await loadFrontDeskData(selectedPropertyId);
    } catch (err) {
      showNotice(safeErrorMessage(err, 'Room transfer failed'), 'error');
    }
  };

  // ── 3.5 ROOM ALLOCATION ACTIONS ────────────────────────────────────

  // Action: Single Room Allocation
  const handleAssignSingleRoom = async (booking, physicalRoomId, customReason) => {
    if (!booking || !physicalRoomId) return;
    const bookedRoomId = booking.rooms?.[0]?.id;
    if (!bookedRoomId) {
      showNotice('No booked room record found for this booking', 'error');
      return;
    }
    setAllocationSubmitting(true);
    try {
      const targetRoom = rooms.find((r) => r.id === physicalRoomId);
      const reason = customReason || `Room allocated: Room ${targetRoom?.number || physicalRoomId}`;
      await hotelApi.assignRooms(
        booking.id,
        [{ bookingRoomId: bookedRoomId, roomId: physicalRoomId }],
        reason
      );
      showNotice(`Room #${targetRoom?.number} successfully assigned to ${booking.guestName}!`);
      await loadFrontDeskData(selectedPropertyId);
    } catch (err) {
      showNotice(safeErrorMessage(err, 'Failed to assign room'), 'error');
    } finally {
      setAllocationSubmitting(false);
    }
  };

  // Action: Multiple Room Allocation
  const handleConfirmMultiRoomAllocation = async (booking) => {
    if (!booking) return;
    const assignmentsPayload = [];
    const usedRoomIds = new Set();

    for (const br of booking.rooms || []) {
      const chosenRoomId = multiRoomAssignments[br.id];
      if (!chosenRoomId) {
        showNotice(`Please select a physical room for ${br.roomType?.name || 'Room'}`, 'error');
        return;
      }
      if (usedRoomIds.has(chosenRoomId)) {
        const dupNum = rooms.find((r) => r.id === chosenRoomId)?.number;
        showNotice(`Room #${dupNum} cannot be assigned multiple times to the same reservation`, 'error');
        return;
      }
      usedRoomIds.add(chosenRoomId);
      assignmentsPayload.push({ bookingRoomId: br.id, roomId: chosenRoomId });
    }

    setAllocationSubmitting(true);
    try {
      await hotelApi.assignRooms(
        booking.id,
        assignmentsPayload,
        `Allocated ${assignmentsPayload.length} rooms for reservation #${booking.bookingNumber}`
      );
      showNotice(`Successfully allocated ${assignmentsPayload.length} rooms for ${booking.guestName}!`);
      await loadFrontDeskData(selectedPropertyId);
    } catch (err) {
      showNotice(safeErrorMessage(err, 'Failed to allocate multiple rooms'), 'error');
    } finally {
      setAllocationSubmitting(false);
    }
  };

  // Action: Detailed Room Transfer / Upgrade / Downgrade
  const handleExecuteRoomTransferDetailed = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!allocationTargetBooking || !roomChangeSelectedRoomId) {
      showNotice('Please select an eligible destination room', 'error');
      return;
    }
    const bookedRoomId = allocationTargetBooking.rooms?.[0]?.id;
    if (!bookedRoomId) {
      showNotice('No active room record for this booking', 'error');
      return;
    }

    const currentRoomId = allocationTargetBooking.rooms?.[0]?.assignment?.roomId;
    if (currentRoomId === roomChangeSelectedRoomId) {
      showNotice('Destination room must be different from current room', 'error');
      return;
    }

    const targetRoom = rooms.find((r) => r.id === roomChangeSelectedRoomId);
    const reasonText = `[${roomChangeMode}] ${roomChangeReasonType}${roomChangeCustomNotes ? ` - ${roomChangeCustomNotes}` : ''}`;

    setAllocationSubmitting(true);
    try {
      await hotelApi.assignRooms(
        allocationTargetBooking.id,
        [{ bookingRoomId: bookedRoomId, roomId: roomChangeSelectedRoomId }],
        reasonText
      );
      showNotice(
        `Guest ${allocationTargetBooking.guestName} moved to Room #${targetRoom?.number || ''}. Previous room released for housekeeping cleaning.`
      );
      setRoomChangeSelectedRoomId('');
      setRoomChangeCustomNotes('');
      await loadFrontDeskData(selectedPropertyId);
    } catch (err) {
      showNotice(safeErrorMessage(err, 'Room transfer failed'), 'error');
    } finally {
      setAllocationSubmitting(false);
    }
  };

  const onBookingActionSaved = (message, updated) => {
    if (updated?.id) {
      setBookings(current => current.map(booking => booking.id === updated.id ? { ...booking, ...updated } : booking));
      setSelectedBookingForDetails(current => current?.id === updated.id ? { ...current, ...updated } : current);
    }
    showNotice(message);
    loadFrontDeskData(selectedPropertyId, true);
  };

  // ═════════════════════════════════════════════════════════════════════
  // ── FILTERING & SEARCH STATES ───────────────────────────────────────
  // ═════════════════════════════════════════════════════════════════════
  const [bookingSearch, setBookingSearch] = useState('');
  const [bookingStatusFilter, setBookingStatusFilter] = useState('ALL');
  const [bookingChannelFilter, setBookingChannelFilter] = useState('ALL'); // 'ALL' | 'APP' | 'MANUAL' | 'WALK_IN' | 'PHONE' | 'CHANNEL_MANAGER'
  const [checkInTabFilter, setCheckInTabFilter] = useState('TODAY'); // 'TODAY' | 'ALL_PENDING' | 'UNASSIGNED' | 'COMPLETED'
  const [checkInSearch, setCheckInSearch] = useState('');
  const [checkOutTabFilter, setCheckOutTabFilter] = useState('DUE_TODAY'); // 'DUE_TODAY' | 'OVERDUE' | 'ALL_INHOUSE' | 'COMPLETED'
  const [checkOutSearch, setCheckOutSearch] = useState('');
  const [selectedBookingForDetails, setSelectedBookingForDetails] = useState(null);
  const [policeSearch, setPoliceSearch] = useState('');
  const [calendarFloorFilter, setCalendarFloorFilter] = useState('ALL');
  const [calendarDaysOffset, setCalendarDaysOffset] = useState(0);
  const [calendarViewMode, setCalendarViewMode] = useState('month'); // 'month' | '14days' | 'year'
  const [calendarYear, setCalendarYear] = useState(() => new Date().getFullYear());
  const [calendarMonth, setCalendarMonth] = useState(() => new Date().getMonth());
  const bookingStatusCounts = useMemo(() => {
    const counts = {};
    bookings.forEach(({ status }) => { counts[status] = (counts[status] || 0) + 1; });
    return counts;
  }, [bookings]);

  // Channel Counts for 3.2
  const bookingChannelCounts = useMemo(() => {
    return {
      all: bookings.length,
      app: bookings.filter((b) => b.channel === 'APP' || b.channel === 'WEB').length,
      manual: bookings.filter((b) => b.channel === 'WALK_IN' || b.channel === 'DIRECT' || b.channel === 'PHONE').length,
      walkIn: bookings.filter((b) => b.channel === 'WALK_IN').length,
      phone: bookings.filter((b) => b.channel === 'PHONE').length,
      ota: bookings.filter((b) => b.channel === 'CHANNEL_MANAGER').length
    };
  }, [bookings]);

  // Filtered Bookings for 3.2
  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      const q = bookingSearch.toLowerCase().trim();
      const matchSearch =
        !q ||
        b.guestName?.toLowerCase().includes(q) ||
        b.guestPhone?.includes(q) ||
        b.guestEmail?.toLowerCase().includes(q) ||
        b.bookingNumber?.toLowerCase().includes(q) ||
        b.rooms?.[0]?.assignment?.room?.number?.toLowerCase().includes(q);

      const matchStatus = bookingStatusFilter === 'ALL' || b.status === bookingStatusFilter;

      let matchChannel = true;
      if (bookingChannelFilter === 'APP') {
        matchChannel = b.channel === 'APP' || b.channel === 'WEB';
      } else if (bookingChannelFilter === 'MANUAL') {
        matchChannel = b.channel === 'WALK_IN' || b.channel === 'DIRECT' || b.channel === 'PHONE';
      } else if (bookingChannelFilter === 'WALK_IN') {
        matchChannel = b.channel === 'WALK_IN';
      } else if (bookingChannelFilter === 'PHONE') {
        matchChannel = b.channel === 'PHONE';
      } else if (bookingChannelFilter === 'CHANNEL_MANAGER') {
        matchChannel = b.channel === 'CHANNEL_MANAGER';
      }

      return matchSearch && matchStatus && matchChannel && (stayModeFilter === 'ALL' || (b.stayMode || 'NIGHTLY') === stayModeFilter);
    });
  }, [bookings, bookingSearch, bookingStatusFilter, bookingChannelFilter, stayModeFilter]);

  // Filtered Check-ins for 3.3
  const filteredCheckIns = useMemo(() => {
    const q = checkInSearch.toLowerCase().trim();
    return bookings.filter((b) => {
      const matchSearch =
        !q ||
        b.guestName?.toLowerCase().includes(q) ||
        b.guestPhone?.includes(q) ||
        b.bookingNumber?.toLowerCase().includes(q) ||
        b.rooms?.[0]?.assignment?.room?.number?.toLowerCase().includes(q);
      if (!matchSearch) return false;

      const cIn = b.checkIn ? String(b.checkIn).slice(0, 10) : '';

      if (checkInTabFilter === 'TODAY') {
        return (b.status === 'CONFIRMED' || b.status === 'PENDING_PAYMENT') && (cIn === todayStr || cIn <= todayStr);
      }
      if (checkInTabFilter === 'ALL_PENDING') {
        return b.status === 'CONFIRMED' || b.status === 'PENDING_PAYMENT';
      }
      if (checkInTabFilter === 'UNASSIGNED') {
        return (b.status === 'CONFIRMED' || b.status === 'PENDING_PAYMENT') && !b.rooms?.some((r) => r.assignment?.roomId);
      }
      if (checkInTabFilter === 'COMPLETED') {
        return b.status === 'CHECKED_IN' && cIn === todayStr;
      }
      return true;
    });
  }, [bookings, checkInSearch, checkInTabFilter, todayStr]);

  // Filtered Check-outs for 3.4
  const filteredCheckOuts = useMemo(() => {
    const q = checkOutSearch.toLowerCase().trim();
    return bookings.filter((b) => {
      const matchSearch =
        !q ||
        b.guestName?.toLowerCase().includes(q) ||
        b.guestPhone?.includes(q) ||
        b.bookingNumber?.toLowerCase().includes(q) ||
        b.rooms?.[0]?.assignment?.room?.number?.toLowerCase().includes(q);
      if (!matchSearch) return false;

      const cOut = b.checkOut ? String(b.checkOut).slice(0, 10) : '';

      if (checkOutTabFilter === 'DUE_TODAY') {
        return b.status === 'CHECKED_IN' && (cOut === todayStr || cOut <= todayStr);
      }
      if (checkOutTabFilter === 'OVERDUE') {
        return b.status === 'CHECKED_IN' && stayIsOverdue(b, todayStr);
      }
      if (checkOutTabFilter === 'ALL_INHOUSE') {
        return b.status === 'CHECKED_IN';
      }
      if (checkOutTabFilter === 'COMPLETED') {
        return b.status === 'CHECKED_OUT' && cOut === todayStr;
      }
      return true;
    });
  }, [bookings, checkOutSearch, checkOutTabFilter, todayStr]);


  useEffect(() => {
    if (activeTab !== 'bookings' || loading || hash !== '#hotel-guest-check-in') return;
    const frame = requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start' }));
    return () => cancelAnimationFrame(frame);
  }, [activeTab, loading, hash]);

  // Police Register rows (from real bookings + GRC records)
  const policeRegisterRows = useMemo(() => {
    return bookings.map((b, idx) => {
      const firstRoom = b.rooms?.[0];
      const roomNum = firstRoom?.assignment?.room?.number || '—';
      const cIn = b.checkIn ? String(b.checkIn).slice(0, 10) : '—';
      const cOut = b.checkOut ? String(b.checkOut).slice(0, 10) : '—';
      return {
        sno: idx + 1,
        id: b.id,
        bookingNumber: b.bookingNumber || b.id.slice(0, 8),
        guestName: b.guestName || 'Guest',
        phone: b.guestPhone || '—',
        email: b.guestEmail || '—',
        roomNumber: roomNum,
        checkIn: cIn,
        checkOut: cOut,
        adults: firstRoom?.adults || 1,
        children: firstRoom?.childAges?.length || 0,
        nationality: b.isForeignGuest ? (b.country || 'Foreign') : 'Indian',
        idType: b.idProofType || 'Aadhaar Card',
        idNumber: b.idProofNumber || 'VERIFIED-AT-DESK',
        status: b.status === 'CHECKED_IN' || b.status === 'CHECKED_OUT' ? 'VERIFIED' : 'PENDING'
      };
    }).filter((r) => {
      const q = policeSearch.toLowerCase();
      return !q || r.guestName.toLowerCase().includes(q) || r.phone.includes(q) || String(r.roomNumber).includes(q);
    });
  }, [bookings, policeSearch]);

  // Calendar dates (full month or 14 days window)
  const calendarDates = useMemo(() => {
    const toLocalIso = (d) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const list = [];
    if (calendarViewMode === '14days') {
      const base = new Date();
      base.setDate(base.getDate() + calendarDaysOffset);
      for (let i = 0; i < 14; i++) {
        const d = new Date(base);
        d.setDate(base.getDate() + i);
        const iso = toLocalIso(d);
        const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
        const dayNum = d.getDate();
        list.push({ date: iso, dayName, dayNum, isToday: iso === todayStr });
      }
      return list;
    }
    const daysInMonth = new Date(calendarYear, calendarMonth + 1, 0).getDate();
    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(calendarYear, calendarMonth, day);
      const iso = toLocalIso(d);
      const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
      list.push({ date: iso, dayName, dayNum: day, isToday: iso === todayStr });
    }
    return list;
  }, [calendarViewMode, calendarDaysOffset, calendarYear, calendarMonth, todayStr]);

  const calendarYearMonths = useMemo(() => {
    const pad = (n) => String(n).padStart(2, '0');
    return Array.from({ length: 12 }, (_, monthIndex) => {
      const start = `${calendarYear}-${pad(monthIndex + 1)}-01`;
      const lastDay = new Date(calendarYear, monthIndex + 1, 0).getDate();
      const end = `${calendarYear}-${pad(monthIndex + 1)}-${pad(lastDay)}`;
      const label = new Date(calendarYear, monthIndex, 1).toLocaleDateString('en-US', { month: 'short' });
      const now = new Date();
      const isCurrent = now.getFullYear() === calendarYear && now.getMonth() === monthIndex;
      return { monthIndex, label, start, end, isCurrent };
    });
  }, [calendarYear]);

  const calendarHourlyBookings = useMemo(() => {
    const first = calendarViewMode === 'year' ? calendarYearMonths[0]?.start : calendarDates[0]?.date;
    const last = calendarViewMode === 'year' ? calendarYearMonths.at(-1)?.end : calendarDates.at(-1)?.date;
    return bookings.filter(booking => isHourlyStay(booking)
      && !['CANCELLED', 'NO_SHOW', 'EXPIRED'].includes(booking.status)
      && String(booking.checkIn).slice(0, 10) <= last
      && String(booking.checkOut).slice(0, 10) >= first)
      .sort((a, b) => String(a.scheduledCheckIn || a.checkIn).localeCompare(String(b.scheduledCheckIn || b.checkIn)));
  }, [bookings, calendarDates, calendarViewMode, calendarYearMonths]);

  return (
    <div className={`w-full ${activeTab === 'dashboard' ? 'space-y-4 pb-10' : 'space-y-6 pb-20'} text-[#2B1409]`}>
      {/* Toast Notification Banner */}
      {notification && (
        <div
          role="alert"
          className={`fixed top-4 right-4 z-50 rounded-2xl px-4 py-3 shadow-xl border flex items-center gap-3 text-xs font-bold transition-all ${notification.type === 'error'
              ? 'bg-rose-50 text-rose-800 border-rose-200'
              : 'bg-emerald-50 text-emerald-900 border-emerald-200'
            }`}
        >
          {notification.type === 'error' ? (
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          )}
          <span>{notification.msg}</span>
          <button
            type="button"
            onClick={() => setNotification(null)}
            className="ml-2 text-slate-400 hover:text-slate-700"
          >
            ✕
          </button>
        </div>
      )}

      {/* Error Alert */}
      {error && (
        <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-rose-800 text-xs font-medium flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError('')}
            className="text-xs font-bold text-rose-600 hover:text-rose-900 px-2 py-0.5"
          >
            ✕
          </button>
        </div>
      )}

      {/* Section heading and property actions (shown on sub-tabs; Front Desk Dashboard uses the unified Greeting + Utility Header) */}
      {activeTab !== 'dashboard' && (
        <HotelNavHeader
          availabilityPropertyId={selectedPropertyId}
          availabilityRevision={bookings}
          title={({ "dashboard": "Front Desk Dashboard", "bookings": "Bookings & Guests", "check-in": "Guest Check-in", "check-out": "Guest Check-out", "allocation": "Room Allocation", "calendar": "Booking Calendar", "guests": "Guest Directory", "police-register": "Police Register", "revenue-dashboard": "Revenue Dashboard", "revenue-reports": "Revenue Reports" })[activeTab] || 'Front Desk'}
          subtitle={activeTab === 'revenue-dashboard' ? 'View Today, This Week or custom dates within the latest seven days.' : 'Manage reservations, guest stays, and daily reception operations.'}
          actionSlot={activeTab === 'bookings' ? null : <>
            {properties.length > 1 ? (<select aria-label="Hotel property"
              value={selectedPropertyId}
              onChange={(e) => {
                const id = e.target.value;
                setSelectedPropertyId(id);
                if (typeof window !== 'undefined') {
                  localStorage.setItem('klyro_selected_hotel_property_id', id);
                }
                loadFrontDeskData(id);
              }}
              className="inline-flex items-center justify-center gap-2 rounded-full border border-[#E8D7C6] bg-[#FFFDFB] px-4 py-2 text-xs font-bold text-[#3B1A0B] hover:border-[#D4B499] focus:outline-none cursor-pointer"
            >
              {properties.map((p) => (
                <option key={p.id} value={p.id} className="bg-white text-slate-900">
                  {p.name} {p.city ? `· ${p.city}` : ''}
                </option>
              ))}
            </select>) : null}
            {activeTab !== 'revenue-dashboard' && <button
              type="button"
              onClick={() => setShowBookingModal(true)}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#6E2E0B] px-4 py-2.5 text-xs font-bold text-white hover:opacity-95 transition-opacity cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>New Booking / Walk-in</span>
            </button>}
          </>}
        />
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* ── 3.1 FRONT DESK DASHBOARD (EXACT UNIFIED LIVE PMS LAYOUT) ── */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {activeTab === 'dashboard' && (
        <div className="space-y-4">
          {/* ──────────────── ROW 1: GREETING & UTILITY HEADER ──────────────── */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 pt-0.5">
            <div>
              <h1 className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-[#331507] flex items-center gap-2">
                <span>
                  {getTimeGreeting()}, {ownerFirstName}!
                </span>
                <span className="inline-block animate-pulse">👋</span>
                {(loading || refreshing) && (
                  <RefreshCw
                    className="w-4 h-4 text-[#C25216] animate-spin ml-1"
                    title="Syncing live front desk database..."
                  />
                )}
              </h1>
              <p className="text-[13px] text-[#6F5444] font-medium mt-0.5">
                Manage check-ins, check-outs, reservations and hotel operations from the front desk.
              </p>
            </div>

            {/* Right Controls: Multi-Property Selector (if >1), Search Pill (Ctrl+K), Date & Scope Selector */}
            <div className="flex flex-wrap items-center gap-2.5">
              {properties.length > 1 && (
                <div ref={propertyMenuRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setPropertyMenuOpen((v) => !v)}
                    className="h-10 px-3.5 rounded-full bg-[#FFFDFB] border border-[#E8D7C6] hover:border-[#D4B499] flex items-center gap-2 text-xs font-bold text-[#3B1A0B] shadow-2xs transition-colors cursor-pointer"
                  >
                    <Building2 className="w-3.5 h-3.5 text-[#C25216]" />
                    <span className="max-w-[140px] truncate">{activeProperty?.name || 'Select Property'}</span>
                    <ChevronDown className="w-3.5 h-3.5 text-[#8C6D5B]" />
                  </button>
                  {propertyMenuOpen && (
                    <div className="absolute right-0 mt-1.5 w-60 rounded-2xl bg-[#FFFDFB] border border-[#EAD8C7] shadow-xl p-1.5 z-30 text-xs">
                      <div className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#9A7B69]">
                        Switch Hotel Property
                      </div>
                      {properties.map((prop) => (
                        <button
                          key={prop.id}
                          type="button"
                          onClick={() => {
                            setSelectedPropertyId(prop.id);
                            if (typeof window !== 'undefined') {
                              localStorage.setItem('klyro_selected_hotel_property_id', prop.id);
                            }
                            setPropertyMenuOpen(false);
                            loadFrontDeskData(prop.id, false);
                          }}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl font-semibold transition-colors cursor-pointer ${prop.id === selectedPropertyId
                              ? 'bg-[#FFF3E6] text-[#C25216]'
                              : 'text-[#3B1A0B] hover:bg-[#FAF4EC]'
                            }`}
                        >
                          <span className="truncate">{prop.name}</span>
                          {prop.id === selectedPropertyId && <Check className="w-3.5 h-3.5 text-[#C25216]" />}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Search Rooms, Guests, Bookings Pill (Ctrl + K) */}
              <button
                type="button"
                onClick={() => {
                  if (outletCtx?.onOpenCommand) {
                    outletCtx.onOpenCommand();
                  } else {
                    window.dispatchEvent(new CustomEvent('heylane_open_command_palette'));
                  }
                }}
                className="h-10 flex-1 sm:flex-initial sm:w-[305px] rounded-full bg-[#FFFDFB] border border-[#E8D7C6] hover:border-[#D96B27] px-4 flex items-center justify-between gap-2.5 shadow-2xs transition-all cursor-pointer group text-left"
                title="Search rooms, guests, bookings (Ctrl+K)"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Search className="w-4 h-4 text-[#8C6D5B] group-hover:text-[#C25216] shrink-0 transition-colors" />
                  <span className="text-xs text-[#9C8171] group-hover:text-[#5C3D28] font-medium truncate transition-colors">
                    Search rooms, guests, bookings...
                  </span>
                </span>
                <kbd className="shrink-0 inline-flex items-center justify-center h-6 px-2.5 rounded-full bg-[#F5ECE2] border border-[#E2D0BF] text-[10.5px] font-bold text-[#5C3D28] leading-none">
                  Ctrl + K
                </kbd>
              </button>

              {/* Date & Scope Dropdown Pill */}
              <div ref={dateMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setDateMenuOpen((v) => !v)}
                  className="h-10 px-4 rounded-full bg-[#FFFDFB] border border-[#E8D7C6] hover:border-[#D4B499] flex items-center gap-2 text-xs font-bold text-[#3B1A0B] shadow-2xs transition-colors cursor-pointer"
                >
                  <Calendar className="w-3.5 h-3.5 text-[#5C3D28]" />
                  <span>
                    {kpiScope === 'today'
                      ? formattedToday
                      : kpiScope === 'thisWeek'
                        ? `This Week · ${formattedToday}`
                        : `All Time · ${formattedToday}`}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#8C6D5B]" />
                </button>

                {dateMenuOpen && (
                  <div className="absolute right-0 mt-1.5 w-60 rounded-2xl bg-[#FFFDFB] border border-[#EAD8C7] shadow-xl p-1.5 z-30 text-xs">
                    <div className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#9A7B69]">
                      Front Desk Data Scope
                    </div>
                    {[
                      { key: 'today', label: `Today (${formattedToday})` },
                      { key: 'thisWeek', label: 'This Week (7-Day Window)' },
                      { key: 'allTime', label: 'All Time (Full PMS Records)' }
                    ].map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => {
                          setUserChangedScope(true);
                          setKpiScope(opt.key);
                          if (opt.key === 'today') {
                            setDailyRevPeriod('today');
                            setChannelPeriod('today');
                          } else if (opt.key === 'thisWeek') {
                            setChannelPeriod('thisWeek');
                          } else {
                            setDailyRevPeriod('allTime');
                            setChannelPeriod('allTime');
                          }
                          setDateMenuOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl font-semibold transition-colors cursor-pointer ${kpiScope === opt.key
                            ? 'bg-[#FFF3E6] text-[#C25216]'
                            : 'text-[#3B1A0B] hover:bg-[#FAF4EC]'
                          }`}
                      >
                        <span>{opt.label}</span>
                        {kpiScope === opt.key && <Check className="w-3.5 h-3.5 text-[#C25216]" />}
                      </button>
                    ))}
                    <div className="border-t border-[#F2E6DA] my-1" />
                    <button
                      type="button"
                      onClick={() => {
                        setDateMenuOpen(false);
                        loadFrontDeskData(selectedPropertyId, false);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-[#6E4E3A] hover:bg-[#FAF4EC] font-semibold cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-[#C25216]" />
                      <span>Sync Live Database</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Quick Actions Popover Button (Placed to the right of Date selector) */}
              <div ref={quickActionsRef} className="relative">
                <button
                  type="button"
                  onClick={() => setQuickActionsOpen((v) => !v)}
                  className="h-10 px-4 rounded-full bg-[#FFFDFB] border border-[#E8D7C6] hover:border-[#D4B499] flex items-center gap-2 text-xs font-bold text-[#3B1A0B] shadow-2xs transition-colors cursor-pointer"
                  title="Front Desk Quick Actions"
                  aria-label="Front Desk Quick Actions"
                >
                  <Zap className="w-3.5 h-3.5 text-[#C25216]" />
                  <span>Quick Actions</span>
                  {arrivalsQueue.length > 0 && (
                    <span className="w-2 h-2 rounded-full bg-[#16A34A] animate-pulse" />
                  )}
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-[#8C6D5B] transition-transform duration-200 ${quickActionsOpen ? 'rotate-180' : ''
                      }`}
                  />
                </button>

                {quickActionsOpen && (
                  <div className="absolute right-0 mt-1.5 w-[330px] sm:w-[376px] rounded-2xl bg-[#FFFDFB] border border-[#EAD8C7] shadow-2xl p-3.5 z-40">
                    <div className="flex items-center justify-between mb-2.5 px-0.5">
                      <div className="text-xs font-extrabold text-[#3B1A0B] flex items-center gap-1.5">
                        <Zap className="w-3.5 h-3.5 text-[#C25216]" />
                        <span>Quick Actions</span>
                      </div>
                      <span className="text-[10.5px] font-semibold text-[#7D6252]">Reception Shortcuts</span>
                    </div>

                    <div className="grid grid-cols-4 gap-2">
                      {/* 1. New Booking */}
                      <button
                        type="button"
                        onClick={() => {
                          setQuickActionsOpen(false);
                          setBookingForm({
                            guestName: '',
                            guestPhone: '',
                            guestEmail: '',
                            roomTypeId: roomTypes[0]?.id || '',
                            roomId: '',
                            checkIn: new Date().toISOString().slice(0, 10),
                            checkOut: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
                            adults: 1,
                            children: 0,
                            totalAmount: '',
                            advanceAmount: '0',
                            paymentMode: 'CASH',
                            channel: 'PHONE',
                            specialRequests: '',
                            autoCheckIn: false
                          });
                          setShowBookingModal(true);
                        }}
                        className="p-2.5 rounded-xl bg-[#EAFBF1] hover:bg-[#D6F5E3] border border-[#C2EBD3] flex flex-col items-center justify-center text-center gap-1.5 transition-all hover:scale-[1.03] active:scale-95 cursor-pointer"
                      >
                        <CalendarCheck className="w-4.5 h-4.5 text-[#16A34A]" strokeWidth={2.1} />
                        <span className="text-[10.5px] font-extrabold text-[#1F2937] leading-tight">New Booking</span>
                      </button>

                      {/* 2. Walk-in */}
                      <button
                        type="button"
                        onClick={() => {
                          setQuickActionsOpen(false);
                          setBookingForm({
                            guestName: '',
                            guestPhone: '',
                            guestEmail: '',
                            roomTypeId: roomTypes[0]?.id || '',
                            roomId: '',
                            checkIn: new Date().toISOString().slice(0, 10),
                            checkOut: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
                            adults: 1,
                            children: 0,
                            totalAmount: '',
                            advanceAmount: '0',
                            paymentMode: 'CASH',
                            channel: 'WALK_IN',
                            specialRequests: '',
                            autoCheckIn: true
                          });
                          setShowBookingModal(true);
                        }}
                        className="p-2.5 rounded-xl bg-[#F3EEFF] hover:bg-[#E7DDFF] border border-[#DCD0FF] flex flex-col items-center justify-center text-center gap-1.5 transition-all hover:scale-[1.03] active:scale-95 cursor-pointer"
                      >
                        <UserCheck className="w-4.5 h-4.5 text-[#7C3AED]" strokeWidth={2.1} />
                        <span className="text-[10.5px] font-extrabold text-[#1F2937] leading-tight">Walk-in</span>
                      </button>

                      {/* 3. Check-in */}
                      <button
                        type="button"
                        onClick={() => {
                          setQuickActionsOpen(false);
                          if (arrivalsQueue.length > 0) {
                            openCheckInModal(arrivalsQueue[0]);
                          } else {
                            setActiveTab('check-in');
                          }
                        }}
                        className="p-2.5 rounded-xl bg-[#EAF3FF] hover:bg-[#D8E8FF] border border-[#C4DCFF] flex flex-col items-center justify-center text-center gap-1.5 transition-all hover:scale-[1.03] active:scale-95 cursor-pointer"
                      >
                        <LogIn className="w-4.5 h-4.5 text-[#2563EB]" strokeWidth={2.1} />
                        <span className="text-[10.5px] font-extrabold text-[#1F2937] leading-tight">Check-in</span>
                      </button>

                      {/* 4. Check-out */}
                      <button
                        type="button"
                        onClick={() => {
                          setQuickActionsOpen(false);
                          if (departuresQueue.length > 0) {
                            openCheckOutModal(departuresQueue[0]);
                          } else {
                            setActiveTab('check-out');
                          }
                        }}
                        className="p-2.5 rounded-xl bg-[#FFF4E5] hover:bg-[#FFE8CC] border border-[#FAD9B4] flex flex-col items-center justify-center text-center gap-1.5 transition-all hover:scale-[1.03] active:scale-95 cursor-pointer"
                      >
                        <LogOut className="w-4.5 h-4.5 text-[#D97706]" strokeWidth={2.1} />
                        <span className="text-[10.5px] font-extrabold text-[#1F2937] leading-tight">Check-out</span>
                      </button>

                      {/* 5. Assign Room */}
                      <button
                        type="button"
                        onClick={() => {
                          setQuickActionsOpen(false);
                          setActiveTab('allocation');
                        }}
                        className="p-2.5 rounded-xl bg-[#EEF5F3] hover:bg-[#E0ECE9] border border-[#CFE0DC] flex flex-col items-center justify-center text-center gap-1.5 transition-all hover:scale-[1.03] active:scale-95 cursor-pointer"
                      >
                        <BedDouble className="w-4.5 h-4.5 text-[#334155]" strokeWidth={2.1} />
                        <span className="text-[10.5px] font-extrabold text-[#1F2937] leading-tight">Assign Room</span>
                      </button>

                      {/* 6. View Calendar */}
                      <button
                        type="button"
                        onClick={() => {
                          setQuickActionsOpen(false);
                          setActiveTab('calendar');
                        }}
                        className="p-2.5 rounded-xl bg-[#E8FAF8] hover:bg-[#D4F4F0] border border-[#BCECE5] flex flex-col items-center justify-center text-center gap-1.5 transition-all hover:scale-[1.03] active:scale-95 cursor-pointer"
                      >
                        <CalendarDays className="w-4.5 h-4.5 text-[#0D9488]" strokeWidth={2.1} />
                        <span className="text-[10.5px] font-extrabold text-[#1F2937] leading-tight">View Calendar</span>
                      </button>

                      {/* 7. Room Change */}
                      <button
                        type="button"
                        onClick={() => {
                          setQuickActionsOpen(false);
                          if (inHouseGuests.length > 0) {
                            setRoomChangeModalBooking(inHouseGuests[0]);
                            setTargetNewRoomId('');
                          } else {
                            setActiveTab('allocation');
                          }
                        }}
                        className="p-2.5 rounded-xl bg-[#F1EEFF] hover:bg-[#E4DFFF] border border-[#D5CEFF] flex flex-col items-center justify-center text-center gap-1.5 transition-all hover:scale-[1.03] active:scale-95 cursor-pointer"
                      >
                        <ArrowLeftRight className="w-4.5 h-4.5 text-[#6D28D9]" strokeWidth={2.1} />
                        <span className="text-[10.5px] font-extrabold text-[#1F2937] leading-tight">Room Change</span>
                      </button>

                      {/* 8. Guest Request */}
                      <button
                        type="button"
                        onClick={() => {
                          setQuickActionsOpen(false);
                          setGuestReqForm((prev) => ({
                            ...prev,
                            roomId: prev.roomId || rooms[0]?.id || ''
                          }));
                          setShowGuestRequestsModal(true);
                        }}
                        className="p-2.5 rounded-xl bg-[#FFF0F3] hover:bg-[#FFE1E8] border border-[#FCCDD8] flex flex-col items-center justify-center text-center gap-1.5 transition-all hover:scale-[1.03] active:scale-95 cursor-pointer"
                      >
                        <Users className="w-4.5 h-4.5 text-[#E11D48]" strokeWidth={2.1} />
                        <span className="text-[10.5px] font-extrabold text-[#1F2937] leading-tight">Guest Request</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* ──────────────── ROW 2: 6 KPI SUMMARY CARDS ──────────────── */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
            {/* 1. Today's Revenue */}
            <div
              onClick={() => setActiveTab('revenue-dashboard')}
              className="rounded-2xl bg-gradient-to-br from-[#FFF7ED] to-[#FDEBD6] border border-[#F4D6B6] p-3.5 shadow-2xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
            >
              <div className="flex items-start gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-white/80 border border-[#F0CCA6] flex items-center justify-center text-[#D97706] shrink-0">
                  <BedDouble className="w-4.5 h-4.5" strokeWidth={2.2} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-bold text-[#5C3A24] truncate">{fdRevenueLabel}</div>
                  <div className="text-[20px] font-black text-[#1F0E05] tracking-tight leading-tight truncate mt-0.5">
                    {loading ? '...' : formatINR(fdDisplayedRevenue)}
                  </div>
                </div>
              </div>
              <div className="mt-2 flex items-center justify-between gap-1">
                <span
                  className={`text-[10.5px] font-bold flex items-center gap-0.5 ${fdDashboard.revGrowthPct >= 0 ? 'text-[#15803D]' : 'text-[#DC2626]'
                    }`}
                >
                  {kpiScope === 'today' && fdDashboard.todayRevenue === 0 && fdDashboard.allTimeRevenue > 0 ? (
                    <span className="text-[#8C4A19]">Total: {formatINR(fdDashboard.allTimeRevenue)}</span>
                  ) : (
                    <>
                      <span>{fdDashboard.revGrowthPct >= 0 ? '↑' : '↓'}</span>
                      <span>
                        {fdDashboard.revGrowthPct >= 0
                          ? `+${fdDashboard.revGrowthPct}%`
                          : `${fdDashboard.revGrowthPct}%`}{' '}
                        vs yesterday
                      </span>
                    </>
                  )}
                </span>
                <MiniSparkline points={fdDashboard.sparkline7d} />
              </div>
            </div>

            {/* 2. Reservations */}
            <div
              onClick={() => setActiveTab('bookings')}
              className="rounded-2xl bg-gradient-to-br from-[#F5F1FF] to-[#EAE2FF] border border-[#D8CAFF] p-3.5 shadow-2xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
            >
              <div className="flex items-start gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-white/80 border border-[#D2C0FF] flex items-center justify-center text-[#6D28D9] shrink-0">
                  <CalendarDays className="w-4.5 h-4.5" strokeWidth={2.2} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-bold text-[#463366] truncate">Reservations</div>
                  <div className="text-[20px] font-black text-[#1E1035] tracking-tight leading-tight mt-0.5">
                    {loading ? '...' : fdDisplayedReservations.toLocaleString('en-IN')}
                  </div>
                </div>
              </div>
              <div className="mt-2 text-[10.5px] font-bold text-[#5B21B6] truncate">
                {frontDeskMetrics.todayCheckIns} arrivals · {fdDashboard.upcomingCount} upcoming
              </div>
            </div>

            {/* 3. Live Occupancy */}
            <div
              onClick={() => setActiveTab('allocation')}
              className="rounded-2xl bg-gradient-to-br from-[#EEFAF3] to-[#DCF4E6] border border-[#BDE7CE] p-3.5 shadow-2xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-white/80 border border-[#B2E2C6] flex items-center justify-center text-[#15803D] shrink-0">
                    <BedDouble className="w-4.5 h-4.5" strokeWidth={2.2} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-[#27563B] truncate">Live Occupancy</div>
                    <div className="text-[20px] font-black text-[#14532D] tracking-tight leading-tight mt-0.5">
                      {loading ? '...' : `${fdDashboard.occupancyPct}%`}
                    </div>
                  </div>
                </div>
                <OccupancyRingSvg pct={fdDashboard.occupancyPct} />
              </div>
              <div className="mt-2 text-[10.5px] font-bold text-[#15803D] truncate">
                {fdDashboard.occupiedRooms} / {fdDashboard.totalRooms} Rooms Occupied
              </div>
            </div>

            {/* 4. Avg. Daily Rate */}
            <div
              onClick={() => setActiveTab('revenue-reports')}
              className="rounded-2xl bg-gradient-to-br from-[#FFF0F3] to-[#FFE2E8] border border-[#FCCAD5] p-3.5 shadow-2xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-white/80 border border-[#F9BCCA] flex items-center justify-center text-[#E11D48] shrink-0">
                    <TrendingUp className="w-4.5 h-4.5" strokeWidth={2.2} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-[#682A3A] truncate">Avg. Daily Rate</div>
                    <div className="text-[20px] font-black text-[#2D0B14] tracking-tight leading-tight truncate mt-0.5">
                      {loading ? '...' : formatINR(fdDashboard.adr)}
                    </div>
                  </div>
                </div>
                <MiniAdrBarsSvg values={fdDashboard.adrBars} />
              </div>
              <div className="mt-2 text-[10.5px] font-bold text-[#BE123C] truncate">
                RevPAR: {formatINR(fdDashboard.revPar)}
              </div>
            </div>

            {/* 5. Check-In / Out */}
            <div
              onClick={() => setActiveTab('check-in')}
              className="rounded-2xl bg-gradient-to-br from-[#EDF5FF] to-[#DCEBFF] border border-[#BFD9FF] p-3.5 shadow-2xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
            >
              <div className="flex items-start gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-white/80 border border-[#B3D2FF] flex items-center justify-center text-[#2563EB] shrink-0">
                  <LogIn className="w-4.5 h-4.5" strokeWidth={2.2} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-bold text-[#284777] truncate">Check-In / Out</div>
                  <div className="text-[20px] font-black text-[#0F2342] tracking-tight leading-tight mt-0.5">
                    {loading ? '...' : `${frontDeskMetrics.todayCheckIns} / ${frontDeskMetrics.todayCheckOuts}`}
                  </div>
                </div>
              </div>
              <div className="mt-2 text-[10.5px] font-bold text-[#1E40AF] truncate">
                {frontDeskMetrics.todayCheckIns} Arrivals · {frontDeskMetrics.todayCheckOuts} Departures
              </div>
            </div>

            {/* 6. Available Rooms */}
            <div
              onClick={() => setActiveTab('allocation')}
              className="rounded-2xl bg-gradient-to-br from-[#FFF7ED] to-[#FCE9D4] border border-[#F5D4B3] p-3.5 shadow-2xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
            >
              <div className="flex items-start gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-white/80 border border-[#EFC69E] flex items-center justify-center text-[#D97706] shrink-0">
                  <DoorOpen className="w-4.5 h-4.5" strokeWidth={2.2} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-bold text-[#5C3A24] truncate">Available Rooms</div>
                  <div className="text-[20px] font-black text-[#241005] tracking-tight leading-tight mt-0.5">
                    {loading ? '...' : fdDashboard.availableRooms}
                  </div>
                </div>
              </div>
              <div className="mt-2 text-[10.5px] font-bold flex items-center gap-1 truncate">
                <span className="text-[#15803D] flex items-center gap-1 truncate">
                  <CheckCircle2 className="w-3.5 h-3.5 fill-[#16A34A] text-white shrink-0" />
                  <span className="truncate">Out of {fdDashboard.totalRooms} Rooms</span>
                </span>
              </div>
            </div>
          </div>

          {/* ──────────────── ROW 3: DAILY ROOM REVENUE + ROOM STATUS + TODAY AT A GLANCE ──────────────── */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Left (5 cols): Daily Room & Folio Revenue */}
            <div className="lg:col-span-5 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h2 className="text-[15px] font-extrabold text-[#3B1A0B] flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-[#C25216]" />
                  <span>Daily Room & Folio Revenue</span>
                </h2>
                <select
                  aria-label="Daily revenue period"
                  value={dailyRevPeriod}
                  onChange={(e) => {
                    setUserChangedScope(true);
                    setDailyRevPeriod(e.target.value);
                  }}
                  className="h-7.5 px-2.5 rounded-lg bg-[#FAF3EB] border border-[#E8D5C4] text-[11px] font-bold text-[#5A2912] focus:outline-none cursor-pointer"
                >
                  <option value="today">Today</option>
                  <option value="yesterday">Yesterday</option>
                  <option value="allTime">All Time</option>
                </select>
              </div>

              <div className="h-[190px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={fdDailyChartData} margin={{ top: 28, right: 16, left: -18, bottom: 0 }}>
                    <defs>
                      <linearGradient id="fdRevGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#EA6C1E" stopOpacity={0.32} />
                        <stop offset="95%" stopColor="#EA6C1E" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F2E6DA" />
                    <XAxis
                      dataKey="hour"
                      tick={{ fontSize: 10, fill: '#7D6252', fontWeight: 600 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 10, fill: '#7D6252', fontWeight: 600 }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => (v >= 1000 ? `${Math.round(v / 1000)}K` : v)}
                    />
                    <Tooltip
                      formatter={(val) => [formatINR(val), 'Revenue']}
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #EAD8C7',
                        backgroundColor: '#FFFDFB',
                        fontSize: '12px',
                        fontWeight: 700
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke="#EA6C1E"
                      strokeWidth={2.5}
                      fill="url(#fdRevGradient)"
                      dot={renderFdPeakDot}
                      activeDot={{ r: 5.5, fill: '#EA6C1E', stroke: '#FFFFFF', strokeWidth: 2 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Center (4 cols): Room Status Donut + Live Breakdown */}
            <div className="lg:col-span-4 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h2 className="text-[15px] font-extrabold text-[#3B1A0B] flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#C25216]" />
                  <span>Room Status</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('allocation')}
                  className="text-[11px] font-bold text-[#6E4E3A] hover:text-[#C25216] flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <span>Room Matrix</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>

              <div className="flex items-center gap-4 my-auto">
                {/* Donut Chart */}
                <div className="relative w-[134px] h-[134px] shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={fdRoomStatusDonut}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={43}
                        outerRadius={61}
                        paddingAngle={fdRoomStatusDonut.length > 1 ? 2 : 0}
                        stroke="none"
                      >
                        {fdRoomStatusDonut.map((entry, index) => (
                          <Cell key={`rm-cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(val, name) => [val, name]}
                        contentStyle={{
                          borderRadius: '10px',
                          border: '1px solid #EAD8C7',
                          backgroundColor: '#FFFDFB',
                          fontSize: '11px',
                          fontWeight: 700
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-2xl font-black text-[#1F0E05] leading-none">
                      {fdDashboard.totalRooms}
                    </span>
                    <span className="text-[10.5px] font-semibold text-[#7D6252] mt-0.5">Rooms</span>
                  </div>
                </div>

                {/* 4 Status Pill Rows */}
                <div className="flex-1 space-y-2 min-w-0">
                  <button
                    type="button"
                    onClick={() => setActiveTab('allocation')}
                    className="w-full px-3 py-1.5 rounded-xl bg-[#EFF6FF] hover:bg-[#DBEAFE] flex items-center justify-between text-xs transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2 font-bold text-[#1E3A8A] truncate">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB] shrink-0" />
                      <span className="truncate">Occupied</span>
                    </span>
                    <span className="font-extrabold text-[#1E3A8A]">{fdDashboard.occupiedRooms}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('allocation')}
                    className="w-full px-3 py-1.5 rounded-xl bg-[#ECFDF5] hover:bg-[#D1FAE5] flex items-center justify-between text-xs transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2 font-bold text-[#14532D] truncate">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E] shrink-0" />
                      <span className="truncate">Available</span>
                    </span>
                    <span className="font-extrabold text-[#14532D]">{fdDashboard.availableRooms}</span>
                  </button>

                  <Link
                    to="/hotel/housekeeping"
                    className="w-full px-3 py-1.5 rounded-xl bg-[#FFFBEB] hover:bg-[#FEF3C7] flex items-center justify-between text-xs transition-colors"
                  >
                    <span className="flex items-center gap-2 font-bold text-[#92400E] truncate">
                      <Sparkles className="w-3 h-3 text-[#F59E0B] shrink-0" />
                      <span className="truncate">Cleaning</span>
                    </span>
                    <span className="font-extrabold text-[#92400E]">{fdDashboard.cleaningRooms}</span>
                  </Link>

                  <Link
                    to="/hotel/room-maintenance"
                    className="w-full px-3 py-1.5 rounded-xl bg-[#FEF2F2] hover:bg-[#FEE2E2] flex items-center justify-between text-xs transition-colors"
                  >
                    <span className="flex items-center gap-2 font-bold text-[#991B1B] truncate">
                      <Wrench className="w-3 h-3 text-[#EF4444] shrink-0" />
                      <span className="truncate">Maint / OOO</span>
                    </span>
                    <span className="font-extrabold text-[#991B1B]">{fdDashboard.maintenanceRooms}</span>
                  </Link>
                </div>
              </div>
            </div>

            {/* Right (3 cols): Today at a Glance */}
            <div className="lg:col-span-3 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2 mb-2">
                <h2 className="text-[15px] font-extrabold text-[#3B1A0B] flex items-center gap-2">
                  <Target className="w-4 h-4 text-[#C25216]" />
                  <span>{fdActiveGlance.label}</span>
                </h2>
              </div>

              <div className="divide-y divide-[#F2E6DA] text-xs my-auto">
                <div className="py-2 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-[#6F5444] font-semibold">
                    <BedDouble className="w-3.5 h-3.5 text-[#8C6D5B]" />
                    <span>Gross Room Tariff</span>
                  </span>
                  <span className="font-extrabold text-[#2B1409]">{formatINR(fdActiveGlance.gross)}</span>
                </div>
                <div className="py-2 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-[#6F5444] font-semibold">
                    <CreditCard className="w-3.5 h-3.5 text-[#8C6D5B]" />
                    <span>Settled & Advance</span>
                  </span>
                  <span className="font-extrabold text-[#2B1409]">{formatINR(fdActiveGlance.settled)}</span>
                </div>
                <div className="py-2 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-[#6F5444] font-semibold">
                    <IndianRupee className="w-3.5 h-3.5 text-[#D97706]" />
                    <span>Pending Folio Due</span>
                  </span>
                  <span className="font-extrabold text-[#2B1409]">{formatINR(fdActiveGlance.pending)}</span>
                </div>
                <div className="py-2 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-[#6F5444] font-semibold">
                    <Building2 className="w-3.5 h-3.5 text-[#15803D]" />
                    <span>Property Expenses</span>
                  </span>
                  <span className="font-extrabold text-[#2B1409]">{formatINR(fdActiveGlance.expenses)}</span>
                </div>
              </div>

              <div className="mt-2.5 px-3.5 py-2.5 rounded-xl bg-[#E8F8EE] border border-[#BDE7CE] flex items-center justify-between">
                <span className="flex items-center gap-2 text-xs font-bold text-[#15803D]">
                  <BedDouble className="w-4 h-4 text-[#16A34A]" />
                  <span>Occupancy Rate</span>
                </span>
                <span className="text-base font-black text-[#15803D]">{fdDashboard.occupancyPct}%</span>
              </div>
            </div>
          </div>

          {/* ──────────────── ROW 4: RECENT ARRIVALS + RECENT DEPARTURES + ACTIVE HOTEL PROPERTY (ALIGNED 3-COL GRID) ──────────────── */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Col 1 (4 cols): Recent Arrivals (100% Live DB) */}
            <div className="lg:col-span-4 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h2 className="text-[15px] font-extrabold text-[#3B1A0B] flex items-center gap-2">
                  <FileCheck className="w-4 h-4 text-[#C25216]" />
                  <span>Recent Arrivals</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('check-in')}
                  className="text-[11px] font-bold text-[#6E4E3A] hover:text-[#C25216] flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <span>View All</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>

              {fdDashboard.recentArrivals.length === 0 ? (
                <div className="my-auto py-7 px-4 rounded-xl bg-[#FAF6F0] border border-dashed border-[#E8D7C6] text-center">
                  <p className="text-xs font-bold text-[#5C3D28]">No arrivals in database yet</p>
                  <p className="text-[11px] text-[#8C6D5B] mt-0.5">New reservations & check-ins appear here live.</p>
                </div>
              ) : (
                <div className="space-y-2 my-auto">
                  {fdDashboard.recentArrivals.slice(0, 3).map((b) => (
                    <div
                      key={b.id}
                      onClick={() => {
                        if (b.status === 'CONFIRMED' || b.status === 'PENDING_PAYMENT') {
                          openCheckInModal(b);
                        } else {
                          setSelectedBookingForDetails(b);
                        }
                      }}
                      className="px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] hover:bg-[#F5ECE2] border border-[#EFE2D3] flex items-center justify-between gap-2 transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <User className="w-3.5 h-3.5 text-[#8C6D5B] shrink-0" />
                        <span className="text-xs font-bold text-[#2B1409] truncate">{b.guestName || 'Guest'}</span>
                      </span>
                      <span className="px-2.5 py-0.5 rounded-lg bg-[#F5E6D3] text-[#5C3A24] text-[11px] font-extrabold shrink-0">
                        {b.resolvedRoomNumber || 'Assign'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Col 2 (4 cols): Recent Departures (100% Live DB) */}
            <div className="lg:col-span-4 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h2 className="text-[15px] font-extrabold text-[#3B1A0B] flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#C25216]" />
                  <span>Recent Departures</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('check-out')}
                  className="text-[11px] font-bold text-[#6E4E3A] hover:text-[#C25216] flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <span>View All</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>

              {fdDashboard.recentDepartures.length === 0 ? (
                <div className="my-auto py-7 px-4 rounded-xl bg-[#FAF6F0] border border-dashed border-[#E8D7C6] text-center">
                  <p className="text-xs font-bold text-[#5C3D28]">No departures scheduled yet</p>
                  <p className="text-[11px] text-[#8C6D5B] mt-0.5">In-house checkouts & settled folios show here.</p>
                </div>
              ) : (
                <div className="space-y-2 my-auto">
                  {fdDashboard.recentDepartures.slice(0, 3).map((b) => (
                    <div
                      key={b.id}
                      onClick={() => {
                        if (b.status === 'CHECKED_IN') {
                          openCheckOutModal(b);
                        } else {
                          setSelectedBookingForDetails(b);
                        }
                      }}
                      className="px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] hover:bg-[#F5ECE2] border border-[#EFE2D3] flex items-center justify-between gap-2 transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <User className="w-3.5 h-3.5 text-[#8C6D5B] shrink-0" />
                        <span className="text-xs font-bold text-[#2B1409] truncate">{b.guestName || 'Guest'}</span>
                      </span>
                      <span className="px-2.5 py-0.5 rounded-lg bg-[#F5E6D3] text-[#5C3A24] text-[11px] font-extrabold shrink-0">
                        {b.resolvedRoomNumber || '—'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Col 3 (4 cols): Active Hotel Property Dark Dynamic Theme Card */}
            <div className="lg:col-span-4 relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#331507] to-[#5B270E] text-[#FFE8D1] p-4 sm:p-5 shadow-md flex flex-col justify-between">
              {/* Subtle Decorative Wave Overlay */}
              <svg
                viewBox="0 0 320 90"
                preserveAspectRatio="none"
                className="absolute inset-x-0 bottom-0 w-full h-16 opacity-20 pointer-events-none"
              >
                <path
                  d="M0,48 C75,15 155,82 240,42 C275,25 300,32 320,40 L320,90 L0,90 Z"
                  fill="currentColor"
                />
              </svg>

              <div className="relative z-10">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold opacity-90 flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5" />
                    <span>Active Hotel Property</span>
                  </span>
                  <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E] shadow-[0_0_8px_#22C55E] animate-pulse shrink-0" />
                </div>

                <div className="text-lg font-extrabold tracking-tight mt-2 truncate">
                  {propertyDetails?.name || activeProperty?.name || user?.business?.name || 'Hotel Property'}
                </div>

                <div className="text-[11.5px] opacity-80 flex items-center gap-1.5 mt-1 truncate">
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    {propertyDetails?.city
                      ? `${propertyDetails.city}${propertyDetails.state ? `, ${propertyDetails.state}` : ''}`
                      : propertyDetails?.address || 'Location configured'}
                  </span>
                </div>
              </div>

              <div className="relative z-10 pt-3 mt-3 border-t border-white/15 grid grid-cols-2 gap-3">
                <div>
                  <span className="text-[11px] opacity-80 flex items-center gap-1.5">
                    <BedDouble className="w-3.5 h-3.5" />
                    <span>Total Rooms</span>
                  </span>
                  <span className="text-xl font-black block mt-0.5">{fdDashboard.totalRooms}</span>
                </div>
                <div>
                  <span className="text-[11px] opacity-80 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5" />
                    <span>Room Types</span>
                  </span>
                  <span className="text-xl font-black block mt-0.5">{roomTypes.length}</span>
                </div>
              </div>
            </div>
          </div>

          {/* ──────────────── ROW 5: OCCUPANCY TREND + BOOKING CHANNELS + RECEPTION ACTIVITY ──────────────── */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Left (4 cols): Occupancy Trend */}
            <div className="lg:col-span-4 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h2 className="text-[15px] font-extrabold text-[#3B1A0B] flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-[#16A34A]" />
                  <span>Occupancy Trend</span>
                </h2>
                <select
                  aria-label="Occupancy trend period"
                  value={occupancyTrendPeriod}
                  onChange={(e) => setOccupancyTrendPeriod(e.target.value)}
                  className="h-7.5 px-2.5 rounded-lg bg-[#FAF3EB] border border-[#E8D5C4] text-[11px] font-bold text-[#5A2912] focus:outline-none cursor-pointer"
                >
                  <option value="thisWeek">This Week</option>
                  <option value="lastWeek">Last Week</option>
                  <option value="last14Days">Last 14 Days</option>
                </select>
              </div>

              <div className="h-[155px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={fdOccupancyTrendData} margin={{ top: 8, right: 10, left: -18, bottom: 0 }}>
                    <defs>
                      <linearGradient id="fdOccupancyGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#16A34A" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#16A34A" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F2E6DA" />
                    <XAxis
                      dataKey="day"
                      tick={{ fontSize: 10, fill: '#7D6252', fontWeight: 600 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      domain={[0, 100]}
                      ticks={[0, 25, 50, 75, 100]}
                      tick={{ fontSize: 10, fill: '#7D6252', fontWeight: 600 }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => `${v}%`}
                    />
                    <Tooltip
                      formatter={(val) => [`${val}%`, 'Occupancy']}
                      contentStyle={{
                        borderRadius: '10px',
                        border: '1px solid #EAD8C7',
                        backgroundColor: '#FFFDFB',
                        fontSize: '11.5px',
                        fontWeight: 700
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="occupancy"
                      stroke="#16A34A"
                      strokeWidth={2.4}
                      fill="url(#fdOccupancyGrad)"
                      dot={{ r: 3.5, fill: '#FFFFFF', stroke: '#16A34A', strokeWidth: 2 }}
                      activeDot={{ r: 5, fill: '#16A34A', stroke: '#FFFFFF', strokeWidth: 2 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Center (4 cols): Booking Channels */}
            <div className="lg:col-span-4 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h2 className="text-[15px] font-extrabold text-[#3B1A0B] flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#C25216]" />
                  <span>Booking Channels</span>
                </h2>
                <select
                  aria-label="Booking channels period"
                  value={channelPeriod}
                  onChange={(e) => {
                    setUserChangedScope(true);
                    setChannelPeriod(e.target.value);
                  }}
                  className="h-7.5 px-2.5 rounded-lg bg-[#FAF3EB] border border-[#E8D5C4] text-[11px] font-bold text-[#5A2912] focus:outline-none cursor-pointer"
                >
                  <option value="today">Today</option>
                  <option value="thisWeek">This Week</option>
                  <option value="allTime">All Time</option>
                </select>
              </div>

              <div className="flex items-center gap-4 my-auto">
                <div className="relative w-[124px] h-[124px] shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={fdChannelDonut}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={39}
                        outerRadius={56}
                        paddingAngle={fdChannelDonut.length > 1 ? 2 : 0}
                        stroke="none"
                      >
                        {fdChannelDonut.map((entry, idx) => (
                          <Cell key={`ch-cell-${idx}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(val, name) => [val, name]}
                        contentStyle={{
                          borderRadius: '10px',
                          border: '1px solid #EAD8C7',
                          backgroundColor: '#FFFDFB',
                          fontSize: '11px',
                          fontWeight: 700
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-xl font-black text-[#1F0E05] leading-none">
                      {fdChannelStats.total}
                    </span>
                    <span className="text-[10px] font-semibold text-[#7D6252] mt-0.5">Bookings</span>
                  </div>
                </div>

                <div className="flex-1 space-y-2.5 text-xs min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 font-semibold text-[#3B1A0B] truncate">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#16A34A] shrink-0" />
                      <span className="truncate">Direct & Walk-In</span>
                    </span>
                    <span className="font-extrabold text-[#2B1409] shrink-0">
                      {fdChannelStats.walkInPct}% ({fdChannelStats.walkIn})
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 font-semibold text-[#3B1A0B] truncate">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#8B5CF6] shrink-0" />
                      <span className="truncate">HeyLane App & Web</span>
                    </span>
                    <span className="font-extrabold text-[#2B1409] shrink-0">
                      {fdChannelStats.appWebPct}% ({fdChannelStats.appWeb})
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 font-semibold text-[#3B1A0B] truncate">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB] shrink-0" />
                      <span className="truncate">OTA & Corporate</span>
                    </span>
                    <span className="font-extrabold text-[#2B1409] shrink-0">
                      {fdChannelStats.otaCorpPct}% ({fdChannelStats.otaCorp})
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right (4 cols): Reception Activity (Live Log) */}
            <div className="lg:col-span-4 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h2 className="text-[15px] font-extrabold text-[#3B1A0B] flex items-center gap-2">
                  <Activity className="w-4 h-4 text-[#C25216]" />
                  <span>Reception Activity</span>
                </h2>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#3B1A0B]">
                  <span>Live Log</span>
                  <span className="w-2 h-2 rounded-full bg-[#16A34A] animate-pulse" />
                </span>
              </div>

              {fdDashboard.receptionActivities.length === 0 ? (
                <div className="my-auto py-6 px-3 rounded-xl bg-[#FAF6F0] border border-dashed border-[#E8D7C6] text-center">
                  <p className="text-xs font-bold text-[#5C3D28]">No reception events recorded yet</p>
                  <p className="text-[11px] text-[#8C6D5B] mt-0.5">Live check-ins, check-outs & bookings stream here.</p>
                </div>
              ) : (
                <div className="divide-y divide-[#F2E6DA] my-auto">
                  {fdDashboard.receptionActivities.slice(0, 3).map((act) => {
                    const iconBox =
                      act.kind === 'CHECK_IN'
                        ? 'bg-[#DCFCE7] text-[#15803D]'
                        : act.kind === 'CHECK_OUT'
                          ? 'bg-[#FEF3C7] text-[#B45309]'
                          : 'bg-[#EDE9FE] text-[#6D28D9]';
                    const ActIcon =
                      act.kind === 'CHECK_IN'
                        ? BedDouble
                        : act.kind === 'CHECK_OUT'
                          ? LogOut
                          : CalendarCheck;
                    return (
                      <div
                        key={act.id}
                        onClick={() => act.booking && setSelectedBookingForDetails(act.booking)}
                        className={`py-2.5 flex items-center justify-between gap-2.5 text-xs ${act.booking ? 'cursor-pointer hover:bg-[#FAF6F0] rounded-lg px-1.5 -mx-1.5 transition-colors' : ''
                          }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${iconBox}`}>
                            <ActIcon className="w-3.5 h-3.5" />
                          </span>
                          <span className="font-bold text-[#3B1A0B] shrink-0">{act.badgeLabel}</span>
                          <span className="font-semibold text-[#5C3D28] truncate">{act.detail}</span>
                        </div>
                        <span className="text-[11px] font-medium text-[#8C6D5B] shrink-0">{act.timeLabel}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* ──────────────── ROW 6: FULL-WIDTH TODAY'S OPERATIONS FOOTER BAR ──────────────── */}
          <div className="rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] px-4 sm:px-5 py-3 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ClipboardList className="w-4.5 h-4.5 text-[#5C3A24]" />
              <span className="text-sm font-extrabold text-[#3B1A0B]">Today&apos;s Operations</span>
            </div>

            <div className="flex flex-wrap items-center gap-3 sm:gap-5">
              {/* Housekeeping */}
              <Link
                to="/hotel/housekeeping"
                className="inline-flex items-center gap-2 text-xs font-bold text-[#3B1A0B] hover:opacity-85 transition-opacity"
              >
                <span className="w-6 h-6 rounded-lg bg-[#FEF3C7] text-[#D97706] flex items-center justify-center">
                  <BedDouble className="w-3.5 h-3.5" />
                </span>
                <span>Housekeeping</span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#FEF3C7] text-[#B45309] text-[11px] font-extrabold">
                  {fdDashboard.cleaningRooms} Pending
                </span>
              </Link>

              <span className="hidden sm:inline-block h-4 w-px bg-[#EFE2D3]" />

              {/* Maintenance */}
              <Link
                to="/hotel/room-maintenance"
                className="inline-flex items-center gap-2 text-xs font-bold text-[#3B1A0B] hover:opacity-85 transition-opacity"
              >
                <span className="w-6 h-6 rounded-lg bg-[#FFE4E6] text-[#E11D48] flex items-center justify-center">
                  <Wrench className="w-3.5 h-3.5" />
                </span>
                <span>Maintenance</span>
                <CountBadge count={fdDashboard.openMaintenanceCount} className="px-2.5 py-0.5 rounded-full bg-[#FFE4E6] text-[#E11D48] text-[11px] font-extrabold">
                  {fdDashboard.openMaintenanceCount} Open
                </CountBadge>
              </Link>

              <span className="hidden sm:inline-block h-4 w-px bg-[#EFE2D3]" />

              {/* Guest Requests */}
              <button
                type="button"
                onClick={() => setShowGuestRequestsModal(true)}
                className="inline-flex items-center gap-2 text-xs font-bold text-[#3B1A0B] hover:opacity-85 transition-opacity cursor-pointer"
              >
                <span className="w-6 h-6 rounded-lg bg-[#F3E8FF] text-[#7C3AED] flex items-center justify-center">
                  <Bell className="w-3.5 h-3.5" />
                </span>
                <span>Guest Requests</span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#F3E8FF] text-[#7C3AED] text-[11px] font-extrabold">
                  {frontDeskMetrics.guestRequests} New
                </span>
              </button>
            </div>

            {/* Live Operational Status Pill */}
            <button
              type="button"
              onClick={() => loadFrontDeskData(selectedPropertyId, true)}
              title="Click to sync live database records"
              className="px-3.5 py-1.5 rounded-full bg-[#E8F8EE] border border-[#BDE7CE] text-[#15803D] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#DCF4E6] transition-colors"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" />
              <span>All Systems Operational</span>
            </button>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* ── 3.2 BOOKINGS & RESERVATIONS ──────────────────────────────── */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {extensionBooking && <ExtendStayDialog booking={extensionBooking} onClose={() => setExtensionBooking(null)} onSaved={() => { showNotice('Stay extended successfully. The booking and guest bill have been updated.'); loadFrontDeskData(selectedPropertyId, true); }} />}
      {activeTab === 'bookings' && (
        <div id="hotel-reservations" className="hotel-bookings space-y-4 max-w-full overflow-x-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold tracking-tight">Reservations</h2>
            <div className="booking-actions print:hidden">
              <button
                type="button"
                onClick={() => {
                  setBookingForm((prev) => ({ ...prev, channel: 'WALK_IN', autoCheckIn: true, advanceAmount: '0' }));
                  setShowBookingModal(true);
                }}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 disabled:opacity-50"
              >
                <UserCheck className="w-4 h-4" />
                <span>Instant Walk-In</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setBookingForm((prev) => ({ ...prev, channel: 'PHONE', autoCheckIn: false, advanceAmount: '0' }));
                  setShowBookingModal(true);
                }}
                className="booking-create inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                <span>Manual reservation</span>
              </button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4" aria-label="Reservation status shortcuts" role="group">
            {[
              ['ALL', 'All reservations', CalendarDays, 'bg-muted text-foreground'],
              ['CONFIRMED', 'Confirmed', CalendarCheck, 'bg-sky-100 text-sky-900'],
              ['PENDING_PAYMENT', 'Pending payment', Clock, 'bg-amber-100 text-amber-900'],
              ['CANCELLED', 'Cancelled', Ban, 'bg-rose-100 text-rose-900'],
            ].map(([status, label, Icon, tone]) => (
              <button key={status} type="button" className="booking-status-card" aria-pressed={bookingStatusFilter === status} onClick={() => setBookingStatusFilter(status)}>
                <span className={`grid size-8 shrink-0 place-items-center rounded-lg sm:size-9 ${tone}`}>
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-semibold">{label}</span>
                  <span className="mt-1 block text-2xl font-bold leading-none tabular-nums">{status === 'ALL' ? bookings.length : bookingStatusCounts[status] || 0}</span>
                </span>
              </button>
            ))}
          </div>
          {/* Controls Bar */}
          <div className="booking-toolbar flex flex-wrap items-center gap-3">
            <div className="booking-search-controls flex flex-wrap items-center gap-3 flex-1 min-w-0 w-full">
              <div className="relative min-w-0 w-full sm:min-w-[240px] flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  aria-label="Search reservations"
                  placeholder="Search guests, bookings or rooms"
                  value={bookingSearch}
                  onChange={(e) => setBookingSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50/50"
                />
              </div>

              <div className="flex items-center gap-1.5 w-full sm:w-auto min-w-0">
                <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="text-xs font-bold text-slate-500 shrink-0">Status:</span>
                <select
                  aria-label="Filter reservations by status"
                  value={bookingStatusFilter}
                  onChange={(e) => setBookingStatusFilter(e.target.value)}
                  className="w-full sm:w-auto max-w-full text-xs font-bold rounded-xl border border-slate-200 px-3 py-2 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                >
                  <option value="ALL">All statuses {countSuffix(bookings.length)}</option>
                  {Object.entries(reservationStatuses).map(([value, { label }]) => <option key={value} value={value}>{label} {countSuffix(bookingStatusCounts[value])}</option>)}
                </select>
              </div>
            </div>

            <select aria-label="Stay type filter" className="rounded-xl border px-3 py-2 text-xs" value={stayModeFilter} onChange={event => setStayModeFilter(event.target.value)}>
              <option value="ALL">All stays</option>
              <option value="NIGHTLY">Overnight</option>
              <option value="HOURLY">Hourly</option>
            </select>
            {properties.length > 1 && <select aria-label="Hotel property" value={selectedPropertyId} onChange={event => { const id = event.target.value; setSelectedPropertyId(id); localStorage.setItem('klyro_selected_hotel_property_id', id); loadFrontDeskData(id); }} className="w-full sm:w-auto max-w-full rounded-xl border px-3 py-2 text-xs font-bold">{properties.map(property => <option key={property.id} value={property.id}>{property.name}</option>)}</select>}
            <div className="text-xs font-medium text-muted-foreground" role="status">
              Showing {filteredBookings.length} of {bookings.length} reservations
            </div>
          </div>

          {/* Booking Channel Filter Tabs (Mobile App vs Hotel Manual Walk-in) */}
          <div className="booking-source-tabs flex flex-wrap items-center gap-2 p-1.5 bg-slate-100 rounded-2xl border border-slate-200">
            {[
              { id: 'ALL', label: 'All Bookings', icon: Layers, count: bookingChannelCounts.all },
              { id: 'APP', label: 'Mobile App & Web', icon: Smartphone, count: bookingChannelCounts.app },
              { id: 'MANUAL', label: 'Hotel Front Desk / Manual', icon: Building2, count: bookingChannelCounts.manual },
              { id: 'WALK_IN', label: 'Walk-Ins', icon: UserCheck, count: bookingChannelCounts.walkIn },
              { id: 'PHONE', label: 'Phone Bookings', icon: Phone, count: bookingChannelCounts.phone },
              { id: 'CHANNEL_MANAGER', label: 'Channel Manager / OTA', icon: Globe, count: bookingChannelCounts.ota }
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = bookingChannelFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setBookingChannelFilter(tab.id)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${isActive
                      ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                    }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-[#007F5F]' : 'text-slate-400'}`} />
                  <span>{tab.label}</span>
                  <CountBadge count={tab.count}
                    className={`text-[10px] font-mono px-1.5 py-0.2 rounded-md ${isActive ? 'bg-slate-900 text-white' : 'bg-slate-200 text-slate-700'
                      }`}
                  />
                </button>
              );
            })}
          </div>

          {/* Bookings Table with Full Source Details */}
          <div className="booking-results rounded-2xl border shadow-xs overflow-hidden">
            <div className="hidden xl:block overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="px-5 py-3.5">Booking & Source</th>
                    <th className="px-4 py-3.5">Guest Information</th>
                    <th className="px-4 py-3.5">Stay Dates & Duration</th>
                    <th className="px-4 py-3.5">Room & Category</th>
                    <th className="px-4 py-3.5">Financials & Payment</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredBookings.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-6 py-12 text-center text-slate-400">
                        <BedDouble className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                        <p className="text-xs font-bold text-slate-700">No reservations found matching your criteria</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">Click "Create Reservation" or "Instant Walk-In" to register a booking.</p>
                      </td>
                    </tr>
                  ) : (
                    filteredBookings.map((b) => {
                      const firstRoom = b.rooms?.[0];
                      const roomFloor = firstRoom?.assignment?.room?.floor;
                      const { historical, numbers: assignedNumbers } = reservationRoomNumbers(b);
                      const roomTypeName = firstRoom?.roomType?.name || firstRoom?.assignment?.room?.roomType?.name || 'Standard Category';
                      const bookedAtStr = b.createdAt ? new Date(b.createdAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';

                      // Channel badge styling
                      const isApp = b.channel === 'APP' || b.channel === 'WEB';
                      const isWalkIn = b.channel === 'WALK_IN';
                      const isPhone = b.channel === 'PHONE';
                      const isOTA = b.channel === 'CHANNEL_MANAGER';

                      return (
                        <tr key={b.id} className="hover:bg-slate-50/70 transition-colors">
                          {/* 1. Booking Details & Source */}
                          <td className="px-5 py-4">
                            <div className="font-mono font-bold text-slate-900 flex items-center gap-1.5">
                              <span>#{b.bookingNumber || b.id.slice(0, 8)}</span>
                            </div>

                            {/* Source Tag (Mobile App vs Hotel Manual) */}
                            <div className="mt-1">
                              {isApp ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200 text-[10px] font-bold">
                                  <Smartphone className="w-3 h-3 text-purple-600" />
                                  <span>Mobile App Booking</span>
                                </span>
                              ) : isWalkIn ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold">
                                  <UserCheck className="w-3 h-3 text-emerald-600" />
                                  <span>Hotel Walk-In (Reception)</span>
                                </span>
                              ) : isPhone ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-bold">
                                  <Phone className="w-3 h-3 text-blue-600" />
                                  <span>Phone Call-In</span>
                                </span>
                              ) : isOTA ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold">
                                  <Globe className="w-3 h-3 text-amber-600" />
                                  <span>OTA / Channel</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold">
                                  <Building2 className="w-3 h-3 text-slate-500" />
                                  <span>Direct Booking</span>
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] text-slate-400 block mt-1">Booked: {bookedAtStr}</span>
                          </td>

                          {/* 2. Guest Info */}
                          <td className="px-4 py-4">
                            <span className="font-bold text-slate-900 block">{b.guestName}</span>
                            <span className="text-[11px] text-slate-600 flex items-center gap-1 mt-0.5 font-mono">
                              <Phone className="w-3 h-3 text-slate-400" />
                              <span>{b.guestPhone || '—'}</span>
                            </span>
                            {b.guestEmail && (
                              <span className="text-[10px] text-slate-400 block truncate max-w-[160px]">{b.guestEmail}</span>
                            )}
                            <span className="text-[10px] text-slate-500 block mt-0.5">
                              {firstRoom?.adults || 1} Adult(s) {firstRoom?.childAges?.length ? `· ${firstRoom.childAges.length} Child` : ''}
                            </span>
                          </td>

                          {/* 3. Dates & Stay */}
                          <td className="px-4 py-4">
                            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 font-medium text-slate-800">
                              <span>{stayDateLabel(b, 'checkIn', propertyDetails?.timeZone)}</span>
                              <span className="text-slate-400">→</span>
                              <span>{stayDateLabel(b, 'checkOut', propertyDetails?.timeZone)}</span>
                            </div>
                            <div className="text-[10px] text-slate-500 font-mono mt-0.5 flex items-center gap-1.5">
                              <span className="font-bold text-slate-700">{stayDurationLabel(b)}</span>
                              <span>•</span>
                              <span>Arrival: {b.arrivalTime || '12:00 PM'}</span>
                            </div>
                          </td>

                          {/* 4. Room & Type */}
                          <td className="px-4 py-4">
                            <span className="font-semibold text-slate-800 block">{roomTypeName}</span>
                            {historical ? (
                              <span className="mt-0.5 block text-xs text-muted-foreground">{assignedNumbers.length ? `Previous ${assignedNumbers.length > 1 ? 'rooms' : 'room'} ${assignedNumbers.join(', ')}` : '—'}</span>
                            ) : assignedNumbers.length ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-900 text-[10px] font-bold font-mono mt-0.5">
                                <Key className="w-3 h-3" />
                                <span>{assignedNumbers.length > 1 ? `Rooms ${assignedNumbers.join(', ')}` : `Room #${assignedNumbers[0]}${roomFloor ? ` (Floor ${roomFloor})` : ''}`}</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 text-[10px] font-bold mt-0.5">
                                <AlertTriangle className="w-3 h-3" />
                                <span>⚠️ Unassigned Room</span>
                              </span>
                            )}
                            {assignedNumbers.length > 0 && needsAllocation(b) && <span className="mt-1 block text-xs text-amber-800">Some rooms still unassigned</span>}
                          </td>

                          {/* 5. Financials & Payment */}
                          <td className="px-4 py-4 font-mono">
                            <div className="font-bold text-slate-900">
                              ₹{Number(b.grandTotal || b.roomTotal || 0).toLocaleString('en-IN')}
                            </div>
                            <div className="text-[10px] text-slate-500 mt-0.5">
                              <span>Paid: ₹{Number(b.paidAmount || 0).toLocaleString('en-IN')}</span>
                              <span className="mx-1">·</span>
                              <span className={Number(b.balanceAmount || 0) > 0 ? 'text-red-600 font-bold' : 'text-emerald-700'}>
                                Due: ₹{Number(b.balanceAmount || 0).toLocaleString('en-IN')}
                              </span>
                            </div>
                            <span className="text-[9px] uppercase font-bold text-slate-400 block mt-0.5">
                              Mode: {b.paymentMode || 'PAY_AT_HOTEL'}
                            </span>
                          </td>

                          {/* 6. Status */}
                          <td className="px-4 py-4">
                            <ReservationStatus status={b.status} />
                          </td>

                          {/* 7. Actions */}
                          <td className="px-5 py-4 text-right">
                            <div className="flex flex-wrap items-center justify-end gap-1.5 min-w-[175px]">
                              <button
                                type="button"
                                onClick={() => setSelectedBookingForDetails(b)}
                                className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-semibold text-foreground hover:bg-muted"
                              >
                                <Eye className="size-3.5" aria-hidden="true" /> Details
                              </button>

                              {['CONFIRMED', 'CHECKED_IN'].includes(b.status) && (
                                <button
                                  type="button"
                                  onClick={() => openBookingAllocation(b)}
                                  className="px-2.5 py-1 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 font-bold text-[11px] flex items-center gap-1 shadow-2xs transition-all active:scale-95"
                                >
                                  <DoorOpen className="w-3.5 h-3.5" />
                                  <span>{needsAllocation(b) ? 'Assign rooms' : 'Manage rooms'}</span>
                                </button>
                              )}

                              {!isHourlyStay(b) && ['CONFIRMED', 'CHECKED_IN'].includes(b.status) && <button type="button" className="booking-extend" onClick={() => setExtensionBooking(b)}><CalendarDays className="w-3.5 h-3.5" /><span>Extend stay</span></button>}

                              {b.status === 'CHECKED_IN' && (
                                <button
                                  type="button"
                                  onClick={() => openCheckOutModal(b)}
                                  className="px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-xs flex items-center gap-1"
                                >
                                  <LogOut className="w-3.5 h-3.5" />
                                  <span>Folio / Out</span>
                                </button>
                              )}

                              <HotelBookingActions booking={b} onSaved={onBookingActionSaved} />
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            <div className="xl:hidden divide-y divide-border">
              {filteredBookings.length === 0 ? (
                <div className="px-5 py-10 text-center text-slate-500">
                  <BedDouble className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                  <p className="text-sm font-bold text-slate-700">No reservations found</p>
                  <p className="mt-1 text-xs">Try another search or status filter.</p>
                </div>
              ) : filteredBookings.map(booking => {
                const firstRoom = booking.rooms?.[0];
                const { historical, numbers: roomNumbers } = reservationRoomNumbers(booking);
                const bookingAmount = Number(booking.grandTotal || booking.roomTotal || 0);
                const paidAmount = Number(booking.paidAmount || 0);
                const dueAmount = Number(booking.balanceAmount ?? Math.max(0, bookingAmount - paidAmount));
                return (
                  <article key={booking.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="font-bold text-slate-900 truncate">{booking.guestName}</h3>
                        <p className="mt-0.5 text-[11px] text-slate-500 font-mono">#{booking.bookingNumber || booking.id.slice(0, 8)}</p>
                        <p className="mt-0.5 text-[11px] text-slate-600">{booking.guestPhone || 'Phone not provided'}</p>
                        {booking.guestEmail && <p className="break-all text-[11px] text-slate-600">{booking.guestEmail}</p>}
                        {booking.createdAt && <p className="text-[11px] text-slate-500">Booked {new Date(booking.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</p>}
                      </div>
                      <ReservationStatus status={booking.status} />
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="min-w-0 break-words"><span className="block text-[10px] font-bold uppercase text-slate-400">Stay</span><span className="font-semibold text-slate-800">{stayDateLabel(booking, 'checkIn', propertyDetails?.timeZone)} → {stayDateLabel(booking, 'checkOut', propertyDetails?.timeZone)}</span><span className="block text-[10px] text-slate-500">{stayDurationLabel(booking)}</span></div>
                      <div className="min-w-0 break-words"><span className="block text-[10px] font-bold uppercase text-slate-500">{historical ? 'Previous rooms' : 'Rooms'}</span><span className="font-semibold text-slate-800">{roomNumbers.join(', ') || (historical ? '—' : 'Not assigned')}</span><span className="block text-[10px] text-slate-500 truncate">{firstRoom?.roomType?.name || firstRoom?.assignment?.room?.roomType?.name || 'Category not available'}</span></div>
                    </div>
                    <div className="flex items-center justify-between border-t border-slate-100 pt-2 text-xs">
                      <span className="font-semibold text-slate-700">Total ₹{bookingAmount.toLocaleString('en-IN')}</span>
                      <span className={dueAmount > 0 ? 'font-bold text-rose-700' : 'font-bold text-emerald-700'}>Due ₹{dueAmount.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button type="button" onClick={() => setSelectedBookingForDetails(booking)} className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-bold text-slate-700">Details</button>
                      {['CONFIRMED', 'CHECKED_IN'].includes(booking.status) && <button type="button" onClick={() => openBookingAllocation(booking)} className="px-3 py-2 rounded-lg bg-purple-50 border border-purple-200 text-xs font-bold text-purple-800">{needsAllocation(booking) ? 'Assign rooms' : 'Manage rooms'}</button>}
                      {!isHourlyStay(booking) && ['CONFIRMED', 'CHECKED_IN'].includes(booking.status) && <button type="button" onClick={() => setExtensionBooking(booking)} className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-bold">Extend stay</button>}
                      {booking.status === 'CHECKED_IN' && <button type="button" onClick={() => openCheckOutModal(booking)} className="px-3 py-2 rounded-lg bg-amber-600 text-white text-xs font-bold">Folio / Out</button>}
                      <HotelBookingActions booking={booking} onSaved={onBookingActionSaved} />
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* ── 3.3 GUEST CHECK-IN ───────────────────────────────────────── */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {activeTab === 'bookings' && (
        <section id="hotel-guest-check-in" aria-labelledby="hotel-guest-check-in-title" className="hotel-guest-check-in space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 id="hotel-guest-check-in-title" className="text-base font-bold flex items-center gap-2"><LogIn className="w-5 h-5" />Guest check-in</h2><p className="text-xs text-slate-500 mt-1">Review arrivals, verify guest details and complete check-in.</p></div><button
            type="button"
            onClick={() => {
              setBookingForm((prev) => ({ ...prev, channel: 'WALK_IN', autoCheckIn: true, advanceAmount: '0' }));
              setShowBookingModal(true);
            }}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 disabled:opacity-50"
          >
            <UserPlus className="w-4 h-4" />
            <span>Walk-in Direct Check-in</span>
          </button></div>

          {/* Check-in Sub-Tabs */}
          <div className="flex flex-wrap items-center gap-2 p-1.5 bg-slate-100 rounded-2xl border border-slate-200">
            {[
              { id: 'TODAY', label: "Today's Arrivals Due", count: arrivalsQueue.length },
              { id: 'ALL_PENDING', label: 'All Pending Check-ins', count: bookings.filter((b) => b.status === 'CONFIRMED' || b.status === 'PENDING_PAYMENT').length },
              { id: 'UNASSIGNED', label: 'Unassigned Rooms', count: bookings.filter((b) => (b.status === 'CONFIRMED' || b.status === 'PENDING_PAYMENT') && !b.rooms?.some((r) => r.assignment?.roomId)).length },
              { id: 'COMPLETED', label: "Completed Check-ins Today", count: bookings.filter((b) => b.status === 'CHECKED_IN' && String(b.checkIn).slice(0, 10) === todayStr).length }
            ].map((tab) => {
              const isActive = checkInTabFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCheckInTabFilter(tab.id)}
                  className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${isActive
                      ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                    }`}
                >
                  <span>{tab.label}</span>
                  <CountBadge count={tab.count}
                    className={`text-[10px] font-mono px-1.5 py-0.2 rounded-md ${isActive ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-700'
                      }`}
                  />
                </button>
              );
            })}
          </div>

          {/* Search Controls */}
          <div className="p-4 rounded-3xl bg-white border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-4">
            <div className="relative min-w-0 w-full flex-1 sm:min-w-[240px] max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                aria-label="Search guest check-ins"
                placeholder="Search arrivals by guest name, phone, booking #, or room..."
                value={checkInSearch}
                onChange={(e) => setCheckInSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50/50"
              />
            </div>
            <div className="text-xs font-mono font-bold text-slate-500">
              {filteredCheckIns.length} Arrival(s) listed
            </div>
          </div>

          {/* Arrivals Detailed Cards Grid */}
          <div className="space-y-3">
            {filteredCheckIns.length === 0 ? (
              <div className="p-12 text-center rounded-3xl bg-white border border-dashed border-slate-200">
                <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-3" />
                <h4 className="text-sm font-bold text-slate-800">No Arrivals in Selected View</h4>
                <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
                  All guests for this filter have completed check-in or there are no new arrivals matching the search. Use "Walk-in Direct Check-in" for walk-in arrivals.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredCheckIns.map((b) => {
                  const firstRoom = b.rooms?.[0];
                  const roomNum = firstRoom?.assignment?.room?.number;
                  const roomFloor = firstRoom?.assignment?.room?.floor;
                  const roomTypeName = firstRoom?.assignment?.room?.roomType?.name || 'Standard Category';
                  const checkInDate = b.checkIn ? String(b.checkIn).slice(0, 10) : '—';
                  const checkOutDate = b.checkOut ? String(b.checkOut).slice(0, 10) : '—';
                  const arrivalTime = b.arrivalTime || '12:00 PM';
                  const departureTime = '11:00 AM';
                  const nights = b.nightsCount ?? 1;
                  const isApp = b.channel === 'APP' || b.channel === 'WEB';

                  return (
                    <div
                      key={b.id}
                      className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs hover:border-emerald-300 transition-all flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-3">
                        {/* Header: Guest Name & Booking Channel */}
                        <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                          <div>
                            <span className="text-[10px] font-mono text-slate-400 block">#{b.bookingNumber}</span>
                            <h4 className="text-sm font-black text-slate-900 mt-0.5">{b.guestName}</h4>
                          </div>

                          {isApp ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200 text-[10px] font-bold">
                              <Smartphone className="w-3 h-3 text-purple-600" />
                              <span>Mobile App</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold">
                              <Building2 className="w-3 h-3 text-emerald-600" />
                              <span>Hotel Walk-in</span>
                            </span>
                          )}
                        </div>

                        {/* Detailed Timing Manifest: From Date/Time To Date/Time */}
                        <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 space-y-1.5 text-xs">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1 flex items-center justify-between">
                            <span>Stay Schedule</span>
                            <span className="font-mono text-emerald-700 font-bold">{nights} Night(s)</span>
                          </div>

                          <div className="flex items-center justify-between">
                            <span className="text-slate-500">Check-in:</span>
                            <span className="font-bold text-slate-900 font-mono">
                              {checkInDate} · {arrivalTime}
                            </span>
                          </div>

                          <div className="flex items-center justify-between">
                            <span className="text-slate-500">Check-out:</span>
                            <span className="font-bold text-slate-900 font-mono">
                              {checkOutDate} · by {departureTime}
                            </span>
                          </div>

                          <div className="text-[10px] text-slate-500 pt-1 border-t border-slate-200/60">
                            <strong>Duration:</strong> From {checkInDate} ({arrivalTime}) to {checkOutDate} ({departureTime})
                          </div>
                        </div>

                        {/* Room & Allocation Details */}
                        <div className="p-3 rounded-2xl bg-emerald-50/50 border border-emerald-100 space-y-1.5 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="text-slate-500">Room Category:</span>
                            <span className="font-bold text-slate-900">{roomTypeName}</span>
                          </div>

                          <div className="flex items-center justify-between">
                            <span className="text-slate-500">Assigned Room:</span>
                            {roomNum ? (
                              <span className="font-mono font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-md flex items-center gap-1">
                                <Key className="w-3 h-3" />
                                <span>Room #{roomNum} {roomFloor ? `(Floor ${roomFloor})` : ''}</span>
                              </span>
                            ) : (
                              <span className="font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-md">
                                ⚠️ Room Not Assigned
                              </span>
                            )}
                          </div>

                          <div className="flex items-center justify-between">
                            <span className="text-slate-500">Guests (Pax):</span>
                            <span className="font-medium text-slate-800">
                              {firstRoom?.adults || 1} Adult(s) {firstRoom?.childAges?.length ? `· ${firstRoom.childAges.length} Child` : ''}
                            </span>
                          </div>

                          <div className="flex items-center justify-between">
                            <span className="text-slate-500">Contact:</span>
                            <span className="font-mono font-semibold text-slate-800">{b.guestPhone || '—'}</span>
                          </div>
                        </div>

                        {/* Tariff & Financials */}
                        <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between font-mono text-xs">
                          <div>
                            <span className="text-slate-400 text-[10px] block">Total Tariff</span>
                            <span className="font-bold text-slate-900">₹{Number(b.grandTotal || b.roomTotal || 0).toLocaleString('en-IN')}</span>
                          </div>
                          <div>
                            <span className="text-slate-400 text-[10px] block">Advance Paid</span>
                            <span className="font-bold text-emerald-700">₹{Number(b.paidAmount || 0).toLocaleString('en-IN')}</span>
                          </div>
                          <div className="text-right">
                            <span className="text-slate-400 text-[10px] block">Balance Due</span>
                            <span className={`font-bold ${Number(b.balanceAmount || 0) > 0 ? 'text-red-600' : 'text-slate-700'}`}>
                              ₹{Number(b.balanceAmount || 0).toLocaleString('en-IN')}
                            </span>
                          </div>
                        </div>

                        {b.specialRequests && (
                          <div className="text-[11px] text-amber-800 bg-amber-50 p-2.5 rounded-xl border border-amber-200 flex items-start gap-1.5">
                            <span className="font-bold shrink-0">Request:</span>
                            <span>{b.specialRequests}</span>
                          </div>
                        )}
                      </div>

                      {/* Actions */}
                      <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedBookingForDetails(b)}
                          className="p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                          title="View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        {!roomNum && (
                          <button
                            type="button"
                            onClick={() => {
                              setAllocationTargetBookingId(b.id);
                              setAllocationBookingFilterType('UNALLOCATED');
                              setActiveTab('allocation');
                            }}
                            className="flex-1 py-2.5 rounded-xl bg-purple-50 hover:bg-purple-100 border border-purple-200 text-purple-800 font-bold text-xs flex items-center justify-center gap-1.5 shadow-2xs active:scale-95 transition-all"
                          >
                            <DoorOpen className="w-3.5 h-3.5" />
                            <span>Assign Room</span>
                          </button>
                        )}

                        {b.status === 'CONFIRMED' || b.status === 'PENDING_PAYMENT' ? (
                          <button
                            type="button"
                            onClick={() => openCheckInModal(b)}
                            className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs flex items-center justify-center gap-2 shadow-xs transition-all"
                          >
                            <LogIn className="w-3.5 h-3.5" />
                            <span>Proceed to Check-in</span>
                          </button>
                        ) : (
                          <span className="flex-1 py-2 rounded-xl bg-emerald-100 text-emerald-800 text-center font-bold text-xs">
                            Checked In
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}





      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* ── 3.4 GUEST CHECK-OUT ──────────────────────────────────────── */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {activeTab === 'check-out' && (
        <div className="space-y-6">


          {/* Check-out Sub-Tabs */}
          <div className="flex flex-wrap items-center gap-2 p-1.5 bg-slate-100 rounded-2xl border border-slate-200">
            {[
              { id: 'DUE_TODAY', label: 'Due Out Today', count: departuresQueue.length },
              { id: 'OVERDUE', label: 'Overdue Departures', count: bookings.filter((b) => b.status === 'CHECKED_IN' && stayIsOverdue(b, todayStr)).length },
              { id: 'ALL_INHOUSE', label: 'All In-House Stays', count: inHouseGuests.length },
              { id: 'COMPLETED', label: 'Completed Departures Today', count: bookings.filter((b) => b.status === 'CHECKED_OUT' && String(b.checkOut).slice(0, 10) === todayStr).length }
            ].map((tab) => {
              const isActive = checkOutTabFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCheckOutTabFilter(tab.id)}
                  className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${isActive
                      ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                    }`}
                >
                  <span>{tab.label}</span>
                  <CountBadge count={tab.count}
                    className={`text-[10px] font-mono px-1.5 py-0.2 rounded-md ${isActive ? 'bg-amber-600 text-white' : 'bg-slate-200 text-slate-700'
                      }`}
                  />
                </button>
              );
            })}
          </div>

          {/* Search Controls */}
          <div className="p-4 rounded-3xl bg-white border border-slate-200 shadow-xs flex items-center justify-between gap-4">
            <div className="relative min-w-[260px] flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search departures by guest name, room #, phone, or booking #..."
                value={checkOutSearch}
                onChange={(e) => setCheckOutSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50/50"
              />
            </div>
            <div className="text-xs font-mono font-bold text-slate-500">
              {filteredCheckOuts.length} Departure(s) listed
            </div>
          </div>

          {/* In-House & Due Out Table with Complete Details */}
          <div className="rounded-3xl bg-white border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-4 bg-slate-50/80 border-b border-slate-200 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700">Active Guest Stays & Departure Folios</span>
              <span className="text-xs text-slate-400">Click "Settle & Checkout" to review guest account</span>
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px] tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="px-5 py-3.5">Room & Category</th>
                    <th className="px-4 py-3.5">Guest & Source</th>
                    <th className="px-4 py-3.5">Stay Dates & Times</th>
                    <th className="px-4 py-3.5">Duration</th>
                    <th className="px-4 py-3.5">Folio Balance</th>
                    <th className="px-4 py-3.5">Departure Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredCheckOuts.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-6 py-12 text-center text-slate-400">
                        <LogOut className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                        <p className="text-xs font-bold text-slate-700">No active departures found in this view</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">When guests check in, they will appear here for checkout and billing settlement.</p>
                      </td>
                    </tr>
                  ) : (
                    filteredCheckOuts.map((b) => {
                      const firstRoom = b.rooms?.[0];
                      const roomNum = firstRoom?.assignment?.room?.number || '—';
                      const roomFloor = firstRoom?.assignment?.room?.floor;
                      const roomTypeName = firstRoom?.assignment?.room?.roomType?.name || 'Standard Category';
                      const checkInStr = b.checkIn ? String(b.checkIn).slice(0, 10) : '—';
                      const checkOutStr = b.checkOut ? String(b.checkOut).slice(0, 10) : '—';
                      const isDueToday = checkOutStr === todayStr;
                      const isOverdue = stayIsOverdue(b, todayStr);
                      const nights = b.nightsCount ?? 1;
                      const isApp = b.channel === 'APP' || b.channel === 'WEB';

                      return (
                        <tr key={b.id} className="hover:bg-slate-50/70 transition-colors">
                          {/* 1. Room & Category */}
                          <td className="px-5 py-4">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-50 text-emerald-900 border border-emerald-200 font-mono font-bold">
                              <DoorOpen className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Room #{roomNum}</span>
                            </span>
                            <span className="text-[11px] text-slate-600 font-medium block mt-1">
                              {roomTypeName} {roomFloor ? `· Floor ${roomFloor}` : ''}
                            </span>
                          </td>

                          {/* 2. Guest & Source */}
                          <td className="px-4 py-4">
                            <span className="font-bold text-slate-900 block">{b.guestName}</span>
                            <span className="text-[10px] font-mono text-slate-400 block">#{b.bookingNumber}</span>
                            <span className="text-[11px] text-slate-500 font-mono block mt-0.5">{b.guestPhone || '—'}</span>

                            {isApp ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.2 rounded-full bg-purple-50 text-purple-700 text-[9px] font-bold mt-1">
                                <Smartphone className="w-2.5 h-2.5" />
                                <span>Mobile App</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.2 rounded-full bg-slate-100 text-slate-700 text-[9px] font-bold mt-1">
                                <Building2 className="w-2.5 h-2.5" />
                                <span>Hotel Walk-In</span>
                              </span>
                            )}
                          </td>

                          {/* 3. Stay Dates & Times */}
                          <td className="px-4 py-4 font-mono text-xs">
                            <div className="flex items-center gap-1 text-slate-800 font-semibold">
                              <span>In: {checkInStr}</span>
                            </div>
                            <div className="flex items-center gap-1 text-slate-800 font-semibold mt-0.5">
                              <span>Out: {checkOutStr}</span>
                            </div>
                            <span className="text-[10px] text-slate-400 block mt-0.5">Time: by 11:00 AM</span>
                          </td>

                          {/* 4. Duration */}
                          <td className="px-4 py-4">
                            <span className="font-bold text-slate-900 font-mono block">{nights} Night(s)</span>
                            <span className="text-[10px] text-slate-500 block">
                              From {checkInStr} to {checkOutStr}
                            </span>
                          </td>

                          {/* 5. Folio Balance */}
                          <td className="px-4 py-4 font-mono">
                            <div className="font-bold text-slate-900">
                              ₹{Number(b.grandTotal || b.roomTotal || 0).toLocaleString('en-IN')}
                            </div>
                            <div className="text-[10px] text-slate-500 mt-0.5">
                              Paid: ₹{Number(b.paidAmount || 0).toLocaleString('en-IN')}
                            </div>
                            <div className="mt-0.5">
                              {Number(b.balanceAmount || 0) > 0 ? (
                                <span className="text-red-600 font-bold text-[11px]">
                                  Due: ₹{Number(b.balanceAmount || 0).toLocaleString('en-IN')}
                                </span>
                              ) : (
                                <span className="text-emerald-700 font-bold text-[10px]">
                                  ✓ Fully Settled
                                </span>
                              )}
                            </div>
                          </td>

                          {/* 6. Departure Status */}
                          <td className="px-4 py-4">
                            {b.status === 'CHECKED_OUT' ? (
                              <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-bold text-[10px]">
                                Checked Out
                              </span>
                            ) : isOverdue ? (
                              <span className="px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 font-bold text-[10px] animate-pulse">
                                ⚠️ Overdue Checkout
                              </span>
                            ) : isDueToday ? (
                              <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 font-bold text-[10px]">
                                Due Today
                              </span>
                            ) : (
                              <span className="px-2.5 py-1 rounded-full bg-blue-100 text-blue-800 font-bold text-[10px]">
                                In-House Stay
                              </span>
                            )}
                          </td>

                          {/* 7. Actions */}
                          <td className="px-5 py-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setSelectedBookingForDetails(b)}
                                title="View Stay Details"
                                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100"
                              >
                                <Eye className="w-4 h-4" />
                              </button>

                              {b.status === 'CHECKED_IN' && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setRoomChangeModalBooking(b);
                                      setTargetNewRoomId('');
                                    }}
                                    title="Transfer Room"
                                    className="p-1.5 rounded-lg text-slate-500 hover:text-purple-600 hover:bg-purple-50"
                                  >
                                    <ArrowLeftRight className="w-4 h-4" />
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => openCheckOutModal(b)}
                                    className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs active:scale-95 transition-all"
                                  >
                                    <ReceiptIndianRupee className="w-3.5 h-3.5" />
                                    <span>Settle & Checkout</span>
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            <div className="md:hidden divide-y divide-slate-100">
              {filteredCheckOuts.length === 0 ? (
                <div className="px-5 py-10 text-center text-slate-500">
                  <LogOut className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                  <p className="text-sm font-bold text-slate-700">No active departures found in this view</p>
                  <p className="mt-1 text-xs">Checked-in stays awaiting departure or settlement will appear here.</p>
                </div>
              ) : (
                filteredCheckOuts.map((b) => {
                  const firstRoom = b.rooms?.[0];
                  const roomNum = firstRoom?.assignment?.room?.number || '—';
                  const roomTypeName = firstRoom?.assignment?.room?.roomType?.name || 'Standard Category';
                  const checkInStr = b.checkIn ? String(b.checkIn).slice(0, 10) : '—';
                  const checkOutStr = b.checkOut ? String(b.checkOut).slice(0, 10) : '—';
                  const balance = Number(b.balanceAmount ?? Math.max(0, Number(b.grandTotal || 0) - Number(b.paidAmount || 0)));
                  const isDueToday = checkOutStr === todayStr;
                  const isOverdue = stayIsOverdue(b, todayStr);
                  return (
                    <article key={b.id} className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="font-bold text-slate-900 truncate">{b.guestName}</h3>
                          <p className="text-[11px] font-mono text-slate-500">#{b.bookingNumber || b.id.slice(0, 8)} · Room #{roomNum}</p>
                          <p className="text-[11px] text-slate-500 truncate">{roomTypeName}</p>
                        </div>
                        <span className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold ${isOverdue ? 'bg-rose-100 text-rose-800' : isDueToday ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                          }`}>
                          {b.status === 'CHECKED_OUT' ? 'Checked Out' : isOverdue ? 'Overdue' : isDueToday ? 'Due Today' : 'In-House'}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="min-w-0">
                          <span className="block text-[10px] font-bold uppercase text-slate-400">Stay</span>
                          <span className="font-semibold text-slate-800">{isHourlyStay(b) ? stayDateLabel(b, 'checkIn', propertyDetails?.timeZone) : checkInStr} → {isHourlyStay(b) ? stayDateLabel(b, 'checkOut', propertyDetails?.timeZone) : checkOutStr}</span>
                        </div>
                        <div className="text-right">
                          <span className="block text-[10px] font-bold uppercase text-slate-400">Balance</span>
                          <span className={`font-black ${balance > 0 ? 'text-rose-700' : 'text-emerald-700'}`}>
                            ₹{balance.toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2 pt-1">
                        <button type="button" onClick={() => setSelectedBookingForDetails(b)} className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-bold text-slate-700">
                          Details
                        </button>
                        {b.status === 'CHECKED_IN' && (
                          <>
                            <button
                              type="button"
                              onClick={() => { setRoomChangeModalBooking(b); setTargetNewRoomId(''); }}
                              className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-bold text-slate-700"
                            >
                              Transfer room
                            </button>
                            <button
                              type="button"
                              onClick={() => openCheckOutModal(b)}
                              className="px-3 py-2 rounded-lg bg-amber-600 text-white text-xs font-bold"
                            >
                              Settle &amp; Checkout
                            </button>
                          </>
                        )}
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* ── 3.5 ROOM ALLOCATION (CLEAN UNIFIED DYNAMIC THEME UI) ─────── */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {activeTab === 'allocation' && (
        <div className="space-y-4">
          <RoomAllocationBoard
            rooms={rooms} bookings={bookings} roomTypes={roomTypes} property={activeProperty}
            selectedBookingId={allocationTargetBookingId} onSelectBooking={setAllocationTargetBookingId}
            onDetails={setSelectedBookingForDetails}
            onNewBooking={() => { setBookingForm(previous => ({ ...previous, roomTypeId: roomTypes[0]?.id || '', roomId: '' })); setShowBookingModal(true); }}
            onRefresh={() => loadFrontDeskData(selectedPropertyId, true)} refreshing={refreshing || loading}
            onSave={async (booking, assignments, reason) => {
              try {
                await hotelApi.assignRooms(booking.id, assignments, reason);
                showNotice(`Room allocation saved for ${booking.guestName}.`);
                await loadFrontDeskData(selectedPropertyId, true);
              } catch (error) { throw new Error(safeErrorMessage(error, 'Unable to save room allocation.')); }
            }}
          />

          {/* 9. Room Allocation & Transfer Audit History Table */}
          <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] shadow-[0_4px_18px_rgba(74,35,15,0.04)] space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F2E6DA] pb-3">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-[#C25216]" />
                <h3 className="text-sm font-extrabold text-[#3B1A0B]">
                  Room Allocation & Transfer Audit History
                </h3>
              </div>
              <span className="text-xs text-[#6F5444]">Live audit log from database operations</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF6F0] text-[#6F5444] font-bold border-y border-[#EFE2D3] uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-2.5 px-4">Date & Time</th>
                    <th className="py-2.5 px-4">Booking Reference</th>
                    <th className="py-2.5 px-4">Guest Name</th>
                    <th className="py-2.5 px-4">Allocated Room</th>
                    <th className="py-2.5 px-4">Action Event</th>
                    <th className="py-2.5 px-4">Audit Reason / Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2E6DA]">
                  {roomAllocationAuditHistory.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-[#6F5444]">
                        No room allocation or transfer history recorded yet. Assignments appear here live.
                      </td>
                    </tr>
                  ) : (
                    roomAllocationAuditHistory.map((item, idx) => {
                      const isTransfer =
                        (item.reason || '').toLowerCase().includes('changed') ||
                        (item.reason || '').toLowerCase().includes('transfer');

                      const rawReason = item.reason || '';
                      const match = rawReason.match(
                        /(?:room|to room|allocated:?\s*room?)\s*#?\s*([0-9A-Za-z_-]+)/i
                      );
                      let allocatedRoomNum = match ? match[1] : null;

                      if (!allocatedRoomNum) {
                        const bRoom = item.booking?.rooms?.find((r) => r.assignment?.room?.number);
                        allocatedRoomNum = bRoom?.assignment?.room?.number || null;
                      }

                      if (!allocatedRoomNum && item.bookingId) {
                        const matchedBooking = bookings.find((b) => b.id === item.bookingId);
                        const assignedRoomId = matchedBooking?.rooms?.find((r) => r.assignment?.roomId)
                          ?.assignment?.roomId;
                        if (assignedRoomId) {
                          const matchedRoom = rooms.find((r) => r.id === assignedRoomId);
                          allocatedRoomNum = matchedRoom?.number || null;
                        }
                      }

                      return (
                        <tr key={item.id || idx} className="hover:bg-[#FAF6F0]/80 transition-colors">
                          <td className="py-2.5 px-4 text-[#6F5444] text-[11px]">
                            {item.createdAt
                              ? new Date(item.createdAt).toLocaleString('en-IN', {
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })
                              : 'Recent'}
                          </td>
                          <td className="py-2.5 px-4 font-bold text-[#3B1A0B]">
                            #{item.booking?.bookingNumber || item.bookingId?.slice(0, 8) || 'HTL-RES'}
                          </td>
                          <td className="py-2.5 px-4 font-bold text-[#2B1409]">
                            {item.booking?.guestName || 'Hotel Guest'}
                          </td>
                          <td className="py-2.5 px-4">
                            {allocatedRoomNum ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#FAF3EB] text-[#3B1A0B] border border-[#E8D5C4] font-extrabold text-xs">
                                <DoorOpen className="w-3.5 h-3.5 text-[#C25216]" />
                                <span>Room #{allocatedRoomNum}</span>
                              </span>
                            ) : (
                              <span className="text-[#8C6D5B] text-[11px]">—</span>
                            )}
                          </td>
                          <td className="py-2.5 px-4">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10px] font-bold ${isTransfer
                                  ? 'bg-[#F3E8FF] text-[#6D28D9] border border-[#D8CAFF]'
                                  : 'bg-[#ECFDF5] text-[#15803D] border border-[#BDE7CE]'
                                }`}
                            >
                              {isTransfer ? (
                                <ArrowLeftRight className="w-3 h-3" />
                              ) : (
                                <DoorOpen className="w-3 h-3" />
                              )}
                              <span>{isTransfer ? 'ROOM TRANSFER' : 'ROOM ALLOCATION'}</span>
                            </span>
                          </td>
                          <td className="py-2.5 px-4 text-[#6F5444] font-medium break-words max-w-sm">
                            {item.reason || 'Physical room assigned at front desk'}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            <div className="md:hidden divide-y divide-slate-100">
              {filteredCheckOuts.length === 0 ? (
                <div className="px-5 py-10 text-center text-slate-500">
                  <LogOut className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                  <p className="text-sm font-bold text-slate-700">No active departures found in this view</p>
                  <p className="mt-1 text-xs">Checked-in stays awaiting departure or settlement will appear here.</p>
                </div>
              ) : (
                filteredCheckOuts.map((b) => {
                  const firstRoom = b.rooms?.[0];
                  const roomNum = firstRoom?.assignment?.room?.number || '—';
                  const roomTypeName = firstRoom?.assignment?.room?.roomType?.name || 'Standard Category';
                  const checkInStr = b.checkIn ? String(b.checkIn).slice(0, 10) : '—';
                  const checkOutStr = b.checkOut ? String(b.checkOut).slice(0, 10) : '—';
                  const balance = Number(b.balanceAmount ?? Math.max(0, Number(b.grandTotal || 0) - Number(b.paidAmount || 0)));
                  const isDueToday = checkOutStr === todayStr;
                  const isOverdue = stayIsOverdue(b, todayStr);
                  return (
                    <article key={b.id} className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="font-bold text-slate-900 truncate">{b.guestName}</h3>
                          <p className="text-[11px] font-mono text-slate-500">#{b.bookingNumber || b.id.slice(0, 8)} · Room #{roomNum}</p>
                          <p className="text-[11px] text-slate-500 truncate">{roomTypeName}</p>
                        </div>
                        <span className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold ${isOverdue ? 'bg-rose-100 text-rose-800' : isDueToday ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                          }`}>
                          {b.status === 'CHECKED_OUT' ? 'Checked Out' : isOverdue ? 'Overdue' : isDueToday ? 'Due Today' : 'In-House'}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="min-w-0">
                          <span className="block text-[10px] font-bold uppercase text-slate-400">Stay</span>
                          <span className="font-semibold text-slate-800">{isHourlyStay(b) ? stayDateLabel(b, 'checkIn', propertyDetails?.timeZone) : checkInStr} → {isHourlyStay(b) ? stayDateLabel(b, 'checkOut', propertyDetails?.timeZone) : checkOutStr}</span>
                        </div>
                        <div className="text-right">
                          <span className="block text-[10px] font-bold uppercase text-slate-400">Balance</span>
                          <span className={`font-black ${balance > 0 ? 'text-rose-700' : 'text-emerald-700'}`}>
                            ₹{balance.toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2 pt-1">
                        <button type="button" onClick={() => setSelectedBookingForDetails(b)} className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-bold text-slate-700">
                          Details
                        </button>
                        {b.status === 'CHECKED_IN' && (
                          <>
                            <button
                              type="button"
                              onClick={() => { setRoomChangeModalBooking(b); setTargetNewRoomId(''); }}
                              className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-bold text-slate-700"
                            >
                              Transfer room
                            </button>
                            <button
                              type="button"
                              onClick={() => openCheckOutModal(b)}
                              className="px-3 py-2 rounded-lg bg-amber-600 text-white text-xs font-bold"
                            >
                              Settle &amp; Checkout
                            </button>
                          </>
                        )}
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* ── 3.6 BOOKING CALENDAR (TAPE CHART / GANTT) ────────────────── */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {activeTab === 'calendar' && (
        <div className="space-y-6">
          <div className="p-4 rounded-3xl bg-white border border-slate-200 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <CalendarDays className="w-4 h-4 text-emerald-600" />
                <span>
                  {calendarViewMode === 'year'
                    ? `${calendarYear} Yearly Room Reservation Calendar`
                    : calendarViewMode === 'month'
                      ? `${new Date(calendarYear, calendarMonth, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })} Reservation Calendar`
                      : '14-Day Room Reservation Timeline'}
                </span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">Visual monthly, yearly, and daily occupancy schedule across hotel inventory.</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl bg-slate-100 p-1">
                {[
                  ['month', 'Month'],
                  ['year', 'Year'],
                  ['14days', '14 Days'],
                ].map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setCalendarViewMode(mode)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                      calendarViewMode === mode
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {calendarViewMode === 'month' && (
                <select
                  aria-label="Select month"
                  value={calendarMonth}
                  onChange={(e) => setCalendarMonth(Number(e.target.value))}
                  className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold"
                >
                  {Array.from({ length: 12 }, (_, idx) => (
                    <option key={idx} value={idx}>
                      {new Date(2026, idx, 1).toLocaleDateString('en-US', { month: 'long' })}
                    </option>
                  ))}
                </select>
              )}

              {calendarViewMode !== '14days' && (
                <select
                  aria-label="Select year"
                  value={calendarYear}
                  onChange={(e) => setCalendarYear(Number(e.target.value))}
                  className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold"
                >
                  {Array.from({ length: 5 }, (_, idx) => new Date().getFullYear() - 1 + idx).map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
              )}

              <button
                type="button"
                onClick={() => {
                  if (calendarViewMode === '14days') {
                    setCalendarDaysOffset((prev) => prev - 7);
                  } else if (calendarViewMode === 'year') {
                    setCalendarYear((prev) => prev - 1);
                  } else if (calendarMonth === 0) {
                    setCalendarMonth(11);
                    setCalendarYear((prev) => prev - 1);
                  } else {
                    setCalendarMonth((prev) => prev - 1);
                  }
                }}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>{calendarViewMode === '14days' ? 'Prev Week' : calendarViewMode === 'year' ? 'Prev Year' : 'Prev Month'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  setCalendarDaysOffset(0);
                  setCalendarYear(now.getFullYear());
                  setCalendarMonth(now.getMonth());
                }}
                className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => {
                  if (calendarViewMode === '14days') {
                    setCalendarDaysOffset((prev) => prev + 7);
                  } else if (calendarViewMode === 'year') {
                    setCalendarYear((prev) => prev + 1);
                  } else if (calendarMonth === 11) {
                    setCalendarMonth(0);
                    setCalendarYear((prev) => prev + 1);
                  } else {
                    setCalendarMonth((prev) => prev + 1);
                  }
                }}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1"
              >
                <span>{calendarViewMode === '14days' ? 'Next Week' : calendarViewMode === 'year' ? 'Next Year' : 'Next Month'}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {calendarHourlyBookings.length > 0 && (
            <section aria-label="Hourly reservations" className="rounded-xl border bg-background p-4 text-foreground">
              <h3 className="mb-2 text-sm font-bold">Hourly reservations</h3>
              <div className="max-h-56 divide-y overflow-auto">
                {calendarHourlyBookings.map(booking => <div key={booking.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs">
                    <span className="font-semibold">{booking.guestName} · {booking.rooms?.map(room => room.assignment?.room?.number).filter(Boolean).join(', ') || 'Unassigned'}</span>
                    <span>{stayDateLabel(booking, 'checkIn', propertyDetails?.timeZone)} → {stayDateLabel(booking, 'checkOut', propertyDetails?.timeZone)}</span>
                  </div>)}
              </div>
            </section>
          )}
          {/* Unassigned Reservations Banner for 3.6 Calendar */}
          {unallocatedBookings.length > 0 && (
            <div className="p-4 rounded-3xl bg-amber-50 border border-amber-200 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  <h3 className="text-xs font-black uppercase tracking-wider text-amber-900">
                    Unassigned Reservations Waiting for Room Allocation {countSuffix(unallocatedBookings.length)}
                  </h3>
                </div>
                <span className="text-[11px] text-amber-700 font-medium">Assign a physical room so bookings appear on the timeline</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {unallocatedBookings.map((ub) => (
                  <div key={ub.id} className="p-3 rounded-2xl bg-white border border-amber-200 flex items-center justify-between gap-3 shadow-2xs">
                    <div className="min-w-0">
                      <span className="text-xs font-black text-slate-900 block truncate">{ub.guestName}</span>
                      <span className="text-[10px] font-mono text-slate-500 block">
                        {ub.rooms?.[0]?.roomType?.name || 'Standard'} · {String(ub.checkIn).slice(0, 10)} to {String(ub.checkOut).slice(0, 10)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setAllocationTargetBookingId(ub.id);
                        setAllocationBookingFilterType('UNALLOCATED');
                        setActiveTab('allocation');
                      }}
                      className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shrink-0 shadow-xs active:scale-95 transition-all flex items-center gap-1"
                    >
                      <DoorOpen className="w-3.5 h-3.5" />
                      <span>Assign Room</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Gantt Timeline Grid */}
          <div className="rounded-3xl bg-white border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th className="p-3 w-44 min-w-[176px] font-bold uppercase text-[10px] tracking-wider border-r border-slate-200 sticky left-0 bg-slate-50 z-10">
                      Room / Type
                    </th>
                    {calendarViewMode === 'year'
                      ? calendarYearMonths.map((ym) => (
                          <th
                            key={ym.monthIndex}
                            onClick={() => {
                              setCalendarMonth(ym.monthIndex);
                              setCalendarViewMode('month');
                            }}
                            title={`Open ${ym.label} ${calendarYear}`}
                            className={`p-2.5 text-center min-w-[92px] border-r border-slate-200 last:border-r-0 cursor-pointer hover:bg-slate-100 ${
                              ym.isCurrent ? 'bg-emerald-100/70 text-emerald-950 font-black' : 'font-semibold text-slate-600'
                            }`}
                          >
                            <span className="text-[10px] uppercase block">{calendarYear}</span>
                            <span className="text-xs font-bold">{ym.label}</span>
                          </th>
                        ))
                      : calendarDates.map((cd) => (
                          <th
                            key={cd.date}
                            className={`p-2.5 text-center min-w-[85px] border-r border-slate-200 last:border-r-0 ${cd.isToday ? 'bg-emerald-100/70 text-emerald-950 font-black' : 'font-semibold text-slate-600'
                              }`}
                          >
                            <span className="text-[10px] uppercase block">{cd.dayName}</span>
                            <span className="text-xs font-bold">{cd.dayNum}</span>
                          </th>
                        ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono">
                  {rooms.length === 0 ? (
                    <tr>
                      <td colSpan={(calendarViewMode === 'year' ? 12 : calendarDates.length) + 1} className="p-8 text-center text-slate-400">
                        No rooms configured to display in calendar timeline.
                      </td>
                    </tr>
                  ) : (
                    rooms.map((room) => {
                      return (
                        <tr key={room.id} className="hover:bg-slate-50/50">
                          <td className="p-3 border-r border-slate-200 font-sans sticky left-0 bg-white z-10 shadow-[1px_0_0_0_#e2e8f0]">
                            <span className="font-bold text-slate-900 block font-mono">Room #{room.number}</span>
                            <span className="text-[10px] text-slate-400 truncate block">
                              {room.roomType?.name || 'Standard'}
                            </span>
                          </td>

                          {calendarViewMode === 'year'
                            ? calendarYearMonths.map((ym) => {
                                const monthBookings = bookings.filter((b) => {
                                  if (b.status === 'CANCELLED') return false;
                                  const hasRoom = b.rooms?.some((br) => br.assignment?.roomId === room.id);
                                  if (!hasRoom) return false;
                                  const cIn = b.checkIn ? String(b.checkIn).slice(0, 10) : '';
                                  const cOut = b.checkOut ? String(b.checkOut).slice(0, 10) : '';
                                  return cIn <= ym.end && cOut > ym.start;
                                });
                                return (
                                  <td
                                    key={ym.monthIndex}
                                    className={`p-1 text-center border-r border-slate-100 last:border-r-0 h-14 ${
                                      ym.isCurrent ? 'bg-emerald-50/20' : ''
                                    }`}
                                  >
                                    {monthBookings.length > 0 ? (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setCalendarMonth(ym.monthIndex);
                                          setCalendarViewMode('month');
                                        }}
                                        title={`${monthBookings.length} booking(s) in ${ym.label} ${calendarYear}`}
                                        className="w-full h-11 rounded-lg px-1.5 py-1 text-[10px] font-sans font-bold flex flex-col justify-center items-center leading-tight bg-emerald-700 text-white shadow-2xs hover:opacity-90 active:scale-95 transition-all"
                                      >
                                        <span>{monthBookings.length} Booking{monthBookings.length > 1 ? 's' : ''}</span>
                                        <span className="text-[9px] opacity-80 truncate max-w-full">
                                          {monthBookings[0].guestName}
                                        </span>
                                      </button>
                                    ) : room.status === 'OUT_OF_ORDER' ? (
                                      <div className="w-full h-11 rounded-lg bg-rose-100/60 text-rose-700 text-[10px] font-sans font-bold flex items-center justify-center">
                                        OOO
                                      </div>
                                    ) : (
                                      <div className="w-full h-full" />
                                    )}
                                  </td>
                                );
                              })
                            : calendarDates.map((cd) => {
                            // Find if any booking assignment overlaps this date
                            const matchedBooking = bookings.find((b) => {
                              const hasRoom = b.rooms?.some((br) => br.assignment?.roomId === room.id);
                              if (!hasRoom) return false;
                              const cIn = b.checkIn ? String(b.checkIn).slice(0, 10) : '';
                              const cOut = b.checkOut ? String(b.checkOut).slice(0, 10) : '';
                              return cd.date >= cIn && cd.date < cOut;
                            });

                            return (
                              <td
                                key={cd.date}
                                className={`p-1 text-center border-r border-slate-100 last:border-r-0 h-14 ${cd.isToday ? 'bg-emerald-50/20' : ''
                                  }`}
                              >
                                {matchedBooking ? (
                                  <div
                                    role="button"
                                    tabIndex={0}
                                    onClick={() => setSelectedBookingForDetails(matchedBooking)}
                                    title={`${matchedBooking.guestName} (${matchedBooking.bookingNumber}) - Click to view folio & details`}
                                    className={`w-full h-11 rounded-lg px-1.5 py-1 text-[10px] font-sans font-bold flex flex-col justify-center leading-tight truncate shadow-2xs cursor-pointer hover:opacity-90 active:scale-95 transition-all ${matchedBooking.status === 'CHECKED_IN'
                                        ? 'bg-emerald-700 text-white'
                                        : matchedBooking.status === 'CONFIRMED'
                                          ? 'bg-blue-600 text-white'
                                          : 'bg-slate-300 text-slate-800'
                                      }`}
                                  >
                                    <span className="truncate">{matchedBooking.guestName}</span>
                                    <span className="text-[9px] opacity-80 font-mono">#{matchedBooking.bookingNumber?.slice(-4)}</span>
                                  </div>
                                ) : room.status === 'OUT_OF_ORDER' ? (
                                  <div className="w-full h-11 rounded-lg bg-rose-100/60 text-rose-700 text-[10px] font-sans font-bold flex items-center justify-center">
                                    OOO
                                  </div>
                                ) : (
                                  <div className="w-full h-full" />
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            <div className="md:hidden divide-y divide-slate-100">
              {filteredCheckOuts.length === 0 ? (
                <div className="px-5 py-10 text-center text-slate-500">
                  <LogOut className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                  <p className="text-sm font-bold text-slate-700">No active departures found in this view</p>
                  <p className="mt-1 text-xs">Checked-in stays awaiting departure or settlement will appear here.</p>
                </div>
              ) : (
                filteredCheckOuts.map((b) => {
                  const firstRoom = b.rooms?.[0];
                  const roomNum = firstRoom?.assignment?.room?.number || '—';
                  const roomTypeName = firstRoom?.assignment?.room?.roomType?.name || 'Standard Category';
                  const checkInStr = b.checkIn ? String(b.checkIn).slice(0, 10) : '—';
                  const checkOutStr = b.checkOut ? String(b.checkOut).slice(0, 10) : '—';
                  const balance = Number(b.balanceAmount ?? Math.max(0, Number(b.grandTotal || 0) - Number(b.paidAmount || 0)));
                  const isDueToday = checkOutStr === todayStr;
                  const isOverdue = stayIsOverdue(b, todayStr);
                  return (
                    <article key={b.id} className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="font-bold text-slate-900 truncate">{b.guestName}</h3>
                          <p className="text-[11px] font-mono text-slate-500">#{b.bookingNumber || b.id.slice(0, 8)} · Room #{roomNum}</p>
                          <p className="text-[11px] text-slate-500 truncate">{roomTypeName}</p>
                        </div>
                        <span className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold ${isOverdue ? 'bg-rose-100 text-rose-800' : isDueToday ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                          }`}>
                          {b.status === 'CHECKED_OUT' ? 'Checked Out' : isOverdue ? 'Overdue' : isDueToday ? 'Due Today' : 'In-House'}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="min-w-0">
                          <span className="block text-[10px] font-bold uppercase text-slate-400">Stay</span>
                          <span className="font-semibold text-slate-800">{isHourlyStay(b) ? stayDateLabel(b, 'checkIn', propertyDetails?.timeZone) : checkInStr} → {isHourlyStay(b) ? stayDateLabel(b, 'checkOut', propertyDetails?.timeZone) : checkOutStr}</span>
                        </div>
                        <div className="text-right">
                          <span className="block text-[10px] font-bold uppercase text-slate-400">Balance</span>
                          <span className={`font-black ${balance > 0 ? 'text-rose-700' : 'text-emerald-700'}`}>
                            ₹{balance.toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2 pt-1">
                        <button type="button" onClick={() => setSelectedBookingForDetails(b)} className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-bold text-slate-700">
                          Details
                        </button>
                        {b.status === 'CHECKED_IN' && (
                          <>
                            <button
                              type="button"
                              onClick={() => { setRoomChangeModalBooking(b); setTargetNewRoomId(''); }}
                              className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-bold text-slate-700"
                            >
                              Transfer room
                            </button>
                            <button
                              type="button"
                              onClick={() => openCheckOutModal(b)}
                              className="px-3 py-2 rounded-lg bg-amber-600 text-white text-xs font-bold"
                            >
                              Settle &amp; Checkout
                            </button>
                          </>
                        )}
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* ── 3.7 GUEST MANAGEMENT ─────────────────────────────────────── */}
      {/* ═══════════════════════════════════════════════════════════════ */}


      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* ── 3.8 GUEST VERIFICATION & POLICE REGISTER ─────────────────── */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {activeTab === 'police-register' && (
        <div className="space-y-6">
          <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                <span>Guest Verification & Official Police Register</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Official guest register meeting local administrative compliance regulations. Includes Aadhaar/Passport proof records, foreign national C-Form tracking, and arrival timestamps.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  window.print();
                }}
                className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1.5 transition-all"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Register</span>
              </button>
            </div>
          </div>

          {/* Search bar */}
          <div className="p-4 rounded-3xl bg-white border border-slate-200 shadow-xs flex items-center justify-between gap-4">
            <div className="relative min-w-[260px] flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search register by guest name, phone, or room #..."
                value={policeSearch}
                onChange={(e) => setPoliceSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50/50"
              />
            </div>
            <span className="text-xs font-bold text-slate-500">
              Total Recorded: <span className="font-mono text-slate-900">{policeRegisterRows.length}</span>
            </span>
          </div>

          {/* Police Register Table */}
          <div className="rounded-3xl bg-white border border-slate-200 shadow-xs overflow-hidden">
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px] tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3.5 text-center w-12">S.No</th>
                    <th className="px-4 py-3.5">Guest Name & ID Proof</th>
                    <th className="px-4 py-3.5">Room</th>
                    <th className="px-4 py-3.5">Arrival Date</th>
                    <th className="px-4 py-3.5">Departure Date</th>
                    <th className="px-4 py-3.5">Nationality</th>
                    <th className="px-4 py-3.5">Verification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono">
                  {policeRegisterRows.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-6 py-12 text-center text-slate-400 font-sans">
                        <ShieldCheck className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                        <p className="text-xs font-bold text-slate-700">No police register records yet</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">Guest identity and arrival records will log here as check-ins occur.</p>
                      </td>
                    </tr>
                  ) : (
                    policeRegisterRows.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-4 py-3.5 text-center font-bold text-slate-400">{row.sno}</td>
                        <td className="px-4 py-3.5 font-sans">
                          <span className="font-bold text-slate-900 block">{row.guestName}</span>
                          <span className="text-[10px] text-slate-500 flex items-center gap-1 mt-0.5 font-mono">
                            <span>{row.idType}:</span>
                            <span className="font-semibold text-slate-700">{row.idNumber}</span>
                          </span>
                        </td>
                        <td className="px-4 py-3.5 font-bold text-slate-900">
                          {row.roomNumber !== '—' ? `Room #${row.roomNumber}` : '—'}
                        </td>
                        <td className="px-4 py-3.5 text-slate-700">{row.checkIn}</td>
                        <td className="px-4 py-3.5 text-slate-700">{row.checkOut}</td>
                        <td className="px-4 py-3.5 font-sans">
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold text-[10px]">
                            {row.nationality}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 font-sans">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            <span>{row.status}</span>
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div className="md:hidden divide-y divide-slate-100">
              {filteredCheckOuts.length === 0 ? (
                <div className="px-5 py-10 text-center text-slate-500">
                  <LogOut className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                  <p className="text-sm font-bold text-slate-700">No active departures found in this view</p>
                  <p className="mt-1 text-xs">Checked-in stays awaiting departure or settlement will appear here.</p>
                </div>
              ) : (
                filteredCheckOuts.map((b) => {
                  const firstRoom = b.rooms?.[0];
                  const roomNum = firstRoom?.assignment?.room?.number || '—';
                  const roomTypeName = firstRoom?.assignment?.room?.roomType?.name || 'Standard Category';
                  const checkInStr = b.checkIn ? String(b.checkIn).slice(0, 10) : '—';
                  const checkOutStr = b.checkOut ? String(b.checkOut).slice(0, 10) : '—';
                  const balance = Number(b.balanceAmount ?? Math.max(0, Number(b.grandTotal || 0) - Number(b.paidAmount || 0)));
                  const isDueToday = checkOutStr === todayStr;
                  const isOverdue = stayIsOverdue(b, todayStr);
                  return (
                    <article key={b.id} className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="font-bold text-slate-900 truncate">{b.guestName}</h3>
                          <p className="text-[11px] font-mono text-slate-500">#{b.bookingNumber || b.id.slice(0, 8)} · Room #{roomNum}</p>
                          <p className="text-[11px] text-slate-500 truncate">{roomTypeName}</p>
                        </div>
                        <span className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold ${isOverdue ? 'bg-rose-100 text-rose-800' : isDueToday ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                          }`}>
                          {b.status === 'CHECKED_OUT' ? 'Checked Out' : isOverdue ? 'Overdue' : isDueToday ? 'Due Today' : 'In-House'}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="min-w-0">
                          <span className="block text-[10px] font-bold uppercase text-slate-400">Stay</span>
                          <span className="font-semibold text-slate-800">{isHourlyStay(b) ? stayDateLabel(b, 'checkIn', propertyDetails?.timeZone) : checkInStr} → {isHourlyStay(b) ? stayDateLabel(b, 'checkOut', propertyDetails?.timeZone) : checkOutStr}</span>
                        </div>
                        <div className="text-right">
                          <span className="block text-[10px] font-bold uppercase text-slate-400">Balance</span>
                          <span className={`font-black ${balance > 0 ? 'text-rose-700' : 'text-emerald-700'}`}>
                            ₹{balance.toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2 pt-1">
                        <button type="button" onClick={() => setSelectedBookingForDetails(b)} className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-bold text-slate-700">
                          Details
                        </button>
                        {b.status === 'CHECKED_IN' && (
                          <>
                            <button
                              type="button"
                              onClick={() => { setRoomChangeModalBooking(b); setTargetNewRoomId(''); }}
                              className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-bold text-slate-700"
                            >
                              Transfer room
                            </button>
                            <button
                              type="button"
                              onClick={() => openCheckOutModal(b)}
                              className="px-3 py-2 rounded-lg bg-amber-600 text-white text-xs font-bold"
                            >
                              Settle &amp; Checkout
                            </button>
                          </>
                        )}
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── SUBSECTION 2.9: REVENUE DASHBOARD ── */}
      {activeTab === 'revenue-dashboard' && (
        <PricingRevenueSuitePage showHeader={false} unifiedRevenue limitedToWeek propertyIdOverride={selectedPropertyId} defaultTab="dashboard" activeTabOverride="dashboard" onTabChange={() => document.getElementById('hotel-revenue-reports')?.scrollIntoView({ behavior: 'smooth' })} />
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* ── MODAL 1: CREATE BOOKING / WALK-IN ────────────────────────── */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {showBookingModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-5 animate-in fade-in zoom-in-95 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-black text-slate-900">
                  {bookingForm.autoCheckIn ? 'New Walk-in Check-in' : 'Create New Reservation'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">Enter guest arrival information & room specifications.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowBookingModal(false)}
                className="text-slate-400 hover:text-slate-700 p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateBooking} className="space-y-4">
              {/* Channel & Instant Checkin Toggles */}
              <label className="block text-xs font-bold text-slate-700">
                Stay type
                <select className="mt-1 w-full rounded-xl border px-3 py-2" value={bookingForm.stayMode || 'NIGHTLY'} onChange={e => {
                  const stayMode = e.target.value;
                  setHourlySlots(null);
                  setHourlyQuoteResult(null);
                  bookingIdempotencyKey.current = null;
                  setBookingForm(prev => ({
                    ...prev, stayMode, checkInTime: '', roomId: '', advanceAmount: '0',
                    ...(stayMode === 'HOURLY' ? {
                      checkIn: prev.checkIn < hotelToday ? hotelToday : prev.checkIn,
                      autoCheckIn: false,
                      identityVerified: false,
                    } : {}),
                  }));
                }}>
                  <option value="NIGHTLY">Overnight</option>
                  <option value="HOURLY">Hourly / Day-use</option>
                </select>
              </label>

              <div className="p-3 rounded-2xl bg-emerald-50/50 border border-emerald-200 space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="autoCheckIn"
                      checked={bookingForm.autoCheckIn}
                      disabled={hourlyBooking && !canCheckInHourly && !bookingForm.autoCheckIn}
                      onChange={(e) => setBookingForm({ ...bookingForm, autoCheckIn: e.target.checked, ...(e.target.checked ? {} : { identityVerified: false }), ...(hourlyBooking ? { roomId: '' } : {}) })}
                      className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                    />
                    <label htmlFor="autoCheckIn" className="text-xs font-bold text-emerald-950 cursor-pointer">
                      Instant Check-in (Guest is at desk now)
                    </label>
                  </div>
                  <select
                    value={bookingForm.channel}
                    onChange={(e) => setBookingForm({ ...bookingForm, channel: e.target.value })}
                    className="text-xs font-bold bg-white border border-emerald-200 rounded-lg px-2.5 py-1 text-emerald-900"
                  >
                    <option value="WALK_IN">Direct Desk / Walk-In</option>
                    <option value="PHONE">Phone Reservation</option>
                    <option value="CHANNEL_MANAGER">Online / Channel Manager</option>
                  </select>
                </div>
                {hourlyBooking && !canCheckInHourly && (
                  <p className="text-xs text-slate-600">Instant check-in requires a started slot and a room ready for guests.</p>
                )}
                {bookingForm.autoCheckIn && (
                  <label className="flex items-center gap-2 pt-2 border-t border-emerald-200/70 text-xs font-bold text-emerald-950 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(bookingForm.identityVerified)}
                      onChange={(e) => setBookingForm({ ...bookingForm, identityVerified: e.target.checked })}
                      className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                    />
                    <span>Guest Government Photo ID / KYC verified in person *</span>
                  </label>
                )}
              </div>

              {/* Guest Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">Guest Full Name *</label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    placeholder="e.g. Ramesh Chandra (letters only)"
                    value={bookingForm.guestName}
                    onChange={(e) => setBookingForm({ ...bookingForm, guestName: sanitizePersonNameInput(e.target.value, 80) })}
                    className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2.5 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">Mobile Number *</label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={11}
                    required
                    placeholder="10 or 11-digit phone number"
                    value={bookingForm.guestPhone}
                    onChange={(e) => setBookingForm({ ...bookingForm, guestPhone: sanitizeBasicPhoneInput(e.target.value, 11) })}
                    className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2.5 focus:ring-2 focus:ring-emerald-500 focus:outline-none font-mono"
                  />
                </div>
              </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">Room Category *</label>
                  <select
                    value={bookingForm.roomTypeId}
                    onChange={(e) => {
                      const newTypeId = e.target.value;
                      if (hourlyBooking) {
                        setBookingForm(prev => ({
                          ...prev, roomTypeId: newTypeId, checkInTime: '', roomId: '',
                          advanceAmount: '0', autoCheckIn: false, identityVerified: false,
                        }));
                        return;
                      }
                      const selectedRt = roomTypes.find((rt) => rt.id === newTypeId) || roomTypes[0];
                      const cIn = bookingForm.checkIn ? new Date(bookingForm.checkIn) : new Date();
                      const cOut = bookingForm.checkOut ? new Date(bookingForm.checkOut) : new Date();
                      const diffTime = Math.max(86400000, cOut.getTime() - cIn.getTime());
                      const nights = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
                      const nightlyRate = Number(selectedRt?.basePrice ?? 0);
                      const newTotal = nights * nightlyRate;

                      // Auto-select matching assignable room of this category if available
                      const matchingRoom = rooms.find(
                        (r) =>
                          r.roomTypeId === newTypeId &&
                          evaluateRoomAvailability(r, {
                            checkIn: bookingForm.checkIn,
                            checkOut: bookingForm.checkOut,
                            allowDirtyFuture: !bookingForm.autoCheckIn
                          }).assignable
                      );

                      setBookingForm((prev) => ({
                        ...prev,
                        roomTypeId: newTypeId,
                        roomId: matchingRoom?.id || '',
                        totalAmount: String(newTotal)
                      }));
                    }}
                    className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2.5 bg-white cursor-pointer font-bold text-slate-800"
                  >
                    <option value="">Select Room Type</option>
                    {roomTypes.map((rt) => (
                      <option key={rt.id} value={rt.id}>
                        {rt.name}{!hourlyBooking && ' (₹' + Number(rt.basePrice ?? 0) + '/night)'}
                      </option>
                    ))}
                  </select>
                </div>

              {/* Stay Dates */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">Check-in Date *</label>
                  <input
                    type="date"
                    required
                    min={hourlyBooking ? hotelToday : undefined}
                    value={bookingForm.checkIn}
                    onChange={(e) => {
                      const newCheckIn = e.target.value;
                      if (hourlyBooking) {
                        setBookingForm(prev => ({
                          ...prev, checkIn: newCheckIn, checkInTime: '', roomId: '',
                          advanceAmount: '0', autoCheckIn: false, identityVerified: false,
                        }));
                        return;
                      }
                      const cOut = bookingForm.checkOut ? new Date(bookingForm.checkOut) : new Date();
                      const cIn = new Date(newCheckIn);
                      const diffTime = Math.max(86400000, cOut.getTime() - cIn.getTime());
                      const nights = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
                      const selectedRt = roomTypes.find((rt) => rt.id === bookingForm.roomTypeId) || roomTypes[0];
                      const nightlyRate = Number(selectedRt?.basePrice ?? 0);
                      const newTotal = nights * nightlyRate;
                      setBookingForm((prev) => ({
                        ...prev,
                        checkIn: newCheckIn,
                        totalAmount: String(newTotal)
                      }));
                    }}
                    className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 font-mono"
                  />
                </div>
                {hourlyBooking ? (
                  <label className="text-[11px] font-bold text-slate-600">
                    Check-in time
                    <select required disabled={!timeSlots.length} value={bookingForm.checkInTime || ''} className="mt-1 w-full rounded-xl border px-3 py-2 text-xs" onChange={e => {
                      bookingIdempotencyKey.current = null;
                      setBookingForm(prev => ({ ...prev, checkInTime: e.target.value, roomId: '', advanceAmount: '0', autoCheckIn: false, identityVerified: false }));
                    }}>
                      <option value="">{!bookingForm.checkIn ? 'Choose a check-in date' : timeSlots.length ? 'Select a time' : hourlyLoading ? 'Loading available times…' : hourlyError ? 'Times unavailable' : 'No available times'}</option>
                      {timeSlots.map(slot => <option key={slot.checkInTime} value={slot.checkInTime}>{slot.checkInTime} · {slot.count} available</option>)}
                    </select>
                    {hourlyQuote && <span className="mt-1 block">Checkout {formatHourlyTime(hourlyQuote.hourlySchedule?.endsAt, hourlyQuote.timeZone)}</span>}
                  </label>
                ) : <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">Check-out Date *</label>
                  <input
                    type="date"
                    required
                    value={bookingForm.checkOut}
                    onChange={(e) => {
                      const newCheckOut = e.target.value;
                      const cIn = bookingForm.checkIn ? new Date(bookingForm.checkIn) : new Date();
                      const cOut = new Date(newCheckOut);
                      const diffTime = Math.max(86400000, cOut.getTime() - cIn.getTime());
                      const nights = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
                      const selectedRt = roomTypes.find((rt) => rt.id === bookingForm.roomTypeId) || roomTypes[0];
                      const nightlyRate = Number(selectedRt?.basePrice ?? 0);
                      const newTotal = nights * nightlyRate;
                      setBookingForm((prev) => ({
                        ...prev,
                        checkOut: newCheckOut,
                        totalAmount: String(newTotal)
                      }));
                    }}
                    className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 font-mono"
                  />
                </div>}
              </div>
              {hourlyBooking && (
                <div className="flex flex-wrap items-center gap-2">
                  <p role="status" className={hourlyError ? 'text-xs text-red-700' : 'text-xs text-slate-600'}>
                    {hourlyLoading
                      ? bookingForm.checkInTime ? 'Checking price and rooms…' : 'Checking available start times…'
                      : hourlyError || (timeSlots.length
                        ? currentHourlySlots.packHours + '-hour stay · hotel local time'
                        : currentHourlySlots ? 'No times available. Try another date or room category.' : 'Choose a date and room category to see available times.')}
                  </p>
                  {!hourlyLoading && (hourlyError || (currentHourlySlots && !timeSlots.length)) && (
                    <button type="button" onClick={refreshHourlyTimes} className="text-xs font-semibold text-emerald-700 underline">Refresh times</button>
                  )}
                </div>
              )}

              {hourlyBooking && (
                <div className="grid grid-cols-2 gap-3">
                  {[['adults', 'Adults', 1], ['children', 'Children', 0]].map(([field, label, min]) => (
                    <label className="text-[11px] font-bold text-slate-600" key={field}>
                      {label}
                      <input
                        type="number"
                        min={min}
                        max={20}
                        required
                        value={bookingForm[field]}
                        className="mt-1 w-full rounded-xl border px-3 py-2 text-xs"
                        onChange={event => {
                          const value = event.target.value;
                          setBookingForm(prev => ({ ...prev, [field]: value, roomId: '', advanceAmount: '0', autoCheckIn: false, identityVerified: false }));
                        }}
                      />
                    </label>
                  ))}
                </div>
              )}

              {/* Room assignment */}
              <div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">Assign Physical Room</label>
                  {hourlyBooking ? (
                    <select disabled={!hourlyQuote || hourlyLoading || Boolean(hourlyError)} value={bookingForm.roomId} className="w-full rounded-xl border px-3 py-2 text-xs" onChange={e => setBookingForm(prev => ({ ...prev, roomId: e.target.value }))}>
                      <option value="">Assign an available room automatically</option>
                      {(bookingForm.autoCheckIn ? readyHourlyRooms : hourlyQuote?.rooms ?? []).map(room => <option key={room.id} value={room.id}>Room {room.number}</option>)}
                    </select>
                  ) : <select
                    value={bookingForm.roomId}
                    onChange={(e) => {
                      const newRoomId = e.target.value;
                      if (!newRoomId) {
                        setBookingForm((prev) => ({ ...prev, roomId: '' }));
                        return;
                      }
                      const selectedRoom = rooms.find((r) => r.id === newRoomId);
                      const newTypeId = selectedRoom?.roomTypeId || bookingForm.roomTypeId;
                      const selectedRt = roomTypes.find((rt) => rt.id === newTypeId) || selectedRoom?.roomType || roomTypes[0];
                      const cIn = bookingForm.checkIn ? new Date(bookingForm.checkIn) : new Date();
                      const cOut = bookingForm.checkOut ? new Date(bookingForm.checkOut) : new Date();
                      const diffTime = Math.max(86400000, cOut.getTime() - cIn.getTime());
                      const nights = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
                      const nightlyRate = Number(selectedRt?.basePrice ?? 0);
                      const newTotal = nights * nightlyRate;
                      setBookingForm((prev) => ({
                        ...prev,
                        roomId: newRoomId,
                        roomTypeId: newTypeId || prev.roomTypeId,
                        totalAmount: String(newTotal)
                      }));
                    }}
                    className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2.5 bg-white cursor-pointer font-mono font-bold text-slate-800"
                  >
                    <option value="">Auto-assign or select clean room</option>
                    {/* 1. Rooms matching current category */}
                    {bookingForm.roomTypeId && rooms.filter((r) => r.status === 'ACTIVE' && r.roomTypeId === bookingForm.roomTypeId).length > 0 && (
                      <optgroup label={`Matching Category (${roomTypes.find((rt) => rt.id === bookingForm.roomTypeId)?.name || 'Selected'})`}>
                        {rooms
                          .filter((r) => r.status === 'ACTIVE' && r.roomTypeId === bookingForm.roomTypeId)
                          .map((r) => {
                            const evalRes = evaluateRoomAvailability(r, { checkIn: bookingForm.checkIn, checkOut: bookingForm.checkOut, allowDirtyFuture: !bookingForm.autoCheckIn });
                            return (
                              <option key={r.id} value={r.id} disabled={!evalRes.assignable}>
                                Room #{r.number} (Floor {r.floor || 1} · {r.housekeepingStatus}) {evalRes.assignable ? '— Available' : `— [${evalRes.label}]`}
                              </option>
                            );
                          })}
                      </optgroup>
                    )}
                    {/* 2. All other available rooms across other categories */}
                    {rooms.filter((r) => r.status === 'ACTIVE' && (!bookingForm.roomTypeId || r.roomTypeId !== bookingForm.roomTypeId)).length > 0 && (
                      <optgroup label={bookingForm.roomTypeId ? "Other Available Rooms" : "All Available Physical Rooms"}>
                        {rooms
                          .filter((r) => r.status === 'ACTIVE' && (!bookingForm.roomTypeId || r.roomTypeId !== bookingForm.roomTypeId))
                          .map((r) => {
                            const rtName = r.roomType?.name || roomTypes.find((rt) => rt.id === r.roomTypeId)?.name || 'Standard';
                            const evalRes = evaluateRoomAvailability(r, { checkIn: bookingForm.checkIn, checkOut: bookingForm.checkOut, allowDirtyFuture: !bookingForm.autoCheckIn });
                            return (
                              <option key={r.id} value={r.id} disabled={!evalRes.assignable}>
                                Room #{r.number} · {rtName} (Floor {r.floor || 1} · {r.housekeepingStatus}) {evalRes.assignable ? '— Available' : `— [${evalRes.label}]`}
                              </option>
                            );
                          })}
                      </optgroup>
                    )}
                  </select>}
                </div>
              </div>

              {/* Financials & Advance Payment */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-bold text-slate-600 block">Total Stay (₹) *</label>
                    {bookingPricingPreview && (
                      <span className="text-[9px] text-emerald-800 font-mono font-bold bg-emerald-100/70 px-1 py-0.2 rounded border border-emerald-300">
                        {hourlyBooking ? (hourlyQuote?.hourlySchedule?.packHours ? hourlyQuote.hourlySchedule.packHours + 'h pack' : 'Hourly pack') : '₹' + bookingPricingPreview.nightlyRate + ' × ' + bookingPricingPreview.nights + 'N'}
                      </span>
                    )}
                  </div>
                  <input
                    type="number"
                    required
                    placeholder="Auto-calculated"
                    value={hourlyBooking ? hourlyQuote?.grandTotal ?? '' : bookingForm.totalAmount}
                    readOnly
                    className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 font-mono font-black text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-emerald-50/20"
                  />
                  <span className="text-[9px] text-slate-400 block mt-0.5 truncate">
                    {hourlyBooking ? (hourlyQuote ? 'Includes ₹' + hourlyQuote.taxTotal + ' tax' : 'Select a slot for a live price') : bookingPricingLoading ? 'Loading applicable nightly rates…' : bookingPricingError || (bookingPricingPreview.nights + ' night(s); nightly rates applied automatically')}
                  </span>
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-bold text-slate-600 block">Advance Collected (₹)</label>
                    <button
                      type="button"
                      disabled={hourlyBooking && (!hourlyQuote || hourlyLoading || Boolean(hourlyError))}
                      onClick={() => setBookingForm((prev) => ({ ...prev, advanceAmount: String(bookingPricingPreview.calculatedTotal) }))}
                      className="text-[9px] font-bold text-emerald-700 hover:underline"
                    >
                      Full Stay
                    </button>
                  </div>
                  <input
                    type="number"
                    min="0"
                    max={bookingPricingPreview.calculatedTotal}
                    step="0.01"
                    disabled={hourlyBooking && (!hourlyQuote || hourlyLoading || Boolean(hourlyError))}
                    placeholder="0"
                    value={bookingForm.advanceAmount}
                    onChange={(e) => setBookingForm({ ...bookingForm, advanceAmount: e.target.value })}
                    className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 font-mono font-bold text-emerald-800 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                  <span className="text-[9px] text-slate-400 block mt-0.5 truncate">
                    {`₹${Math.max(0, bookingPricingPreview.calculatedTotal - Number(bookingForm.advanceAmount || 0)).toLocaleString('en-IN')} due after advance`}
                  </span>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">Payment Method</label>
                  <select
                    value={bookingForm.paymentMode}
                    onChange={(e) => setBookingForm({ ...bookingForm, paymentMode: e.target.value })}
                    disabled={Number(bookingForm.advanceAmount || 0) <= 0}
                    className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 bg-white"
                  >
                    <option value="CASH">Cash</option>
                    <option value="UPI">UPI</option>
                    <option value="CARD">Card</option>
                    <option value="PAY_AT_HOTEL">Pay At Hotel</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowBookingModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={bookingSubmitting || bookingPricingPreview.calculatedTotal <= 0 || (hourlyBooking
                    ? hourlyLoading || Boolean(hourlyError) || !hourlyQuote || (bookingForm.autoCheckIn && !canCheckInHourly)
                    : bookingPricingLoading || Boolean(bookingPricingError) || bookingPricingPreview.nightlyRates.some(rate => rate <= 0))}
                  className="px-5 py-2.5 rounded-xl bg-[#007F5F] hover:bg-[#004D39] text-white text-xs font-black shadow-sm"
                >
                  {bookingSubmitting ? 'Saving…' : bookingForm.autoCheckIn ? 'Confirm & Check In' : 'Confirm Reservation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* ── MODAL 2: CHECK-IN EXECUTION & GRC ────────────────────────── */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {checkInModalBooking && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-5 animate-in fade-in zoom-in-95 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-black text-slate-900">
                  Guest Arrival & Digital Registration (GRC)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Guest: <strong className="text-slate-800">{checkInModalBooking.guestName}</strong> · #{checkInModalBooking.bookingNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCheckInModalBooking(null)}
                className="text-slate-400 hover:text-slate-700 p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleExecuteCheckIn} className="space-y-4">
              {/* Room Selection */}
              <div>
                <label className="text-[11px] font-bold text-slate-600 block mb-1">Assign Physical Clean Room *</label>
                <select
                  required
                  value={checkInForm.assignedRoomId}
                  onChange={(e) => setCheckInForm({ ...checkInForm, assignedRoomId: e.target.value })}
                  className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2.5 bg-white font-mono cursor-pointer"
                >
                  <option value="">Select clean room</option>
                  {rooms
                    .filter((r) => r.status === 'ACTIVE')
                    .map((r) => (
                      <option key={r.id} value={r.id}>
                        Room #{r.number} (Floor {r.floor || 1} · {r.housekeepingStatus} · {r.roomType?.name || 'Category'})
                      </option>
                    ))}
                </select>
              </div>

              {/* ID Proof Verification */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">Identity Proof Type *</label>
                  <select
                    value={checkInForm.idProofType}
                    onChange={(e) => setCheckInForm({ ...checkInForm, idProofType: e.target.value })}
                    className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2.5 bg-white"
                  >
                    <option value="AADHAAR">Aadhaar Card</option>
                    <option value="PASSPORT">Passport</option>
                    <option value="DRIVING_LICENSE">Driving License</option>
                    <option value="VOTER_ID">Voter ID</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">ID Number / Reference *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 1234 5678 9012"
                    value={checkInForm.idProofNumber}
                    onChange={(e) => setCheckInForm({ ...checkInForm, idProofNumber: e.target.value })}
                    className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2.5 font-mono"
                  />
                </div>
              </div>

              {/* Address Details */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">City of Residence</label>
                  <input
                    type="text"
                    placeholder="e.g. Bhubaneswar"
                    value={checkInForm.city}
                    onChange={(e) => setCheckInForm({ ...checkInForm, city: e.target.value })}
                    className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2.5"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">Permanent Address</label>
                  <input
                    type="text"
                    placeholder="Full street address"
                    value={checkInForm.address}
                    onChange={(e) => setCheckInForm({ ...checkInForm, address: e.target.value })}
                    className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2.5"
                  />
                </div>
              </div>

              {/* Keycard Issued Check */}
              <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Key className="w-4 h-4 text-emerald-700" />
                  <span className="text-xs font-bold text-emerald-950">Issue Physical Room Key / Card</span>
                </div>
                <input
                  type="checkbox"
                  checked={checkInForm.keycardIssued}
                  onChange={(e) => setCheckInForm({ ...checkInForm, keycardIssued: e.target.checked })}
                  className="w-4 h-4 rounded text-emerald-600 cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setCheckInModalBooking(null)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-sm flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Complete Arrival Check-in</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* ── MODAL 3: CHECKOUT & FOLIO SETTLEMENT ─────────────────────── */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {checkOutModalBooking && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 space-y-5 animate-in fade-in zoom-in-95 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-black text-slate-900">
                  Guest Departure & Folio Settlement
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Guest: <strong className="text-slate-800">{checkOutModalBooking.guestName}</strong> · Room #{checkOutModalBooking.rooms?.[0]?.assignment?.room?.number || '—'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCheckOutModalBooking(null)}
                className="text-slate-400 hover:text-slate-700 p-1"
              >
                ✕
              </button>
            </div>

            {folioLoading ? (
              <div className="p-12 text-center text-xs text-slate-500 font-bold flex items-center justify-center gap-2">
                <RefreshCw className="w-4 h-4 animate-spin text-emerald-600" />
                <span>Loading guest folio ledger...</span>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Financial Overview Cards */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Total Charges</span>
                    <div className="text-base font-mono font-black text-slate-900 mt-0.5">
                      ₹{Number(checkOutFolioData?.chargeTotal ?? checkOutModalBooking.grandTotal ?? 0).toLocaleString('en-IN')}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200">
                    <span className="text-[10px] font-bold text-emerald-700 uppercase">Paid Advance</span>
                    <div className="text-base font-mono font-black text-emerald-900 mt-0.5">
                      ₹{Number(checkOutFolioData?.paymentTotal ?? checkOutModalBooking.paidAmount ?? 0).toLocaleString('en-IN')}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200">
                    <span className="text-[10px] font-bold text-amber-800 uppercase">Pending Balance</span>
                    <div className="text-base font-mono font-black text-amber-950 mt-0.5">
                      ₹{Number(checkOutFolioData?.balance ?? checkOutModalBooking.balanceAmount ?? 0).toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>

                {/* Add Additional Service Charge Form */}
                <form onSubmit={handleAddFolioCharge} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                  <span className="text-xs font-bold text-slate-800 block">Post Additional Folio Charge (F&B / Laundry / Minibar)</span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <select
                      value={extraChargeForm.type}
                      onChange={(e) => setExtraChargeForm({ ...extraChargeForm, type: e.target.value })}
                      className="text-xs rounded-xl border border-slate-200 px-2.5 py-1.5 bg-white"
                    >
                      <option value="FOOD">Room Service (F&amp;B)</option>
                      <option value="LAUNDRY">Laundry Service</option>
                      <option value="MINIBAR">Minibar / Beverages</option>
                      <option value="SERVICE">Late Check-out / Service Fee</option>
                    </select>
                    <input
                      type="text"
                      placeholder="Description"
                      value={extraChargeForm.description}
                      onChange={(e) => setExtraChargeForm({ ...extraChargeForm, description: e.target.value })}
                      className="text-xs rounded-xl border border-slate-200 px-2.5 py-1.5"
                    />
                    <div className="flex gap-2">
                      <input
                        type="number"
                        placeholder="Amount (₹)"
                        value={extraChargeForm.amount}
                        onChange={(e) => setExtraChargeForm({ ...extraChargeForm, amount: e.target.value })}
                        className="text-xs rounded-xl border border-slate-200 px-2.5 py-1.5 font-mono flex-1"
                      />
                      <button
                        type="submit"
                        className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs shrink-0"
                      >
                        + Add
                      </button>
                    </div>
                  </div>
                </form>

                {/* Folio Charges Line Items */}
                <div className="rounded-2xl border border-slate-200 overflow-hidden">
                  <div className="bg-slate-50 px-3.5 py-2 text-[10px] font-bold text-slate-500 uppercase border-b border-slate-200">
                    Itemized Charges
                  </div>
                  <div className="divide-y divide-slate-100 max-h-36 overflow-y-auto">
                    {checkOutFolioData?.charges?.map((c) => (
                      <div key={c.id} className="px-3.5 py-2 flex items-center justify-between text-xs font-mono">
                        <span className="font-sans text-slate-700">{c.description}</span>
                        <span className="font-bold text-slate-900">₹{Number(c.total).toLocaleString('en-IN')}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Settle Balance Method */}
                {Number(checkOutFolioData?.balance ?? checkOutModalBooking.balanceAmount ?? 0) > 0 && (
                  <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200 flex items-center justify-between gap-3">
                    <div>
                      <span className="text-xs font-bold text-amber-950 block">Collect Remaining Balance</span>
                      <span className="text-[11px] text-amber-700">Payment will be settled before completing checkout.</span>
                    </div>
                    <select
                      value={settlementPaymentMethod}
                      onChange={(e) => setSettlementPaymentMethod(e.target.value)}
                      className="text-xs font-bold bg-white border border-amber-300 rounded-xl px-3 py-2 text-slate-800 cursor-pointer"
                    >
                      <option value="CASH">Cash</option>
                      <option value="UPI">UPI / QR Code</option>
                      <option value="CARD">Credit / Debit Card</option>
                    </select>
                  </div>
                )}

                {/* Feedback Notes */}
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">Guest Feedback / Checkout Notes (Optional)</label>
                  <input
                    type="text"
                    placeholder="Guest comments about their stay..."
                    value={checkoutFeedback.notes}
                    onChange={(e) => setCheckoutFeedback({ ...checkoutFeedback, notes: e.target.value })}
                    className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setCheckOutModalBooking(null)}
                    className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    onClick={handleExecuteCheckOut}
                    className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black shadow-sm flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Complete Checkout & Release Room</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* ── MODAL 4: ROOM TRANSFER / ROOM CHANGE ─────────────────────── */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {roomChangeModalBooking && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <ArrowLeftRight className="w-4 h-4 text-purple-600" />
                  <span>Transfer Guest Room</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Guest: <strong className="text-slate-800">{roomChangeModalBooking.guestName}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRoomChangeModalBooking(null)}
                className="text-slate-400 hover:text-slate-700 p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleExecuteRoomTransfer} className="space-y-4">
              <div>
                <label className="text-[11px] font-bold text-slate-600 block mb-1">Select New Available Room *</label>
                <select
                  required
                  value={targetNewRoomId}
                  onChange={(e) => setTargetNewRoomId(e.target.value)}
                  className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2.5 bg-white font-mono cursor-pointer"
                >
                  <option value="">Select clean room to transfer to</option>
                  {rooms
                    .filter(
                      (r) =>
                        r.status === 'ACTIVE' &&
                        r.housekeepingStatus === 'CLEAN' &&
                        !r.assignments?.some((a) => a.status === 'ACTIVE')
                    )
                    .map((r) => (
                      <option key={r.id} value={r.id}>
                        Room #{r.number} (Floor {r.floor || 1} · {r.roomType?.name})
                      </option>
                    ))}
                </select>
                <span className="text-[10px] text-slate-400 block mt-1">
                  The previous room will automatically be released and marked DIRTY for housekeeping cleaning.
                </span>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-600 block mb-1">Reason for Transfer</label>
                <select
                  value={roomChangeReason}
                  onChange={(e) => setRoomChangeReason(e.target.value)}
                  className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 bg-white"
                >
                  <option value="Guest requested room transfer">Guest requested room transfer</option>
                  <option value="AC / Electrical issue in previous room">AC / Electrical issue</option>
                  <option value="Upgraded to higher room category">Upgraded to higher category</option>
                  <option value="Guest requested higher floor / quiet wing">Quiet wing / higher floor request</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setRoomChangeModalBooking(null)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-black shadow-sm"
                >
                  Execute Room Transfer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* ── MODAL 5: ADD GUEST PROFILE ───────────────────────────────── */}
      {/* ═══════════════════════════════════════════════════════════════ */}


      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* ── MODAL 6: COMPLETE BOOKING & RESERVATION DETAILS ──────────── */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {selectedBookingForDetails && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-5 animate-in fade-in zoom-in-95 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-slate-500">
                    #{selectedBookingForDetails.bookingNumber}
                  </span>
                  <ReservationStatus status={selectedBookingForDetails.status} />
                  {selectedBookingForDetails.channel === 'APP' || selectedBookingForDetails.channel === 'WEB' ? (
                    <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 text-[10px] font-bold flex items-center gap-1">
                      <Smartphone className="w-3 h-3 text-purple-600" />
                      <span>Mobile App Booking</span>
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold flex items-center gap-1">
                      <Building2 className="w-3 h-3 text-emerald-600" />
                      <span>Hotel Front Desk Walk-In</span>
                    </span>
                  )}
                </div>
                <h3 className="text-base font-black text-slate-900 mt-1">
                  {selectedBookingForDetails.guestName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBookingForDetails(null)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs">
              {/* Stay Duration & Time Window */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Stay Schedule & Timings
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <span className="text-slate-400 text-[10px] block">Check-In</span>
                    <span className="font-bold text-slate-900 font-mono">
                      {stayDateLabel(selectedBookingForDetails, 'checkIn', propertyDetails?.timeZone)}
                    </span>
                    {selectedBookingForDetails.arrivalTime && <span className="text-[11px] text-slate-500 block">Arrival: {selectedBookingForDetails.arrivalTime}</span>}
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] block">Check-Out</span>
                    <span className="font-bold text-slate-900 font-mono">
                      {stayDateLabel(selectedBookingForDetails, 'checkOut', propertyDetails?.timeZone)}
                    </span>
                  </div>
                </div>
                <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between text-slate-600 font-mono text-[11px]">
                  <span>Total Duration:</span>
                  <span className="font-bold text-slate-900">{stayDurationLabel(selectedBookingForDetails)}</span>
                </div>
              </div>

              {/* Room & Allocation Info */}
              <div className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-100 space-y-2">
                <div className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider">
                  Room Details & Allocation
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <span className="text-slate-400 text-[10px] block">Category</span>
                    <span className="font-bold text-slate-900">
                      {selectedBookingForDetails.rooms?.[0]?.assignment?.room?.roomType?.name || 'Standard Category'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 text-[10px] block">{selectedBookingForDetails.status === 'CANCELLED' ? 'Previous room' : 'Allocated room'}</span>
                    {selectedBookingForDetails.rooms?.[0]?.assignment?.room?.number ? (
                      <span className="font-mono font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-md inline-block">
                        Room #{selectedBookingForDetails.rooms[0].assignment.room.number}
                      </span>
                    ) : selectedBookingForDetails.status === 'CANCELLED' ? <span>—</span> : (
                      <span className="font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-md inline-block">
                        ⚠️ Pending Allocation
                      </span>
                    )}
                  </div>
                </div>
                <div className="pt-2 border-t border-emerald-200/50 flex items-center justify-between text-slate-600 text-[11px]">
                  <span>Guest Contact:</span>
                  <span className="font-mono font-bold text-slate-900">{selectedBookingForDetails.guestPhone}</span>
                </div>
              </div>

              {/* Financial & Folio Breakdown */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 font-mono">
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Financial Statement & Balance
                </div>
                <div className="flex items-center justify-between text-slate-700">
                  <span>Grand Total Tariff:</span>
                  <span className="font-bold">
                    ₹{Number(selectedBookingForDetails.grandTotal || selectedBookingForDetails.roomTotal || 0).toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-emerald-700">
                  <span>Total Paid:</span>
                  <span className="font-bold">
                    ₹{Number(selectedBookingForDetails.paidAmount || 0).toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="pt-1.5 border-t border-slate-200 flex items-center justify-between text-sm font-bold">
                  <span>Outstanding Balance Due:</span>
                  <span className={Number(selectedBookingForDetails.balanceAmount || 0) > 0 ? 'text-red-600' : 'text-emerald-700'}>
                    ₹{Number(selectedBookingForDetails.balanceAmount || 0).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              {selectedBookingForDetails.specialRequests && (
                <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                  <strong className="block text-[10px] uppercase tracking-wider text-amber-700 mb-0.5">Special Requests & Notes</strong>
                  <p>{selectedBookingForDetails.specialRequests}</p>
                </div>
              )}
            </div>

            <div role="group" aria-label="Reservation details actions" className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <HotelBookingActions booking={selectedBookingForDetails} onSaved={onBookingActionSaved} />
              <button
                type="button"
                onClick={() => setSelectedBookingForDetails(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                Close
              </button>

              {selectedBookingForDetails.status === 'CONFIRMED' && (
                <button
                  type="button"
                  onClick={() => {
                    const b = selectedBookingForDetails;
                    setSelectedBookingForDetails(null);
                    openCheckInModal(b);
                  }}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Check In Guest</span>
                </button>
              )}

              {selectedBookingForDetails.status === 'CHECKED_IN' && (
                <button
                  type="button"
                  onClick={() => {
                    const b = selectedBookingForDetails;
                    setSelectedBookingForDetails(null);
                    openCheckOutModal(b);
                  }}
                  className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Settle Folio / Checkout</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* ── MODAL: GUEST REQUESTS & SERVICE DESK (LIVE DB) ──────────── */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {showGuestRequestsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4">
          <div className="w-full max-w-xl rounded-3xl bg-[#FFFDFB] border border-[#EFE2D3] p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-[#3B1A0B] flex items-center gap-2">
                  <Bell className="w-4 h-4 text-[#C25216]" />
                  <span>Guest Requests & Concierge Desk</span>
                </h3>
                <p className="text-xs text-[#6F5444] mt-0.5">
                  View live guest requests from your database or log a new room service / amenity request.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuestRequestsModal(false)}
                className="w-8 h-8 rounded-xl bg-[#FAF4EC] hover:bg-[#F5ECE2] text-[#5C3D28] flex items-center justify-center font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Active Guest Requests from DB */}
            <div className="space-y-2.5">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#8C6D5B]">
                Active Requests ({pendingGuestRequestsList.length})
              </div>
              {pendingGuestRequestsList.length === 0 ? (
                <div className="p-4 rounded-2xl bg-[#FAF6F0] border border-dashed border-[#E8D7C6] text-center text-xs text-[#6F5444]">
                  No pending guest requests in database right now.
                </div>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {pendingGuestRequestsList.map((item, idx) => {
                    const isTask = Boolean(item.taskType);
                    const rmNum = isTask
                      ? rooms.find((r) => r.id === item.roomId)?.number || item.room?.number || '—'
                      : item.rooms?.[0]?.assignment?.room?.number || 'In-House';
                    return (
                      <div
                        key={item.id || `greq-${idx}`}
                        className="p-3 rounded-2xl bg-[#FAF6F0] border border-[#EFE2D3] flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-[#2B1409] flex items-center gap-2">
                            <span>{isTask ? `Room #${rmNum}` : item.guestName || 'Guest'}</span>
                            <span className="px-2 py-0.5 rounded-md bg-[#F3E8FF] text-[#6D28D9] text-[10px] font-extrabold">
                              {isTask ? item.priority || 'SERVICE' : `Room ${rmNum}`}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#6F5444] mt-0.5 truncate">
                            {isTask ? item.notes || item.taskType : item.specialRequests}
                          </p>
                        </div>
                        {isTask && item.status !== 'DONE' && (
                          <button
                            type="button"
                            onClick={() => handleCompleteGuestRequestTask(item.id)}
                            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shrink-0 cursor-pointer"
                          >
                            Mark Done
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Log New Guest Request Form */}
            <form onSubmit={handleCreateGuestRequest} className="pt-3 border-t border-[#F2E6DA] space-y-3">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#8C6D5B]">
                Log New Guest Request
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-[#3B1A0B] block mb-1">Room *</label>
                  <select
                    value={guestReqForm.roomId}
                    onChange={(e) => setGuestReqForm({ ...guestReqForm, roomId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#E8D7C6] text-xs font-semibold text-[#2B1409]"
                  >
                    <option value="">Select Room</option>
                    {rooms.map((r) => (
                      <option key={r.id} value={r.id}>
                        Room #{r.number} ({r.roomType?.name || 'Room'})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-[#3B1A0B] block mb-1">Priority</label>
                  <select
                    value={guestReqForm.priority}
                    onChange={(e) => setGuestReqForm({ ...guestReqForm, priority: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#E8D7C6] text-xs font-semibold text-[#2B1409]"
                  >
                    <option value="NORMAL">Normal Priority</option>
                    <option value="HIGH">High Priority</option>
                    <option value="URGENT">Urgent Guest Need</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-[#3B1A0B] block mb-1">Request Details *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Extra pillows & towels, mineral water, iron board, wake-up call..."
                  value={guestReqForm.notes}
                  onChange={(e) => setGuestReqForm({ ...guestReqForm, notes: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E8D7C6] text-xs text-[#2B1409]"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowGuestRequestsModal(false)}
                  className="px-4 py-2 rounded-xl border border-[#E8D7C6] text-xs font-bold text-[#6F5444] hover:bg-[#FAF4EC] cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={guestReqSubmitting}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs disabled:opacity-50 cursor-pointer"
                >
                  {guestReqSubmitting ? 'Saving...' : 'Save Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
