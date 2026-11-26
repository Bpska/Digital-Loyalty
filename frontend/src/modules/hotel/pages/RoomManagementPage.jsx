import React, { useState, useEffect, useMemo, useCallback } from 'react';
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
  Images
} from 'lucide-react';
import { hotelApi } from '@/modules/hotel/api/hotelApi';
import { safeErrorMessage } from '@/core/api/apiError';
import { useAuthStore } from '@/shared/store/authStore';
import PricingRevenueSuitePage from './PricingRevenueSuitePage';

export default function RoomManagementPage({ defaultTab = 'manage-rooms' }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();

  // Active Tab: 'manage-rooms' | 'room-types' | 'availability' | 'housekeeping' | 'maintenance' | 'inspection' | 'room-pricing' | 'seasonal' | 'discounts'
  const tabFromQuery = searchParams.get('tab');
  const activeTab = tabFromQuery || defaultTab;

  const TAB_TO_ROUTE = {
    'manage-rooms': '/hotel/rooms',
    'room-types': '/hotel/room-types',
    'availability': '/hotel/room-availability',
    'housekeeping': '/hotel/housekeeping',
    'maintenance': '/hotel/room-maintenance',
    'inspection': '/hotel/room-inspection',
    'room-pricing': '/hotel/room-pricing',
    'seasonal': '/hotel/seasonal-pricing',
    'discounts': '/hotel/discounts-packages'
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

  // Core Hotel Property State
  const [properties, setProperties] = useState([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('klyro_selected_hotel_property_id') || '';
    }
    return '';
  });
  const [propertyDetails, setPropertyDetails] = useState(null);

  // Data Collections (Pure database records only)
  const [rooms, setRooms] = useState([]);
  const [roomTypes, setRoomTypes] = useState([]);
  const [operationsData, setOperationsData] = useState(null);
  const [housekeepingTasks, setHousekeepingTasks] = useState([]);
  const [maintenanceTickets, setMaintenanceTickets] = useState([]);
  const [disputeClaims, setDisputeClaims] = useState([]);

  const showNotice = (msg, type = 'success') => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 4500);
  };

  // ── Master Data Loader ─────────────────────────────────────────────
  const loadRoomManagementData = useCallback(async (targetPropId) => {
    setLoading(true);
    setError('');
    try {
      let props = await hotelApi.getProperties();
      let list = Array.isArray(props) ? props : (props?.data || []);
      if (list.length === 0) {
        // Fallback to public hotel catalog properties if extranet is empty
        const pub = await hotelApi.getPublicProperties();
        list = Array.isArray(pub) ? pub : (pub?.data || []);
      }
      setProperties(list);

      const cachedPropId = typeof window !== 'undefined' ? localStorage.getItem('klyro_selected_hotel_property_id') : '';
      const validSelected = list.some((p) => p.id === selectedPropertyId) ? selectedPropertyId : null;
      const validCached = list.some((p) => p.id === cachedPropId) ? cachedPropId : null;
      const propId = targetPropId || validCached || validSelected || list[0]?.id || '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d';
      if (propId) {
        setSelectedPropertyId(propId);
        if (typeof window !== 'undefined') {
          localStorage.setItem('klyro_selected_hotel_property_id', propId);
        }

        // Parallel fetch of real database records
        const [detailedProp, ops, hkTasks, maintTickets, disputes] = await Promise.all([
          hotelApi.getProperty(propId).catch(() => null),
          hotelApi.getOperationsDashboard(propId).catch(() => null),
          hotelApi.getHousekeepingBoard(propId).catch(() => []),
          hotelApi.getMaintenance(propId).catch(() => []),
          hotelApi.getDisputes(propId).catch(() => [])
        ]);

        const fallbackProp = list.find((p) => p.id === propId) || list[0] || null;
        const resolvedProp =
          detailedProp?.roomTypes
            ? detailedProp
            : detailedProp?.data?.roomTypes
            ? detailedProp.data
            : fallbackProp;

        setPropertyDetails(resolvedProp);
        setOperationsData(ops);
        setHousekeepingTasks(Array.isArray(hkTasks) ? hkTasks : (hkTasks?.data || []));
        setMaintenanceTickets(Array.isArray(maintTickets) ? maintTickets : (maintTickets?.data || []));
        setDisputeClaims(Array.isArray(disputes) ? disputes : (disputes?.data || []));

        // Extract Room Types directly from DB
        const rawTypes = resolvedProp?.roomTypes || [];
        const rTypes = rawTypes.map((rt) => {
          const assets = Array.isArray(rt.mediaAssets) ? rt.mediaAssets : [];
          const propAssets = Array.isArray(resolvedProp?.mediaAssets)
            ? resolvedProp.mediaAssets.filter((m) => m.roomTypeId === rt.id)
            : [];
          const merged = assets.length > 0 ? assets : propAssets;
          return {
            ...rt,
            mediaAssets: merged,
          };
        });
        setRoomTypes(rTypes);
        if (rTypes.length > 0) {
          setAddRoomForm((prev) => ({
            ...prev,
            roomTypeId: rTypes.some((rt) => rt.id === prev.roomTypeId) ? prev.roomTypeId : rTypes[0].id,
          }));
        }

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
                  mediaAssets: rt.mediaAssets || [],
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
            rawRooms.push({
              id: r.id,
              propertyId: propId,
              number: r.number,
              floor: r.floor || '1',
              roomTypeId: r.roomTypeId,
              roomTypeName: r.roomType?.name || 'Standard Room',
              bedType: 'KING',
              maxOccupancy: 2,
              maxAdults: 2,
              maxChildren: 0,
              status: r.status || 'ACTIVE',
              housekeepingStatus: r.housekeepingStatus || 'CLEAN',
              assignments: r.assignments || [],
              updatedAt: r.updatedAt
            });
          });
        }

        // Sort rooms naturally by room number
        setRooms(rawRooms.sort((a, b) => a.number.localeCompare(b.number, undefined, { numeric: true })));
      }
    } catch (err) {
      if (err?.statusCode === 401 || err?.status === 401 || err?.code === 'AUTH_TOKEN_INVALID') {
        console.warn('[RoomManagement] Session reconnecting or expired:', err?.message || err);
      } else {
        setError(safeErrorMessage(err, 'Failed to load room management records.'));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRoomManagementData();
  }, [loadRoomManagementData]);

  // Handle URL action trigger like ?action=add-room
  useEffect(() => {
    if (searchParams.get('action') === 'add-room') {
      setShowAddRoomModal(true);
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
  const [addRoomForm, setAddRoomForm] = useState({
    number: '',
    floor: '1',
    roomTypeId: ''
  });
  const [addRoomImages, setAddRoomImages] = useState([]); // [{ id, previewUrl, dataUrl?, url?, name }]
  const [addRoomVideo, setAddRoomVideo] = useState(null); // { previewUrl, dataUrl?, url?, name }
  const [savingAddRoom, setSavingAddRoom] = useState(false);
  const [galleryRoomType, setGalleryRoomType] = useState(null);

  // Edit Room Modal State
  const [editingRoom, setEditingRoom] = useState(null);
  const [editRoomForm, setEditRoomForm] = useState({
    number: '',
    floor: '1',
    roomTypeId: '',
    status: 'ACTIVE',
    housekeepingStatus: 'CLEAN'
  });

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

  const readFileAsDataUrl = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

  const parseRoomNumbers = (raw) => {
    const tokens = String(raw || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const out = [];
    for (const token of tokens) {
      const rangeMatch = /^(\d+)\s*-\s*(\d+)$/.exec(token);
      if (rangeMatch) {
        const start = Number(rangeMatch[1]);
        const end = Number(rangeMatch[2]);
        if (Number.isInteger(start) && Number.isInteger(end) && end >= start && end - start <= 50) {
          for (let n = start; n <= end; n++) out.push(String(n));
          continue;
        }
      }
      out.push(token);
    }
    return [...new Set(out)];
  };

  const handleSelectRoomImages = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const loaded = await Promise.all(
      files.map(async (f) => {
        const dataUrl = await readFileAsDataUrl(f);
        return {
          id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
          name: f.name,
          previewUrl: dataUrl,
          dataUrl,
        };
      })
    );
    setAddRoomImages((prev) => [...prev, ...loaded]);
    e.target.value = '';
  };

  const handleSelectRoomVideo = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 40 * 1024 * 1024) {
      showNotice('Video file must be under 40 MB.', 'error');
      return;
    }
    const dataUrl = await readFileAsDataUrl(file);
    setAddRoomVideo({ name: file.name, previewUrl: dataUrl, dataUrl });
    e.target.value = '';
  };

  // Action: Add Room (Single or Multiple Rooms + Multiple Images + Video)
  const handleAddRoom = async (e) => {
    e.preventDefault();
    const roomNumbers = parseRoomNumbers(addRoomForm.number);
    if (roomNumbers.length === 0) {
      showNotice('Please enter one or more room numbers (e.g. 105 or 105, 106 or 105-110)', 'error');
      return;
    }
    const targetRoomTypeId = addRoomForm.roomTypeId || roomTypes[0]?.id;
    if (!targetRoomTypeId) {
      showNotice('Please create at least one room category first', 'error');
      return;
    }
    const propId = selectedPropertyId || (typeof window !== 'undefined' && localStorage.getItem('klyro_selected_hotel_property_id')) || properties[0]?.id || '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d';
    setSavingAddRoom(true);
    try {
      let createdCount = 0;
      for (const roomNum of roomNumbers) {
        if (rooms.some((r) => String(r.number).trim() === roomNum)) continue;
        await hotelApi.createRoom(propId, {
          number: roomNum,
          floor: String(addRoomForm.floor || '1'),
          roomTypeId: targetRoomTypeId
        });
        createdCount++;
      }

      // Upload & attach multiple images to the selected Room Type
      let uploadedMediaCount = 0;
      for (let i = 0; i < addRoomImages.length; i++) {
        const img = addRoomImages[i];
        let finalUrl = img.url;
        if (!finalUrl && img.dataUrl) {
          const uploaded = await hotelApi.uploadMediaFile(img.dataUrl, img.name);
          finalUrl = uploaded?.url || uploaded?.data?.url;
        }
        if (finalUrl) {
          await hotelApi.addMediaAsset(
            {
              url: finalUrl,
              roomTypeId: targetRoomTypeId,
              tag: 'Room Photo',
              caption: img.name || `Room Photo ${i + 1}`,
              sortOrder: i,
              isCover: i === 0,
            },
            propId
          );
          uploadedMediaCount++;
        }
      }

      // Upload & attach video if provided
      if (addRoomVideo) {
        let finalVideoUrl = addRoomVideo.url;
        if (!finalVideoUrl && addRoomVideo.dataUrl) {
          const uploaded = await hotelApi.uploadMediaFile(addRoomVideo.dataUrl, addRoomVideo.name);
          finalVideoUrl = uploaded?.url || uploaded?.data?.url;
        }
        if (finalVideoUrl) {
          await hotelApi.addMediaAsset(
            {
              url: finalVideoUrl,
              roomTypeId: targetRoomTypeId,
              tag: 'VIDEO',
              caption: addRoomVideo.name || 'Room Walkthrough Video',
              sortOrder: addRoomImages.length,
              isCover: false,
            },
            propId
          );
          uploadedMediaCount++;
        }
      }

      showNotice(
        `Added ${createdCount} room(s)${uploadedMediaCount > 0 ? ` and ${uploadedMediaCount} media item(s)` : ''} successfully!`
      );
      setShowAddRoomModal(false);
      setAddRoomForm({ number: '', floor: '1', roomTypeId: '' });
      setAddRoomImages([]);
      setAddRoomVideo(null);
      await loadRoomManagementData(propId);
    } catch (err) {
      showNotice(safeErrorMessage(err, 'Failed to create room(s)'), 'error');
    } finally {
      setSavingAddRoom(false);
    }
  };

  // Action: Edit Room
  const handleEditRoom = async (e) => {
    e.preventDefault();
    if (!editingRoom) return;
    try {
      await hotelApi.updateRoom(editingRoom.id, {
        number: editRoomForm.number.trim(),
        floor: String(editRoomForm.floor || '1'),
        roomTypeId: editRoomForm.roomTypeId,
        status: editRoomForm.status,
        housekeepingStatus: editRoomForm.housekeepingStatus
      });
      showNotice(`Room #${editRoomForm.number} updated successfully!`);
      setEditingRoom(null);
      await loadRoomManagementData(selectedPropertyId);
    } catch (err) {
      showNotice(safeErrorMessage(err, 'Failed to update room'), 'error');
    }
  };

  // Action: Delete Room
  const handleDeleteRoom = async (room) => {
    if (!window.confirm(`Are you sure you want to delete Room #${room.number}? This will permanently remove it from the hotel inventory.`)) {
      return;
    }
    try {
      await hotelApi.deleteRoom(room.id);
      showNotice(`Room #${room.number} deleted successfully.`);
      await loadRoomManagementData(selectedPropertyId);
    } catch (err) {
      showNotice(safeErrorMessage(err, 'Failed to delete room. Ensure room has no active reservations.'), 'error');
    }
  };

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

    try {
      let created = 0;
      for (let i = 0; i < count; i++) {
        const roomNum = bulkRoomForm.prefix ? `${bulkRoomForm.prefix}${start + i}` : String(start + i);
        // Skip if already exists
        if (rooms.some((r) => r.number === roomNum)) continue;
        await hotelApi.createRoom(selectedPropertyId, {
          number: roomNum,
          floor: String(bulkRoomForm.floor || '1'),
          roomTypeId: targetRoomTypeId
        });
        created++;
      }
      showNotice(`Bulk creation completed: ${created} rooms added.`);
      setShowBulkRoomModal(false);
      await loadRoomManagementData(selectedPropertyId);
    } catch (err) {
      showNotice(safeErrorMessage(err, 'Bulk room creation failed partially.'), 'error');
      await loadRoomManagementData(selectedPropertyId);
    }
  };

  // ═════════════════════════════════════════════════════════════════════
  // ── 2.2 ROOM TYPES & FACILITIES STATE & HANDLERS ────────────────────
  // ═════════════════════════════════════════════════════════════════════
  const [showAddTypeModal, setShowAddTypeModal] = useState(false);
  const [editingType, setEditingType] = useState(null);

  const [typeForm, setTypeForm] = useState({
    name: '',
    category: 'Deluxe Room',
    description: '',
    bedType: 'KING',
    maxAdults: 2,
    maxChildren: 1,
    maxOccupancy: 3,
    baseOccupancy: 2,
    sizeSqft: 280,
    hasAc: true,
    hasTv: true,
    hasWifi: true,
    hasBalcony: false,
    hasAttachedBath: true,
    hasTeaCoffee: true,
    hasRoomService: true
  });

  const handleSaveRoomType = async (e) => {
    e.preventDefault();
    if (!typeForm.name.trim()) {
      showNotice('Please provide a room category name', 'error');
      return;
    }
    const cachedPropId = typeof window !== 'undefined' ? localStorage.getItem('klyro_selected_hotel_property_id') : '';
    let targetPropId = selectedPropertyId || cachedPropId || properties[0]?.id;
    if (!targetPropId) {
      try {
        const freshProps = await hotelApi.getProperties();
        const list = Array.isArray(freshProps) ? freshProps : (freshProps?.data || []);
        if (list.length > 0) {
          setProperties(list);
          targetPropId = list[0]?.id;
          setSelectedPropertyId(targetPropId);
        } else {
          const pub = await hotelApi.getPublicProperties();
          const pubList = Array.isArray(pub) ? pub : (pub?.data || []);
          if (pubList.length > 0) {
            setProperties(pubList);
            targetPropId = pubList[0]?.id;
            setSelectedPropertyId(targetPropId);
          }
        }
      } catch (propErr) {
        console.warn('Property resolution retry:', propErr);
      }
    }
    if (!targetPropId) {
      targetPropId = '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d';
      setSelectedPropertyId(targetPropId);
    }
    if (typeof window !== 'undefined') {
      localStorage.setItem('klyro_selected_hotel_property_id', targetPropId);
    }
    try {
      const maxGuests = Math.max(1, Number(typeForm.maxOccupancy || 2));
      const maxAdults = Math.max(1, Math.min(Number(typeForm.maxAdults || 2), maxGuests));
      const maxChildren = Math.max(0, maxGuests - maxAdults);
      const baseOccupancy = Math.min(Number(typeForm.baseOccupancy || 2), maxGuests);
      const sizeSqft = Number(typeForm.sizeSqft || 250);

      if (editingType) {
        await hotelApi.updateRoomType(editingType.id, {
          name: typeForm.name.trim(),
          description: typeForm.description,
          bedType: typeForm.bedType,
          maxAdults,
          maxChildren,
          maxOccupancy: maxGuests,
          baseOccupancy,
          sizeSqft
        });
        showNotice(`Room category "${typeForm.name}" updated!`);
      } else {
        const created = await hotelApi.createRoomType(targetPropId, {
          name: typeForm.name.trim(),
          description: typeForm.description,
          bedType: typeForm.bedType,
          maxAdults,
          maxChildren,
          maxOccupancy: maxGuests,
          baseOccupancy,
          sizeSqft
        });
        const newId = created?.id || created?.data?.id;
        if (newId) {
          setAddRoomForm((prev) => ({ ...prev, roomTypeId: newId }));
        }
        showNotice(`Room category "${typeForm.name}" created!`);
      }
      setShowAddTypeModal(false);
      setEditingType(null);
      await loadRoomManagementData(targetPropId);
    } catch (err) {
      showNotice(safeErrorMessage(err, 'Failed to save room category'), 'error');
    }
  };

  const handleDeleteRoomType = async (rt) => {
    if (!window.confirm(`Delete category "${rt.name}"? This can only be done if no physical rooms are currently assigned to it.`)) {
      return;
    }
    try {
      await hotelApi.deleteRoomType(rt.id);
      showNotice(`Room category "${rt.name}" deleted.`);
      await loadRoomManagementData(selectedPropertyId);
    } catch (err) {
      showNotice(safeErrorMessage(err, 'Cannot delete room category with active physical rooms.'), 'error');
    }
  };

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
  const [showCreateHkModal, setShowCreateHkModal] = useState(false);
  const [hkTaskForm, setHkTaskForm] = useState({
    roomId: '',
    priority: 'NORMAL',
    taskType: 'CHECKOUT_CLEAN',
    notes: ''
  });

  // Cleaning Checklist Inspection State
  const [checklistRoom, setChecklistRoom] = useState(null);
  const [completingChecklist, setCompletingChecklist] = useState(false);
  const [checklistItems, setChecklistItems] = useState({
    linenReplaced: false,
    bathroomCleaned: false,
    surfacesDusted: false,
    amenitiesRestocked: false,
    trashEmptied: false,
    floorMopped: false
  });

  const handleCreateHkTask = async (e) => {
    e.preventDefault();
    if (!hkTaskForm.roomId) {
      showNotice('Please select a room', 'error');
      return;
    }
    try {
      await hotelApi.createHousekeepingTask({
        propertyId: selectedPropertyId,
        roomId: hkTaskForm.roomId,
        priority: hkTaskForm.priority,
        taskType: hkTaskForm.taskType,
        notes: hkTaskForm.notes
      });
      showNotice('Housekeeping task created and room marked for turnaround!');
      setShowCreateHkModal(false);
      setHkTaskForm({ roomId: '', priority: 'NORMAL', taskType: 'CHECKOUT_CLEAN', notes: '' });
      await loadRoomManagementData(selectedPropertyId);
    } catch (err) {
      showNotice(safeErrorMessage(err, 'Failed to create cleaning task'), 'error');
    }
  };

  const handleUpdateHkTaskStatus = async (taskId, newStatus, targetRoomId) => {
    try {
      await hotelApi.updateHousekeepingTask(taskId, { status: newStatus });
      if (newStatus === 'DONE' && targetRoomId) {
        await hotelApi.updateRoom(targetRoomId, { housekeepingStatus: 'CLEAN' }).catch(() => null);
        setRooms((prev) =>
          prev.map((r) =>
            r.id === targetRoomId ? { ...r, housekeepingStatus: 'CLEAN' } : r
          )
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
    setCompletingChecklist(true);
    try {
      // 1. Mark room clean in database
      await hotelApi.updateRoom(checklistRoom.id, { housekeepingStatus: 'CLEAN' });

      // 2. If there's an associated task, mark it DONE
      const associatedTask = housekeepingTasks.find((t) => t.roomId === checklistRoom.id && t.status !== 'DONE');
      if (associatedTask) {
        await hotelApi.updateHousekeepingTask(associatedTask.id, { status: 'DONE' }).catch((e) =>
          console.warn('Housekeeping task status update:', e)
        );
      }

      // 3. Immediate optimistic UI sync so room moves instantly to Clean & Ready
      setRooms((prev) =>
        prev.map((r) =>
          r.id === checklistRoom.id ? { ...r, housekeepingStatus: 'CLEAN' } : r
        )
      );
      setHousekeepingTasks((prev) =>
        prev.map((t) =>
          t.roomId === checklistRoom.id ? { ...t, status: 'DONE' } : t
        )
      );

      showNotice(`Room #${checklistRoom.number} verified clean & ready!`);
      setChecklistRoom(null);
      await loadRoomManagementData(selectedPropertyId);
    } catch (err) {
      showNotice(safeErrorMessage(err, 'Failed to complete checklist'), 'error');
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
        reportedBy: user?.name || maintForm.reportedBy
      });

      // If Block Room was checked, also update room in DB to OUT_OF_ORDER
      if (maintForm.isOutOfOrder) {
        const targetRoom = rooms.find((r) => r.number === maintForm.roomNumber);
        if (targetRoom) {
          await hotelApi.updateRoom(targetRoom.id, { status: 'OUT_OF_ORDER' });
        }
      }

      showNotice(`Maintenance ticket logged for Room #${maintForm.roomNumber}!`);
      setShowMaintModal(false);
      setMaintForm({
        roomNumber: '',
        issueDescription: '',
        severity: 'MEDIUM',
        category: 'Electrical Repairs',
        isOutOfOrder: false,
        reportedBy: 'Front Desk'
      });
      await loadRoomManagementData(selectedPropertyId);
    } catch (err) {
      showNotice(safeErrorMessage(err, 'Failed to log maintenance request'), 'error');
    }
  };

  const handleResolveMaintenanceTicket = async (ticket) => {
    try {
      await hotelApi.updateMaintenance(ticket.id, { status: 'RESOLVED' });
      // If room was out of order, prompt to unblock
      const targetRoom = rooms.find((r) => r.number === ticket.roomNumber);
      if (targetRoom && targetRoom.status === 'OUT_OF_ORDER') {
        await hotelApi.updateRoom(targetRoom.id, { status: 'ACTIVE' });
      }
      showNotice(`Maintenance ticket for Room #${ticket.roomNumber} resolved!`);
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
    furnitureOk: true,
    electricalOk: true,
    bathroomOk: true,
    safetyLocksOk: true,
    damageNotes: '',
    missingItemName: '',
    estimatedCost: 0,
    inspectorName: user?.name || 'Duty Manager'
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
        await hotelApi.createDamageClaim({
          type: inspectionForm.missingItemName ? 'MISSING_ITEMS' : 'DAMAGE_CLAIM',
          amount: Number(inspectionForm.estimatedCost || 0),
          description: `Room #${inspectingRoom.number} [${inspectionType}]: ${inspectionForm.damageNotes || ''} ${inspectionForm.missingItemName ? `(Missing: ${inspectionForm.missingItemName})` : ''}`
        });
      }
      // Set room status back to DIRTY or OUT_OF_ORDER
      await hotelApi.updateRoom(inspectingRoom.id, {
        housekeepingStatus: 'DIRTY',
        status: inspectionForm.estimatedCost > 500 ? 'OUT_OF_ORDER' : 'ACTIVE'
      });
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
    const available = Math.max(0, total - occupied - outOfOrder);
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
            onClick={() => setError('')}
            className="text-xs font-bold text-rose-600 hover:text-rose-900 px-2 py-0.5"
          >
            ✕
          </button>
        </div>
      )}

      {/* ── 🌟 Master Room Management Header Banner with 3D Hotel Model ── */}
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
                      loadRoomManagementData(id);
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
              </div>

              <div>
                <div className="inline-block">
                  <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-white drop-shadow-sm flex items-center gap-2">
                    <span>2. Room Management</span>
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
                      fill="url(#goldUnderlineSwooshRooms)"
                    />
                    <defs>
                      <linearGradient id="goldUnderlineSwooshRooms" x1="4" y1="8" x2="236" y2="8" gradientUnits="userSpaceOnUse">
                        <stop stopColor="#EAB308" />
                        <stop offset="0.5" stopColor="#FDE047" />
                        <stop offset="1" stopColor="#EAB308" stopOpacity="0.85" />
                      </linearGradient>
                    </defs>
                  </svg>
                </div>

                <p className="text-emerald-100/90 text-xs sm:text-sm font-normal mt-2 leading-relaxed max-w-md lg:max-w-lg">
                  Complete operational suite for physical rooms, room categories & facilities, live availability, housekeeping turnarounds, repair tickets, and room inspections.
                </p>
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
                  setShowAddRoomModal(true);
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
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm font-mono shadow-xs ${
                              isOutOfOrder
                                ? 'bg-rose-100 text-rose-800'
                                : isClean
                                ? 'bg-emerald-100 text-emerald-900'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            #{room.number}
                          </div>
                          <div>
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                              Floor {room.floor}
                            </span>
                            <h4 className="text-xs font-black text-slate-900 leading-tight">
                              {room.roomTypeName}
                            </h4>
                          </div>
                        </div>

                        <span
                          className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full border ${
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
                        </span>
                      </div>

                      {/* Room Type Cover Photo / Media Preview */}
                      {(() => {
                        const photos = (room.mediaAssets || []).filter((m) => m.tag !== 'VIDEO');
                        const videos = (room.mediaAssets || []).filter((m) => m.tag === 'VIDEO');
                        if (photos.length === 0 && videos.length === 0) return null;
                        return (
                          <button
                            type="button"
                            onClick={() => setGalleryRoomType(roomTypes.find((rt) => rt.id === room.roomTypeId) || { id: room.roomTypeId, name: room.roomTypeName, bedType: room.bedType, mediaAssets: room.mediaAssets })}
                            className="w-full mb-2.5 rounded-xl overflow-hidden border border-slate-200 relative group text-left"
                          >
                            {photos[0] ? (
                              <img src={photos[0].url} alt={room.roomTypeName} className="w-full h-24 object-cover group-hover:scale-105 transition-transform duration-300" />
                            ) : (
                              <div className="w-full h-24 bg-slate-900 flex items-center justify-center text-white text-xs font-bold gap-1.5">
                                <Video className="w-4 h-4 text-emerald-400" />
                                <span>Room Video</span>
                              </div>
                            )}
                            <div className="absolute bottom-1.5 right-1.5 flex items-center gap-1">
                              {photos.length > 0 && (
                                <span className="px-1.5 py-0.5 rounded-md bg-black/70 text-white text-[10px] font-bold flex items-center gap-1">
                                  <Images className="w-3 h-3" /> {photos.length}
                                </span>
                              )}
                              {videos.length > 0 && (
                                <span className="px-1.5 py-0.5 rounded-md bg-emerald-600/90 text-white text-[10px] font-bold flex items-center gap-1">
                                  <Video className="w-3 h-3" /> {videos.length}
                                </span>
                              )}
                            </div>
                          </button>
                        );
                      })()}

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
                              isOutOfOrder ? 'text-rose-700' : 'text-emerald-700'
                            }`}
                          >
                            {isOutOfOrder ? 'Blocked' : 'Ready'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center gap-1.5 pt-3 border-t border-slate-100 mt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingRoom(room);
                          setEditRoomForm({
                            number: room.number,
                            floor: room.floor,
                            roomTypeId: room.roomTypeId,
                            status: room.status,
                            housekeepingStatus: room.housekeepingStatus
                          });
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
                        onClick={() => handleDeleteRoom(room)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                        title="Delete Room"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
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
                onClick={() => setShowAddRoomModal(true)}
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
              <p className="text-xs text-slate-500">Configure bedding, guest capacities, and room amenities.</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingType(null);
                setTypeForm({
                  name: '',
                  category: 'Deluxe Room',
                  description: '',
                  bedType: 'KING',
                  maxAdults: 2,
                  maxChildren: 1,
                  maxOccupancy: 3,
                  baseOccupancy: 2,
                  sizeSqft: 280,
                  hasAc: true,
                  hasTv: true,
                  hasWifi: true,
                  hasBalcony: false,
                  hasAttachedBath: true,
                  hasTeaCoffee: true,
                  hasRoomService: true
                });
                setShowAddTypeModal(true);
              }}
              className="px-3.5 py-1.5 rounded-xl bg-[#007F5F] hover:bg-[#004D39] text-white text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Category</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {roomTypes.map((rt) => {
              const assignedCount = rooms.filter((r) => r.roomTypeId === rt.id).length;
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
                      <span className="text-xs font-black text-slate-900 font-mono px-2 py-1 rounded-lg bg-slate-100">
                        {assignedCount} Room{assignedCount !== 1 ? 's' : ''}
                      </span>
                    </div>

                    {/* Room Type Photos & Video Preview */}
                    {(() => {
                      const photos = (rt.mediaAssets || []).filter((m) => m.tag !== 'VIDEO');
                      const videos = (rt.mediaAssets || []).filter((m) => m.tag === 'VIDEO');
                      if (photos.length === 0 && videos.length === 0) return null;
                      return (
                        <button
                          type="button"
                          onClick={() => setGalleryRoomType(rt)}
                          className="w-full mb-3 rounded-xl overflow-hidden border border-slate-200 relative group text-left"
                        >
                          {photos[0] ? (
                            <img src={photos[0].url} alt={rt.name} className="w-full h-36 object-cover group-hover:scale-105 transition-transform duration-300" />
                          ) : (
                            <div className="w-full h-36 bg-slate-900 flex items-center justify-center text-white text-xs font-bold gap-2">
                              <Video className="w-5 h-5 text-emerald-400" />
                              <span>Watch Room Video</span>
                            </div>
                          )}
                          <div className="absolute bottom-2 right-2 flex items-center gap-1.5">
                            {photos.length > 0 && (
                              <span className="px-2 py-0.5 rounded-md bg-black/75 text-white text-[10px] font-bold flex items-center gap-1">
                                <Images className="w-3 h-3" /> {photos.length} Photo{photos.length > 1 ? 's' : ''}
                              </span>
                            )}
                            {videos.length > 0 && (
                              <span className="px-2 py-0.5 rounded-md bg-emerald-600/90 text-white text-[10px] font-bold flex items-center gap-1">
                                <Video className="w-3 h-3" /> Video
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })()}

                    <p className="text-xs text-slate-500 line-clamp-2 mb-4">
                      {rt.description || 'Spacious air-conditioned room with modern amenities and high-speed Wi-Fi.'}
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

                    {/* Facilities Chips */}
                    <div className="flex flex-wrap gap-1.5 mb-4">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-bold">
                        <Wifi className="w-3 h-3 text-emerald-600" /> Free Wi-Fi
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-bold">
                        <Tv className="w-3 h-3 text-blue-600" /> Smart TV
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-bold">
                        <Bath className="w-3 h-3 text-teal-600" /> Attached Bath
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-bold">
                        <Coffee className="w-3 h-3 text-amber-600" /> Tea/Coffee
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setGalleryRoomType(rt)}
                      className="py-1.5 px-3 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold transition-all flex items-center gap-1.5"
                    >
                      <Images className="w-3.5 h-3.5" />
                      <span>Photos ({(rt.mediaAssets || []).length})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingType(rt);
                        setTypeForm({
                          name: rt.name,
                          category: rt.name,
                          description: rt.description || '',
                          bedType: rt.bedType || 'KING',
                          maxAdults: rt.maxAdults || 2,
                          maxChildren: rt.maxChildren || 0,
                          maxOccupancy: rt.maxOccupancy || 2,
                          baseOccupancy: rt.baseOccupancy || 2,
                          sizeSqft: rt.sizeSqft || 280,
                          hasAc: true,
                          hasTv: true,
                          hasWifi: true,
                          hasBalcony: true,
                          hasAttachedBath: true,
                          hasTeaCoffee: true,
                          hasRoomService: true
                        });
                        setShowAddTypeModal(true);
                      }}
                      className="flex-1 py-1.5 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all text-center"
                    >
                      Edit Category
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteRoomType(rt)}
                      className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                      title="Delete category"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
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
              const activeAssignment = room.assignments?.find((a) => a.status === 'ACTIVE');
              const isBlocked = room.status === 'OUT_OF_ORDER';
              const isOccupied = Boolean(activeAssignment);
              const isDirty = room.housekeepingStatus === 'DIRTY';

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
                      {isBlocked ? 'BLOCKED' : isOccupied ? 'OCCUPIED' : isDirty ? 'DIRTY' : 'AVAILABLE'}
                    </span>
                  </div>

                  <p className="text-xs font-bold text-slate-800">{room.roomTypeName}</p>
                  <p className="text-[11px] text-slate-500">Floor {room.floor} · {room.bedType} Bed</p>

                  <div className="mt-3 pt-3 border-t border-slate-100/80 flex items-center justify-between text-xs">
                    <button
                      type="button"
                      onClick={() => handleToggleRoomBlock(room)}
                      className="text-[11px] font-bold text-slate-600 hover:text-slate-900 underline"
                    >
                      {isBlocked ? 'Unblock Room' : 'Block Room'}
                    </button>
                    <span className="text-[10px] text-slate-400 font-medium font-mono">
                      {isOccupied ? 'Stay Active' : 'Free for Guest'}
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
              <p className="text-xs text-slate-500">Track dirty rooms, assign cleaning tasks, and verify cleanliness checklists.</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setHkTaskForm({ roomId: rooms[0]?.id || '', priority: 'NORMAL', taskType: 'CHECKOUT_CLEAN', notes: '' });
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
                <span className="font-mono font-bold text-xs bg-amber-100 text-amber-800 px-2 py-0.5 rounded-md">
                  {rooms.filter((r) => r.housekeepingStatus === 'DIRTY').length}
                </span>
              </div>

              <div className="space-y-2.5">
                {rooms.filter((r) => r.housekeepingStatus === 'DIRTY').map((r) => (
                  <div key={r.id} className="p-3 bg-white rounded-xl border border-amber-200 shadow-xs flex items-center justify-between">
                    <div>
                      <span className="text-sm font-black font-mono text-slate-900">Room #{r.number}</span>
                      <p className="text-[10px] text-slate-500">Floor {r.floor} · {r.roomTypeName}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setChecklistRoom(r);
                        setChecklistItems({
                          linenReplaced: false,
                          bathroomCleaned: false,
                          surfacesDusted: false,
                          amenitiesRestocked: false,
                          trashEmptied: false,
                          floorMopped: false
                        });
                      }}
                      className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-bold shadow-xs transition-all"
                    >
                      Clean Checklist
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
                <span className="font-mono font-bold text-xs bg-blue-100 text-blue-800 px-2 py-0.5 rounded-md">
                  {housekeepingTasks.filter((t) => t.status === 'IN_PROGRESS').length}
                </span>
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
                <span className="font-mono font-bold text-xs bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-md">
                  {rooms.filter((r) => r.housekeepingStatus === 'CLEAN' || r.housekeepingStatus === 'INSPECTED').length}
                </span>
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
              const isOpen = t.status === 'OPEN';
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
                        furnitureOk: true,
                        electricalOk: true,
                        bathroomOk: true,
                        safetyLocksOk: true,
                        damageNotes: '',
                        missingItemName: '',
                        estimatedCost: 0,
                        inspectorName: user?.name || 'Duty Manager'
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

      {/* ── SUBSECTION 1.7: ROOM PRICING ── */}
      {activeTab === 'room-pricing' && (
        <PricingRevenueSuitePage
          showHeader={false}
          defaultTab="room-pricing"
          activeTabOverride="room-pricing"
          onTabChange={(t) => setActiveTab(t)}
        />
      )}

      {/* ── SUBSECTION 1.8: SEASONAL PRICING ── */}
      {activeTab === 'seasonal' && (
        <PricingRevenueSuitePage
          showHeader={false}
          defaultTab="seasonal"
          activeTabOverride="seasonal"
          onTabChange={(t) => setActiveTab(t)}
        />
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

      {/* Modal: Add Room (Multiple Rooms + Multiple Images + Video Upload) */}
      {showAddRoomModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="w-full max-w-xl bg-white rounded-3xl p-6 shadow-xl space-y-4 my-auto max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Add Hotel Room(s) & Media</h3>
                <p className="text-[11px] text-slate-500">Add one or multiple rooms, upload multiple photos, and attach a room video.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddRoomModal(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleAddRoom} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Room Number(s) *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 105 or 105, 106 or 105-110"
                    value={addRoomForm.number}
                    onChange={(e) => setAddRoomForm({ ...addRoomForm, number: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-1 focus:ring-[#007F5F]"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">
                    Tip: Enter comma-separated (101, 102) or range (101-105) to add multiple rooms.
                  </p>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Floor Level *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 1"
                    value={addRoomForm.floor}
                    onChange={(e) => setAddRoomForm({ ...addRoomForm, floor: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-1 focus:ring-[#007F5F]"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-700">Room Type / Category *</label>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingType(null);
                      setShowAddTypeModal(true);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-bold transition-colors"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add Category</span>
                  </button>
                </div>
                <select
                  value={addRoomForm.roomTypeId}
                  onChange={(e) => setAddRoomForm({ ...addRoomForm, roomTypeId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-1 focus:ring-[#007F5F]"
                >
                  {roomTypes.map((rt) => (
                    <option key={rt.id} value={rt.id}>
                      {rt.name} ({rt.bedType} Bed)
                    </option>
                  ))}
                </select>
              </div>

              {/* Multiple Images Upload Section */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <ImagePlus className="w-4 h-4 text-emerald-700" />
                    Multiple Room Photos ({addRoomImages.length})
                  </span>
                  <label className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer">
                    + Upload Images
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleSelectRoomImages}
                      className="hidden"
                    />
                  </label>
                </div>

                {addRoomImages.length > 0 && (
                  <div className="grid grid-cols-4 gap-2 pt-1">
                    {addRoomImages.map((img) => (
                      <div key={img.id} className="relative rounded-lg overflow-hidden border border-slate-200 bg-white h-16">
                        <img src={img.previewUrl} alt={img.name} className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setAddRoomImages((prev) => prev.filter((x) => x.id !== img.id))}
                          className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-black/70 text-white text-[10px] flex items-center justify-center"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Video Upload Section */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <Video className="w-4 h-4 text-emerald-700" />
                    Room Walkthrough Video
                  </span>
                  <label className="px-3 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold cursor-pointer">
                    + Upload Video
                    <input
                      type="file"
                      accept="video/*"
                      onChange={handleSelectRoomVideo}
                      className="hidden"
                    />
                  </label>
                </div>

                {addRoomVideo && (
                  <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-black">
                    <video src={addRoomVideo.previewUrl} controls className="w-full max-h-36" />
                    <button
                      type="button"
                      onClick={() => setAddRoomVideo(null)}
                      className="absolute top-1.5 right-1.5 px-2 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-bold"
                    >
                      Remove Video
                    </button>
                  </div>
                )}
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddRoomModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingAddRoom}
                  className="px-4 py-2 rounded-xl bg-[#007F5F] hover:bg-[#004D39] text-white text-xs font-bold shadow-xs disabled:opacity-60"
                >
                  {savingAddRoom ? 'Saving & Uploading…' : 'Create Room(s) & Save Media'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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
                        Room Photos ({photos.length})
                      </h4>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {photos.map((m) => (
                          <div key={m.id} className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100 group">
                            <img src={m.url} alt={m.caption || galleryRoomType.name} className="w-full h-32 object-cover" />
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
                        Room Video ({videos.length})
                      </h4>
                      <div className="space-y-2">
                        {videos.map((v) => (
                          <div key={v.id} className="relative rounded-xl overflow-hidden border border-slate-200 bg-black">
                            <video src={v.url} controls className="w-full max-h-64" />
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

      {/* Modal: Edit Room */}
      {editingRoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">Edit Room #{editingRoom.number}</h3>
              <button
                type="button"
                onClick={() => setEditingRoom(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleEditRoom} className="space-y-3.5">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Room Number *</label>
                <input
                  type="text"
                  required
                  value={editRoomForm.number}
                  onChange={(e) => setEditRoomForm({ ...editRoomForm, number: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Floor Level *</label>
                <input
                  type="text"
                  required
                  value={editRoomForm.floor}
                  onChange={(e) => setEditRoomForm({ ...editRoomForm, floor: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Room Category</label>
                <select
                  value={editRoomForm.roomTypeId}
                  onChange={(e) => setEditRoomForm({ ...editRoomForm, roomTypeId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                >
                  {roomTypes.map((rt) => (
                    <option key={rt.id} value={rt.id}>{rt.name}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Status</label>
                  <select
                    value={editRoomForm.status}
                    onChange={(e) => setEditRoomForm({ ...editRoomForm, status: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  >
                    <option value="ACTIVE">ACTIVE (Available)</option>
                    <option value="OUT_OF_ORDER">OUT_OF_ORDER (Blocked)</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Housekeeping</label>
                  <select
                    value={editRoomForm.housekeepingStatus}
                    onChange={(e) => setEditRoomForm({ ...editRoomForm, housekeepingStatus: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  >
                    <option value="CLEAN">CLEAN</option>
                    <option value="DIRTY">DIRTY</option>
                    <option value="INSPECTED">INSPECTED</option>
                    <option value="OUT_OF_SERVICE">OUT_OF_SERVICE</option>
                  </select>
                </div>
              </div>
              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingRoom(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#007F5F] hover:bg-[#004D39] text-white text-xs font-bold shadow-xs"
                >
                  Save Changes
                </button>
              </div>
            </form>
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
      {showAddTypeModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="w-full max-w-lg bg-white rounded-3xl p-6 shadow-xl space-y-4 my-8">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">
                {editingType ? 'Edit Room Category' : 'Create Room Category'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowAddTypeModal(false);
                  setEditingType(null);
                }}
                className="text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleSaveRoomType} className="space-y-3.5">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Category Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Executive Sea View Suite"
                  value={typeForm.name}
                  onChange={(e) => setTypeForm({ ...typeForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Bed Type</label>
                  <select
                    value={typeForm.bedType}
                    onChange={(e) => setTypeForm({ ...typeForm, bedType: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  >
                    <option value="KING">King Master Bed</option>
                    <option value="QUEEN">Queen Double Bed</option>
                    <option value="TWIN">Twin Single Beds</option>
                    <option value="SINGLE">Single Bed</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Max Guests</label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={typeForm.maxOccupancy}
                    onChange={(e) => setTypeForm({ ...typeForm, maxOccupancy: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Description</label>
                <textarea
                  rows={2}
                  placeholder="Describe room amenities, view and decor..."
                  value={typeForm.description}
                  onChange={(e) => setTypeForm({ ...typeForm, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddTypeModal(false);
                    setEditingType(null);
                  }}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#007F5F] hover:bg-[#004D39] text-white text-xs font-bold shadow-xs"
                >
                  Save Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Cleaning Checklist Inspection */}
      {checklistRoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Room #{checklistRoom.number} Cleaning Checklist</h3>
                <p className="text-xs text-slate-500">Verify all items before marking ready.</p>
              </div>
              <button
                type="button"
                onClick={() => setChecklistRoom(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            <div className="space-y-2.5 py-2">
              {[
                { key: 'linenReplaced', label: 'Fresh Linen & Pillow Covers Replaced' },
                { key: 'bathroomCleaned', label: 'Bathroom Sanitized & Fresh Towels Hung' },
                { key: 'surfacesDusted', label: 'Tables, Headboard & Remotes Disinfected' },
                { key: 'amenitiesRestocked', label: 'Water Bottles, Soaps & Shampoos Replenished' },
                { key: 'trashEmptied', label: 'Trash Bins Emptied with Clean Liners' },
                { key: 'floorMopped', label: 'Floor Vacuumed & Mopped Clean' }
              ].map((item) => (
                <label key={item.key} className="flex items-center gap-3 p-2.5 rounded-xl border border-slate-200 bg-slate-50/50 cursor-pointer hover:bg-emerald-50/40">
                  <input
                    type="checkbox"
                    checked={checklistItems[item.key]}
                    onChange={(e) => setChecklistItems({ ...checklistItems, [item.key]: e.target.checked })}
                    className="w-4 h-4 text-[#007F5F] rounded focus:ring-0"
                  />
                  <span className="text-xs font-bold text-slate-800">{item.label}</span>
                </label>
              ))}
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
                  <span>Approve & Mark Clean</span>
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

              <div className="grid grid-cols-2 gap-2 text-xs">
                <label className="flex items-center gap-2 p-2 rounded-xl bg-slate-50 border border-slate-200">
                  <input
                    type="checkbox"
                    checked={inspectionForm.furnitureOk}
                    onChange={(e) => setInspectionForm({ ...inspectionForm, furnitureOk: e.target.checked })}
                    className="w-4 h-4 text-[#007F5F] rounded"
                  />
                  <span>Furniture Undamaged</span>
                </label>
                <label className="flex items-center gap-2 p-2 rounded-xl bg-slate-50 border border-slate-200">
                  <input
                    type="checkbox"
                    checked={inspectionForm.electricalOk}
                    onChange={(e) => setInspectionForm({ ...inspectionForm, electricalOk: e.target.checked })}
                    className="w-4 h-4 text-[#007F5F] rounded"
                  />
                  <span>AC, TV & Lights OK</span>
                </label>
                <label className="flex items-center gap-2 p-2 rounded-xl bg-slate-50 border border-slate-200">
                  <input
                    type="checkbox"
                    checked={inspectionForm.bathroomOk}
                    onChange={(e) => setInspectionForm({ ...inspectionForm, bathroomOk: e.target.checked })}
                    className="w-4 h-4 text-[#007F5F] rounded"
                  />
                  <span>Hot Water & Bath OK</span>
                </label>
                <label className="flex items-center gap-2 p-2 rounded-xl bg-slate-50 border border-slate-200">
                  <input
                    type="checkbox"
                    checked={inspectionForm.safetyLocksOk}
                    onChange={(e) => setInspectionForm({ ...inspectionForm, safetyLocksOk: e.target.checked })}
                    className="w-4 h-4 text-[#007F5F] rounded"
                  />
                  <span>Door Locks Secured</span>
                </label>
              </div>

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
