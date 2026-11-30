"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateOccupancy = validateOccupancy;
exports.canPublishProperty = canPublishProperty;
function validateOccupancy(maxAdults, maxChildren, maxOccupancy, baseOccupancy) {
    return maxAdults >= 1 && maxChildren >= 0 && baseOccupancy >= 1 && baseOccupancy <= maxOccupancy && maxOccupancy <= maxAdults + maxChildren;
}
function canPublishProperty(input) {
    return input.roomTypes > 0 && input.ratePlans > 0 && input.activePolicy && input.address;
}
//# sourceMappingURL=hotel-rules.js.map