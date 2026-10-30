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
  KeyRound
} from 'lucide-react';
import HotelNavHeader from '@/modules/hotel/components/HotelNavHeader';
import { hotelApi } from '@/modules/hotel/api/hotelApi';

export default function RoomsTypesPage() {
  const [roomTypes, setRoomTypes] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState('');
  const [selectedCategoryCode, setSelectedCategoryCode] = useState('ALL');
  const [isAddCategoryOpen, setIsAddCategoryOpen] = useState(false);
  const [searchParams] = useSearchParams();
  const [isAddUnitOpen, setIsAddUnitOpen] = useState(() => searchParams.get('action') === 'add-room' || searchParams.get('action') === 'add-unit');
  const [toastMessage, setToastMessage] = useState(null);
  const [loading, setLoading] = useState(true);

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
          if (detailed) {
            const allLoadedRooms = [];
            if (detailed.roomTypes) {
              setRoomTypes(detailed.roomTypes.map(rt => ({
                id: rt.id,
                code: rt.name.slice(0, 4).toUpperCase(),
                name: rt.name,
                capacity: `Max ${rt.maxOccupancy || 2} Persons (${rt.maxAdults || 2} Adults, ${rt.maxChildren || 0} Children)`,
                maxOccupancy: rt.maxOccupancy,
                maxAdults: rt.maxAdults,
                maxChildren: rt.maxChildren,
                bedding: rt.bedType || 'King / Queen Bed',
                size: rt.sizeSqft ? `${rt.sizeSqft} sq.ft` : 'Standard Suite',
                baseTariff: rt.ratePlans?.[0]?.ratePlan?.name ? 2499 : 3500,
                taxSlab: '12% GST Slab',
                totalRooms: rt.rooms?.length || rt.totalRooms || 0,
                rooms: rt.rooms || []
              })));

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

  // New Category form state
  const [newCategory, setNewCategory] = useState({
    code: 'PREM-VILLA',
    name: 'Coastal Beach Villa',
    capacity: 'Max 4 Persons',
    bedding: '2 King Master Beds',
    size: '850 sq.ft • Private Plunge Pool',
    baseTariff: 11000,
    taxSlab: '18% GST Slab',
    totalRooms: 4
  });

  // New Unit form state
  const [newUnit, setNewUnit] = useState({
    number: '501',
    type: 'DELU',
    floor: 5,
    status: 'VACANT_CLEAN'
  });

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const filteredUnits = rooms.filter((r) => {
    if (selectedCategoryCode === 'ALL') return true;
    return r.type === selectedCategoryCode;
  });

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    try {
      if (!selectedPropertyId) return;
      const res = await hotelApi.createRoomType(selectedPropertyId, {
        name: newCategory.name,
        maxAdults: 2,
        maxChildren: 1,
        maxOccupancy: 3,
        baseOccupancy: 2,
        bedType: newCategory.bedding || 'King Bed',
        sizeSqft: 400
      });
      const created = {
        ...newCategory,
        id: res?.id || `rt_${Date.now()}`,
        capacity: 'Max 3 Persons (2 Adults, 1 Child)',
        totalRooms: 0
      };
      setRoomTypes(prev => [...prev, created]);
      showToast(`Created room type: ${created.name} (${created.code}) in backend database!`);
      setIsAddCategoryOpen(false);
    } catch (err) {
      console.error('Failed to create room type:', err);
      showToast('Failed to create room type. Please verify parameters.');
    }
  };

  const handleCreateUnit = async (e) => {
    e.preventDefault();
    try {
      const selectedRt = roomTypes.find((rt) => rt.code === newUnit.type) || roomTypes[0];
      if (!selectedRt || !selectedPropertyId) return;

      await hotelApi.createRoom(selectedPropertyId, {
        roomTypeId: selectedRt.id,
        number: newUnit.number,
        floor: String(newUnit.floor)
      });

      const createdUnit = {
        id: `rm_${Date.now()}`,
        number: newUnit.number,
        type: newUnit.type,
        typeName: selectedRt.name,
        roomTypeId: selectedRt.id,
        floor: Number(newUnit.floor),
        status: 'VACANT_CLEAN',
        housekeepingStatus: 'CLEAN'
      };
      setRooms(prev => [...prev, createdUnit]);
      showToast(`Created Room #${createdUnit.number} in database (Max ${selectedRt.capacity || '4 Persons'})!`);
      setIsAddUnitOpen(false);
    } catch (err) {
      console.error('Failed to create physical room:', err);
      showToast('Failed to create room unit. Room number might already exist.');
    }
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
        title="Rooms & Room Types Catalogue"
        subtitle="Configure physical room categories, base meal plan tariffs, GST slabs, photo assets, and operational unit mapping."
        actionSlot={
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsAddUnitOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-700 border border-slate-700 transition-colors"
            >
              <DoorOpen className="h-4 w-4 text-emerald-400" />
              <span>+ Add Physical Room</span>
            </button>
            <button
              onClick={() => setIsAddCategoryOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-teal-600/20 hover:bg-teal-500 transition-all"
            >
              <Plus className="h-4 w-4" />
              <span>+ New Category</span>
            </button>
          </div>
        }
      />

      {/* Categories Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-black text-slate-900">Room Categories Overview</h2>
          <p className="text-xs font-bold text-slate-500">
            Click any category card to filter physical unit inventory below
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setSelectedCategoryCode('ALL')}
            className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
              selectedCategoryCode === 'ALL'
                ? 'bg-slate-900 text-white font-black'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            Show All ({rooms.length} Units)
          </button>
        </div>
      </div>

      {/* Category Cards Grid (3 across on desktop) */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {roomTypes.map((cat) => {
          const isSelected = selectedCategoryCode === cat.code;
          return (
            <div
              key={cat.id}
              onClick={() => setSelectedCategoryCode(isSelected ? 'ALL' : cat.code)}
              className={`group relative rounded-2xl bg-white p-5 shadow-sm border transition-all cursor-pointer flex flex-col justify-between ${
                isSelected
                  ? 'ring-2 ring-teal-600 border-teal-600 shadow-md scale-[1.01]'
                  : 'border-slate-200 hover:shadow-md hover:border-slate-300'
              }`}
            >
              <div>
                <div className="flex items-start justify-between">
                  <div>
                    <span className="rounded bg-slate-100 text-slate-600 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider font-mono">
                      {cat.code}
                    </span>
                    <h3 className="text-base font-black text-slate-900 mt-1">{cat.name}</h3>
                  </div>
                  {isSelected && (
                    <span className="rounded-full bg-teal-100 text-teal-800 text-[10px] font-black px-2 py-0.5">
                      Selected
                    </span>
                  )}
                </div>

                {/* Counts pill */}
                <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs font-bold">
                  <span className="rounded-md bg-slate-100 text-slate-700 px-2 py-0.5">
                    {cat.totalRooms} Rooms
                  </span>
                  <span className="rounded-md bg-emerald-50 text-emerald-700 px-2 py-0.5">
                    {cat.activeRooms} Active
                  </span>
                  {cat.underMaintenance > 0 && (
                    <span className="rounded-md bg-rose-50 text-rose-700 px-2 py-0.5">
                      {cat.underMaintenance} Maint
                    </span>
                  )}
                </div>

                {/* Meta Attributes */}
                <div className="mt-3 rounded-xl bg-slate-50 p-3 space-y-1.5 text-xs text-slate-600 border border-slate-100">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-bold">Capacity:</span>
                    <span className="font-extrabold text-slate-800">{cat.capacity}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-bold">Bedding:</span>
                    <span className="font-extrabold text-slate-800">{cat.bedding}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-bold">Dimensions:</span>
                    <span className="font-extrabold text-slate-800 truncate max-w-[130px]">{cat.size}</span>
                  </div>
                </div>

                {/* Base Tariff Display */}
                <div className="mt-4 flex items-baseline justify-between pt-1">
                  <div>
                    <span className="text-[10px] font-black uppercase text-slate-400 block">Base EP Tariff</span>
                    <div className="flex items-baseline gap-1">
                      <span className="text-xl font-black text-teal-700">₹{cat.baseTariff.toLocaleString('en-IN')}</span>
                      <span className="text-[11px] font-bold text-slate-400">/ night</span>
                    </div>
                  </div>
                  <span className="rounded-md bg-slate-100 text-slate-700 text-[10px] font-black px-2 py-1">
                    {cat.taxSlab}
                  </span>
                </div>

                {/* 3 Photos Strip */}
                {cat.thumbnails && cat.thumbnails.length > 0 && (
                  <div className="mt-3 grid grid-cols-3 gap-1.5 overflow-hidden rounded-xl">
                    {cat.thumbnails.slice(0, 3).map((thumb, idx) => (
                      <div key={idx} className="h-14 overflow-hidden rounded-lg bg-slate-100">
                        <img
                          src={thumb}
                          alt={cat.name}
                          className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Bottom Card Footer */}
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-slate-500">
                <span>Floors {cat.floors?.join(' & ') || '1 & 2'}</span>
                <span className="text-teal-600 font-black group-hover:underline">View Units →</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Physical Units Manifest Table */}
      <div className="rounded-2xl bg-white shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-black text-slate-900">Physical Rooms Manifest</h3>
            <p className="text-xs font-bold text-slate-500">
              Showing {filteredUnits.length} assigned units across property
              {selectedCategoryCode !== 'ALL' && ` for category ${selectedCategoryCode}`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-500">Fast Filter:</span>
            {['ALL', 'DLX-IND', 'SVS-OCEAN', 'SUP-EXEC', 'PNT-ROYAL'].map((code) => (
              <button
                key={code}
                onClick={() => setSelectedCategoryCode(code)}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-all ${
                  selectedCategoryCode === code
                    ? 'bg-teal-700 text-white font-black'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {code}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-[11px] font-black uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <th className="py-3 px-4">Room Number</th>
                <th className="py-3 px-4">Room Type</th>
                <th className="py-3 px-4">Floor Level</th>
                <th className="py-3 px-4">Door Lock Type</th>
                <th className="py-3 px-4">Live Status</th>
                <th className="py-3 px-4">Current Occupant</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs font-semibold text-slate-700">
              {filteredUnits.map((u) => (
                <tr key={u.number} className="hover:bg-slate-50 transition-colors">
                  <td className="py-3 px-4 font-black text-slate-900 text-sm">
                    #{u.number}
                  </td>
                  <td className="py-3 px-4">
                    <span className="font-extrabold text-slate-900">{u.typeName}</span>
                    <span className="ml-1 text-[10px] font-mono text-slate-400">({u.type})</span>
                  </td>
                  <td className="py-3 px-4 font-bold text-slate-600">
                    Floor {u.floor}
                  </td>
                  <td className="py-3 px-4">
                    <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                      <KeyRound className="h-3 w-3 text-slate-400" /> RFID / BLE Smart Key
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-black ${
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
                      {u.status}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    {u.guest ? (
                      <div>
                        <div className="font-extrabold text-slate-900">{u.guest}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{u.bookingId}</div>
                      </div>
                    ) : (
                      <span className="text-slate-400 italic">None (Vacant)</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => showToast(`Edit Room #${u.number} properties`)}
                      className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    >
                      <Sliders className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL 1: Add Room Category */}
      {isAddCategoryOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 space-y-5 animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-xl font-black text-slate-900">Add Room Category</h3>
                <p className="text-xs font-bold text-slate-500">Define code, occupancy limits, and base tariff</p>
              </div>
              <button
                onClick={() => setIsAddCategoryOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateCategory} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Category Name *</label>
                  <input
                    type="text"
                    required
                    value={newCategory.name}
                    onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Category Code (Short) *</label>
                  <input
                    type="text"
                    required
                    value={newCategory.code}
                    onChange={(e) => setNewCategory({ ...newCategory, code: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-900 focus:border-teal-600 focus:outline-none uppercase"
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
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">GST Slab</label>
                  <select
                    value={newCategory.taxSlab}
                    onChange={(e) => setNewCategory({ ...newCategory, taxSlab: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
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
                    onChange={(e) => setNewCategory({ ...newCategory, bedding: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Capacity Description</label>
                  <input
                    type="text"
                    value={newCategory.capacity}
                    onChange={(e) => setNewCategory({ ...newCategory, capacity: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddCategoryOpen(false)}
                  className="rounded-xl px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-extrabold text-white shadow-lg shadow-teal-600/20 hover:bg-teal-500 transition-all"
                >
                  Save Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Add Physical Unit */}
      {isAddUnitOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 space-y-5 animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-xl font-black text-slate-900">Add Physical Room Unit</h3>
                <p className="text-xs font-bold text-slate-500">Assign room number and floor level</p>
              </div>
              <button
                onClick={() => setIsAddUnitOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateUnit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Room Number *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 309"
                  value={newUnit.number}
                  onChange={(e) => setNewUnit({ ...newUnit, number: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Room Category *</label>
                <select
                  value={newUnit.type}
                  onChange={(e) => setNewUnit({ ...newUnit, type: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                >
                  {roomTypes.map((rt) => (
                    <option key={rt.code} value={rt.code}>
                      {rt.name} ({rt.code}) - ₹{rt.baseTariff}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Floor Level</label>
                <select
                  value={newUnit.floor}
                  onChange={(e) => setNewUnit({ ...newUnit, floor: Number(e.target.value) })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                >
                  <option value={1}>Floor 1 (Ground & Coastal Garden)</option>
                  <option value={2}>Floor 2 (Premium Deluxe Wing)</option>
                  <option value={3}>Floor 3 (Oceanfront Balconies & Suites)</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddUnitOpen(false)}
                  className="rounded-xl px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-extrabold text-white shadow-lg shadow-teal-600/20 hover:bg-teal-500 transition-all"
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
