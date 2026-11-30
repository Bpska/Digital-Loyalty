import { Prisma } from '@prisma/client';
import type { AuthPrincipal } from '../../common/http/request-context';
import { TenantPrismaService } from '../../database/tenant-prisma.service';
export declare class BillingReportsController {
    private readonly db;
    constructor(db: TenantPrismaService);
    sales(p: AuthPrincipal, from?: string, to?: string): Promise<{
        id: string;
        docNo: string | null;
        customerId: string | null;
        placeOfSupply: string;
        taxableTotal: Prisma.Decimal;
        cgst: Prisma.Decimal;
        sgst: Prisma.Decimal;
        igst: Prisma.Decimal;
        cess: Prisma.Decimal;
        roundOff: Prisma.Decimal;
        grandTotal: Prisma.Decimal;
        paidTotal: Prisma.Decimal;
        balanceDue: Prisma.Decimal;
        finalizedAt: Date | null;
    }[]>;
    gst(p: AuthPrincipal, from?: string, to?: string): Promise<{
        invoiceCount: number;
        taxableTotal: Prisma.Decimal;
        cgst: Prisma.Decimal;
        sgst: Prisma.Decimal;
        igst: Prisma.Decimal;
        cess: Prisma.Decimal;
        grandTotal: Prisma.Decimal;
    }>;
}
