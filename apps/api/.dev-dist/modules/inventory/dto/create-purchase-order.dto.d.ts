export declare class PurchaseOrderItemDto {
    variantId: string;
    unitId?: string;
    orderedQty: string;
    unitCost: string;
    freeQty?: string;
    taxRate?: string;
}
export declare class CreatePurchaseOrderDto {
    supplierId: string;
    branchId?: string;
    orderNo?: string;
    expectedAt?: string;
    notes?: string;
    lines: PurchaseOrderItemDto[];
}
