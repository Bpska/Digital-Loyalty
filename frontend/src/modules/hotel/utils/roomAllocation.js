export const activeBooking = booking => ['CONFIRMED', 'CHECKED_IN'].includes(booking?.status);
export const activeAssignment = assignment => assignment?.roomId && assignment.status === 'ACTIVE';
export const needsAllocation = booking => activeBooking(booking) && booking.rooms?.some(room => !activeAssignment(room.assignment));
export const localDay = () => { const date = new Date(); return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`; };
const day = value => String(value || '').slice(0, 10);
const overlaps = (start, end, from, to) => day(start) < day(to) && day(end) > day(from);
export const isRoomOperationallyReady = room => room?.status === 'ACTIVE' && room.housekeepingStatus !== 'OUT_OF_SERVICE' && ['CLEAN', 'INSPECTED'].includes(room.housekeepingStatus);

function propertyTime(date, time, timeZone) {
  const wallTime = Date.parse(`${day(date)}T${time}:00Z`);
  const format = new Intl.DateTimeFormat('en-GB', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  });
  const offset = instant => {
    const parts = Object.fromEntries(format.formatToParts(instant).map(({ type, value }) => [type, value]));
    return Date.parse(`${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:00Z`) - instant;
  };
  const guess = wallTime - offset(wallTime);
  return wallTime - offset(guess);
}

function stayOverlap(booking, target, from, to, clock) {
  if (!booking.scheduledCheckIn && !target?.scheduledCheckIn) return overlaps(booking.checkIn, booking.checkOut, from, to);
  const timeZone = clock?.timeZone || 'Asia/Kolkata';
  const checkIn = clock?.checkInTime || '14:00';
  const checkOut = clock?.checkOutTime || '11:00';
  const start = booking.scheduledCheckIn ? Date.parse(booking.scheduledCheckIn) : propertyTime(booking.checkIn, checkIn, timeZone);
  const end = booking.scheduledCheckOut ? Date.parse(booking.scheduledCheckOut) + (booking.hourlyBufferMinutes || 0) * 60000 : propertyTime(booking.checkOut, checkOut, timeZone);
  const targetStart = target?.scheduledCheckIn ? Date.parse(target.scheduledCheckIn) : propertyTime(from, target ? checkIn : '00:00', timeZone);
  const targetEnd = target?.scheduledCheckOut ? Date.parse(target.scheduledCheckOut) + (target.hourlyBufferMinutes || 0) * 60000 : propertyTime(to, target ? checkOut : '00:00', timeZone);
  return start < targetEnd && targetStart < end;
}

// Status is evaluated for the selected stay, or for today when no guest is selected.
export function roomAllocationState(room, bookings, target, today = localDay(), clock) {
  if (room.status !== 'ACTIVE' || room.housekeepingStatus === 'OUT_OF_SERVICE') return { key: 'maintenance', label: 'Unavailable', assignable: false, reason: 'Room is inactive or under maintenance.' };
  const from = target?.checkIn || today;
  const to = target?.checkOut || new Date(new Date(`${today}T00:00:00Z`).getTime() + 86400000).toISOString().slice(0, 10);
  const assigned = bookings.find(booking => activeBooking(booking) && booking.rooms?.some(item => activeAssignment(item.assignment) && item.assignment.roomId === room.id) &&
    (booking.id === target?.id || stayOverlap(booking, target, from, to, clock) || (booking.status === 'CHECKED_IN' && (booking.scheduledCheckOut ? Date.parse(booking.scheduledCheckOut) <= Date.now() : day(from) <= today && day(to) > today))));
  const fallback = room.assignments?.find(item => item.status === 'ACTIVE' && (item.bookingId === target?.id || stayOverlap(item.booking || item, target, from, to, clock)));
  if (assigned || fallback) {
    const occupied = assigned?.status === 'CHECKED_IN' || fallback?.booking?.status === 'CHECKED_IN';
    return { key: occupied ? 'occupied' : 'pending', label: occupied ? 'Occupied' : 'Pending arrival', assignable: Boolean(target && (assigned?.id === target.id || fallback?.bookingId === target.id)), current: Boolean(target && (assigned?.id === target.id || fallback?.bookingId === target.id)), guest: assigned?.guestName || fallback?.booking?.guestName, reason: occupied ? 'Guest is staying in this room.' : 'Reserved for an upcoming arrival.' };
  }
  if (!isRoomOperationallyReady(room)) return { key: 'cleaning', label: 'Cleaning', assignable: false, reason: 'Housekeeping must complete cleaning and inspection before allocation.' };
  return { key: 'available', label: 'Available', assignable: true, reason: 'Clean and available for this stay.' };
}

export function allocationPayload(booking, selections, rooms, bookings, allowCategoryChange = false, clock) {
  if (!activeBooking(booking)) throw new Error('Select a confirmed or checked-in booking.');
  const used = new Set();
  return (booking.rooms || []).map(item => {
    const room = rooms.find(room => room.id === selections[item.id]);
    if (!room) throw new Error('Choose a physical room for every room in the booking.');
    if (used.has(room.id)) throw new Error('Each booked room needs a different physical room.');
    used.add(room.id);
    const state = roomAllocationState(room, bookings, booking, undefined, clock);
    if (!state.assignable) throw new Error(`Room ${room.number}: ${state.reason}`);
    if (room.roomTypeId !== item.roomTypeId && !allowCategoryChange) throw new Error(`Room ${room.number} is a different category. Enable category changes to continue.`);
    const type = room.roomType;
    if (type && ((type.maxAdults && item.adults > type.maxAdults) || (type.maxChildren != null && (item.childAges?.length || 0) > type.maxChildren) || (type.maxOccupancy && item.adults + (item.childAges?.length || 0) > type.maxOccupancy))) throw new Error(`Room ${room.number} cannot accommodate this guest group.`);
    return { bookingRoomId: item.id, roomId: room.id };
  });
}
