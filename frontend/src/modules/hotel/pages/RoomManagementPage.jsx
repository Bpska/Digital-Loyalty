import RoomSetupDialog from '../components/RoomSetupDialog';
import CategoryMediaGallery from '../components/CategoryMediaGallery';
import HotelMedia from '../components/HotelMedia';
import { categorySummary } from '../utils/categorySummary';
import { createSecureId } from '@/shared/utils/secureId';
import CopyRoomDialog from '../components/CopyRoomDialog';
import RoomStatusMenu from '../components/RoomStatusMenu';
import { countSuffix } from '@/shared/utils/countDisplay';
import CountBadge from '@/shared/components/ui/CountBadge';
import HotelNavHeader from '../components/HotelNavHeader';
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  BedDouble,
  Layers,
  CalendarDays,
  Sparkles,
  Wrench,
  ClipboardCheck,
  Plus,
  PlusCircle,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Trash2,
  Edit2,
  RefreshCw,
  DoorOpen,
  Wifi,
  Tv,
  Coffee,
  Bath,
  Sliders,
  X,
  Building,
  Check,
  Eye,
  ShieldAlert,
  ArrowRight,
  ShieldCheck,
  DollarSign,
  Calendar,
  Tag,
  Camera,
  FileText,
  UserCheck,
  Info,
  ImagePlus,
  Video,
  Images,
  Copy
} from 'lucide-react';
import { hotelApi } from '@/modules/hotel/api/hotelApi';
import { isRoomOperationallyReady } from '../utils/roomAllocation';
import { safeErrorMessage } from '@/core/api/apiError';
import { useAuthStore } from '@/shared/store/authStore';
import PricingRevenueSuitePage from './PricingRevenueSuitePage';
import ExtraPaxAddonsPage from './ExtraPaxAddonsPage';
import { extractPhotoUrls, fetchBranchHighlightPhotos, updateBranchHighlightPhotos } from '@/shared/utils/highlightsHelper';

const TAB_TO_ROUTE = {
  'manage-rooms': '/hotel/rooms',
  'room-types': '/hotel/room-types',
  availability: '/hotel/room-availability',
  housekeeping: '/hotel/housekeeping',
  maintenance: '/hotel/room-maintenance',
  inspection: '/hotel/room-inspection',
  'room-pricing': '/hotel/room-pricing',
  seasonal: '/hotel/seasonal-pricing',
  discounts: '/hotel/discounts-packages',
};

