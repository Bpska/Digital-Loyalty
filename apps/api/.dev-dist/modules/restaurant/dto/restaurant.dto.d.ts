declare class RestaurantTableDto {
    code: string;
    name: string;
    area?: string;
    capacity: number;
}
export declare class ProvisionRestaurantDto {
    branchId: string;
    stations: string[];
    tables: RestaurantTableDto[];
}
export declare class OpenTableDto {
    guestCount: number;
}
export declare class CreateTableDto {
    name: string;
    code?: string;
    capacity?: number;
    area?: string;
    branchId?: string;
}
export declare class UpdateTableDto {
    name?: string;
    code?: string;
    capacity?: number;
    area?: string;
    status?: string;
}
export declare class UpdateTableStatusDto {
    status: string;
}
declare class RestaurantOrderLineDto {
    variantId: string;
    unitId: string;
    quantity: string;
    modifierIds?: string[];
    note?: string;
}
export declare class CreateRestaurantOrderDto {
    couponCode?: string;
    branchId: string;
    terminalId?: string;
    tableSessionId: string;
    placeOfSupply: string;
    lines: RestaurantOrderLineDto[];
}
export declare class UpdateKitchenStatusDto {
    status: 'ACCEPTED' | 'PREPARING' | 'READY' | 'SERVED' | 'CANCELLED';
}
export {};
