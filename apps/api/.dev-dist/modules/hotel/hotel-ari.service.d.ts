import { Prisma } from '@prisma/client';
import { TenantPrismaService } from '../../database/tenant-prisma.service';
import type { AriCalendarQueryDto, BulkUpdateAriDto } from './dto/hotel-ari.dto';
export declare class HotelAriService {
    private readonly db;
    constructor(db: TenantPrismaService);
    calendar(businessId: string, propertyId: string, query: AriCalendarQueryDto): Promise<{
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
            basePrice: Prisma.Decimal;
            extraAdultPrice: Prisma.Decimal;
            extraChildPrice: Prisma.Decimal;
            singleOccupancyPrice: Prisma.Decimal | null;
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
    generate(businessId: string, actorId: string, key: string, propertyId: string, days: number): Promise<{
        inventoryCreated: number;
        ratesCreated: number;
        restrictionsCreated: number;
        through: string | undefined;
    }>;
    bulkUpdate(businessId: string, actorId: string, key: string, propertyId: string, dto: BulkUpdateAriDto): Promise<{
        batchId: string;
        dates: number;
        updated: {
            inventory: number;
            rates: number;
            restrictions: number;
        };
    }>;
    undoLast(businessId: string, actorId: string, key: string, propertyId: string): Promise<{
        revertedBatchId: string;
    }>;
    generateForProperty(businessId: string, propertyId: string, days?: number): Promise<{
        inventoryCreated: number;
        ratesCreated: number;
        restrictionsCreated: number;
        through: string | undefined;
    }>;
    private generateWithin;
    private range;
    private defined;
    private snapshot;
    private restore;
    private property;
    private invalid;
    private mutate;
}
