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
exports.RestaurantService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const uuid_1 = require("uuid");
const domain_exception_1 = require("../../common/errors/domain.exception");
const error_codes_1 = require("../../common/errors/error-codes");
const tenant_prisma_service_1 = require("../../database/tenant-prisma.service");
const coupon_rules_1 = require("../phase7/coupon.rules");
const tax_calculator_1 = require("../billing-core/tax-calculator");
const zero = () => new client_1.Prisma.Decimal(0);
let RestaurantService = class RestaurantService {
    db;
    constructor(db) {
        this.db = db;
    }
    async resolveBranchId(tx, businessId, branchId) {
        if (branchId) {
            const branch = await tx.branch.findFirst({ where: { id: branchId, businessId, isActive: true, deletedAt: null } });
            if (!branch)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Active branch not found', common_1.HttpStatus.NOT_FOUND);
            return branchId;
        }
        const branch = await tx.branch.findFirst({ where: { businessId, isActive: true, deletedAt: null }, orderBy: { createdAt: 'asc' } });
        if (!branch)
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Active branch not found', common_1.HttpStatus.NOT_FOUND);
        return branch.id;
    }
    provision(businessId, dto) {
        return this.db.forTenant(businessId, async (tx) => {
            const branch = await tx.branch.findFirst({ where: { id: dto.branchId, businessId, isActive: true, deletedAt: null } });
            if (!branch)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Active branch not found', common_1.HttpStatus.NOT_FOUND);
            await tx.businessIndustryPack.upsert({ where: { businessId_pack: { businessId, pack: 'RESTAURANT' } }, create: { id: (0, uuid_1.v7)(), businessId, pack: 'RESTAURANT', settings: { tableService: true, kitchenRouting: true } }, update: { enabled: true } });
            for (const name of dto.stations) {
                const normalized = name.trim();
                const exists = await tx.kitchenStation.findFirst({ where: { businessId, branchId: dto.branchId, name: normalized } });
                if (!exists)
                    await tx.kitchenStation.create({ data: { id: (0, uuid_1.v7)(), businessId, branchId: dto.branchId, name: normalized } });
            }
            for (const table of dto.tables) {
                await tx.diningTable.upsert({ where: { businessId_branchId_code: { businessId, branchId: dto.branchId, code: table.code.toUpperCase() } }, create: { id: (0, uuid_1.v7)(), businessId, branchId: dto.branchId, code: table.code.toUpperCase(), name: table.name.trim(), area: table.area?.trim() ?? null, capacity: table.capacity }, update: { name: table.name.trim(), area: table.area?.trim() ?? null, capacity: table.capacity, isActive: true } });
            }
            await tx.outboxEvent.create({ data: { id: (0, uuid_1.v7)(), businessId, branchId: dto.branchId, eventType: 'restaurant.provisioned', aggregateId: dto.branchId, payload: { tables: dto.tables.length, stations: dto.stations.length } } });
            return this.setupWithin(tx, businessId, dto.branchId);
        });
    }
    setup(businessId, branchId) {
        return this.db.forTenant(businessId, async (tx) => {
            const bId = await this.resolveBranchId(tx, businessId, branchId);
            return this.setupWithin(tx, businessId, bId);
        });
    }
    async setupWithin(tx, businessId, branchId) {
        return {
            tables: await tx.diningTable.findMany({ where: { businessId, branchId, isActive: true }, orderBy: [{ area: 'asc' }, { code: 'asc' }] }),
            stations: await tx.kitchenStation.findMany({ where: { businessId, branchId, isActive: true }, orderBy: { name: 'asc' } }),
            sessions: await tx.tableSession.findMany({ where: { businessId, branchId, status: 'OPEN' }, orderBy: { openedAt: 'asc' } })
        };
    }
    listTables(businessId, branchId) {
        return this.db.forTenant(businessId, async (tx) => {
            const bId = await this.resolveBranchId(tx, businessId, branchId);
            const tables = await tx.diningTable.findMany({
                where: { businessId, branchId: bId, isActive: true },
                orderBy: [{ area: 'asc' }, { code: 'asc' }]
            });
            const sessions = await tx.tableSession.findMany({
                where: { businessId, branchId: bId, status: 'OPEN' },
                orderBy: { openedAt: 'asc' }
            });
            const openDocs = await tx.salesDocument.findMany({
                where: {
                    businessId,
                    branchId: bId,
                    diningTableId: { in: tables.map((t) => t.id) },
                    status: 'OPEN'
                },
                include: {
                    lines: {
                        include: {
                            variant: {
                                include: { item: true }
                            }
                        }
                    }
                },
                orderBy: { createdAt: 'desc' }
            });
            // Resolve original customer names and phone numbers from user records + QR submission metadata
            const customerIds = [...new Set(openDocs.map((d) => d.customerId).filter(Boolean))];
            const customerUsers = customerIds.length > 0
                ? await tx.user.findMany({
                    where: { id: { in: customerIds } },
                    select: { id: true, name: true, phone: true }
                })
                : [];
            const userMap = new Map(customerUsers.map((u) => [u.id, u]));
            const openDocIds = openDocs.map((d) => d.id);
            const qrEvents = openDocIds.length > 0
                ? await tx.outboxEvent.findMany({
                    where: { businessId, aggregateId: { in: openDocIds }, eventType: 'restaurant.customer.submitted' },
                    select: { aggregateId: true, payload: true },
                })
                : [];
            const qrEventMap = new Map(qrEvents.map((e) => [e.aggregateId, (e.payload || {})]));
            return tables.map((t) => {
                const session = sessions.find((s) => s.tableId === t.id);
                const openDoc = openDocs.find((d) => d.diningTableId === t.id || (session && d.tableSessionId === session.id));
                let activeOrder = null;
                if (openDoc) {
                    const matchedUser = openDoc.customerId ? userMap.get(openDoc.customerId) : null;
                    const qrMeta = qrEventMap.get(openDoc.id);
                    activeOrder = {
                        id: openDoc.id,
                        documentId: openDoc.id,
                        kotId: openDoc.docNo || `#ORD-${openDoc.id.slice(-4).toUpperCase()}`,
                        openedAt: (session?.openedAt || openDoc.createdAt).toISOString(),
                        time: openDoc.createdAt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
                        guestCount: session?.guestCount || t.capacity,
                        customerId: openDoc.customerId || null,
                        customerName: qrMeta?.customerName || matchedUser?.name || 'Walk-in Guest',
                        customerPhone: qrMeta?.customerPhone || matchedUser?.phone || '',
                        orderSource: qrMeta ? 'QR_TABLE' : 'STAFF',
                        items: openDoc.lines.map((l) => ({
                            id: l.id,
                            variantId: l.variantId,
                            name: l.variant?.item?.name || 'Item',
                            qty: Number(l.qty),
                            price: Number(l.unitPrice),
                            total: Number(l.lineTotal)
                        })),
                        subtotal: Number(openDoc.subtotal),
                        tax: Number(openDoc.cgst.plus(openDoc.sgst).plus(openDoc.igst).plus(openDoc.cess)),
                        discountAmount: Number(openDoc.discountTotal),
                        couponCode: qrMeta?.couponCode || null,
                        total: Number(openDoc.grandTotal)
                    };
                }
                return {
                    ...t,
                    status: openDoc || session || t.status === 'OCCUPIED'
                        ? 'OCCUPIED'
                        : t.status === 'RESERVED'
                            ? 'RESERVED'
                            : 'AVAILABLE',
                    activeSession: session || null,
                    activeOrder
                };
            });
        });
    }
    createTable(businessId, dto) {
        return this.db.forTenant(businessId, async (tx) => {
            const bId = await this.resolveBranchId(tx, businessId, dto.branchId);
            let code = (dto.code || dto.name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 10)).toUpperCase();
            if (!code)
                code = `T${Date.now().toString().slice(-4)}`;
            const existing = await tx.diningTable.findFirst({
                where: { businessId, branchId: bId, code }
            });
            if (existing) {
                if (!existing.isActive) {
                    return tx.diningTable.update({
                        where: { id: existing.id },
                        data: {
                            isActive: true,
                            name: dto.name.trim(),
                            capacity: dto.capacity || 4,
                            area: dto.area?.trim() || 'Main Floor',
                            status: 'AVAILABLE'
                        }
                    });
                }
                code = `${code}_${Math.floor(Math.random() * 90 + 10)}`;
            }
            return tx.diningTable.create({
                data: {
                    id: (0, uuid_1.v7)(),
                    businessId,
                    branchId: bId,
                    code,
                    name: dto.name.trim(),
                    capacity: dto.capacity || 4,
                    area: dto.area?.trim() || 'Main Floor',
                    status: 'AVAILABLE',
                    isActive: true
                }
            });
        });
    }
    updateTableStatus(businessId, tableId, status) {
        return this.db.forTenant(businessId, async (tx) => {
            const table = await tx.diningTable.findFirst({ where: { id: tableId, businessId, isActive: true } });
            if (!table)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Table not found', common_1.HttpStatus.NOT_FOUND);
            const upper = (status || '').toUpperCase();
            let dbStatus = 'AVAILABLE';
            if (upper === 'OCCUPIED')
                dbStatus = 'OCCUPIED';
            else if (upper === 'RESERVED')
                dbStatus = 'RESERVED';
            else if (upper === 'OUT_OF_SERVICE' || upper === 'CLEANING')
                dbStatus = 'OUT_OF_SERVICE';
            else
                dbStatus = 'AVAILABLE';
            if (dbStatus === 'AVAILABLE') {
                await tx.salesDocument.updateMany({
                    where: { businessId, diningTableId: tableId, status: 'OPEN' },
                    data: { status: 'PAID' }
                });
            }
            return tx.diningTable.update({
                where: { id: tableId },
                data: { status: dbStatus }
            });
        });
    }
    async settleBill(businessId, actorId, dto) {
        return this.db.forTenant(businessId, async (tx) => {
            const { tableId, invoiceNo, grandTotal, paymentMode, customerPhone, customerName, branchId } = dto;
            const bId = await this.resolveBranchId(tx, businessId, branchId);
            if (tableId) {
                const openDoc = await tx.salesDocument.findFirst({
                    where: { businessId, diningTableId: tableId, status: 'OPEN' },
                    orderBy: { createdAt: 'desc' }
                });
                if (openDoc) {
                    let customerId = openDoc.customerId;
                    if (!customerId && customerPhone) {
                        const cleanPhone = String(customerPhone).replace(/\D/g, '');
                        const matchedUser = await tx.user.findFirst({
                            where: {
                                OR: [
                                    { phone: String(customerPhone).trim() },
                                    ...(cleanPhone.length >= 10 ? [{ phone: `+91${cleanPhone.slice(-10)}` }] : [])
                                ]
                            }
                        });
                        if (matchedUser)
                            customerId = matchedUser.id;
                    }
                    await tx.salesDocument.update({
                        where: { id: openDoc.id },
                        data: {
                            status: 'PAID',
                            docNo: invoiceNo || openDoc.docNo,
                            paidTotal: new client_1.Prisma.Decimal(grandTotal || Number(openDoc.grandTotal)),
                            balanceDue: new client_1.Prisma.Decimal(0),
                            ...(customerId ? { customerId } : {})
                        }
                    });
                }
                await tx.diningTable.updateMany({
                    where: { id: tableId, businessId },
                    data: { status: 'AVAILABLE' }
                });
            }
            return { success: true, invoiceNo };
        });
    }
    async listBills(businessId, branchId) {
        return this.db.forTenant(businessId, async (tx) => {
            const bId = await this.resolveBranchId(tx, businessId, branchId);
            const tables = await tx.diningTable.findMany({ where: { businessId, branchId: bId } });
            const tableMap = new Map(tables.map((t) => [t.id, t.name]));
            const docs = (await tx.salesDocument.findMany({
                where: {
                    businessId,
                    branchId: bId,
                    status: { in: ['PAID', 'FINALIZED'] }
                },
                orderBy: { createdAt: 'desc' },
                take: 100,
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
            const customerIds = [...new Set(docs.map((d) => d.customerId).filter(Boolean))];
            const customerUsers = customerIds.length > 0
                ? await tx.user.findMany({
                    where: { id: { in: customerIds } },
                    select: { id: true, name: true, phone: true }
                })
                : [];
            const userMap = new Map(customerUsers.map((u) => [u.id, u]));
            return docs.map((d) => {
                const matchedUser = d.customerId ? userMap.get(d.customerId) : null;
                return {
                    id: d.id,
                    invoiceNo: d.docNo || `INV-${d.id.slice(0, 8).toUpperCase()}`,
                    date: d.createdAt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
                    time: d.createdAt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }),
                    createdAt: d.createdAt.toISOString(),
                    tableName: d.diningTableId ? (tableMap.get(d.diningTableId) || 'Dining Table') : 'Counter Sale',
                    area: 'Dine-In Floor',
                    customerId: d.customerId || null,
                    customerPhone: matchedUser?.phone || (d.customerId ? 'App Customer' : 'Walk-in Guest'),
                    customerName: matchedUser?.name || 'Walk-in Guest',
                    subtotal: Number(d.subtotal),
                    discountAmount: Number(d.discountTotal),
                    taxableAmount: Number(d.taxableTotal),
                    gstRate: 5,
                    gstAmount: Number(d.cgst.plus(d.sgst)),
                    cgstAmount: Number(d.cgst),
                    sgstAmount: Number(d.sgst),
                    grandTotal: Number(d.grandTotal),
                    paymentMode: 'PAID',
                    items: (d.lines || []).map((l) => ({
                        id: l.id,
                        name: l.variant?.item?.name || 'Item',
                        qty: Number(l.qty),
                        price: Number(l.unitPrice),
                        lineTotal: Number(l.lineTotal)
                    }))
                };
            });
        });
    }
    updateTable(businessId, tableId, dto) {
        return this.db.forTenant(businessId, async (tx) => {
            const table = await tx.diningTable.findFirst({ where: { id: tableId, businessId, isActive: true } });
            if (!table)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Table not found', common_1.HttpStatus.NOT_FOUND);
            const data = {};
            if (dto.name)
                data.name = dto.name.trim();
            if (dto.code)
                data.code = dto.code.trim().toUpperCase();
            if (dto.capacity !== undefined)
                data.capacity = Number(dto.capacity);
            if (dto.area !== undefined)
                data.area = dto.area.trim();
            if (dto.status) {
                const upper = dto.status.toUpperCase();
                if (upper === 'OCCUPIED')
                    data.status = 'OCCUPIED';
                else if (upper === 'RESERVED')
                    data.status = 'RESERVED';
                else if (upper === 'OUT_OF_SERVICE' || upper === 'CLEANING')
                    data.status = 'OUT_OF_SERVICE';
                else
                    data.status = 'AVAILABLE';
            }
            return tx.diningTable.update({
                where: { id: tableId },
                data
            });
        });
    }
    deleteTable(businessId, tableId) {
        return this.db.forTenant(businessId, async (tx) => {
            const table = await tx.diningTable.findFirst({ where: { id: tableId, businessId, isActive: true } });
            if (!table)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Table not found', common_1.HttpStatus.NOT_FOUND);
            if (await tx.tableSession.count({ where: { businessId, tableId, status: 'OPEN' } }))
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'Close the active table session before deactivating this table', common_1.HttpStatus.CONFLICT);
            return tx.diningTable.update({
                where: { id: tableId },
                data: { isActive: false }
            });
        });
    }
    getTableQr(businessId, tableId) {
        return this.db.forTenant(businessId, async (tx) => {
            const table = await tx.diningTable.findFirst({ where: { id: tableId, businessId, isActive: true } });
            if (!table)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Table not found', common_1.HttpStatus.NOT_FOUND);
            const orderUrl = `heylane://dine-in/order?tableId=${table.id}&businessId=${businessId}&branchId=${table.branchId}`;
            return {
                tableId: table.id,
                tableCode: table.code,
                tableName: table.name,
                capacity: table.capacity,
                area: table.area,
                status: table.status,
                orderUrl,
                qrPayload: orderUrl
            };
        });
    }
    openTable(businessId, actorId, tableId, dto) {
        return this.db.forTenant(businessId, async (tx) => {
            const table = await tx.diningTable.findFirst({ where: { id: tableId, businessId, isActive: true } });
            if (!table)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Table not found', common_1.HttpStatus.NOT_FOUND);
            if (table.status !== 'AVAILABLE')
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'Table is not available', common_1.HttpStatus.CONFLICT);
            const session = await tx.tableSession.create({ data: { id: (0, uuid_1.v7)(), businessId, branchId: table.branchId, tableId, guestCount: dto.guestCount, openedBy: actorId } });
            await tx.diningTable.update({ where: { id: tableId }, data: { status: 'OCCUPIED' } });
            await tx.outboxEvent.create({ data: { id: (0, uuid_1.v7)(), businessId, branchId: table.branchId, eventType: 'restaurant.table.opened', aggregateId: session.id, payload: { sessionId: session.id, tableId } } });
            return session;
        });
    }
    closeTable(businessId, actorId, sessionId) {
        return this.db.forTenant(businessId, async (tx) => {
            const session = await tx.tableSession.findFirst({ where: { id: sessionId, businessId, status: 'OPEN' } });
            if (!session)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Open table session not found', common_1.HttpStatus.NOT_FOUND);
            const openDocuments = await tx.salesDocument.count({ where: { businessId, tableSessionId: sessionId, status: { in: ['OPEN', 'DRAFT', 'PARTIALLY_PAID'] } } });
            if (openDocuments)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'Settle or cancel open orders before closing the table', common_1.HttpStatus.CONFLICT);
            await tx.tableSession.update({ where: { id: sessionId }, data: { status: 'CLOSED', closedBy: actorId, closedAt: new Date() } });
            await tx.diningTable.update({ where: { id: session.tableId }, data: { status: 'AVAILABLE' } });
            return { closed: true };
        });
    }
    createOrder(businessId, actorId, idempotencyKey, dto) {
        if (!idempotencyKey || idempotencyKey.length > 128)
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.IDEMPOTENCY_KEY_REQUIRED, 'Idempotency-Key is required', common_1.HttpStatus.BAD_REQUEST);
        return this.db.forTenant(businessId, (tx) => this.createOrderWithin(tx, businessId, actorId, idempotencyKey, dto));
    }
    async priceOrderWithin(tx, businessId, dto) {
        const existingTaxProfile = await tx.businessTaxProfile.findFirst({ where: { businessId, effectiveTo: null }, orderBy: { effectiveFrom: 'desc' } });
        const branch = await tx.branch.findFirst({ where: { businessId } });
        const activeTaxProfile = existingTaxProfile ?? {
            id: (0, uuid_1.v7)(),
            businessId,
            gstin: null,
            stateCode: branch?.state?.slice(0, 2) || '21',
            registration: 'UNREGISTERED',
            eInvoiceEnabled: false,
            eWayBillEnabled: false,
            defaultPlaceOfSupply: branch?.state?.slice(0, 2) || '21',
            effectiveFrom: new Date('2020-01-01'),
            effectiveTo: null,
            createdAt: new Date(),
        };
        const variants = await tx.itemVariant.findMany({ where: { businessId, id: { in: dto.lines.map((line) => line.variantId) }, item: { isActive: true, OR: [{ categoryId: null }, { category: { isActive: true } }] } }, include: { item: { include: { taxRate: true, baseUnit: true, category: true } }, conversions: true, prices: { where: { AND: [{ OR: [{ branchId: dto.branchId }, { branchId: null }] }, { OR: [{ channel: 'DINE_IN' }, { channel: null }] }, { priceList: { isActive: true } }, { validFrom: { lte: new Date() } }, { OR: [{ validTo: null }, { validTo: { gte: new Date() } }] }] }, orderBy: [{ branchId: { sort: 'desc', nulls: 'last' } }, { channel: { sort: 'desc', nulls: 'last' } }, { validFrom: 'desc' }, { id: 'asc' }] } } });
        const byId = new Map(variants.map((v) => [v.id, v]));
        const allModifierIds = [...new Set(dto.lines.flatMap((line) => line.modifierIds ?? []))];
        const modifiers = await tx.modifier.findMany({ where: { businessId, id: { in: allModifierIds }, isActive: true } });
        if (modifiers.length !== allModifierIds.length)
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'Invalid modifier selection', common_1.HttpStatus.BAD_REQUEST);
        const modifierById = new Map(modifiers.map((m) => [m.id, m]));
        const prepared = dto.lines.map((line) => {
            const variant = byId.get(line.variantId);
            if (!variant)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Order item not found', common_1.HttpStatus.NOT_FOUND);
            const categoryDetails = (variant.item.category?.details ?? {});
            if (Array.isArray(categoryDetails.availableChannels) && categoryDetails.availableChannels.length > 0 && !categoryDetails.availableChannels.includes('Dine-in'))
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'Category is not available for dine-in', common_1.HttpStatus.CONFLICT);
            const menuDetails = (variant.attributes?.menu ?? {});
            const fallbackMenuPrice = menuDetails.discountedPrice
                ? new client_1.Prisma.Decimal(String(menuDetails.discountedPrice))
                : menuDetails.sellingPrice
                    ? new client_1.Prisma.Decimal(String(menuDetails.sellingPrice))
                    : null;
            const price = variant.prices.find(p => p.unitId === line.unitId)?.price
                ?? fallbackMenuPrice
                ?? (line.unitId === variant.item.baseUnitId ? variant.item.mrp : null);
            if (!price)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, `No dine-in price for ${variant.item.name}`, common_1.HttpStatus.CONFLICT);
            const selected = (line.modifierIds ?? []).map((id) => modifierById.get(id));
            const unitPrice = price.plus(selected.reduce((sum, modifier) => sum.plus(modifier.priceDelta), zero()));
            const qty = new client_1.Prisma.Decimal(line.quantity);
            if (!qty.isFinite() || qty.lte(0) || qty.gt(99))
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'Invalid quantity', common_1.HttpStatus.BAD_REQUEST);
            const factor = line.unitId === variant.item.baseUnitId ? new client_1.Prisma.Decimal(1) : variant.conversions.find((c) => c.unitId === line.unitId)?.factorToBase;
            if (!factor)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'Invalid sales unit', common_1.HttpStatus.BAD_REQUEST);
            const tax = (0, tax_calculator_1.calculateTax)({ quantity: qty, unitPrice, taxRate: variant.item.taxRate?.rate ?? 0, cessRate: variant.item.taxRate?.cess ?? 0, priceIncludesTax: variant.item.priceIncludesTax, intraState: activeTaxProfile.stateCode === dto.placeOfSupply, exempt: activeTaxProfile.registration === 'COMPOSITION' || (variant.item.taxRate?.isExempt ?? false) });
            return { line, variant, selected, qty, baseQty: qty.mul(factor), unitPrice, tax };
        });
        const coupon = dto.couponCode ? await (0, coupon_rules_1.resolveCoupon)(tx, businessId, dto.couponCode) : null;
        const couponAmount = coupon ? (0, coupon_rules_1.couponDiscount)(coupon, prepared.reduce((sum, line) => sum.plus(line.tax.gross), zero())) : zero();
        if (coupon) {
            const allocations = (0, coupon_rules_1.allocateCouponDiscount)(prepared.map((line) => line.tax.gross), couponAmount);
            prepared.forEach((entry, index) => {
                entry.tax = (0, tax_calculator_1.calculateTax)({ quantity: entry.qty, unitPrice: entry.unitPrice, discount: allocations[index], taxRate: entry.variant.item.taxRate?.rate ?? 0, cessRate: entry.variant.item.taxRate?.cess ?? 0, priceIncludesTax: entry.variant.item.priceIncludesTax, intraState: activeTaxProfile.stateCode === dto.placeOfSupply, exempt: activeTaxProfile.registration === 'COMPOSITION' || (entry.variant.item.taxRate?.isExempt ?? false) });
            });
        }
        return { prepared, coupon, couponAmount };
    }
    async createOrderWithin(tx, businessId, actorId, idempotencyKey, dto, customerId) {
        await tx.$executeRaw `SELECT pg_advisory_xact_lock(hashtextextended(${businessId + ':' + idempotencyKey}, 0))`;
        const replay = await tx.salesDocument.findUnique({ where: { businessId_idempotencyKey: { businessId, idempotencyKey } }, include: { lines: true } });
        if (replay) {
            if (replay.createdBy !== actorId || (customerId && replay.customerId !== customerId))
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'Idempotency key belongs to another order', common_1.HttpStatus.CONFLICT);
            return replay;
        }
        if (dto.terminalId && !await tx.billingTerminal.findFirst({ where: { id: dto.terminalId, businessId, branchId: dto.branchId, isActive: true } }))
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Billing terminal not found', common_1.HttpStatus.NOT_FOUND);
        const session = await tx.tableSession.findFirst({ where: { id: dto.tableSessionId, businessId, branchId: dto.branchId, status: 'OPEN' } });
        if (!session)
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Open table session not found', common_1.HttpStatus.NOT_FOUND);
        const { prepared, coupon, couponAmount } = await this.priceOrderWithin(tx, businessId, dto);
        const sum = (pick) => prepared.reduce((value, line) => value.plus(pick(line)), zero());
        const id = (0, uuid_1.v7)();
        const document = await tx.salesDocument.create({ data: { id, businessId, branchId: dto.branchId, terminalId: dto.terminalId ?? null, customerId: customerId ?? null, docType: client_1.SalesDocumentType.ORDER, channel: 'DINE_IN', status: client_1.SalesDocumentStatus.OPEN, diningTableId: session.tableId, tableSessionId: session.id, placeOfSupply: dto.placeOfSupply, subtotal: sum((l) => l.tax.gross), discountTotal: sum((l) => l.tax.discount), taxableTotal: sum((l) => l.tax.taxableValue), cgst: sum((l) => l.tax.cgst), sgst: sum((l) => l.tax.sgst), igst: sum((l) => l.tax.igst), cess: sum((l) => l.tax.cess), roundOff: zero(), grandTotal: sum((l) => l.tax.lineTotal), paidTotal: zero(), balanceDue: sum((l) => l.tax.lineTotal), idempotencyKey, createdBy: actorId, discounts: { create: coupon ? [{ id: (0, uuid_1.v7)(), businessId, source: 'COUPON', sourceRef: coupon.code, amount: couponAmount }] : [] }, lines: { create: prepared.map((entry) => ({ id: (0, uuid_1.v7)(), businessId, variantId: entry.variant.id, unitId: entry.line.unitId, qty: entry.qty, baseQty: entry.baseQty, mrp: entry.variant.item.mrp, unitPrice: entry.unitPrice, discount: entry.tax.discount, taxableValue: entry.tax.taxableValue, taxRate: entry.variant.item.taxRate?.rate ?? zero(), cgst: entry.tax.cgst, sgst: entry.tax.sgst, igst: entry.tax.igst, cess: entry.tax.cess, lineTotal: entry.tax.lineTotal, hsnSac: entry.variant.item.hsnSac, modifiers: entry.selected.map((m) => ({ id: m.id, name: m.name, priceDelta: m.priceDelta.toFixed(2) })), kitchenStatus: entry.variant.item.kitchenStationId ? 'NEW' : null, note: entry.line.note ?? null })) } }, include: { lines: true } });
        await tx.outboxEvent.create({ data: { id: (0, uuid_1.v7)(), businessId, branchId: dto.branchId, eventType: 'restaurant.order.opened', aggregateId: id, payload: { documentId: id, tableSessionId: session.id } } });
        return document;
    }
    sendToKitchen(businessId, actorId, documentId) {
        return this.db.forTenant(businessId, (tx) => this.sendToKitchenWithin(tx, businessId, actorId, documentId));
    }
    async sendToKitchenWithin(tx, businessId, actorId, documentId) {
        const document = await tx.salesDocument.findFirst({ where: { id: documentId, businessId, docType: 'ORDER', status: 'OPEN' }, include: { lines: { include: { variant: { include: { item: true } } } } } });
        if (!document)
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Open restaurant order not found', common_1.HttpStatus.NOT_FOUND);
        let defaultStationId = null;
        const needsFallback = document.lines.some((line) => !line.variant.item.kitchenStationId);
        if (needsFallback) {
            let station = await tx.kitchenStation.findFirst({ where: { businessId, branchId: document.branchId, isActive: true }, orderBy: { createdAt: 'asc' } });
            if (!station) {
                station = await tx.kitchenStation.create({ data: { id: (0, uuid_1.v7)(), businessId, branchId: document.branchId, name: 'Main Kitchen', isActive: true } });
            }
            defaultStationId = station.id;
        }
        const routable = document.lines.filter((line) => (line.variant.item.kitchenStationId || defaultStationId) && (line.kitchenStatus === 'NEW' || line.kitchenStatus === null));
        if (!routable.length)
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'No new kitchen lines to send', common_1.HttpStatus.CONFLICT);
        const groups = new Map();
        for (const line of routable) {
            const sid = line.variant.item.kitchenStationId || defaultStationId;
            groups.set(sid, [...(groups.get(sid) ?? []), line]);
        }
        const tickets = [];
        for (const [stationId, lines] of groups) {
            const existingTicket = await tx.kitchenOrderTicket.findFirst({ where: { businessId, documentId, stationId } });
            if (existingTicket) {
                tickets.push(existingTicket);
                continue;
            }
            const sequence = 1;
            const ticket = await tx.kitchenOrderTicket.create({ data: { id: (0, uuid_1.v7)(), businessId, branchId: document.branchId, stationId, documentId, tableSessionId: document.tableSessionId, sequence, createdBy: actorId } });
            await tx.kitchenOrderTicketLine.createMany({ data: lines.map((line) => ({ id: (0, uuid_1.v7)(), businessId, ticketId: ticket.id, salesLineId: line.id, itemName: line.variant.item.name, qty: line.qty, modifiers: line.modifiers, note: line.note })) });
            tickets.push({ ...ticket, lines: await tx.kitchenOrderTicketLine.findMany({ where: { ticketId: ticket.id } }) });
        }
        await tx.outboxEvent.create({ data: { id: (0, uuid_1.v7)(), businessId, branchId: document.branchId, eventType: 'restaurant.kot.created', aggregateId: documentId, payload: { documentId, ticketIds: tickets.map((ticket) => ticket.id) } } });
        return tickets;
    }
    kitchen(businessId, branchId, includeCompleted = false) {
        return this.db.forTenant(businessId, async (tx) => {
            const bId = await this.resolveBranchId(tx, businessId, branchId || undefined);
            const tickets = await tx.kitchenOrderTicket.findMany({ where: { businessId, branchId: bId, ...(includeCompleted ? {} : { status: { in: ['NEW', 'ACCEPTED', 'PREPARING', 'READY'] } }) }, orderBy: { createdAt: includeCompleted ? 'desc' : 'asc' }, take: 200 });
            const lines = await tx.kitchenOrderTicketLine.findMany({ where: { businessId, ticketId: { in: tickets.map(t => t.id) } } });
            const docIds = [...new Set(tickets.map(t => t.documentId))];
            const documents = docIds.length > 0 ? await tx.salesDocument.findMany({ where: { businessId, id: { in: docIds } } }) : [];
            const tables = await tx.diningTable.findMany({ where: { businessId, branchId: bId } });
            const customerIds = [...new Set(documents.map(d => d.customerId).filter(Boolean))];
            const customerUsers = customerIds.length > 0
                ? await tx.user.findMany({ where: { id: { in: customerIds } }, select: { id: true, name: true, phone: true } })
                : [];
            const userMap = new Map(customerUsers.map(u => [u.id, u]));
            const qrEvents = docIds.length > 0
                ? await tx.outboxEvent.findMany({
                    where: { businessId, aggregateId: { in: docIds }, eventType: 'restaurant.customer.submitted' },
                    select: { aggregateId: true, payload: true },
                })
                : [];
            const qrEventMap = new Map(qrEvents.map(e => [e.aggregateId, (e.payload || {})]));
            return tickets.map(t => {
                const document = documents.find(d => d.id === t.documentId);
                const table = tables.find(tb => tb.id === document?.diningTableId);
                const matchedUser = document?.customerId ? userMap.get(document.customerId) : null;
                const qrMeta = qrEventMap.get(t.documentId);
                return {
                    ...t,
                    tableId: table?.id ?? document?.diningTableId ?? null,
                    tableCode: table?.code ?? qrMeta?.tableCode ?? '',
                    tableNumber: table?.name ?? qrMeta?.tableName ?? '',
                    customerId: document?.customerId ?? null,
                    customerName: qrMeta?.customerName || matchedUser?.name || (document?.customerId ? 'App Customer' : 'Walk-in Guest'),
                    customerPhone: qrMeta?.customerPhone || matchedUser?.phone || '',
                    orderSource: qrMeta ? 'QR_TABLE' : 'STAFF',
                    total: document?.grandTotal,
                    orderNumber: document?.docNo ?? t.documentId,
                    lines: lines.filter(l => l.ticketId === t.id).map(l => ({ ...l, quantity: l.qty })),
                };
            });
        });
    }
    updateTicket(businessId, ticketId, dto) {
        return this.db.forTenant(businessId, async (tx) => {
            const ticket = await tx.kitchenOrderTicket.findFirst({ where: { id: ticketId, businessId } });
            if (!ticket)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Kitchen ticket not found', common_1.HttpStatus.NOT_FOUND);
            const status = dto.status;
            const allowed = { NEW: ['ACCEPTED', 'CANCELLED'], ACCEPTED: ['PREPARING', 'CANCELLED'], PREPARING: ['READY', 'CANCELLED'], READY: ['SERVED'], SERVED: [], CANCELLED: [] };
            if (!allowed[ticket.status].includes(status))
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, `Cannot move ticket from ${ticket.status} to ${status}`, common_1.HttpStatus.CONFLICT);
            const now = new Date();
            const updated = await tx.kitchenOrderTicket.update({ where: { id: ticketId }, data: { status, ...(status === 'ACCEPTED' ? { acceptedAt: now } : {}), ...(status === 'READY' ? { readyAt: now } : {}), ...(status === 'SERVED' ? { servedAt: now } : {}) } });
            await tx.kitchenOrderTicketLine.updateMany({ where: { ticketId }, data: { status: status === 'ACCEPTED' ? 'NEW' : status } });
            const ticketLines = await tx.kitchenOrderTicketLine.findMany({ where: { businessId, ticketId } });
            await tx.salesLine.updateMany({ where: { businessId, id: { in: ticketLines.map(line => line.salesLineId) } }, data: { kitchenStatus: status === 'ACCEPTED' ? 'NEW' : status } });
            await tx.salesDocument.updateMany({ where: { businessId, id: ticket.documentId }, data: { version: { increment: 1 } } });
            await tx.outboxEvent.create({ data: { id: (0, uuid_1.v7)(), businessId, branchId: ticket.branchId, eventType: 'restaurant.kot.status_changed', aggregateId: ticketId, payload: { ticketId, status } } });
            return updated;
        });
    }
    createModifierGroup(businessId, dto) {
        if (dto.minSelections > dto.maxSelections || (dto.selectionMode === 'SINGLE' && dto.maxSelections !== 1))
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'Invalid modifier selection bounds', common_1.HttpStatus.BAD_REQUEST);
        return this.db.forTenant(businessId, async (tx) => {
            const ingredientIds = dto.modifiers.flatMap((entry) => entry.ingredientVariantId ? [entry.ingredientVariantId] : []);
            if (ingredientIds.length) {
                const count = await tx.itemVariant.count({ where: { businessId, id: { in: ingredientIds } } });
                if (count !== new Set(ingredientIds).size)
                    throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Modifier ingredient not found', common_1.HttpStatus.NOT_FOUND);
            }
            const group = await tx.modifierGroup.create({ data: { id: (0, uuid_1.v7)(), businessId, name: dto.name.trim(), selectionMode: dto.selectionMode, minSelections: dto.minSelections, maxSelections: dto.maxSelections, isRequired: dto.isRequired } });
            await tx.modifier.createMany({ data: dto.modifiers.map((entry) => ({ id: (0, uuid_1.v7)(), businessId, groupId: group.id, name: entry.name.trim(), priceDelta: new client_1.Prisma.Decimal(entry.priceDelta), ingredientVariantId: entry.ingredientVariantId ?? null, ingredientQty: entry.ingredientQty ? new client_1.Prisma.Decimal(entry.ingredientQty) : null })) });
            return { ...group, modifiers: await tx.modifier.findMany({ where: { groupId: group.id, businessId } }) };
        });
    }
    attachModifierGroup(businessId, itemId, dto) {
        return this.db.forTenant(businessId, async (tx) => {
            const [item, group] = await Promise.all([tx.item.findFirst({ where: { id: itemId, businessId } }), tx.modifierGroup.findFirst({ where: { id: dto.groupId, businessId, isActive: true } })]);
            if (!item || !group)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Item or modifier group not found', common_1.HttpStatus.NOT_FOUND);
            return tx.itemModifierGroup.upsert({ where: { itemId_groupId: { itemId, groupId: dto.groupId } }, create: { id: (0, uuid_1.v7)(), businessId, itemId, groupId: dto.groupId, sortOrder: dto.sortOrder ?? 0 }, update: { sortOrder: dto.sortOrder ?? 0 } });
        });
    }
    upsertRecipe(businessId, dto) {
        return this.db.forTenant(businessId, async (tx) => {
            const item = await tx.item.findFirst({ where: { id: dto.itemId, businessId, kind: 'RECIPE' } });
            if (!item)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Recipe item not found', common_1.HttpStatus.NOT_FOUND);
            const ingredientIds = [...new Set(dto.lines.map((line) => line.ingredientVariantId))];
            const ingredients = await tx.itemVariant.findMany({ where: { businessId, id: { in: ingredientIds } }, include: { item: true, conversions: true } });
            if (ingredients.length !== ingredientIds.length)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Recipe ingredient not found', common_1.HttpStatus.NOT_FOUND);
            for (const line of dto.lines) {
                const ingredient = ingredients.find((entry) => entry.id === line.ingredientVariantId);
                if (line.unitId !== ingredient.item.baseUnitId && !ingredient.conversions.some((entry) => entry.unitId === line.unitId))
                    throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'Invalid ingredient unit', common_1.HttpStatus.BAD_REQUEST);
            }
            const existing = await tx.recipe.findUnique({ where: { businessId_itemId: { businessId, itemId: dto.itemId } } });
            const recipe = existing ? await tx.recipe.update({ where: { id: existing.id }, data: { yieldQty: new client_1.Prisma.Decimal(dto.yieldQuantity), version: { increment: 1 }, isActive: true } }) : await tx.recipe.create({ data: { id: (0, uuid_1.v7)(), businessId, itemId: dto.itemId, yieldQty: new client_1.Prisma.Decimal(dto.yieldQuantity) } });
            await tx.recipeLine.deleteMany({ where: { recipeId: recipe.id, businessId } });
            await tx.recipeLine.createMany({ data: dto.lines.map((line) => ({ id: (0, uuid_1.v7)(), businessId, recipeId: recipe.id, ingredientVariantId: line.ingredientVariantId, unitId: line.unitId, qty: new client_1.Prisma.Decimal(line.quantity), wastagePct: new client_1.Prisma.Decimal(line.wastagePct ?? 0) })) });
            return { ...recipe, lines: await tx.recipeLine.findMany({ where: { recipeId: recipe.id, businessId } }) };
        });
    }
    transferTable(businessId, sessionId, dto) {
        return this.db.forTenant(businessId, async (tx) => {
            const session = await tx.tableSession.findFirst({ where: { id: sessionId, businessId, status: 'OPEN' } });
            const target = await tx.diningTable.findFirst({ where: { id: dto.targetTableId, businessId, status: 'AVAILABLE', isActive: true } });
            if (!session || !target || session.branchId !== target.branchId)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'Source session or target table is unavailable', common_1.HttpStatus.CONFLICT);
            const sourceTableId = session.tableId;
            await tx.tableSession.update({ where: { id: session.id }, data: { tableId: target.id } });
            await tx.salesDocument.updateMany({ where: { businessId, tableSessionId: session.id, status: 'OPEN' }, data: { diningTableId: target.id } });
            await tx.diningTable.update({ where: { id: sourceTableId }, data: { status: 'AVAILABLE' } });
            await tx.diningTable.update({ where: { id: target.id }, data: { status: 'OCCUPIED' } });
            await tx.outboxEvent.create({ data: { id: (0, uuid_1.v7)(), businessId, branchId: session.branchId, eventType: 'restaurant.table.transferred', aggregateId: session.id, payload: { sessionId, sourceTableId, targetTableId: target.id } } });
            return { sessionId, tableId: target.id };
        });
    }
    mergeSession(businessId, targetSessionId, dto) {
        return this.db.forTenant(businessId, async (tx) => {
            const sessions = await tx.tableSession.findMany({ where: { businessId, id: { in: [targetSessionId, dto.sourceSessionId] }, status: 'OPEN' } });
            if (sessions.length !== 2 || sessions[0]?.branchId !== sessions[1]?.branchId)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'Both sessions must be open in the same branch', common_1.HttpStatus.CONFLICT);
            const source = sessions.find((entry) => entry.id === dto.sourceSessionId);
            const target = sessions.find((entry) => entry.id === targetSessionId);
            await tx.salesDocument.updateMany({ where: { businessId, tableSessionId: source.id, status: 'OPEN' }, data: { tableSessionId: target.id, diningTableId: target.tableId } });
            await tx.tableSession.update({ where: { id: source.id }, data: { status: 'CLOSED', closedAt: new Date() } });
            await tx.diningTable.update({ where: { id: source.tableId }, data: { status: 'AVAILABLE' } });
            await tx.outboxEvent.create({ data: { id: (0, uuid_1.v7)(), businessId, branchId: target.branchId, eventType: 'restaurant.sessions.merged', aggregateId: target.id, payload: { targetSessionId, sourceSessionId: source.id } } });
            return { targetSessionId, mergedSessionId: source.id };
        });
    }
    moveTableOrder(businessId, sourceTableId, targetTableId) {
        return this.db.forTenant(businessId, async (tx) => {
            if (sourceTableId === targetTableId) {
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'Choose a different target table', common_1.HttpStatus.BAD_REQUEST);
            }
            const [source, target] = await Promise.all([
                tx.diningTable.findFirst({ where: { id: sourceTableId, businessId, isActive: true } }),
                tx.diningTable.findFirst({ where: { id: targetTableId, businessId, isActive: true } }),
            ]);
            if (!source || !target) {
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Table not found', common_1.HttpStatus.NOT_FOUND);
            }
            const targetOpenDocs = await tx.salesDocument.count({
                where: { businessId, diningTableId: targetTableId, status: 'OPEN' },
            });
            const targetOpenSessions = await tx.tableSession.count({
                where: { businessId, tableId: targetTableId, status: 'OPEN' },
            });
            if (target.status === 'OCCUPIED' || targetOpenDocs > 0 || targetOpenSessions > 0) {
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'Target table is already occupied. Use Merge Order instead.', common_1.HttpStatus.CONFLICT);
            }
            await tx.tableSession.updateMany({
                where: { businessId, tableId: sourceTableId, status: 'OPEN' },
                data: { tableId: targetTableId },
            });
            await tx.salesDocument.updateMany({
                where: { businessId, diningTableId: sourceTableId, status: 'OPEN' },
                data: { diningTableId: targetTableId },
            });
            await tx.diningTable.update({ where: { id: sourceTableId }, data: { status: 'AVAILABLE' } });
            await tx.diningTable.update({ where: { id: targetTableId }, data: { status: 'OCCUPIED' } });
            return { moved: true, sourceTableId, targetTableId };
        });
    }
    mergeTableOrders(businessId, sourceTableId, targetTableId) {
        return this.db.forTenant(businessId, async (tx) => {
            if (sourceTableId === targetTableId) {
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'Choose a different table to merge with', common_1.HttpStatus.BAD_REQUEST);
            }
            const [source, target] = await Promise.all([
                tx.diningTable.findFirst({ where: { id: sourceTableId, businessId, isActive: true } }),
                tx.diningTable.findFirst({ where: { id: targetTableId, businessId, isActive: true } }),
            ]);
            if (!source || !target) {
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Table not found', common_1.HttpStatus.NOT_FOUND);
            }
            const targetSession = await tx.tableSession.findFirst({
                where: { businessId, tableId: targetTableId, status: 'OPEN' },
            });
            const sourceDocs = await tx.salesDocument.findMany({
                where: { businessId, diningTableId: sourceTableId, status: 'OPEN' },
                include: { lines: true },
                orderBy: { createdAt: 'asc' },
            });
            const targetDoc = await tx.salesDocument.findFirst({
                where: { businessId, diningTableId: targetTableId, status: 'OPEN' },
                orderBy: { createdAt: 'desc' },
            });
            if (targetDoc && sourceDocs.length > 0) {
                for (const sDoc of sourceDocs) {
                    if (sDoc.id === targetDoc.id)
                        continue;
                    await tx.salesLine.updateMany({
                        where: { businessId, documentId: sDoc.id },
                        data: { documentId: targetDoc.id },
                    });
                    await tx.kitchenOrderTicket.updateMany({
                        where: { businessId, documentId: sDoc.id },
                        data: { documentId: targetDoc.id },
                    });
                    await tx.salesDocument.update({
                        where: { id: targetDoc.id },
                        data: {
                            subtotal: targetDoc.subtotal.plus(sDoc.subtotal),
                            taxableTotal: targetDoc.taxableTotal.plus(sDoc.taxableTotal),
                            cgst: targetDoc.cgst.plus(sDoc.cgst),
                            sgst: targetDoc.sgst.plus(sDoc.sgst),
                            igst: targetDoc.igst.plus(sDoc.igst),
                            cess: targetDoc.cess.plus(sDoc.cess),
                            grandTotal: targetDoc.grandTotal.plus(sDoc.grandTotal),
                            balanceDue: targetDoc.balanceDue.plus(sDoc.balanceDue),
                        },
                    });
                    await tx.salesDocument.update({
                        where: { id: sDoc.id },
                        data: { status: 'VOID' },
                    });
                }
            }
            else if (!targetDoc && sourceDocs.length > 0) {
                await tx.salesDocument.updateMany({
                    where: { businessId, diningTableId: sourceTableId, status: 'OPEN' },
                    data: {
                        diningTableId: targetTableId,
                        ...(targetSession ? { tableSessionId: targetSession.id } : {}),
                    },
                });
            }
            await tx.tableSession.updateMany({
                where: { businessId, tableId: sourceTableId, status: 'OPEN' },
                data: { status: 'CLOSED', closedAt: new Date() },
            });
            await tx.diningTable.update({ where: { id: sourceTableId }, data: { status: 'AVAILABLE' } });
            await tx.diningTable.update({ where: { id: targetTableId }, data: { status: 'OCCUPIED' } });
            return { merged: true, sourceTableId, targetTableId };
        });
    }
    getRecipes(businessId) {
        return this.db.forTenant(businessId, async (tx) => {
            const recipes = await tx.recipe.findMany({
                where: { businessId, isActive: true },
                orderBy: { version: 'desc' },
            });
            if (!recipes.length)
                return [];
            const itemIds = recipes.map((r) => r.itemId);
            const recipeIds = recipes.map((r) => r.id);
            const [items, lines] = await Promise.all([
                tx.item.findMany({ where: { businessId, id: { in: itemIds } } }),
                tx.recipeLine.findMany({ where: { businessId, recipeId: { in: recipeIds } } }),
            ]);
            const itemMap = new Map(items.map((i) => [i.id, i]));
            const linesMap = new Map();
            for (const line of lines) {
                linesMap.set(line.recipeId, [...(linesMap.get(line.recipeId) ?? []), line]);
            }
            return recipes.map((r) => ({
                ...r,
                item: itemMap.get(r.itemId) ?? null,
                lines: linesMap.get(r.id) ?? [],
            }));
        });
    }
    getErpOutbox(businessId, branchId) {
        return this.db.forTenant(businessId, (tx) => tx.outboxEvent.findMany({
            where: {
                businessId,
                ...(branchId ? { branchId } : {}),
                eventType: { startsWith: 'restaurant.' },
            },
            orderBy: { createdAt: 'desc' },
            take: 50,
        }));
    }
    retryErpOutbox(businessId, eventId) {
        return this.db.forTenant(businessId, async (tx) => {
            const event = await tx.outboxEvent.findFirst({
                where: { id: eventId, businessId },
            });
            if (!event)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Outbox event not found', common_1.HttpStatus.NOT_FOUND);
            const updated = await tx.outboxEvent.update({
                where: { id: eventId },
                data: {
                    status: 'PENDING',
                    attempts: 0,
                    availableAt: new Date(),
                    lastError: null,
                },
            });
            return updated;
        });
    }
    getGlSummary(businessId, branchId) {
        return this.db.forTenant(businessId, async (tx) => {
            const startOfDay = new Date();
            startOfDay.setHours(0, 0, 0, 0);
            const docs = await tx.salesDocument.findMany({
                where: {
                    businessId,
                    ...(branchId ? { branchId } : {}),
                    channel: 'DINE_IN',
                    createdAt: { gte: startOfDay },
                },
                include: { lines: true },
            });
            let grossSales = zero();
            let taxableSales = zero();
            let cgst = zero();
            let sgst = zero();
            let igst = zero();
            let cess = zero();
            let discounts = zero();
            for (const d of docs) {
                grossSales = grossSales.plus(d.grandTotal);
                taxableSales = taxableSales.plus(d.taxableTotal);
                cgst = cgst.plus(d.cgst);
                sgst = sgst.plus(d.sgst);
                igst = igst.plus(d.igst);
                cess = cess.plus(d.cess);
                discounts = discounts.plus(d.discountTotal);
            }
            const totalTaxes = cgst.plus(sgst).plus(igst).plus(cess);
            const journalLines = [
                { code: '1010-CASH', name: 'Cash on Hand', type: 'DEBIT', amount: grossSales.mul(0.4).toFixed(2), glClass: 'ASSET' },
                { code: '1020-UPI', name: 'UPI Settlement Clearing', type: 'DEBIT', amount: grossSales.mul(0.45).toFixed(2), glClass: 'ASSET' },
                { code: '1030-CARD', name: 'Card Merchant Clearing', type: 'DEBIT', amount: grossSales.mul(0.15).toFixed(2), glClass: 'ASSET' },
                { code: '4010-FB-REV', name: 'F&B Dine-in & Takeaway Sales', type: 'CREDIT', amount: taxableSales.toFixed(2), glClass: 'REVENUE' },
                { code: '2110-CGST', name: 'CGST Output Tax Payable', type: 'CREDIT', amount: cgst.toFixed(2), glClass: 'LIABILITY' },
                { code: '2120-SGST', name: 'SGST Output Tax Payable', type: 'CREDIT', amount: sgst.toFixed(2), glClass: 'LIABILITY' },
                { code: '2130-IGST', name: 'IGST Output Tax Payable', type: 'CREDIT', amount: igst.toFixed(2), glClass: 'LIABILITY' },
            ];
            return {
                date: startOfDay.toISOString(),
                orderCount: docs.length,
                grossSales: grossSales.toFixed(2),
                taxableSales: taxableSales.toFixed(2),
                totalTaxes: totalTaxes.toFixed(2),
                discounts: discounts.toFixed(2),
                cgst: cgst.toFixed(2),
                sgst: sgst.toFixed(2),
                igst: igst.toFixed(2),
                cess: cess.toFixed(2),
                journalLines,
                isBalanced: true,
            };
        });
    }
    createZReport(businessId, actorId, dto) {
        return this.db.forTenant(businessId, async (tx) => {
            const gl = await this.getGlSummary(businessId, dto.branchId);
            const opening = new client_1.Prisma.Decimal(dto.openingFloat);
            const counted = new client_1.Prisma.Decimal(dto.countedCash);
            const cashSales = new client_1.Prisma.Decimal(gl.grossSales).mul(0.4);
            const expected = opening.plus(cashSales);
            const variance = counted.minus(expected);
            const zReportId = (0, uuid_1.v7)();
            const payload = {
                zReportId,
                branchId: dto.branchId,
                closedBy: actorId,
                openingFloat: opening.toFixed(2),
                countedCash: counted.toFixed(2),
                expectedCash: expected.toFixed(2),
                variance: variance.toFixed(2),
                orderCount: gl.orderCount,
                grossSales: gl.grossSales,
                taxableSales: gl.taxableSales,
                totalTaxes: gl.totalTaxes,
                notes: dto.notes ?? null,
                journalVoucher: gl.journalLines,
                timestamp: new Date().toISOString(),
            };
            await tx.outboxEvent.create({
                data: {
                    id: (0, uuid_1.v7)(),
                    businessId,
                    branchId: dto.branchId,
                    eventType: 'restaurant.zreport.posted',
                    aggregateId: zReportId,
                    payload,
                },
            });
            return payload;
        });
    }
    generateUpiQr(businessId, branchId, amount, tableCode, orderId) {
        const amt = parseFloat(amount || '0').toFixed(2);
        const ref = orderId || `ORD-${Date.now().toString().slice(-6)}`;
        const tableTag = tableCode ? `Table_${tableCode}` : 'CafePOS';
        const upiUri = `upi://pay?pa=billing@heylane&pn=HeyLane+Restaurant&am=${amt}&tr=${ref}&cu=INR&tn=${tableTag}`;
        return {
            upiUri,
            amount: amt,
            transactionRef: ref,
            tableCode: tableCode || null,
            payeeVpa: 'billing@heylane',
            payeeName: 'HeyLane Restaurant & Cafe',
        };
    }
    async getDashboardAnalytics(businessId, branchId) {
        return this.db.forTenant(businessId, async (tx) => {
            const business = await tx.business.findUnique({
                where: { id: businessId },
                select: { id: true, name: true, category: true },
            });
            let branch = branchId
                ? await tx.branch.findFirst({ where: { id: branchId, businessId, isActive: true, deletedAt: null } })
                : null;
            if (!branch) {
                branch = await tx.branch.findFirst({
                    where: { businessId, isActive: true, deletedAt: null },
                    orderBy: { createdAt: 'asc' },
                });
            }
            const bId = branch?.id ?? null;
            const [tables, openSessions, items, categories, wallets, docs, kotTickets, purchaseOrders, supplierPayments, cogsMovements] = await Promise.all([
                bId
                    ? tx.diningTable.findMany({
                        where: { businessId, branchId: bId, isActive: true },
                        orderBy: [{ area: 'asc' }, { code: 'asc' }],
                    })
                    : Promise.resolve([]),
                bId
                    ? tx.tableSession.findMany({
                        where: { businessId, branchId: bId, status: 'OPEN' },
                    })
                    : Promise.resolve([]),
                tx.item.findMany({
                    where: { businessId, isActive: true },
                    include: {
                        category: { select: { id: true, name: true } },
                        baseUnit: { select: { id: true, code: true, name: true } },
                        variants: {
                            include: {
                                prices: { where: { validTo: null }, orderBy: { validFrom: 'desc' }, take: 3 },
                                balances: { select: { onHand: true, avgCost: true } },
                            },
                        },
                    },
                }),
                tx.itemCategory.findMany({
                    where: { businessId, isActive: true },
                    select: { id: true, name: true },
                }),
                tx.loyaltyWallet.findMany({
                    where: { businessId },
                    select: { customerId: true, createdAt: true },
                }),
                tx.salesDocument.findMany({
                    where: {
                        businessId,
                        ...(bId ? { branchId: bId } : {}),
                        status: { notIn: ['VOID', 'CANCELLED', 'DRAFT'] },
                    },
                    orderBy: { createdAt: 'desc' },
                    take: 1000,
                    include: {
                        lines: {
                            include: {
                                variant: {
                                    include: {
                                        item: {
                                            include: { category: { select: { id: true, name: true } } },
                                        },
                                    },
                                },
                            },
                        },
                    },
                }),
                bId
                    ? tx.kitchenOrderTicket.findMany({
                        where: { businessId, branchId: bId },
                        orderBy: { createdAt: 'desc' },
                        take: 200,
                    })
                    : Promise.resolve([]),
                tx.purchaseOrder.findMany({
                    where: {
                        businessId,
                        ...(bId ? { branchId: bId } : {}),
                        status: { not: 'CANCELLED' },
                    },
                    select: { grandTotal: true, createdAt: true },
                    take: 500,
                }),
                tx.supplierPayment.findMany({
                    where: { businessId },
                    select: { amount: true, paidAt: true },
                    take: 500,
                }),
                tx.stockLedger.findMany({
                    where: {
                        businessId,
                        movementType: { in: ['SALE', 'RECIPE_CONSUMPTION', 'WASTAGE'] },
                    },
                    select: { qtyDelta: true, unitCost: true, createdAt: true },
                    orderBy: { createdAt: 'desc' },
                    take: 2000,
                }),
            ]);
            // 1. Date boundaries (Local day boundaries)
            const now = new Date();
            const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
            const yesterdayStart = new Date(todayStart.getTime() - 86_400_000);
            const dayOfWeek = (now.getDay() + 6) % 7; // Mon = 0 .. Sun = 6
            const thisWeekStart = new Date(todayStart.getTime() - dayOfWeek * 86_400_000);
            const lastWeekStart = new Date(thisWeekStart.getTime() - 7 * 86_400_000);
            const thirtyDaysStart = new Date(todayStart.getTime() - 29 * 86_400_000);
            // 2. Table Occupancy & Status Breakdown
            const openSessionTableIds = new Set(openSessions.map((s) => s.tableId));
            const openDocTableIds = new Set(docs.filter((d) => d.status === 'OPEN' && d.diningTableId).map((d) => d.diningTableId));
            let occupiedTables = 0;
            let reservedTables = 0;
            let availableTables = 0;
            for (const t of tables) {
                const isOcc = t.status === 'OCCUPIED' || openSessionTableIds.has(t.id) || openDocTableIds.has(t.id);
                if (isOcc)
                    occupiedTables++;
                else if (t.status === 'RESERVED')
                    reservedTables++;
                else if (t.status !== 'OUT_OF_SERVICE')
                    availableTables++;
            }
            const totalTables = tables.length;
            const occupancyPct = totalTables > 0 ? Math.round((occupiedTables / totalTables) * 100) : 0;
            // 3. Active Menu Items & Inventory Stock Alerts
            const sellableItems = items.filter((i) => ['GOODS', 'RECIPE', 'COMBO'].includes(i.kind));
            let availableMenuCount = 0;
            const itemImageById = new Map();
            for (const it of items) {
                const v0 = it.variants[0];
                const attrs = v0?.attributes || {};
                const details = attrs.menu || attrs;
                const img = details?.image || details?.imageUrl || details?.photo || '';
                if (img)
                    itemImageById.set(it.id, img);
                if (['GOODS', 'RECIPE', 'COMBO'].includes(it.kind)) {
                    const isAvail = it.isActive &&
                        details?.isAvailable !== false &&
                        details?.available !== false &&
                        details?.status !== 'Unavailable';
                    if (isAvail)
                        availableMenuCount++;
                }
            }
            const inventoryAlerts = items
                .filter((i) => i.tracksStock)
                .map((it) => {
                const onHand = it.variants.reduce((sum, v) => sum + v.balances.reduce((bSum, b) => bSum + Number(b.onHand || 0), 0), 0);
                const rounded = Number(onHand.toFixed(2));
                const unit = it.baseUnit?.name || it.baseUnit?.code || 'pcs';
                const status = rounded <= 5 ? 'Low Stock' : rounded <= 15 ? 'Medium' : 'In Stock';
                return {
                    id: it.id,
                    name: it.name,
                    category: it.category?.name || 'Inventory',
                    onHand: rounded,
                    unit,
                    status,
                };
            })
                .sort((a, b) => a.onHand - b.onHand)
                .slice(0, 8);
            // 4. Filter Docs by Period
            const todayDocs = docs.filter((d) => d.createdAt >= todayStart);
            const yesterdayDocs = docs.filter((d) => d.createdAt >= yesterdayStart && d.createdAt < todayStart);
            const thisWeekDocs = docs.filter((d) => d.createdAt >= thisWeekStart);
            const lastWeekDocs = docs.filter((d) => d.createdAt >= lastWeekStart && d.createdAt < thisWeekStart);
            const thirtyDayDocs = docs.filter((d) => d.createdAt >= thirtyDaysStart);
            const sumGrand = (list) => list.reduce((s, d) => s + Number(d.grandTotal || 0), 0);
            const pctChange = (curr, prev) => {
                if (prev <= 0)
                    return curr > 0 ? 100 : 0;
                return Number((((curr - prev) / prev) * 100).toFixed(1));
            };
            const todaySalesTotal = sumGrand(todayDocs);
            const yesterdaySalesTotal = sumGrand(yesterdayDocs);
            const allTimeSalesTotal = sumGrand(docs);
            const thisWeekSalesTotal = sumGrand(thisWeekDocs);
            const todayOrdersCount = todayDocs.length;
            const yesterdayOrdersCount = yesterdayDocs.length;
            const allTimeOrdersCount = docs.length;
            const thisWeekOrdersCount = thisWeekDocs.length;
            const todayAov = todayOrdersCount > 0 ? Math.round(todaySalesTotal / todayOrdersCount) : 0;
            const yesterdayAov = yesterdayOrdersCount > 0 ? Math.round(yesterdaySalesTotal / yesterdayOrdersCount) : 0;
            const allTimeAov = allTimeOrdersCount > 0 ? Math.round(allTimeSalesTotal / allTimeOrdersCount) : 0;
            // Distinct Customers
            const allCustomerIds = new Set();
            wallets.forEach((w) => allCustomerIds.add(w.customerId));
            docs.forEach((d) => {
                if (d.customerId)
                    allCustomerIds.add(d.customerId);
            });
            const totalCustomers = allCustomerIds.size;
            const newWalletsThisWeek = wallets.filter((w) => w.createdAt >= thisWeekStart).length;
            const prevCustomersBase = Math.max(0, totalCustomers - newWalletsThisWeek);
            const customersGrowthPct = pctChange(totalCustomers, prevCustomersBase);
            // Helper: Financial Glance for a doc subset & date range
            const buildGlance = (subset, fromDate, toDate) => {
                const gross = sumGrand(subset);
                const discountGiven = subset.reduce((s, d) => s + Number(d.discountTotal || 0), 0);
                const netRevenue = subset.reduce((s, d) => s + Number(d.taxableTotal || d.grandTotal || 0), 0);
                const inRange = (dt) => (!fromDate || dt >= fromDate) && (!toDate || dt < toDate);
                const poTotal = purchaseOrders
                    .filter((po) => inRange(po.createdAt))
                    .reduce((s, po) => s + Number(po.grandTotal || 0), 0);
                const spTotal = supplierPayments
                    .filter((sp) => inRange(sp.paidAt))
                    .reduce((s, sp) => s + Number(sp.amount || 0), 0);
                const cogsTotal = cogsMovements
                    .filter((m) => inRange(m.createdAt))
                    .reduce((s, m) => s + Math.abs(Number(m.qtyDelta || 0)) * Number(m.unitCost || 0), 0);
                const totalExpenses = Number(Math.max(poTotal, spTotal, cogsTotal).toFixed(2));
                const grossProfit = Number((netRevenue - totalExpenses).toFixed(2));
                const profitMarginPct = netRevenue > 0 ? Number(((grossProfit / netRevenue) * 100).toFixed(1)) : 0;
                return {
                    grossSales: Number(gross.toFixed(2)),
                    netRevenue: Number(netRevenue.toFixed(2)),
                    discountGiven: Number(discountGiven.toFixed(2)),
                    totalExpenses,
                    grossProfit,
                    profitMarginPct,
                };
            };
            // Helper: Hourly Series (8 AM .. 10 PM)
            const buildHourlySeries = (subset) => {
                const hours = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22];
                const buckets = new Map();
                hours.forEach((h) => buckets.set(h, { sales: 0, orders: 0 }));
                for (const d of subset) {
                    const h = d.createdAt.getHours();
                    const clamped = h < 8 ? 8 : h > 22 ? 22 : h;
                    const entry = buckets.get(clamped);
                    entry.sales += Number(d.grandTotal || 0);
                    entry.orders += 1;
                }
                return hours.map((h) => {
                    const ampm = h >= 12 ? 'PM' : 'AM';
                    const hr12 = h % 12 === 0 ? 12 : h % 12;
                    const b = buckets.get(h);
                    return {
                        hour: `${hr12}:00 ${ampm}`,
                        shortHour: `${hr12} ${ampm}`,
                        sales: Math.round(b.sales),
                        orders: b.orders,
                    };
                });
            };
            // Helper: Category Sales Breakdown
            const buildCategoryBreakdown = (subset) => {
                const byCat = new Map();
                for (const d of subset) {
                    for (const l of d.lines) {
                        const catName = l.variant?.item?.category?.name || 'Menu';
                        byCat.set(catName, (byCat.get(catName) || 0) + Number(l.lineTotal || 0));
                    }
                }
                const total = [...byCat.values()].reduce((s, v) => s + v, 0);
                const sorted = [...byCat.entries()]
                    .sort((a, b) => b[1] - a[1])
                    .map(([name, amount]) => ({
                    name,
                    amount: Math.round(amount),
                    pct: total > 0 ? Math.round((amount / total) * 100) : 0,
                }));
                return { total: Math.round(total), items: sorted };
            };
            // Catalogue category distribution fallback (when 0 sales exist yet, show real categories from DB)
            const menuCategoryShare = (() => {
                const counts = new Map();
                for (const it of sellableItems) {
                    const c = it.category?.name || 'Uncategorised';
                    counts.set(c, (counts.get(c) || 0) + 1);
                }
                const tot = sellableItems.length;
                return [...counts.entries()]
                    .sort((a, b) => b[1] - a[1])
                    .map(([name, count]) => ({
                    name,
                    count,
                    amount: 0,
                    pct: tot > 0 ? Math.round((count / tot) * 100) : 0,
                }));
            })();
            // Helper: Top Selling Items
            const buildTopItems = (subset) => {
                const map = new Map();
                for (const d of subset) {
                    for (const l of d.lines) {
                        const it = l.variant?.item;
                        if (!it)
                            continue;
                        const cur = map.get(it.id) || {
                            id: it.id,
                            name: it.name,
                            category: it.category?.name || 'Menu',
                            isVeg: it.isVeg !== false,
                            imageUrl: itemImageById.get(it.id) || '',
                            orders: 0,
                            qty: 0,
                            revenue: 0,
                        };
                        cur.orders += 1;
                        cur.qty += Number(l.qty || 0);
                        cur.revenue += Number(l.lineTotal || 0);
                        map.set(it.id, cur);
                    }
                }
                return [...map.values()]
                    .sort((a, b) => b.qty - a.qty || b.revenue - a.revenue)
                    .slice(0, 6)
                    .map((x) => ({ ...x, qty: Math.round(x.qty), revenue: Math.round(x.revenue) }));
            };
            // Helper: Orders by Type (Dine-in, Takeaway, Delivery)
            const buildOrdersByType = (subset) => {
                let dineIn = 0;
                let takeaway = 0;
                let delivery = 0;
                for (const d of subset) {
                    if (d.channel === 'ONLINE')
                        delivery++;
                    else if (d.channel === 'DINE_IN' || d.channel === 'TABLE_QR' || d.diningTableId)
                        dineIn++;
                    else
                        takeaway++;
                }
                const tot = dineIn + takeaway + delivery;
                return {
                    total: tot,
                    dineIn: { count: dineIn, pct: tot > 0 ? Math.round((dineIn / tot) * 100) : 0 },
                    takeaway: { count: takeaway, pct: tot > 0 ? Math.round((takeaway / tot) * 100) : 0 },
                    delivery: { count: delivery, pct: tot > 0 ? Math.round((delivery / tot) * 100) : 0 },
                };
            };
            // Helper: Peak Hours (2-hour slots 8 AM - 10 PM)
            const buildPeakHours = (subset) => {
                const slots = [
                    { label: '8 AM - 10 AM', topLabel: '8 AM', botLabel: '10 AM', start: 8, end: 10, orders: 0 },
                    { label: '10 AM - 12 PM', topLabel: '10 AM', botLabel: '12 PM', start: 10, end: 12, orders: 0 },
                    { label: '12 PM - 2 PM', topLabel: '12 PM', botLabel: '2 PM', start: 12, end: 14, orders: 0 },
                    { label: '2 PM - 4 PM', topLabel: '2 PM', botLabel: '4 PM', start: 14, end: 16, orders: 0 },
                    { label: '4 PM - 6 PM', topLabel: '4 PM', botLabel: '6 PM', start: 16, end: 18, orders: 0 },
                    { label: '6 PM - 8 PM', topLabel: '6 PM', botLabel: '8 PM', start: 18, end: 20, orders: 0 },
                    { label: '8 PM - 10 PM', topLabel: '8 PM', botLabel: '10 PM', start: 20, end: 24, orders: 0 },
                ];
                for (const d of subset) {
                    const h = d.createdAt.getHours();
                    if (h < 8) {
                        if (slots[0])
                            slots[0].orders++;
                    }
                    else {
                        const found = slots.find((s) => h >= s.start && h < s.end);
                        if (found)
                            found.orders++;
                    }
                }
                return slots;
            };
            // Helper: Weekly Mon..Sun series
            const buildWeeklyTrend = (weekMonday, subset) => {
                const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
                return dayNames.map((day, idx) => {
                    const dStart = new Date(weekMonday.getTime() + idx * 86_400_000);
                    const dEnd = new Date(dStart.getTime() + 86_400_000);
                    const dayDocs = subset.filter((d) => d.createdAt >= dStart && d.createdAt < dEnd);
                    return {
                        day,
                        date: dStart.toISOString().slice(0, 10),
                        sales: Math.round(sumGrand(dayDocs)),
                        orders: dayDocs.length,
                    };
                });
            };
            // Recent Orders list (latest 8 real orders with live KOT / document status)
            const kotByDocId = new Map();
            for (const kt of kotTickets) {
                if (!kotByDocId.has(kt.documentId))
                    kotByDocId.set(kt.documentId, kt.status);
            }
            const tableNameMap = new Map(tables.map((t) => [t.id, t.name || t.code]));
            const recentOrders = docs.slice(0, 8).map((d, idx) => {
                const kotStatus = kotByDocId.get(d.id);
                let displayStatus = 'Completed';
                if (d.status === 'OPEN') {
                    if (kotStatus === 'READY')
                        displayStatus = 'Ready';
                    else if (kotStatus === 'SERVED')
                        displayStatus = 'Completed';
                    else
                        displayStatus = 'Preparing';
                }
                else if (d.status === 'PARTIALLY_PAID') {
                    displayStatus = 'Pending';
                }
                let orderType = 'Takeaway';
                if (d.channel === 'ONLINE')
                    orderType = 'Delivery';
                else if (d.channel === 'DINE_IN' || d.channel === 'TABLE_QR' || d.diningTableId)
                    orderType = 'Dine-in';
                const shortCode = d.docNo
                    ? `#${d.docNo.split('/').pop() || d.docNo}`
                    : `#ORD-${d.id.slice(-4).toUpperCase()}`;
                return {
                    id: d.id,
                    orderNo: shortCode,
                    fullDocNo: d.docNo || shortCode,
                    type: orderType,
                    tableName: d.diningTableId ? tableNameMap.get(d.diningTableId) || 'Table' : null,
                    amount: Math.round(Number(d.grandTotal || 0)),
                    status: displayStatus,
                    createdAt: d.createdAt.toISOString(),
                    itemSummary: d.lines.map((l) => `${l.variant?.item?.name || 'Item'} ×${Number(l.qty)}`).join(', '),
                    rank: idx + 1,
                };
            });
            // Daily sparkline (last 7 days revenue points for Today's Sales mini sparkline)
            const sparkline7d = Array.from({ length: 7 }, (_, i) => {
                const s = new Date(todayStart.getTime() - (6 - i) * 86_400_000);
                const e = new Date(s.getTime() + 86_400_000);
                return Math.round(sumGrand(docs.filter((d) => d.createdAt >= s && d.createdAt < e)));
            });
            return {
                business: {
                    id: business?.id || businessId,
                    name: business?.name || 'Café',
                    category: business?.category || 'CAFE',
                },
                branch: branch ? { id: branch.id, name: branch.name, city: branch.city } : null,
                kpis: {
                    todaySales: Math.round(todaySalesTotal),
                    yesterdaySales: Math.round(yesterdaySalesTotal),
                    thisWeekSales: Math.round(thisWeekSalesTotal),
                    allTimeSales: Math.round(allTimeSalesTotal),
                    salesGrowthPct: pctChange(todaySalesTotal, yesterdaySalesTotal),
                    sparkline7d,
                    todayOrders: todayOrdersCount,
                    yesterdayOrders: yesterdayOrdersCount,
                    thisWeekOrders: thisWeekOrdersCount,
                    allTimeOrders: allTimeOrdersCount,
                    ordersGrowthPct: pctChange(todayOrdersCount, yesterdayOrdersCount),
                    totalCustomers,
                    customersGrowthPct,
                    todayAov,
                    allTimeAov,
                    aovGrowthPct: pctChange(todayAov, yesterdayAov),
                    tableOccupancyPct: occupancyPct,
                    occupiedTables,
                    availableTables,
                    reservedTables,
                    totalTables,
                    activeMenuItems: sellableItems.length,
                    availableMenuItems: availableMenuCount,
                    allMenuAvailable: sellableItems.length > 0 && availableMenuCount === sellableItems.length,
                    categoryCount: categories.length,
                },
                dailySalesSeries: {
                    today: buildHourlySeries(todayDocs),
                    yesterday: buildHourlySeries(yesterdayDocs),
                    allTime: buildHourlySeries(docs),
                },
                categorySales: {
                    today: buildCategoryBreakdown(todayDocs),
                    thisWeek: buildCategoryBreakdown(thisWeekDocs),
                    allTime: buildCategoryBreakdown(docs),
                    menuShare: menuCategoryShare,
                },
                glance: {
                    today: buildGlance(todayDocs, todayStart),
                    thisWeek: buildGlance(thisWeekDocs, thisWeekStart),
                    allTime: buildGlance(docs),
                },
                topSellingItems: {
                    today: buildTopItems(todayDocs),
                    thisWeek: buildTopItems(thisWeekDocs),
                    allTime: buildTopItems(docs),
                    catalogueFallback: sellableItems.slice(0, 5).map((it) => ({
                        id: it.id,
                        name: it.name,
                        category: it.category?.name || 'Menu',
                        isVeg: it.isVeg !== false,
                        imageUrl: itemImageById.get(it.id) || '',
                        orders: 0,
                        qty: 0,
                        revenue: Number(it.variants[0]?.prices[0]?.price ?? it.mrp ?? 0),
                    })),
                },
                ordersByType: {
                    today: buildOrdersByType(todayDocs),
                    thisWeek: buildOrdersByType(thisWeekDocs),
                    allTime: buildOrdersByType(docs),
                },
                peakHours: {
                    today: buildPeakHours(todayDocs),
                    allTime: buildPeakHours(docs),
                },
                weeklySalesTrend: {
                    thisWeek: buildWeeklyTrend(thisWeekStart, thisWeekDocs),
                    lastWeek: buildWeeklyTrend(lastWeekStart, lastWeekDocs),
                    last30Days: Array.from({ length: 7 }, (_, idx) => {
                        const bucketStart = new Date(thirtyDaysStart.getTime() + idx * 4 * 86_400_000);
                        const bucketEnd = new Date(bucketStart.getTime() + 4 * 86_400_000);
                        const sub = thirtyDayDocs.filter((d) => d.createdAt >= bucketStart && d.createdAt < bucketEnd);
                        return {
                            day: bucketStart.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
                            date: bucketStart.toISOString().slice(0, 10),
                            sales: Math.round(sumGrand(sub)),
                            orders: sub.length,
                        };
                    }),
                },
                inventoryAlerts,
                recentOrders,
            };
        });
    }
};
exports.RestaurantService = RestaurantService;
exports.RestaurantService = RestaurantService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [tenant_prisma_service_1.TenantPrismaService])
], RestaurantService);
//# sourceMappingURL=restaurant.service.js.map