import { PrismaService } from '../../database/prisma.service';
import { TenantPrismaService } from '../../database/tenant-prisma.service';
import { RedisCacheService } from '../../infrastructure/redis/redis-cache.service';
import type { BulkSwitchTemplateDto, UpdateProductSwitchDto } from './product-switch.dto';
export declare const SWITCH_CACHE_TTL_SECONDS = 300;
export declare const switchCacheKey: (productId: string) => string;
export declare class ProductSwitchService {
    private readonly prisma;
    private readonly tenantDb;
    private readonly cache;
    constructor(prisma: PrismaService, tenantDb: TenantPrismaService, cache: RedisCacheService);
    private extractMediaAndPrice;
    private normalizeBulletList;
    private toStringArray;
    getProductSwitch(productId: string): Promise<any>;
    getCategorySwitchItems(categoryId: string, page?: number, pageSize?: number): Promise<{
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
    updateProductSwitch(businessId: string, actorId: string, requestId: string | undefined, productId: string, dto: UpdateProductSwitchDto): Promise<{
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
    bulkSwitchTemplate(businessId: string, actorId: string, requestId: string | undefined, dto: BulkSwitchTemplateDto): Promise<{
        updatedCount: number;
        productIds: string[];
        switchApproved: boolean;
    }>;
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
    approve(actorId: string, requestId: string | undefined, productId: string): Promise<{
        id: string;
        approved: boolean;
    }>;
    reject(actorId: string, requestId: string | undefined, productId: string, reason?: string): Promise<{
        id: string;
        approved: boolean;
        reason: string;
    }>;
    toggleBusinessAutoApprove(actorId: string, requestId: string | undefined, businessId: string, enabled: boolean): Promise<{
        id: string;
        name: string;
        switchAutoApprove: boolean;
    }>;
}
