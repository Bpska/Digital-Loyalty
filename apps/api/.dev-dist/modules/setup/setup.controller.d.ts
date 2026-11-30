import type { AuthPrincipal } from '../../common/http/request-context';
import { CompleteSetupDto } from './dto/complete-setup.dto';
import { SetupService } from './setup.service';
export declare class SetupController {
    private readonly setup;
    constructor(setup: SetupService);
    status(p: AuthPrincipal): Promise<{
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
            latitude: import("@prisma/client/runtime/library").Decimal | null;
            longitude: import("@prisma/client/runtime/library").Decimal | null;
            code: string;
            addressLine1: string;
            addressLine2: string | null;
            city: string;
            state: string;
            postalCode: string;
            geofenceRadiusMeters: number;
            isPrimary: boolean;
            metadata: import("@prisma/client/runtime/library").JsonValue | null;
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
    defaults(p: AuthPrincipal): Promise<{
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
            latitude: import("@prisma/client/runtime/library").Decimal | null;
            longitude: import("@prisma/client/runtime/library").Decimal | null;
            code: string;
            addressLine1: string;
            addressLine2: string | null;
            city: string;
            state: string;
            postalCode: string;
            geofenceRadiusMeters: number;
            isPrimary: boolean;
            metadata: import("@prisma/client/runtime/library").JsonValue | null;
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
    complete(p: AuthPrincipal, dto: CompleteSetupDto): Promise<{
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
            latitude: import("@prisma/client/runtime/library").Decimal | null;
            longitude: import("@prisma/client/runtime/library").Decimal | null;
            code: string;
            addressLine1: string;
            addressLine2: string | null;
            city: string;
            state: string;
            postalCode: string;
            geofenceRadiusMeters: number;
            isPrimary: boolean;
            metadata: import("@prisma/client/runtime/library").JsonValue | null;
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
}
