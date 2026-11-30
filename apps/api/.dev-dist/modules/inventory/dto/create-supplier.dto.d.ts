export declare class CreateSupplierDto {
    name: string;
    code?: string;
    gstin?: string;
    stateCode?: string;
    drugLicenceNo?: string;
    contactName?: string;
    phone?: string;
    email?: string;
    address?: Record<string, any>;
    paymentTermsDays?: number;
    category?: string;
    isActive?: boolean;
}
