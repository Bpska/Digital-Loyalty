import { CategoryDto } from './dto/category.dto';
import { ItemKind } from '@prisma/client';
import type { AuthPrincipal } from '../../common/http/request-context';
import { CatalogueService } from './catalogue.service';
import { CreateItemDto } from './dto/create-item.dto';
import { ProvisionRetailDto } from './dto/provision-retail.dto';
import { StockAdjustmentDto } from './dto/stock-adjustment.dto';
import { StockReceiveDto } from './dto/stock-receive.dto';
import { UpdateItemDto } from './dto/update-item.dto';
import { BulkImportItemsDto } from './dto/bulk-import-items.dto';
export declare class CatalogueController {
    private readonly service;
    constructor(service: CatalogueService);
    list(p: AuthPrincipal, search?: string, kind?: ItemKind, categoryId?: string, isActive?: string): Promise<{
        taxRate: {
            id: string;
            name: string;
            cess: import("@prisma/client/runtime/library").Decimal;
            rate: import("@prisma/client/runtime/library").Decimal;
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
        mrp: import("@prisma/client/runtime/library").Decimal | null;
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
        switchCons: import("@prisma/client/runtime/library").JsonValue;
        switchPros: import("@prisma/client/runtime/library").JsonValue;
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
            attributes: import("@prisma/client/runtime/library").JsonValue;
            prices: {
                id: string;
                branchId: string | null;
                channel: import(".prisma/client").$Enums.SalesChannel | null;
                unitId: string;
                price: import("@prisma/client/runtime/library").Decimal;
            }[];
            balances: {
                id: string;
                locationId: string;
                batchId: string | null;
                onHand: import("@prisma/client/runtime/library").Decimal;
                reserved: import("@prisma/client/runtime/library").Decimal;
                batch: {
                    mrp: import("@prisma/client/runtime/library").Decimal | null;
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
    setup(p: AuthPrincipal): Promise<{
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
            cess: import("@prisma/client/runtime/library").Decimal;
            rate: import("@prisma/client/runtime/library").Decimal;
            effectiveFrom: Date;
            effectiveTo: Date | null;
            isExempt: boolean;
        }[];
        categories: {
            id: string;
            name: string;
            isActive: boolean;
            businessId: string;
            details: import("@prisma/client/runtime/library").JsonValue;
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
            printerConfig: import("@prisma/client/runtime/library").JsonValue;
        }[];
        packs: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            businessId: string;
            enabled: boolean;
            pack: import(".prisma/client").$Enums.IndustryPack;
            settings: import("@prisma/client/runtime/library").JsonValue;
            schemaVersion: number;
        }[];
    }>;
    listCategories(p: AuthPrincipal, includeInactive?: string): Promise<({
        _count: {
            items: number;
        };
    } & {
        id: string;
        name: string;
        isActive: boolean;
        businessId: string;
        details: import("@prisma/client/runtime/library").JsonValue;
        parentId: string | null;
    })[]>;
    createCategory(p: AuthPrincipal, body: CategoryDto): Promise<{
        id: string;
        name: string;
        isActive: boolean;
        businessId: string;
        details: import("@prisma/client/runtime/library").JsonValue;
        parentId: string | null;
    }>;
    updateCategory(p: AuthPrincipal, id: string, body: CategoryDto): Promise<{
        id: string;
        name: string;
        isActive: boolean;
        businessId: string;
        details: import("@prisma/client/runtime/library").JsonValue;
        parentId: string | null;
    }>;
    deleteCategory(p: AuthPrincipal, id: string): Promise<{
        id: string;
        name: string;
        isActive: boolean;
        businessId: string;
        details: import("@prisma/client/runtime/library").JsonValue;
        parentId: string | null;
    }>;
    provision(p: AuthPrincipal, dto: ProvisionRetailDto): Promise<{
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
            printerConfig: import("@prisma/client/runtime/library").JsonValue;
        };
    }>;
    create(p: AuthPrincipal, dto: CreateItemDto): Promise<{
        taxRate: {
            id: string;
            name: string;
            businessId: string | null;
            cess: import("@prisma/client/runtime/library").Decimal;
            rate: import("@prisma/client/runtime/library").Decimal;
            effectiveFrom: Date;
            effectiveTo: Date | null;
            isExempt: boolean;
        } | null;
        category: {
            id: string;
            name: string;
            isActive: boolean;
            businessId: string;
            details: import("@prisma/client/runtime/library").JsonValue;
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
            attributes: import("@prisma/client/runtime/library").JsonValue;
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
        mrp: import("@prisma/client/runtime/library").Decimal | null;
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
        switchCons: import("@prisma/client/runtime/library").JsonValue | null;
        switchPros: import("@prisma/client/runtime/library").JsonValue | null;
        switchApproved: boolean;
        switchRejectionReason: string | null;
        switchUpdatedBy: string | null;
        switchUpdatedAt: Date | null;
    }>;
    update(p: AuthPrincipal, id: string, dto: UpdateItemDto): Promise<{
        taxRate: {
            id: string;
            name: string;
            businessId: string | null;
            cess: import("@prisma/client/runtime/library").Decimal;
            rate: import("@prisma/client/runtime/library").Decimal;
            effectiveFrom: Date;
            effectiveTo: Date | null;
            isExempt: boolean;
        } | null;
        category: {
            id: string;
            name: string;
            isActive: boolean;
            businessId: string;
            details: import("@prisma/client/runtime/library").JsonValue;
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
            attributes: import("@prisma/client/runtime/library").JsonValue;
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
        mrp: import("@prisma/client/runtime/library").Decimal | null;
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
        switchCons: import("@prisma/client/runtime/library").JsonValue | null;
        switchPros: import("@prisma/client/runtime/library").JsonValue | null;
        switchApproved: boolean;
        switchRejectionReason: string | null;
        switchUpdatedBy: string | null;
        switchUpdatedAt: Date | null;
    }>;
    archive(p: AuthPrincipal, id: string): Promise<{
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
        mrp: import("@prisma/client/runtime/library").Decimal | null;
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
        switchCons: import("@prisma/client/runtime/library").JsonValue | null;
        switchPros: import("@prisma/client/runtime/library").JsonValue | null;
        switchApproved: boolean;
        switchRejectionReason: string | null;
        switchUpdatedBy: string | null;
        switchUpdatedAt: Date | null;
    }>;
    duplicate(p: AuthPrincipal, id: string): Promise<{
        taxRate: {
            id: string;
            name: string;
            businessId: string | null;
            cess: import("@prisma/client/runtime/library").Decimal;
            rate: import("@prisma/client/runtime/library").Decimal;
            effectiveFrom: Date;
            effectiveTo: Date | null;
            isExempt: boolean;
        } | null;
        category: {
            id: string;
            name: string;
            isActive: boolean;
            businessId: string;
            details: import("@prisma/client/runtime/library").JsonValue;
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
            attributes: import("@prisma/client/runtime/library").JsonValue;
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
        mrp: import("@prisma/client/runtime/library").Decimal | null;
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
        switchCons: import("@prisma/client/runtime/library").JsonValue | null;
        switchPros: import("@prisma/client/runtime/library").JsonValue | null;
        switchApproved: boolean;
        switchRejectionReason: string | null;
        switchUpdatedBy: string | null;
        switchUpdatedAt: Date | null;
    }>;
    adjustStock(p: AuthPrincipal, dto: StockAdjustmentDto): Promise<{
        balance: {
            id: string;
            updatedAt: Date;
            businessId: string;
            version: number;
            locationId: string;
            variantId: string;
            batchId: string | null;
            onHand: import("@prisma/client/runtime/library").Decimal;
            reserved: import("@prisma/client/runtime/library").Decimal;
            avgCost: import("@prisma/client/runtime/library").Decimal;
        };
        ledgerEntry: {
            id: string;
            createdAt: Date;
            businessId: string;
            locationId: string;
            variantId: string;
            batchId: string | null;
            qtyDelta: import("@prisma/client/runtime/library").Decimal;
            movementType: import(".prisma/client").$Enums.StockMovementType;
            unitCost: import("@prisma/client/runtime/library").Decimal;
            refType: string;
            refId: string;
            reversalOfId: string | null;
            actorId: string;
            balanceId: string;
        };
    }>;
    receiveStock(p: AuthPrincipal, dto: StockReceiveDto): Promise<{
        balance: {
            id: string;
            updatedAt: Date;
            businessId: string;
            version: number;
            locationId: string;
            variantId: string;
            batchId: string | null;
            onHand: import("@prisma/client/runtime/library").Decimal;
            reserved: import("@prisma/client/runtime/library").Decimal;
            avgCost: import("@prisma/client/runtime/library").Decimal;
        };
        ledgerEntry: {
            id: string;
            createdAt: Date;
            businessId: string;
            locationId: string;
            variantId: string;
            batchId: string | null;
            qtyDelta: import("@prisma/client/runtime/library").Decimal;
            movementType: import(".prisma/client").$Enums.StockMovementType;
            unitCost: import("@prisma/client/runtime/library").Decimal;
            refType: string;
            refId: string;
            reversalOfId: string | null;
            actorId: string;
            balanceId: string;
        };
    }>;
    listBalances(p: AuthPrincipal, locationId?: string): Promise<({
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
            mrp: import("@prisma/client/runtime/library").Decimal | null;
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
        onHand: import("@prisma/client/runtime/library").Decimal;
        reserved: import("@prisma/client/runtime/library").Decimal;
        avgCost: import("@prisma/client/runtime/library").Decimal;
    })[]>;
    bulkImport(p: AuthPrincipal, dto: BulkImportItemsDto): Promise<{
        imported: number;
        skipped: number;
        errors: string[];
    }>;
    exportCsv(p: AuthPrincipal): Promise<{
        csv: string;
    }>;
}
