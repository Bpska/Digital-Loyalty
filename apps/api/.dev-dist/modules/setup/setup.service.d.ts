import { Prisma } from '@prisma/client';
import { TenantPrismaService } from '../../database/tenant-prisma.service';
import type { CompleteSetupDto } from './dto/complete-setup.dto';
export declare class SetupService {
    private readonly db;
    constructor(db: TenantPrismaService);
    /**
     * Idempotently creates what every module needs before it can work: primary branch,
     * base unit, sellable stock location, billing terminal and the industry pack for the
     * business category (plus a kitchen station for food service). Address and GST details
     * are filled in later by the setup wizard.
     */
    provisionDefaults(businessId: string, address?: string): Promise<{
        branch: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            phone: string | null;
            name: string;
            isActive: boolean;
            deletedAt: Date | null;
            businessId: string;
            latitude: Prisma.Decimal | null;
            longitude: Prisma.Decimal | null;
            code: string;
            addressLine1: string;
            addressLine2: string | null;
            city: string;
            state: string;
            postalCode: string;
            geofenceRadiusMeters: number;
            isPrimary: boolean;
            metadata: Prisma.JsonValue | null;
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
        pack: import(".prisma/client").$Enums.IndustryPack;
    }>;
    status(businessId: string): Promise<{
        business: {
            id: string;
            name: string;
            category: string | null;
            pack: import(".prisma/client").$Enums.IndustryPack;
        };
        branch: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            phone: string | null;
            name: string;
            isActive: boolean;
            deletedAt: Date | null;
            businessId: string;
            latitude: Prisma.Decimal | null;
            longitude: Prisma.Decimal | null;
            code: string;
            addressLine1: string;
            addressLine2: string | null;
            city: string;
            state: string;
            postalCode: string;
            geofenceRadiusMeters: number;
            isPrimary: boolean;
            metadata: Prisma.JsonValue | null;
        } | null;
        taxProfile: {
            id: string;
            gstin: string | null;
            stateCode: string;
            registration: import(".prisma/client").$Enums.TaxRegistration;
            defaultPlaceOfSupply: string;
        } | null;
        terminal: {
            id: string;
            name: string;
            defaultLocationId: string;
            invoiceSeriesPrefix: string;
        } | null;
        location: {
            id: string;
            name: string;
        } | null;
        packs: import(".prisma/client").$Enums.IndustryPack[];
        counts: {
            items: number;
            tables: number;
            stations: number;
        };
        steps: {
            branch: boolean;
            tax: boolean;
            terminal: boolean;
            tables: boolean;
            items: boolean;
        };
        completed: boolean;
    }>;
    complete(businessId: string, dto: CompleteSetupDto): Promise<{
        business: {
            id: string;
            name: string;
            category: string | null;
            pack: import(".prisma/client").$Enums.IndustryPack;
        };
        branch: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            phone: string | null;
            name: string;
            isActive: boolean;
            deletedAt: Date | null;
            businessId: string;
            latitude: Prisma.Decimal | null;
            longitude: Prisma.Decimal | null;
            code: string;
            addressLine1: string;
            addressLine2: string | null;
            city: string;
            state: string;
            postalCode: string;
            geofenceRadiusMeters: number;
            isPrimary: boolean;
            metadata: Prisma.JsonValue | null;
        } | null;
        taxProfile: {
            id: string;
            gstin: string | null;
            stateCode: string;
            registration: import(".prisma/client").$Enums.TaxRegistration;
            defaultPlaceOfSupply: string;
        } | null;
        terminal: {
            id: string;
            name: string;
            defaultLocationId: string;
            invoiceSeriesPrefix: string;
        } | null;
        location: {
            id: string;
            name: string;
        } | null;
        packs: import(".prisma/client").$Enums.IndustryPack[];
        counts: {
            items: number;
            tables: number;
            stations: number;
        };
        steps: {
            branch: boolean;
            tax: boolean;
            terminal: boolean;
            tables: boolean;
            items: boolean;
        };
        completed: boolean;
    }>;
    private currentTaxProfile;
    private ensureDefaults;
}