export default function RoomManagementPage({ defaultTab = 'manage-rooms' }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const tabFromQuery = searchParams.get('tab');
  const requestedTab = tabFromQuery === 'types' ? 'room-types'
    : tabFromQuery === 'rooms' ? 'manage-rooms' : tabFromQuery;
  const activeTab = Object.hasOwn(TAB_TO_ROUTE, requestedTab) ? requestedTab : defaultTab;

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

  // Core Hotel Property State
  const [properties, setProperties] = useState([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('klyro_selected_hotel_property_id') || '';
    }
    return '';
  });
  const roomManagementRequest = useRef(0);

  // Data Collections (Pure database records only)
  const [rooms, setRooms] = useState([]);
  const [roomTypes, setRoomTypes] = useState([]);
  const [categoryGallery, setCategoryGallery] = useState(null);
  const [operationsData, setOperationsData] = useState(null);
  const roomSchedule = useMemo(() => {
    const now = Date.now();
    return new Map((operationsData?.rooms || []).map(room => {
      const assignments = room.assignments || [];
      const inHouse = assignments.find(item => item.status === 'ACTIVE' && item.booking?.status === 'CHECKED_IN');
      const next = assignments.filter(item => item.status === 'ACTIVE' && item.booking?.status === 'CONFIRMED' && item.booking.scheduledCheckIn && Date.parse(item.booking.scheduledCheckOut) > now)
        .sort((a, b) => Date.parse(a.booking.scheduledCheckIn) - Date.parse(b.booking.scheduledCheckIn))[0];
      const turnoverUntil = assignments.reduce((latest, item) => item.status === 'RELEASED' && item.hourly && item.releasedAt
        ? Math.max(latest, Date.parse(item.releasedAt) + (item.booking?.hourlyBufferMinutes || 0) * 60000) : latest, 0);
      return [room.id, { inHouse, next, turnoverUntil: turnoverUntil > now ? turnoverUntil : null }];
    }));
  }, [operationsData]);
  const scheduleTime = value => new Intl.DateTimeFormat('en-IN', {
    timeZone: operationsData?.property?.timeZone || 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short',
  }).format(new Date(value));
  const scheduleLabel = roomId => {
    const schedule = roomSchedule.get(roomId);
    if (schedule?.inHouse) {
      const { scheduledCheckOut, hourlyBufferMinutes } = schedule.inHouse.booking;
      if (!scheduledCheckOut) return 'Guest in house';
      if (Date.parse(scheduledCheckOut) <= Date.now()) return `Guest in house · checkout due ${scheduleTime(scheduledCheckOut)}`;
      return `Guest in house · turnover after ${scheduleTime(Date.parse(scheduledCheckOut) + (hourlyBufferMinutes || 0) * 60000)}`;
    }
    if (schedule?.turnoverUntil) return `Turnover buffer until ${scheduleTime(schedule.turnoverUntil)}`;
    if (schedule?.next) return `Next hourly arrival ${scheduleTime(schedule.next.booking.scheduledCheckIn)}`;
    return '';
  };
  const [housekeepingTasks, setHousekeepingTasks] = useState([]);
  const [maintenanceTickets, setMaintenanceTickets] = useState([]);
  const [disputeClaims, setDisputeClaims] = useState([]);

  const showNotice = (msg, type = 'success') => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 4500);
  };

  // ── Master Data Loader ─────────────────────────────────────────────
  const loadRoomManagementData = useCallback(async (targetPropId) => {
    const request = ++roomManagementRequest.current;
    setLoading(true);
    setError('');
    try {
      const props = await hotelApi.getProperties();
      if (request !== roomManagementRequest.current) return;
      const list = Array.isArray(props) ? props : (props?.data || []);
      setProperties(list);

      const cachedPropId = typeof window !== 'undefined' ? localStorage.getItem('klyro_selected_hotel_property_id') : '';
      const listedProperty = list.find(property => property.id === targetPropId)
        || list.find(property => property.id === cachedPropId)
        || list[0];
      const propId = listedProperty?.id || '';
      setSelectedPropertyId(propId);
      if (propId) {
        if (typeof window !== 'undefined') {
          localStorage.setItem('klyro_selected_hotel_property_id', propId);
        }

        // Parallel fetch of real database records
        const [detailedProp, ops, hkTasks, maintTickets, disputes] = await Promise.all([
          hotelApi.getProperty(propId).catch(error => {
            if (Array.isArray(listedProperty.roomTypes)) return listedProperty;
            throw error;
          }),
          hotelApi.getOperationsDashboard(propId).catch(() => null),
          hotelApi.getHousekeepingBoard(propId).catch(() => []),
          hotelApi.getMaintenance(propId).catch(() => []),
          hotelApi.getDisputes(propId).catch(() => [])
        ]);

        if (request !== roomManagementRequest.current) return;
        const resolvedProp = [detailedProp, detailedProp?.data, listedProperty]
          .find(property => Array.isArray(property?.roomTypes));
        if (!resolvedProp) throw new Error('Could not load room categories for this property.');

        setOperationsData(ops);
        setHousekeepingTasks(Array.isArray(hkTasks) ? hkTasks : (hkTasks?.data || []));
        setMaintenanceTickets(Array.isArray(maintTickets) ? maintTickets : (maintTickets?.data || []));
        setDisputeClaims(Array.isArray(disputes) ? disputes : (disputes?.data || []));

        // Extract Room Types directly from DB
        const rawTypes = resolvedProp.roomTypes;
        const rTypes = rawTypes.map((rt) => {
          const assets = Array.isArray(rt.mediaAssets) ? rt.mediaAssets.filter(m => !m.roomId) : [];
          const propAssets = Array.isArray(resolvedProp?.mediaAssets)
            ? resolvedProp.mediaAssets.filter((m) => m.roomTypeId === rt.id && !m.roomId)
            : [];
          const merged = assets.length > 0 ? assets : propAssets;
          return {
            ...rt,
            mediaAssets: merged,
          };
        });
        setRoomTypes(rTypes);
        setAddRoomForm(prev => ({
          ...prev,
          roomTypeId: rTypes.some(rt => rt.id === prev.roomTypeId) ? prev.roomTypeId : (rTypes[0]?.id || ''),
        }));

        // Flatten physical rooms from property & roomTypes
        const rawRooms = [];
        if (Array.isArray(rTypes)) {
          rTypes.forEach((rt) => {
            if (Array.isArray(rt.rooms)) {
              rt.rooms.forEach((r) => {
                rawRooms.push({
                  id: r.id,
                  propertyId: r.propertyId || propId,
                  number: r.number,
                  floor: r.floor || '1',
                  roomTypeId: rt.id,
                  roomTypeName: rt.name,
                  bedType: rt.bedType || 'KING',
                  maxOccupancy: rt.maxOccupancy || 2,
                  maxAdults: rt.maxAdults || 2,
                  maxChildren: rt.maxChildren || 0,
                  amenityCodes: r.amenityCodes,
                  usesOwnMedia: Boolean(r.usesOwnMedia),
                  mediaAssets: r.usesOwnMedia ? r.mediaAssets || [] : rt.mediaAssets || [],
                  status: r.status || 'ACTIVE',
                  housekeepingStatus: r.housekeepingStatus || 'CLEAN',
                  updatedAt: r.updatedAt
                });
              });
            }
          });
        }
        // Fallback to ops.rooms if property.roomTypes was empty
        if (rawRooms.length === 0 && Array.isArray(ops?.rooms)) {
          ops.rooms.forEach((r) => {
            const matchedType = rTypes.find((rt) => rt.id === r.roomTypeId);
            const usesOwnMedia = Boolean(r.usesOwnMedia);
            rawRooms.push({
              id: r.id,
              propertyId: propId,
              number: r.number,
              floor: r.floor || '1',
              roomTypeId: r.roomTypeId,
              roomTypeName: matchedType?.name || r.roomType?.name || 'Standard Room',
              bedType: matchedType?.bedType || r.roomType?.bedType || 'KING',
              maxOccupancy: matchedType?.maxOccupancy || r.roomType?.maxOccupancy || 2,
              maxAdults: matchedType?.maxAdults || r.roomType?.maxAdults || 2,
              maxChildren: matchedType?.maxChildren || r.roomType?.maxChildren || 0,
              amenityCodes: r.amenityCodes ?? matchedType?.amenities?.map((a) => a.amenity?.code).filter(Boolean),
              usesOwnMedia,
              mediaAssets: usesOwnMedia ? (r.mediaAssets || []) : (matchedType?.mediaAssets || r.mediaAssets || []),
              status: r.status || 'ACTIVE',
              housekeepingStatus: r.housekeepingStatus || 'CLEAN',
              assignments: r.assignments || [],
              updatedAt: r.updatedAt
            });
          });
        }

        // Sort rooms naturally by room number
        setRooms(rawRooms.sort((a, b) => a.number.localeCompare(b.number, undefined, { numeric: true })));
      } else {
        setRoomTypes([]);
        setRooms([]);
        setOperationsData(null);
        setHousekeepingTasks([]);
        setMaintenanceTickets([]);
        setDisputeClaims([]);
      }
    } catch (err) {
      if (request === roomManagementRequest.current) {
        setError(safeErrorMessage(err, 'Failed to load room management records.'));
      }
    } finally {
      if (request === roomManagementRequest.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRoomManagementData();
    return () => { roomManagementRequest.current += 1; };
  }, [loadRoomManagementData]);

  // Handle URL action trigger like ?action=add-room
  useEffect(() => {
    if (searchParams.get('action') === 'add-room') {
      openRoomSetup();
    }
  }, [searchParams]);

  // ═════════════════════════════════════════════════════════════════════
  // ── 2.1 MANAGE ROOMS STATE & HANDLERS ───────────────────────────────
  // ═════════════════════════════════════════════════════════════════════
  const [roomSearchQuery, setRoomSearchQuery] = useState('');
  const [filterFloor, setFilterFloor] = useState('ALL');
  const [filterRoomType, setFilterRoomType] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [filterHkStatus, setFilterHkStatus] = useState('ALL');

  // Add Room Modal State (supports multiple rooms, multiple images, and video upload)
  const [showAddRoomModal, setShowAddRoomModal] = useState(false);
  const [copyRoomSourceId, setCopyRoomSourceId] = useState(null);
  const [mediaRoom, setMediaRoom] = useState(null);
  const [roomStatusTarget, setRoomStatusTarget] = useState(null);
  const [addRoomForm, setAddRoomForm] = useState({
    number: '',
    floor: '1',
    roomTypeId: ''
  });
  const [galleryRoomType, setGalleryRoomType] = useState(null);
  const [roomSetupEditId, setRoomSetupEditId] = useState(null);
  const [resumeRoomSetup, setResumeRoomSetup] = useState(false);
  const [highlightPhotos, setHighlightPhotos] = useState([]);
  const [highlightingTargetId, setHighlightingTargetId] = useState(null);
  const openRoomSetup = (categoryId = null) => { setRoomSetupEditId(categoryId); setShowAddRoomModal(true); };

  useEffect(() => {
    let alive = true;
    const loadHighlights = async () => {
      const photos = await fetchBranchHighlightPhotos();
      if (alive) setHighlightPhotos(photos);
    };
    const syncHighlights = (e) => {
      if (Array.isArray(e?.detail?.highlightPhotos)) setHighlightPhotos(e.detail.highlightPhotos);
      else loadHighlights();
    };
    loadHighlights();
    window.addEventListener('branch_highlights_changed', syncHighlights);
    return () => {
      alive = false;
      window.removeEventListener('branch_highlights_changed', syncHighlights);
    };
  }, []);

  const handleToggleRoomHighlights = async (targetId, mediaAssets, label) => {
    const photoUrls = extractPhotoUrls(mediaAssets || []);
    if (!photoUrls.length || highlightingTargetId) return;
    const alreadyInHighlights = photoUrls.every((u) => highlightPhotos.includes(u));
    setHighlightingTargetId(targetId);
    try {
      const res = await updateBranchHighlightPhotos({
        urls: photoUrls,
        action: alreadyInHighlights ? 'remove' : 'add',
      });
      setHighlightPhotos(res.highlightPhotos);
      showNotice(
        alreadyInHighlights
          ? `Removed ${label} photo(s) from Highlights.`
          : `Added ${label} photo(s) to Profile Highlights!`,
      );
    } catch (err) {
      showNotice(safeErrorMessage(err, 'Could not update Highlights'), 'error');
    } finally {
      setHighlightingTargetId(null);
    }
  };


  // Edit Room Modal State
  const [editingRoom, setEditingRoom] = useState(null);

  // Bulk Room Creation Modal State
  const [showBulkRoomModal, setShowBulkRoomModal] = useState(false);
  const [bulkRoomForm, setBulkRoomForm] = useState({
    floor: '1',
    roomTypeId: '',
    startNumber: 101,
    count: 5,
    prefix: ''
  });

  // Filtered Rooms List
  const filteredRooms = useMemo(() => {
    return rooms.filter((r) => {
      const matchSearch = roomSearchQuery.trim() === '' ||
        r.number.toLowerCase().includes(roomSearchQuery.toLowerCase()) ||
        r.roomTypeName.toLowerCase().includes(roomSearchQuery.toLowerCase());
      const matchFloor = filterFloor === 'ALL' || String(r.floor) === String(filterFloor);
      const matchType = filterRoomType === 'ALL' || r.roomTypeId === filterRoomType;
      const matchStatus = filterStatus === 'ALL' || r.status === filterStatus;
      const matchHk = filterHkStatus === 'ALL' || r.housekeepingStatus === filterHkStatus;
      return matchSearch && matchFloor && matchType && matchStatus && matchHk;
    });
  }, [rooms, roomSearchQuery, filterFloor, filterRoomType, filterStatus, filterHkStatus]);

  const uniqueFloors = useMemo(() => {
    const set = new Set(rooms.map((r) => String(r.floor || '1')));
    return Array.from(set).sort((a, b) => Number(a) - Number(b));
  }, [rooms]);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deletingRoomRecord, setDeletingRoomRecord] = useState(false);

  const handleDeleteRoomRecord = async () => {
    if (!deleteTarget || deletingRoomRecord || deleteTarget.propertyId !== selectedPropertyId) return;
    const { id, label, category, propertyId } = deleteTarget;
    setDeletingRoomRecord(true);
    try {
      if (category) await hotelApi.deleteRoomType(id);
      else await hotelApi.deleteRoom(id);
      setDeleteTarget(null);
      showNotice(`${label} deleted.`);
      await loadRoomManagementData(propertyId);
    } catch (err) {
      showNotice(safeErrorMessage(err, `Could not delete ${label}.`), 'error');
    } finally {
      setDeletingRoomRecord(false);
    }
  };

  const confirmDeleteRoomRecord = (id, label, category = false) =>
    setDeleteTarget({ id, label, category, propertyId: selectedPropertyId });

  const renderDeleteConfirmation = id => deleteTarget?.id === id && deleteTarget.propertyId === selectedPropertyId && (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[#3D1C00] bg-[#1A1A1A] p-2 text-xs text-white">
      <span>Delete {deleteTarget.label}?</span>
      <button type="button" disabled={deletingRoomRecord} onClick={handleDeleteRoomRecord} className="font-bold text-[#F59820] disabled:opacity-60">{deletingRoomRecord ? 'Deleting…' : 'Delete'}</button>
      <button type="button" disabled={deletingRoomRecord} onClick={() => setDeleteTarget(null)} className="underline">Keep</button>
    </div>
  );

  // Action: Bulk Create Rooms
  const handleBulkCreateRooms = async (e) => {
    e.preventDefault();
    const targetRoomTypeId = bulkRoomForm.roomTypeId || roomTypes[0]?.id;
    if (!targetRoomTypeId) {
      showNotice('Please create a room category first', 'error');
      return;
    }
    const count = Math.min(Math.max(Number(bulkRoomForm.count || 1), 1), 20);
    const start = Number(bulkRoomForm.startNumber || 101);
    if (!Number.isInteger(start) || start < 1) {
      showNotice('Start room number must be a positive integer', 'error');
      return;
    }

    const candidates = Array.from({ length: count }, (_, i) => ({
      number: bulkRoomForm.prefix ? `${bulkRoomForm.prefix}${start + i}` : String(start + i),
      floor: String(bulkRoomForm.floor || '1'),
      useCategoryMedia: true,
    }));
    const existingSet = new Set(rooms.map((r) => String(r.number).trim().toLowerCase()));
    const duplicates = candidates.filter((c) => existingSet.has(c.number.trim().toLowerCase())).map((c) => `#${c.number}`);
    if (duplicates.length === candidates.length) {
      showNotice(`All requested room numbers already exist: ${duplicates.join(', ')}`, 'error');
      return;
    }
    const toCreate = candidates.filter((c) => !existingSet.has(c.number.trim().toLowerCase()));

    try {
      const draftId = createSecureId();
      await hotelApi.saveRoomSetup(selectedPropertyId, {
        draftId,
        action: 'CREATE_ROOMS',
        roomTypeId: targetRoomTypeId,
        rooms: toCreate,
      });
      const dupMsg = duplicates.length > 0 ? ` (${duplicates.length} duplicate skipped: ${duplicates.join(', ')})` : '';
      showNotice(`Bulk creation completed: ${toCreate.length} room${toCreate.length === 1 ? '' : 's'} added${dupMsg}.`);
      setShowBulkRoomModal(false);
      await loadRoomManagementData(selectedPropertyId);
    } catch (err) {
      showNotice(safeErrorMessage(err, 'Bulk room creation failed.'), 'error');
      await loadRoomManagementData(selectedPropertyId);
    }
  };

  // ═════════════════════════════════════════════════════════════════════
  // ── 2.2 ROOM TYPES & FACILITIES STATE & HANDLERS ────────────────────
  // ═════════════════════════════════════════════════════════════════════
  const [showAddTypeModal, setShowAddTypeModal] = useState(false);
  const [editingType, setEditingType] = useState(null);

  // ═════════════════════════════════════════════════════════════════════
  // ── 2.3 ROOM AVAILABILITY STATE & HANDLERS ──────────────────────────
  // ═════════════════════════════════════════════════════════════════════
  const [availabilityDate, setAvailabilityDate] = useState(() => new Date().toISOString().slice(0, 10));

  // Quick Action: Block / Unblock room from booking
  const handleToggleRoomBlock = async (room) => {
    const isCurrentlyBlocked = room.status === 'OUT_OF_ORDER';
    const newStatus = isCurrentlyBlocked ? 'ACTIVE' : 'OUT_OF_ORDER';
    try {
      await hotelApi.updateRoom(room.id, { status: newStatus });
      showNotice(
        isCurrentlyBlocked
          ? `Room #${room.number} is now unblocked and available for bookings!`
          : `Room #${room.number} is now blocked (Out-of-Order). Online & desk bookings will not allocate this room.`
      );
      await loadRoomManagementData(selectedPropertyId);
    } catch (err) {
      showNotice(safeErrorMessage(err, 'Failed to toggle room block status'), 'error');
    }
  };

  // ═════════════════════════════════════════════════════════════════════
  // ── 2.4 HOUSEKEEPING & CLEANING STATE & HANDLERS ────────────────────
  // ═════════════════════════════════════════════════════════════════════
  const [hkFilterStatus, setHkFilterStatus] = useState('ALL'); // 'ALL' | 'TODO' | 'IN_PROGRESS' | 'DONE'
  const [pricingSubTab, setPricingSubTab] = useState(() => (defaultTab === 'seasonal' ? 'seasonal' : 'room-pricing'));
  const [showCreateHkModal, setShowCreateHkModal] = useState(false);
  const [savingHkTask, setSavingHkTask] = useState(false);
  const [hkTaskForm, setHkTaskForm] = useState({
    roomId: '',
    priority: 'NORMAL',
    taskType: '',
    notes: ''
  });

  // Cleaning Checklist Inspection State
  const [checklistRoom, setChecklistRoom] = useState(null);
  const [completingChecklist, setCompletingChecklist] = useState(false);
  const handleCreateHkTask = async (e) => {
    e.preventDefault();
    if (!hkTaskForm.roomId) {
      showNotice('Please select a room', 'error');
      return;
    }
    if (!hkTaskForm.taskType.trim()) {
      showNotice('Enter the task type configured for this property.', 'error');
      return;
    }
    if (savingHkTask) return;
    setSavingHkTask(true);
    try {
      await hotelApi.createHousekeepingTask({
        propertyId: selectedPropertyId,
        roomId: hkTaskForm.roomId,
        priority: hkTaskForm.priority,
        taskType: hkTaskForm.taskType.trim(),
        notes: hkTaskForm.notes.trim() || undefined
      });
      showNotice('Housekeeping task created and room marked for turnaround!');
      setShowCreateHkModal(false);
      setHkTaskForm({ roomId: '', priority: 'NORMAL', taskType: '', notes: '' });
      await loadRoomManagementData(selectedPropertyId);
    } catch (err) {
      showNotice(safeErrorMessage(err, 'Failed to create cleaning task'), 'error');
    } finally {
      setSavingHkTask(false);
    }
  };

  const handleUpdateHkTaskStatus = async (taskId, newStatus, targetRoomId) => {
    try {
      await hotelApi.updateHousekeepingTask(taskId, { status: newStatus });
      if (newStatus === 'DONE' && targetRoomId) {
        setRooms((prev) =>
          prev.map((r) => r.id === targetRoomId ? { ...r, housekeepingStatus: 'CLEAN' } : r)
        );
      }
      setHousekeepingTasks((prev) =>
        prev.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t))
      );
      showNotice(`Cleaning task marked as ${newStatus}!`);
      await loadRoomManagementData(selectedPropertyId);
    } catch (err) {
      showNotice(safeErrorMessage(err, 'Failed to update task'), 'error');
    }
  };

  const handleCompleteChecklist = async () => {
    if (!checklistRoom) return;
    const task = housekeepingTasks.find((item) => item.roomId === checklistRoom.id && ['TODO', 'IN_PROGRESS'].includes(item.status));
    if (!task) {
      showNotice('Create or refresh the room cleaning task before completing it.', 'error');
      return;
    }
    setCompletingChecklist(true);
    try {
      await hotelApi.updateHousekeepingTask(task.id, { status: 'DONE' });
      showNotice(`Cleaning task for Room #${checklistRoom.number} was completed.`);
      setChecklistRoom(null);
      await loadRoomManagementData(selectedPropertyId);
    } catch (err) {
      showNotice(safeErrorMessage(err, 'Failed to complete cleaning task'), 'error');
    } finally {
      setCompletingChecklist(false);
    }
  };

  // ═════════════════════════════════════════════════════════════════════
  // ── 2.5 ROOM MAINTENANCE STATE & HANDLERS ───────────────────────────
  // ═════════════════════════════════════════════════════════════════════
  const [showMaintModal, setShowMaintModal] = useState(false);
  const [maintCategoryFilter, setMaintCategoryFilter] = useState('ALL');
  const [maintForm, setMaintForm] = useState({
    roomNumber: '',
    issueDescription: '',
    severity: 'MEDIUM',
    category: 'Electrical Repairs',
    isOutOfOrder: false,
    reportedBy: 'Front Desk'
  });

  const handleCreateMaintenanceTicket = async (e) => {
    e.preventDefault();
    if (!maintForm.roomNumber) {
      showNotice('Please select or specify a room number', 'error');
      return;
    }
    try {
      await hotelApi.createMaintenance({
        roomNumber: maintForm.roomNumber,
        issueDescription: `[${maintForm.category}] ${maintForm.issueDescription}`,
        severity: maintForm.severity,
        isOutOfOrder: maintForm.isOutOfOrder,
      }, selectedPropertyId);

      showNotice(`Maintenance ticket logged for Room #${maintForm.roomNumber}!`);
      setShowMaintModal(false);
      setMaintForm({
        roomNumber: '',
        issueDescription: '',
        severity: 'MEDIUM',
        category: 'Electrical Repairs',
        isOutOfOrder: false,
        reportedBy: ''
      });
      await loadRoomManagementData(selectedPropertyId);
    } catch (err) {
      showNotice(safeErrorMessage(err, 'Failed to log maintenance request'), 'error');
    }
  };

  const handleResolveMaintenanceTicket = async (ticket) => {
    try {
      await hotelApi.updateMaintenance(ticket.id, { status: 'RESOLVED' });
      showNotice(`Maintenance ticket for Room #${ticket.roomNumber} resolved. Verify room readiness before releasing it from out-of-order status.`);
      await loadRoomManagementData(selectedPropertyId);
    } catch (err) {
      showNotice(safeErrorMessage(err, 'Failed to resolve ticket'), 'error');
    }
  };

  // ═════════════════════════════════════════════════════════════════════
  // ── 2.6 ROOM INSPECTION STATE & HANDLERS ────────────────────────────
  // ═════════════════════════════════════════════════════════════════════
  const [inspectingRoom, setInspectingRoom] = useState(null);
  const [inspectionType, setInspectionType] = useState('PRE_CHECKIN'); // 'PRE_CHECKIN' | 'POST_CHECKOUT'
  const [inspectionForm, setInspectionForm] = useState({
    damageNotes: '',
    missingItemName: '',
    estimatedCost: ''
  });

  const handlePassInspection = async () => {
    if (!inspectingRoom) return;
    try {
      // Set room housekeeping status to INSPECTED in database
      await hotelApi.updateRoom(inspectingRoom.id, { housekeepingStatus: 'INSPECTED' });
      showNotice(`Room #${inspectingRoom.number} passed inspection and is marked INSPECTED! Ready for check-in.`);
      setInspectingRoom(null);
      await loadRoomManagementData(selectedPropertyId);
    } catch (err) {
      showNotice(safeErrorMessage(err, 'Failed to approve inspection'), 'error');
    }
  };

  const handleFailInspectionWithDamage = async (e) => {
    e.preventDefault();
    if (!inspectingRoom) return;
    try {
      // If there's damage or missing items, log a dispute/claim in database
      if (inspectionForm.damageNotes || inspectionForm.missingItemName) {
        const amount = Number(inspectionForm.estimatedCost || 0);
        if (!Number.isFinite(amount) || amount < 0) {
          showNotice('Enter a valid non-negative claim amount.', 'error');
          return;
        }
        await hotelApi.createDamageClaim({
          type: inspectionForm.missingItemName ? 'MISSING_ITEMS' : 'DAMAGE_CLAIM',
          amount,
          description: `Room #${inspectingRoom.number}: ${inspectionForm.damageNotes || ''} ${inspectionForm.missingItemName ? `(Missing: ${inspectionForm.missingItemName})` : ''}`
        });
      }
      // Set room status back to DIRTY or OUT_OF_ORDER
      await hotelApi.updateRoom(inspectingRoom.id, { housekeepingStatus: 'DIRTY' });
      showNotice(`Inspection failed for Room #${inspectingRoom.number}. Damage/issue recorded and room routed for turnaround.`);
      setInspectingRoom(null);
      await loadRoomManagementData(selectedPropertyId);
    } catch (err) {
      showNotice(safeErrorMessage(err, 'Failed to record inspection result'), 'error');
    }
  };

  // ═════════════════════════════════════════════════════════════════════
  // ── COMPUTED COUNTERS & STATS ───────────────────────────────────────
  // ═════════════════════════════════════════════════════════════════════
  const roomStats = useMemo(() => {
    const total = rooms.length;
    const occupied = rooms.filter((r) => r.assignments?.some((a) => a.status === 'ACTIVE')).length;
    const outOfOrder = rooms.filter((r) => r.status === 'OUT_OF_ORDER').length;
    const clean = rooms.filter((r) => r.housekeepingStatus === 'CLEAN' || r.housekeepingStatus === 'INSPECTED').length;
    const dirty = rooms.filter((r) => r.housekeepingStatus === 'DIRTY').length;
    const inspected = rooms.filter((r) => r.housekeepingStatus === 'INSPECTED').length;
    const available = rooms.filter((room) => isRoomOperationallyReady(room) && !room.assignments?.some((assignment) => assignment.status === 'ACTIVE')).length;
    return { total, occupied, outOfOrder, clean, dirty, inspected, available };
  }, [rooms]);

  return (
    <div className="w-full space-y-6 pb-16 font-sans">
      {/* Toast Notification Banner */}
      {notification && (
        <div
          role="alert"
          className={`fixed top-4 right-4 z-50 rounded-2xl px-4 py-3 shadow-lg border flex items-center gap-3 text-xs font-bold transition-all ${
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
            onClick={() => activeTab === 'room-types' ? loadRoomManagementData(selectedPropertyId) : setError('')}
            className="text-xs font-bold text-rose-600 hover:text-rose-900 px-2 py-0.5"
          >
            {activeTab === 'room-types' ? 'Retry' : '✕'}
          </button>
        </div>
      )}

      {/* Section heading and property actions */}
      <HotelNavHeader
        availabilityPropertyId={selectedPropertyId}
        availabilityRevision={rooms}
        title={({"manage-rooms":"Manage Rooms","room-types":"Room Types","availability":"Room Availability","housekeeping":"Housekeeping","maintenance":"Room Maintenance","inspection":"Room Inspection","room-pricing":"Room & Seasonal Pricing","seasonal":"Room & Seasonal Pricing","discounts":"Discounts & Packages"})[activeTab] || 'Room Management'}
        subtitle="Manage your room inventory, availability, and operations."
        actionSlot={properties.length > 1 ? (<select aria-label="Hotel property"
                    value={selectedPropertyId}
                    disabled={deletingRoomRecord}
                    onChange={(e) => {
                      const id = e.target.value;
                      setSelectedPropertyId(id);
                      localStorage.setItem('klyro_selected_hotel_property_id', id);
                      loadRoomManagementData(id);
                    }}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 disabled:opacity-50"
                  >
                    {properties.map((p) => (
                      <option key={p.id} value={p.id} className="bg-white text-slate-900">
                        {p.name} {p.city ? `· ${p.city}` : ''}
                      </option>
                    ))}
                  </select>) : null}
      />

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* ── SUBSECTION 2.1: MANAGE ROOMS ─────────────────────────────── */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {activeTab === 'manage-rooms' && (
        <div className="space-y-6">
          {/* Top KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total Rooms</span>
              <div className="text-2xl font-black text-slate-900 font-mono mt-0.5">{roomStats.total}</div>
              <span className="text-[10px] text-slate-400 font-medium">Physical inventory</span>
            </div>
            <div className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-200 shadow-xs">
              <span className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider">Available</span>
              <div className="text-2xl font-black text-emerald-900 font-mono mt-0.5">{roomStats.available}</div>
              <span className="text-[10px] text-emerald-700 font-medium">Ready for guest stay</span>
            </div>
            <div className="p-4 rounded-2xl bg-blue-50/50 border border-blue-200 shadow-xs">
              <span className="text-[11px] font-bold text-blue-800 uppercase tracking-wider">Occupied</span>
              <div className="text-2xl font-black text-blue-900 font-mono mt-0.5">{roomStats.occupied}</div>
              <span className="text-[10px] text-blue-700 font-medium">In-house guests</span>
            </div>
            <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-200 shadow-xs">
              <span className="text-[11px] font-bold text-amber-800 uppercase tracking-wider">Dirty / Turnaround</span>
              <div className="text-2xl font-black text-amber-900 font-mono mt-0.5">{roomStats.dirty}</div>
              <span className="text-[10px] text-amber-700 font-medium">Housekeeping required</span>
            </div>
            <div className="p-4 rounded-2xl bg-teal-50/50 border border-teal-200 shadow-xs">
              <span className="text-[11px] font-bold text-teal-800 uppercase tracking-wider">Inspected</span>
              <div className="text-2xl font-black text-teal-900 font-mono mt-0.5">{roomStats.inspected}</div>
              <span className="text-[10px] text-teal-700 font-medium">100% Verified clean</span>
            </div>
            <div className="p-4 rounded-2xl bg-rose-50/50 border border-rose-200 shadow-xs">
              <span className="text-[11px] font-bold text-rose-800 uppercase tracking-wider">Out of Order</span>
              <div className="text-2xl font-black text-rose-900 font-mono mt-0.5">{roomStats.outOfOrder}</div>
              <span className="text-[10px] text-rose-700 font-medium">Maintenance blocked</span>
            </div>
          </div>

          {/* Controls Bar: Search, Filters & Actions */}
          <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              {/* Search */}
              <div className="relative min-w-[200px] flex-1 max-w-xs">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search room number..."
                  value={roomSearchQuery}
                  onChange={(e) => setRoomSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50/50 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#007F5F]"
                />
              </div>

              {/* Floor Filter */}
              <select
                value={filterFloor}
                onChange={(e) => setFilterFloor(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50/50 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-1 focus:ring-[#007F5F]"
              >
                <option value="ALL">All Floors</option>
                {uniqueFloors.map((fl) => (
                  <option key={fl} value={fl}>Floor {fl}</option>
                ))}
              </select>

              {/* Category Filter */}
              <select
                value={filterRoomType}
                onChange={(e) => setFilterRoomType(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50/50 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-1 focus:ring-[#007F5F]"
              >
                <option value="ALL">All Categories</option>
                {roomTypes.map((rt) => (
                  <option key={rt.id} value={rt.id}>{rt.name}</option>
                ))}
              </select>

              {/* Housekeeping Status Filter */}
              <select
                value={filterHkStatus}
                onChange={(e) => setFilterHkStatus(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50/50 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-1 focus:ring-[#007F5F]"
              >
                <option value="ALL">All Clean Status</option>
                <option value="CLEAN">Clean</option>
                <option value="DIRTY">Dirty</option>
                <option value="INSPECTED">Inspected</option>
                <option value="OUT_OF_SERVICE">Out of Service</option>
              </select>
            </div>

            {/* Action Buttons: Add Room & Bulk Create */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowBulkRoomModal(true)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold transition-all flex items-center gap-1.5 active:scale-95"
              >
                <Sliders className="w-3.5 h-3.5 text-slate-500" />
                <span>Bulk Creation</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAddRoomForm((prev) => ({
                    ...prev,
                    roomTypeId: prev.roomTypeId || roomTypes[0]?.id || ''
                  }));
                  openRoomSetup();
                }}
                className="px-3.5 py-1.5 rounded-xl bg-[#007F5F] hover:bg-[#004D39] text-white text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs active:scale-95"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Room</span>
              </button>
            </div>
          </div>

          {/* Rooms Grid Cards */}
          {filteredRooms.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {filteredRooms.map((room) => {
                const isOutOfOrder = room.status === 'OUT_OF_ORDER';
                const isClean = room.housekeepingStatus === 'CLEAN' || room.housekeepingStatus === 'INSPECTED';
                return (
                  <div
                    key={room.id}
                    className={`rounded-2xl border p-4 bg-white transition-all shadow-xs flex flex-col justify-between ${
                      isOutOfOrder
                        ? 'border-rose-200 bg-rose-50/20'
                        : isClean
                        ? 'border-slate-200 hover:border-emerald-300'
                        : 'border-amber-200 bg-amber-50/20'
                    }`}
                  >
                    <div>
                      {/* Top Bar of Room Card */}
                      <div className="flex items-start justify-between gap-2 mb-2" title="Right-click to edit room and housekeeping status" onContextMenu={event => { event.preventDefault(); setRoomStatusTarget({ room, x: event.clientX, y: event.clientY }); }}>
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <div
                            className={`w-10 h-10 rounded-xl shrink-0 flex items-center justify-center shadow-xs ${
                              isOutOfOrder
                                ? 'bg-rose-100 text-rose-800'
                                : isClean
                                ? 'bg-emerald-100 text-emerald-900'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            <BedDouble className="w-5 h-5" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <h4 className="text-sm font-black text-slate-900 leading-tight truncate">
                              {room.number}
                            </h4>
                            <span className="text-[11px] font-semibold text-slate-500 block truncate">
                              Floor {room.floor} · {room.roomTypeName}
                            </span>
                          </div>
                        </div>

                        <button type="button" aria-label={`Change status for room ${room.number}`} aria-haspopup="dialog" onClick={event => { const rect = event.currentTarget.getBoundingClientRect(); setRoomStatusTarget({ room, x: rect.left, y: rect.bottom + 6 }); }}
                          className={`room-card-status text-[9px] font-black uppercase px-2 py-0.5 rounded-full border ${
                            isOutOfOrder
                              ? 'bg-rose-100 text-rose-800 border-rose-200'
                              : room.housekeepingStatus === 'INSPECTED'
                              ? 'bg-teal-50 text-teal-800 border-teal-200'
                              : isClean
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {isOutOfOrder ? 'OUT OF ORDER' : room.housekeepingStatus}
                        </button>
                      </div>

                      {/* Room Type Cover Photo / Media Preview */}
                      {(() => {
                        const photos = (room.mediaAssets || []).filter((m) => m.tag !== 'VIDEO');
                        const videos = (room.mediaAssets || []).filter((m) => m.tag === 'VIDEO');
                        if (photos.length === 0 && videos.length === 0) return null;
                        const coverPhoto = photos.find((p) => p.isCover) || photos[0];
                        const openPreview = () => {
                          if (room.usesOwnMedia) {
                            setMediaRoom(room);
                            setRoomSetupEditId(room.roomTypeId);
                            setShowAddRoomModal(true);
                          } else {
                            setGalleryRoomType(
                              roomTypes.find((rt) => rt.id === room.roomTypeId) || {
                                id: room.roomTypeId,
                                name: room.roomTypeName,
                                bedType: room.bedType,
                                mediaAssets: room.mediaAssets,
                              },
                            );
                          }
                        };

                        return (
                          <div
                            role="button"
                            tabIndex={0}
                            onClick={openPreview}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                openPreview();
                              }
                            }}
                            className="w-full mb-2.5 rounded-xl overflow-hidden border border-slate-200 relative group text-left cursor-pointer"
                          >
                            {coverPhoto ? (
                              <HotelMedia
                                media={coverPhoto}
                                alt={room.roomTypeName}
                                className="w-full h-24 object-cover group-hover:scale-105 transition-transform duration-300"
                              />
                            ) : (
                              <div className="w-full h-24 bg-slate-900 flex items-center justify-center text-white text-xs font-bold gap-1.5">
                                <Video className="w-4 h-4 text-emerald-400" />
                                <span>Room Video</span>
                              </div>
                            )}
                            <div className="absolute bottom-1.5 right-1.5 flex items-center gap-1">
                              {photos.length > 0 && (
                                <CountBadge count={photos.length} className="px-1.5 py-0.5 rounded-md bg-black/70 text-white text-[10px] font-bold flex items-center gap-1">
                                  <Images className="w-3 h-3" /> {photos.length}
                                </CountBadge>
                              )}
                              {videos.length > 0 && (
                                <CountBadge count={videos.length} className="px-1.5 py-0.5 rounded-md bg-emerald-600/90 text-white text-[10px] font-bold flex items-center gap-1">
                                  <Video className="w-3 h-3" /> {videos.length}
                                </CountBadge>
                              )}
                            </div>
                          </div>
                        );
                      })()}

                      {room.usesOwnMedia && (!(room.mediaAssets || []).some(item => item.tag !== 'VIDEO') || !(room.mediaAssets || []).some(item => item.tag === 'VIDEO')) && <button type="button" onClick={() => { setMediaRoom(room); setRoomSetupEditId(room.roomTypeId); setShowAddRoomModal(true); }} className="w-full mb-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-left text-xs text-amber-900"><span className="flex items-center gap-2 font-semibold"><AlertTriangle size={15} />Add photos and video</span><span className="mt-1 block text-[11px]">{!(room.mediaAssets || []).length ? 'No media added yet.' : 'Complete this room’s photo and video gallery.'} Upload for {room.number}</span></button>}

                      {/* Specs */}
                      <div className="space-y-1 py-2 text-[11px] text-slate-600 border-t border-slate-100 mt-2">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400">Bedding</span>
                          <span className="font-bold text-slate-700">{room.bedType} Bed</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400">Max Capacity</span>
                          <span className="font-bold text-slate-700">{room.maxOccupancy} Guests</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400">Availability</span>
                          <span
                            className={`font-extrabold ${
                              isOutOfOrder ? 'text-rose-700' : isClean ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            {isOutOfOrder ? 'Blocked' : roomSchedule.get(room.id)?.inHouse ? 'Occupied' : room.housekeepingStatus === 'OUT_OF_SERVICE' ? 'Out of service' : !isClean ? 'Needs cleaning' : roomSchedule.get(room.id)?.turnoverUntil ? 'Turnover' : 'Ready'}
                          </span>
                        </div>
                        {scheduleLabel(room.id) && <p className="text-slate-500">{scheduleLabel(room.id)}</p>}
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-3 border-t border-slate-100 mt-2">
                      <button type="button" aria-label={`Copy room ${room.number}`} title="Copy room details without photos or video" onClick={() => setCopyRoomSourceId(room.id)} className="p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"><Copy size={14} /></button>
                      {(() => {
                        const roomPhotoUrls = extractPhotoUrls(room.mediaAssets || []);
                        if (!roomPhotoUrls.length) return null;
                        const inHighlights = roomPhotoUrls.every((u) => highlightPhotos.includes(u));
                        const busyHl = highlightingTargetId === room.id;
                        return (
                          <button
                            type="button"
                            disabled={busyHl}
                            onClick={() => handleToggleRoomHighlights(room.id, room.mediaAssets, `Room #${room.number}`)}
                            className={`inline-flex items-center gap-1 py-1 px-2 rounded-lg text-[11px] font-bold border transition-all disabled:opacity-50 ${
                              inHighlights
                                ? 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100'
                                : 'bg-white border-slate-200 text-slate-700 hover:border-amber-400 hover:bg-amber-50/50'
                            }`}
                            title={inHighlights ? 'In Profile Highlights (click to remove)' : 'Add room photo(s) to Highlights'}
                          >
                            {inHighlights ? <Check className="w-3 h-3 text-amber-700" /> : <Sparkles className="w-3 h-3 text-amber-600" />}
                            <span>{inHighlights ? 'Highlighted' : 'Highlight'}</span>
                          </button>
                        );
                      })()}
                      <button
                        type="button"
                        onClick={() => {
                          setEditingRoom(room); setMediaRoom(null); setRoomSetupEditId(room.roomTypeId); setShowAddRoomModal(true);
                        }}
                        className="flex-1 py-1 px-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-[11px] font-bold transition-all text-center"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleRoomBlock(room)}
                        className={`py-1 px-2.5 rounded-lg text-[11px] font-bold transition-all ${
                          isOutOfOrder
                            ? 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
                            : 'bg-rose-50 text-rose-800 hover:bg-rose-100 border border-rose-200'
                        }`}
                        title={isOutOfOrder ? 'Unblock Room' : 'Block Room (OOO)'}
                      >
                        {isOutOfOrder ? 'Unblock' : 'Block'}
                      </button>
                      <button
                        type="button"
                        onClick={() => confirmDeleteRoomRecord(room.id, `Room #${room.number}`)}
                        disabled={deletingRoomRecord}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                        title="Delete Room"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      {renderDeleteConfirmation(room.id)}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 flex flex-col items-center justify-center gap-2">
              <DoorOpen className="w-10 h-10 text-slate-300" />
              <h3 className="text-base font-extrabold text-slate-800">No Hotel Rooms Found</h3>
              <p className="text-xs text-slate-500 max-w-sm">
                There are no rooms matching your search filter. Add individual rooms or use bulk creation to generate rooms.
              </p>
              <button
                type="button"
                onClick={() => openRoomSetup()}
                className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#007F5F] hover:bg-[#004D39] text-white text-xs font-bold shadow-xs transition-all"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add First Room</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* ── SUBSECTION 2.2: ROOM TYPES & FACILITIES ──────────────────── */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {activeTab === 'room-types' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">Room Categories & Facilities</h3>
              <p className="text-xs text-slate-500">Configure bedding, guest capacities, photos and videos.</p>
            </div>
            <button
              type="button"
              disabled={loading || Boolean(error) || !selectedPropertyId}
              onClick={() => {
                setEditingType(null);
                
                setShowAddTypeModal(true);
              }}
              className="px-3.5 py-1.5 rounded-xl bg-[#007F5F] hover:bg-[#004D39] text-white text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Category</span>
            </button>
          </div>

          {loading && <p role="status" className="text-sm text-slate-500">Loading room categories…</p>}
          {!loading && !error && roomTypes.length === 0 && (
            <p className="text-sm text-slate-500">{selectedPropertyId ? 'No room categories yet.' : 'No hotel property available.'}</p>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {!loading && !error && roomTypes.map((rt) => {
              const summary = categorySummary(rt, rooms);
              const assignedCount = summary.rooms.length;
              return (
                <div key={rt.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div>
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 uppercase">
                          {rt.bedType} Bed
                        </span>
                        <h4 className="text-base font-extrabold text-slate-900 mt-1">{rt.name}</h4>
                      </div>
                      <CountBadge count={assignedCount} className="text-xs font-black text-slate-900 font-mono px-2 py-1 rounded-lg bg-slate-100">
                        {assignedCount} Room{assignedCount !== 1 ? 's' : ''}
                      </CountBadge>
                    </div>

                    {/* Room Type Photos & Video Preview */}
                    {(() => {
                      const photos = summary.mediaAssets.filter((m) => m.tag !== 'VIDEO');
                      const videos = summary.mediaAssets.filter((m) => m.tag === 'VIDEO');
                      if (photos.length === 0 && videos.length === 0) return null;
                      const coverPhoto = photos.find((p) => p.isCover) || photos[0];
                      return (
                        <div
                          role="button"
                          tabIndex={0}
                          onClick={() => setCategoryGallery({ type: rt, summary })}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setCategoryGallery({ type: rt, summary });
                            }
                          }}
                          className="w-full mb-3 rounded-xl overflow-hidden border border-slate-200 relative group text-left cursor-pointer"
                        >
                          {coverPhoto ? (
                            <HotelMedia
                              media={coverPhoto}
                              alt={rt.name}
                              className="w-full h-36 object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          ) : (
                            <div className="w-full h-36 bg-slate-900 flex items-center justify-center text-white text-xs font-bold gap-2">
                              <Video className="w-5 h-5 text-emerald-400" />
                              <span>Watch Room Video</span>
                            </div>
                          )}
                          <div className="absolute bottom-2 right-2 flex items-center gap-1.5">
                            {photos.length > 0 && (
                              <CountBadge count={photos.length} className="px-2 py-0.5 rounded-md bg-black/75 text-white text-[10px] font-bold flex items-center gap-1">
                                <Images className="w-3 h-3" /> {photos.length} Photo{photos.length > 1 ? 's' : ''}
                              </CountBadge>
                            )}
                            {videos.length > 0 && (
                              <span className="px-2 py-0.5 rounded-md bg-emerald-600/90 text-white text-[10px] font-bold flex items-center gap-1">
                                <Video className="w-3 h-3" /> Video
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })()}

                    <p className="text-xs text-slate-500 line-clamp-2 mb-4">
                      {rt.description || 'No category description added yet.'}
                    </p>

                    {/* Capacity Specs */}
                    <div className="grid grid-cols-3 gap-2 py-2.5 px-3 rounded-xl bg-slate-50 border border-slate-100 text-center text-xs mb-4">
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase font-bold">Adults</span>
                        <div className="font-extrabold text-slate-800 font-mono">{rt.maxAdults || 2}</div>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase font-bold">Children</span>
                        <div className="font-extrabold text-slate-800 font-mono">{rt.maxChildren || 0}</div>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase font-bold">Max Guests</span>
                        <div className="font-extrabold text-[#007F5F] font-mono">{rt.maxOccupancy || 2}</div>
                      </div>
                    </div>

                    {summary.rooms.length > 0 && <p className="mb-3 text-[11px] text-slate-500">Rooms: {summary.rooms.slice(0, 5).map(room => `#${room.number}`).join(', ')}{summary.rooms.length > 5 ? ` +${summary.rooms.length - 5} more` : ''}. Room photos and videos may vary.</p>}

                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setCategoryGallery({ type: rt, summary })}
                      className="py-1.5 px-3 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold transition-all flex items-center gap-1.5"
                    >
                      <Images className="w-3.5 h-3.5" />
                      <span>Media {countSuffix(summary.mediaAssets.length)}</span>
                    </button>

                    {(() => {
                      const catPhotoUrls = extractPhotoUrls(summary.mediaAssets || []);
                      if (!catPhotoUrls.length) return null;
                      const inHighlights = catPhotoUrls.every((u) => highlightPhotos.includes(u));
                      const busyHl = highlightingTargetId === rt.id;
                      return (
                        <button
                          type="button"
                          disabled={busyHl}
                          onClick={() => handleToggleRoomHighlights(rt.id, summary.mediaAssets, rt.name)}
                          className={`py-1.5 px-3 rounded-xl border text-xs font-bold transition-all flex items-center gap-1.5 disabled:opacity-50 ${
                            inHighlights
                              ? 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100'
                              : 'bg-white border-slate-200 text-slate-700 hover:border-amber-400 hover:bg-amber-50/50'
                          }`}
                        >
                          {inHighlights ? <Check className="w-3.5 h-3.5 text-amber-700" /> : <Sparkles className="w-3.5 h-3.5 text-amber-600" />}
                          <span>{inHighlights ? 'In Highlights' : 'Add to Highlights'}</span>
                        </button>
                      );
                    })()}

                    <button
                      type="button"
                      onClick={() => {
                        setEditingType(rt);
                        
                        setShowAddTypeModal(true);
                      }}
                      className="flex-1 py-1.5 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all text-center"
                    >
                      Edit Category
                    </button>
                    <button
                      type="button"
                      onClick={() => confirmDeleteRoomRecord(rt.id, rt.name, true)}
                      disabled={deletingRoomRecord}
                      className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                      title="Delete category"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    {renderDeleteConfirmation(rt.id)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* ── SUBSECTION 2.3: ROOM AVAILABILITY ────────────────────────── */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {activeTab === 'availability' && (
        <div className="space-y-6">
          {/* Availability Control Bar */}
          <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">Room Availability Matrix</h3>
              <p className="text-xs text-slate-500">Live booking allocation, occupied stay folios, and channel blocks.</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-500">Select Date:</span>
              <input
                type="date"
                value={availabilityDate}
                onChange={(e) => setAvailabilityDate(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#007F5F]"
              />
            </div>
          </div>

          {/* Visual Matrix */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            {rooms.map((room) => {
              const dateStart = new Date(`${availabilityDate}T00:00:00`);
              const dateEnd = new Date(dateStart);
              dateEnd.setDate(dateEnd.getDate() + 1);
              const activeAssignment = room.assignments?.find((assignment) => assignment.status === 'ACTIVE' && new Date(assignment.checkIn) < dateEnd && new Date(assignment.checkOut) > dateStart);
              const isBlocked = room.status !== 'ACTIVE' || room.housekeepingStatus === 'OUT_OF_SERVICE';
              const isOccupied = Boolean(activeAssignment);
              const isDirty = !isRoomOperationallyReady(room);
              const dateState = isBlocked ? 'BLOCKED' : isOccupied ? 'BOOKED' : 'AVAILABLE';

              return (
                <div
                  key={room.id}
                  className={`rounded-2xl border p-4 transition-all shadow-xs ${
                    isBlocked
                      ? 'border-rose-200 bg-rose-50/30'
                      : isOccupied
                      ? 'border-blue-200 bg-blue-50/30'
                      : isDirty
                      ? 'border-amber-200 bg-amber-50/30'
                      : 'border-emerald-200 bg-emerald-50/30'
                  }`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <span className="text-lg font-black font-mono text-slate-900">#{room.number}</span>
                    <span
                      className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full border ${
                        isBlocked
                          ? 'bg-rose-100 text-rose-800 border-rose-200'
                          : isOccupied
                          ? 'bg-blue-100 text-blue-800 border-blue-200'
                          : isDirty
                          ? 'bg-amber-100 text-amber-800 border-amber-200'
                          : 'bg-emerald-100 text-emerald-800 border-emerald-200'
                      }`}
                    >
                      {dateState}
                    </span>
                  </div>

                  <p className="text-xs font-bold text-slate-800">{room.roomTypeName}</p>
                  <p className="text-[11px] text-slate-500">Floor {room.floor} · {room.bedType} Bed</p>
                  <p className={`mt-1 text-[10px] font-semibold ${isDirty ? 'text-amber-700' : 'text-emerald-700'}`}>
                    {isBlocked ? 'Not operational' : isRoomOperationallyReady(room) ? `Immediate check-in ready (${room.housekeepingStatus})` : `Not ready for immediate check-in (${room.housekeepingStatus})`}
                  </p>

                  <div className="mt-3 pt-3 border-t border-slate-100/80 flex items-center justify-between text-xs">
                    <button
                      type="button"
                      onClick={() => handleToggleRoomBlock(room)}
                      className="text-[11px] font-bold text-slate-600 hover:text-slate-900 underline"
                    >
                      {isBlocked ? 'Unblock Room' : 'Block Room'}
                    </button>
                    <span className="text-[10px] text-slate-400 font-medium font-mono">
                      {isOccupied ? 'Assigned for selected date' : 'No booking for selected date'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* ── SUBSECTION 2.4: HOUSEKEEPING & CLEANING ──────────────────── */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {activeTab === 'housekeeping' && (
        <div className="space-y-6">
          <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">Housekeeping & Cleaning Operations</h3>
              <p className="text-xs text-slate-500">Track room readiness, assign cleaning tasks, and record task notes.</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setHkTaskForm({ roomId: rooms.find((room) => room.status === 'ACTIVE')?.id || '', priority: 'NORMAL', taskType: '', notes: '' });
                setShowCreateHkModal(true);
              }}
              className="px-3.5 py-1.5 rounded-xl bg-[#007F5F] hover:bg-[#004D39] text-white text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Cleaning Task</span>
            </button>
          </div>

          {/* Rooms Turnaround Status Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Column 1: Dirty / Pending Tasks */}
            <div className="rounded-2xl border border-amber-200 bg-amber-50/20 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase text-amber-900 tracking-wider flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  <span>Pending Cleaning</span>
                </span>
                <CountBadge count={rooms.filter((r) => r.housekeepingStatus === 'DIRTY').length} className="font-mono font-bold text-xs bg-amber-100 text-amber-800 px-2 py-0.5 rounded-md" />
              </div>

              <div className="space-y-2.5">
                {rooms.filter((r) => r.housekeepingStatus === 'DIRTY').map((r) => (
                  <div key={r.id} className="p-3 bg-white rounded-xl border border-amber-200 shadow-xs flex items-center justify-between">
                    <div>
                      <span className="text-sm font-black font-mono text-slate-900">Room #{r.number}</span>
                      <p className="text-[10px] text-slate-500">Floor {r.floor} · {r.roomTypeName}</p>
                      {scheduleLabel(r.id) && <p className="text-[10px] text-slate-500">{scheduleLabel(r.id)}</p>}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setChecklistRoom(r);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-bold shadow-xs transition-all"
                    >
                      Complete Cleaning
                    </button>
                  </div>
                ))}
                {rooms.filter((r) => r.housekeepingStatus === 'DIRTY').length === 0 && (
                  <p className="text-xs text-slate-400 py-6 text-center">No rooms pending cleaning.</p>
                )}
              </div>
            </div>

            {/* Column 2: In Progress */}
            <div className="rounded-2xl border border-blue-200 bg-blue-50/20 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase text-blue-900 tracking-wider flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
                  <span>Cleaning In Progress</span>
                </span>
                <CountBadge count={housekeepingTasks.filter((t) => t.status === 'IN_PROGRESS').length} className="font-mono font-bold text-xs bg-blue-100 text-blue-800 px-2 py-0.5 rounded-md" />
              </div>

              <div className="space-y-2.5">
                {housekeepingTasks.filter((t) => t.status === 'IN_PROGRESS').map((t) => (
                  <div key={t.id} className="p-3 bg-white rounded-xl border border-blue-200 shadow-xs space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-black font-mono text-slate-900">Room #{t.room?.number || '—'}</span>
                      <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full">{t.taskType}</span>
                    </div>
                    <p className="text-xs text-slate-500">{t.notes || 'Routine room turnover'}</p>
                    <button
                      type="button"
                      onClick={() => handleUpdateHkTaskStatus(t.id, 'DONE', t.roomId)}
                      className="w-full py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all text-center"
                    >
                      Mark Cleaned
                    </button>
                  </div>
                ))}
                {housekeepingTasks.filter((t) => t.status === 'IN_PROGRESS').length === 0 && (
                  <p className="text-xs text-slate-400 py-6 text-center">No active tasks in progress.</p>
                )}
              </div>
            </div>

            {/* Column 3: Clean & Inspected Ready */}
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/20 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase text-emerald-900 tracking-wider flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span>Clean & Ready</span>
                </span>
                <CountBadge count={rooms.filter((r) => r.housekeepingStatus === 'CLEAN' || r.housekeepingStatus === 'INSPECTED').length} className="font-mono font-bold text-xs bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-md" />
              </div>

              <div className="space-y-2.5 max-h-[400px] overflow-y-auto">
                {rooms.filter((r) => r.housekeepingStatus === 'CLEAN' || r.housekeepingStatus === 'INSPECTED').map((r) => (
                  <div key={r.id} className="p-3 bg-white rounded-xl border border-emerald-200 shadow-xs flex items-center justify-between">
                    <div>
                      <span className="text-sm font-black font-mono text-slate-900">Room #{r.number}</span>
                      <p className="text-[10px] text-slate-500">Floor {r.floor} · {r.roomTypeName}</p>
                    </div>
                    <span className="text-[10px] font-black uppercase text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                      {r.housekeepingStatus}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* ── SUBSECTION 2.5: ROOM MAINTENANCE ─────────────────────────── */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {activeTab === 'maintenance' && (
        <div className="space-y-6">
          <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">Room Maintenance & Repair Tickets</h3>
              <p className="text-xs text-slate-500">Log electrical, plumbing, AC & equipment issues. Block rooms automatically during repairs.</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setMaintForm({
                    roomNumber: rooms[0]?.number || '',
                    issueDescription: '',
                    severity: 'MEDIUM',
                    category: 'Electrical Repairs',
                    isOutOfOrder: false,
                    reportedBy: 'Front Desk'
                  });
                  setShowMaintModal(true);
                }}
                className="px-3.5 py-1.5 rounded-xl bg-[#007F5F] hover:bg-[#004D39] text-white text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create Maintenance Request</span>
              </button>
            </div>
          </div>

          {/* Maintenance Tickets List */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {maintenanceTickets.map((t) => {
              const isOpen = t.status === 'OPEN' || t.status === 'IN_PROGRESS';
              return (
                <div key={t.id} className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <span className="text-base font-black font-mono text-slate-900">Room #{t.roomNumber}</span>
                      <span
                        className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${
                          isOpen ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {t.status}
                      </span>
                    </div>

                    <p className="text-xs font-bold text-slate-800">{t.issueDescription}</p>
                    {scheduleLabel(rooms.find(room => room.number === t.roomNumber)?.id) && <p className="mt-1 text-[10px] text-slate-500">{scheduleLabel(rooms.find(room => room.number === t.roomNumber)?.id)}</p>}
                    <div className="flex items-center gap-2 text-[10px] text-slate-400 font-semibold mt-2">
                      <span>Severity: {t.severity}</span>
                      <span>·</span>
                      <span>Reported: {t.reportedBy || 'Front Desk'}</span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 mt-4 flex items-center justify-between">
                    {t.isOutOfOrder && (
                      <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                        Room Blocked (OOO)
                      </span>
                    )}
                    {isOpen ? (
                      <button
                        type="button"
                        onClick={() => handleResolveMaintenanceTicket(t)}
                        className="ml-auto px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all"
                      >
                        Resolve Issue
                      </button>
                    ) : (
                      <span className="ml-auto text-xs font-bold text-emerald-700">Resolved</span>
                    )}
                  </div>
                </div>
              );
            })}
            {maintenanceTickets.length === 0 && (
              <div className="col-span-full p-12 text-center bg-white rounded-3xl border border-slate-200 flex flex-col items-center justify-center gap-2">
                <CheckCircle2 className="w-10 h-10 text-emerald-400" />
                <h3 className="text-base font-extrabold text-slate-800">No Open Maintenance Tickets</h3>
                <p className="text-xs text-slate-500 max-w-sm">All physical rooms, electrical and plumbing equipment are in good order.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* ── SUBSECTION 2.6: ROOM INSPECTION ──────────────────────────── */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {activeTab === 'inspection' && (
        <div className="space-y-6">
          <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">Pre-Checkin & Post-Checkout Room Inspection</h3>
              <p className="text-xs text-slate-500">Inspect room condition, record damages or missing items, and approve room for guest check-in.</p>
            </div>
            <span className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
              Quality Assurance
            </span>
          </div>

          {/* Rooms Ready for Inspection */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {rooms.map((room) => (
              <div key={room.id} className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-base font-black font-mono text-slate-900">Room #{room.number}</span>
                    <span
                      className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full border ${
                        room.housekeepingStatus === 'INSPECTED'
                          ? 'bg-teal-50 text-teal-800 border-teal-200'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {room.housekeepingStatus}
                    </span>
                  </div>
                  <p className="text-xs font-bold text-slate-800">{room.roomTypeName}</p>
                  <p className="text-[11px] text-slate-500">Floor {room.floor} · {room.bedType} Bed</p>
                </div>

                <div className="pt-3 border-t border-slate-100 mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setInspectingRoom(room);
                      setInspectionType('PRE_CHECKIN');
                      setInspectionForm({
                        damageNotes: '',
                        missingItemName: '',
                        estimatedCost: ''
                      });
                    }}
                    className="flex-1 py-1.5 rounded-xl bg-[#007F5F] hover:bg-[#004D39] text-white text-xs font-bold transition-all text-center"
                  >
                    Inspect Room
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── SUBSECTION 1.7: UNIFIED ROOM, SEASONAL & HOURLY PRICING ── */}
      {(activeTab === 'room-pricing' || activeTab === 'seasonal') && (
        <div className="space-y-4">
          <div className="inline-flex flex-wrap items-center gap-1.5 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xs">
            {[
              ['room-pricing', 'Base Room Tariffs'],
              ['seasonal', 'Seasonal & Dynamic Pricing'],
              ['hourly', 'Hourly Stays & Extra Bed'],
            ].map(([id, label]) => {
              const current = activeTab === 'seasonal' && pricingSubTab === 'room-pricing' ? 'seasonal' : pricingSubTab;
              const isSelected = current === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setPricingSubTab(id);
                    if (activeTab === 'seasonal' && id !== 'seasonal') setActiveTab('room-pricing');
                  }}
                  className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                    isSelected
                      ? 'bg-[#0D503C] text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {(() => {
            const current = activeTab === 'seasonal' && pricingSubTab === 'room-pricing' ? 'seasonal' : pricingSubTab;
            if (current === 'hourly') {
              return selectedPropertyId ? <ExtraPaxAddonsPage initialTab="hourly" propertyId={selectedPropertyId} /> : null;
            }
            return (
              <PricingRevenueSuitePage
                showHeader={false}
                defaultTab={current}
                activeTabOverride={current}
                onTabChange={(t) => {
                  if (t === 'room-pricing' || t === 'seasonal') setPricingSubTab(t);
                  else setActiveTab(t);
                }}
              />
            );
          })()}
        </div>
      )}

      {/* ── SUBSECTION 1.9: DISCOUNTS & PACKAGES ── */}
      {activeTab === 'discounts' && (
        <PricingRevenueSuitePage
          showHeader={false}
          defaultTab="discounts"
          activeTabOverride="discounts"
          onTabChange={(t) => setActiveTab(t)}
        />
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* ── MODALS (ADD ROOM, EDIT ROOM, BULK, HK, MAINT, INSPECTION) ── */}
      {/* ═══════════════════════════════════════════════════════════════ */}

      {roomStatusTarget && <RoomStatusMenu key={roomStatusTarget.room.id} {...roomStatusTarget} onClose={() => setRoomStatusTarget(null)} onSaved={async () => { showNotice('Room and housekeeping status updated.'); await loadRoomManagementData(selectedPropertyId); }} />}
      {/* Modal: Add Room (Multiple Rooms + Multiple Images + Video Upload) */}
      {copyRoomSourceId && <CopyRoomDialog propertyId={selectedPropertyId} rooms={rooms} sourceRoomId={copyRoomSourceId} onClose={() => setCopyRoomSourceId(null)} onSaved={async result => { showNotice(`Created ${result.rooms.length} room copies. Add photos and video to each room.`); await loadRoomManagementData(selectedPropertyId); }} />}
      {showAddRoomModal && <RoomSetupDialog
        mediaRoom={mediaRoom} editRoom={editingRoom}
        propertyId={selectedPropertyId} roomTypes={roomTypes} existingRooms={rooms}
        initialRoomTypeId={roomSetupEditId || addRoomForm.roomTypeId || roomTypes[0]?.id}
        editing={Boolean(roomSetupEditId)}
        onClose={() => { setShowAddRoomModal(false); setRoomSetupEditId(null); setMediaRoom(null); setEditingRoom(null); }}
        onSaved={async result => { showNotice(result.room ? 'Room details updated successfully.' : result.rooms?.length ? `Added ${result.rooms.length} room(s) with saved photos and amenities.` : 'Room category photos and amenities updated.'); await loadRoomManagementData(selectedPropertyId); }}
        onAddCategory={() => { setResumeRoomSetup(true); setEditingType(null); setShowAddTypeModal(true); }}
      />}

      {categoryGallery && <CategoryMediaGallery {...categoryGallery} onClose={() => setCategoryGallery(null)} onEditCategory={() => { setEditingType(categoryGallery.type); setShowAddTypeModal(true); }} onEditRoom={room => { setEditingRoom(room); setMediaRoom(null); setRoomSetupEditId(room.roomTypeId); setShowAddRoomModal(true); }} />}

      {/* Modal: Room Type Photos & Video Gallery */}
      {galleryRoomType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="w-full max-w-2xl bg-white rounded-3xl p-6 shadow-2xl space-y-4 my-auto max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">Room Type & Media</span>
                <h3 className="text-lg font-black text-slate-900">{galleryRoomType.name}</h3>
                <p className="text-xs text-slate-500">{galleryRoomType.bedType} Bed · Max {galleryRoomType.maxOccupancy || 2} Guests</p>
              </div>
              <button
                type="button"
                onClick={() => setGalleryRoomType(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600"
              >
                ✕
              </button>
            </div>

            {(() => {
              const allMedia = galleryRoomType.mediaAssets || [];
              const photos = allMedia.filter((m) => m.tag !== 'VIDEO');
              const videos = allMedia.filter((m) => m.tag === 'VIDEO');
              if (allMedia.length === 0) {
                return (
                  <div className="p-8 text-center rounded-2xl border border-dashed border-slate-200 text-xs text-slate-500">
                    No photos or videos uploaded for this room type yet. Use <strong>Add Room</strong> to upload photos and video.
                  </div>
                );
              }
              return (
                <div className="space-y-4">
                  {photos.length > 0 && (
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                        Room Photos {countSuffix(photos.length)}
                      </h4>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {photos.map((m) => (
                          <div key={m.id} className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100 group">
                            <HotelMedia media={m} alt={m.caption || galleryRoomType.name} className="w-full h-32 object-cover" />
                            <span className="absolute bottom-1.5 left-1.5 rounded-md bg-black/70 px-2 py-1 text-[10px] text-white">{m.tag || 'Room Photo'}</span>
                            <button
                              type="button"
                              onClick={async () => {
                                await hotelApi.deleteMediaAsset(m.id);
                                setGalleryRoomType((prev) => prev ? { ...prev, mediaAssets: (prev.mediaAssets || []).filter((x) => x.id !== m.id) } : null);
                                await loadRoomManagementData(selectedPropertyId);
                              }}
                              className="absolute top-1.5 right-1.5 px-2 py-0.5 rounded-md bg-black/70 text-white text-[10px] font-bold opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              Delete
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {videos.length > 0 && (
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                        Room Video {countSuffix(videos.length)}
                      </h4>
                      <div className="space-y-2">
                        {videos.map((v) => (
                          <div key={v.id} className="relative rounded-xl overflow-hidden border border-slate-200 bg-black">
                            <HotelMedia media={v} video controls className="w-full max-h-64" />
                            <button
                              type="button"
                              onClick={async () => {
                                await hotelApi.deleteMediaAsset(v.id);
                                setGalleryRoomType((prev) => prev ? { ...prev, mediaAssets: (prev.mediaAssets || []).filter((x) => x.id !== v.id) } : null);
                                await loadRoomManagementData(selectedPropertyId);
                              }}
                              className="absolute top-2 right-2 px-2.5 py-1 rounded-md bg-rose-600 text-white text-[10px] font-bold"
                            >
                              Delete Video
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* Modal: Bulk Creation */}
      {showBulkRoomModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">Bulk Room Creation</h3>
              <button
                type="button"
                onClick={() => setShowBulkRoomModal(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleBulkCreateRooms} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Start Number *</label>
                  <input
                    type="number"
                    required
                    value={bulkRoomForm.startNumber}
                    onChange={(e) => setBulkRoomForm({ ...bulkRoomForm, startNumber: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Number of Rooms *</label>
                  <input
                    type="number"
                    min="1"
                    max="20"
                    required
                    value={bulkRoomForm.count}
                    onChange={(e) => setBulkRoomForm({ ...bulkRoomForm, count: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Floor Level</label>
                <input
                  type="text"
                  required
                  value={bulkRoomForm.floor}
                  onChange={(e) => setBulkRoomForm({ ...bulkRoomForm, floor: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Room Category</label>
                <select
                  value={bulkRoomForm.roomTypeId}
                  onChange={(e) => setBulkRoomForm({ ...bulkRoomForm, roomTypeId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                >
                  {roomTypes.map((rt) => (
                    <option key={rt.id} value={rt.id}>{rt.name}</option>
                  ))}
                </select>
              </div>
              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowBulkRoomModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#007F5F] hover:bg-[#004D39] text-white text-xs font-bold shadow-xs"
                >
                  Generate Rooms
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Room Category (Add / Edit) */}
      {showAddTypeModal && <RoomSetupDialog key={editingType?.id || 'new-category'}
        categoryEditor editing={Boolean(editingType)} propertyId={selectedPropertyId} roomTypes={roomTypes} existingRooms={rooms} initialRoomTypeId={editingType?.id}
        onClose={result => { setShowAddTypeModal(false); setEditingType(null); if (!result && resumeRoomSetup) { setResumeRoomSetup(false); openRoomSetup(); } }}
        onSaved={async result => { setAddRoomForm(previous => ({ ...previous, roomTypeId: result.category.id })); showNotice('Room category details and media saved.'); await loadRoomManagementData(selectedPropertyId); if (resumeRoomSetup) { setResumeRoomSetup(false); openRoomSetup(); } }}
      />}

      {showCreateHkModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-start justify-between">
              <div><h3 className="text-base font-extrabold text-slate-900">Create Cleaning Task</h3><p className="mt-1 text-xs text-slate-500">Select a room from this property and describe the required work.</p></div>
              <button type="button" disabled={savingHkTask} onClick={() => setShowCreateHkModal(false)} aria-label="Close cleaning task form"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleCreateHkTask} className="space-y-4">
              <label className="block text-xs font-semibold text-slate-700">Room
                <select required value={hkTaskForm.roomId} onChange={(event) => setHkTaskForm((value) => ({ ...value, roomId: event.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5">
                  <option value="">Select a room</option>
                  {rooms.filter((room) => room.status === 'ACTIVE' && room.housekeepingStatus !== 'OUT_OF_SERVICE').map((room) => <option key={room.id} value={room.id}>Room {room.number} · {room.roomTypeName}</option>)}
                </select>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs font-semibold text-slate-700">Priority
                  <select value={hkTaskForm.priority} onChange={(event) => setHkTaskForm((value) => ({ ...value, priority: event.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5">
                    {['LOW', 'NORMAL', 'HIGH', 'URGENT'].map((priority) => <option key={priority} value={priority}>{priority}</option>)}
                  </select>
                </label>
                <label className="block text-xs font-semibold text-slate-700">Task type
                  <input required value={hkTaskForm.taskType} onChange={(event) => setHkTaskForm((value) => ({ ...value, taskType: event.target.value }))} maxLength={80} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5" />
                </label>
              </div>
              <label className="block text-xs font-semibold text-slate-700">Work notes
                <textarea value={hkTaskForm.notes} onChange={(event) => setHkTaskForm((value) => ({ ...value, notes: event.target.value }))} maxLength={1000} rows={3} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5" />
              </label>
              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button type="button" disabled={savingHkTask} onClick={() => setShowCreateHkModal(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold">Cancel</button>
                <button type="submit" disabled={savingHkTask || !rooms.some((room) => room.id === hkTaskForm.roomId)} className="rounded-xl bg-slate-950 px-4 py-2 text-xs font-bold text-white disabled:opacity-50">{savingHkTask ? 'Saving…' : 'Create task'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Cleaning completion uses the persisted task. The hotel schema currently has no configurable checklist records. */}
      {checklistRoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Room #{checklistRoom.number} Cleaning Task</h3>
                <p className="text-xs text-slate-500">Complete the persisted cleaning task after following this property’s cleaning procedure.</p>
              </div>
              <button
                type="button"
                onClick={() => setChecklistRoom(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
              {housekeepingTasks.find((task) => task.roomId === checklistRoom.id && ['TODO', 'IN_PROGRESS'].includes(task.status))?.notes || 'No task notes were entered for this room.'}
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setChecklistRoom(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCompleteChecklist}
                disabled={completingChecklist}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-all disabled:opacity-50 flex items-center gap-1.5"
              >
                {completingChecklist ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Approving...</span>
                  </>
                ) : (
                  <span>Complete Cleaning Task</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Create Maintenance Request */}
      {showMaintModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">Create Maintenance Ticket</h3>
              <button
                type="button"
                onClick={() => setShowMaintModal(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleCreateMaintenanceTicket} className="space-y-3.5">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Room Number *</label>
                <select
                  value={maintForm.roomNumber}
                  onChange={(e) => setMaintForm({ ...maintForm, roomNumber: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                >
                  {rooms.map((r) => (
                    <option key={r.id} value={r.number}>Room #{r.number} ({r.roomTypeName})</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Repair Category</label>
                  <select
                    value={maintForm.category}
                    onChange={(e) => setMaintForm({ ...maintForm, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  >
                    <option value="Electrical Repairs">Electrical Repairs</option>
                    <option value="Plumbing Repairs">Plumbing Repairs</option>
                    <option value="AC & Equipment Repairs">AC & Equipment</option>
                    <option value="Carpentry Repairs">Carpentry & Lock</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Severity</label>
                  <select
                    value={maintForm.severity}
                    onChange={(e) => setMaintForm({ ...maintForm, severity: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  >
                    <option value="LOW">LOW</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="HIGH">HIGH</option>
                    <option value="EMERGENCY">EMERGENCY</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Issue Description *</label>
                <textarea
                  rows={2}
                  required
                  placeholder="e.g. AC cooling low, tap dripping..."
                  value={maintForm.issueDescription}
                  onChange={(e) => setMaintForm({ ...maintForm, issueDescription: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
              <label className="flex items-center gap-2 p-2 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={maintForm.isOutOfOrder}
                  onChange={(e) => setMaintForm({ ...maintForm, isOutOfOrder: e.target.checked })}
                  className="w-4 h-4 text-rose-600 rounded"
                />
                <span>Block room (Out-of-Order) during repairs</span>
              </label>
              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowMaintModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#007F5F] hover:bg-[#004D39] text-white text-xs font-bold shadow-xs"
                >
                  Log Ticket
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Room Inspection Dialog */}
      {inspectingRoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg bg-white rounded-3xl p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Room #{inspectingRoom.number} Quality Inspection</h3>
                <p className="text-xs text-slate-500">Record condition before check-in or after checkout.</p>
              </div>
              <button
                type="button"
                onClick={() => setInspectingRoom(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setInspectionType('PRE_CHECKIN')}
                  className={`flex-1 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                    inspectionType === 'PRE_CHECKIN'
                      ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                      : 'bg-slate-50 text-slate-600 border-slate-200'
                  }`}
                >
                  Pre Check-in Inspection
                </button>
                <button
                  type="button"
                  onClick={() => setInspectionType('POST_CHECKOUT')}
                  className={`flex-1 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                    inspectionType === 'POST_CHECKOUT'
                      ? 'bg-blue-50 text-blue-900 border-blue-300'
                      : 'bg-slate-50 text-slate-600 border-slate-200'
                  }`}
                >
                  Post Check-out Inspection
                </button>
              </div>

              <p className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                No inspection checklist is configured for this property. Record observed issues below; approval marks the room inspected.
              </p>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Damages / Issues Noticed (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Broken water glass, stained linen..."
                  value={inspectionForm.damageNotes}
                  onChange={(e) => setInspectionForm({ ...inspectionForm, damageNotes: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Missing Items (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. TV Remote, Towel..."
                  value={inspectionForm.missingItemName}
                  onChange={(e) => setInspectionForm({ ...inspectionForm, missingItemName: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs"
                />
              </div>

              {(inspectionForm.damageNotes || inspectionForm.missingItemName) && (
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Claim amount (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={inspectionForm.estimatedCost}
                    onChange={(e) => setInspectionForm({ ...inspectionForm, estimatedCost: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
              )}
            </div>

            <div className="pt-2 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleFailInspectionWithDamage}
                className="px-3 py-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-800 text-xs font-bold hover:bg-rose-100"
              >
                Log Damage & Fail
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setInspectingRoom(null)}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handlePassInspection}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs"
                >
                  Pass Inspection
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
