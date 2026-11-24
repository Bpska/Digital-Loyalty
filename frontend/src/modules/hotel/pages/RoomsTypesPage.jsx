import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  BedDouble,
  Layers,
  Plus,
  Search,
  CheckCircle2,
  AlertTriangle,
  ReceiptIndianRupee,
  DoorOpen,
  Wifi,
  Tv,
  Coffee,
  Sparkles,
  Bath,
  Sliders,
  X,
  Building,
  KeyRound,
  Wind,
  Check,
  Eye,
  Trash2,
  Edit2
} from 'lucide-react';
import HotelNavHeader from '@/modules/hotel/components/HotelNavHeader';
import { hotelApi } from '@/modules/hotel/api/hotelApi';

const DEFAULT_ROOM_TYPES = [
  {
    id: 'rt-dlx-heritage',
    code: 'DLX-HERITAGE',
    name: 'Deluxe AC Heritage Room',
    description: 'Spacious air-conditioned room with King Bed, private balcony, tea kettle, and high-speed Wi-Fi.',
    capacity: 'Max 3 Persons (2 Adults, 1 Child)',
    maxOccupancy: 3,
    maxAdults: 2,
    maxChildren: 1,
    bedding: 'King Master Bed',
    size: '280 sq.ft • Garden Balcony',
    baseTariff: 2499,
    taxSlab: '12% GST Slab',
    totalRooms: 4,
    activeRooms: 4,
    underMaintenance: 0,
    amenities: [
      'High-Speed Wi-Fi',
      'Air Conditioning',
      '43" Smart Android TV',
      'Tea & Coffee Maker',
      'Ensuite Rainshower Bath',
      'Private Balcony',
      '24/7 Room Service'
    ],
    thumbnails: [
      'https://images.unsplash.com/photo-1618773928121-c32242e63f39?w=800',
      'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=800',
      'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800'
    ],
    rooms: ['101', '102', '103', '104']
  },
  {
    id: 'rt-royal-ocean',
    code: 'ROYAL-OCEAN',
    name: 'Royal Ocean View Suite',
    description: 'Panoramic Bay of Bengal sea view, separate sitting lounge, mini fridge, and plush jacuzzi bath.',
    capacity: 'Max 4 Persons (2 Adults, 2 Children)',
    maxOccupancy: 4,
    maxAdults: 2,
    maxChildren: 2,
    bedding: 'Super King Bed',
    size: '450 sq.ft • Oceanfront Deck',
    baseTariff: 4999,
    taxSlab: '12% GST Slab',
    totalRooms: 2,
    activeRooms: 2,
    underMaintenance: 0,
    amenities: [
      'Panoramic Oceanfront View',
      'Jacuzzi Hot Tub',
      'Separate Living Lounge',
      'High-Speed Wi-Fi',
      'Air Conditioning',
      'Mini Bar & Refrigerator',
      '55" 4K Smart TV',
      'Complimentary Breakfast'
    ],
    thumbnails: [
      'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800',
      'https://images.unsplash.com/photo-1618773928121-c32242e63f39?w=800',
      'https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=800'
    ],
    rooms: ['201', '202']
  },
  {
    id: 'rt-family-quad',
    code: 'FAMILY-QUAD',
    name: 'Family Quad Bedroom',
    description: 'Designed for family pilgrimages and group vacations with two Queen beds, dual vanities, and wardrobe.',
    capacity: 'Max 6 Persons (4 Adults, 2 Children)',
    maxOccupancy: 6,
    maxAdults: 4,
    maxChildren: 2,
    bedding: 'Two Double Queen Beds',
    size: '520 sq.ft • Quad Suite',
    baseTariff: 6499,
    taxSlab: '12% GST Slab',
    totalRooms: 2,
    activeRooms: 2,
    underMaintenance: 0,
    amenities: [
      'Two Large Queen Beds',
      'High-Speed Wi-Fi',
      'Air Conditioning',
      'Dual Vanity Bathroom',
      'Extra Luggage Wardrobe',
      'Electric Tea Kettle',
      '50" Smart TV',
      '24/7 Room Service'
    ],
    thumbnails: [
      'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800',
      'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=800',
      'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800'
    ],
    rooms: ['301', '302']
  }
];

