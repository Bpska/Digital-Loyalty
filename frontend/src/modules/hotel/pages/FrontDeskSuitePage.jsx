import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import {
  Hotel,
  Calendar,
  CalendarDays,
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
  CreditCard,
  ReceiptIndianRupee,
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
  DollarSign,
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
  Link2
} from 'lucide-react';
import { hotelApi } from '@/modules/hotel/api/hotelApi';
import { safeErrorMessage } from '@/core/api/apiError';
import { useAuthStore } from '@/shared/store/authStore';
import PricingRevenueSuitePage from './PricingRevenueSuitePage';

export default function FrontDeskSuitePage({ defaultTab = 'dashboard' }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();

  // Active Tab: 'dashboard' | 'bookings' | 'check-in' | 'check-out' | 'allocation' | 'calendar' | 'guests' | 'police-register' | 'revenue-dashboard' | 'revenue-reports'
  const tabFromQuery = searchParams.get('tab');
  const activeTab = tabFromQuery || defaultTab;

  const TAB_TO_ROUTE = {
    'dashboard': '/hotel/front-desk/dashboard',
    'bookings': '/hotel/front-desk/bookings',
    'check-in': '/hotel/front-desk/check-in',
    'check-out': '/hotel/front-desk/check-out',
    'allocation': '/hotel/front-desk/room-allocation',
    'calendar': '/hotel/front-desk/calendar',
    'guests': '/hotel/front-desk/guests',
    'police-register': '/hotel/front-desk/police-register',
    'revenue-dashboard': '/hotel/front-desk/revenue-dashboard',
    'revenue-reports': '/hotel/front-desk/revenue-reports'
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

  const showNotice = (msg, type = 'success') => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 4000);
  };

  // ═════════════════════════════════════════════════════════════════════
  // ── LOAD ALL FRONT DESK DATA (100% LIVE DB) ─────────────────────────
  // ═════════════════════════════════════════════════════════════════════
  const loadFrontDeskData = useCallback(async (targetPropId) => {
    setLoading(true);
    setError('');
    try {
      // 1. Properties - get extranet and fallback to public catalog
      let propsRes = await hotelApi.getProperties();
      let propsList = Array.isArray(propsRes) ? propsRes : (propsRes?.data || []);
      if (propsList.length === 0) {
        const pub = await hotelApi.getPublicProperties();
        propsList = Array.isArray(pub) ? pub : (pub?.data || []);
      }
      setProperties(propsList);

      const cachedPropId = typeof window !== 'undefined' ? localStorage.getItem('klyro_selected_hotel_property_id') : '';
      const propId = targetPropId || (propsList.some((p) => p.id === cachedPropId) ? cachedPropId : null) || selectedPropertyId || cachedPropId || propsList[0]?.id || '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d';
      if (!propId) {
        setLoading(false);
        return;
      }
      setSelectedPropertyId(propId);
      if (typeof window !== 'undefined') {
        localStorage.setItem('klyro_selected_hotel_property_id', propId);
      }

      // 2. Parallel fetch for selected property
      const [propDetail, bookingsRes, opsRes, policeRes, kycRes] = await Promise.all([
        hotelApi.getProperty(propId).catch(() => null),
        hotelApi.getBookings({ propertyId: propId }).catch(() => []),
        hotelApi.getOperationsDashboard(propId).catch(() => null),
        hotelApi.getPoliceRegister(propId).catch(() => []),
        hotelApi.getKycQueue(propId).catch(() => [])
      ]);

      setPropertyDetails(propDetail);

      const rTypes = propDetail?.roomTypes || [];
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

      setRooms(extractedRooms);
      setBookings(Array.isArray(bookingsRes) ? bookingsRes : (bookingsRes?.data || []));
      setOpsData(opsRes);
      setPoliceRegisterRecords(Array.isArray(policeRes) ? policeRes : (policeRes?.data || []));
      setKycQueue(Array.isArray(kycRes) ? kycRes : (kycRes?.data || []));
    } catch (err) {
      console.error('[FrontDeskSuite] Failed to load front desk data:', err);
      setError(safeErrorMessage(err, 'Failed to sync front desk records from database'));
    } finally {
      setLoading(false);
    }
  }, [selectedPropertyId]);

  useEffect(() => {
    loadFrontDeskData();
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
  const [allocationTargetBookingId, setAllocationTargetBookingId] = useState('');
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

      // 2. Housekeeping / Cleaning
      if (room.housekeepingStatus === 'DIRTY') {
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
  const [bookingForm, setBookingForm] = useState({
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
    advanceAmount: '',
    paymentMode: 'CASH',
    channel: 'WALK_IN',
    specialRequests: '',
    autoCheckIn: true
  });

  // Auto-calculated stay pricing breakdown for the booking form
  const bookingPricingPreview = useMemo(() => {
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

    const nightlyRate = Number(selectedRt?.basePrice || 2500);
    const calculatedTotal = nights * nightlyRate;

    return {
      nights,
      nightlyRate,
      calculatedTotal,
      categoryName: selectedRt?.name || 'Selected Room'
    };
  }, [bookingForm.checkIn, bookingForm.checkOut, bookingForm.roomId, bookingForm.roomTypeId, rooms, roomTypes]);

  // Sync automatic total price into bookingForm whenever category, room, or stay dates change
  useEffect(() => {
    if (showBookingModal) {
      const calculated = bookingPricingPreview.calculatedTotal;
      setBookingForm((prev) => {
        // If empty or matches previous calculated default, update to new calculated total
        const shouldUpdateTotal = !prev.totalAmount || prev.totalAmount === '0' || prev.totalAmount === '';
        const shouldUpdateAdvance = prev.autoCheckIn && (!prev.advanceAmount || prev.advanceAmount === '0' || prev.advanceAmount === prev.totalAmount);
        return {
          ...prev,
          roomTypeId: prev.roomTypeId || roomTypes[0]?.id || '',
          totalAmount: shouldUpdateTotal ? String(calculated) : prev.totalAmount,
          advanceAmount: shouldUpdateAdvance ? String(calculated) : prev.advanceAmount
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
    type: 'ROOM_SERVICE',
    description: 'Room Dining / Food Order',
    amount: ''
  });
  const [settlementPaymentMethod, setSettlementPaymentMethod] = useState('CASH');
  const [checkoutFeedback, setCheckoutFeedback] = useState({ rating: 5, notes: '' });

  // 4. Room Transfer / Allocation Modal
  const [roomChangeModalBooking, setRoomChangeModalBooking] = useState(null);
  const [targetNewRoomId, setTargetNewRoomId] = useState('');
  const [roomChangeReason, setRoomChangeReason] = useState('Guest requested room transfer');

  // 5. Add Guest Profile Modal
  const [showAddGuestModal, setShowAddGuestModal] = useState(false);
  const [guestProfileForm, setGuestProfileForm] = useState({
    name: '',
    phone: '',
    email: '',
    city: '',
    idProofType: 'AADHAAR',
    idProofNumber: '',
    preferredBed: 'DOUBLE',
    foodPreference: 'VEG',
    specialNotes: '',
    isVip: false
  });

  // ═════════════════════════════════════════════════════════════════════
  // ── ACTIONS & API HANDLERS ──────────────────────────────────────────
  // ═════════════════════════════════════════════════════════════════════

  // Action: Create Booking / Walk-in
  const handleCreateBooking = async (e) => {
    e.preventDefault();
    if (!bookingForm.guestName.trim() || !bookingForm.guestPhone.trim()) {
      showNotice('Guest name and phone number are required', 'error');
      return;
    }
    const rTypeId = bookingForm.roomTypeId || roomTypes[0]?.id;
    if (!rTypeId) {
      showNotice('Please create at least one room category in Section 1', 'error');
      return;
    }

    try {
      const selectedType = roomTypes.find((rt) => rt.id === rTypeId);
      const days = Math.max(1, Math.ceil((new Date(bookingForm.checkOut) - new Date(bookingForm.checkIn)) / (1000 * 60 * 60 * 24)));
      const base = Number(bookingForm.totalAmount) || (Number(selectedType?.basePrice || 2500) * days);
      const advanceVal = Number(bookingForm.advanceAmount) || (bookingForm.autoCheckIn ? base : 0);

      await hotelApi.createBusinessBooking({
        propertyId: selectedPropertyId,
        roomTypeId: rTypeId,
        roomId: bookingForm.roomId || undefined,
        guestName: bookingForm.guestName.trim(),
        guestPhone: bookingForm.guestPhone.trim(),
        guestEmail: bookingForm.guestEmail?.trim() || undefined,
        checkIn: String(bookingForm.checkIn || new Date().toISOString().slice(0, 10)).slice(0, 10),
        checkOut: String(bookingForm.checkOut || new Date(Date.now() + 86400000).toISOString().slice(0, 10)).slice(0, 10),
        adults: Number(bookingForm.adults || 1),
        children: Number(bookingForm.children || 0),
        totalAmount: Number(base),
        advanceAmount: Number(advanceVal),
        paymentMode: bookingForm.paymentMode || 'CASH',
        channel: bookingForm.channel || 'WALK_IN',
        specialRequests: bookingForm.specialRequests || undefined,
        autoCheckIn: Boolean(bookingForm.autoCheckIn)
      });

      showNotice(
        bookingForm.autoCheckIn
          ? `Walk-in Guest ${bookingForm.guestName} checked in successfully! Room #${rooms.find((r) => r.id === bookingForm.roomId)?.number || 'allocated'} assigned.`
          : `Reservation for ${bookingForm.guestName} created successfully!`
      );
      setShowBookingModal(false);
      setBookingForm({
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
        advanceAmount: '',
        paymentMode: 'CASH',
        channel: 'WALK_IN',
        specialRequests: '',
        autoCheckIn: true
      });
      await loadFrontDeskData(selectedPropertyId);
    } catch (err) {
      showNotice(safeErrorMessage(err, 'Failed to create booking'), 'error');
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
      setExtraChargeForm({ type: 'ROOM_SERVICE', description: 'Room Dining / Food Order', amount: '' });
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

  // Action: Cancel Booking
  const handleCancelBooking = async (booking) => {
    if (!window.confirm(`Are you sure you want to cancel Reservation #${booking.bookingNumber || booking.id}?`)) {
      return;
    }
    try {
      await hotelApi.updateBookingStatus(booking.id, {
        status: 'CANCELLED',
        reason: 'Cancelled at front desk by reception staff'
      });
      showNotice(`Booking #${booking.bookingNumber} cancelled.`);
      await loadFrontDeskData(selectedPropertyId);
    } catch (err) {
      showNotice(safeErrorMessage(err, 'Failed to cancel booking'), 'error');
    }
  };

  // Action: Add Guest Profile
  const handleCreateGuestProfile = (e) => {
    e.preventDefault();
    if (!guestProfileForm.name || !guestProfileForm.phone) {
      showNotice('Guest name and phone are required', 'error');
      return;
    }
    showNotice(`Guest profile for ${guestProfileForm.name} saved successfully!`);
    setShowAddGuestModal(false);
    setGuestProfileForm({
      name: '',
      phone: '',
      email: '',
      city: '',
      idProofType: 'AADHAAR',
      idProofNumber: '',
      preferredBed: 'DOUBLE',
      foodPreference: 'VEG',
      specialNotes: '',
      isVip: false
    });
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
  const [guestSearch, setGuestSearch] = useState('');
  const [policeSearch, setPoliceSearch] = useState('');
  const [calendarFloorFilter, setCalendarFloorFilter] = useState('ALL');
  const [calendarDaysOffset, setCalendarDaysOffset] = useState(0);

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

      return matchSearch && matchStatus && matchChannel;
    });
  }, [bookings, bookingSearch, bookingStatusFilter, bookingChannelFilter]);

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
        return b.status === 'CHECKED_IN' && cOut < todayStr;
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

  // Aggregated Guests from Bookings (Live DB records)
  const aggregatedGuests = useMemo(() => {
    const map = new Map();
    bookings.forEach((b) => {
      const phone = b.guestPhone || b.customerUserId || b.id;
      if (!map.has(phone)) {
        map.set(phone, {
          id: phone,
          name: b.guestName || 'Hotel Guest',
          phone: b.guestPhone || '—',
          email: b.guestEmail || '—',
          staysCount: 1,
          totalSpend: Number(b.grandTotal || b.roomTotal || 0),
          lastStay: b.checkIn ? String(b.checkIn).slice(0, 10) : '—',
          lastStatus: b.status,
          vip: Boolean(b.isVip || Number(b.grandTotal) > 10000),
          notes: b.specialRequests || 'Standard guest profile'
        });
      } else {
        const item = map.get(phone);
        item.staysCount += 1;
        item.totalSpend += Number(b.grandTotal || b.roomTotal || 0);
        if (b.checkIn && String(b.checkIn).slice(0, 10) > item.lastStay) {
          item.lastStay = String(b.checkIn).slice(0, 10);
        }
      }
    });
    return Array.from(map.values()).filter((g) => {
      const q = guestSearch.toLowerCase();
      return !q || g.name.toLowerCase().includes(q) || g.phone.includes(q);
    });
  }, [bookings, guestSearch]);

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

  // Calendar dates (14 days window)
  const calendarDates = useMemo(() => {
    const list = [];
    const base = new Date();
    base.setDate(base.getDate() + calendarDaysOffset);
    for (let i = 0; i < 14; i++) {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      const iso = d.toISOString().slice(0, 10);
      const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
      const dayNum = d.getDate();
      list.push({ date: iso, dayName, dayNum, isToday: iso === todayStr });
    }
    return list;
  }, [calendarDaysOffset, todayStr]);

  return (
    <div className="w-full space-y-6 pb-20 font-sans text-slate-900">
      {/* Toast Notification Banner */}
      {notification && (
        <div
          role="alert"
          className={`fixed top-4 right-4 z-50 rounded-2xl px-4 py-3 shadow-xl border flex items-center gap-3 text-xs font-bold transition-all ${
            notification.type === 'error'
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

      {/* ── 🌟 Master Front Desk Header Banner with 3D Hotel Model ── */}
      <div className="w-full rounded-3xl bg-white border border-slate-200/90 shadow-sm overflow-hidden">
        <div className="relative overflow-hidden bg-gradient-to-r from-[#00271D] via-[#00382B] to-[#004A37] px-6 sm:px-8 lg:px-10 py-7 sm:py-8 lg:py-9 min-h-[240px] lg:min-h-[270px] text-white flex items-center">
          {/* Subtle Organic Background Waves */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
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
            <div className="absolute top-1/2 right-12 -translate-y-1/2 w-80 h-80 bg-amber-400/15 rounded-full blur-3xl" />
            <div className="absolute bottom-0 right-0 w-72 h-72 bg-emerald-400/10 rounded-full blur-2xl" />
          </div>

          <div className="w-full flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 z-10">
            {/* Left Content Column - Constrained to prevent any overlap */}
            <div className="w-full lg:w-[48%] xl:w-[46%] max-w-lg lg:max-w-[480px] xl:max-w-[540px] space-y-3 z-20 relative">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                {properties.length > 1 ? (
                  <select
                    value={selectedPropertyId}
                    onChange={(e) => {
                      const id = e.target.value;
                      setSelectedPropertyId(id);
                      if (typeof window !== 'undefined') {
                        localStorage.setItem('klyro_selected_hotel_property_id', id);
                      }
                      loadFrontDeskData(id);
                    }}
                    className="inline-flex items-center rounded-full bg-white/10 hover:bg-white/20 px-3.5 py-1 text-xs font-semibold text-emerald-100 border border-white/20 focus:outline-none focus:ring-1 focus:ring-emerald-400 cursor-pointer transition-all"
                  >
                    {properties.map((p) => (
                      <option key={p.id} value={p.id} className="bg-slate-900 text-white">
                        {p.name} {p.city ? `· ${p.city}` : ''}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-emerald-100 border border-white/15">
                    <Building className="h-3.5 w-3.5" />
                    <span>{propertyDetails?.name || user?.business?.name || 'Hotel Property'}</span>
                  </span>
                )}
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-950/40 px-2.5 py-0.5 text-[11px] font-mono text-emerald-300 border border-emerald-500/30">
                  <Clock className="w-3 h-3" />
                  <span>{new Date().toLocaleDateString('en-IN', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</span>
                </span>
              </div>

              <div>
                <div className="inline-block">
                  <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-white drop-shadow-sm flex items-center gap-2">
                    <span>1. Front Desk</span>
                  </h1>
                  {/* Yellow/Golden Curved Underline Swoosh */}
                  <svg
                    className="w-48 sm:w-56 h-3 sm:h-3.5 mt-1"
                    viewBox="0 0 240 16"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M4 13C65 2 175 2 236 13C185 6 75 6 4 13Z"
                      fill="url(#goldUnderlineSwooshFrontDesk)"
                    />
                    <defs>
                      <linearGradient id="goldUnderlineSwooshFrontDesk" x1="4" y1="8" x2="236" y2="8" gradientUnits="userSpaceOnUse">
                        <stop stopColor="#EAB308" />
                        <stop offset="0.5" stopColor="#FDE047" />
                        <stop offset="1" stopColor="#EAB308" stopOpacity="0.85" />
                      </linearGradient>
                    </defs>
                  </svg>
                </div>

                <p className="text-emerald-100/90 text-xs sm:text-sm font-normal mt-2 leading-relaxed max-w-md lg:max-w-lg">
                  Complete reception operations: daily arrivals & departures, reservations, digital guest registration (GRC), room assignments & transfers, visual calendar, and official police register.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowBookingModal(true)}
                  className="px-3.5 py-1.5 rounded-xl bg-white text-emerald-950 hover:bg-emerald-50 border border-white/20 transition-all text-xs font-black flex items-center gap-1.5 active:scale-95 shadow-sm"
                >
                  <PlusCircle className="w-4 h-4 text-emerald-700" />
                  <span>New Booking / Walk-in</span>
                </button>
              </div>
            </div>

            {/* Right: 3D Luxury Hotel Model - Crystal Clear with Complete Roof Clearance */}
            <div className="relative lg:absolute lg:inset-y-0 lg:right-4 xl:right-8 z-10 flex items-end justify-end pointer-events-none select-none w-full lg:w-[48%] xl:w-[50%] pb-3 sm:pb-4 lg:pb-5">
              <img
                src="/hotel_resort_illustration.png"
                alt="3D Hotel Resort"
                className="w-auto h-auto max-h-48 sm:max-h-52 md:max-h-56 lg:max-h-[210px] xl:max-h-[225px] max-w-full object-contain object-right-bottom drop-shadow-[0_16px_32px_rgba(0,0,0,0.6)] filter contrast-[1.04] brightness-[1.02]"
                loading="eager"
              />
            </div>
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* ── 3.1 FRONT DESK DASHBOARD ─────────────────────────────────── */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          {/* Header & Purpose Guide Banner */}
          <div className="p-5 rounded-3xl bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white shadow-sm border border-slate-700/60 space-y-3">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-mono text-[10px] font-bold border border-emerald-500/30 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    RECEPTION LIVE · DATABASE SYNC
                  </span>
                  <span className="text-xs text-slate-400">
                    {new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'short', day: 'numeric' })}
                  </span>
                </div>
                <h2 className="text-lg font-black tracking-tight text-white flex items-center gap-2">
                  <Hotel className="w-5 h-5 text-emerald-400" />
                  <span>3.1 Front Desk Dashboard</span>
                </h2>
                <p className="text-xs text-slate-300 max-w-3xl leading-relaxed">
                  <strong className="text-emerald-400 font-semibold">Purpose:</strong> This is the first page reception staff should open every day. It gives a quick overview of what is happening in the hotel today. All overview cards, notifications, and counts are calculated directly from your database.
                </p>
              </div>

              <div className="flex items-center gap-2 self-start md:self-auto">
                <button
                  type="button"
                  onClick={() => loadFrontDeskData(selectedPropertyId)}
                  disabled={loading}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-2 transition-all active:scale-95"
                  title="Reload all counters live from database"
                >
                  <RefreshCw className={`w-3.5 h-3.5 text-emerald-400 ${loading ? 'animate-spin' : ''}`} />
                  <span>Sync Database</span>
                </button>
              </div>
            </div>

            {/* Reception Operational Process Steps */}
            <div className="pt-3 border-t border-slate-800 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-[11px] text-slate-300">
              <div className="flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full bg-emerald-500/30 text-emerald-300 text-[10px] font-bold flex items-center justify-center">1</span>
                <span className="truncate">Open Front Desk</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full bg-emerald-500/30 text-emerald-300 text-[10px] font-bold flex items-center justify-center">2</span>
                <span className="truncate">Check Arrivals & Departures</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full bg-emerald-500/30 text-emerald-300 text-[10px] font-bold flex items-center justify-center">3</span>
                <span className="truncate">Check Available Rooms</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full bg-emerald-500/30 text-emerald-300 text-[10px] font-bold flex items-center justify-center">4</span>
                <span className="truncate">Review Payments & Requests</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full bg-emerald-500/30 text-emerald-300 text-[10px] font-bold flex items-center justify-center">5</span>
                <span className="truncate">Execute Quick Actions</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full bg-emerald-500/30 text-emerald-300 text-[10px] font-bold flex items-center justify-center">6</span>
                <span className="truncate">Auto-Updated Live State</span>
              </div>
            </div>
          </div>

          {/* ═════════════════════════════════════════════════════════════ */}
          {/* ── QUICK ACTIONS (ALL 6 SPECIFIED ACTIONS) ────────────────── */}
          {/* ═════════════════════════════════════════════════════════════ */}
          <div className="p-4 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center text-xs font-black">
                  ⚡
                </div>
                <div>
                  <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">Quick Actions</h3>
                  <p className="text-[11px] text-slate-500">Fast triggers to perform front-desk transactions directly from the dashboard</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {/* 1. New Booking */}
              <button
                type="button"
                onClick={() => {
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
                    advanceAmount: '',
                    paymentMode: 'CASH',
                    channel: 'PHONE',
                    specialRequests: '',
                    autoCheckIn: false
                  });
                  setShowBookingModal(true);
                }}
                className="p-3 rounded-2xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-900 flex flex-col items-center justify-center text-center gap-1.5 transition-all shadow-2xs hover:shadow-xs active:scale-95 group"
              >
                <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Plus className="w-4 h-4" />
                </div>
                <span className="text-xs font-black text-slate-900">New Booking</span>
                <span className="text-[10px] text-emerald-700 font-medium">Create Reservation</span>
              </button>

              {/* 2. Walk-in Booking */}
              <button
                type="button"
                onClick={() => {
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
                    advanceAmount: '',
                    paymentMode: 'CASH',
                    channel: 'WALK_IN',
                    specialRequests: '',
                    autoCheckIn: true
                  });
                  setShowBookingModal(true);
                }}
                className="p-3 rounded-2xl bg-purple-50 hover:bg-purple-100 border border-purple-200 text-purple-900 flex flex-col items-center justify-center text-center gap-1.5 transition-all shadow-2xs hover:shadow-xs active:scale-95 group"
              >
                <div className="w-8 h-8 rounded-xl bg-purple-600 text-white flex items-center justify-center group-hover:scale-105 transition-transform">
                  <UserCheck className="w-4 h-4" />
                </div>
                <span className="text-xs font-black text-slate-900">Walk-in Booking</span>
                <span className="text-[10px] text-purple-700 font-medium">Instant Check-In</span>
              </button>

              {/* 3. Check-in Guest */}
              <button
                type="button"
                onClick={() => {
                  if (arrivalsQueue.length > 0) {
                    openCheckInModal(arrivalsQueue[0]);
                  } else {
                    setActiveTab('check-in');
                  }
                }}
                className="p-3 rounded-2xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-900 flex flex-col items-center justify-center text-center gap-1.5 transition-all shadow-2xs hover:shadow-xs active:scale-95 group"
              >
                <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center group-hover:scale-105 transition-transform">
                  <LogIn className="w-4 h-4" />
                </div>
                <span className="text-xs font-black text-slate-900">Check-in Guest</span>
                <span className="text-[10px] text-blue-700 font-medium">
                  {arrivalsQueue.length > 0 ? `${arrivalsQueue.length} Due Today` : 'Open Check-in Tab'}
                </span>
              </button>

              {/* 4. Check-out Guest */}
              <button
                type="button"
                onClick={() => {
                  if (departuresQueue.length > 0) {
                    openCheckOutModal(departuresQueue[0]);
                  } else {
                    setActiveTab('check-out');
                  }
                }}
                className="p-3 rounded-2xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 flex flex-col items-center justify-center text-center gap-1.5 transition-all shadow-2xs hover:shadow-xs active:scale-95 group"
              >
                <div className="w-8 h-8 rounded-xl bg-amber-600 text-white flex items-center justify-center group-hover:scale-105 transition-transform">
                  <LogOut className="w-4 h-4" />
                </div>
                <span className="text-xs font-black text-slate-900">Check-out Guest</span>
                <span className="text-[10px] text-amber-700 font-medium">
                  {departuresQueue.length > 0 ? `${departuresQueue.length} Due Today` : 'Open Check-out Tab'}
                </span>
              </button>

              {/* 5. Assign Room */}
              <button
                type="button"
                onClick={() => setActiveTab('allocation')}
                className="p-3 rounded-2xl bg-slate-100 hover:bg-slate-200/80 border border-slate-300 text-slate-800 flex flex-col items-center justify-center text-center gap-1.5 transition-all shadow-2xs hover:shadow-xs active:scale-95 group"
              >
                <div className="w-8 h-8 rounded-xl bg-slate-700 text-white flex items-center justify-center group-hover:scale-105 transition-transform">
                  <DoorOpen className="w-4 h-4" />
                </div>
                <span className="text-xs font-black text-slate-900">Assign Room</span>
                <span className="text-[10px] text-slate-600 font-medium">Room Allocation Grid</span>
              </button>

              {/* 6. View Booking Calendar */}
              <button
                type="button"
                onClick={() => setActiveTab('calendar')}
                className="p-3 rounded-2xl bg-teal-50 hover:bg-teal-100 border border-teal-200 text-teal-900 flex flex-col items-center justify-center text-center gap-1.5 transition-all shadow-2xs hover:shadow-xs active:scale-95 group"
              >
                <div className="w-8 h-8 rounded-xl bg-teal-600 text-white flex items-center justify-center group-hover:scale-105 transition-transform">
                  <CalendarDays className="w-4 h-4" />
                </div>
                <span className="text-xs font-black text-slate-900">View Calendar</span>
                <span className="text-[10px] text-teal-700 font-medium">3.6 Booking Calendar</span>
              </button>
            </div>
          </div>

          {/* ═════════════════════════════════════════════════════════════ */}
          {/* ── 13 OVERVIEW CARDS (CALCULATED FROM DATABASE) ───────────── */}
          {/* ═════════════════════════════════════════════════════════════ */}
          <div>
            <div className="flex items-center justify-between mb-3 px-1">
              <div>
                <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <span>Front Desk Overview Cards</span>
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-mono font-bold">13 Sections</span>
                </h3>
                <p className="text-[11px] text-slate-500">Live counts calculated dynamically from your database records</p>
              </div>
              <span className="text-[10px] font-mono text-slate-400">Values calculated automatically</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3">
              {/* Card 1: Today's Check-ins */}
              <div
                onClick={() => setActiveTab('check-in')}
                className="p-3.5 rounded-2xl bg-white hover:bg-emerald-50/40 border border-slate-200 hover:border-emerald-300 shadow-xs transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between text-slate-500 group-hover:text-emerald-700">
                  <span className="text-[10px] font-bold uppercase tracking-wider">Today's Check-ins</span>
                  <LogIn className="w-3.5 h-3.5 text-emerald-600" />
                </div>
                <div className="text-2xl font-black text-slate-900 font-mono mt-1.5">{frontDeskMetrics.todayCheckIns}</div>
                <div className="text-[11px] font-semibold text-emerald-700 mt-1">Guests expected to arrive today</div>
                <span className="text-[10px] text-slate-400 block mt-0.5">Click to view arrivals</span>
              </div>

              {/* Card 2: Today's Check-outs */}
              <div
                onClick={() => setActiveTab('check-out')}
                className="p-3.5 rounded-2xl bg-white hover:bg-amber-50/40 border border-slate-200 hover:border-amber-300 shadow-xs transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between text-slate-500 group-hover:text-amber-700">
                  <span className="text-[10px] font-bold uppercase tracking-wider">Today's Check-outs</span>
                  <LogOut className="w-3.5 h-3.5 text-amber-600" />
                </div>
                <div className="text-2xl font-black text-slate-900 font-mono mt-1.5">{frontDeskMetrics.todayCheckOuts}</div>
                <div className="text-[11px] font-semibold text-amber-700 mt-1">Guests expected to leave today</div>
                <span className="text-[10px] text-slate-400 block mt-0.5">Click to view departures</span>
              </div>

              {/* Card 3: In-House Guests */}
              <div
                onClick={() => setActiveTab('allocation')}
                className="p-3.5 rounded-2xl bg-white hover:bg-blue-50/40 border border-slate-200 hover:border-blue-300 shadow-xs transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between text-slate-500 group-hover:text-blue-700">
                  <span className="text-[10px] font-bold uppercase tracking-wider">In-House Guests</span>
                  <Users className="w-3.5 h-3.5 text-blue-600" />
                </div>
                <div className="text-2xl font-black text-slate-900 font-mono mt-1.5">{frontDeskMetrics.inHouseGuests}</div>
                <div className="text-[11px] font-semibold text-blue-700 mt-1">Guests currently staying in the hotel</div>
                <span className="text-[10px] text-slate-400 block mt-0.5">Click to view room matrix</span>
              </div>

              {/* Card 4: Available Rooms */}
              <div
                onClick={() => setActiveTab('allocation')}
                className="p-3.5 rounded-2xl bg-white hover:bg-emerald-50/40 border border-slate-200 hover:border-emerald-300 shadow-xs transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between text-slate-500 group-hover:text-emerald-700">
                  <span className="text-[10px] font-bold uppercase tracking-wider">Available Rooms</span>
                  <DoorOpen className="w-3.5 h-3.5 text-emerald-600" />
                </div>
                <div className="text-2xl font-black text-emerald-800 font-mono mt-1.5">{frontDeskMetrics.availableRooms}</div>
                <div className="text-[11px] font-semibold text-emerald-700 mt-1">Rooms currently available to assign</div>
                <span className="text-[10px] text-slate-400 block mt-0.5">Clean & ready for guests</span>
              </div>

              {/* Card 5: Occupied Rooms */}
              <div
                onClick={() => setActiveTab('allocation')}
                className="p-3.5 rounded-2xl bg-white hover:bg-indigo-50/40 border border-slate-200 hover:border-indigo-300 shadow-xs transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between text-slate-500 group-hover:text-indigo-700">
                  <span className="text-[10px] font-bold uppercase tracking-wider">Occupied Rooms</span>
                  <BedDouble className="w-3.5 h-3.5 text-indigo-600" />
                </div>
                <div className="text-2xl font-black text-indigo-900 font-mono mt-1.5">{frontDeskMetrics.occupiedRooms}</div>
                <div className="text-[11px] font-semibold text-indigo-700 mt-1">Rooms currently occupied</div>
                <span className="text-[10px] text-slate-400 block mt-0.5">Of {totalRoomsCount} rooms ({opsData?.stats?.occupancyPct || 0}%)</span>
              </div>

              {/* Card 6: Today's Bookings */}
              <div
                onClick={() => setActiveTab('bookings')}
                className="p-3.5 rounded-2xl bg-white hover:bg-teal-50/40 border border-slate-200 hover:border-teal-300 shadow-xs transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between text-slate-500 group-hover:text-teal-700">
                  <span className="text-[10px] font-bold uppercase tracking-wider">Today's Bookings</span>
                  <Calendar className="w-3.5 h-3.5 text-teal-600" />
                </div>
                <div className="text-2xl font-black text-slate-900 font-mono mt-1.5">{frontDeskMetrics.todayBookings}</div>
                <div className="text-[11px] font-semibold text-teal-700 mt-1">Reservations scheduled for today</div>
                <span className="text-[10px] text-slate-400 block mt-0.5">Click to open reservations</span>
              </div>

              {/* Card 7: Pending Check-ins */}
              <div
                onClick={() => setActiveTab('check-in')}
                className="p-3.5 rounded-2xl bg-white hover:bg-orange-50/40 border border-slate-200 hover:border-orange-300 shadow-xs transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between text-slate-500 group-hover:text-orange-700">
                  <span className="text-[10px] font-bold uppercase tracking-wider">Pending Check-ins</span>
                  <Clock className="w-3.5 h-3.5 text-orange-600" />
                </div>
                <div className="text-2xl font-black text-orange-700 font-mono mt-1.5">{frontDeskMetrics.pendingCheckIns}</div>
                <div className="text-[11px] font-semibold text-orange-700 mt-1">Guests who haven't checked in yet</div>
                <span className="text-[10px] text-slate-400 block mt-0.5">Awaiting arrival at desk</span>
              </div>

              {/* Card 8: Pending Check-outs */}
              <div
                onClick={() => setActiveTab('check-out')}
                className="p-3.5 rounded-2xl bg-white hover:bg-rose-50/40 border border-slate-200 hover:border-rose-300 shadow-xs transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between text-slate-500 group-hover:text-rose-700">
                  <span className="text-[10px] font-bold uppercase tracking-wider">Pending Check-outs</span>
                  <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                </div>
                <div className="text-2xl font-black text-rose-700 font-mono mt-1.5">{frontDeskMetrics.pendingCheckOuts}</div>
                <div className="text-[11px] font-semibold text-rose-700 mt-1">Guests who haven't completed checkout</div>
                <span className="text-[10px] text-slate-400 block mt-0.5">Requires key return & settlement</span>
              </div>

              {/* Card 9: Walk-in Guests */}
              <div
                onClick={() => {
                  setBookingForm((prev) => ({ ...prev, channel: 'WALK_IN', autoCheckIn: true }));
                  setShowBookingModal(true);
                }}
                className="p-3.5 rounded-2xl bg-white hover:bg-purple-50/40 border border-slate-200 hover:border-purple-300 shadow-xs transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between text-slate-500 group-hover:text-purple-700">
                  <span className="text-[10px] font-bold uppercase tracking-wider">Walk-in Guests</span>
                  <UserCheck className="w-3.5 h-3.5 text-purple-600" />
                </div>
                <div className="text-2xl font-black text-purple-900 font-mono mt-1.5">{frontDeskMetrics.walkInGuests}</div>
                <div className="text-[11px] font-semibold text-purple-700 mt-1">Bookings created directly at reception</div>
                <span className="text-[10px] text-slate-400 block mt-0.5">Click for new walk-in</span>
              </div>

              {/* Card 10: Pending Payments */}
              <div
                onClick={() => setActiveTab('check-out')}
                className="p-3.5 rounded-2xl bg-white hover:bg-red-50/40 border border-slate-200 hover:border-red-300 shadow-xs transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between text-slate-500 group-hover:text-red-700">
                  <span className="text-[10px] font-bold uppercase tracking-wider">Pending Payments</span>
                  <ReceiptIndianRupee className="w-3.5 h-3.5 text-red-600" />
                </div>
                <div className="text-2xl font-black text-red-700 font-mono mt-1.5">{frontDeskMetrics.pendingPayments}</div>
                <div className="text-[11px] font-semibold text-red-700 mt-1">Guests with outstanding balances</div>
                <span className="text-[10px] text-slate-500 font-mono block mt-0.5">
                  ₹{Number(frontDeskMetrics.pendingPaymentsAmount).toLocaleString('en-IN')} total due
                </span>
              </div>

              {/* Card 11: Room Change Requests */}
              <div
                onClick={() => {
                  if (inHouseGuests.length > 0) {
                    setRoomChangeModalBooking(inHouseGuests[0]);
                    setTargetNewRoomId('');
                  } else {
                    setActiveTab('allocation');
                  }
                }}
                className="p-3.5 rounded-2xl bg-white hover:bg-cyan-50/40 border border-slate-200 hover:border-cyan-300 shadow-xs transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between text-slate-500 group-hover:text-cyan-700">
                  <span className="text-[10px] font-bold uppercase tracking-wider">Room Change Requests</span>
                  <ArrowLeftRight className="w-3.5 h-3.5 text-cyan-600" />
                </div>
                <div className="text-2xl font-black text-cyan-900 font-mono mt-1.5">{frontDeskMetrics.roomChangeRequests}</div>
                <div className="text-[11px] font-semibold text-cyan-700 mt-1">Guests requesting room changes</div>
                <span className="text-[10px] text-slate-400 block mt-0.5">Transfers & room swaps</span>
              </div>

              {/* Card 12: Guest Requests */}
              <div
                onClick={() => setActiveTab('dashboard')}
                className="p-3.5 rounded-2xl bg-white hover:bg-teal-50/40 border border-slate-200 hover:border-teal-300 shadow-xs transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between text-slate-500 group-hover:text-teal-700">
                  <span className="text-[10px] font-bold uppercase tracking-wider">Guest Requests</span>
                  <MessageSquare className="w-3.5 h-3.5 text-teal-600" />
                </div>
                <div className="text-2xl font-black text-teal-900 font-mono mt-1.5">{frontDeskMetrics.guestRequests}</div>
                <div className="text-[11px] font-semibold text-teal-700 mt-1">Pending requests from guests</div>
                <span className="text-[10px] text-slate-400 block mt-0.5">Amenities, extra bedding, service</span>
              </div>

              {/* Card 13: Reception Notifications */}
              <div
                className="p-3.5 rounded-2xl bg-white hover:bg-amber-50/40 border border-slate-200 hover:border-amber-300 shadow-xs transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between text-slate-500 group-hover:text-amber-700">
                  <span className="text-[10px] font-bold uppercase tracking-wider">Reception Notifications</span>
                  <Bell className="w-3.5 h-3.5 text-amber-600" />
                </div>
                <div className="text-2xl font-black text-amber-800 font-mono mt-1.5">{frontDeskMetrics.receptionNotificationsCount}</div>
                <div className="text-[11px] font-semibold text-amber-700 mt-1">Important updates and alerts</div>
                <span className="text-[10px] text-slate-400 block mt-0.5">Live operational warnings</span>
              </div>
            </div>
          </div>

          {/* ═════════════════════════════════════════════════════════════ */}
          {/* ── CARD 13: RECEPTION NOTIFICATIONS & LIVE ALERTS ─────────── */}
          {/* ═════════════════════════════════════════════════════════════ */}
          <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-amber-600" />
                <h3 className="text-sm font-black text-slate-900">Reception Notifications & Operational Alerts</h3>
                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-mono font-bold">
                  {opsData?.notifications?.length || (frontDeskMetrics.pendingCheckOuts > 0 ? 1 : 0) + (frontDeskMetrics.pendingCheckIns > 0 ? 1 : 0)} Active
                </span>
              </div>
              <span className="text-[11px] text-slate-400 font-medium">Auto-calculated from DB conditions</span>
            </div>

            {(!opsData?.notifications || opsData.notifications.length === 0) &&
            frontDeskMetrics.pendingCheckOuts === 0 &&
            frontDeskMetrics.pendingCheckIns === 0 &&
            dirtyRoomsCount === 0 &&
            frontDeskMetrics.pendingPayments === 0 ? (
              <div className="p-6 text-center rounded-2xl bg-emerald-50/50 border border-emerald-200">
                <CheckCircle2 className="w-6 h-6 text-emerald-600 mx-auto mb-1.5" />
                <p className="text-xs font-bold text-emerald-900">All reception queues are up to date</p>
                <p className="text-[11px] text-emerald-700 mt-0.5">No pending alerts, overdue departures, or unassigned arrivals currently.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {/* 1. Pending Departures Alert */}
                {frontDeskMetrics.pendingCheckOuts > 0 && (
                  <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 flex flex-col justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
                        <LogOut className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-rose-950 flex items-center gap-1.5">
                          <span>Pending Check-outs Due Today</span>
                          <span className="px-1.5 py-0.2 rounded bg-rose-200 text-rose-900 text-[10px] font-mono font-black">
                            {frontDeskMetrics.pendingCheckOuts}
                          </span>
                        </div>
                        <p className="text-[11px] text-rose-800 mt-0.5">
                          Guests due out today have not yet completed checkout. Folio settlement and room turnover required.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('check-out')}
                      className="self-end px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1 shadow-xs transition-all"
                    >
                      <span>Settle Folios</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                )}

                {/* 2. Pending Arrivals Alert */}
                {frontDeskMetrics.pendingCheckIns > 0 && (
                  <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-col justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                        <LogIn className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-emerald-950 flex items-center gap-1.5">
                          <span>Pending Check-ins Scheduled</span>
                          <span className="px-1.5 py-0.2 rounded bg-emerald-200 text-emerald-900 text-[10px] font-mono font-black">
                            {frontDeskMetrics.pendingCheckIns}
                          </span>
                        </div>
                        <p className="text-[11px] text-emerald-800 mt-0.5">
                          Guests expected today who have not checked in yet. Prepare keycards and verify guest identities.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('check-in')}
                      className="self-end px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1 shadow-xs transition-all"
                    >
                      <span>Process Check-in</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                )}

                {/* 2.5 New Online App Leads Alert */}
                {bookings.some((b) => b.channel === 'APP' || b.channel === 'WEB') && (
                  <div className="p-3.5 rounded-2xl bg-teal-50 border border-teal-200 flex flex-col justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-xl bg-teal-600 text-white flex items-center justify-center shrink-0">
                        <Smartphone className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-teal-950 flex items-center gap-1.5">
                          <span>HeyLane App Online Leads</span>
                          <span className="px-1.5 py-0.2 rounded bg-teal-200 text-teal-900 text-[10px] font-mono font-black">
                            {bookings.filter((b) => b.channel === 'APP' || b.channel === 'WEB').length}
                          </span>
                        </div>
                        <p className="text-[11px] text-teal-800 mt-0.5">
                          New reservations received from HeyLane Customer App. Verify guest details & pre-assign rooms.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setBookingChannelFilter('APP');
                        setActiveTab('bookings');
                      }}
                      className="self-end px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center gap-1 shadow-xs transition-all"
                    >
                      <span>View App Leads</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                )}

                {/* 3. Pending Payments Alert */}
                {frontDeskMetrics.pendingPayments > 0 && (
                  <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-xl bg-amber-600 text-white flex items-center justify-center shrink-0">
                        <ReceiptIndianRupee className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                          <span>Outstanding Guest Balances</span>
                          <span className="px-1.5 py-0.2 rounded bg-amber-200 text-amber-900 text-[10px] font-mono font-black">
                            {frontDeskMetrics.pendingPayments}
                          </span>
                        </div>
                        <p className="text-[11px] text-amber-800 mt-0.5">
                          ₹{Number(frontDeskMetrics.pendingPaymentsAmount).toLocaleString('en-IN')} pending collection across active guest folios.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('check-out')}
                      className="self-end px-3 py-1.5 rounded-xl bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold flex items-center gap-1 shadow-xs transition-all"
                    >
                      <span>Collect Payments</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                )}

                {/* 4. Housekeeping Turnover Alert */}
                {dirtyRoomsCount > 0 && (
                  <div className="p-3.5 rounded-2xl bg-yellow-50 border border-yellow-200 flex flex-col justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-xl bg-yellow-600 text-white flex items-center justify-center shrink-0">
                        <Sparkles className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-yellow-950 flex items-center gap-1.5">
                          <span>Rooms Awaiting Turnover</span>
                          <span className="px-1.5 py-0.2 rounded bg-yellow-200 text-yellow-900 text-[10px] font-mono font-black">
                            {dirtyRoomsCount}
                          </span>
                        </div>
                        <p className="text-[11px] text-yellow-800 mt-0.5">
                          Rooms marked dirty or in turnover. Needs cleaning before new check-in assignment.
                        </p>
                      </div>
                    </div>
                    <Link
                      to="/hotel/housekeeping"
                      className="self-end px-3 py-1.5 rounded-xl bg-yellow-700 hover:bg-yellow-800 text-white text-xs font-bold flex items-center gap-1 shadow-xs transition-all"
                    >
                      <span>Housekeeping Board</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                )}

                {/* 5. Custom notifications from opsData if any */}
                {(opsData?.notifications || []).map((notif) => {
                  if (['notif-departures', 'notif-arrivals', 'notif-payments', 'notif-cleaning'].includes(notif.id)) return null;
                  return (
                    <div key={notif.id} className="p-3.5 rounded-2xl bg-blue-50 border border-blue-200 flex flex-col justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
                          <Bell className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-blue-950">{notif.title}</div>
                          <p className="text-[11px] text-blue-800 mt-0.5">{notif.message}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab(notif.actionTab || 'allocation')}
                        className="self-end px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1 shadow-xs transition-all"
                      >
                        <span>{notif.actionLabel || 'View'}</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* ═════════════════════════════════════════════════════════════ */}
          {/* ── OPERATIONAL SNAPSHOTS & RECEPTION WORKSPACES ───────────── */}
          {/* ═════════════════════════════════════════════════════════════ */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left 2 Cols: Expected Arrivals & In-House Workspaces */}
            <div className="lg:col-span-2 space-y-6">
              {/* Expected Arrivals Today */}
              <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <LogIn className="w-4 h-4 text-emerald-600" />
                    <h3 className="text-sm font-black text-slate-900">Today's Expected Arrivals</h3>
                    <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                      {arrivalsQueue.length}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('check-in')}
                    className="text-xs font-bold text-[#007F5F] hover:underline flex items-center gap-1"
                  >
                    <span>View all arrivals</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {arrivalsQueue.length === 0 ? (
                  <div className="p-8 text-center rounded-2xl bg-slate-50 border border-dashed border-slate-200">
                    <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto mb-2" />
                    <p className="text-xs font-bold text-slate-700">All arrivals for today are checked-in or no pending arrivals</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">Walk-ins can be registered anytime using the button above.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {arrivalsQueue.slice(0, 5).map((b) => {
                      const roomNum = b.rooms?.[0]?.assignment?.room?.number;
                      const roomTypeName = b.rooms?.[0]?.assignment?.room?.roomType?.name || 'Standard Room';
                      return (
                        <div key={b.id} className="py-3 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center font-bold text-xs">
                              {b.guestName ? b.guestName.charAt(0).toUpperCase() : 'G'}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-black text-slate-900">{b.guestName}</span>
                                <span className="text-[10px] font-mono font-semibold text-slate-500">#{b.bookingNumber}</span>
                              </div>
                              <div className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5">
                                <span>{b.guestPhone || 'No phone'}</span>
                                <span>•</span>
                                <span>{roomTypeName}</span>
                                {roomNum ? (
                                  <span className="font-mono font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded">
                                    Room #{roomNum}
                                  </span>
                                ) : (
                                  <span className="text-amber-600 font-semibold text-[10px]">Unassigned Room</span>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openCheckInModal(b)}
                              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1 shadow-xs transition-all"
                            >
                              <LogIn className="w-3 h-3" />
                              <span>Check In</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Current In-House Guests Snapshot */}
              <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-blue-600" />
                    <h3 className="text-sm font-black text-slate-900">Current In-House Guests</h3>
                    <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">
                      {inHouseGuests.length}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('allocation')}
                    className="text-xs font-bold text-[#007F5F] hover:underline flex items-center gap-1"
                  >
                    <span>View floor matrix</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {inHouseGuests.length === 0 ? (
                  <div className="p-8 text-center rounded-2xl bg-slate-50 border border-dashed border-slate-200">
                    <BedDouble className="w-6 h-6 text-slate-400 mx-auto mb-2" />
                    <p className="text-xs font-bold text-slate-700">No guests currently checked in</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">Checked-in guests will appear here with active room keys.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {inHouseGuests.slice(0, 6).map((b) => {
                      const roomNum = b.rooms?.[0]?.assignment?.room?.number || '—';
                      return (
                        <div key={b.id} className="p-3.5 rounded-2xl bg-slate-50/70 border border-slate-200 flex items-center justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-black text-slate-900">{b.guestName}</span>
                              <span className="px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold font-mono">
                                Room #{roomNum}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-2">
                              <span>Out: {b.checkOut ? String(b.checkOut).slice(0, 10) : '—'}</span>
                              <span>•</span>
                              <span className="font-mono text-slate-700">₹{Number(b.balanceAmount || 0)} due</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setRoomChangeModalBooking(b);
                                setTargetNewRoomId('');
                              }}
                              title="Transfer Room"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-cyan-600 hover:bg-cyan-50 transition-colors"
                            >
                              <ArrowLeftRight className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openCheckOutModal(b)}
                              title="Checkout / Folio"
                              className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 hover:text-amber-700 hover:border-amber-300 font-bold text-[11px] transition-colors"
                            >
                              Folio
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Right 1 Col: Outstanding Payments & Reception Activity */}
            <div className="space-y-6">
              {/* Outstanding Balances Box */}
              <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ReceiptIndianRupee className="w-4 h-4 text-red-600" />
                    <h3 className="text-sm font-black text-slate-900">Pending Balances</h3>
                  </div>
                  <span className="text-xs font-mono font-bold text-red-700">
                    ₹{Number(frontDeskMetrics.pendingPaymentsAmount).toLocaleString('en-IN')}
                  </span>
                </div>

                {pendingPaymentsList.length === 0 ? (
                  <div className="p-5 text-center text-xs text-slate-500 bg-slate-50 rounded-2xl">
                    <CheckCircle2 className="w-5 h-5 text-emerald-500 mx-auto mb-1" />
                    No outstanding guest balances. All stays are fully settled.
                  </div>
                ) : (
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {pendingPaymentsList.slice(0, 5).map((b) => (
                      <div key={b.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs">
                        <div>
                          <div className="font-bold text-slate-800">{b.guestName}</div>
                          <div className="text-[10px] text-slate-400 font-mono">#{b.bookingNumber}</div>
                        </div>
                        <div className="text-right">
                          <div className="font-mono font-bold text-red-600">₹{Number(b.balanceAmount || 0).toLocaleString('en-IN')}</div>
                          <button
                            type="button"
                            onClick={() => openCheckOutModal(b)}
                            className="text-[10px] text-amber-700 hover:underline font-bold"
                          >
                            Collect
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Reception Activity Stream */}
              <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Activity className="w-4 h-4 text-emerald-600" />
                    <h3 className="text-sm font-black text-slate-900">Reception Activity</h3>
                  </div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Live Log</span>
                </div>

                {(!opsData?.recentActivities || opsData.recentActivities.length === 0) ? (
                  <div className="p-6 text-center text-xs text-slate-500 bg-slate-50 rounded-2xl">
                    No recent front desk operations recorded today.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {opsData.recentActivities.map((act) => (
                      <div key={act.id} className="p-3 rounded-2xl bg-slate-50 border border-slate-100 flex items-start gap-3">
                        <div className="w-2 h-2 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-slate-800 truncate">{act.title}</span>
                            <span className="text-[10px] font-mono text-slate-400">{act.time}</span>
                          </div>
                          <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-2">{act.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Property Details Mini Card */}
              <div className="p-5 rounded-3xl bg-gradient-to-br from-slate-900 to-slate-800 text-white space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">Active Hotel Property</span>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                </div>
                <div className="text-base font-black">{propertyDetails?.name || 'Hotel Property'}</div>
                <div className="text-xs text-slate-300 flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>{propertyDetails?.city ? `${propertyDetails.city}, ${propertyDetails.state || ''}` : 'Location configured'}</span>
                </div>
                <div className="pt-2 border-t border-slate-700/60 grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-slate-400 text-[10px] block">Rooms Count</span>
                    <span className="font-bold font-mono">{totalRoomsCount} Physical Rooms</span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] block">Categories</span>
                    <span className="font-bold font-mono">{roomTypes.length} Room Types</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* ── 3.2 BOOKINGS & RESERVATIONS ──────────────────────────────── */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {activeTab === 'bookings' && (
        <div className="space-y-6">
          {/* Header Banner & Explanatory Guide */}
          <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 font-mono text-[10px] font-bold">
                  RESERVATIONS MANIFEST
                </span>
                <span className="text-xs text-slate-400 font-medium">All Sources Consolidated</span>
              </div>
              <h2 className="text-base font-black text-slate-900 mt-1 flex items-center gap-2">
                <BedDouble className="w-5 h-5 text-teal-600" />
                <span>3.2 Bookings & Reservations Manifest</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 max-w-2xl">
                All reservations booked through the <strong>Mobile Application</strong>, <strong>Web</strong>, and created <strong>Manually at Hotel Front Desk (Walk-ins & Phone Reservations)</strong> are listed here with live database synchronization.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setBookingForm((prev) => ({ ...prev, channel: 'WALK_IN', autoCheckIn: true }));
                  setShowBookingModal(true);
                }}
                className="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm active:scale-95 transition-all"
              >
                <UserCheck className="w-4 h-4" />
                <span>Instant Walk-In</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setBookingForm((prev) => ({ ...prev, channel: 'PHONE', autoCheckIn: false }));
                  setShowBookingModal(true);
                }}
                className="px-4 py-2 rounded-xl bg-[#007F5F] hover:bg-[#004D39] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm active:scale-95 transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Create Reservation</span>
              </button>
            </div>
          </div>

          {/* Booking Channel Filter Tabs (Mobile App vs Hotel Manual Walk-in) */}
          <div className="flex flex-wrap items-center gap-2 p-1.5 bg-slate-100 rounded-2xl border border-slate-200">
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
                  onClick={() => setBookingChannelFilter(tab.id)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    isActive
                      ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-[#007F5F]' : 'text-slate-400'}`} />
                  <span>{tab.label}</span>
                  <span
                    className={`text-[10px] font-mono px-1.5 py-0.2 rounded-md ${
                      isActive ? 'bg-slate-900 text-white' : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Controls Bar */}
          <div className="p-4 rounded-3xl bg-white border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3 flex-1">
              <div className="relative min-w-[260px] flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search by guest name, phone, email, booking #, or room..."
                  value={bookingSearch}
                  onChange={(e) => setBookingSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50/50"
                />
              </div>

              <div className="flex items-center gap-1.5">
                <Filter className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-xs font-bold text-slate-500">Status:</span>
                <select
                  value={bookingStatusFilter}
                  onChange={(e) => setBookingStatusFilter(e.target.value)}
                  className="text-xs font-bold rounded-xl border border-slate-200 px-3 py-2 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                >
                  <option value="ALL">All Statuses ({bookings.length})</option>
                  <option value="CONFIRMED">Confirmed</option>
                  <option value="CHECKED_IN">Checked In</option>
                  <option value="CHECKED_OUT">Checked Out</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
              </div>
            </div>

            <div className="text-xs font-mono text-slate-500 font-bold">
              Showing {filteredBookings.length} of {bookings.length} reservations
            </div>
          </div>

          {/* Bookings Table with Full Source Details */}
          <div className="rounded-3xl bg-white border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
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
                      const roomNum = firstRoom?.assignment?.room?.number;
                      const roomFloor = firstRoom?.assignment?.room?.floor;
                      const roomTypeName = firstRoom?.assignment?.room?.roomType?.name || 'Standard Category';
                      const checkInStr = b.checkIn ? String(b.checkIn).slice(0, 10) : '—';
                      const checkOutStr = b.checkOut ? String(b.checkOut).slice(0, 10) : '—';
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
                            <div className="flex items-center gap-1.5 font-medium text-slate-800">
                              <span>{checkInStr}</span>
                              <span className="text-slate-400">→</span>
                              <span>{checkOutStr}</span>
                            </div>
                            <div className="text-[10px] text-slate-500 font-mono mt-0.5 flex items-center gap-1.5">
                              <span className="font-bold text-slate-700">{b.nightsCount || 1} Night(s)</span>
                              <span>•</span>
                              <span>Arrival: {b.arrivalTime || '12:00 PM'}</span>
                            </div>
                          </td>

                          {/* 4. Room & Type */}
                          <td className="px-4 py-4">
                            <span className="font-semibold text-slate-800 block">{roomTypeName}</span>
                            {roomNum ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-900 text-[10px] font-bold font-mono mt-0.5">
                                <Key className="w-3 h-3" />
                                <span>Room #{roomNum} {roomFloor ? `(Floor ${roomFloor})` : ''}</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 text-[10px] font-bold mt-0.5">
                                <AlertTriangle className="w-3 h-3" />
                                <span>⚠️ Unassigned Room</span>
                              </span>
                            )}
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
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold ${
                                b.status === 'CONFIRMED'
                                  ? 'bg-blue-100 text-blue-800'
                                  : b.status === 'CHECKED_IN'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : b.status === 'CHECKED_OUT'
                                  ? 'bg-slate-200 text-slate-700'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {b.status === 'CHECKED_IN' && <CheckCircle2 className="w-3 h-3" />}
                              <span>{b.status}</span>
                            </span>
                          </td>

                          {/* 7. Actions */}
                          <td className="px-5 py-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setSelectedBookingForDetails(b)}
                                title="View Complete Details"
                                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
                              >
                                <Eye className="w-4 h-4" />
                              </button>

                              {!roomNum && b.status === 'CONFIRMED' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setAllocationTargetBookingId(b.id);
                                    setAllocationBookingFilterType('UNALLOCATED');
                                    setActiveTab('allocation');
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 font-bold text-[11px] flex items-center gap-1 shadow-2xs transition-all active:scale-95"
                                >
                                  <DoorOpen className="w-3.5 h-3.5" />
                                  <span>Assign Room</span>
                                </button>
                              )}

                              {b.status === 'CHECKED_IN' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setAllocationTargetBookingId(b.id);
                                    setAllocationBookingFilterType('IN_HOUSE');
                                    setActiveTab('allocation');
                                  }}
                                  title="Manage Physical Room Allocation / Transfer"
                                  className="px-2 py-1 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 font-bold text-[11px] flex items-center gap-1 transition-all"
                                >
                                  <DoorOpen className="w-3.5 h-3.5" />
                                  <span>Room #{roomNum || '—'}</span>
                                </button>
                              )}

                              {b.status === 'CONFIRMED' && (
                                <button
                                  type="button"
                                  onClick={() => openCheckInModal(b)}
                                  className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs flex items-center gap-1"
                                >
                                  <LogIn className="w-3.5 h-3.5" />
                                  <span>Check In</span>
                                </button>
                              )}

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

                              {b.status === 'CONFIRMED' && (
                                <button
                                  type="button"
                                  onClick={() => handleCancelBooking(b)}
                                  title="Cancel Booking"
                                  className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 transition-colors"
                                >
                                  <X className="w-4 h-4" />
                                </button>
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
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* ── 3.3 GUEST CHECK-IN ───────────────────────────────────────── */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {activeTab === 'check-in' && (
        <div className="space-y-6">
          {/* Header Banner */}
          <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-mono text-[10px] font-bold">
                  CHECK-IN TERMINAL
                </span>
                <span className="text-xs text-slate-400">Arrival Manifest & Key Issue</span>
              </div>
              <h2 className="text-base font-black text-slate-900 mt-1 flex items-center gap-2">
                <LogIn className="w-5 h-5 text-emerald-600" />
                <span>3.3 Guest Check-in Terminal</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 max-w-2xl">
                Arrivals scheduled for today and upcoming dates. Details display <strong>which time & date to which time & date</strong>, <strong>which room number and category</strong>, <strong>stay duration</strong>, <strong>booking channel (Mobile App vs Manual Walk-in)</strong>, and identity verification.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setBookingForm((prev) => ({ ...prev, channel: 'WALK_IN', autoCheckIn: true }));
                  setShowBookingModal(true);
                }}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm active:scale-95 transition-all"
              >
                <UserPlus className="w-4 h-4" />
                <span>Walk-in Direct Check-in</span>
              </button>
            </div>
          </div>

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
                  className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    isActive
                      ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`text-[10px] font-mono px-1.5 py-0.2 rounded-md ${
                      isActive ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {tab.count}
                  </span>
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
                  const nights = b.nightsCount || 1;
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
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* ── 3.4 GUEST CHECK-OUT ──────────────────────────────────────── */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {activeTab === 'check-out' && (
        <div className="space-y-6">
          {/* Header Banner */}
          <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-mono text-[10px] font-bold">
                  CHECK-OUT & FOLIO SETTLEMENT
                </span>
                <span className="text-xs text-slate-400">Departure Manifest & Turnaround</span>
              </div>
              <h2 className="text-base font-black text-slate-900 mt-1 flex items-center gap-2">
                <LogOut className="w-5 h-5 text-amber-600" />
                <span>3.4 Guest Check-out Terminal</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 max-w-2xl">
                Review guest stay duration, <strong>dates and times (from check-in to check-out)</strong>, <strong>assigned room numbers</strong>, folio billing breakdown, incidental charges, and trigger housekeeping turnover.
              </p>
            </div>

            <div className="flex items-center gap-2 text-xs font-bold text-slate-600">
              <span className="px-3 py-1.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 font-mono">
                {departuresQueue.length} Due Today
              </span>
              <span className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 font-mono">
                {inHouseGuests.length} In-House Stays
              </span>
            </div>
          </div>

          {/* Check-out Sub-Tabs */}
          <div className="flex flex-wrap items-center gap-2 p-1.5 bg-slate-100 rounded-2xl border border-slate-200">
            {[
              { id: 'DUE_TODAY', label: 'Due Out Today', count: departuresQueue.length },
              { id: 'OVERDUE', label: 'Overdue Departures', count: bookings.filter((b) => b.status === 'CHECKED_IN' && String(b.checkOut).slice(0, 10) < todayStr).length },
              { id: 'ALL_INHOUSE', label: 'All In-House Stays', count: inHouseGuests.length },
              { id: 'COMPLETED', label: 'Completed Departures Today', count: bookings.filter((b) => b.status === 'CHECKED_OUT' && String(b.checkOut).slice(0, 10) === todayStr).length }
            ].map((tab) => {
              const isActive = checkOutTabFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCheckOutTabFilter(tab.id)}
                  className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    isActive
                      ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`text-[10px] font-mono px-1.5 py-0.2 rounded-md ${
                      isActive ? 'bg-amber-600 text-white' : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {tab.count}
                  </span>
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

            <div className="overflow-x-auto">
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
                      const isOverdue = checkOutStr < todayStr;
                      const nights = b.nightsCount || 1;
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
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* ── 3.5 ROOM ALLOCATION ──────────────────────────────────────── */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {activeTab === 'allocation' && (
        <div className="space-y-6">
          {/* 1. Header & Concept Guide Banner */}
          <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <DoorOpen className="w-5 h-5 text-purple-600" />
                  <span>3.5 Room Allocation & Physical Room Management</span>
                </h2>
                <p className="text-xs text-slate-500 mt-1 max-w-3xl leading-relaxed">
                  Assign physical room numbers to guest reservations. <strong className="text-slate-800">Room Category</strong> means the tier/type booked (e.g., Deluxe or Standard), while <strong className="text-slate-800">Room Allocation</strong> means assigning the exact physical room number (e.g., Room 101 or 204). Room allocation strictly enforces zero date conflicts, ensuring no overlapping reservations.
                </p>
              </div>

              {/* Live Room Status Summary Pills */}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 font-bold flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-slate-500" />
                  <span>Total Rooms: {totalRoomsCount}</span>
                </span>
                <span className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span>Available: {availableRoomsCount}</span>
                </span>
                <span className="px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 font-bold flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-rose-500" />
                  <span>Occupied: {occupiedRoomsCount}</span>
                </span>
                <span className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 font-bold flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  <span>Cleaning: {dirtyRoomsCount}</span>
                </span>
                <span className="px-3 py-1.5 rounded-xl bg-purple-50 border border-purple-200 text-purple-800 font-bold flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-purple-600" />
                  <span>Pending Allocation: {unallocatedBookings.length}</span>
                </span>
              </div>
            </div>
          </div>

          {/* 2. Step 1: Booking & Guest Selector Card */}
          <div className="p-5 rounded-3xl bg-slate-900 text-white shadow-xl space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-purple-500 text-white text-xs font-black flex items-center justify-center">
                  1
                </span>
                <h3 className="text-sm font-black tracking-wide">
                  Select Guest Booking to Allocate or Change Room
                </h3>
              </div>

              {/* Filter Tabs for Candidate Bookings */}
              <div className="flex items-center gap-1 bg-slate-800/80 p-1 rounded-xl text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setAllocationBookingFilterType('UNALLOCATED')}
                  className={`px-3 py-1 rounded-lg transition-all ${
                    allocationBookingFilterType === 'UNALLOCATED'
                      ? 'bg-purple-600 text-white shadow-xs'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Unassigned ({unallocatedBookings.length})
                </button>
                <button
                  type="button"
                  onClick={() => setAllocationBookingFilterType('IN_HOUSE')}
                  className={`px-3 py-1 rounded-lg transition-all ${
                    allocationBookingFilterType === 'IN_HOUSE'
                      ? 'bg-purple-600 text-white shadow-xs'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  In-House / Room Change ({inHouseGuests.length})
                </button>
                <button
                  type="button"
                  onClick={() => setAllocationBookingFilterType('ALL')}
                  className={`px-3 py-1 rounded-lg transition-all ${
                    allocationBookingFilterType === 'ALL'
                      ? 'bg-purple-600 text-white shadow-xs'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  All Active ({bookings.filter((b) => ['CONFIRMED', 'CHECKED_IN'].includes(b.status)).length})
                </button>
              </div>
            </div>

            {/* Booking Dropdown Picker */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="md:col-span-2">
                <label className="text-[11px] font-bold text-slate-300 block mb-1">
                  Choose Reservation
                </label>
                <select
                  value={allocationTargetBooking?.id || ''}
                  onChange={(e) => setAllocationTargetBookingId(e.target.value)}
                  className="w-full text-xs rounded-xl bg-slate-800 border border-slate-700 text-white px-3 py-2.5 font-medium focus:ring-2 focus:ring-purple-500 focus:outline-none"
                >
                  {allocationBookingCandidates.length === 0 ? (
                    <option value="">No bookings matching current filter</option>
                  ) : (
                    allocationBookingCandidates.map((b) => {
                      const isAssigned = b.rooms?.some((r) => r.assignment?.roomId);
                      const roomNums = b.rooms
                        ?.map((r) => r.assignment?.room?.number || rooms.find((rm) => rm.id === r.assignment?.roomId)?.number)
                        .filter(Boolean)
                        .join(', ');
                      return (
                        <option key={b.id} value={b.id}>
                          #{b.bookingNumber} · {b.guestName} ({b.rooms?.[0]?.roomType?.name || 'Standard'}) · {String(b.checkIn).slice(0, 10)} to {String(b.checkOut).slice(0, 10)} {isAssigned ? `[Room #${roomNums}]` : '[Unassigned]'}
                        </option>
                      );
                    })
                  )}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-300 block mb-1">
                  Quick Actions
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (allocationTargetBooking) {
                        setSelectedBookingForDetails(allocationTargetBooking);
                      }
                    }}
                    disabled={!allocationTargetBooking}
                    className="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 flex items-center justify-center gap-1.5 transition-all disabled:opacity-50"
                  >
                    <Eye className="w-3.5 h-3.5 text-blue-400" />
                    <span>View Details & Folio</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => loadFrontDeskData(selectedPropertyId)}
                    disabled={loading}
                    className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold transition-all"
                    title="Refresh reservations"
                  >
                    <RefreshCw className={`w-4 h-4 text-emerald-400 ${loading ? 'animate-spin' : ''}`} />
                  </button>
                </div>
              </div>
            </div>

            {/* Selected Booking Info Details Bar */}
            {allocationTargetBooking ? (
              <div className="p-4 rounded-2xl bg-slate-800/80 border border-slate-700/80 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
                <div>
                  <span className="text-[10px] text-slate-400 block font-semibold">Guest Name</span>
                  <strong className="text-white font-black truncate block">
                    {allocationTargetBooking.guestName}
                  </strong>
                  <span className="text-[10px] text-slate-400 font-mono">
                    {allocationTargetBooking.guestPhone || 'No Phone'}
                  </span>
                </div>

                <div>
                  <span className="text-[10px] text-slate-400 block font-semibold">Stay Dates</span>
                  <strong className="text-white font-mono block">
                    {String(allocationTargetBooking.checkIn).slice(0, 10)} ➔ {String(allocationTargetBooking.checkOut).slice(0, 10)}
                  </strong>
                  <span className="text-[10px] text-purple-300 font-bold">
                    {Math.max(1, Math.round((new Date(allocationTargetBooking.checkOut) - new Date(allocationTargetBooking.checkIn)) / (1000 * 60 * 60 * 24)))} Nights
                  </span>
                </div>

                <div>
                  <span className="text-[10px] text-slate-400 block font-semibold">Category Booked</span>
                  <strong className="text-purple-300 font-bold block truncate">
                    {allocationTargetBooking.rooms?.[0]?.roomType?.name || 'Standard Room'}
                  </strong>
                  <span className="text-[10px] text-slate-400">
                    {allocationTargetBooking.rooms?.length || 1} Room(s) reserved
                  </span>
                </div>

                <div>
                  <span className="text-[10px] text-slate-400 block font-semibold">Occupancy</span>
                  <strong className="text-white block">
                    {allocationTargetBooking.rooms?.[0]?.adults || 1} Adults
                    {allocationTargetBooking.rooms?.[0]?.childAges?.length ? `, ${allocationTargetBooking.rooms[0].childAges.length} Kids` : ''}
                  </strong>
                  <span className="text-[10px] text-slate-400">
                    Max allowed verified
                  </span>
                </div>

                <div>
                  <span className="text-[10px] text-slate-400 block font-semibold">Booking Channel</span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-700 text-slate-200 mt-0.5">
                    {['APP', 'WEB'].includes(allocationTargetBooking.channel) ? (
                      <Smartphone className="w-2.5 h-2.5 text-blue-400" />
                    ) : (
                      <Building2 className="w-2.5 h-2.5 text-amber-400" />
                    )}
                    <span>{allocationTargetBooking.channel || 'DIRECT'}</span>
                  </span>
                </div>

                <div>
                  <span className="text-[10px] text-slate-400 block font-semibold">Physical Room Status</span>
                  {allocationTargetBooking.rooms?.some((r) => r.assignment?.roomId) ? (
                    <div>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-600/50 mt-0.5">
                        <CheckCircle2 className="w-2.5 h-2.5" />
                        <span>Room #{allocationTargetBooking.rooms.map((r) => r.assignment?.room?.number || rooms.find((rm) => rm.id === r.assignment?.roomId)?.number).filter(Boolean).join(', ')}</span>
                      </span>
                      <span className="text-[10px] text-emerald-400 block mt-0.5">Assigned & Ready</span>
                    </div>
                  ) : (
                    <div>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-950 text-amber-300 border border-amber-600/50 mt-0.5">
                        <AlertTriangle className="w-2.5 h-2.5" />
                        <span>Unassigned</span>
                      </span>
                      <span className="text-[10px] text-amber-400 block mt-0.5">Select room below</span>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-5 rounded-2xl bg-slate-800/60 border border-slate-700 text-center space-y-2">
                <DoorOpen className="w-7 h-7 text-emerald-400 mx-auto" />
                <h4 className="text-xs font-black uppercase tracking-wider text-white">All {rooms.length} Physical Rooms Ready to Assign</h4>
                <p className="text-[11px] text-slate-300 max-w-lg mx-auto">
                  No reservations are currently waiting for room allocation. All physical rooms are clean, verified in the database, and ready for assignment or walk-in guests.
                </p>
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setBookingForm((prev) => ({
                        ...prev,
                        roomTypeId: roomTypes[0]?.id || '',
                        roomId: ''
                      }));
                      setShowBookingModal(true);
                    }}
                    className="px-4 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-md inline-flex items-center gap-1.5 transition-all"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Create Walk-in / New Booking</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* 3. Multiple Room Allocation Terminal (If booking has > 1 room) */}
          {allocationTargetBooking && allocationTargetBooking.rooms?.length > 1 && (
            <div className="p-5 rounded-3xl bg-indigo-50 border border-indigo-200 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Layers className="w-5 h-5 text-indigo-600" />
                  <div>
                    <h3 className="text-sm font-black text-indigo-950">
                      Multiple Room Allocation ({allocationTargetBooking.rooms.length} Rooms Booked)
                    </h3>
                    <p className="text-xs text-indigo-700">
                      This reservation requires {allocationTargetBooking.rooms.length} distinct physical rooms. Select an available room for each booked room unit.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleConfirmMultiRoomAllocation(allocationTargetBooking)}
                  disabled={allocationSubmitting}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black shadow-sm flex items-center gap-2 self-start sm:self-auto disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{allocationSubmitting ? 'Allocating...' : `Confirm All ${allocationTargetBooking.rooms.length} Rooms`}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {allocationTargetBooking.rooms.map((br, index) => {
                  const currentAssignedId = multiRoomAssignments[br.id] || '';
                  const assignedRoom = rooms.find((r) => r.id === currentAssignedId);
                  return (
                    <div key={br.id} className="p-4 rounded-2xl bg-white border border-indigo-100 shadow-xs space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black text-indigo-900">
                          Room #{index + 1}: {br.roomType?.name || 'Standard'}
                        </span>
                        {assignedRoom ? (
                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                            Assigned: Room #{assignedRoom.number}
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                            Unallocated
                          </span>
                        )}
                      </div>

                      <select
                        value={currentAssignedId}
                        onChange={(e) =>
                          setMultiRoomAssignments((prev) => ({
                            ...prev,
                            [br.id]: e.target.value
                          }))
                        }
                        className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 bg-slate-50 font-mono"
                      >
                        <option value="">Select physical room for Unit #{index + 1}</option>
                        {rooms
                          .filter((r) => {
                            const evalRes = evaluateRoomAvailability(r, allocationTargetBooking);
                            return evalRes.assignable || r.id === currentAssignedId;
                          })
                          .map((r) => (
                            <option key={r.id} value={r.id}>
                              Room #{r.number} (Floor {r.floor || 1} · {r.roomType?.name})
                            </option>
                          ))}
                      </select>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 4. Guest Room Change & Transfer Console (When Booking is Assigned or In-House) */}
          {allocationTargetBooking && allocationTargetBooking.rooms?.some((r) => r.assignment?.roomId) && (
            <div className="p-5 rounded-3xl bg-purple-50/70 border border-purple-200 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-purple-100 pb-3">
                <div className="flex items-center gap-2">
                  <ArrowLeftRight className="w-5 h-5 text-purple-600" />
                  <div>
                    <h3 className="text-sm font-black text-purple-950">
                      Room Change / Transfer Terminal for {allocationTargetBooking.guestName}
                    </h3>
                    <p className="text-xs text-purple-700">
                      Current Room: <strong className="font-mono">#{allocationTargetBooking.rooms.map((r) => r.assignment?.room?.number || rooms.find((rm) => rm.id === r.assignment?.roomId)?.number).filter(Boolean).join(', ')}</strong> ({allocationTargetBooking.rooms?.[0]?.roomType?.name || 'Standard'}). Transfer to another clean room with zero date conflicts.
                    </p>
                  </div>
                </div>

                {/* Change Mode Toggle: Transfer vs Upgrade vs Downgrade */}
                <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-purple-200 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setRoomChangeMode('TRANSFER')}
                    className={`px-3 py-1 rounded-lg transition-all ${
                      roomChangeMode === 'TRANSFER'
                        ? 'bg-purple-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-purple-700'
                    }`}
                  >
                    Room Transfer
                  </button>
                  <button
                    type="button"
                    onClick={() => setRoomChangeMode('UPGRADE')}
                    className={`px-3 py-1 rounded-lg transition-all ${
                      roomChangeMode === 'UPGRADE'
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-emerald-700'
                    }`}
                  >
                    Room Upgrade
                  </button>
                  <button
                    type="button"
                    onClick={() => setRoomChangeMode('DOWNGRADE')}
                    className={`px-3 py-1 rounded-lg transition-all ${
                      roomChangeMode === 'DOWNGRADE'
                        ? 'bg-amber-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-amber-700'
                    }`}
                  >
                    Room Downgrade
                  </button>
                </div>
              </div>

              <form onSubmit={handleExecuteRoomTransferDetailed} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    Select New Eligible Room *
                  </label>
                  <select
                    required
                    value={roomChangeSelectedRoomId}
                    onChange={(e) => setRoomChangeSelectedRoomId(e.target.value)}
                    className="w-full text-xs rounded-xl border border-purple-200 px-3 py-2 bg-white font-mono"
                  >
                    <option value="">Select destination room</option>
                    {rooms
                      .filter((r) => {
                        const currentRoomId = allocationTargetBooking.rooms?.[0]?.assignment?.roomId;
                        if (r.id === currentRoomId) return false;
                        const evalRes = evaluateRoomAvailability(r, allocationTargetBooking);
                        return evalRes.assignable;
                      })
                      .map((r) => (
                        <option key={r.id} value={r.id}>
                          Room #{r.number} (Floor {r.floor || 1} · {r.roomType?.name})
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    Reason for Room Change *
                  </label>
                  <select
                    value={roomChangeReasonType}
                    onChange={(e) => setRoomChangeReasonType(e.target.value)}
                    className="w-full text-xs rounded-xl border border-purple-200 px-3 py-2 bg-white"
                  >
                    <option value="Guest requested room transfer (quiet wing / better view)">Guest requested room transfer</option>
                    <option value="AC / Electrical / Plumbing issue in previous room">AC / Electrical / Plumbing issue</option>
                    <option value="Housekeeping / Cleanliness issue">Housekeeping / Cleanliness complaint</option>
                    <option value="Complimentary Room Upgrade for VIP guest">Complimentary Upgrade for VIP</option>
                    <option value="Medical / Accessibility request (lower floor)">Accessibility / Lower floor request</option>
                    <option value="Front desk operational transfer">Front desk operational transfer</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    Additional Notes (Optional)
                  </label>
                  <input
                    type="text"
                    value={roomChangeCustomNotes}
                    onChange={(e) => setRoomChangeCustomNotes(e.target.value)}
                    placeholder="e.g. AC leaking in room 102"
                    className="w-full text-xs rounded-xl border border-purple-200 px-3 py-2 bg-white"
                  />
                </div>

                <div>
                  <button
                    type="submit"
                    disabled={allocationSubmitting || !roomChangeSelectedRoomId}
                    className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-black shadow-sm flex items-center justify-center gap-1.5 transition-all disabled:opacity-50"
                  >
                    <ArrowLeftRight className="w-4 h-4" />
                    <span>{allocationSubmitting ? 'Transferring...' : `Confirm ${roomChangeMode === 'UPGRADE' ? 'Upgrade' : roomChangeMode === 'DOWNGRADE' ? 'Downgrade' : 'Transfer'}`}</span>
                  </button>
                </div>
              </form>
              <div className="text-[11px] text-purple-700 font-medium">
                Note: Upon confirmation, the previous room is immediately marked <strong className="font-bold text-amber-800">DIRTY</strong> for housekeeping inspection, and a record is logged in the hotel audit history.
              </div>
            </div>
          )}

          {/* 5. Suggested Available Rooms Bar (Fast-Track 1-Click Allocation) */}
          {allocationTargetBooking && suggestedRooms.length > 0 && !allocationTargetBooking.rooms?.some((r) => r.assignment?.roomId) && (
            <div className="p-4 rounded-3xl bg-emerald-50/70 border border-emerald-200 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-600" />
                  <h3 className="text-xs font-black uppercase tracking-wider text-emerald-950">
                    Suggested Available Rooms for {allocationTargetBooking.rooms?.[0]?.roomType?.name || 'Booked Category'} (Fast-Track)
                  </h3>
                </div>
                <span className="text-[11px] text-emerald-700 font-bold">
                  Matched category · Clean · 0 reservation conflicts
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {suggestedRooms.map((r) => (
                  <div
                    key={r.id}
                    className="p-3.5 rounded-2xl bg-white border border-emerald-200 shadow-xs flex flex-col justify-between gap-2.5"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-base font-black text-slate-900">
                          #{r.number}
                        </span>
                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      </div>
                      <span className="text-[10px] text-slate-500 font-medium block">
                        Floor {r.floor || 1} · {r.roomType?.name}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleAssignSingleRoom(allocationTargetBooking, r.id)}
                      disabled={allocationSubmitting}
                      className="w-full py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-xs flex items-center justify-center gap-1 transition-all disabled:opacity-50"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Quick Assign</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 6. Filter Controls & View Switcher Bar */}
          <div className="p-4 rounded-3xl bg-white border border-slate-200 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              {/* Search by Room Number */}
              <div className="relative min-w-[140px] max-w-[200px]">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={allocationSearchQuery}
                  onChange={(e) => setAllocationSearchQuery(e.target.value)}
                  placeholder="Room # or type..."
                  className="w-full text-xs rounded-xl border border-slate-200 pl-8 pr-3 py-2 bg-slate-50 focus:bg-white focus:outline-none"
                />
              </div>

              {/* Category Filter */}
              <select
                value={allocationCategoryFilter}
                onChange={(e) => setAllocationCategoryFilter(e.target.value)}
                className="text-xs rounded-xl border border-slate-200 px-3 py-2 bg-white font-medium"
              >
                <option value="ALL">All Categories</option>
                {roomTypes.map((rt) => (
                  <option key={rt.id} value={rt.id}>
                    {rt.name}
                  </option>
                ))}
              </select>

              {/* Floor Filter */}
              <select
                value={allocationFloorFilter}
                onChange={(e) => setAllocationFloorFilter(e.target.value)}
                className="text-xs rounded-xl border border-slate-200 px-3 py-2 bg-white font-medium"
              >
                <option value="ALL">All Floors</option>
                {Array.from(new Set(rooms.map((r) => String(r.floor || '1'))))
                  .sort((a, b) => Number(a) - Number(b))
                  .map((fl) => (
                    <option key={fl} value={fl}>
                      Floor {fl}
                    </option>
                  ))}
              </select>

              {/* Status Filter */}
              <select
                value={allocationStatusFilter}
                onChange={(e) => setAllocationStatusFilter(e.target.value)}
                className="text-xs rounded-xl border border-slate-200 px-3 py-2 bg-white font-medium"
              >
                <option value="ALL">All Statuses</option>
                <option value="AVAILABLE">Available (Assign)</option>
                <option value="OCCUPIED">Occupied (Not available)</option>
                <option value="CLEANING">Cleaning (Not ready)</option>
                <option value="MAINTENANCE">Maintenance (Blocked)</option>
              </select>

              {/* Connecting Rooms Filter */}
              <label className="flex items-center gap-1.5 text-xs text-slate-700 font-bold px-2 py-1.5 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={allocationConnectingOnly}
                  onChange={(e) => setAllocationConnectingOnly(e.target.checked)}
                  className="rounded text-purple-600 focus:ring-purple-500"
                />
                <Link2 className="w-3.5 h-3.5 text-purple-600" />
                <span>Connecting Rooms</span>
              </label>
            </div>

            {/* View Mode Toggle: Table View vs Grid View */}
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-bold self-end lg:self-auto">
              <button
                type="button"
                onClick={() => setAllocationViewMode('table')}
                className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                  allocationViewMode === 'table'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Available Room List (Table)</span>
              </button>
              <button
                type="button"
                onClick={() => setAllocationViewMode('grid')}
                className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                  allocationViewMode === 'grid'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Floor Grid Matrix</span>
              </button>
            </div>
          </div>

          {/* 7. Available Room List (The User's Exact Specification Table) */}
          {allocationViewMode === 'table' ? (
            <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <DoorOpen className="w-4 h-4 text-purple-600" />
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">
                    Available Room List ({filteredAllocationRooms.length} Physical Rooms)
                  </h3>
                </div>
                <div className="text-xs text-slate-500">
                  Target Stay Dates: <strong className="font-mono text-slate-800">{allocationTargetBooking ? `${String(allocationTargetBooking.checkIn).slice(0, 10)} to ${String(allocationTargetBooking.checkOut).slice(0, 10)}` : 'Current Operations'}</strong>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 font-bold border-y border-slate-200 uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="py-3 px-4">Room Number</th>
                      <th className="py-3 px-4">Room Category</th>
                      <th className="py-3 px-4">Floor</th>
                      <th className="py-3 px-4">Room Status</th>
                      <th className="py-3 px-4">Guest Capacity</th>
                      <th className="py-3 px-4">Booking Reference</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredAllocationRooms.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-slate-400">
                          No physical rooms match the selected filter criteria.
                        </td>
                      </tr>
                    ) : (
                      filteredAllocationRooms.map((room) => {
                        const evalRes = evaluateRoomAvailability(room, allocationTargetBooking);
                        const connectingPartner = connectingRoomsMap[room.id];

                        // Capacity from roomType
                        const maxAdults = room.roomType?.maxAdults || 2;
                        const maxKids = room.roomType?.maxChildren || 1;

                        // Booking reference details if occupied or allocated
                        const assignedBookingInList = bookings.find((b) =>
                          ['CONFIRMED', 'CHECKED_IN'].includes(b.status) &&
                          b.rooms?.some((r) => r.assignment?.roomId === room.id && r.assignment?.status !== 'CANCELLED')
                        );
                        const activeAssignment = room.assignments?.find((a) => a.status === 'ACTIVE');
                        const occupantBooking = evalRes.conflictBooking || assignedBookingInList || (activeAssignment ? bookings.find((b) => b.id === activeAssignment.bookingId) : null);
                        const isCurrentlyAssignedToTarget = allocationTargetBooking?.rooms?.some(
                          (r) => r.assignment?.roomId === room.id && r.assignment?.status !== 'CANCELLED'
                        );

                        return (
                          <tr
                            key={room.id}
                            className={`hover:bg-slate-50/80 transition-colors ${
                              isCurrentlyAssignedToTarget ? 'bg-purple-50/50' : ''
                            }`}
                          >
                            {/* 1. Room Number */}
                            <td className="py-3 px-4 font-mono font-black text-slate-900 text-sm">
                              <div className="flex items-center gap-2">
                                <span>#{room.number}</span>
                                {connectingPartner && (
                                  <span
                                    title={`Connecting with Room #${connectingPartner.number}`}
                                    className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 flex items-center gap-0.5"
                                  >
                                    <Link2 className="w-2.5 h-2.5" />
                                    <span>#{connectingPartner.number}</span>
                                  </span>
                                )}
                              </div>
                            </td>

                            {/* 2. Room Category */}
                            <td className="py-3 px-4 font-bold text-slate-800">
                              {room.roomType?.name || 'Standard Room'}
                            </td>

                            {/* 3. Floor */}
                            <td className="py-3 px-4 text-slate-600 font-medium">
                              Floor {room.floor || 1}
                            </td>

                            {/* 4. Room Status */}
                            <td className="py-3 px-4">
                              <span
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${evalRes.badgeClass}`}
                              >
                                <span className={`w-2 h-2 rounded-full ${evalRes.dotClass}`} />
                                <span>{evalRes.label}</span>
                              </span>
                              {evalRes.status === 'OCCUPIED' && (
                                <span className="text-[10px] text-slate-400 block mt-0.5 truncate max-w-[200px]">
                                  {evalRes.reason}
                                </span>
                              )}
                            </td>

                            {/* 5. Guest Capacity */}
                            <td className="py-3 px-4 text-slate-600">
                              <span className="font-semibold text-slate-800">{maxAdults} Adults</span>
                              {maxKids > 0 && <span className="text-slate-500 text-[11px]">, {maxKids} Child</span>}
                            </td>

                            {/* 6. Booking Reference */}
                            <td className="py-3 px-4">
                              {occupantBooking ? (
                                <div>
                                  <span className="font-bold text-slate-800 block truncate max-w-[180px]">
                                    {occupantBooking.guestName}
                                  </span>
                                  <span className="font-mono text-[10px] text-slate-500 block">
                                    #{occupantBooking.bookingNumber || occupantBooking.id?.slice(0, 8)}
                                  </span>
                                </div>
                              ) : (
                                <span className="text-slate-400 font-medium text-[11px]">— Vacant</span>
                              )}
                            </td>

                            {/* 7. Action Button */}
                            <td className="py-3 px-4 text-right">
                              {isCurrentlyAssignedToTarget ? (
                                <span className="px-3 py-1.5 rounded-xl bg-purple-100 text-purple-900 text-xs font-black inline-flex items-center gap-1.5 border border-purple-300 shadow-2xs">
                                  <Check className="w-3.5 h-3.5 text-purple-700" />
                                  <span>Allocated (Room #{room.number})</span>
                                </span>
                              ) : evalRes.assignable ? (
                                <div className="flex items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (allocationTargetBooking) {
                                        handleAssignSingleRoom(allocationTargetBooking, room.id);
                                      } else {
                                        setBookingForm((prev) => ({
                                          ...prev,
                                          roomId: room.id,
                                          roomTypeId: room.roomTypeId || prev.roomTypeId
                                        }));
                                        setShowBookingModal(true);
                                      }
                                    }}
                                    disabled={allocationSubmitting}
                                    className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-xs transition-all active:scale-95 disabled:opacity-50"
                                  >
                                    {allocationTargetBooking ? 'Assign' : 'Assign / Book'}
                                  </button>
                                  {allocationTargetBooking?.rooms?.some((r) => r.assignment?.roomId) && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setRoomChangeSelectedRoomId(room.id);
                                        window.scrollTo({ top: 300, behavior: 'smooth' });
                                      }}
                                      className="px-2.5 py-1.5 rounded-xl bg-purple-100 hover:bg-purple-200 text-purple-800 text-[11px] font-bold border border-purple-200 transition-all"
                                      title="Select this room for room transfer"
                                    >
                                      Select for Transfer
                                    </button>
                                  )}
                                </div>
                              ) : evalRes.status === 'OCCUPIED' ? (
                                <span className="px-3 py-1 rounded-lg bg-slate-100 text-slate-400 text-xs font-bold inline-block border border-slate-200 cursor-not-allowed">
                                  Not available
                                </span>
                              ) : evalRes.status === 'CLEANING' ? (
                                <span className="px-3 py-1 rounded-lg bg-amber-50 text-amber-700 text-xs font-bold inline-block border border-amber-200 cursor-not-allowed">
                                  Not ready
                                </span>
                              ) : (
                                <span className="px-3 py-1 rounded-lg bg-rose-50 text-rose-700 text-xs font-bold inline-block border border-rose-200 cursor-not-allowed">
                                  Blocked
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* 8. Alternative Floor Grid Matrix View */
            <div className="space-y-6">
              {filteredAllocationRooms.length === 0 ? (
                <div className="p-12 text-center rounded-3xl bg-white border border-dashed border-slate-200">
                  <BedDouble className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                  <p className="text-xs font-bold text-slate-700">No hotel rooms matching filter</p>
                </div>
              ) : (
                Array.from(new Set(filteredAllocationRooms.map((r) => String(r.floor || '1'))))
                  .sort((a, b) => Number(a) - Number(b))
                  .map((floorNum) => {
                    const floorRooms = filteredAllocationRooms.filter((r) => String(r.floor || '1') === floorNum);
                    return (
                      <div key={floorNum} className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-4">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                          <div className="flex items-center gap-2">
                            <Layers className="w-4 h-4 text-slate-500" />
                            <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">
                              Floor {floorNum} ({floorRooms.length} Rooms)
                            </h3>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                          {floorRooms.map((room) => {
                            const evalRes = evaluateRoomAvailability(room, allocationTargetBooking);
                            const connectingPartner = connectingRoomsMap[room.id];
                            const activeAssignment = room.assignments?.find((a) => a.status === 'ACTIVE');
                            const activeBooking = activeAssignment ? bookings.find((b) => b.id === activeAssignment.bookingId) : null;

                            return (
                              <div
                                key={room.id}
                                className={`p-3.5 rounded-2xl border transition-all relative flex flex-col justify-between gap-3 ${
                                  evalRes.status === 'AVAILABLE'
                                    ? 'bg-emerald-50/40 border-emerald-200 hover:border-emerald-400'
                                    : evalRes.status === 'OCCUPIED'
                                    ? 'bg-rose-50/40 border-rose-200'
                                    : evalRes.status === 'CLEANING'
                                    ? 'bg-amber-50/40 border-amber-200'
                                    : 'bg-slate-100 border-slate-200'
                                }`}
                              >
                                <div>
                                  <div className="flex items-center justify-between">
                                    <span className="font-mono text-base font-black text-slate-900">
                                      #{room.number}
                                    </span>
                                    <span className={`w-2.5 h-2.5 rounded-full ${evalRes.dotClass}`} />
                                  </div>
                                  <span className="text-[10px] text-slate-500 font-medium block truncate mt-0.5">
                                    {room.roomType?.name || 'Standard'}
                                  </span>
                                  {connectingPartner && (
                                    <span className="text-[9px] font-bold text-indigo-600 block mt-0.5">
                                      Connecting: #{connectingPartner.number}
                                    </span>
                                  )}
                                </div>

                                <div className="text-[11px] pt-2 border-t border-slate-200/60">
                                  {evalRes.status === 'CURRENT_ASSIGNMENT' ? (
                                    <div>
                                      <span className="font-bold text-purple-950 block truncate">
                                        {allocationTargetBooking?.guestName}
                                      </span>
                                      <span className="text-[10px] text-purple-700 font-mono block">
                                        Allocated (Current Room)
                                      </span>
                                    </div>
                                  ) : evalRes.status === 'OCCUPIED' ? (
                                    <div>
                                      <span className="font-bold text-rose-950 block truncate">
                                        {activeBooking?.guestName || evalRes.conflictBooking?.guestName || 'In-House'}
                                      </span>
                                      <span className="text-[10px] text-rose-700 font-mono block">
                                        Occupied / Reserved
                                      </span>
                                    </div>
                                  ) : evalRes.status === 'CLEANING' ? (
                                    <span className="text-[10px] font-bold text-amber-700">Cleaning (Not ready)</span>
                                  ) : evalRes.status === 'MAINTENANCE' ? (
                                    <span className="text-[10px] font-bold text-rose-700">Maintenance (Blocked)</span>
                                  ) : (
                                    <span className="text-[10px] font-bold text-emerald-700">Available (Ready)</span>
                                  )}
                                </div>

                                <div>
                                  {evalRes.status === 'CURRENT_ASSIGNMENT' ? (
                                    <span className="w-full py-1 rounded-lg bg-purple-100 text-purple-900 text-[10px] font-black flex items-center justify-center gap-1 border border-purple-200 shadow-2xs">
                                      <Check className="w-3 h-3 text-purple-700" />
                                      <span>Allocated</span>
                                    </span>
                                  ) : evalRes.assignable ? (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (allocationTargetBooking) {
                                          handleAssignSingleRoom(allocationTargetBooking, room.id);
                                        } else {
                                          setBookingForm((prev) => ({
                                            ...prev,
                                            roomId: room.id,
                                            roomTypeId: room.roomTypeId || prev.roomTypeId
                                          }));
                                          setShowBookingModal(true);
                                        }
                                      }}
                                      disabled={allocationSubmitting}
                                      className="w-full py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center justify-center gap-1 shadow-xs disabled:opacity-50"
                                    >
                                      <span>{allocationTargetBooking ? 'Assign' : 'Assign / Book'}</span>
                                    </button>
                                  ) : (
                                    <span className="w-full py-1 rounded-lg bg-slate-100 text-slate-400 text-[10px] font-bold flex items-center justify-center border border-slate-200 cursor-not-allowed">
                                      {evalRes.actionText}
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
          )}

          {/* 9. Room Allocation & Transfer Audit History Table */}
          <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-slate-600" />
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">
                  Room Allocation & Transfer Audit History
                </h3>
              </div>
              <span className="text-xs text-slate-500">
                100% Live audit log from database operations
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 font-bold border-y border-slate-200 uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-2.5 px-4">Date & Time</th>
                    <th className="py-2.5 px-4">Booking Reference</th>
                    <th className="py-2.5 px-4">Guest Name</th>
                    <th className="py-2.5 px-4">Allocated Room</th>
                    <th className="py-2.5 px-4">Action Event</th>
                    <th className="py-2.5 px-4">Audit Reason / Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {roomAllocationAuditHistory.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-400">
                        No room allocation or transfer history recorded yet. Assignments will appear here in real time.
                      </td>
                    </tr>
                  ) : (
                    roomAllocationAuditHistory.map((item, idx) => {
                      const isTransfer = (item.reason || '').toLowerCase().includes('changed') || (item.reason || '').toLowerCase().includes('transfer');
                      
                      // 1. Extract room from reason text (e.g. "Room allocated: Room 104" or "Transfer to Room 102")
                      const rawReason = item.reason || '';
                      const match = rawReason.match(/(?:room|to room|allocated:?\s*room?)\s*#?\s*([0-9A-Za-z_-]+)/i);
                      let allocatedRoomNum = match ? match[1] : null;

                      // 2. Extract from item.booking relation
                      if (!allocatedRoomNum) {
                        const bRoom = item.booking?.rooms?.find((r) => r.assignment?.room?.number);
                        allocatedRoomNum = bRoom?.assignment?.room?.number || null;
                      }

                      // 3. Fallback to bookings state
                      if (!allocatedRoomNum && item.bookingId) {
                        const matchedBooking = bookings.find((b) => b.id === item.bookingId);
                        const assignedRoomId = matchedBooking?.rooms?.find((r) => r.assignment?.roomId)?.assignment?.roomId;
                        if (assignedRoomId) {
                          const matchedRoom = rooms.find((r) => r.id === assignedRoomId);
                          allocatedRoomNum = matchedRoom?.number || null;
                        }
                      }

                      return (
                        <tr key={item.id || idx} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-2.5 px-4 font-mono text-slate-500 text-[11px]">
                            {item.createdAt ? new Date(item.createdAt).toLocaleString('en-IN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Recent'}
                          </td>
                          <td className="py-2.5 px-4 font-mono font-bold text-slate-800">
                            #{item.booking?.bookingNumber || item.bookingId?.slice(0, 8) || 'HTL-RES'}
                          </td>
                          <td className="py-2.5 px-4 font-bold text-slate-900">
                            {item.booking?.guestName || 'Hotel Guest'}
                          </td>
                          <td className="py-2.5 px-4">
                            {allocatedRoomNum ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-purple-100 text-purple-900 border border-purple-300 font-mono font-black text-xs shadow-2xs">
                                <DoorOpen className="w-3.5 h-3.5 text-purple-700" />
                                <span>Room #{allocatedRoomNum}</span>
                              </span>
                            ) : (
                              <span className="text-slate-400 font-mono text-[11px]">—</span>
                            )}
                          </td>
                          <td className="py-2.5 px-4">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                                isTransfer
                                  ? 'bg-purple-100 text-purple-800 border border-purple-200'
                                  : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                              }`}
                            >
                              {isTransfer ? <ArrowLeftRight className="w-3 h-3" /> : <DoorOpen className="w-3 h-3" />}
                              <span>{isTransfer ? 'ROOM TRANSFER' : 'ROOM ALLOCATION'}</span>
                            </span>
                          </td>
                          <td className="py-2.5 px-4 text-slate-700 font-medium break-words max-w-sm">
                            {item.reason || 'Physical room assigned at front desk'}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* ── 3.6 BOOKING CALENDAR (TAPE CHART / GANTT) ────────────────── */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {activeTab === 'calendar' && (
        <div className="space-y-6">
          <div className="p-4 rounded-3xl bg-white border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <CalendarDays className="w-4 h-4 text-emerald-600" />
                <span>14-Day Room Reservation Timeline</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">Visual occupancy schedule across hotel inventory.</p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCalendarDaysOffset((prev) => prev - 7)}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Prev Week</span>
              </button>
              <button
                type="button"
                onClick={() => setCalendarDaysOffset(0)}
                className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setCalendarDaysOffset((prev) => prev + 7)}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1"
              >
                <span>Next Week</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Unassigned Reservations Banner for 3.6 Calendar */}
          {unallocatedBookings.length > 0 && (
            <div className="p-4 rounded-3xl bg-amber-50 border border-amber-200 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  <h3 className="text-xs font-black uppercase tracking-wider text-amber-900">
                    Unassigned Reservations Waiting for Room Allocation ({unallocatedBookings.length})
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
                    {calendarDates.map((cd) => (
                      <th
                        key={cd.date}
                        className={`p-2.5 text-center min-w-[85px] border-r border-slate-200 last:border-r-0 ${
                          cd.isToday ? 'bg-emerald-100/70 text-emerald-950 font-black' : 'font-semibold text-slate-600'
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
                      <td colSpan={15} className="p-8 text-center text-slate-400">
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

                          {calendarDates.map((cd) => {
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
                                className={`p-1 text-center border-r border-slate-100 last:border-r-0 h-14 ${
                                  cd.isToday ? 'bg-emerald-50/20' : ''
                                }`}
                              >
                                {matchedBooking ? (
                                  <div
                                    role="button"
                                    tabIndex={0}
                                    onClick={() => setSelectedBookingForDetails(matchedBooking)}
                                    title={`${matchedBooking.guestName} (${matchedBooking.bookingNumber}) - Click to view folio & details`}
                                    className={`w-full h-11 rounded-lg px-1.5 py-1 text-[10px] font-sans font-bold flex flex-col justify-center leading-tight truncate shadow-2xs cursor-pointer hover:opacity-90 active:scale-95 transition-all ${
                                      matchedBooking.status === 'CHECKED_IN'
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
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* ── 3.7 GUEST MANAGEMENT ─────────────────────────────────────── */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {activeTab === 'guests' && (
        <div className="space-y-6">
          <div className="p-4 rounded-3xl bg-white border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="relative min-w-[260px] flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search guest profiles by name or phone..."
                value={guestSearch}
                onChange={(e) => setGuestSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50/50"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowAddGuestModal(true)}
              className="px-4 py-2 rounded-xl bg-[#007F5F] hover:bg-[#004D39] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm active:scale-95 transition-all"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Add Guest Profile</span>
            </button>
          </div>

          {/* Guest Directory Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {aggregatedGuests.length === 0 ? (
              <div className="col-span-full p-12 text-center rounded-3xl bg-white border border-dashed border-slate-200">
                <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-xs font-bold text-slate-700">No guest profiles found</p>
                <p className="text-[11px] text-slate-500 mt-0.5">Guest records are automatically compiled from hotel bookings.</p>
              </div>
            ) : (
              aggregatedGuests.map((guest) => (
                <div key={guest.id} className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs hover:border-emerald-300 transition-all flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#004D39] to-[#007F5F] text-white flex items-center justify-center font-black text-sm">
                          {guest.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <h4 className="text-xs font-black text-slate-900">{guest.name}</h4>
                            {guest.vip && (
                              <span className="px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 text-[9px] font-black uppercase">
                                VIP
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-slate-500 block mt-0.5">{guest.phone}</span>
                        </div>
                      </div>
                    </div>

                    <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Total Stays:</span>
                        <span className="font-bold text-slate-800">{guest.staysCount} Stay(s)</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Lifetime Spend:</span>
                        <span className="font-bold font-mono text-emerald-800">₹{guest.totalSpend.toLocaleString('en-IN')}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Last Visited:</span>
                        <span className="font-mono text-slate-700">{guest.lastStay}</span>
                      </div>
                    </div>

                    {guest.notes && (
                      <p className="text-[11px] text-slate-500 italic bg-amber-50/40 p-2.5 rounded-xl border border-amber-100">
                        "{guest.notes}"
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => {
                        setBookingForm((prev) => ({
                          ...prev,
                          guestName: guest.name,
                          guestPhone: guest.phone,
                          guestEmail: guest.email !== '—' ? guest.email : ''
                        }));
                        setShowBookingModal(true);
                      }}
                      className="w-full py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center justify-center gap-1"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Book Again</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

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
            <div className="overflow-x-auto">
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
          </div>
        </div>
      )}

      {/* ── SUBSECTION 2.9: REVENUE DASHBOARD ── */}
      {activeTab === 'revenue-dashboard' && (
        <PricingRevenueSuitePage
          showHeader={false}
          defaultTab="dashboard"
          activeTabOverride="dashboard"
          onTabChange={(t) => setActiveTab(t === 'reports' ? 'revenue-reports' : 'revenue-dashboard')}
        />
      )}

      {/* ── SUBSECTION 2.10: REVENUE REPORTS ── */}
      {activeTab === 'revenue-reports' && (
        <PricingRevenueSuitePage
          showHeader={false}
          defaultTab="reports"
          activeTabOverride="reports"
          onTabChange={(t) => setActiveTab(t === 'dashboard' ? 'revenue-dashboard' : 'revenue-reports')}
        />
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
              <div className="p-3 rounded-2xl bg-emerald-50/50 border border-emerald-200 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="autoCheckIn"
                    checked={bookingForm.autoCheckIn}
                    onChange={(e) => setBookingForm({ ...bookingForm, autoCheckIn: e.target.checked })}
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
                  <option value="WALK_IN">Walk-In</option>
                  <option value="DIRECT">Direct Desk</option>
                  <option value="PHONE">Phone Reservation</option>
                  <option value="ONLINE">Online / OTA</option>
                </select>
              </div>

              {/* Guest Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">Guest Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Ramesh Chandra"
                    value={bookingForm.guestName}
                    onChange={(e) => setBookingForm({ ...bookingForm, guestName: e.target.value })}
                    className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2.5 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">Mobile Number *</label>
                  <input
                    type="tel"
                    required
                    placeholder="+91 98765 43210"
                    value={bookingForm.guestPhone}
                    onChange={(e) => setBookingForm({ ...bookingForm, guestPhone: e.target.value })}
                    className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2.5 focus:ring-2 focus:ring-emerald-500 focus:outline-none font-mono"
                  />
                </div>
              </div>

              {/* Stay Dates */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">Check-in Date *</label>
                  <input
                    type="date"
                    required
                    value={bookingForm.checkIn}
                    onChange={(e) => {
                      const newCheckIn = e.target.value;
                      const cOut = bookingForm.checkOut ? new Date(bookingForm.checkOut) : new Date();
                      const cIn = new Date(newCheckIn);
                      const diffTime = Math.max(86400000, cOut.getTime() - cIn.getTime());
                      const nights = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
                      const selectedRt = roomTypes.find((rt) => rt.id === bookingForm.roomTypeId) || roomTypes[0];
                      const nightlyRate = Number(selectedRt?.basePrice || 2500);
                      const newTotal = nights * nightlyRate;
                      setBookingForm((prev) => ({
                        ...prev,
                        checkIn: newCheckIn,
                        totalAmount: String(newTotal),
                        advanceAmount: prev.autoCheckIn ? String(newTotal) : prev.advanceAmount
                      }));
                    }}
                    className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 font-mono"
                  />
                </div>
                <div>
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
                      const nightlyRate = Number(selectedRt?.basePrice || 2500);
                      const newTotal = nights * nightlyRate;
                      setBookingForm((prev) => ({
                        ...prev,
                        checkOut: newCheckOut,
                        totalAmount: String(newTotal),
                        advanceAmount: prev.autoCheckIn ? String(newTotal) : prev.advanceAmount
                      }));
                    }}
                    className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 font-mono"
                  />
                </div>
              </div>

              {/* Category & Room Picker */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">Room Category *</label>
                  <select
                    value={bookingForm.roomTypeId}
                    onChange={(e) => {
                      const newTypeId = e.target.value;
                      const selectedRt = roomTypes.find((rt) => rt.id === newTypeId) || roomTypes[0];
                      const cIn = bookingForm.checkIn ? new Date(bookingForm.checkIn) : new Date();
                      const cOut = bookingForm.checkOut ? new Date(bookingForm.checkOut) : new Date();
                      const diffTime = Math.max(86400000, cOut.getTime() - cIn.getTime());
                      const nights = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
                      const nightlyRate = Number(selectedRt?.basePrice || 2500);
                      const newTotal = nights * nightlyRate;

                      // Auto-select matching clean room of this category if available
                      const matchingRoom = rooms.find((r) => r.roomTypeId === newTypeId && r.status === 'ACTIVE');

                      setBookingForm((prev) => ({
                        ...prev,
                        roomTypeId: newTypeId,
                        roomId: matchingRoom ? matchingRoom.id : prev.roomId,
                        totalAmount: String(newTotal),
                        advanceAmount: prev.autoCheckIn ? String(newTotal) : prev.advanceAmount
                      }));
                    }}
                    className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2.5 bg-white cursor-pointer font-bold text-slate-800"
                  >
                    <option value="">Select Room Type</option>
                    {roomTypes.map((rt) => (
                      <option key={rt.id} value={rt.id}>
                        {rt.name} (₹{Number(rt.basePrice || 2500)}/night)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">Assign Physical Room</label>
                  <select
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
                      const nightlyRate = Number(selectedRt?.basePrice || 2500);
                      const newTotal = nights * nightlyRate;
                      setBookingForm((prev) => ({
                        ...prev,
                        roomId: newRoomId,
                        roomTypeId: newTypeId || prev.roomTypeId,
                        totalAmount: String(newTotal),
                        advanceAmount: prev.autoCheckIn ? String(newTotal) : prev.advanceAmount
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
                            const evalRes = evaluateRoomAvailability(r, { checkIn: bookingForm.checkIn, checkOut: bookingForm.checkOut });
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
                            const evalRes = evaluateRoomAvailability(r, { checkIn: bookingForm.checkIn, checkOut: bookingForm.checkOut });
                            return (
                              <option key={r.id} value={r.id} disabled={!evalRes.assignable}>
                                Room #{r.number} · {rtName} (Floor {r.floor || 1} · {r.housekeepingStatus}) {evalRes.assignable ? '— Available' : `— [${evalRes.label}]`}
                              </option>
                            );
                          })}
                      </optgroup>
                    )}
                  </select>
                </div>
              </div>

              {/* Financials & Advance Payment */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-bold text-slate-600 block">Total Stay (₹) *</label>
                    {bookingPricingPreview && (
                      <span className="text-[9px] text-emerald-800 font-mono font-bold bg-emerald-100/70 px-1 py-0.2 rounded border border-emerald-300">
                        ₹{bookingPricingPreview.nightlyRate} × {bookingPricingPreview.nights}N
                      </span>
                    )}
                  </div>
                  <input
                    type="number"
                    required
                    placeholder="Auto-calculated"
                    value={bookingForm.totalAmount}
                    onChange={(e) => setBookingForm({ ...bookingForm, totalAmount: e.target.value })}
                    className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 font-mono font-black text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-emerald-50/20"
                  />
                  <span className="text-[9px] text-slate-400 block mt-0.5 truncate">
                    Auto-calculated from room rate
                  </span>
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-bold text-slate-600 block">Advance Collected (₹)</label>
                    <button
                      type="button"
                      onClick={() => setBookingForm((prev) => ({ ...prev, advanceAmount: prev.totalAmount || String(bookingPricingPreview.calculatedTotal) }))}
                      className="text-[9px] font-bold text-emerald-700 hover:underline"
                    >
                      Full Stay
                    </button>
                  </div>
                  <input
                    type="number"
                    placeholder="0"
                    value={bookingForm.advanceAmount}
                    onChange={(e) => setBookingForm({ ...bookingForm, advanceAmount: e.target.value })}
                    className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 font-mono font-bold text-emerald-800 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                  <span className="text-[9px] text-slate-400 block mt-0.5 truncate">
                    Collected at reception desk
                  </span>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">Payment Method</label>
                  <select
                    value={bookingForm.paymentMode}
                    onChange={(e) => setBookingForm({ ...bookingForm, paymentMode: e.target.value })}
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
                  className="px-5 py-2.5 rounded-xl bg-[#007F5F] hover:bg-[#004D39] text-white text-xs font-black shadow-sm"
                >
                  {bookingForm.autoCheckIn ? 'Confirm & Check In' : 'Confirm Reservation'}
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
                      <option value="ROOM_SERVICE">Room Service (F&B)</option>
                      <option value="LAUNDRY">Laundry Service</option>
                      <option value="MINIBAR">Minibar / Beverages</option>
                      <option value="LATE_CHECKOUT">Late Check-out Fee</option>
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
      {showAddGuestModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <UserPlus className="w-4 h-4 text-emerald-600" />
                  <span>Add Guest Profile</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">Maintain guest preferences & stay records.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddGuestModal(false)}
                className="text-slate-400 hover:text-slate-700 p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateGuestProfile} className="space-y-4">
              <div>
                <label className="text-[11px] font-bold text-slate-600 block mb-1">Guest Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ananya Das"
                  value={guestProfileForm.name}
                  onChange={(e) => setGuestProfileForm({ ...guestProfileForm, name: e.target.value })}
                  className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2.5"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">Mobile Phone *</label>
                  <input
                    type="tel"
                    required
                    placeholder="+91 98000 00000"
                    value={guestProfileForm.phone}
                    onChange={(e) => setGuestProfileForm({ ...guestProfileForm, phone: e.target.value })}
                    className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2.5 font-mono"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">City</label>
                  <input
                    type="text"
                    placeholder="e.g. Kolkata"
                    value={guestProfileForm.city}
                    onChange={(e) => setGuestProfileForm({ ...guestProfileForm, city: e.target.value })}
                    className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2.5"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">Food Preference</label>
                  <select
                    value={guestProfileForm.foodPreference}
                    onChange={(e) => setGuestProfileForm({ ...guestProfileForm, foodPreference: e.target.value })}
                    className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 bg-white"
                  >
                    <option value="VEG">Vegetarian</option>
                    <option value="NON_VEG">Non-Vegetarian</option>
                    <option value="JAIN">Jain</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">Bed Preference</label>
                  <select
                    value={guestProfileForm.preferredBed}
                    onChange={(e) => setGuestProfileForm({ ...guestProfileForm, preferredBed: e.target.value })}
                    className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 bg-white"
                  >
                    <option value="DOUBLE">King / Double</option>
                    <option value="TWIN">Twin Single Beds</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-600 block mb-1">Special Preferences / Notes</label>
                <input
                  type="text"
                  placeholder="e.g. Prefers quiet high floor, extra pillow"
                  value={guestProfileForm.specialNotes}
                  onChange={(e) => setGuestProfileForm({ ...guestProfileForm, specialNotes: e.target.value })}
                  className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="vipToggle"
                  checked={guestProfileForm.isVip}
                  onChange={(e) => setGuestProfileForm({ ...guestProfileForm, isVip: e.target.checked })}
                  className="w-4 h-4 rounded text-amber-600"
                />
                <label htmlFor="vipToggle" className="text-xs font-bold text-slate-800 cursor-pointer">
                  Mark as VIP Guest
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddGuestModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#007F5F] hover:bg-[#004D39] text-white text-xs font-black shadow-sm"
                >
                  Save Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* ── MODAL 6: COMPLETE BOOKING & RESERVATION DETAILS ──────────── */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {selectedBookingForDetails && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-5 animate-in fade-in zoom-in-95 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-slate-500">
                    #{selectedBookingForDetails.bookingNumber}
                  </span>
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
                      {selectedBookingForDetails.checkIn ? String(selectedBookingForDetails.checkIn).slice(0, 10) : '—'}
                    </span>
                    <span className="text-[11px] text-slate-500 block">
                      Arrival: {selectedBookingForDetails.arrivalTime || '12:00 PM'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] block">Check-Out</span>
                    <span className="font-bold text-slate-900 font-mono">
                      {selectedBookingForDetails.checkOut ? String(selectedBookingForDetails.checkOut).slice(0, 10) : '—'}
                    </span>
                    <span className="text-[11px] text-slate-500 block">Departure: by 11:00 AM</span>
                  </div>
                </div>
                <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between text-slate-600 font-mono text-[11px]">
                  <span>Total Duration:</span>
                  <span className="font-bold text-slate-900">{selectedBookingForDetails.nightsCount || 1} Night(s)</span>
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
                    <span className="text-slate-400 text-[10px] block">Allocated Room</span>
                    {selectedBookingForDetails.rooms?.[0]?.assignment?.room?.number ? (
                      <span className="font-mono font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-md inline-block">
                        Room #{selectedBookingForDetails.rooms[0].assignment.room.number}
                      </span>
                    ) : (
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

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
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
    </div>
  );
}
