import { BadRequestException } from '@nestjs/common';
import { hotelDateKey, hotelLocalMidnight, shiftHotelDateKey } from './hotel-local-dates';

type Money = unknown;
interface BookingRoom { roomTypeId: string; nightlyBreakdown?: unknown; assignment?: { room?: { number: string } | null } | null }
interface Booking { id: string; bookingNumber: string; guestName: string; guestPhone?: string | null; status: string; channel?: string; stayMode?: string; scheduledCheckIn?: Date | null; scheduledCheckOut?: Date | null; createdAt: Date; checkIn: Date; checkOut: Date; grandTotal: Money; roomTotal?: Money; discountTotal?: Money; rooms: BookingRoom[] }
interface Payment { id: string; folioId: string; createdAt: Date; amount: Money; method: string; reference?: string | null }
interface Charge { folioId: string; createdAt: Date; total: Money; taxableValue?: Money; taxAmount: Money; type: string; voidedAt?: Date | null }
interface RoomType { id: string; name: string; totalRooms: number; maxOccupancy: number; baseOccupancy: number }
interface Input { bookings: Booking[]; folios: { id: string; bookingId: string }[]; charges: Charge[]; payments: Payment[]; expenses: { expenseDate: Date; amount: Money }[]; rooms: { roomTypeId: string }[]; roomTypes: RoomType[] }
const money = (value: Money) => Number(value ?? 0) || 0;
const round = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;
const dayMs = 86_400_000;
const defaultTimeZone = 'Asia/Kolkata';

function validDateKey(value: string, timeZone: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new BadRequestException('Dates must use YYYY-MM-DD.');
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.valueOf()) || date.toISOString().slice(0, 10) !== value) throw new BadRequestException('Choose a valid calendar date.');
  try { hotelLocalMidnight(value, timeZone); } catch { throw new BadRequestException('The property timezone is invalid.'); }
  return value;
}

