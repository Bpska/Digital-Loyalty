import { StockMovementType } from '@prisma/client';
export declare class StockAdjustmentDto {
    locationId?: string;
    variantId: string;
    batchId?: string;
    qtyDelta: string;
    movementType?: StockMovementType;
    reason?: string;
}
