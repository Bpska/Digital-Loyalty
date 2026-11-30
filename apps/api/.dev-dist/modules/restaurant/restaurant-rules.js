"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.canTransitionKitchenTicket = canTransitionKitchenTicket;
exports.recipeRequirement = recipeRequirement;
const transitions = {
    NEW: ['ACCEPTED', 'CANCELLED'], ACCEPTED: ['PREPARING', 'CANCELLED'], PREPARING: ['READY', 'CANCELLED'], READY: ['SERVED'], SERVED: [], CANCELLED: [],
};
function canTransitionKitchenTicket(from, to) { return transitions[from].includes(to); }
function recipeRequirement(saleQuantity, recipeQuantity, wastagePct, yieldQuantity) {
    const sale = Number(saleQuantity);
    const ingredient = Number(recipeQuantity);
    const wastage = Number(wastagePct);
    const yieldQty = Number(yieldQuantity);
    if (![sale, ingredient, wastage, yieldQty].every(Number.isFinite) || sale <= 0 || ingredient <= 0 || wastage < 0 || yieldQty <= 0)
        throw new Error('Invalid recipe quantity');
    return ((sale / yieldQty) * ingredient * (1 + wastage / 100)).toFixed(4);
}
//# sourceMappingURL=restaurant-rules.js.map