const DEFAULT_ROOMS = [
  { id: 'rm_101', number: '101', type: 'DLX-HERITAGE', typeName: 'Deluxe AC Heritage Room', floor: 1, status: 'VACANT_CLEAN', housekeepingStatus: 'CLEAN' },
  { id: 'rm_102', number: '102', type: 'DLX-HERITAGE', typeName: 'Deluxe AC Heritage Room', floor: 1, status: 'OCCUPIED', housekeepingStatus: 'CLEAN', guest: 'Dr. Debasish Mishra', bookingId: 'BK-9488' },
  { id: 'rm_103', number: '103', type: 'DLX-HERITAGE', typeName: 'Deluxe AC Heritage Room', floor: 1, status: 'VACANT_DIRTY', housekeepingStatus: 'DIRTY' },
  { id: 'rm_104', number: '104', type: 'DLX-HERITAGE', typeName: 'Deluxe AC Heritage Room', floor: 1, status: 'VACANT_CLEAN', housekeepingStatus: 'CLEAN' },
  { id: 'rm_201', number: '201', type: 'ROYAL-OCEAN', typeName: 'Royal Ocean View Suite', floor: 2, status: 'OCCUPIED', housekeepingStatus: 'CLEAN', guest: 'Ananya Roy', bookingId: 'BK-9491' },
  { id: 'rm_202', number: '202', type: 'ROYAL-OCEAN', typeName: 'Royal Ocean View Suite', floor: 2, status: 'VACANT_CLEAN', housekeepingStatus: 'CLEAN' },
  { id: 'rm_301', number: '301', type: 'FAMILY-QUAD', typeName: 'Family Quad Bedroom', floor: 3, status: 'VACANT_CLEAN', housekeepingStatus: 'CLEAN' },
  { id: 'rm_302', number: '302', type: 'FAMILY-QUAD', typeName: 'Family Quad Bedroom', floor: 3, status: 'MAINTENANCE', housekeepingStatus: 'OUT_OF_ORDER' }
];

const ALL_AMENITIES = [
  'High-Speed Wi-Fi',
  'Air Conditioning',
  '43" Smart Android TV',
  'Tea & Coffee Maker',
  'Ensuite Rainshower Bath',
  'Private Balcony',
  '24/7 Room Service',
  'Mini Bar & Refrigerator',
  'Complimentary Breakfast',
  'Jacuzzi Hot Tub',
  'Separate Living Lounge',
  'Electric Kettle & Mugs',
  'Wardrobe & Luggage Rack',
  'Work Desk & Chair'
];

