import { HttpStatus, Injectable } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { v7 as uuidv7 } from 'uuid';
import { TenantPrismaService } from '../../database/tenant-prisma.service';
import { PrismaService } from '../../database/prisma.service';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';
import { RestaurantService } from './restaurant.service';
import { DiningTableQuery, SubmitDiningOrder } from './dining.dto';
import { calculateTax } from '../billing-core/tax-calculator';

const missing = (message: string): never => { throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, message, HttpStatus.NOT_FOUND); };

@Injectable()
export class DiningService {
  constructor(private readonly prisma: PrismaService, private readonly db: TenantPrismaService, private readonly restaurant: RestaurantService) {}

  async list() {
    const branches = await this.prisma.branch.findMany({
      where: {
        isActive: true,
        deletedAt: null,
        business: {
          status: 'ACTIVE',
          deletedAt: null,
          OR: [
            { industryPacks: { some: { enabled: true, pack: { in: ['CAFE', 'RESTAURANT'] } } } },
            { category: { contains: 'cafe', mode: 'insensitive' } },
            { category: { contains: 'café', mode: 'insensitive' } },
            { category: { contains: 'restaurant', mode: 'insensitive' } },
            { category: { contains: 'food', mode: 'insensitive' } },
            { category: { contains: 'bakery', mode: 'insensitive' } },
            { category: { contains: 'coffee', mode: 'insensitive' } },
            { category: { contains: 'tea', mode: 'insensitive' } },
            { category: { contains: 'dining', mode: 'insensitive' } },
            { category: { contains: 'eatery', mode: 'insensitive' } },
            { category: { contains: 'bar', mode: 'insensitive' } },
          ],
        },
      },
      select: {
        id: true,
        businessId: true,
        name: true,
        city: true,
        addressLine1: true,
        addressLine2: true,
        latitude: true,
        longitude: true,
        phone: true,
        business: {
          select: {
            name: true,
            category: true,
            industryPacks: {
              where: { enabled: true, pack: { in: ['CAFE', 'RESTAURANT'] } },
              select: { pack: true },
            },
          },
        },
      },
      orderBy: [{ business: { name: 'asc' } }, { id: 'asc' }],
      take: 500,
    });

    const existingBizIds = new Set(branches.map(b => b.businessId));
    const standalone = await this.prisma.business.findMany({
      where: {
        id: { notIn: Array.from(existingBizIds) },
        status: 'ACTIVE',
        deletedAt: null,
        OR: [
          { industryPacks: { some: { enabled: true, pack: { in: ['CAFE', 'RESTAURANT'] } } } },
          { category: { contains: 'cafe', mode: 'insensitive' } },
          { category: { contains: 'café', mode: 'insensitive' } },
          { category: { contains: 'restaurant', mode: 'insensitive' } },
          { category: { contains: 'food', mode: 'insensitive' } },
          { category: { contains: 'bakery', mode: 'insensitive' } },
          { category: { contains: 'coffee', mode: 'insensitive' } },
          { category: { contains: 'tea', mode: 'insensitive' } },
          { category: { contains: 'dining', mode: 'insensitive' } },
          { category: { contains: 'eatery', mode: 'insensitive' } },
          { category: { contains: 'bar', mode: 'insensitive' } },
        ],
      },
      select: {
        id: true,
        name: true,
        category: true,
        industryPacks: {
          where: { enabled: true, pack: { in: ['CAFE', 'RESTAURANT'] } },
          select: { pack: true },
        },
      },
      take: 100,
    });

    const isCafe = (cat?: string | null, packs: Array<{ pack: string }> = []) =>
      packs.some(p => p.pack === 'CAFE') || /cafe|café|coffee|bakery|tea/i.test(cat ?? '');

    const branchItems = branches.map((b, idx) => ({
      id: b.id,
      branchId: b.id,
      businessId: b.businessId,
      name: b.business.name,
      branchName: b.name,
      category: b.business.category || 'Café & Restaurant',
      businessType: isCafe(b.business.category, b.business.industryPacks) ? 'CAFE' : 'RESTAURANT',
      address: [b.addressLine1, b.addressLine2, b.city].filter(Boolean).join(', ') || 'Smart City Food Lane',
      city: b.city || 'Bhubaneswar',
      phone: b.phone || '+91 98765 43210',
      latitude: b.latitude !== null ? Number(b.latitude) : (20.2961 + (idx * 0.002)),
      longitude: b.longitude !== null ? Number(b.longitude) : (85.8245 + (idx * 0.002)),
      lane: b.addressLine2 || 'Food Lane',
    }));

    const standaloneItems = standalone.map((biz, idx) => ({
      id: biz.id,
      branchId: biz.id,
      businessId: biz.id,
      name: biz.name,
      branchName: 'Main',
      category: biz.category || 'Café & Restaurant',
      businessType: isCafe(biz.category, biz.industryPacks) ? 'CAFE' : 'RESTAURANT',
      address: 'Central Culinary Promenade',
      city: 'Bhubaneswar',
      phone: '+91 98765 43210',
      latitude: 20.2980 + (idx * 0.0025),
      longitude: 85.8260 + (idx * 0.0025),
      lane: 'Restaurant Row',
    }));

    return { items: [...branchItems, ...standaloneItems] };
  }

