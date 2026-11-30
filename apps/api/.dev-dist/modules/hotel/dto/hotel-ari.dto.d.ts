export declare class AriCalendarQueryDto {
    from: string;
    to: string;
}
export declare class GenerateAriDto {
    days?: number;
}
export declare class BulkUpdateAriDto {
    from: string;
    to: string;
    roomTypeIds: string[];
    ratePlanIds?: string[];
    weekdays?: number[];
    total?: number;
    blocked?: number;
    outOfOrder?: number;
    inventoryStopSell?: boolean;
    basePrice?: number;
    extraAdultPrice?: number;
    extraChildPrice?: number;
    singleOccupancyPrice?: number;
    minStay?: number;
    maxStay?: number;
    closedToArrival?: boolean;
    closedToDeparture?: boolean;
    restrictionStopSell?: boolean;
}
