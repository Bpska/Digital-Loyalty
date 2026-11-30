"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DAY_MS = void 0;
exports.dateOnly = dateOnly;
exports.datesInRange = datesInRange;
exports.available = available;
exports.DAY_MS = 86_400_000;
function dateOnly(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value))
        throw new Error('Date must use YYYY-MM-DD');
    const date = new Date(`${value}T00:00:00.000Z`);
    if (Number.isNaN(date.valueOf()) || date.toISOString().slice(0, 10) !== value)
        throw new Error('Invalid calendar date');
    return date;
}
function datesInRange(from, to, weekdays, maxDays = 400) {
    const start = dateOnly(from);
    const end = dateOnly(to);
    const span = Math.floor((end.valueOf() - start.valueOf()) / exports.DAY_MS) + 1;
    if (span < 1 || span > maxDays)
        throw new Error(`Date range must contain 1-${maxDays} days`);
    const allowed = weekdays?.length ? new Set(weekdays) : null;
    return Array.from({ length: span }, (_, index) => new Date(start.valueOf() + index * exports.DAY_MS)).filter((date) => !allowed || allowed.has(date.getUTCDay() === 0 ? 7 : date.getUTCDay()));
}
function available(total, sold, held, blocked, outOfOrder) { return total - sold - held - blocked - outOfOrder; }
//# sourceMappingURL=hotel-ari.rules.js.map