export declare class UpdateProductSwitchDto {
    enabled: boolean;
    headline?: string;
    cons?: string[];
    pros?: string[];
    alternativeProductIds?: string[];
}
export declare class BulkSwitchTemplateDto {
    productIds: string[];
    headline: string;
    cons: string[];
    pros: string[];
}
export declare class RejectSwitchDto {
    reason?: string;
}
export declare class ToggleSwitchAutoApproveDto {
    enabled: boolean;
}
export declare class SwitchCategoryQueryDto {
    page?: number;
    pageSize?: number;
}
