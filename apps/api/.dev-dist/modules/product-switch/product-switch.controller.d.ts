import type { AuthPrincipal, ContextualRequest } from '../../common/http/request-context';
import { BulkSwitchTemplateDto, RejectSwitchDto, SwitchCategoryQueryDto, ToggleSwitchAutoApproveDto, UpdateProductSwitchDto } from './product-switch.dto';
import { ProductSwitchService } from './product-switch.service';
export declare class PublicProductSwitchController {
    private readonly service;
    constructor(service: ProductSwitchService);
    getProductSwitch(id: string): Promise<any>;
}
export declare class PublicCategorySwitchController {
    private readonly service;
    constructor(service: ProductSwitchService);
    getCategorySwitchItems(categoryId: string, query: SwitchCategoryQueryDto): Promise<{
        items: {
            id: string;
            businessId: string;
            businessName: string;
            categoryId: string | null;
            categoryName: string;
            name: string;
            thumbUrl: string;
            price: number;
            mrp: number;
            unit: any;
            switchHeadline: string;
        }[];
        page: number;
        pageSize: number;
        total: number;
        totalPages: number;
    }>;
}
export declare class BusinessAdminSwitchController {
    private readonly service;
    constructor(service: ProductSwitchService);
    private requireBusinessId;
    updateProductSwitch(p: AuthPrincipal, req: ContextualRequest, id: string, dto: UpdateProductSwitchDto): Promise<{
        productId: string;
        enabled: boolean;
        approved: boolean;
        autoApproved: boolean;
        status: string;
        switchStory: {
            headline: string | null;
            cons: string[] | null;
            pros: string[] | null;
        } | null;
        alternativeProductIds: string[];
    }>;
    bulkSwitchTemplate(p: AuthPrincipal, req: ContextualRequest, dto: BulkSwitchTemplateDto): Promise<{
        updatedCount: number;
        productIds: string[];
        switchApproved: boolean;
    }>;
}
export declare class SuperAdminSwitchController {
    private readonly service;
    constructor(service: ProductSwitchService);
    listPending(): Promise<{
        id: string;
        name: string;
        thumbUrl: string;
        price: number;
        mrp: number;
        unit: any;
        business: {
            id: string;
            name: string;
            vertical: string;
            switchAutoApprove: boolean;
        };
        categoryName: string;
        headline: string;
        cons: string[];
        pros: string[];
        submittedAt: string;
        alternatives: {
            id: string;
            name: string;
            thumbUrl: string;
            price: number;
            mrp: number;
            unit: any;
        }[];
    }[]>;
    approve(p: AuthPrincipal, req: ContextualRequest, id: string): Promise<{
        id: string;
        approved: boolean;
    }>;
    reject(p: AuthPrincipal, req: ContextualRequest, id: string, dto: RejectSwitchDto): Promise<{
        id: string;
        approved: boolean;
        reason: string;
    }>;
    toggleAutoApprove(p: AuthPrincipal, req: ContextualRequest, businessId: string, dto: ToggleSwitchAutoApproveDto): Promise<{
        id: string;
        name: string;
        switchAutoApprove: boolean;
    }>;
}
