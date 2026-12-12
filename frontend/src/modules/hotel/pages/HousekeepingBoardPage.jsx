import React, { useState, useMemo, useEffect } from 'react';
import {
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Clock,
  User,
  Users,
  Search,
  Filter,
  Check,
  DoorOpen,
  Layers,
  Wrench,
  ChevronRight
} from 'lucide-react';
import HotelNavHeader from '@/modules/hotel/components/HotelNavHeader';
import { hotelApi } from '@/modules/hotel/api/hotelApi';
import { safeErrorMessage } from '@/core/api/apiError';

export default function HousekeepingBoardPage() {
  const [rooms, setRooms] = useState([]);
  const [staff, setStaff] = useState([]);
  const [activeStatusFilter, setActiveStatusFilter] = useState('ALL');
  const [activeFloorFilter, setActiveFloorFilter] = useState('ALL');
  const [toastMessage, setToastMessage] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadBoard() {
      setLoading(true);
      try {
        const props = await hotelApi.getProperties();
        const list = Array.isArray(props) ? props : (props?.data || []);
        if (list.length > 0) {
          const propId = list[0].id;
          const [detailed, hkTasks] = await Promise.all([
            hotelApi.getProperty(propId),
            hotelApi.getHousekeepingBoard(propId)
          ]);
          const rawRooms = [];
          const tasksList = Array.isArray(hkTasks) ? hkTasks : (hkTasks?.data || []);
          const taskByRoomId = new Map(tasksList.map(t => [t.roomId, t]));

          if (detailed?.roomTypes && Array.isArray(detailed.roomTypes)) {
            detailed.roomTypes.forEach(rt => {
              if (Array.isArray(rt.rooms)) {
                rt.rooms.forEach(r => {
                  const activeTask = taskByRoomId.get(r.id);
                  let houseStatus = r.housekeepingStatus || 'CLEAN';
                  if (activeTask?.status === 'IN_PROGRESS') houseStatus = 'IN_PROGRESS';
                  else if (activeTask?.status === 'TODO') houseStatus = 'DIRTY';

                  rawRooms.push({
                    id: r.id,
                    number: r.number,
                    floor: Number(r.floor || 1),
                    type: rt.name,
                    roomTypeId: rt.id,
                    status: r.status === 'OUT_OF_ORDER' ? 'OUT_OF_ORDER' : (houseStatus === 'CLEAN' ? 'VACANT_CLEAN' : 'VACANT_DIRTY'),
                    houseStatus: houseStatus,
                    assignedTo: activeTask?.assignedTo ? 'Staff Assigned' : 'Housekeeping Staff',
                    taskId: activeTask?.id
                  });
                });
              }
            });
          }
          if (rawRooms.length > 0) {
            setRooms(rawRooms.sort((a, b) => a.number.localeCompare(b.number, undefined, { numeric: true })));
          }
        }
      } catch (e) {
        console.warn('Housekeeping board fallback:', e);
      } finally {
        setLoading(false);
      }
    }
    loadBoard();
  }, []);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleUpdateStatus = async (roomNumber, newStatus, houseStatus) => {
    setErrorMsg('');
    const targetRoom = rooms.find((r) => r.number === roomNumber);
    if (!targetRoom) return;
    try {
      if (targetRoom.taskId && (houseStatus === 'CLEAN' || houseStatus === 'IN_PROGRESS')) {
        await hotelApi.updateHousekeepingTask(targetRoom.taskId, {
          status: houseStatus === 'CLEAN' ? 'DONE' : 'IN_PROGRESS'
        });
      } else {
        await hotelApi.updateRoom(targetRoom.id, {
          housekeepingStatus: houseStatus === 'CLEAN' ? 'CLEAN' : 'DIRTY'
        });
      }
      setRooms((prev) =>
        prev.map((r) =>
          r.number === roomNumber
            ? { ...r, status: newStatus, houseStatus: houseStatus }
            : r
        )
      );
      showToast(`Room #${roomNumber} status updated to ${houseStatus}!`);
    } catch (e) {
      setErrorMsg(safeErrorMessage(e, `Failed to update Room #${roomNumber} status.`));
    }
  };

  const handleMarkFloorClean = async () => {
    setErrorMsg('');
    const dirtyFloorOne = rooms.filter((r) => r.floor === 1 && r.houseStatus === 'DIRTY');
    if (dirtyFloorOne.length === 0) {
      showToast('No dirty rooms on Floor 1.');
      return;
    }
    try {
      await Promise.all(
        dirtyFloorOne.map((r) =>
          r.taskId
            ? hotelApi.updateHousekeepingTask(r.taskId, { status: 'DONE' })
            : hotelApi.updateRoom(r.id, { housekeepingStatus: 'CLEAN' })
        )
      );
      setRooms((prev) =>
        prev.map((r) =>
          r.floor === 1 && r.houseStatus === 'DIRTY'
            ? { ...r, status: 'VACANT_CLEAN', houseStatus: 'CLEAN' }
            : r
        )
      );
      showToast(`Marked ${dirtyFloorOne.length} Floor 1 room(s) as Clean.`);
    } catch (e) {
      setErrorMsg(safeErrorMessage(e, 'Unable to update Floor 1 housekeeping status.'));
    }
  };

  // Filtered rooms
  const filteredRooms = useMemo(() => {
    return rooms.filter((r) => {
      const matchFloor = activeFloorFilter === 'ALL' || r.floor === Number(activeFloorFilter);
      let matchStatus = true;
      if (activeStatusFilter === 'CLEAN') matchStatus = r.houseStatus === 'CLEAN';
      else if (activeStatusFilter === 'DIRTY') matchStatus = r.houseStatus === 'DIRTY';
      else if (activeStatusFilter === 'IN_PROGRESS') matchStatus = r.houseStatus === 'IN_PROGRESS';
      else if (activeStatusFilter === 'MAINTENANCE') matchStatus = r.houseStatus === 'OUT_OF_ORDER';
      return matchFloor && matchStatus;
    });
  }, [rooms, activeFloorFilter, activeStatusFilter]);

  // Status counts
  const cleanCount = rooms.filter((r) => r.houseStatus === 'CLEAN').length;
  const dirtyCount = rooms.filter((r) => r.houseStatus === 'DIRTY').length;
  const inProgressCount = rooms.filter((r) => r.houseStatus === 'IN_PROGRESS').length;
  const maintCount = rooms.filter((r) => r.houseStatus === 'OUT_OF_ORDER').length;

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
        title="Housekeeping & Turn-Down Board"
        subtitle="Operational room cleanliness statuses, attendant team duty allocations, priority rush alerts, and maintenance logs."
        actionSlot={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleMarkFloorClean}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-700 border border-slate-700 transition-colors"
            >
              <Sparkles className="h-4 w-4 text-emerald-400" />
              <span>Mark Floor 1 Clean</span>
            </button>
          </div>
        }
      />

      {errorMsg && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-800">
          {errorMsg}
        </div>
      )}

      {/* Status Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <button
          onClick={() => setActiveStatusFilter('CLEAN')}
          className={`rounded-2xl p-4 text-left transition-all border ${
            activeStatusFilter === 'CLEAN'
              ? 'bg-emerald-50 border-emerald-300 ring-2 ring-emerald-500 shadow-md'
              : 'bg-white border-slate-200 hover:shadow-sm'
          }`}
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-black uppercase">
            <span>Clean & Inspected</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-3xl font-black text-emerald-700">{cleanCount}</div>
          <div className="mt-1 text-xs font-bold text-emerald-600">Ready for Guest Check-in</div>
        </button>

        <button
          onClick={() => setActiveStatusFilter('DIRTY')}
          className={`rounded-2xl p-4 text-left transition-all border ${
            activeStatusFilter === 'DIRTY'
              ? 'bg-amber-50 border-amber-300 ring-2 ring-amber-500 shadow-md'
              : 'bg-white border-slate-200 hover:shadow-sm'
          }`}
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-black uppercase">
            <span>Needs Turn-down</span>
            <AlertTriangle className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-2 text-3xl font-black text-amber-600">{dirtyCount}</div>
          <div className="mt-1 text-xs font-bold text-amber-700">Departures & Vacant Dirty</div>
        </button>

        <button
          onClick={() => setActiveStatusFilter('IN_PROGRESS')}
          className={`rounded-2xl p-4 text-left transition-all border ${
            activeStatusFilter === 'IN_PROGRESS'
              ? 'bg-blue-50 border-blue-300 ring-2 ring-blue-500 shadow-md'
              : 'bg-white border-slate-200 hover:shadow-sm'
          }`}
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-black uppercase">
            <span>Cleaning In-Progress</span>
            <Clock className="h-4 w-4 text-blue-600" />
          </div>
          <div className="mt-2 text-3xl font-black text-blue-600">{inProgressCount}</div>
          <div className="mt-1 text-xs font-bold text-blue-700">Attendants Active</div>
        </button>

        <button
          onClick={() => setActiveStatusFilter('MAINTENANCE')}
          className={`rounded-2xl p-4 text-left transition-all border ${
            activeStatusFilter === 'MAINTENANCE'
              ? 'bg-rose-50 border-rose-300 ring-2 ring-rose-500 shadow-md'
              : 'bg-white border-slate-200 hover:shadow-sm'
          }`}
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-black uppercase">
            <span>Out of Order</span>
            <Wrench className="h-4 w-4 text-rose-600" />
          </div>
          <div className="mt-2 text-3xl font-black text-rose-600">{maintCount}</div>
          <div className="mt-1 text-xs font-bold text-rose-700">Engineering Work</div>
        </button>
      </div>

      {/* Attendant Team Status Banner */}
      <div className="rounded-2xl bg-white p-4 shadow-sm border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-teal-600" />
          <span className="text-xs font-black text-slate-900 uppercase tracking-wider">
            Attendant Duty Roster:
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {staff.map((s) => (
              <span
                key={s.id}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-1 text-xs font-bold text-slate-800"
              >
                <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
                <span>{s.name} ({s.completedCount}/{s.assignedCount})</span>
              </span>
            ))}
          </div>
        </div>

        {/* Floor selector */}
        <div className="flex items-center gap-2 text-xs font-bold text-slate-600">
          <span>Floor:</span>
          {['ALL', '1', '2', '3'].map((f) => (
            <button
              key={f}
              onClick={() => setActiveFloorFilter(f)}
              className={`rounded-lg px-2.5 py-1 transition-all ${
                activeFloorFilter === f
                  ? 'bg-slate-900 text-white font-extrabold'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {f === 'ALL' ? 'All Floors' : `Floor ${f}`}
            </button>
          ))}
          {activeStatusFilter !== 'ALL' && (
            <button
              onClick={() => setActiveStatusFilter('ALL')}
              className="text-teal-600 hover:underline ml-2"
            >
              Clear Filter
            </button>
          )}
        </div>
      </div>

      {/* Housekeeping Room Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredRooms.map((room) => {
          const isClean = room.houseStatus === 'CLEAN';
          const isDirty = room.houseStatus === 'DIRTY';
          const isInProgress = room.houseStatus === 'IN_PROGRESS';
          const isOOO = room.houseStatus === 'OUT_OF_ORDER';

          return (
            <div
              key={room.number}
              className={`rounded-2xl border p-4 shadow-sm bg-white space-y-3 transition-all ${
                isClean
                  ? 'border-emerald-200'
                  : isDirty
                  ? 'border-amber-200 ring-1 ring-amber-200'
                  : isInProgress
                  ? 'border-blue-200 ring-1 ring-blue-200'
                  : 'border-rose-200'
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xl font-black text-slate-900">#{room.number}</span>
                    <span className="rounded bg-slate-100 text-slate-600 px-1.5 py-0.2 text-[10px] font-mono font-bold">
                      F{room.floor}
                    </span>
                  </div>
                  <div className="text-xs font-bold text-slate-500 mt-0.5">{room.typeName}</div>
                </div>

                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase ${
                    isClean
                      ? 'bg-emerald-100 text-emerald-800'
                      : isDirty
                      ? 'bg-amber-100 text-amber-800'
                      : isInProgress
                      ? 'bg-blue-100 text-blue-800'
                      : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  {room.houseStatus}
                </span>
              </div>

              {/* Occupant context */}
              <div className="rounded-xl bg-slate-50 p-2.5 text-xs text-slate-600 border border-slate-100">
                {room.status === 'OCCUPIED' ? (
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-slate-900 truncate">Occupied: {room.guest}</span>
                    <span className="rounded bg-teal-100 text-teal-800 px-1 py-0.2 text-[9px] font-black">Stay</span>
                  </div>
                ) : (
                  <div className="text-slate-500 font-semibold italic">Vacant (Awaiting guest)</div>
                )}
              </div>

              {/* Attendant assignment */}
              <div className="flex items-center justify-between text-xs font-bold text-slate-600">
                <span className="text-slate-400">Assigned:</span>
                <span className="text-slate-800 font-extrabold">
                  {room.number.startsWith('1') ? 'Anita Sahu' : room.number.startsWith('2') ? 'Subrat Mallick' : 'Ramesh Pradhan'}
                </span>
              </div>

              {/* Operational Action Buttons */}
              <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
                {isClean ? (
                  <button
                    onClick={() => handleUpdateStatus(room.number, 'DIRTY', 'DIRTY')}
                    className="w-full rounded-xl border border-slate-200 hover:bg-amber-50 hover:text-amber-800 hover:border-amber-300 py-2 text-xs font-bold text-slate-600 transition-colors"
                  >
                    Mark as Dirty
                  </button>
                ) : (
                  <button
                    onClick={() => handleUpdateStatus(room.number, 'VACANT_CLEAN', 'CLEAN')}
                    className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-700 py-2 text-xs font-black text-white shadow-xs transition-all flex items-center justify-center gap-1.5"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Pass Inspection</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
