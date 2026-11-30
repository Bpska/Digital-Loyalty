"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.cancellationAmounts = cancellationAmounts;
const client_1 = require("@prisma/client");
function cancellationAmounts(input) { const paid = new client_1.Prisma.Decimal(input.paid); const hours = (input.checkIn.valueOf() - input.now.valueOf()) / 3_600_000; if (!input.policy.nonRefundable && hours >= (input.policy.freeUntilHours ?? 0))
    return { penalty: new client_1.Prisma.Decimal(0), refund: paid }; let penalty; if (input.policy.nonRefundable || input.policy.latePenalty === 'FULL_STAY')
    penalty = new client_1.Prisma.Decimal(input.grandTotal);
else if (input.policy.latePenalty === 'PERCENT')
    penalty = new client_1.Prisma.Decimal(input.grandTotal).mul(input.policy.penaltyPercent ?? 100).div(100);
else {
    const first = [...input.nightly].sort((a, b) => a.date.localeCompare(b.date))[0]?.date;
    penalty = input.nightly.filter((n) => n.date === first).reduce((sum, n) => sum.add(n.total), new client_1.Prisma.Decimal(0));
} penalty = client_1.Prisma.Decimal.min(paid, penalty).toDecimalPlaces(2); return { penalty, refund: client_1.Prisma.Decimal.max(0, paid.minus(penalty)).toDecimalPlaces(2) }; }
//# sourceMappingURL=hotel-cancellation.rules.js.map