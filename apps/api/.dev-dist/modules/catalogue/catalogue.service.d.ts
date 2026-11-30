import type { CategoryDto } from './dto/category.dto';
import { ItemKind, Prisma } from '@prisma/client';
import { TenantPrismaService } from '../../database/tenant-prisma.service';
import type { CreateItemDto } from './dto/create-item.dto';
import type { ProvisionRetailDto } from './dto/provision-retail.dto';
import type { StockAdjustmentDto } from './dto/stock-adjustment.dto';
import type { StockReceiveDto } from './dto/stock-receive.dto';
import type { UpdateItemDto } from './dto/update-item.dto';
export declare class CatalogueService {
    private readonly tenantDb;
    constructor(tenantDb: TenantPrismaService);
    list(businessId: string, search?: string, kind?: ItemKind, categoryId?: string, isActive?: boolean | 'all'): Promise<{
        taxRate: {
            id: string;
            name: string;
            cess: Prisma.Decimal;
            rate: Prisma.Decimal;
            isExempt: boolean;
        } | null;
        id: string;
        name: string;
        isActive: boolean;
        category: {
            id: string;
            name: string;
        } | null;
        kind: import(".prisma/client").$Enums.ItemKind;
        categoryId: string | null;
        hsnSac: string | null;
        mrp: Prisma.Decimal | null;
        priceIncludesTax: boolean;
        tracksStock: boolean;
        sellsByWeight: boolean;
        isVeg: boolean | null;
        kitchenStationId: string | null;
        requiresPrescription: boolean;
        drugSchedule: string | null;
        shortName: string | null;
        isSwitchEligible: boolean;
        switchHeadline: string | null;
        switchCons: Prisma.JsonValue;
        switchPros: Prisma.JsonValue;
        switchApproved: boolean;
        switchRejectionReason: string | null;
        switchUpdatedAt: Date | null;
        baseUnit: {
            id: string;
            name: string;
            code: string;
            decimalPlaces: number;
        };
        variants: {
            id: string;
            name: string;
            sku: string;
            barcode: string | null;
            attributes: Prisma.JsonValue;
            prices: {
                id: string;
                branchId: string | null;
                channel: import(".prisma/client").$Enums.SalesChannel | null;
                unitId: string;
                price: Prisma.Decimal;
            }[];
            balances: {
                id: string;
                locationId: string;
                batchId: string | null;
                onHand: Prisma.Decimal;
                reserved: Prisma.Decimal;
                batch: {
                    mrp: Prisma.Decimal | null;
                    batchNo: string;
                    expiryDate: Date | null;
                } | null;
            }[];
        }[];
        switchAlternatives: {
            sortOrder: number;
            alternativeProductId: string;
        }[];
    }[]>;
    setup(businessId: string): Promise<{
        units: {
            id: string;
            name: string;
            businessId: string;
            code: string;
            decimalPlaces: number;
        }[];
        taxRates: {
            id: string;
            name: string;
            businessId: string | null;
            cess: Prisma.Decimal;
            rate: Prisma.Decimal;
            effectiveFrom: Date;
            effectiveTo: Date | null;
            isExempt: boolean;
        }[];
        categories: {
            id: string;
            name: string;
            isActive: boolean;
            businessId: string;
            details: Prisma.JsonValue;
            parentId: string | null;
        }[];
        locations: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            name: string;
            isActive: boolean;
            businessId: string;
            branchId: string;
            kind: import(".prisma/client").$Enums.StockLocationKind;
            allowNegative: boolean;
            isSellable: boolean;
        }[];
        terminals: {
            id: string;
            createdAt: Date;
            name: string;
            isActive: boolean;
            businessId: string;
            branchId: string;
            defaultLocationId: string;
            invoiceSeriesPrefix: string;
            printerConfig: Prisma.JsonValue;
        }[];
        packs: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            businessId: string;
            enabled: boolean;
            pack: import(".prisma/client").$Enums.IndustryPack;
            settings: Prisma.JsonValue;
            schemaVersion: number;
        }[];
    }>;
    listCategories(businessId: string, includeInactive?: boolean): Promise<({
        _count: {
            items: number;
        };
    } & {
        id: string;
        name: string;
        isActive: boolean;
        businessId: string;
        details: Prisma.JsonValue;
        parentId: string | null;
    })[]>;
    createCategory(businessId: string, name: string, parentId?: string, extra?: CategoryDto): Promise<{
        id: string;
        name: string;
        isActive: boolean;
        businessId: string;
        details: Prisma.JsonValue;
        parentId: string | null;
    }>;
    updateCategory(businessId: string, id: string, name: string, parentId?: string | null, extra?: CategoryDto): Promise<{
        id: string;
        name: string;
        isActive: boolean;
        businessId: string;
        details: Prisma.JsonValue;
        parentId: string | null;
    }>;
    deleteCategory(businessId: string, id: string): Promise<{
        id: string;
        name: string;
        isActive: boolean;
        businessId: string;
        details: Prisma.JsonValue;
        parentId: string | null;
    }>;
    create(businessId: string, dto: CreateItemDto): Promise<{
        taxRate: {
            id: string;
            name: string;
            businessId: string | null;
            cess: Prisma.Decimal;
            rate: Prisma.Decimal;
            effectiveFrom: Date;
            effectiveTo: Date | null;
            isExempt: boolean;
        } | null;
        category: {
            id: string;
            name: string;
            isActive: boolean;
            businessId: string;
            details: Prisma.JsonValue;
            parentId: string | null;
        } | null;
        baseUnit: {
            id: string;
            name: string;
            businessId: string;
            code: string;
            decimalPlaces: number;
        };
        variants: {
            id: string;
            name: string;
            businessId: string;
            sku: string;
            barcode: string | null;
            itemId: string;
            attributes: Prisma.JsonValue;
        }[];
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        isActive: boolean;
        businessId: string;
        version: number;
        kind: import(".prisma/client").$Enums.ItemKind;
        baseUnitId: string;
        categoryId: string | null;
        taxRateId: string | null;
        hsnSac: string | null;
        mrp: Prisma.Decimal | null;
        priceIncludesTax: boolean;
        tracksStock: boolean;
        sellsByWeight: boolean;
        isVeg: boolean | null;
        kitchenStationId: string | null;
        requiresPrescription: boolean;
        drugSchedule: string | null;
        tracksBatches: boolean;
        tracksExpiry: boolean;
        shortName: string | null;
        brand: string | null;
        tracksSerial: boolean;
        mrpEnforced: boolean;
        isSwitchEligible: boolean;
        switchHeadline: string | null;
        switchCons: Prisma.JsonValue | null;
        switchPros: Prisma.JsonValue | null;
        switchApproved: boolean;
        switchRejectionReason: string | null;
        switchUpdatedBy: string | null;
        switchUpdatedAt: Date | null;
    }>;
    update(businessId: string, itemId: string, dto: UpdateItemDto): Promise<{
        taxRate: {
            id: string;
            name: string;
            businessId: string | null;
            cess: Prisma.Decimal;
            rate: Prisma.Decimal;
            effectiveFrom: Date;
            effectiveTo: Date | null;
            isExempt: boolean;
        } | null;
        category: {
            id: string;
            name: string;
            isActive: boolean;
            businessId: string;
            details: Prisma.JsonValue;
            parentId: string | null;
        } | null;
        baseUnit: {
            id: string;
            name: string;
            businessId: string;
            code: string;
            decimalPlaces: number;
        };
        variants: {
            id: string;
            name: string;
            businessId: string;
            sku: string;
            barcode: string | null;
            itemId: string;
            attributes: Prisma.JsonValue;
        }[];
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        isActive: boolean;
        businessId: string;
        version: number;
        kind: import(".prisma/client").$Enums.ItemKind;
        baseUnitId: string;
        categoryId: string | null;
        taxRateId: string | null;
        hsnSac: string | null;
        mrp: Prisma.Decimal | null;
        priceIncludesTax: boolean;
        tracksStock: boolean;
        sellsByWeight: boolean;
        isVeg: boolean | null;
        kitchenStationId: string | null;
        requiresPrescription: boolean;
        drugSchedule: string | null;
        tracksBatches: boolean;
        tracksExpiry: boolean;
        shortName: string | null;
        brand: string | null;
        tracksSerial: boolean;
        mrpEnforced: boolean;
        isSwitchEligible: boolean;
        switchHeadline: string | null;
        switchCons: Prisma.JsonValue | null;
        switchPros: Prisma.JsonValue | null;
        switchApproved: boolean;
        switchRejectionReason: string | null;
        switchUpdatedBy: string | null;
        switchUpdatedAt: Date | null;
    }>;
    private validateItemReferences;
    archive(businessId: string, itemId: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        isActive: boolean;
        businessId: string;
        version: number;
        kind: import(".prisma/client").$Enums.ItemKind;
        baseUnitId: string;
        categoryId: string | null;
        taxRateId: string | null;
        hsnSac: string | null;
        mrp: Prisma.Decimal | null;
        priceIncludesTax: boolean;
        tracksStock: boolean;
        sellsByWeight: boolean;
        isVeg: boolean | null;
        kitchenStationId: string | null;
        requiresPrescription: boolean;
        drugSchedule: string | null;
        tracksBatches: boolean;
        tracksExpiry: boolean;
        shortName: string | null;
        brand: string | null;
        tracksSerial: boolean;
        mrpEnforced: boolean;
        isSwitchEligible: boolean;
        switchHeadline: string | null;
        switchCons: Prisma.JsonValue | null;
        switchPros: Prisma.JsonValue | null;
        switchApproved: boolean;
        switchRejectionReason: string | null;
        switchUpdatedBy: string | null;
        switchUpdatedAt: Date | null;
    }>;
    duplicate(businessId: string, itemId: string): Promise<{
        taxRate: {
            id: string;
            name: string;
            businessId: string | null;
            cess: Prisma.Decimal;
            rate: Prisma.Decimal;
            effectiveFrom: Date;
            effectiveTo: Date | null;
            isExempt: boolean;
        } | null;
        category: {
            id: string;
            name: string;
            isActive: boolean;
            businessId: string;
            details: Prisma.JsonValue;
            parentId: string | null;
        } | null;
        baseUnit: {
            id: string;
            name: string;
            businessId: string;
            code: string;
            decimalPlaces: number;
        };
        variants: {
            id: string;
            name: string;
            businessId: string;
            sku: string;
            barcode: string | null;
            itemId: string;
            attributes: Prisma.JsonValue;
        }[];
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        isActive: boolean;
        businessId: string;
        version: number;
        kind: import(".prisma/client").$Enums.ItemKind;
        baseUnitId: string;
        categoryId: string | null;
        taxRateId: string | null;
        hsnSac: string | null;
        mrp: Prisma.Decimal | null;
        priceIncludesTax: boolean;
        tracksStock: boolean;
        sellsByWeight: boolean;
        isVeg: boolean | null;
        kitchenStationId: string | null;
        requiresPrescription: boolean;
        drugSchedule: string | null;
        tracksBatches: boolean;
        tracksExpiry: boolean;
        shortName: string | null;
        brand: string | null;
        tracksSerial: boolean;
        mrpEnforced: boolean;
        isSwitchEligible: boolean;
        switchHeadline: string | null;
        switchCons: Prisma.JsonValue | null;
        switchPros: Prisma.JsonValue | null;
        switchApproved: boolean;
        switchRejectionReason: string | null;
        switchUpdatedBy: string | null;
        switchUpdatedAt: Date | null;
    }>;
    adjustStock(businessId: string, userId: string, dto: StockAdjustmentDto): Promise<{
        balance: {
            id: string;
            updatedAt: Date;
            businessId: string;
            version: number;
            locationId: string;
            variantId: string;
            batchId: string | null;
            onHand: Prisma.Decimal;
            reserved: Prisma.Decimal;
            avgCost: Prisma.Decimal;
        };
        ledgerEntry: {
            id: string;
            createdAt: Date;
            businessId: string;
            locationId: string;
            variantId: string;
            batchId: string | null;
            qtyDelta: Prisma.Decimal;
            movementType: import(".prisma/client").$Enums.StockMovementType;
            unitCost: Prisma.Decimal;
            refType: string;
            refId: string;
            reversalOfId: string | null;
            actorId: string;
            balanceId: string;
        };
    }>;
    receiveStock(businessId: string, userId: string, dto: StockReceiveDto): Promise<{
        balance: {
            id: string;
            updatedAt: Date;
            businessId: string;
            version: number;
            locationId: string;
            variantId: string;
            batchId: string | null;
            onHand: Prisma.Decimal;
            reserved: Prisma.Decimal;
            avgCost: Prisma.Decimal;
        };
        ledgerEntry: {
            id: string;
            createdAt: Date;
            businessId: string;
            locationId: string;
            variantId: string;
            batchId: string | null;
            qtyDelta: Prisma.Decimal;
            movementType: import(".prisma/client").$Enums.StockMovementType;
            unitCost: Prisma.Decimal;
            refType: string;
            refId: string;
            reversalOfId: string | null;
            actorId: string;
            balanceId: string;
        };
    }>;
    listBalances(businessId: string, locationId?: string): Promise<({
        variant: {
            item: {
                id: string;
                name: string;
                kind: import(".prisma/client").$Enums.ItemKind;
                baseUnit: {
                    code: string;
                };
            };
            id: string;
            name: string;
            sku: string;
            barcode: string | null;
        };
        location: {
            id: string;
            name: string;
        };
        batch: {
            id: string;
            mrp: Prisma.Decimal | null;
            batchNo: string;
            expiryDate: Date | null;
        } | null;
    } & {
        id: string;
        updatedAt: Date;
        businessId: string;
        version: number;
        locationId: string;
        variantId: string;
        batchId: string | null;
        onHand: Prisma.Decimal;
        reserved: Prisma.Decimal;
        avgCost: Prisma.Decimal;
    })[]>;
    provisionRetail(businessId: string, dto: ProvisionRetailDto): Promise<{
        profile: {
            id: string;
            createdAt: Date;
            businessId: string;
            gstin: string | null;
            stateCode: string;
            registration: import(".prisma/client").$Enums.TaxRegistration;
            effectiveFrom: Date;
            effectiveTo: Date | null;
            eInvoiceEnabled: boolean;
            eWayBillEnabled: boolean;
            defaultPlaceOfSupply: string;
        };
        unit: {
            id: string;
            name: string;
            businessId: string;
            code: string;
            decimalPlaces: number;
        };
        location: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            name: string;
            isActive: boolean;
            businessId: string;
            branchId: string;
            kind: import(".prisma/client").$Enums.StockLocationKind;
            allowNegative: boolean;
            isSellable: boolean;
        };
        terminal: {
            id: string;
            createdAt: Date;
            name: string;
            isActive: boolean;
            businessId: string;
            branchId: string;
            defaultLocationId: string;
            invoiceSeriesPrefix: string;
            printerConfig: Prisma.JsonValue;
        };
    }>;
    /**
     * Bulk-import catalogue items from a CSV string.
     *
     * Required CSV headers: name, kind
     * Optional: sku, barcode, hsnSac, mrp, sellingPrice, taxRate, category, unit, openingStock, batchNo, expiryDate
     *
     * Returns a summary: { imported, skipped, errors[] }
     */
    bulkImportItems(businessId: string, userId: string, csvContent: string, defaultLocationId?: string): Promise<{
        imported: number;
        skipped: number;
        errors: string[];
    }>;
    /**
     * Export all active catalogue items as a CSV string for download.
     */
    exportItemsCsv(businessId: string): Promise<string>;
}