  private async branch(tx: Prisma.TransactionClient, businessId: string, branchId?: string) {
    if (branchId) {
      const found = await tx.branch.findFirst({
        where: { id: branchId, businessId, isActive: true, deletedAt: null },
        include: { business: true },
      });
      if (found) return found;
    }

    const anyBranch = await tx.branch.findFirst({
      where: { businessId, isActive: true, deletedAt: null },
      orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
      include: { business: true },
    });
    if (anyBranch) return anyBranch;

    const business = await tx.business.findFirst({
      where: { id: businessId, status: 'ACTIVE', deletedAt: null },
    });
    if (!business) return missing('Business is not available');

    return await tx.branch.create({
      data: {
        id: uuidv7(),
        businessId,
        name: `${business.name} Main`,
        code: 'MAIN',
        addressLine1: '',
        city: '',
        state: '',
        postalCode: '',
        isPrimary: true,
        isActive: true,
      },
      include: { business: true },
    });
  }

  private async table(tx: Prisma.TransactionClient, q: DiningTableQuery) {
    if (!q.tableId && !q.table) return missing('Invalid table QR code');
    return await tx.diningTable.findFirst({ where: { businessId: q.businessId, branchId: q.branchId, isActive: true,
      status: { in: ['AVAILABLE', 'OCCUPIED'] }, ...(q.tableId ? { id: q.tableId } : { code: q.table! }) } }) ?? missing('Table QR code is inactive or invalid');
  }

