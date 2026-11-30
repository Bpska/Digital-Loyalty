"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.availableRooms = availableRooms;
exports.canHold = canHold;
exports.roomDateQuantities = roomDateQuantities;
function availableRooms(v) { return v.total - v.sold - v.held - v.blocked - v.outOfOrder; }
function canHold(v, quantity) { return quantity > 0 && !v.stopSell && availableRooms(v) >= quantity; }
function roomDateQuantities(request, dates) { const result = new Map(); for (const room of request.rooms)
    for (const date of dates) {
        const key = `${room.roomTypeId}:${date}`;
        const prior = result.get(key);
        result.set(key, { roomTypeId: room.roomTypeId, date, quantity: (prior?.quantity ?? 0) + room.count });
    } return [...result.values()]; }
//# sourceMappingURL=hotel-booking.rules.js.map