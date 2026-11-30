import { PaymentMethod } from '@prisma/client';
export declare class RecordSupplierPaymentDto {
    amount: string;
    method: PaymentMethod;
    reference?: string;
    billId?: string;
    notes?: string;
}
