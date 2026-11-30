import { Prisma } from '@prisma/client';
import { TenantPrismaService } from '../../database/tenant-prisma.service';
import type { CreateBranchDto } from './dto/create-branch.dto';
import type { UpdateBranchDto } from './dto/update-branch.dto';
export declare class BranchesService {
    private readonly tenantDb;
    constructor(tenantDb: TenantPrismaService);
    uploadMedia(_businessId: string, dataUrl: string): Promise<{
        url: string;
        kind: string;
    }>;
    list(businessId: string): Promise<{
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
        metadata: Prisma.JsonValue;
    }[]>;
    get(businessId: string, branchId: string): Promise<{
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
        metadata: Prisma.JsonValue;
    }>;
    create(businessId: string, dto: CreateBranchDto): Promise<{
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
        metadata: Prisma.JsonValue;
    }>;
    update(businessId: string, branchId: string, dto: UpdateBranchDto): Promise<{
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
        metadata: Prisma.JsonValue;
    }>;
    remove(businessId: string, branchId: string): Promise<void>;
}
