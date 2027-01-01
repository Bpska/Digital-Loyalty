import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Prisma } from '@prisma/client';
import { CurrentPrincipal } from '../../common/auth/current-principal.decorator';
import { RequirePermission } from '../../common/auth/require-permission.decorator';
import type { AuthPrincipal } from '../../common/http/request-context';
import { TenantPrismaService } from '../../database/tenant-prisma.service';

@ApiTags('business-reports') @ApiBearerAuth() @Controller('business/reports')
export class BillingReportsController {
  constructor(private readonly db: TenantPrismaService) {}
  @Get('sales-register') @RequirePermission('reports:view')
  sales(@CurrentPrincipal() p: AuthPrincipal, @Query('from') from?: string, @Query('to') to?: string) {
    const start = from ? new Date(`${from}T00:00:00.000Z`) : new Date(Date.now() - 30 * 86400000);
    const end = to ? new Date(`${to}T23:59:59.999Z`) : new Date();
    return this.db.forTenant(p.businessId!, (tx) => tx.salesDocument.findMany({ where: { businessId: p.businessId!, finalizedAt: { gte: start, lte: end }, status: { in: ['FINALIZED', 'PARTIALLY_PAID', 'PAID'] }, payments: { none: { status: 'REFUNDED' } } }, select: { id: true, docNo: true, finalizedAt: true, customerId: true, placeOfSupply: true, taxableTotal: true, cgst: true, sgst: true, igst: true, cess: true, roundOff: true, grandTotal: true, paidTotal: true, balanceDue: true }, orderBy: [{ finalizedAt: 'asc' }, { id: 'asc' }] }));
  }
  @Get('gst-summary') @RequirePermission('reports:view')
  async gst(@CurrentPrincipal() p: AuthPrincipal, @Query('from') from?: string, @Query('to') to?: string) {
    const rows = await this.sales(p, from, to);
    return rows.reduce((sum, row) => ({ invoiceCount: sum.invoiceCount + 1, taxableTotal: sum.taxableTotal.plus(row.taxableTotal), cgst: sum.cgst.plus(row.cgst), sgst: sum.sgst.plus(row.sgst), igst: sum.igst.plus(row.igst), cess: sum.cess.plus(row.cess), grandTotal: sum.grandTotal.plus(row.grandTotal) }), { invoiceCount: 0, taxableTotal: new Prisma.Decimal(0), cgst: new Prisma.Decimal(0), sgst: new Prisma.Decimal(0), igst: new Prisma.Decimal(0), cess: new Prisma.Decimal(0), grandTotal: new Prisma.Decimal(0) });
  }
}

