"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.earnedPoints = earnedPoints;
exports.redemptionValue = redemptionValue;
exports.canRedeem = canRedeem;
const client_1 = require("@prisma/client");
function earnedPoints(amount, rate) { return Math.max(0, Math.floor(Number(new client_1.Prisma.Decimal(amount).mul(rate)))); }
function redemptionValue(points, valuePerPoint) { if (!Number.isInteger(points) || points <= 0)
    throw new Error('Points must be a positive integer'); return new client_1.Prisma.Decimal(points).mul(valuePerPoint).toDecimalPlaces(2, client_1.Prisma.Decimal.ROUND_HALF_UP); }
function canRedeem(points, balance, minimum) { return Number.isInteger(points) && points >= minimum && points <= balance; }
//# sourceMappingURL=loyalty.rules.js.map