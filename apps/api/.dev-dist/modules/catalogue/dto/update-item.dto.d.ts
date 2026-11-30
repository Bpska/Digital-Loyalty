import { ItemKind } from '@prisma/client';
import { MenuDetailsDto } from './menu-details.dto';
export declare class UpdateItemDto {
    menuDetails?: MenuDetailsDto;
    name?: string;
    kind?: ItemKind;
    baseUnitId?: string;
    categoryId?: string;
    taxRateId?: string;
    sku?: string;
    barcode?: string;
    hsnSac?: string;
    mrp?: string;
    sellingPrice?: string;
    priceIncludesTax?: boolean;
    tracksStock?: boolean;
    sellsByWeight?: boolean;
    isVeg?: boolean;
    kitchenStationId?: string;
    requiresPrescription?: boolean;
    drugSchedule?: string;
    isActive?: boolean;
}
