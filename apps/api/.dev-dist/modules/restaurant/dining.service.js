"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DiningService = void 0;
const common_1 = require("@nestjs/common");
const node_crypto_1 = require("node:crypto");
const client_1 = require("@prisma/client");
const uuid_1 = require("uuid");
const tenant_prisma_service_1 = require("../../database/tenant-prisma.service");
const prisma_service_1 = require("../../database/prisma.service");
const domain_exception_1 = require("../../common/errors/domain.exception");
const error_codes_1 = require("../../common/errors/error-codes");
const restaurant_service_1 = require("./restaurant.service");
const tax_calculator_1 = require("../billing-core/tax-calculator");
const menu_item_details_1 = require("./menu-item-details");
const missing = (message) => { throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, message, common_1.HttpStatus.NOT_FOUND); };
let DiningService = class DiningService {
    prisma;
    db;
    restaurant;
    constructor(prisma, db, restaurant) {
        this.prisma = prisma;
        this.db = db;
        this.restaurant = restaurant;
    }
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
        const isCafe = (cat, packs = []) => packs.some(p => p.pack === 'CAFE') || /cafe|café|coffee|bakery|tea/i.test(cat ?? '');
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
    async branch(tx, businessId, branchId) {
        const branch = await tx.branch.findFirst({
            where: { ...(branchId ? { id: branchId } : {}), businessId, isActive: true, deletedAt: null,
                business: { status: 'ACTIVE', deletedAt: null } },
            orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
            include: { business: true },
        });
        return branch ?? missing('Business branch is not available');
    }
    async table(tx, q) {
        if (!q.tableId && !q.table)
            return missing('Invalid table QR code');
        const tableId = q.tableId;
        const tableParam = q.table ? q.table.trim() : '';
        const numOnly = tableParam.replace(/[^0-9]/g, '');
        return await tx.diningTable.findFirst({
            where: {
                businessId: q.businessId,
                branchId: q.branchId,
                isActive: true,
                status: { in: ['AVAILABLE', 'OCCUPIED'] },
                OR: [
                    ...(tableId ? [{ id: tableId }] : []),
                    ...(tableParam ? [
                        { code: tableParam },
                        { code: tableParam.toUpperCase() },
                        { code: tableParam.padStart(2, '0') },
                        { name: { contains: tableParam, mode: 'insensitive' } }
                    ] : []),
                    ...(numOnly ? [
                        { code: numOnly },
                        { code: numOnly.padStart(2, '0') },
                        { name: { contains: numOnly, mode: 'insensitive' } }
                    ] : [])
                ]
            }
        }) ?? missing('Table QR code is inactive or invalid');
    }
    async menu(businessIdOrSlug, branchId, q) {
        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(businessIdOrSlug);
        let businessId = businessIdOrSlug;
        if (!isUuid) {
            const b = await this.prisma.business.findFirst({
                where: { slug: businessIdOrSlug, status: 'ACTIVE', deletedAt: null },
                select: { id: true }
            });
            if (b) {
                businessId = b.id;
            }
            else {
                // Also check if slug matches a HotelProperty
                const prop = await this.prisma.hotelProperty.findFirst({
                    where: { slug: businessIdOrSlug },
                    select: { businessId: true }
                });
                if (prop) {
                    businessId = prop.businessId;
                }
                else {
                    missing('Business not found');
                }
            }
        }
        else {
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
        return this.db.forTenant(businessId, async (tx) => {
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
                const details = (v.attributes?.menu ?? {});
                const categoryDetails = (v.item.category?.details ?? {});
                const channelAllowed = (channels) => {
                    if (!Array.isArray(channels) || channels.length === 0)
                        return true;
                    return channels.some(c => typeof c === 'string' && /dine[- ]?in/i.test(c));
                };
                if (!channelAllowed(categoryDetails.availableChannels))
                    return [];
                if (!channelAllowed(details.availableChannels))
                    return [];
                const rawPrice = v.prices.find(p => p.unitId === v.item.baseUnitId)?.price
                    ?? (details.discountedPrice ? new client_1.Prisma.Decimal(details.discountedPrice) : null)
                    ?? (details.sellingPrice ? new client_1.Prisma.Decimal(details.sellingPrice) : null)
                    ?? v.item.mrp;
                if (rawPrice === null || rawPrice === undefined)
                    return [];
                const price = rawPrice;
                const tax = (0, tax_calculator_1.calculateTax)({ quantity: 1, unitPrice: price, taxRate: v.item.taxRate?.rate ?? 0,
                    cessRate: v.item.taxRate?.cess ?? 0, priceIncludesTax: v.item.priceIncludesTax, intraState: true,
                    exempt: taxProfile?.registration === 'COMPOSITION' || (v.item.taxRate?.isExempt ?? false) });
                // Item is available if marked active and not explicitly marked unavailable by the owner
                const isAvailable = Boolean(v.item.isActive && details.isAvailable !== false && details.available !== false && details.status !== 'Unavailable');
                const imageUrl = details.image || details.imageUrl || details.photo || '';
                return [{ id: v.id, variantId: v.id, itemId: v.itemId, categoryId: v.item.categoryId, unitId: v.item.baseUnitId,
                        name: v.name === 'Default' ? v.item.name : `${v.item.name} (${v.name})`, category: v.item.category?.name ?? 'Menu',
                        price: Number(tax.lineTotal), isVeg: v.item.isVeg, isAvailable,
                        isSwitchEligible: Boolean(v.item.isSwitchEligible && v.item.switchApproved),
                        description: details.description || (v.item.shortName ?? ''), imageUrl,
                        ...(0, menu_item_details_1.customerMenuDetails)(details, v.item),
                        // Compare prices on the same tax basis as the charged menu price.
                        originalPrice: details.sellingPrice && Number(details.sellingPrice) > 0
                            ? Number((0, tax_calculator_1.calculateTax)({ quantity: 1, unitPrice: new client_1.Prisma.Decimal(String(details.sellingPrice)),
                                taxRate: v.item.taxRate?.rate ?? 0, cessRate: v.item.taxRate?.cess ?? 0,
                                priceIncludesTax: v.item.priceIncludesTax, intraState: true,
                                exempt: taxProfile?.registration === 'COMPOSITION' || (v.item.taxRate?.isExempt ?? false) }).lineTotal)
                            : null, }];
            });
            // Query recent settled bills / visits for this business & customer
            const settledDocs = (await tx.salesDocument.findMany({
                where: {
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
            }));
            // Resolve original customer names and phone numbers from user records
            const customerIds = [...new Set(settledDocs.map((d) => d.customerId).filter(Boolean))];
            const customerUsers = customerIds.length > 0
                ? await tx.user.findMany({
                    where: { id: { in: customerIds } },
                    select: { id: true, name: true, phone: true }
                })
                : [];
            const userMap = new Map(customerUsers.map((u) => [u.id, u]));
            const visits = settledDocs.map((d, index) => {
                const docLines = d.lines || [];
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
                    items: docLines.map((l) => ({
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
    async quoteCoupon(dto) {
        if (!dto.couponCode?.trim())
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'Enter a promo code', common_1.HttpStatus.BAD_REQUEST);
        return this.db.forTenant(dto.businessId, async (tx) => {
            const branch = await this.branch(tx, dto.businessId, dto.branchId);
            const tax = await tx.businessTaxProfile.findFirst({ where: { businessId: dto.businessId, effectiveTo: null }, orderBy: { effectiveFrom: 'desc' } });
            const variants = await tx.itemVariant.findMany({ where: { businessId: dto.businessId, id: { in: dto.items.map((item) => item.variantId) } }, select: { id: true, item: { select: { baseUnitId: true } } } });
            if (variants.length !== new Set(dto.items.map((item) => item.variantId)).size)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'An item is no longer available', common_1.HttpStatus.BAD_REQUEST);
            const priced = await this.restaurant.priceOrderWithin(tx, dto.businessId, { branchId: dto.branchId, placeOfSupply: tax?.stateCode || branch.state?.slice(0, 2) || '21', couponCode: dto.couponCode, lines: dto.items.map((item) => ({ variantId: item.variantId, unitId: variants.find((variant) => variant.id === item.variantId).item.baseUnitId, quantity: String(item.quantity) })) });
            const sum = (field) => priced.prepared.reduce((total, line) => total.plus(line.tax[field]), new client_1.Prisma.Decimal(0));
            return { businessId: dto.businessId, code: priced.coupon.code, subtotal: sum('gross').toFixed(2), discountAmount: priced.couponAmount.toFixed(2), tax: sum('cgst').plus(sum('sgst')).plus(sum('igst')).plus(sum('cess')).toFixed(2), totalAfterDiscount: sum('lineTotal').toFixed(2) };
        });
    }
    async submit(userId, key, dto) {
        if (!key || key.length > 128)
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.IDEMPOTENCY_KEY_REQUIRED, 'A valid Idempotency-Key is required', common_1.HttpStatus.BAD_REQUEST);
        const payloadHash = (0, node_crypto_1.createHash)('sha256').update(JSON.stringify({ businessId: dto.businessId, branchId: dto.branchId, tableId: dto.tableId ?? null, table: dto.table ?? null, couponCode: dto.couponCode?.trim().toUpperCase() ?? null, items: dto.items.map(i => ({ variantId: i.variantId, quantity: i.quantity, note: i.note ?? null })) })).digest('hex');
        const orderKey = `customer:${userId}:${key}`;
        const result = await this.db.forTenant(dto.businessId, async (tx) => {
            // Serializes retries and simultaneous orders at the same table in one transaction.
            await tx.$executeRaw `SELECT pg_advisory_xact_lock(hashtextextended(${orderKey}, 0))`;
            const replay = await tx.salesDocument.findUnique({ where: { businessId_idempotencyKey: { businessId: dto.businessId, idempotencyKey: (0, node_crypto_1.createHash)('sha256').update(orderKey).digest('hex') } } });
            if (replay) {
                const event = await tx.outboxEvent.findFirst({ where: { businessId: dto.businessId, aggregateId: replay.id, eventType: 'restaurant.customer.submitted' } });
                if (event?.payload?.payloadHash !== payloadHash || replay.customerId !== userId)
                    throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'Order changed; use a new submission key', common_1.HttpStatus.CONFLICT);
                return replay;
            }
            const branch = await this.branch(tx, dto.businessId, dto.branchId);
            const table = await this.table(tx, dto);
            await tx.$executeRaw `SELECT pg_advisory_xact_lock(hashtextextended(${table.id}, 0))`;
            await this.table(tx, dto);
            const tax = await tx.businessTaxProfile.findFirst({ where: { businessId: dto.businessId, effectiveTo: null }, orderBy: { effectiveFrom: 'desc' } });
            const placeOfSupply = tax?.stateCode || branch?.state?.slice(0, 2) || '21';
            const variants = await tx.itemVariant.findMany({ where: { businessId: dto.businessId, id: { in: dto.items.map(i => i.variantId) }, item: { isActive: true } }, include: { item: true } });
            const stations = await tx.kitchenStation.findMany({ where: { businessId: dto.businessId, branchId: dto.branchId, isActive: true } });
            const isUnavailable = variants.some(v => {
                const menu = (v.attributes?.menu ?? {});
                const isStationInactive = Boolean(v.item.kitchenStationId &&
                    stations.length > 0 &&
                    !stations.some(s => s.id === v.item.kitchenStationId && s.isActive));
                if (!v.item.isActive || isStationInactive || menu.isAvailable === false || menu.available === false)
                    return true;
                if (Array.isArray(menu.availableChannels) && menu.availableChannels.length > 0 && !menu.availableChannels.includes('Dine-in'))
                    return true;
                return false;
            });
            if (variants.length !== new Set(dto.items.map(i => i.variantId)).size || isUnavailable) {
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'One or more items are unavailable', common_1.HttpStatus.CONFLICT);
            }
            let session = await tx.tableSession.findFirst({ where: { businessId: dto.businessId, tableId: table.id, status: 'OPEN' } });
            if (!session)
                session = await tx.tableSession.create({ data: { id: (0, uuid_1.v7)(), businessId: dto.businessId, branchId: dto.branchId, tableId: table.id, guestCount: 1, openedBy: userId } });
            await tx.diningTable.update({ where: { id: table.id }, data: { status: 'OCCUPIED' } });
            const document = await this.restaurant.createOrderWithin(tx, dto.businessId, userId, (0, node_crypto_1.createHash)('sha256').update(orderKey).digest('hex'), {
                branchId: dto.branchId, tableSessionId: session.id, placeOfSupply, ...(dto.couponCode ? { couponCode: dto.couponCode } : {}),
                lines: dto.items.map(i => ({ variantId: i.variantId, unitId: variants.find(v => v.id === i.variantId).item.baseUnitId, quantity: String(i.quantity), ...(i.note || dto.notes ? { note: i.note || dto.notes } : {}) })),
            }, userId);
            await this.restaurant.sendToKitchenWithin(tx, dto.businessId, userId, document.id);
            const user = await tx.user.findUnique({ where: { id: userId }, select: { name: true, phone: true } }).catch(() => null);
            const resolvedCustomerName = dto.customerName?.trim() || user?.name || 'Dine-in Guest';
            const resolvedCustomerPhone = dto.customerPhone?.trim() || user?.phone || '';
            await tx.outboxEvent.create({
                data: {
                    id: (0, uuid_1.v7)(),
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
            return document;
        });
        return this.order(userId, result.id);
    }
    async order(userId, id) {
        const identity = await this.db.forCustomer(userId, tx => tx.salesDocument.findFirst({ where: { id, customerId: userId, docType: 'ORDER' }, select: { businessId: true } })) ?? missing('Order not found');
        return this.db.forTenant(identity.businessId, async (tx) => {
            const doc = await tx.salesDocument.findFirst({ where: { id, businessId: identity.businessId, customerId: userId, docType: 'ORDER' }, include: { discounts: true, lines: { include: { variant: { include: { item: true } } } } } }) ?? missing('Order not found');
            const table = await tx.diningTable.findFirst({ where: { id: doc.diningTableId ?? '', businessId: doc.businessId } });
            const user = await tx.user.findUnique({ where: { id: userId }, select: { id: true, name: true, phone: true } });
            const tickets = await tx.kitchenOrderTicket.findMany({ where: { businessId: doc.businessId, documentId: id } });
            const stages = ['NEW', 'ACCEPTED', 'PREPARING', 'READY', 'SERVED'];
            const active = tickets.filter(t => t.status !== 'CANCELLED');
            const status = doc.status === 'CANCELLED' || (tickets.length && !active.length) ? 'CANCELLED'
                : active.length ? stages[Math.min(...active.map(t => stages.indexOf(t.status)))] : doc.status;
            return { id: doc.id, businessId: doc.businessId, branchId: doc.branchId, orderNumber: doc.docNo ?? doc.id, tableNumber: table?.name ?? '',
                customerId: userId, customerName: user?.name || 'Customer', customerPhone: user?.phone || '',
                status, version: doc.version, discountTotal: Number(doc.discountTotal), couponCode: doc.discounts.find((d) => d.source === 'COUPON')?.sourceRef ?? null, itemsSubtotal: Number(doc.subtotal), subtotal: Number(doc.taxableTotal), tax: Number(doc.grandTotal.minus(doc.taxableTotal)), grandTotal: Number(doc.grandTotal), createdAt: doc.createdAt.toISOString(),
                items: doc.lines.map(l => ({ menuItem: { id: l.variantId, name: l.variant.item.name, description: '', price: Number(l.unitPrice), category: 'Menu' }, quantity: Number(l.qty), instructions: l.note })) };
        });
    }
};
exports.DiningService = DiningService;
exports.DiningService = DiningService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService, tenant_prisma_service_1.TenantPrismaService, restaurant_service_1.RestaurantService])
], DiningService);
//# sourceMappingURL=dining.service.js.map