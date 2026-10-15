import type { KitchenTicketStatus } from '@prisma/client';
const transitions: Readonly<Record<KitchenTicketStatus, readonly KitchenTicketStatus[]>> = {
  NEW: ['ACCEPTED','CANCELLED'], ACCEPTED: ['PREPARING','CANCELLED'], PREPARING: ['READY','CANCELLED'], READY: ['SERVED'], SERVED: [], CANCELLED: [],
};
export function canTransitionKitchenTicket(from: KitchenTicketStatus, to: KitchenTicketStatus): boolean { return transitions[from].includes(to); }
export function recipeRequirement(saleQuantity: string, recipeQuantity: string, wastagePct: string, yieldQuantity: string): string {
  const sale = Number(saleQuantity); const ingredient = Number(recipeQuantity); const wastage = Number(wastagePct); const yieldQty = Number(yieldQuantity);
  if (![sale,ingredient,wastage,yieldQty].every(Number.isFinite) || sale <= 0 || ingredient <= 0 || wastage < 0 || yieldQty <= 0) throw new Error('Invalid recipe quantity');
  return ((sale / yieldQty) * ingredient * (1 + wastage / 100)).toFixed(4);
}
