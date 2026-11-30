export declare class DiningTableQuery {
    businessId: string;
    branchId?: string;
    tableId?: string;
    table?: string;
}
declare class DiningLine {
    variantId: string;
    quantity: number;
    note?: string;
}
export declare class SubmitDiningOrder {
    businessId: string;
    branchId: string;
    tableId?: string;
    table?: string;
    customerName?: string;
    customerPhone?: string;
    notes?: string;
    couponCode?: string;
    items: DiningLine[];
}
export {};