function dateOnlyKey(value: Date) { return value.toISOString().slice(0, 10); }
function dateKeyDistance(from: string, through: string) {
  return Math.round((Date.parse(`${through}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / dayMs) + 1;
}
function localHour(value: Date, timeZone: string) {
  return Number(new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', hourCycle: 'h23' }).format(value));
}

export function frontDeskRevenueDates(startDate?: string, endDate?: string, now = new Date(), timeZone = defaultTimeZone) {
  const today = hotelDateKey(now, timeZone);
  const earliestDate = shiftHotelDateKey(today, -6);
  const start = validDateKey(startDate || today, timeZone);
  const end = validDateKey(endDate || today, timeZone);
  if (start < earliestDate || end > today || end < start) throw new BadRequestException('Front Desk revenue is available only for the latest seven days, including today.');
  return { startDate: start, endDate: end, earliestDate, latestDate: today };
}

export function hotelRevenuePeriod(input: Input, startDate: string, endDate: string, roomTypeId?: string, timeZone = defaultTimeZone) {
  const startKey = validDateKey(startDate, timeZone);
  const endKey = validDateKey(endDate, timeZone);
  if (endKey < startKey) throw new BadRequestException('End date must be on or after start date.');
  const dayCount = dateKeyDistance(startKey, endKey);
  if (dayCount < 1 || dayCount > 3660) throw new BadRequestException('Choose a valid date range of 10 years or less.');
  const start = hotelLocalMidnight(startKey, timeZone);
  const endExclusive = hotelLocalMidnight(shiftHotelDateKey(endKey, 1), timeZone);
  if (roomTypeId && !input.roomTypes.some(type => type.id === roomTypeId)) throw new BadRequestException('Choose a room category from this hotel.');
  const bookingById = new Map(input.bookings.map(booking => [booking.id, booking]));
  const folioBooking = new Map(input.folios.map(folio => [folio.id, bookingById.get(folio.bookingId)]));
  const types = new Map(input.roomTypes.map(type => [type.id, type]));
  const shares = (booking?: Booking) => {
    if (!booking?.rooms.length) return [{ id: '', weight: 1 }];
    const totals = booking.rooms.map(room => Array.isArray(room.nightlyBreakdown) ? room.nightlyBreakdown.reduce((sum: number, night: { total?: Money }) => sum + money(night.total), 0) : 0);
    const weights = new Map<string, number>();
    booking.rooms.forEach((room, index) => weights.set(room.roomTypeId, (weights.get(room.roomTypeId) || 0) + (totals.every(total => total > 0) ? totals[index]! : 1)));
    return [...weights].map(([id, weight]) => ({ id, weight }));
  };
  const split = (amount: Money, booking?: Booking) => {
    const parts = shares(booking); const total = parts.reduce((sum, part) => sum + part.weight, 0); let remaining = Math.round(money(amount) * 100);
    return parts.map((part, index) => { const cents = index === parts.length - 1 ? remaining : Math.round(money(amount) * 100 * part.weight / total); remaining -= cents; return { id: part.id, amount: cents / 100 }; });
  };
  const allocated = (amount: Money, booking?: Booking) => split(amount, booking).filter(part => !roomTypeId || part.id === roomTypeId).reduce((sum, part) => sum + part.amount, 0);
  const matches = (booking: Booking) => !roomTypeId || booking.rooms.some(room => room.roomTypeId === roomTypeId);
  const inRange = (date: Date, from: Date, until: Date) => date >= from && date < until;
  const totalRooms = input.rooms.filter(room => !roomTypeId || room.roomTypeId === roomTypeId).length;
  const allCharges = input.charges.filter(charge => !charge.voidedAt);
  const metrics = (from: Date, until: Date) => {
    const fromKey = hotelDateKey(from, timeZone);
    const untilKey = shiftHotelDateKey(hotelDateKey(new Date(until.getTime() - 1), timeZone), 1);
    const payments = input.payments.filter(payment => inRange(payment.createdAt, from, until));
    const charges = allCharges.filter(charge => inRange(charge.createdAt, from, until));
    const collected = payments.reduce((sum, payment) => sum + allocated(payment.amount, folioBooking.get(payment.folioId)), 0);
    const roomRevenue = charges.filter(charge => charge.type === 'ACCOMMODATION').reduce((sum, charge) => sum + allocated(charge.total, folioBooking.get(charge.folioId)), 0);
    const otherRevenue = charges.filter(charge => charge.type !== 'ACCOMMODATION').reduce((sum, charge) => sum + allocated(charge.total, folioBooking.get(charge.folioId)), 0);
    const taxRevenue = charges.reduce((sum, charge) => sum + allocated(charge.taxAmount, folioBooking.get(charge.folioId)), 0);
    let occupiedNights = 0; let roomNightTariff = 0;
    let hourlyBookings = 0; let hourlyRoomHours = 0;
    const hourlyRoomRevenue = charges.filter(charge => charge.type === 'ACCOMMODATION' && folioBooking.get(charge.folioId)?.stayMode === 'HOURLY').reduce((sum, charge) => sum + allocated(charge.total, folioBooking.get(charge.folioId)), 0);
    for (const booking of input.bookings) {
      if (!['CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT', 'CLOSED'].includes(booking.status) || !matches(booking)) continue;
      if (booking.stayMode === 'HOURLY') {
        if (booking.scheduledCheckIn && booking.scheduledCheckOut) {
          const overlap = Math.max(0, Math.min(until.getTime(), booking.scheduledCheckOut.getTime()) - Math.max(from.getTime(), booking.scheduledCheckIn.getTime()));
          if (overlap > 0) hourlyRoomHours += overlap / 3_600_000 * booking.rooms.filter(room => !roomTypeId || room.roomTypeId === roomTypeId).length;
        }
        if (inRange(booking.scheduledCheckIn ?? booking.createdAt, from, until)) hourlyBookings += 1;
        continue;
      }
      // Booking dates are SQL DATE values, so read their UTC date key rather than
      // converting them as event timestamps in the property's timezone.
      const checkInKey = dateOnlyKey(booking.checkIn); const checkOutKey = dateOnlyKey(booking.checkOut);
      const first = checkInKey > fromKey ? checkInKey : fromKey;
      const last = checkOutKey < untilKey ? checkOutKey : untilKey;
      const nights = Math.max(0, dateKeyDistance(first, shiftHotelDateKey(last, -1)));
      const bookedRooms = booking.rooms.filter(room => !roomTypeId || room.roomTypeId === roomTypeId);
      occupiedNights += nights * bookedRooms.length;
      const nightly = bookedRooms.flatMap(room => Array.isArray(room.nightlyBreakdown) ? room.nightlyBreakdown : []) as { date?: string; taxableValue?: Money; total?: Money; tax?: Money }[];
      if (bookedRooms.every(room => Array.isArray(room.nightlyBreakdown) && room.nightlyBreakdown.length > 0) && nightly.every(night => typeof night.date === 'string')) {
        roomNightTariff += nightly.filter(night => night.date! >= fromKey && night.date! < untilKey).reduce((sum, night) => sum + money(night.taxableValue ?? (money(night.total) - money(night.tax))), 0);
      } else {
        const tariff = allCharges.filter(charge => charge.type === 'ACCOMMODATION' && folioBooking.get(charge.folioId)?.id === booking.id).reduce((sum, charge) => sum + money(charge.taxableValue ?? charge.total), 0) || money(booking.roomTotal);
        const stayNights = Math.max(1, dateKeyDistance(checkInKey, shiftHotelDateKey(checkOutKey, -1)));
        roomNightTariff += allocated(tariff, booking) * nights / stayNights;
      }
    }
    const availableNights = totalRooms * dateKeyDistance(fromKey, shiftHotelDateKey(untilKey, -1));
    const expenses = roomTypeId ? 0 : input.expenses.filter(expense => dateOnlyKey(expense.expenseDate) >= fromKey && dateOnlyKey(expense.expenseDate) < untilKey).reduce((sum, expense) => sum + money(expense.amount), 0);
    return { collected: round(collected), roomRevenue: round(roomRevenue), otherRevenue: round(otherRevenue), taxRevenue: round(taxRevenue), expenses: round(expenses), hourlyBookings, hourlyRoomHours: round(hourlyRoomHours), hourlyRoomRevenue: round(hourlyRoomRevenue), occupiedNights, availableNights, adr: occupiedNights ? round(roomNightTariff / occupiedNights) : 0, revpar: availableNights ? round(roomNightTariff / availableNights) : 0, occupancyRate: availableNights ? round(occupiedNights / availableNights * 100) : 0 };
  };
  const current = metrics(start, endExclusive);
  const previousStartKey = shiftHotelDateKey(startKey, -dayCount);
  const previousStart = hotelLocalMidnight(previousStartKey, timeZone);
  const previous = metrics(previousStart, start);
  const growth = (value: number, before: number) => before ? round((value - before) / before * 100) : value ? 100 : 0;
  const selectedBookings = input.bookings.filter(booking => matches(booking) && inRange(booking.createdAt, start, endExclusive));
  const selectedPayments = input.payments.filter(payment => inRange(payment.createdAt, start, endExclusive));
  const recentTransactions = selectedPayments.flatMap(payment => {
    const booking = folioBooking.get(payment.folioId);
    return split(payment.amount, booking).filter(part => !roomTypeId || part.id === roomTypeId).map(part => ({ id: `${payment.id}:${part.id}`, paymentId: payment.id, date: hotelDateKey(payment.createdAt, timeZone), time: payment.createdAt.toLocaleTimeString('en-IN', { timeZone, hour: '2-digit', minute: '2-digit' }), createdAt: payment.createdAt.toISOString(), bookingNumber: booking?.bookingNumber || '', guestName: booking?.guestName || '', guestPhone: booking?.guestPhone || '', roomCategoryId: part.id, roomCategory: types.get(part.id)?.name || 'Unassigned', roomNumber: booking?.rooms.filter(room => room.roomTypeId === part.id).map(room => room.assignment?.room?.number).filter(Boolean).join(', ') || '', amount: part.amount, method: payment.method, reference: payment.reference || '', channel: booking?.channel || '', status: 'SUCCESS' }));
  });
  const roomTypeBreakdown = input.roomTypes.filter(type => !roomTypeId || type.id === roomTypeId).map(type => {
    const transactions = recentTransactions.filter(transaction => transaction.roomCategoryId === type.id);
    const revenue = round(transactions.reduce((sum, transaction) => sum + transaction.amount, 0));
    const bookingsCount = new Set(transactions.map(transaction => transaction.bookingNumber).filter(Boolean)).size;
    return { ...type, totalRooms: input.rooms.filter(room => room.roomTypeId === type.id).length, revenue, bookingsCount, avgRate: bookingsCount ? round(revenue / bookingsCount) : 0 };
  });
  const sources = new Set([...selectedBookings.map(booking => booking.channel || 'DIRECT'), ...recentTransactions.map(transaction => transaction.channel).filter(Boolean)]);
  const bookingSources = [...sources].map(source => {
    const bookings = selectedBookings.filter(booking => (booking.channel || 'DIRECT') === source);
    const collected = round(recentTransactions.filter(transaction => transaction.channel === source).reduce((sum, transaction) => sum + transaction.amount, 0));
    const totalValue = round(bookings.reduce((sum, booking) => sum + allocated(booking.grandTotal, booking), 0));
    return { source, count: bookings.length, totalValue, collected, cancelled: bookings.filter(booking => booking.status === 'CANCELLED').length, sharePct: current.collected ? round(collected / current.collected * 100) : 0, avgBookingValue: bookings.length ? round(totalValue / bookings.length) : 0 };
  });
  const dailyTrend = Array.from({ length: dayCount }, (_, index) => {
    const date = shiftHotelDateKey(startKey, index); const from = hotelLocalMidnight(date, timeZone); const until = hotelLocalMidnight(shiftHotelDateKey(date, 1), timeZone); const value = metrics(from, until);
    const bookingsCount = selectedBookings.filter(booking => inRange(booking.createdAt, from, until)).length;
    const labelDate = new Date(`${date}T12:00:00.000Z`);
    const dayLabel = labelDate.toLocaleDateString('en-IN', { timeZone, weekday: 'short', day: 'numeric', month: 'short' });
    return { date, day: dayLabel, dayLabel, shortDay: dayLabel, label: labelDate.toLocaleDateString('en-IN', { timeZone, day: 'numeric', month: 'short' }), revenue: value.collected, collectedRevenue: value.collected, recognizedRevenue: round(value.roomRevenue + value.otherRevenue), roomRevenue: value.roomRevenue, otherRevenue: value.otherRevenue, taxRevenue: value.taxRevenue, expenses: value.expenses, bookings: bookingsCount, bookingsCount };
  });
  const hourlyTrend = dayCount === 1 ? Array.from({ length: 24 }, (_, hour) => ({ label: `${hour % 12 || 12} ${hour < 12 ? 'AM' : 'PM'}`, revenue: round(selectedPayments.filter(payment => localHour(payment.createdAt, timeZone) === hour).reduce((sum, payment) => sum + allocated(payment.amount, folioBooking.get(payment.folioId)), 0)) })) : [];
  const months = [...new Set(dailyTrend.map(day => day.date.slice(0, 7)))];
  const monthlyTrend = months.map(month => { const rows = dailyTrend.filter(day => day.date.startsWith(month)); const revenue = round(rows.reduce((sum, day) => sum + day.revenue, 0)); const expenses = round(rows.reduce((sum, day) => sum + day.expenses, 0)); return { month, monthLabel: month, shortMonth: month, revenue, expenses, netProfit: round(revenue - expenses) }; });
  return { period: { startDate, endDate, dayCount, previousStartDate: previousStartKey, previousEndDate: shiftHotelDateKey(startKey, -1) }, summary: { selectedRevenue: current.collected, previousRevenue: previous.collected, totalRoomRevenue: current.roomRevenue, totalOtherRevenue: current.otherRevenue, totalTaxRevenue: current.taxRevenue, totalDiscounts: round(selectedBookings.reduce((sum, booking) => sum + allocated(booking.discountTotal, booking), 0)), totalExpenses: current.expenses, netOperatingResult: round(current.collected - current.expenses), occupancyRate: current.occupancyRate, occupiedRooms: round(current.occupiedNights / dayCount), occupiedNights: current.occupiedNights, availableNights: current.availableNights, totalRooms, totalBookingsCount: selectedBookings.length, hourlyBookings: current.hourlyBookings, hourlyRoomHours: current.hourlyRoomHours, hourlyRoomRevenue: current.hourlyRoomRevenue, adr: current.adr, revpar: current.revpar, revGrowthPct: growth(current.collected, previous.collected), adrGrowthPct: growth(current.adr, previous.adr), revparGrowthPct: growth(current.revpar, previous.revpar), occupancyGrowthPct: growth(current.occupancyRate, previous.occupancyRate) }, bookingSources, roomTypeBreakdown, recentTransactions, dailyTrend, hourlyTrend, monthlyTrend };
}