  async menu(businessId: string, branchId?: string, q?: DiningTableQuery) {
    return this.db.forTenant(businessId, async tx => {
      const branch = await this.branch(tx, businessId, branchId);
      const effectiveBranchId = branch.id;
      const table = q ? await this.table(tx, { ...q, branchId: effectiveBranchId }) : null;
      const taxProfile = await tx.businessTaxProfile.findFirst({ where: { businessId, effectiveTo: null }, orderBy: { effectiveFrom: 'desc' } });
      const now = new Date();
      const variants = await tx.itemVariant.findMany({ where: { businessId, item: { isActive: true, kind: { in: ['RECIPE', 'GOODS', 'COMBO', 'SERVICE'] },
        OR: [{ categoryId: null }, { category: { isActive: true } }] } },
        include: { item: { include: { category: true, taxRate: true } }, prices: { where: { priceList: { isActive: true },
          AND: [{ OR: [{ branchId: effectiveBranchId }, { branchId: null }] }, { OR: [{ channel: 'DINE_IN' }, { channel: null }] },
            { validFrom: { lte: now } }, { OR: [{ validTo: null }, { validTo: { gte: now } }] }] },
          orderBy: [{ branchId: { sort: 'desc', nulls: 'last' } }, { channel: { sort: 'desc', nulls: 'last' } }, { validFrom: 'desc' }, { id: 'asc' }] } }, orderBy: { item: { name: 'asc' } } });
      const stations = await tx.kitchenStation.findMany({ where: { businessId, branchId: effectiveBranchId, isActive: true } });
      const items = variants.flatMap(v => {
        const details = ((v.attributes as Record<string, Prisma.JsonValue>)?.menu ?? {}) as Record<string, Prisma.JsonValue>;
        const categoryDetails = (v.item.category?.details ?? {}) as Record<string, Prisma.JsonValue>;
        const channelAllowed = (channels: unknown) => {
          if (!Array.isArray(channels) || channels.length === 0) return true;
          return channels.some(c => typeof c === 'string' && /dine|all|store|takeaway/i.test(c));
        };
        if (!channelAllowed(categoryDetails.availableChannels)) return [];
        if (!channelAllowed(details.availableChannels)) return [];
        const rawPrice = v.prices.find(p => p.unitId === v.item.baseUnitId)?.price
          ?? v.prices[0]?.price
          ?? (details.sellingPrice ? new Prisma.Decimal(details.sellingPrice as string) : null)
          ?? (details.discountedPrice ? new Prisma.Decimal(details.discountedPrice as string) : null)
          ?? (details.price ? new Prisma.Decimal(details.price as string) : null)
          ?? (details.mrp ? new Prisma.Decimal(details.mrp as string) : null)
          ?? v.item.mrp
          ?? new Prisma.Decimal(99);
        const price = rawPrice;
        const tax = calculateTax({ quantity: 1, unitPrice: price, taxRate: v.item.taxRate?.rate ?? 0,
          cessRate: v.item.taxRate?.cess ?? 0, priceIncludesTax: v.item.priceIncludesTax, intraState: true,
          exempt: taxProfile?.registration === 'COMPOSITION' || (v.item.taxRate?.isExempt ?? false) });
        const isAvailable = Boolean(v.item.isActive !== false);
        const imageUrl = (details.image as string) || (details.imageUrl as string) || (details.photo as string) || '';
        return [{ id: v.id, variantId: v.id, itemId: v.itemId, unitId: v.item.baseUnitId,
          name: v.name === 'Default' ? v.item.name : `${v.item.name} (${v.name})`, category: v.item.category?.name ?? 'Menu',
          price: Number(tax.lineTotal), isVeg: v.item.isVeg, isAvailable, description: (details.description as string) || (v.item.shortName ?? ''), imageUrl }];
      });
      return { businessId, branchId: effectiveBranchId, businessName: branch.business.name, branchName: branch.name,
        address: [branch.addressLine1, branch.addressLine2, branch.city].filter(Boolean).join(', '),
        phone: branch.phone, tableId: table?.id, tableNumber: table?.name, items };
    });
  }

