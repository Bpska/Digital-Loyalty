"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.HotelOperationsService = void 0;
const node_crypto_1 = require("node:crypto");
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const uuid_1 = require("uuid");
const domain_exception_1 = require("../../common/errors/domain.exception");
const error_codes_1 = require("../../common/errors/error-codes");
const tenant_prisma_service_1 = require("../../database/tenant-prisma.service");
let HotelOperationsService = class HotelOperationsService {
    tenants;
    constructor(tenants) {
        this.tenants = tenants;
    }
    dashboard(businessId, propertyId) { return this.tenants.forTenant(businessId, async (tx) => { let property = await tx.hotelProperty.findFirst({ where: { id: propertyId, businessId }, select: { id: true, businessId: true, name: true, city: true, state: true } }); if (!property)
        this.notFound('Property'); const effectiveBizId = property.businessId || businessId; const now = new Date(); const todayStr = now.toISOString().slice(0, 10); const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()); const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999); const dayOfWeek = (now.getDay() + 6) % 7; const startOfWeek = new Date(startOfToday); startOfWeek.setDate(startOfWeek.getDate() - dayOfWeek); const [arrivals, inHouse, departures, rooms, tasks, todayBookingsList, foliList, weekPayments, recentBookingsList, histories, maintenanceTickets, allTodayArrivalsBookings, allTodayDeparturesBookings] = await Promise.all([tx.hotelBooking.findMany({ where: { businessId, propertyId, status: 'CONFIRMED' }, include: { rooms: { include: { assignment: { include: { room: true } } } } }, orderBy: { checkIn: 'asc' } }), tx.hotelBooking.findMany({ where: { businessId, propertyId, status: 'CHECKED_IN' }, include: { rooms: { include: { assignment: { include: { room: true } } } }, folio: true }, orderBy: { checkOut: 'asc' } }), tx.hotelBooking.findMany({ where: { businessId, propertyId, status: 'CHECKED_IN', checkOut: { lte: endOfToday } }, include: { rooms: { include: { assignment: { include: { room: true } } } }, folio: true }, orderBy: { checkOut: 'asc' } }), tx.hotelRoom.findMany({ where: { propertyId }, include: { roomType: { select: { name: true } }, assignments: { where: { status: 'ACTIVE' } } }, orderBy: { number: 'asc' } }), tx.hotelHousekeepingTask.findMany({ where: { businessId, propertyId, status: { in: ['TODO', 'IN_PROGRESS'] } }, include: { room: true }, orderBy: [{ priority: 'desc' }, { createdAt: 'asc' }] }), tx.hotelBooking.findMany({ where: { businessId, propertyId, createdAt: { gte: startOfToday } }, include: { rooms: { include: { assignment: { include: { room: true } } } } }, orderBy: { createdAt: 'desc' } }), tx.hotelFolio.findMany({ where: { businessId, propertyId, status: { in: ['OPEN', 'SETTLED'] } } }), tx.hotelFolioPayment.findMany({ where: { businessId, folio: { propertyId }, createdAt: { gte: startOfWeek } }, select: { amount: true, method: true, createdAt: true } }), tx.hotelBooking.findMany({ where: { businessId, propertyId }, include: { rooms: { include: { assignment: { include: { room: { include: { roomType: true } } } } } } }, orderBy: { createdAt: 'desc' }, take: 10 }), tx.hotelBookingHistory.findMany({ where: { businessId, booking: { propertyId } }, include: { booking: { select: { bookingNumber: true, guestName: true, rooms: { include: { assignment: { include: { room: true } } } } } } }, orderBy: { createdAt: 'desc' }, take: 25 }), tx.hotelRoomMaintenanceTicket.findMany({ where: { propertyId, status: { in: ['OPEN', 'IN_PROGRESS'] } }, orderBy: { createdAt: 'desc' } }), tx.hotelBooking.findMany({ where: { businessId, propertyId, checkIn: { gte: startOfToday, lte: endOfToday }, status: { in: ['CONFIRMED', 'CHECKED_IN'] } }, select: { id: true, bookingNumber: true, guestName: true, status: true, checkIn: true } }), tx.hotelBooking.findMany({ where: { businessId, propertyId, checkOut: { gte: startOfToday, lte: endOfToday }, status: { in: ['CHECKED_IN', 'CHECKED_OUT'] } }, select: { id: true, bookingNumber: true, guestName: true, status: true, checkOut: true } })]); const totalRooms = rooms.length; const occupiedRooms = rooms.filter(r => r.assignments?.some(a => a.status === 'ACTIVE')).length; const maintenanceRooms = rooms.filter(r => r.status === 'OUT_OF_ORDER' || r.housekeepingStatus === 'OUT_OF_SERVICE').length; const cleaningRooms = rooms.filter(r => r.housekeepingStatus === 'DIRTY' || tasks.some(t => t.roomId === r.id)).length; const vacantRooms = rooms.filter(r => r.status === 'ACTIVE' && r.housekeepingStatus === 'CLEAN' && !r.assignments?.some(a => a.status === 'ACTIVE')).length; const occupancyPct = totalRooms > 0 ? Number(((occupiedRooms / totalRooms) * 100).toFixed(1)) : 0; const todayCheckInsCount = allTodayArrivalsBookings.length > 0 ? allTodayArrivalsBookings.length : arrivals.filter(b => b.checkIn.toISOString().slice(0, 10) === todayStr).length; const todayCheckOutsCount = allTodayDeparturesBookings.length > 0 ? allTodayDeparturesBookings.length : departures.length; const pendingCheckInsCount = arrivals.filter(b => b.checkIn <= endOfToday).length; const pendingCheckOutsCount = departures.length; const walkInGuestsCount = todayBookingsList.filter(b => b.channel === 'WALK_IN').length; const bookingsWithBalance = [...inHouse, ...arrivals].filter(b => Number(b.balanceAmount || 0) > 0.01); const pendingFolioBalances = foliList.reduce((s, f) => s + Math.max(0, Number(f.balance || 0)), 0); const pendingBookingsBalances = bookingsWithBalance.reduce((s, b) => s + Number(b.balanceAmount || 0), 0); const pendingPaymentsSum = pendingFolioBalances > 0 ? pendingFolioBalances : pendingBookingsBalances; const pendingPaymentsCount = bookingsWithBalance.length; const roomChangeTickets = maintenanceTickets.filter(t => (t.issueDescription || '').toLowerCase().includes('change') || (t.issueDescription || '').toLowerCase().includes('swap') || (t.issueDescription || '').toLowerCase().includes('transfer')); const roomChangeBookings = inHouse.filter(b => (b.specialRequests || '').toLowerCase().includes('room change') || (b.specialRequests || '').toLowerCase().includes('change room')); const roomChangeRequestsCount = roomChangeTickets.length + roomChangeBookings.length; const guestRequestsList = tasks.filter(t => t.taskType !== 'CHECKOUT_CLEAN'); const inHouseRequests = inHouse.filter(b => b.specialRequests && b.specialRequests.trim().length > 0); const guestRequestsCount = guestRequestsList.length + inHouseRequests.length; const notifications = []; if (pendingCheckOutsCount > 0) {
        notifications.push({ id: 'notif-departures', type: 'CHECKOUT_DUE', severity: 'high', title: 'Pending Check-Outs Due Today', message: `${pendingCheckOutsCount} guest(s) are scheduled to depart today and await key return & bill settlement.`, time: 'Today', actionTab: 'check-out', actionLabel: 'Settle Folios' });
    } if (pendingCheckInsCount > 0) {
        notifications.push({ id: 'notif-arrivals', type: 'ARRIVAL_PENDING', severity: 'medium', title: 'Pending Arrivals Scheduled', message: `${pendingCheckInsCount} reservation(s) arriving today have not yet completed front desk check-in.`, time: 'Today', actionTab: 'check-in', actionLabel: 'Process Check-in' });
    } const unassignedArrivals = arrivals.filter(b => !b.rooms?.some(r => r.assignment?.roomId)); if (unassignedArrivals.length > 0) {
        notifications.push({ id: 'notif-unassigned', type: 'ASSIGNMENT_NEEDED', severity: 'high', title: 'Unassigned Room Allocations', message: `${unassignedArrivals.length} arriving booking(s) require physical room assignments.`, time: 'Action Required', actionTab: 'allocation', actionLabel: 'Assign Rooms' });
    } if (cleaningRooms > 0) {
        notifications.push({ id: 'notif-cleaning', type: 'HOUSEKEEPING', severity: 'medium', title: 'Rooms Awaiting Turnover', message: `${cleaningRooms} room(s) require housekeeping attention or cleaning before next check-in.`, time: 'Housekeeping', actionTab: 'allocation', actionLabel: 'View Rooms' });
    } if (pendingPaymentsCount > 0) {
        notifications.push({ id: 'notif-payments', type: 'PAYMENT', severity: 'medium', title: 'Outstanding Guest Balances', message: `₹${Math.round(pendingPaymentsSum).toLocaleString('en-IN')} pending collection across ${pendingPaymentsCount} active guest booking(s).`, time: 'Billing', actionTab: 'check-out', actionLabel: 'Review Balances' });
    } if (roomChangeRequestsCount > 0) {
        notifications.push({ id: 'notif-room-changes', type: 'ROOM_CHANGE', severity: 'medium', title: 'Active Room Change Requests', message: `${roomChangeRequestsCount} guest room transfer request(s) are currently logged.`, time: 'Front Desk', actionTab: 'allocation', actionLabel: 'Review Requests' });
    } const todayPayments = weekPayments.filter(p => p.createdAt >= startOfToday); const todayPaymentsSum = todayPayments.reduce((s, p) => s + Number(p.amount || 0), 0); const todayAdvanceBookings = todayBookingsList.reduce((s, b) => s + Number(b.paidAmount || 0), 0); const todayRevenue = todayPaymentsSum > 0 ? todayPaymentsSum : todayAdvanceBookings; const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']; let maxRevenue = 0; const revenueDays = dayNames.map((day, idx) => { const d = new Date(startOfWeek); d.setDate(d.getDate() + idx); const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate()); const dayEnd = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999); const dayPayments = weekPayments.filter(p => p.createdAt >= dayStart && p.createdAt <= dayEnd); const rev = dayPayments.reduce((s, p) => s + Number(p.amount || 0), 0); if (rev > maxRevenue)
        maxRevenue = rev; return { day, revenue: rev, label: `₹${rev.toLocaleString('en-IN')}`, heightPct: 0, isPeak: false }; }); revenueDays.forEach(item => { item.heightPct = maxRevenue > 0 ? Math.max(6, Math.round((item.revenue / maxRevenue) * 90)) : 6; item.isPeak = maxRevenue > 0 && item.revenue === maxRevenue; }); const activities = []; histories.forEach(h => { const action = h.toStatus === 'CHECKED_IN' ? 'Guest checked in' : h.toStatus === 'CHECKED_OUT' ? 'Guest checked out' : `Booking ${h.toStatus.toLowerCase()}`; activities.push({ id: `hist-${h.id}`, title: action, desc: `Booking #${h.booking?.bookingNumber || ''} · ${h.booking?.guestName || 'Guest'} ${h.reason ? `(${h.reason})` : ''}`, time: new Date(h.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), createdAt: h.createdAt, type: h.toStatus === 'CHECKED_IN' ? 'checkin' : 'booking' }); }); todayBookingsList.forEach(b => { activities.push({ id: `book-${b.id}`, title: 'New booking received', desc: `Booking #${b.bookingNumber} · ${b.guestName}`, time: new Date(b.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), createdAt: b.createdAt, type: 'booking' }); }); todayPayments.forEach(p => { activities.push({ id: `pay-${p.createdAt.getTime()}`, title: 'Payment received', desc: `₹${Number(p.amount).toLocaleString('en-IN')} · ${p.method}`, time: new Date(p.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), createdAt: p.createdAt, type: 'payment' }); }); activities.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()); const recentActivities = activities.slice(0, 5).map(({ id, title, desc, time, type }) => ({ id, title, desc, time, type })); const stats = { totalRooms, occupiedRooms, availableRooms: vacantRooms, vacantRooms, cleaningRooms, maintenanceRooms, todayCheckIns: todayCheckInsCount, todayCheckOuts: todayCheckOutsCount, inHouseGuests: inHouse.length, todayBookings: todayBookingsList.length, pendingCheckIns: pendingCheckInsCount, pendingCheckOuts: pendingCheckOutsCount, walkInGuests: walkInGuestsCount, pendingPayments: pendingPaymentsCount, pendingPaymentsAmount: pendingPaymentsSum, roomChangeRequests: roomChangeRequestsCount, guestRequests: guestRequestsCount, receptionNotificationsCount: notifications.length, todayRevenue, occupancyPct, revPar: totalRooms > 0 ? Math.round(todayRevenue / totalRooms) : 0, adr: occupiedRooms > 0 ? Math.round(todayRevenue / occupiedRooms) : 0, vipGuestsCount: 0, activeBookingsCount: arrivals.length + inHouse.length }; return { property, arrivals, inHouse, departures, rooms, tasks, maintenanceTickets, roomChangeTickets, stats, notifications, revenueDays, recentActivities, recentBookings: recentBookingsList, bookingHistories: histories }; }); }
    assignRooms(businessId, actorId, key, bookingId, dto) { return this.mutate(businessId, actorId, key, 'hotel.rooms.assigned', { bookingId, dto }, async (tx) => { const booking = await tx.hotelBooking.findFirst({ where: { id: bookingId, businessId, status: { in: ['CONFIRMED', 'CHECKED_IN'] } }, include: { rooms: true } }); if (!booking)
        this.invalid('Only confirmed or checked-in bookings can receive rooms'); if (dto.assignments.length !== booking.rooms.length || new Set(dto.assignments.map(a => a.bookingRoomId)).size !== booking.rooms.length)
        this.invalid('Every booked room must have exactly one physical room assignment'); for (const input of dto.assignments) {
        const booked = booking.rooms.find(r => r.id === input.bookingRoomId);
        if (!booked)
            this.invalid('Booking room does not belong to this booking');
        const room = await tx.hotelRoom.findFirst({ where: { id: input.roomId, propertyId: booking.propertyId, status: 'ACTIVE' } });
        if (!room)
            this.invalid('Assigned room not found or not active');
        const overlap = await tx.hotelRoomAssignment.findFirst({ where: { roomId: room.id, status: 'ACTIVE', bookingId: { not: bookingId }, checkIn: { lt: booking.checkOut }, checkOut: { gt: booking.checkIn } } });
        if (overlap)
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, `Room ${room.number} is already assigned for these dates`, common_1.HttpStatus.CONFLICT);
        const existingAssignment = await tx.hotelRoomAssignment.findFirst({ where: { bookingRoomId: booked.id, status: 'ACTIVE' } });
        if (existingAssignment && existingAssignment.roomId !== room.id) {
            await tx.hotelRoomAssignment.update({ where: { id: existingAssignment.id }, data: { status: 'RELEASED', releasedAt: new Date() } });
            await tx.hotelRoom.update({ where: { id: existingAssignment.roomId }, data: { housekeepingStatus: 'DIRTY' } });
            await tx.hotelBookingHistory.create({ data: { id: (0, uuid_1.v7)(), businessId, bookingId, actorId, fromStatus: booking.status, toStatus: booking.status, reason: dto.reason || `Room changed to Room ${room.number}` } });
        }
        else if (!existingAssignment) {
            await tx.hotelBookingHistory.create({ data: { id: (0, uuid_1.v7)(), businessId, bookingId, actorId, fromStatus: booking.status, toStatus: booking.status, reason: dto.reason || `Room allocated: Room ${room.number}` } });
        }
        await tx.hotelRoomAssignment.upsert({ where: { bookingRoomId: booked.id }, create: { id: (0, uuid_1.v7)(), businessId, propertyId: booking.propertyId, bookingId, bookingRoomId: booked.id, roomId: room.id, checkIn: booking.checkIn, checkOut: booking.checkOut, assignedBy: actorId }, update: { roomId: room.id, checkIn: booking.checkIn, checkOut: booking.checkOut, status: 'ACTIVE', assignedBy: actorId, assignedAt: new Date(), releasedAt: null } });
    } return tx.hotelBooking.findUnique({ where: { id: bookingId }, include: { rooms: { include: { assignment: { include: { room: true } } } } } }); }); }
    checkIn(businessId, actorId, key, bookingId, dto) { return this.mutate(businessId, actorId, key, 'hotel.stay.checked_in', { bookingId, dto }, async (tx) => { const booking = await tx.hotelBooking.findFirst({ where: { id: bookingId, businessId, status: 'CONFIRMED' }, include: { rooms: { include: { assignment: true } } } }); if (!booking)
        this.invalid('Only confirmed bookings can check in'); if (!dto.identityVerified)
        this.invalid('Guest identity must be verified'); if (booking.rooms.some(r => !r.assignment || r.assignment.status !== 'ACTIVE'))
        this.invalid('Assign every physical room before check-in'); const stay = await tx.hotelStay.create({ data: { id: (0, uuid_1.v7)(), businessId, propertyId: booking.propertyId, bookingId, checkedInBy: actorId, identityVerified: true, ...(dto.guestNotes ? { guestNotes: dto.guestNotes } : {}) } }); const folioId = (0, uuid_1.v7)(); await tx.hotelFolio.create({ data: { id: folioId, businessId, propertyId: booking.propertyId, bookingId, folioNumber: `FOL-${booking.bookingNumber.slice(-10)}`, chargeTotal: booking.grandTotal, paymentTotal: booking.paidAmount, balance: booking.grandTotal.minus(booking.paidAmount) } }); await tx.hotelFolioCharge.create({ data: { id: (0, uuid_1.v7)(), businessId, folioId, type: 'ACCOMMODATION', description: `Accommodation ${booking.bookingNumber}`, quantity: 1, unitPrice: booking.grandTotal.minus(booking.taxTotal), taxableValue: booking.grandTotal.minus(booking.taxTotal), taxAmount: booking.taxTotal, total: booking.grandTotal, sourceType: 'BOOKING', sourceId: booking.id, postedBy: actorId } }); if (booking.paidAmount.gt(0))
        await tx.hotelFolioPayment.create({ data: { id: (0, uuid_1.v7)(), businessId, folioId, method: 'CARD', amount: booking.paidAmount, reference: 'Online advance', receivedBy: actorId } }); await tx.hotelBooking.update({ where: { id: bookingId }, data: { status: 'CHECKED_IN', version: { increment: 1 } } }); await tx.hotelBookingHistory.create({ data: { id: (0, uuid_1.v7)(), businessId, bookingId, actorId, fromStatus: 'CONFIRMED', toStatus: 'CHECKED_IN', reason: 'Front desk check-in' } }); return { stay, folio: await this.folioTx(tx, businessId, bookingId) }; }); }
    folio(businessId, bookingId) { return this.tenants.forTenant(businessId, tx => this.folioTx(tx, businessId, bookingId)); }
    addCharge(businessId, actorId, key, bookingId, dto) { return this.mutate(businessId, actorId, key, 'hotel.folio.charge_added', { bookingId, dto }, async (tx) => { const folio = await this.openFolio(tx, businessId, bookingId); const quantity = new client_1.Prisma.Decimal(dto.quantity), unit = new client_1.Prisma.Decimal(dto.unitPrice), taxable = quantity.mul(unit).toDecimalPlaces(2), tax = new client_1.Prisma.Decimal(dto.taxAmount ?? 0), total = taxable.add(tax); await tx.hotelFolioCharge.create({ data: { id: (0, uuid_1.v7)(), businessId, folioId: folio.id, type: dto.type, description: dto.description, quantity, unitPrice: unit, taxableValue: taxable, taxAmount: tax, total, postedBy: actorId } }); await tx.hotelFolio.update({ where: { id: folio.id }, data: { chargeTotal: { increment: total }, balance: { increment: total } } }); return this.folioTx(tx, businessId, bookingId); }); }
    addPayment(businessId, actorId, key, bookingId, dto) { return this.mutate(businessId, actorId, key, 'hotel.folio.payment_added', { bookingId, dto }, async (tx) => { const folio = await this.openFolio(tx, businessId, bookingId), amount = new client_1.Prisma.Decimal(dto.amount); if (amount.gt(folio.balance))
        this.invalid('Payment cannot exceed the folio balance'); await tx.hotelFolioPayment.create({ data: { id: (0, uuid_1.v7)(), businessId, folioId: folio.id, method: dto.method, amount, receivedBy: actorId, ...(dto.reference ? { reference: dto.reference } : {}) } }); await tx.hotelFolio.update({ where: { id: folio.id }, data: { paymentTotal: { increment: amount }, balance: { decrement: amount }, ...(amount.equals(folio.balance) ? { status: 'SETTLED' } : {}) } }); return this.folioTx(tx, businessId, bookingId); }); }
    checkOut(businessId, actorId, key, bookingId) { return this.mutate(businessId, actorId, key, 'hotel.stay.checked_out', { bookingId }, async (tx) => { const booking = await tx.hotelBooking.findFirst({ where: { id: bookingId, businessId, status: 'CHECKED_IN' }, include: { folio: true, roomAssignments: { where: { status: 'ACTIVE' }, include: { room: true } }, stay: true } }); if (!booking?.folio || !booking.stay)
        this.invalid('Active checked-in stay not found'); if (booking.folio.balance.abs().gt(0.009))
        throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.PAYMENT_REQUIRED, 'Settle the folio before checkout', common_1.HttpStatus.CONFLICT, { balance: booking.folio.balance.toFixed(2) }); for (const assignment of booking.roomAssignments) {
        await tx.hotelRoomAssignment.update({ where: { id: assignment.id }, data: { status: 'RELEASED', releasedAt: new Date() } });
        await tx.hotelRoom.update({ where: { id: assignment.roomId }, data: { housekeepingStatus: 'DIRTY' } });
        await tx.hotelHousekeepingTask.create({ data: { id: (0, uuid_1.v7)(), businessId, propertyId: booking.propertyId, roomId: assignment.roomId, bookingId, priority: 'HIGH', taskType: 'CHECKOUT_CLEAN' } });
    } await tx.hotelStay.update({ where: { bookingId }, data: { checkedOutBy: actorId, checkedOutAt: new Date() } }); await tx.hotelFolio.update({ where: { id: booking.folio.id }, data: { status: 'CLOSED', closedAt: new Date() } }); await tx.hotelBooking.update({ where: { id: bookingId }, data: { status: 'CHECKED_OUT', version: { increment: 1 } } }); await tx.hotelBookingHistory.create({ data: { id: (0, uuid_1.v7)(), businessId, bookingId, actorId, fromStatus: 'CHECKED_IN', toStatus: 'CHECKED_OUT', reason: 'Front desk checkout' } }); return { checkedOut: true, housekeepingTasks: booking.roomAssignments.length }; }); }
    listFolios(businessId, propertyId) {
        return this.tenants.forTenant(businessId, async (tx) => {
            const folioInclude = {
                booking: {
                    select: {
                        id: true,
                        bookingNumber: true,
                        guestName: true,
                        guestPhone: true,
                        status: true,
                        checkIn: true,
                        checkOut: true,
                        grandTotal: true,
                        paidAmount: true,
                        balanceAmount: true,
                        channel: true,
                        rooms: {
                            include: {
                                assignment: {
                                    include: {
                                        room: {
                                            select: {
                                                number: true,
                                                floor: true,
                                                roomType: { select: { name: true } },
                                            },
                                        },
                                    },
                                },
                            },
                        },
                    },
                },
                charges: { orderBy: { createdAt: 'desc' } },
                payments: { orderBy: { createdAt: 'desc' } },
            };
            let list = await tx.hotelFolio.findMany({
                where: { businessId, propertyId },
                include: folioInclude,
                orderBy: { createdAt: 'desc' },
            });
            if (list.length === 0) {
                list = await tx.hotelFolio.findMany({
                    where: { propertyId },
                    include: folioInclude,
                    orderBy: { createdAt: 'desc' },
                });
            }
            return list;
        });
    }
    tasks(businessId, propertyId) { return this.tenants.forTenant(businessId, async (tx) => { let list = await tx.hotelHousekeepingTask.findMany({ where: { businessId, propertyId }, include: { room: { include: { roomType: true } } }, orderBy: [{ status: 'asc' }, { priority: 'desc' }, { createdAt: 'asc' }] }); if (list.length === 0) {
        list = await tx.hotelHousekeepingTask.findMany({ where: { propertyId }, include: { room: { include: { roomType: true } } }, orderBy: [{ status: 'asc' }, { priority: 'desc' }, { createdAt: 'asc' }] });
    } return list; }); }
    createTask(businessId, actorId, dto) { return this.tenants.forTenant(businessId, async (tx) => { const room = await tx.hotelRoom.findFirst({ where: { id: dto.roomId, propertyId: dto.propertyId } }); if (!room)
        this.notFound('Room'); const task = await tx.hotelHousekeepingTask.create({ data: { id: (0, uuid_1.v7)(), businessId, propertyId: dto.propertyId, roomId: dto.roomId, bookingId: dto.bookingId || null, priority: dto.priority || 'NORMAL', taskType: dto.taskType || 'DAILY_CLEAN', notes: dto.notes || null, assignedTo: dto.assignedTo || actorId, status: 'TODO' }, include: { room: { include: { roomType: true } } } }); await tx.hotelRoom.update({ where: { id: dto.roomId }, data: { housekeepingStatus: 'DIRTY' } }); return task; }); }
    updateTask(businessId, actorId, key, id, dto) { return this.mutate(businessId, actorId, key, 'hotel.housekeeping.updated', { id, dto }, async (tx) => { let task = await tx.hotelHousekeepingTask.findFirst({ where: { id, businessId } }); if (!task) {
        task = await tx.hotelHousekeepingTask.findFirst({ where: { id } });
    } if (!task)
        this.notFound('Housekeeping task'); const allowed = { TODO: ['IN_PROGRESS', 'DONE', 'CANCELLED'], IN_PROGRESS: ['DONE', 'TODO', 'CANCELLED'], DONE: ['TODO', 'IN_PROGRESS'] }; if (!allowed[task.status]?.includes(dto.status))
        this.invalid(`Cannot change ${task.status} to ${dto.status}`); const updated = await tx.hotelHousekeepingTask.update({ where: { id }, data: { status: dto.status, assignedTo: dto.status === 'IN_PROGRESS' ? actorId : task.assignedTo, ...(dto.priority ? { priority: dto.priority } : {}), ...(dto.notes !== undefined ? { notes: dto.notes } : {}), ...(dto.status === 'IN_PROGRESS' ? { startedAt: new Date() } : {}), ...(dto.status === 'DONE' ? { completedAt: new Date() } : {}) } }); if (dto.status === 'DONE')
        await tx.hotelRoom.update({ where: { id: task.roomId }, data: { housekeepingStatus: 'CLEAN' } }); return updated; }); }
    folioTx(tx, businessId, bookingId) { return tx.hotelFolio.findFirst({ where: { businessId, bookingId }, include: { charges: { orderBy: { createdAt: 'asc' } }, payments: { orderBy: { createdAt: 'asc' } }, booking: { select: { bookingNumber: true, guestName: true, status: true } }, property: { select: { name: true, gstin: true } } } }); }
    async openFolio(tx, businessId, bookingId) { const folio = await tx.hotelFolio.findFirst({ where: { businessId, bookingId, status: { in: ['OPEN', 'SETTLED'] } } }); if (!folio)
        this.invalid('Open folio not found'); return folio; }
    mutate(businessId, actorId, key, eventType, payload, work) { if (!key)
        throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.IDEMPOTENCY_KEY_REQUIRED, 'Idempotency-Key is required', common_1.HttpStatus.BAD_REQUEST); const hash = (0, node_crypto_1.createHash)('sha256').update(JSON.stringify({ eventType, payload })).digest('hex'); return this.tenants.forTenant(businessId, async (tx) => { const replay = await tx.idempotencyKey.findUnique({ where: { businessId_key: { businessId, key } } }); if (replay) {
        if (replay.requestHash !== hash)
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.IDEMPOTENCY_KEY_CONFLICT, 'Idempotency-Key conflict', common_1.HttpStatus.CONFLICT);
        return replay.responseBody;
    } const result = await work(tx), json = JSON.parse(JSON.stringify(result)); await tx.outboxEvent.create({ data: { id: (0, uuid_1.v7)(), businessId, eventType, aggregateId: result?.id ?? businessId, payload: { actorId } } }); await tx.idempotencyKey.create({ data: { id: (0, uuid_1.v7)(), businessId, key, requestHash: hash, statusCode: 200, responseBody: json, expiresAt: new Date(Date.now() + 86400000) } }); return result; }); }
    invalid(message) { throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, message, common_1.HttpStatus.CONFLICT); }
    notFound(name) { throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, `${name} not found`, common_1.HttpStatus.NOT_FOUND); }
};
exports.HotelOperationsService = HotelOperationsService;
exports.HotelOperationsService = HotelOperationsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [tenant_prisma_service_1.TenantPrismaService])
], HotelOperationsService);
//# sourceMappingURL=hotel-operations.service.js.map