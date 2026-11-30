export declare class GoodsReceiptItemDto {
    variantId: string;
    purchaseOrderLineId?: string;
    unitId?: string;
    receivedQty: string;
    freeQty?: string;
    unitCost?: string;
    mrp?: string;
    batchNo?: string;
    expiryDate?: string;
}
export declare class CreateGoodsReceiptDto {
    supplierId: string;
    purchaseOrderId?: string;
    branchId?: string;
    locationId: string;
    grnNo?: string;
    supplierDocumentNo?: string;
    receivedAt?: string;
    lines: GoodsReceiptItemDto[];
}
