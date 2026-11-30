import { TaxRegistration } from '@prisma/client';
export declare class ProvisionRetailDto {
    branchId: string;
    stateCode: string;
    registration: TaxRegistration;
    gstin?: string;
    terminalName?: string;
    invoicePrefix?: string;
}