  async submit(userId: string, key: string, dto: SubmitDiningOrder) {
    if (!key || key.length > 128) throw new DomainException(ErrorCode.IDEMPOTENCY_KEY_REQUIRED, 'A valid Idempotency-Key is required', HttpStatus.BAD_REQUEST);
    const payloadHash = createHash('sha256').update(JSON.stringify({ businessId: dto.businessId, branchId: dto.branchId, tableId: dto.tableId ?? null, table: dto.table ?? null, items: dto.items.map(i => ({ variantId: i.variantId, quantity: i.quantity, note: i.note ?? null })) })).digest('hex');
    const orderKey = `customer:${userId}:${key}`;
    const result = await this.db.forTenant(dto.businessId, async tx => {
      // Serializes retries and simultaneous orders at the same table in one transaction.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${orderKey}, 0))`;
      const replay = await tx.salesDocument.findUnique({ where: { businessId_idempotencyKey: { businessId: dto.businessId, idempotencyKey: createHash('sha256').update(orderKey).digest('hex') } } });
      if (replay) {
        const event = await tx.outboxEvent.findFirst({ where: { businessId: dto.businessId, aggregateId: replay.id, eventType: 'restaurant.customer.submitted' } });
        if ((event?.payload as Record<string, unknown>)?.payloadHash !== payloadHash || replay.customerId !== userId) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Order changed; use a new submission key', HttpStatus.CONFLICT);
        return replay;
      }
      await this.branch(tx, dto.businessId, dto.branchId);
      const table = await this.table(tx, dto);
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${table.id}, 0))`;
      await this.table(tx, dto);
      const tax = await tx.businessTaxProfile.findFirst({ where: { businessId: dto.businessId, effectiveTo: null }, orderBy: { effectiveFrom: 'desc' } });
      if (!tax) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Business has not completed ordering setup', HttpStatus.CONFLICT);
      const variants = await tx.itemVariant.findMany({ where: { businessId: dto.businessId, id: { in: dto.items.map(i => i.variantId) }, item: { isActive: true } }, include: { item: true } });
      const stations = await tx.kitchenStation.findMany({ where: { businessId: dto.businessId, branchId: dto.branchId, isActive: true } });
      if (variants.length !== new Set(dto.items.map(i => i.variantId)).size || variants.some(v => { const menu = ((v.attributes as Record<string, Prisma.JsonValue>)?.menu ?? {}) as Record<string, Prisma.JsonValue>; return !stations.some(s => s.id === v.item.kitchenStationId) || (Array.isArray(menu.availableChannels) && !menu.availableChannels.includes('Dine-in')); })) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'One or more items are unavailable', HttpStatus.CONFLICT);
      let session = await tx.tableSession.findFirst({ where: { businessId: dto.businessId, tableId: table.id, status: 'OPEN' } });
      if (!session) session = await tx.tableSession.create({ data: { id: uuidv7(), businessId: dto.businessId, branchId: dto.branchId, tableId: table.id, guestCount: 1, openedBy: userId } });
      await tx.diningTable.update({ where: { id: table.id }, data: { status: 'OCCUPIED' } });
      const document = await this.restaurant.createOrderWithin(tx, dto.businessId, userId, createHash('sha256').update(orderKey).digest('hex'), {
        branchId: dto.branchId, tableSessionId: session.id, placeOfSupply: tax.stateCode,
        lines: dto.items.map(i => ({ variantId: i.variantId, unitId: variants.find(v => v.id === i.variantId)!.item.baseUnitId, quantity: String(i.quantity), ...(i.note ? { note: i.note } : {}) })),
      }, userId);
      await this.restaurant.sendToKitchenWithin(tx, dto.businessId, userId, document.id);
      await tx.outboxEvent.create({ data: { id: uuidv7(), businessId: dto.businessId, branchId: dto.branchId, eventType: 'restaurant.customer.submitted', aggregateId: document.id, payload: { payloadHash } } });
      return document;
    });
    return this.order(userId, result.id);
  }

  async order(userId: string, id: string) {
    const identity = await this.db.forCustomer(userId, tx => tx.salesDocument.findFirst({ where: { id, customerId: userId, docType: 'ORDER' }, select: { businessId: true } })) ?? missing('Order not found');
    return this.db.forTenant(identity.businessId, async tx => {
      const doc = await tx.salesDocument.findFirst({ where: { id, businessId: identity.businessId, customerId: userId, docType: 'ORDER' }, include: { lines: { include: { variant: { include: { item: true } } } } } }) ?? missing('Order not found');
      const table = await tx.diningTable.findFirst({ where: { id: doc.diningTableId ?? '', businessId: doc.businessId } });
      const tickets = await tx.kitchenOrderTicket.findMany({ where: { businessId: doc.businessId, documentId: id } });
      const stages = ['NEW', 'ACCEPTED', 'PREPARING', 'READY', 'SERVED'];
      const active = tickets.filter(t => t.status !== 'CANCELLED');
      const status = doc.status === 'CANCELLED' || (tickets.length && !active.length) ? 'CANCELLED'
        : active.length ? stages[Math.min(...active.map(t => stages.indexOf(t.status)))] : doc.status;
      return { id: doc.id, businessId: doc.businessId, branchId: doc.branchId, orderNumber: doc.docNo ?? doc.id, tableNumber: table?.name ?? '',
        status, version: doc.version, subtotal: Number(doc.taxableTotal), tax: Number(doc.grandTotal.minus(doc.taxableTotal)), grandTotal: Number(doc.grandTotal), createdAt: doc.createdAt.toISOString(),
        items: doc.lines.map(l => ({ menuItem: { id: l.variantId, name: l.variant.item.name, description: '', price: Number(l.unitPrice), category: 'Menu' }, quantity: Number(l.qty), instructions: l.note })) };
    });
  }
}