export default function RoomsTypesPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  // Active tab: 'types' (Room Types & Amenities) vs 'rooms' (Add & Manage Physical Rooms)
  const activeTab = searchParams.get('tab') === 'rooms' ? 'rooms' : 'types';

  const [roomTypes, setRoomTypes] = useState(() => {
    try {
      const saved = localStorage.getItem('heylane_hotel_room_types');
      if (saved) return JSON.parse(saved);
      return DEFAULT_ROOM_TYPES;
    } catch {
      return DEFAULT_ROOM_TYPES;
    }
  });

  const [rooms, setRooms] = useState(() => {
    try {
      const saved = localStorage.getItem('heylane_hotel_physical_rooms');
      if (saved) return JSON.parse(saved);
      return DEFAULT_ROOMS;
    } catch {
      return DEFAULT_ROOMS;
    }
  });

  const [selectedPropertyId, setSelectedPropertyId] = useState('');
  const [selectedCategoryCode, setSelectedCategoryCode] = useState('ALL');
  const [isAddCategoryOpen, setIsAddCategoryOpen] = useState(false);
  const [isAddUnitOpen, setIsAddUnitOpen] = useState(() => searchParams.get('action') === 'add-room' || searchParams.get('action') === 'add-unit');
  const [toastMessage, setToastMessage] = useState(null);
  const [loading, setLoading] = useState(true);

  // New Category form state
  const [newCategory, setNewCategory] = useState({
    code: '',
    name: '',
    capacity: 'Max 3 Persons (2 Adults, 1 Child)',
    bedding: 'King Bed',
    size: '320 sq.ft • Balcony',
    baseTariff: 3200,
    taxSlab: '12% GST Slab',
    totalRooms: 0,
    amenities: ['High-Speed Wi-Fi', 'Air Conditioning', '43" Smart Android TV', 'Ensuite Rainshower Bath', 'Tea & Coffee Maker']
  });

  // New Unit form state
  const [newUnit, setNewUnit] = useState({
    number: '',
    type: 'DLX-HERITAGE',
    floor: 1,
    status: 'VACANT_CLEAN'
  });

  useEffect(() => {
    const action = searchParams.get('action');
    if (action === 'add-room' || action === 'add-unit') {
      setIsAddUnitOpen(true);
    } else if (action === 'add-category' || action === 'add-type') {
      setIsAddCategoryOpen(true);
    }
  }, [searchParams]);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const props = await hotelApi.getProperties();
        const list = Array.isArray(props) ? props : (props?.data || []);
        if (list.length > 0) {
          const propId = list[0].id;
          setSelectedPropertyId(propId);
          const detailed = await hotelApi.getProperty(propId);
          if (detailed && detailed.roomTypes && detailed.roomTypes.length > 0) {
            const allLoadedRooms = [];
            const mappedTypes = detailed.roomTypes.map(rt => {
              const code = rt.name.toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '') || rt.id.slice(0, 8);
              return {
                id: rt.id,
                code,
                name: rt.name,
                description: rt.description || `${rt.name} with standard comfort and modern guest amenities.`,
                capacity: `Max ${rt.maxOccupancy || 2} Persons (${rt.maxAdults || 2} Adults, ${rt.maxChildren || 0} Children)`,
                maxOccupancy: rt.maxOccupancy,
                maxAdults: rt.maxAdults,
                maxChildren: rt.maxChildren,
                bedding: rt.bedType || 'King / Queen Bed',
                size: rt.sizeSqft ? `${rt.sizeSqft} sq.ft` : 'Standard Suite',
                baseTariff: rt.ratePlans?.[0]?.ratePlan?.name ? 2499 : 3200,
                taxSlab: '12% GST Slab',
                totalRooms: rt.rooms?.length || rt.totalRooms || 0,
                activeRooms: rt.rooms?.length || rt.totalRooms || 0,
                underMaintenance: 0,
                amenities: [
                  'High-Speed Wi-Fi',
                  'Air Conditioning',
                  '43" Smart Android TV',
                  'Ensuite Rainshower Bath',
                  'Tea & Coffee Maker',
                  '24/7 Room Service'
                ],
                thumbnails: (() => {
                  const dbPhotos = (rt.mediaAssets || []).filter((m) => m.tag !== 'VIDEO').map((m) => m.url);
                  if (dbPhotos.length > 0) return dbPhotos;
                  return [
                    'https://images.unsplash.com/photo-1618773928121-c32242e63f39?w=800',
                    'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=800'
                  ];
                })(),
                videos: (rt.mediaAssets || []).filter((m) => m.tag === 'VIDEO').map((m) => m.url),
                rooms: (rt.rooms || []).map(r => r.number)
              };
            });

            detailed.roomTypes.forEach(rt => {
              if (Array.isArray(rt.rooms)) {
                rt.rooms.forEach(rm => {
                  allLoadedRooms.push({
                    id: rm.id,
                    number: rm.number,
                    type: rt.name.slice(0, 4).toUpperCase(),
                    typeName: rt.name,
                    roomTypeId: rt.id,
                    floor: Number(rm.floor || 1),
                    status: rm.housekeepingStatus === 'CLEAN' ? 'VACANT_CLEAN' : rm.housekeepingStatus === 'DIRTY' ? 'VACANT_DIRTY' : rm.status,
                    housekeepingStatus: rm.housekeepingStatus
                  });
                });
              }
            });

            setRoomTypes(mappedTypes);
            try {
              localStorage.setItem('heylane_hotel_room_types', JSON.stringify(mappedTypes));
            } catch {}
            if (mappedTypes.length > 0) {
              setNewUnit((prev) => ({
                ...prev,
                type: mappedTypes.some((t) => t.code === prev.type) ? prev.type : mappedTypes[0].code,
              }));
            }
            if (allLoadedRooms.length > 0) {
              setRooms(allLoadedRooms);
            }
          }
        }
      } catch (e) {
        console.warn('RoomsTypes load fallback:', e);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const switchTab = (tab) => {
    setSearchParams({ tab });
  };

  const toggleAmenityInForm = (amenity) => {
    setNewCategory(prev => {
      const exists = prev.amenities.includes(amenity);
      return {
        ...prev,
        amenities: exists
          ? prev.amenities.filter(a => a !== amenity)
          : [...prev.amenities, amenity]
      };
    });
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    if (!newCategory.name.trim()) {
      alert('Please enter a room category name.');
      return;
    }
    const code = (newCategory.code.trim() || newCategory.name.slice(0, 4)).toUpperCase();

    try {
      if (selectedPropertyId) {
        await hotelApi.createRoomType(selectedPropertyId, {
          name: newCategory.name.trim(),
          maxAdults: 2,
          maxChildren: 1,
          maxOccupancy: 3,
          baseOccupancy: 2,
          bedType: newCategory.bedding || 'King Bed',
          sizeSqft: 320
        });
      }
    } catch (err) {
      console.warn('Backend createRoomType fallback to local store:', err);
    }

    const created = {
      ...newCategory,
      id: `rt_${Date.now()}`,
      code,
      name: newCategory.name.trim(),
      totalRooms: 0,
      activeRooms: 0,
      underMaintenance: 0,
      rooms: [],
      thumbnails: [
        'https://images.unsplash.com/photo-1618773928121-c32242e63f39?w=800',
        'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=800'
      ]
    };

    const updated = [...roomTypes, created];
    setRoomTypes(updated);
    try {
      localStorage.setItem('heylane_hotel_room_types', JSON.stringify(updated));
    } catch {}

    showToast(`Created Room Category: ${created.name} (${created.code}) successfully!`);
    setIsAddCategoryOpen(false);
    setNewCategory({
      code: '',
      name: '',
      capacity: 'Max 3 Persons (2 Adults, 1 Child)',
      bedding: 'King Bed',
      size: '320 sq.ft • Balcony',
      baseTariff: 3200,
      taxSlab: '12% GST Slab',
      totalRooms: 0,
      amenities: ['High-Speed Wi-Fi', 'Air Conditioning', '43" Smart Android TV', 'Ensuite Rainshower Bath', 'Tea & Coffee Maker']
    });
  };

  const handleCreateUnit = async (e) => {
    e.preventDefault();
    if (!newUnit.number.trim()) {
      alert('Please enter a room number.');
      return;
    }

    const selectedRt = roomTypes.find((rt) => rt.code === newUnit.type) || roomTypes[0];

    try {
      if (selectedRt && selectedPropertyId) {
        await hotelApi.createRoom(selectedPropertyId, {
          roomTypeId: selectedRt.id,
          number: newUnit.number.trim(),
          floor: String(newUnit.floor)
        });
      }
    } catch (err) {
      console.warn('Backend createRoom fallback:', err);
    }

    const createdUnit = {
      id: `rm_${Date.now()}`,
      number: newUnit.number.trim(),
      type: selectedRt ? selectedRt.code : newUnit.type,
      typeName: selectedRt ? selectedRt.name : 'Deluxe Room',
      roomTypeId: selectedRt ? selectedRt.id : `rt_${newUnit.type}`,
      floor: Number(newUnit.floor),
      status: 'VACANT_CLEAN',
      housekeepingStatus: 'CLEAN'
    };

    const updatedRooms = [...rooms, createdUnit];
    setRooms(updatedRooms);

    // Update room count in category
    const updatedTypes = roomTypes.map(rt => {
      if (rt.code === createdUnit.type) {
        return {
          ...rt,
          totalRooms: (rt.totalRooms || 0) + 1,
          activeRooms: (rt.activeRooms || 0) + 1,
          rooms: [...(rt.rooms || []), createdUnit.number]
        };
      }
      return rt;
    });
    setRoomTypes(updatedTypes);

    try {
      localStorage.setItem('heylane_hotel_physical_rooms', JSON.stringify(updatedRooms));
      localStorage.setItem('heylane_hotel_room_types', JSON.stringify(updatedTypes));
    } catch {}

    showToast(`Created Room #${createdUnit.number} in ${createdUnit.typeName}!`);
    setIsAddUnitOpen(false);
    setNewUnit({
      number: '',
      type: selectedRt ? selectedRt.code : 'DLX-HERITAGE',
      floor: 1,
      status: 'VACANT_CLEAN'
    });
  };

  const filteredUnits = rooms.filter((r) => {
    if (selectedCategoryCode === 'ALL') return true;
    return r.type === selectedCategoryCode;
  });

  return (
    <div className="space-y-6 pb-12 font-sans">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-20 right-8 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-2xl border border-teal-500/30 animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="h-5 w-5 text-teal-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Header */}
      <HotelNavHeader
        title="1. Rooms Management & Catalogue"
        subtitle="Manage hotel room categories, guest amenities, base pricing tariffs, and physical room unit allocations."
        actionSlot={
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setNewUnit(prev => ({
                  ...prev,
                  type: roomTypes[0]?.code || 'DLX-HERITAGE'
                }));
                setIsAddUnitOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-700 border border-slate-700 transition-colors shadow-xs"
            >
              <DoorOpen className="h-4 w-4 text-emerald-400" />
              <span>+ Add Physical Room</span>
            </button>
            <button
              onClick={() => setIsAddCategoryOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white shadow-md shadow-teal-600/20 hover:bg-teal-500 transition-all"
            >
              <Plus className="h-4 w-4" />
              <span>+ New Room Category</span>
            </button>
          </div>
        }
      />

      {/* ── INTERACTIVE NAVIGATION TABS (Room Types vs Add Rooms) ── */}
      <div className="bg-white rounded-2xl border border-slate-200 p-1.5 shadow-xs flex items-center gap-2">
        <button
          type="button"
          onClick={() => switchTab('types')}
          className={`flex-1 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 transition-all ${
            activeTab === 'types'
              ? 'bg-teal-600 text-white shadow-sm shadow-teal-700/20'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Room Types & Amenities ({roomTypes.length} Categories)</span>
        </button>

        <button
          type="button"
          onClick={() => switchTab('rooms')}
          className={`flex-1 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 transition-all ${
            activeTab === 'rooms'
              ? 'bg-teal-600 text-white shadow-sm shadow-teal-700/20'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <BedDouble className="w-4 h-4" />
          <span>Add & Manage Rooms ({rooms.length} Units)</span>
        </button>
      </div>

      {/* ══════════════════════════════════════════════════════════════════ */}
      {/* ── TAB 1: ROOM TYPES & AMENITIES SUBSECTION ────────────────────── */}
      {/* ══════════════════════════════════════════════════════════════════ */}
      {activeTab === 'types' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900 text-white rounded-2xl p-4 sm:p-5 shadow-sm">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-teal-500/20 border border-teal-500/40 text-teal-300 text-[10px] font-black uppercase tracking-wider">
                  Configured Catalogue
                </span>
                <span className="text-xs text-slate-400">• {roomTypes.length} Active Categories</span>
              </div>
              <h2 className="text-lg sm:text-xl font-black mt-1 text-white">
                Room Categories & Amenities Specification
              </h2>
              <p className="text-xs text-slate-300 mt-0.5">
                Each room category displays its occupancy capacity, bedding, base night tariff, and guest amenities.
              </p>
            </div>

            <button
              onClick={() => setIsAddCategoryOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-black text-xs shrink-0 transition-colors shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>+ Create Category</span>
            </button>
          </div>

          {/* Room Categories Cards Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-5">
            {roomTypes.map((cat) => (
              <div
                key={cat.id}
                className="bg-white border-2 border-slate-200 hover:border-teal-400 rounded-3xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  {/* Top Badge & Code */}
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <span className="px-2.5 py-1 rounded-lg bg-teal-50 border border-teal-200 font-mono font-black text-[11px] text-teal-800 uppercase tracking-wide">
                      {cat.code}
                    </span>

                    <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[11px] font-black">
                      {cat.totalRooms || 0} Units Mapped
                    </span>
                  </div>

                  {/* Title & Description */}
                  <h3 className="text-lg font-black text-slate-900 leading-snug">
                    {cat.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                    {cat.description}
                  </p>

                  {/* Specifications Grid */}
                  <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Occupancy</span>
                      <span className="font-extrabold text-slate-800 text-xs truncate block">{cat.capacity}</span>
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Bedding</span>
                      <span className="font-extrabold text-slate-800 text-xs truncate block">{cat.bedding}</span>
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Dimensions</span>
                      <span className="font-extrabold text-slate-800 text-xs truncate block">{cat.size}</span>
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Base EP Tariff</span>
                      <span className="font-extrabold text-teal-700 text-xs block">₹{Number(cat.baseTariff).toLocaleString('en-IN')}/night</span>
                    </div>
                  </div>

                  {/* Amenities Section */}
                  <div className="mt-4 pt-3 border-t border-slate-100">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[11px] font-black uppercase text-slate-700 tracking-wider flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-teal-600" />
                        Room Amenities ({cat.amenities?.length || 0}):
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {(cat.amenities && cat.amenities.length > 0 ? cat.amenities : [
                        'High-Speed Wi-Fi',
                        'Air Conditioning',
                        'Smart TV',
                        'Ensuite Bath'
                      ]).map((amenity, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50/80 border border-emerald-200/90 text-emerald-900 text-[11px] font-bold"
                        >
                          <Check className="w-3 h-3 text-emerald-600 shrink-0" />
                          <span>{amenity}</span>
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Mapped Rooms list pill */}
                  {cat.rooms && cat.rooms.length > 0 && (
                    <div className="mt-3.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200/70 text-xs">
                      <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block mb-1">
                        Physical Assigned Room Numbers:
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {cat.rooms.map((rmNum, i) => (
                          <span
                            key={i}
                            className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-800 font-mono font-bold text-xs shadow-2xs"
                          >
                            #{rmNum}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Card Actions */}
                <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setNewUnit({
                        number: '',
                        type: cat.code,
                        floor: 1,
                        status: 'VACANT_CLEAN'
                      });
                      setIsAddUnitOpen(true);
                    }}
                    className="text-xs font-bold text-slate-700 hover:text-teal-700 transition-colors flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5 text-teal-600" />
                    <span>Add Room</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategoryCode(cat.code);
                      switchTab('rooms');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 font-extrabold text-xs transition-colors flex items-center gap-1"
                  >
                    <span>View Units ({cat.totalRooms || 0})</span>
                    <span>→</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════ */}
      {/* ── TAB 2: ADD & MANAGE PHYSICAL ROOMS SUBSECTION ───────────────── */}
      {/* ══════════════════════════════════════════════════════════════════ */}
      {activeTab === 'rooms' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Categories Filter Tabs */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-900">Physical Rooms Manifest</h2>
              <p className="text-xs font-bold text-slate-500">
                Filter rooms by category or click "+ Add Physical Room" to add new units to your floors.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                onClick={() => setSelectedCategoryCode('ALL')}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                  selectedCategoryCode === 'ALL'
                    ? 'bg-slate-900 text-white font-black shadow-xs'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                All Rooms ({rooms.length})
              </button>

              {roomTypes.map((rt) => (
                <button
                  key={rt.code}
                  onClick={() => setSelectedCategoryCode(rt.code)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                    selectedCategoryCode === rt.code
                      ? 'bg-teal-700 text-white font-black shadow-xs'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {rt.name}
                </button>
              ))}
            </div>
          </div>

          {/* Physical Units Manifest Table */}
          <div className="rounded-3xl bg-white shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-black text-slate-900">
                  {selectedCategoryCode === 'ALL'
                    ? `All Physical Rooms (${filteredUnits.length} Units)`
                    : `${selectedCategoryCode} Units (${filteredUnits.length} Units)`}
                </h3>
                <p className="text-xs text-slate-500">Live occupancy and housekeeping status across property</p>
              </div>

              <button
                onClick={() => setIsAddUnitOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-xs transition-colors self-start sm:self-auto"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Add Room Unit</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-[11px] font-black uppercase tracking-wider text-slate-500 border-b border-slate-200">
                    <th className="py-3 px-4">Room Number</th>
                    <th className="py-3 px-4">Room Category</th>
                    <th className="py-3 px-4">Floor Level</th>
                    <th className="py-3 px-4">Door Lock Type</th>
                    <th className="py-3 px-4">Live Status</th>
                    <th className="py-3 px-4">Current Occupant</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs font-semibold text-slate-700">
                  {filteredUnits.map((u) => (
                    <tr key={u.id || u.number} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3.5 px-4 font-black text-slate-900 text-sm">
                        #{u.number}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-extrabold text-slate-900">{u.typeName}</span>
                        <span className="ml-1 text-[10px] font-mono text-slate-400">({u.type})</span>
                      </td>
                      <td className="py-3.5 px-4 font-bold text-slate-600">
                        Floor {u.floor}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                          <KeyRound className="h-3 w-3 text-slate-400" /> RFID Smart Lock
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-black ${
                            u.status === 'OCCUPIED'
                              ? 'bg-teal-100 text-teal-800'
                              : u.status === 'VACANT_CLEAN'
                              ? 'bg-emerald-100 text-emerald-800'
                              : u.status === 'MAINTENANCE'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-current"></span>
                          {u.status === 'VACANT_CLEAN' ? 'Vacant Clean' : u.status === 'VACANT_DIRTY' ? 'Dirty / Cleaning' : u.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        {u.guest ? (
                          <div>
                            <div className="font-extrabold text-slate-900">{u.guest}</div>
                            <div className="text-[10px] text-slate-400 font-mono">{u.bookingId}</div>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">None (Vacant)</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => showToast(`Room #${u.number} ready for guests`)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                          title="Manage Room Settings"
                        >
                          <Sliders className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}

                  {filteredUnits.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-400 text-xs">
                        No physical rooms found in this category. Click "+ Add Physical Room" to add rooms.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════ */}
      {/* ── MODAL 1: ADD ROOM CATEGORY & AMENITIES ─────────────────────── */}
      {/* ══════════════════════════════════════════════════════════════════ */}
      {isAddCategoryOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="w-full max-w-xl rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4 animate-in zoom-in-95 max-h-[92vh] overflow-y-auto text-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-black text-slate-900">Add New Room Category</h3>
                <p className="text-xs text-slate-500">Define room classification, tariff, and select guest amenities</p>
              </div>
              <button
                onClick={() => setIsAddCategoryOpen(false)}
                className="rounded-full w-8 h-8 flex items-center justify-center bg-slate-100 text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateCategory} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Category Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Executive Sea View Suite"
                    value={newCategory.name}
                    onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Category Code *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. EXEC-SUITE"
                    value={newCategory.code}
                    onChange={(e) => setNewCategory({ ...newCategory, code: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-900 focus:border-teal-600 focus:outline-none uppercase"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Base EP Tariff (₹/night) *</label>
                  <input
                    type="number"
                    required
                    value={newCategory.baseTariff}
                    onChange={(e) => setNewCategory({ ...newCategory, baseTariff: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">GST Slab</label>
                  <select
                    value={newCategory.taxSlab}
                    onChange={(e) => setNewCategory({ ...newCategory, taxSlab: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                  >
                    <option value="12% GST Slab">12% (Tariff ₹1,001–₹7,500)</option>
                    <option value="18% GST Slab">18% (Tariff &gt; ₹7,500)</option>
                    <option value="0% GST Slab">0% Exempt (&lt; ₹1,000)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Bedding</label>
                  <input
                    type="text"
                    value={newCategory.bedding}
                    placeholder="e.g. King Bed or 2 Queen Beds"
                    onChange={(e) => setNewCategory({ ...newCategory, bedding: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Room Dimensions & Area</label>
                  <input
                    type="text"
                    value={newCategory.size}
                    placeholder="e.g. 350 sq.ft • Balcony"
                    onChange={(e) => setNewCategory({ ...newCategory, size: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
              </div>

              {/* Amenities Checkboxes */}
              <div className="space-y-1.5 pt-2 border-t border-slate-100">
                <label className="text-xs font-bold text-slate-800 block">
                  Select Room Amenities:
                </label>
                <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto p-2 bg-slate-50 border border-slate-200 rounded-xl">
                  {ALL_AMENITIES.map((amenity) => {
                    const isChecked = newCategory.amenities.includes(amenity);
                    return (
                      <label
                        key={amenity}
                        className={`flex items-center gap-2 p-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                          isChecked ? 'bg-teal-50 text-teal-900 border border-teal-200' : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleAmenityInForm(amenity)}
                          className="rounded text-teal-600 focus:ring-teal-500 w-3.5 h-3.5"
                        />
                        <span className="truncate">{amenity}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddCategoryOpen(false)}
                  className="rounded-xl px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-extrabold text-white shadow-md shadow-teal-600/20 hover:bg-teal-500 transition-all"
                >
                  Save Room Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════ */}
      {/* ── MODAL 2: ADD PHYSICAL ROOM UNIT ────────────────────────────── */}
      {/* ══════════════════════════════════════════════════════════════════ */}
      {isAddUnitOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4 animate-in zoom-in-95 text-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-black text-slate-900">Add Physical Room Unit</h3>
                <p className="text-xs text-slate-500">Assign a physical door number to a category</p>
              </div>
              <button
                onClick={() => setIsAddUnitOpen(false)}
                className="rounded-full w-8 h-8 flex items-center justify-center bg-slate-100 text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateUnit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Room Door Number *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 105 or 203"
                  value={newUnit.number}
                  onChange={(e) => setNewUnit({ ...newUnit, number: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-900 focus:border-teal-600 focus:outline-none font-mono"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700">Room Category *</label>
                  <button
                    type="button"
                    onClick={() => setIsAddCategoryOpen(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-bold transition-colors"
                  >
                    <Plus className="h-3 w-3" />
                    <span>Add Category</span>
                  </button>
                </div>
                <select
                  value={newUnit.type}
                  onChange={(e) => setNewUnit({ ...newUnit, type: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                >
                  {roomTypes.map((rt) => (
                    <option key={rt.id || rt.code} value={rt.code}>
                      {rt.name} - ₹{rt.baseTariff}/night
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Floor Level</label>
                <select
                  value={newUnit.floor}
                  onChange={(e) => setNewUnit({ ...newUnit, floor: Number(e.target.value) })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                >
                  <option value={1}>Floor 1 (Ground & Garden Wing)</option>
                  <option value={2}>Floor 2 (Deluxe & Heritage Wing)</option>
                  <option value={3}>Floor 3 (Ocean View & Terrace Suites)</option>
                  <option value={4}>Floor 4 (Penthouse)</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddUnitOpen(false)}
                  className="rounded-xl px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-extrabold text-white shadow-md shadow-teal-600/20 hover:bg-teal-500 transition-all"
                >
                  Add Room
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
