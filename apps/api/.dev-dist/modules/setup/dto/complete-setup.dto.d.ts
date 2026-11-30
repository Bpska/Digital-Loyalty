import { TaxRegistration } from '@prisma/client';
export declare class SetupBranchDto {
    name: string;
    phone?: string;
    addressLine1: string;
    addressLine2?: string;
    city: string;
    state: string;
    postalCode: string;
}
export declare class SetupTaxDto {
    stateCode: string;
    registration: TaxRegistration;
    gstin?: string;
}
export declare class SetupTablesDto {
    count: number;
    area?: string;
    capacity?: number;
}
export declare class CompleteSetupDto {
    branch: SetupBranchDto;
    tax: SetupTaxDto;
    tables?: SetupTablesDto;
    stations?: string[];
    invoicePrefix?: string;
}
