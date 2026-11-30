import type { AuthPrincipal } from '../../common/http/request-context';
import { BranchesService } from './branches.service';
import { CreateBranchDto } from './dto/create-branch.dto';
import { UpdateBranchDto } from './dto/update-branch.dto';
declare class UploadBranchMediaDto {
    dataUrl: string;
}
export declare class BranchesController {
    private readonly branches;
    constructor(branches: BranchesService);
    uploadMedia(principal: AuthPrincipal, dto: UploadBranchMediaDto): Promise<{
        url: string;
        kind: string;
    }>;
    listCurrent(principal: AuthPrincipal): Promise<{
        business: {
            id: string;
            name: string;
            category: string | null;
        };
        id: string;
        createdAt: Date;
        updatedAt: Date;
        phone: string | null;
        name: string;
        isActive: boolean;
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
        metadata: import("@prisma/client/runtime/library").JsonValue;
    }[]>;
    list(principal: AuthPrincipal, businessId: string): Promise<{
        business: {
            id: string;
            name: string;
            category: string | null;
        };
        id: string;
        createdAt: Date;
        updatedAt: Date;
        phone: string | null;
        name: string;
        isActive: boolean;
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
        metadata: import("@prisma/client/runtime/library").JsonValue;
    }[]>;
    get(principal: AuthPrincipal, branchId: string): Promise<{
        business: {
            id: string;
            name: string;
            category: string | null;
        };
        id: string;
        createdAt: Date;
        updatedAt: Date;
        phone: string | null;
        name: string;
        isActive: boolean;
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
        metadata: import("@prisma/client/runtime/library").JsonValue;
    }>;
    create(principal: AuthPrincipal, dto: CreateBranchDto): Promise<{
        business: {
            id: string;
            name: string;
            category: string | null;
        };
        id: string;
        createdAt: Date;
        updatedAt: Date;
        phone: string | null;
        name: string;
        isActive: boolean;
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
        metadata: import("@prisma/client/runtime/library").JsonValue;
    }>;
    update(principal: AuthPrincipal, branchId: string, dto: UpdateBranchDto): Promise<{
        business: {
            id: string;
            name: string;
            category: string | null;
        };
        id: string;
        createdAt: Date;
        updatedAt: Date;
        phone: string | null;
        name: string;
        isActive: boolean;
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
        metadata: import("@prisma/client/runtime/library").JsonValue;
    }>;
    remove(principal: AuthPrincipal, branchId: string): Promise<void>;
    private business;
}
export {};
