import { publishBusinessNotification } from '../business-notifications/publish-business-notification';
import { HttpStatus, Injectable } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { v7 as uuidv7 } from 'uuid';
import { TenantPrismaService } from '../../database/tenant-prisma.service';
import { PrismaService } from '../../database/prisma.service';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';
import { RestaurantService } from './restaurant.service';
import { ConfirmDiningAddition, DiningTableQuery, QuoteDiningAddition, SubmitDiningOrder } from './dining.dto';
import { isSoldOutToday } from './sold-out';
import { additionBlockReason, applyDiningAddition, quoteDiningAddition } from './dining-additions';
import { calculateTax } from '../billing-core/tax-calculator';
import { customerMenuDetails } from './menu-item-details';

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

    const isCafe = (cat?: string | null, packs: Array<{ pack: string }> = []) =>
      packs.some(p => p.pack === 'CAFE') || /cafe|café|coffee|bakery|tea/i.test(cat ?? '');

    const branchItems = branches.map(b => ({
      id: b.id,
      branchId: b.id,
      businessId: b.businessId,
      name: b.business.name,
      branchName: b.name,
      category: b.business.category || 'Café & Restaurant',
      businessType: isCafe(b.business.category, b.business.industryPacks) ? 'CAFE' : 'RESTAURANT',
      address: [b.addressLine1, b.addressLine2, b.city].filter(Boolean).join(', '),
      city: b.city,
      phone: b.phone,
      latitude: b.latitude !== null ? Number(b.latitude) : null,
      longitude: b.longitude !== null ? Number(b.longitude) : null,
      lane: b.addressLine2 || b.city || null,
    }));
    return { items: branchItems };
  }

  private async branch(tx: Prisma.TransactionClient, businessId: string, branchId?: string) {
    const branch = await tx.branch.findFirst({
      where: { ...(branchId ? { id: branchId } : {}), businessId, isActive: true, deletedAt: null,
        business: { status: 'ACTIVE', deletedAt: null } },
      orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
      include: { business: true },
    });
    return branch ?? missing('Business branch is not available');
  }

  private async table(tx: Prisma.TransactionClient, q: DiningTableQuery & { branchId: string }) {
    if (!q.tableId && !q.table) return missing('Invalid table QR code');
    const tableId = q.tableId;
    const tableParam = q.table ? q.table.trim() : '';
    const where = { businessId: q.businessId, branchId: q.branchId, isActive: true, status: { in: ['AVAILABLE' as const, 'OCCUPIED' as const] } };
    if (tableId) return await tx.diningTable.findFirst({ where: { ...where, id: tableId } }) ?? missing('Table QR code is inactive or invalid');

    // Never match by "contains": T1 must not resolve to T10.
    const tables = await tx.diningTable.findMany({ where });
    const plain = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, '');
    const number = (value: string) => Number(value.match(/\d+/)?.[0] ?? NaN);
    const wanted = plain(tableParam);
    const exact = tables.find((table) => plain(table.code) === wanted || plain(table.name) === wanted);
    const byNumber = /^\d+$/.test(wanted) ? tables.filter((table) => !table.parentTableId && number(table.code) === Number(wanted)) : [];
    return exact ?? (byNumber.length === 1 ? byNumber[0]! : missing('Table QR code is inactive or invalid'));
  }

  async menu(businessIdOrSlug: string, branchId?: string, q?: DiningTableQuery, viewerId?: string) {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(businessIdOrSlug);
    let businessId = businessIdOrSlug;
    if (!isUuid) {
      const b = await this.prisma.business.findFirst({
        where: { slug: businessIdOrSlug, status: 'ACTIVE', deletedAt: null },
        select: { id: true }
      });
      if (b) {
        businessId = b.id;
      } else {
        // Also check if slug matches a HotelProperty
        const prop = await this.prisma.hotelProperty.findFirst({
          where: { slug: businessIdOrSlug },
          select: { businessId: true }
        });
        if (prop) {
          businessId = prop.businessId;
        } else {
          missing('Business not found');
        }
      }
    } else {
      // If UUID passed doesn't match a business, check if it was a propertyId
      const exists = await this.prisma.business.findUnique({
        where: { id: businessId },
        select: { id: true }
      });
      if (!exists) {
        const prop = await this.prisma.hotelProperty.findUnique({
          where: { id: businessId },
          select: { businessId: true }
        });
        if (prop) {
          businessId = prop.businessId;
        }
      }
    }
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
          return channels.some(c => typeof c === 'string' && /dine[- ]?in/i.test(c));
        };
        if (!channelAllowed(categoryDetails.availableChannels)) return [];
        if (!channelAllowed(details.availableChannels)) return [];
        const rawPrice = v.prices.find(p => p.unitId === v.item.baseUnitId)?.price
          ?? (details.discountedPrice ? new Prisma.Decimal(details.discountedPrice as string) : null)
          ?? (details.sellingPrice ? new Prisma.Decimal(details.sellingPrice as string) : null)
          ?? v.item.mrp;
        if (rawPrice === null || rawPrice === undefined) return [];
        const price = rawPrice;
        const tax = calculateTax({ quantity: 1, unitPrice: price, taxRate: v.item.taxRate?.rate ?? 0,
          cessRate: v.item.taxRate?.cess ?? 0, priceIncludesTax: v.item.priceIncludesTax, intraState: true,
          exempt: taxProfile?.registration === 'COMPOSITION' || (v.item.taxRate?.isExempt ?? false) });
        // Item is available if marked active and not explicitly marked unavailable by the owner
        const isAvailable = Boolean(v.item.isActive && !isSoldOutToday(details) && details.isAvailable !== false && details.available !== false && details.status !== 'Unavailable');
        const imageUrl = (details.image as string) || (details.imageUrl as string) || (details.photo as string) || '';
        return [{ id: v.id, variantId: v.id, itemId: v.itemId, categoryId: v.item.categoryId, unitId: v.item.baseUnitId,
          name: v.name === 'Default' ? v.item.name : `${v.item.name} (${v.name})`, category: v.item.category?.name ?? 'Menu',
          price: Number(tax.lineTotal), isVeg: v.item.isVeg, isAvailable,
          isSwitchEligible: Boolean(v.item.isSwitchEligible && v.item.switchApproved),
          description: (details.description as string) || (v.item.shortName ?? ''), imageUrl,
          ...customerMenuDetails(details, v.item),
          // Compare prices on the same tax basis as the charged menu price.
          originalPrice: details.sellingPrice && Number(details.sellingPrice) > 0
            ? Number(calculateTax({ quantity: 1, unitPrice: new Prisma.Decimal(String(details.sellingPrice)),
                taxRate: v.item.taxRate?.rate ?? 0, cessRate: v.item.taxRate?.cess ?? 0,
                priceIncludesTax: v.item.priceIncludesTax, intraState: true,
                exempt: taxProfile?.registration === 'COMPOSITION' || (v.item.taxRate?.isExempt ?? false) }).lineTotal)
            : null,
        }];
      });
      // Highlighted items lead the menu; the app's cafe page previews the first few.
      items.sort((a, b) => Number(b.isHighlight) - Number(a.isHighlight));
      // Query recent settled bills / visits for this business & customer
      // Bills are personal: only the signed-in customer's own visits are returned.
      const settledDocs = (!viewerId ? [] : await (tx.salesDocument as any).findMany({
        where: {
          customerId: viewerId,
          businessId,
          branchId: effectiveBranchId,
          status: { in: ['PAID', 'FINALIZED'] }
        },
        orderBy: { createdAt: 'desc' },
        take: 30,
        include: {
          lines: {
            include: {
              variant: {
                include: { item: true }
              }
            }
          }
        }
      })) as any[];

      // Resolve original customer names and phone numbers from user records
      const customerIds = [...new Set(settledDocs.map((d: any) => d.customerId).filter(Boolean))] as string[];
      const customerUsers = customerIds.length > 0
        ? await tx.user.findMany({
            where: { id: { in: customerIds } },
            select: { id: true, name: true, phone: true }
          })
        : [];
      const userMap = new Map(customerUsers.map((u) => [u.id, u]));

      const visits = settledDocs.map((d: any, index: number) => {
        const docLines: any[] = d.lines || [];
        const matchedUser = d.customerId ? userMap.get(d.customerId) : null;
        return {
          id: d.id,
          visitNumber: settledDocs.length - index,
          invoiceNo: d.docNo || `INV-${d.id.slice(0, 8).toUpperCase()}`,
          date: d.createdAt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
          time: d.createdAt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }),
          dateTime: d.createdAt.toISOString(),
          tableName: table?.name || 'Table 1',
          customerId: d.customerId || null,
          customerName: matchedUser?.name || 'Valued Guest',
          customerPhone: matchedUser?.phone || '',
          grandTotal: Number(d.grandTotal),
          subtotal: Number(d.subtotal),
          tax: Number(d.cgst.plus(d.sgst)),
          paymentMode: 'PAID',
          status: 'SUCCESS',
          items: docLines.map((l: any) => ({
            name: l.variant?.item?.name || 'Café Item',
            qty: Number(l.qty),
            price: Number(l.unitPrice),
            lineTotal: Number(l.lineTotal)
          }))
        };
      });

      return { businessId, branchId: effectiveBranchId, businessName: branch.business.name, branchName: branch.name,
        address: [branch.addressLine1, branch.addressLine2, branch.city].filter(Boolean).join(', '),
        phone: branch.phone, tableId: table?.id, tableNumber: table?.name, items,
        totalVisits: visits.length, visitingHistory: visits };
    });
  }

  async quoteCoupon(dto: SubmitDiningOrder) {
    if (!dto.couponCode?.trim()) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Enter a promo code', HttpStatus.BAD_REQUEST);
    return this.db.forTenant(dto.businessId, async tx => {
      const branch = await this.branch(tx, dto.businessId, dto.branchId);
      const tax = await tx.businessTaxProfile.findFirst({ where: { businessId: dto.businessId, effectiveTo: null }, orderBy: { effectiveFrom: 'desc' } });
      const variants = await tx.itemVariant.findMany({ where: { businessId: dto.businessId, id: { in: dto.items.map((item) => item.variantId) } }, select: { id: true, item: { select: { baseUnitId: true } } } });
      if (variants.length !== new Set(dto.items.map((item) => item.variantId)).size) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'An item is no longer available', HttpStatus.BAD_REQUEST);
      const priced = await this.restaurant.priceOrderWithin(tx, dto.businessId, { branchId: dto.branchId, placeOfSupply: tax?.stateCode || branch.state?.slice(0, 2) || '21', couponCode: dto.couponCode!, lines: dto.items.map((item) => ({ variantId: item.variantId, unitId: variants.find((variant) => variant.id === item.variantId)!.item.baseUnitId, quantity: String(item.quantity) })) });
      const sum = (field: 'gross' | 'lineTotal' | 'cgst' | 'sgst' | 'igst' | 'cess') => priced.prepared.reduce((total, line) => total.plus(line.tax[field]), new Prisma.Decimal(0));
      return { businessId: dto.businessId, code: priced.coupon!.code, subtotal: sum('gross').toFixed(2), discountAmount: priced.couponAmount.toFixed(2), tax: sum('cgst').plus(sum('sgst')).plus(sum('igst')).plus(sum('cess')).toFixed(2), totalAfterDiscount: sum('lineTotal').toFixed(2) };
    });
  }

  async submit(userId: string, key: string, dto: SubmitDiningOrder) {
    if (!key || key.length > 128) throw new DomainException(ErrorCode.IDEMPOTENCY_KEY_REQUIRED, 'A valid Idempotency-Key is required', HttpStatus.BAD_REQUEST);
    const payloadHash = createHash('sha256').update(JSON.stringify({ businessId: dto.businessId, branchId: dto.branchId, tableId: dto.tableId ?? null, table: dto.table ?? null, couponCode: dto.couponCode?.trim().toUpperCase() ?? null, items: dto.items.map(i => ({ variantId: i.variantId, quantity: i.quantity, note: i.note ?? null })) })).digest('hex');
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
      const branch = await this.branch(tx, dto.businessId, dto.branchId);
      const table = await this.table(tx, dto);
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${table.id}, 0))`;
      await this.table(tx, dto);
      const tax = await tx.businessTaxProfile.findFirst({ where: { businessId: dto.businessId, effectiveTo: null }, orderBy: { effectiveFrom: 'desc' } });
      const placeOfSupply = tax?.stateCode || branch?.state?.slice(0, 2) || '21';
      const variants = await tx.itemVariant.findMany({ where: { businessId: dto.businessId, id: { in: dto.items.map(i => i.variantId) }, item: { isActive: true } }, include: { item: true } });
      const stations = await tx.kitchenStation.findMany({ where: { businessId: dto.businessId, branchId: dto.branchId, isActive: true } });
      const isUnavailable = variants.some(v => {
        const menu = ((v.attributes as Record<string, Prisma.JsonValue>)?.menu ?? {}) as Record<string, Prisma.JsonValue>;
        const isStationInactive = Boolean(
          v.item.kitchenStationId &&
          stations.length > 0 &&
          !stations.some(s => s.id === v.item.kitchenStationId && s.isActive)
        );
        if (!v.item.isActive || isStationInactive || isSoldOutToday(menu) || menu.isAvailable === false || menu.available === false) return true;
        if (Array.isArray(menu.availableChannels) && menu.availableChannels.length > 0 && !menu.availableChannels.includes('Dine-in')) return true;
        return false;
      });
      if (variants.length !== new Set(dto.items.map(i => i.variantId)).size || isUnavailable) {
        throw new DomainException(ErrorCode.VALIDATION_FAILED, 'One or more items are unavailable', HttpStatus.CONFLICT);
      }
      let session = await tx.tableSession.findFirst({ where: { businessId: dto.businessId, tableId: table.id, status: 'OPEN' } });
      if (!session) session = await tx.tableSession.create({ data: { id: uuidv7(), businessId: dto.businessId, branchId: dto.branchId, tableId: table.id, guestCount: 1, openedBy: userId } });
      await tx.diningTable.update({ where: { id: table.id }, data: { status: 'OCCUPIED' } });
      const document = await this.restaurant.createOrderWithin(tx, dto.businessId, userId, createHash('sha256').update(orderKey).digest('hex'), {
        branchId: dto.branchId, tableSessionId: session.id, placeOfSupply, ...(dto.couponCode ? { couponCode: dto.couponCode } : {}),
        lines: dto.items.map(i => ({ variantId: i.variantId, unitId: variants.find(v => v.id === i.variantId)!.item.baseUnitId, quantity: String(i.quantity), ...(i.note || dto.notes ? { note: i.note || dto.notes } : {}) })),
      }, userId);
      await this.restaurant.sendToKitchenWithin(tx, dto.businessId, userId, document.id);
      const user = await tx.user.findUnique({ where: { id: userId }, select: { name: true, phone: true } }).catch(() => null);
      const resolvedCustomerName = dto.customerName?.trim() || user?.name || 'Dine-in Guest';
      const resolvedCustomerPhone = dto.customerPhone?.trim() || user?.phone || '';
      await tx.outboxEvent.create({
        data: {
          id: uuidv7(),
          businessId: dto.businessId,
          branchId: dto.branchId,
          eventType: 'restaurant.customer.submitted',
          aggregateId: document.id,
          payload: {
            payloadHash,
            customerName: resolvedCustomerName,
            customerPhone: resolvedCustomerPhone,
            tableId: table.id,
            tableName: table.name,
            tableCode: table.code,
            source: 'QR_TABLE',
            couponCode: dto.couponCode?.trim().toUpperCase() ?? null,
            discountAmount: Number(document.discountTotal),
          },
        },
      });
      await publishBusinessNotification(tx, {businessId:dto.businessId,sourceKey:`cafe-order:${document.id}`,kind:'CAFE',title:'New app order',message:`${resolvedCustomerName} placed order ${document.docNo} ? Table ${table.name} ? INR ${document.grandTotal.toFixed(2)}.`,actionPath:'/restaurant/live-orders'});
      return document;
    });
    return this.order(userId, result.id);
  }

  private async additionBusiness(userId: string, id: string) {
    return (await this.db.forCustomer(userId, tx => tx.salesDocument.findFirst({ where: { id, customerId: userId, docType: 'ORDER' }, select: { businessId: true } })) ?? missing('Order not found')).businessId;
  }

  async quoteAddition(userId: string, id: string, dto: QuoteDiningAddition) {
    const businessId = await this.additionBusiness(userId, id);
    return this.db.forTenant(businessId, tx => quoteDiningAddition(tx, this.restaurant, userId, businessId, id, dto.items));
  }

  async addItems(userId: string, id: string, key: string, dto: ConfirmDiningAddition) {
    if (!key?.trim() || key.length > 128) throw new DomainException(ErrorCode.IDEMPOTENCY_KEY_REQUIRED, 'A valid Idempotency-Key is required', HttpStatus.BAD_REQUEST);
    const businessId = await this.additionBusiness(userId, id);
    await this.db.forTenant(businessId, tx => applyDiningAddition(tx, this.restaurant, userId, businessId, id, key, dto));
    return this.order(userId, id);
  }

  async order(userId: string, id: string) {
    const identity = await this.db.forCustomer(userId, tx => tx.salesDocument.findFirst({ where: { id, customerId: userId, docType: 'ORDER' }, select: { businessId: true } })) ?? missing('Order not found');
    return this.db.forTenant(identity.businessId, async tx => {
      const doc = await tx.salesDocument.findFirst({ where: { id, businessId: identity.businessId, customerId: userId, docType: 'ORDER' }, include: { discounts: true, lines: { include: { variant: { include: { item: true } } } } } }) ?? missing('Order not found');
      const table = await tx.diningTable.findFirst({ where: { id: doc.diningTableId ?? '', businessId: doc.businessId } });
      const user = await tx.user.findUnique({ where: { id: userId }, select: { id: true, name: true, phone: true } });
      const tickets = await tx.kitchenOrderTicket.findMany({ where: { businessId: doc.businessId, documentId: id } });
      const sessionOpen = doc.tableSessionId ? Boolean(await tx.tableSession.findFirst({ where: { id: doc.tableSessionId, businessId: doc.businessId, status: 'OPEN' } })) : false;
      const additionsUnavailableReason = additionBlockReason(doc, tickets, sessionOpen);
      const stages = ['NEW', 'ACCEPTED', 'PREPARING', 'READY', 'SERVED'];
      const active = tickets.filter(t => t.status !== 'CANCELLED');
      const status = doc.status === 'CANCELLED' || (tickets.length && !active.length) ? 'CANCELLED'
        : active.length ? stages[Math.min(...active.map(t => stages.indexOf(t.status)))] : doc.status;
      return { id: doc.id, businessId: doc.businessId, branchId: doc.branchId, orderNumber: doc.docNo ?? doc.id, tableNumber: table?.name ?? '',
        tableId: doc.diningTableId, canAddItems: additionsUnavailableReason === null, additionsUnavailableReason,
        paymentMode: doc.paidTotal.gt(0) ? 'PREPAID' : 'PAY_AT_VENUE', paidTotal: doc.paidTotal.toFixed(2),
        customerId: userId, customerName: user?.name || 'Customer', customerPhone: user?.phone || '',
        status, version: doc.version, discountTotal: Number(doc.discountTotal), couponCode: doc.discounts.find((d) => d.source === 'COUPON')?.sourceRef ?? null, itemsSubtotal: Number(doc.subtotal), subtotal: Number(doc.taxableTotal), tax: Number(doc.grandTotal.minus(doc.taxableTotal)), grandTotal: Number(doc.grandTotal), createdAt: doc.createdAt.toISOString(),
        items: doc.lines.map(l => ({ menuItem: { id: l.variantId, name: l.variant.item.name, description: '', price: Number(l.unitPrice), category: 'Menu' }, quantity: Number(l.qty), instructions: l.note })) };
    });
  }
}
