import type { AuthPrincipal } from '../../common/http/request-context';
import { AriCalendarQueryDto, BulkUpdateAriDto, GenerateAriDto } from './dto/hotel-ari.dto';
import { HotelAriService } from './hotel-ari.service';
export declare class HotelAriController {
    private readonly ari;
    constructor(ari: HotelAriService);
    calendar(p: AuthPrincipal, propertyId: string, query: AriCalendarQueryDto): Promise<{
        propertyId: string;
        timeZone: string;
        from: string;
        to: string;
        inventory: {
            available: number;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            businessId: string;
            version: number;
            date: Date;
            propertyId: string;
            roomTypeId: string;
            total: number;
            sold: number;
            held: number;
            blocked: number;
            outOfOrder: number;
            stopSell: boolean;
        }[];
        rates: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            businessId: string;
            version: number;
            date: Date;
            propertyId: string;
            roomTypeId: string;
            ratePlanId: string;
            basePrice: import("@prisma/client/runtime/library").Decimal;
            extraAdultPrice: import("@prisma/client/runtime/library").Decimal;
            extraChildPrice: import("@prisma/client/runtime/library").Decimal;
            singleOccupancyPrice: import("@prisma/client/runtime/library").Decimal | null;
        }[];
        restrictions: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            businessId: string;
            version: number;
            date: Date;
            propertyId: string;
            roomTypeId: string;
            stopSell: boolean;
            ratePlanId: string | null;
            minStay: number;
            maxStay: number | null;
            closedToArrival: boolean;
            closedToDeparture: boolean;
        }[];
    }>;
    generate(p: AuthPrincipal, key: string, propertyId: string, dto: GenerateAriDto): Promise<{
        inventoryCreated: number;
        ratesCreated: number;
        restrictionsCreated: number;
        through: string | undefined;
    }>;
    bulk(p: AuthPrincipal, key: string, propertyId: string, dto: BulkUpdateAriDto): Promise<{
        batchId: string;
        dates: number;
        updated: {
            inventory: number;
            rates: number;
            restrictions: number;
        };
    }>;
    undo(p: AuthPrincipal, key: string, propertyId: string): Promise<{
        revertedBatchId: string;
    }>;
}
