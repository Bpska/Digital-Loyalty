import type { KitchenTicketStatus } from '@prisma/client';
export declare function canTransitionKitchenTicket(from: KitchenTicketStatus, to: KitchenTicketStatus): boolean;
export declare function recipeRequirement(saleQuantity: string, recipeQuantity: string, wastagePct: string, yieldQuantity: string): string;
