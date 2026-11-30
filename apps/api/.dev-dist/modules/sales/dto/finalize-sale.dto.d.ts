import { PaymentMethod, SalesChannel } from '@prisma/client';
export declare class FinalizeSalesLineDto {
    variantId: string;
    unitId: string;
    batchId?: string;
    quantity: string;
    unitPrice: string;
    discount?: string;
}
export declare class FinalizePaymentDto {
    method: PaymentMethod;
    amount: string;
    reference?: string;
}
export declare class FinalizeSaleDto {
    branchId: string;
    terminalId: string;
    customerId?: string;
    channel: SalesChannel;
    placeOfSupply: string;
    lines: FinalizeSalesLineDto[];
    payments: FinalizePaymentDto[];
}
