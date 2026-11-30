export interface InventoryCounter {
    total: number;
    sold: number;
    held: number;
    blocked: number;
    outOfOrder: number;
    stopSell: boolean;
}
export declare function availableRooms(v: InventoryCounter): number;
export declare function canHold(v: InventoryCounter, quantity: number): boolean;
export declare function roomDateQuantities(request: {
    rooms: Array<{
        roomTypeId: string;
        count: number;
    }>;
}, dates: string[]): {
    roomTypeId: string;
    date: string;
    quantity: number;
}[];
