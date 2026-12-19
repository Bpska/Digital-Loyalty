import CountBadge from '@/shared/components/ui/CountBadge';
import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BedDouble, CalendarDays, Check, CheckCircle2, ChevronDown, Clock, Eye, KeyRound, LoaderCircle, Plus, RefreshCw, Search, Sparkles, Users, Wrench, X } from 'lucide-react';
import { activeAssignment, activeBooking, allocationPayload, needsAllocation, roomAllocationState } from '../utils/roomAllocation';
import { isHourlyStay, stayDateLabel, stayDurationLabel } from '../utils/staySchedule';
import { useRightSlideExit } from '@/shared/hooks/useRightSlideExit';
import '../../settings/components/staffPanelDialog.css';
import './roomAllocation.css';

const statuses = [{ key: 'available', label: 'Available', icon: CheckCircle2 }, { key: 'occupied', label: 'Occupied', icon: BedDouble }, { key: 'cleaning', label: 'Cleaning', icon: Sparkles }, { key: 'pending', label: 'Pending allocation / arrival', icon: Clock }];
const stayDate = date => date ? new Date(String(date).slice(0, 10) + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '—';
const roomName = (room, types) => room.roomType?.name || types.find(type => type.id === room.roomTypeId)?.name || 'Room';

export default function RoomAllocationBoard({ rooms, bookings, roomTypes, property, selectedBookingId, onSelectBooking, onSave, onDetails, onNewBooking, onRefresh, refreshing }) {
  const [bookingFilter, setBookingFilter] = useState('ALL');
  const [bookingSearch, setBookingSearch] = useState('');
  const [roomSearch, setRoomSearch] = useState('');
  const [floor, setFloor] = useState('ALL');
  const [category, setCategory] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const [selections, setSelections] = useState({});
  const [slot, setSlot] = useState('');
  const [allowCategoryChange, setAllowCategoryChange] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const { panelRef, close } = useRightSlideExit(() => setConfirmOpen(false));
  useEffect(() => {
    if (!confirmOpen) return;
    panelRef.current?.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  }, [confirmOpen, panelRef]);
  const target = bookings.find(booking => booking.id === selectedBookingId && activeBooking(booking)) || (!selectedBookingId ? bookings.find(needsAllocation) || bookings.find(activeBooking) : null);
  const bookingTime = (booking, field) => isHourlyStay(booking) ? stayDateLabel(booking, field, property?.timeZone) : stayDate(booking[field]);
  const targetKey = target ? `${target.id}:${target.rooms?.map(room => `${room.id}:${activeAssignment(room.assignment) ? room.assignment.roomId : ''}`).join('|')}` : '';
  useEffect(() => {
    setSelections(Object.fromEntries((target?.rooms || []).map(room => [room.id, activeAssignment(room.assignment) ? room.assignment.roomId : ''])));
    setSlot(target?.rooms?.find(room => !activeAssignment(room.assignment))?.id || target?.rooms?.[0]?.id || '');
    setError(''); setReason(''); setAllowCategoryChange(false);
  }, [targetKey]);
  const floorNames = [...new Set(rooms.map(room => String(room.floor || '1')))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const states = useMemo(() => Object.fromEntries(rooms.map(room => [room.id, roomAllocationState(room, bookings, target, undefined, property)])), [rooms, bookings, target, property]);
  const counts = Object.values(states).reduce((result, state) => ({ ...result, [state.key]: (result[state.key] || 0) + 1 }), {});
  const filteredRooms = rooms.filter(room => (floor === 'ALL' || String(room.floor || '1') === floor) && (category === 'ALL' || room.roomTypeId === category) && (status === 'ALL' || states[room.id].key === status) && `${room.number} ${roomName(room, roomTypes)}`.toLowerCase().includes(roomSearch.toLowerCase())).sort((a, b) => String(a.number).localeCompare(String(b.number), undefined, { numeric: true }));
  const recent = [...bookings].filter(booking => (bookingFilter === 'ALL' || (bookingFilter === 'PENDING' ? needsAllocation(booking) : booking.status === 'CHECKED_IN')) && `${booking.guestName} ${booking.bookingNumber} ${booking.guestPhone || ''}`.toLowerCase().includes(bookingSearch.toLowerCase())).sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  const bookedSlot = target?.rooms?.find(room => room.id === slot);
  const changed = target?.rooms?.some(room => (selections[room.id] || '') !== (activeAssignment(room.assignment) ? room.assignment.roomId : ''));
  const complete = target?.rooms?.length > 0 && target.rooms.every(room => selections[room.id]);
  const chooseRoom = room => {
    if (!target || !slot || saving) return;
    const state = states[room.id];
    if (!state.assignable) return;
    setSelections(previous => ({ ...previous, [slot]: room.id })); setError('');
    const next = target.rooms.find(item => item.id !== slot && !selections[item.id]);
    if (next) setSlot(next.id);
    else setConfirmOpen(true);
  };
  const save = async () => {
    try {
      const assignments = allocationPayload(target, selections, rooms, bookings, allowCategoryChange, property);
      if (allowCategoryChange && !reason.trim()) throw new Error('Add a reason for the room category change.');
      setSaving(true); setError('');
      await onSave(target, assignments, reason.trim() || `Room allocation: ${assignments.map(item => rooms.find(room => room.id === item.roomId)?.number).join(', ')}`);
      close();
    } catch (err) { setError(err.message || 'Unable to save room allocation.'); }
    finally { setSaving(false); }
  };

  return <div className="allocation-board" aria-busy={saving}>
    {confirmOpen && target && <dialog ref={panelRef} className="staff-panel-dialog allocation-confirm-dialog" aria-label="Confirm room allocation" onCancel={event => { event.preventDefault(); if (!saving) close(); }}>
      <button type="button" className="allocation-dialog-close" aria-label="Close allocation confirmation" disabled={saving} onClick={close}><X size={18} /></button>
        <div className="allocation-confirmation">
          {target ? <><div className="allocation-selection-heading"><div><h3><KeyRound size={16} />Confirm room allocation</h3><p>{target.guestName} · {target.bookingNumber}</p></div><button type="button" onClick={() => onDetails(target)} className="allocation-text-button"><Eye size={14} />Details</button></div>
            <div className="allocation-booked-slots">{target.rooms?.map((item, index) => { const room = rooms.find(room => room.id === selections[item.id]); return <button type="button" disabled={saving} aria-pressed={slot === item.id} key={item.id} onClick={() => { setSlot(item.id); close(); }}><span>Room {index + 1} · {roomTypes.find(type => type.id === item.roomTypeId)?.name || item.roomType?.name || 'Booked category'}</span><strong>{room ? `#${room.number}` : 'Choose a room'}<ChevronDown size={13} /></strong></button>; })}</div>
            <label className="allocation-category-option"><input type="checkbox" checked={allowCategoryChange} disabled={saving} onChange={event => setAllowCategoryChange(event.target.checked)} />Allow room category change / upgrade</label>
            <label className="allocation-reason">Allocation / transfer note {allowCategoryChange ? '(required)' : '(optional)'}<input aria-label="Allocation note" placeholder="e.g. Guest requested a quieter room" value={reason} disabled={saving} maxLength={500} onChange={event => setReason(event.target.value)} /></label>
            {error && <p role="alert" className="allocation-error">{error}</p>}
            <div className="allocation-confirm-row"><button type="button" className="allocation-text-button" disabled={saving} onClick={close}>Cancel</button><span>Review the selected rooms before confirming.{target.rooms?.length > 1 ? ' Choose a different room for each slot.' : ''}</span><button className="allocation-primary" type="button" disabled={!complete || !changed || saving} onClick={save}>{saving ? <LoaderCircle size={15} className="animate-spin" /> : <Check size={15} />}{saving ? 'Saving…' : 'Confirm allocation'}</button></div>
          </> : <p className="allocation-empty-selection">Select an active booking from Recent bookings to assign rooms.</p>}
        </div>
    </dialog>}

    <div className="allocation-summary">
      <button type="button" onClick={() => setStatus('ALL')} aria-pressed={status === 'ALL'} className="allocation-total"><span><KeyRound size={16} />Total rooms</span><strong>{rooms.length}</strong><small>{roomTypes.length} room categories</small></button>
      {statuses.map(({ key, label, icon: Icon }) => <button type="button" key={key} data-state={key} aria-pressed={status === key} onClick={() => setStatus(status === key ? 'ALL' : key)}><span><Icon size={16} />{label}</span><strong>{counts[key] || 0}</strong><small>{key === 'pending' ? `${bookings.filter(needsAllocation).length} bookings awaiting rooms` : key === 'available' ? 'Clean & ready' : key === 'occupied' ? 'Guest in residence' : 'Housekeeping in progress'}</small></button>)}
    </div>
    <div className="allocation-workspace">
      <section className="allocation-room-panel" aria-label="Room inventory">
        <header className="allocation-section-heading"><div><h2><BedDouble size={19} />Rooms <CountBadge count={rooms.length} /></h2><p>{target ? `Availability for ${target.guestName} · ${bookingTime(target, 'checkIn')} – ${bookingTime(target, 'checkOut')}` : 'Live room status for today. Select a booking to allocate rooms.'}</p></div><button className="allocation-icon-button" type="button" aria-label="Refresh room status" disabled={refreshing || saving} onClick={onRefresh}><RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} /></button></header>
        <div className="allocation-room-filters">
          <label className="allocation-search"><Search size={15} /><input aria-label="Search rooms" placeholder="Room number or category" value={roomSearch} onChange={event => setRoomSearch(event.target.value)} /></label>
          <select aria-label="Filter rooms by floor" value={floor} onChange={event => setFloor(event.target.value)}><option value="ALL">All floors</option>{floorNames.map(name => <option key={name} value={name}>Floor {name}</option>)}</select>
          <select aria-label="Filter rooms by category" value={category} onChange={event => setCategory(event.target.value)}><option value="ALL">All categories</option>{roomTypes.map(type => <option key={type.id} value={type.id}>{type.name}</option>)}</select>
          {status !== 'ALL' && <button type="button" className="allocation-clear" onClick={() => setStatus('ALL')}>Clear status filter</button>}
        </div>
        <div className="allocation-legend">{statuses.map(item => <span key={item.key}><i data-state={item.key} />{item.key === 'pending' ? 'Pending / reserved' : item.label}</span>)}<span><i data-state="maintenance" />Unavailable</span></div>
        {target && <p className="allocation-selection-hint">{target.rooms?.length > 1 ? `Select a tile for room ${target.rooms.findIndex(item => item.id === slot) + 1} of ${target.rooms.length}.` : 'Select a room tile to review and confirm the allocation.'}</p>}
        <div className="allocation-floors">
          {filteredRooms.length === 0 ? <div className="allocation-empty"><BedDouble size={28} /><strong>{rooms.length ? 'No rooms match these filters' : 'No rooms added yet'}</strong><p>{rooms.length ? 'Try another floor, category or room number.' : 'Add rooms in Room Management to start allocating bookings.'}</p></div> : floorNames.filter(name => filteredRooms.some(room => String(room.floor || '1') === name)).map(name => <section className="allocation-floor" key={name}><h3>Floor {name}<span>{filteredRooms.filter(room => String(room.floor || '1') === name).length} rooms</span></h3><div className="allocation-room-grid">{filteredRooms.filter(room => String(room.floor || '1') === name).map((room, index) => {
            const state = states[room.id];
            const selected = Object.values(selections).includes(room.id);
            const staged = selected && !target?.rooms?.some(item => activeAssignment(item.assignment) && item.assignment.roomId === room.id);
            const wrongCategory = bookedSlot && room.roomTypeId !== bookedSlot.roomTypeId && !allowCategoryChange;
            const usedElsewhere = Object.entries(selections).some(([key, value]) => key !== slot && value === room.id);
            const disabled = !target || !state.assignable || usedElsewhere || saving;
            const Icon = state.key === 'cleaning' ? Sparkles : state.key === 'maintenance' ? Wrench : state.key === 'occupied' ? Users : BedDouble;
            return <button type="button" key={room.id} className="allocation-room-tile" data-state={staged ? 'pending' : state.key} data-selected={selected} aria-pressed={selected} aria-label={`Room ${room.number}, ${staged ? 'Selected' : state.label}${state.guest ? `, ${state.guest}` : ''}`} aria-disabled={disabled} title={wrongCategory ? 'Different booked category. Enable category changes to select.' : state.reason} style={{ '--tile-order': Math.min(index, 12) }} onClick={() => !disabled && chooseRoom(room)}><span className="allocation-tile-top"><Icon size={17} />{selected && <Check size={15} />}</span><strong>{room.number}</strong><span className="allocation-tile-category">{roomName(room, roomTypes)}</span><span className="allocation-tile-status"><i />{staged ? 'Selected' : state.label}</span>{state.guest && <span className="allocation-tile-guest">{state.guest}</span>}</button>;
          })}</div></section>)}
        </div>

      </section>
      <aside className="allocation-bookings-panel" aria-label="Recent bookings">
        <header className="allocation-section-heading"><div><h2><CalendarDays size={18} />Recent bookings <CountBadge count={bookings.length} /></h2><p>Select a guest to allocate or change rooms.</p></div><button className="allocation-icon-button" type="button" aria-label="Create new booking" onClick={onNewBooking}><Plus size={17} /></button></header>
        <label className="allocation-search"><Search size={15} /><input aria-label="Search recent bookings" value={bookingSearch} placeholder="Guest, phone or booking number" onChange={event => setBookingSearch(event.target.value)} /></label>
        <div className="allocation-booking-tabs">{[['ALL', 'All'], ['PENDING', 'Unassigned'], ['IN_HOUSE', 'In-house']].map(([id, label]) => <button type="button" key={id} aria-pressed={bookingFilter === id} onClick={() => setBookingFilter(id)}>{label}</button>)}</div>
        <div className="allocation-booking-list">{recent.length === 0 ? <div className="allocation-empty"><CalendarDays size={25} /><strong>No bookings found</strong><p>{bookingSearch || bookingFilter !== 'ALL' ? 'Try another search or filter.' : 'New reservations will appear here.'}</p></div> : recent.map(booking => {
          const pending = needsAllocation(booking);
          const inHouse = booking.status === 'CHECKED_IN';
          const names = booking.rooms?.map(item => rooms.find(room => activeAssignment(item.assignment) && room.id === item.assignment.roomId)?.number).filter(Boolean);
          return <article className="allocation-booking-card" data-selected={target?.id === booking.id} key={booking.id}><button type="button" className="allocation-booking-select" disabled={!activeBooking(booking) || saving} aria-pressed={target?.id === booking.id} onClick={() => onSelectBooking(booking.id)}><span className="allocation-booking-top"><span className="allocation-guest-avatar">{booking.guestName?.trim().charAt(0) || 'G'}</span><span className="allocation-guest-identity"><strong>{booking.guestName}</strong><small>#{booking.bookingNumber || booking.id.slice(0, 8)}</small></span>{target?.id === booking.id ? <CheckCircle2 size={17} /> : <ArrowRight size={16} />}</span><span className="allocation-booking-dates"><CalendarDays size={13} />{bookingTime(booking, 'checkIn')}<ArrowRight size={12} />{bookingTime(booking, 'checkOut')}<span>{stayDurationLabel(booking)}</span></span><span className="allocation-booking-bottom"><span className="allocation-booking-badge" data-state={pending ? 'pending' : inHouse ? 'occupied' : activeBooking(booking) ? 'pending' : 'maintenance'}>{pending ? 'Pending allocation' : inHouse ? 'In-house' : booking.status.replaceAll('_', ' ')}</span><span>{names?.length ? `Room ${names.join(', ')}` : `${booking.rooms?.length || 1} room(s)`}</span></span></button><button className="allocation-booking-details" type="button" onClick={() => onDetails(booking)} aria-label={`View booking for ${booking.guestName}`}><Eye size={13} />View details</button></article>;
        })}</div>
        <footer className="allocation-booking-footer"><span className="allocation-live-dot" />Bookings saved in your hotel database</footer>
      </aside>
    </div>
  </div>;
}
