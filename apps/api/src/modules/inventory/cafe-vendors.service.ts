import { HttpStatus, Injectable } from '@nestjs/common';
import { PaymentMethod, Prisma, StockMovementType } from '@prisma/client';
import { v7 as uuidv7 } from 'uuid';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';
import { TenantPrismaService } from '../../database/tenant-prisma.service';
import type { VendorDto, VendorPaymentDto, UpdateVendorDto } from './dto/cafe-vendor.dto';

type Tx = Prisma.TransactionClient;
const ZERO = new Prisma.Decimal(0);
const money = (value: Prisma.Decimal) => Number(value.toDecimalPlaces(2));
const invalid = (message: string): never => { throw new DomainException(ErrorCode.VALIDATION_FAILED, message, HttpStatus.BAD_REQUEST); };
const notFound = (): never => { throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Vendor not found', HttpStatus.NOT_FOUND); };
const details = (address: Prisma.JsonValue) => (address ?? {}) as { line?: string; supplies?: string };

/** Vendors a cafe buys from: what was bought, what was paid and what is still owed. Records only; no money moves. */
@Injectable()
export class CafeVendorsService {
  constructor(private readonly tenants: TenantPrismaService) {}

  private purchases(tx: Tx, businessId: string, supplierId?: string) {
    return tx.stockLedger.findMany({
      where: { businessId, movementType: StockMovementType.PURCHASE, supplierId: supplierId ?? { not: null } },
      orderBy: { createdAt: 'desc' },
    });
  }

  private view(vendor: { id: string; name: string; phone: string | null; gstin: string | null; address: Prisma.JsonValue }, bought: Prisma.Decimal, paid: Prisma.Decimal) {
    const extra = details(vendor.address);
    return {
      id: vendor.id, name: vendor.name, phone: vendor.phone ?? '', gstin: vendor.gstin ?? '',
      address: extra.line ?? '', supplies: extra.supplies ?? '',
      purchased: money(bought), paid: money(paid), due: money(bought.minus(paid)),
    };
  }

  list(businessId: string) {
    return this.tenants.forTenant(businessId, async (tx) => {
      const vendors = await tx.supplier.findMany({ where: { businessId, isActive: true }, orderBy: { name: 'asc' } });
      const [purchases, payments] = await Promise.all([this.purchases(tx, businessId), tx.supplierPayment.findMany({ where: { businessId } })]);
      return vendors.map((vendor) => this.view(
        vendor,
        purchases.filter((row) => row.supplierId === vendor.id).reduce((sum, row) => sum.plus(row.purchaseAmount ?? ZERO), ZERO),
        payments.filter((row) => row.supplierId === vendor.id).reduce((sum, row) => sum.plus(row.amount), ZERO),
      ));
    });
  }

  history(businessId: string, id: string) {
    return this.tenants.forTenant(businessId, async (tx) => {
      if (!await tx.supplier.findFirst({ where: { id, businessId } })) notFound();
      const [purchases, payments] = await Promise.all([this.purchases(tx, businessId, id), tx.supplierPayment.findMany({ where: { businessId, supplierId: id }, orderBy: { paidAt: 'desc' } })]);
      const variants = await tx.itemVariant.findMany({ where: { businessId, id: { in: purchases.map((row) => row.variantId) } }, include: { item: { include: { baseUnit: true } } } });
      return {
        purchases: purchases.map((row) => {
          const variant = variants.find((entry) => entry.id === row.variantId);
          return { id: row.id, date: row.createdAt, name: variant?.item.name ?? 'Removed material', unit: variant?.item.baseUnit.code ?? '', quantity: Number(row.qtyDelta), amount: money(row.purchaseAmount ?? ZERO) };
        }),
        payments: payments.map((row) => ({ id: row.id, date: row.paidAt, method: row.method, reference: row.reference ?? '', amount: money(row.amount) })),
      };
    });
  }

  private async assertNewName(tx: Tx, businessId: string, name: string, exceptId?: string) {
    const clash = await tx.supplier.findFirst({ where: { businessId, isActive: true, name: { equals: name, mode: 'insensitive' }, ...(exceptId ? { id: { not: exceptId } } : {}) } });
    if (clash) invalid(`${name} is already in your vendors`);
  }

  create(businessId: string, dto: VendorDto) {
    return this.tenants.forTenant(businessId, async (tx) => {
      const name = dto.name.trim();
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`vendor:${businessId}`}, 0))`;
      await this.assertNewName(tx, businessId, name);
      const id = uuidv7();
      await tx.supplier.create({ data: {
        id, businessId, name, code: `V-${id.replaceAll('-', '').slice(-10).toUpperCase()}`,
        phone: dto.phone?.trim() || null, gstin: dto.gstin?.trim().toUpperCase() || null,
        address: { line: dto.address?.trim() ?? '', supplies: dto.supplies?.trim() ?? '' },
      } });
      return { id };
    });
  }

  update(businessId: string, id: string, dto: UpdateVendorDto) {
    return this.tenants.forTenant(businessId, async (tx) => {
      const vendor = await tx.supplier.findFirst({ where: { id, businessId } }) ?? notFound();
      const extra = details(vendor.address);
      if (dto.name !== undefined) await this.assertNewName(tx, businessId, dto.name.trim(), id);
      await tx.supplier.update({ where: { id }, data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.phone !== undefined ? { phone: dto.phone.trim() || null } : {}),
        ...(dto.gstin !== undefined ? { gstin: dto.gstin.trim().toUpperCase() || null } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
        address: { ...extra, ...(dto.address !== undefined ? { line: dto.address.trim() } : {}), ...(dto.supplies !== undefined ? { supplies: dto.supplies.trim() } : {}) },
      } });
      return { id };
    });
  }

  pay(businessId: string, actorId: string, id: string, dto: VendorPaymentDto) {
    return this.tenants.forTenant(businessId, async (tx) => {
      if (!await tx.supplier.findFirst({ where: { id, businessId } })) notFound();
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${dto.requestId}, 0))`;
      // The request id is the payment id, so a double click records one payment.
      if (await tx.supplierPayment.findFirst({ where: { id: dto.requestId, businessId } })) return { id: dto.requestId, duplicate: true };
      await tx.supplierPayment.create({ data: {
        id: dto.requestId, businessId, supplierId: id, amount: new Prisma.Decimal(dto.amount), method: dto.method as PaymentMethod,
        reference: dto.reference?.trim() || null, paidAt: new Date(), createdBy: actorId,
      } });
      return { id: dto.requestId };
    });
  }
}
