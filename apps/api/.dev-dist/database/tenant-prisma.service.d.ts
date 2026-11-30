import { Prisma } from '@prisma/client';
import { PrismaService } from './prisma.service';
export declare class TenantPrismaService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    forCustomer<T>(userId: string, work: (transaction: Prisma.TransactionClient) => Promise<T>): Promise<T>;
    forTenant<T>(businessId: string, work: (transaction: Prisma.TransactionClient) => Promise<T>): Promise<T>;
}
