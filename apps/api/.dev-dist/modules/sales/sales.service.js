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
exports.SalesService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const uuid_1 = require("uuid");
const node_crypto_1 = require("node:crypto");
const domain_exception_1 = require("../../common/errors/domain.exception");
const error_codes_1 = require("../../common/errors/error-codes");
const tenant_prisma_service_1 = require("../../database/tenant-prisma.service");
const tax_calculator_1 = require("../billing-core/tax-calculator");
const money = (v) => new client_1.Prisma.Decimal(v).toDecimalPlaces(2, client_1.Prisma.Decimal.ROUND_HALF_UP);
const zero = () => new client_1.Prisma.Decimal(0);
let SalesService = class SalesService {
    tenantDb;
    constructor(tenantDb) {
        this.tenantDb = tenantDb;
    }
    list(businessId) {
        return this.tenantDb.forTenant(businessId, (tx) => tx.salesDocument.findMany({ where: { businessId }, include: { lines: true, payments: true }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: 50 }));
    }
    finalize(businessId, actorId, idempotencyKey, dto) {
        if (!idempotencyKey || idempotencyKey.length > 128)
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.IDEMPOTENCY_KEY_REQUIRED, 'A valid Idempotency-Key header is required', common_1.HttpStatus.BAD_REQUEST);
        const requestHash = (0, node_crypto_1.createHash)('sha256').update(JSON.stringify(dto)).digest('hex');
        return this.tenantDb.forTenant(businessId, async (tx) => {
            const storedKey = await tx.idempotencyKey.findUnique({ where: { businessId_key: { businessId, key: idempotencyKey } } });
            if (storedKey && storedKey.requestHash !== requestHash)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.IDEMPOTENCY_KEY_CONFLICT, 'Idempotency key was already used with a different request', common_1.HttpStatus.CONFLICT);
            const replay = await tx.salesDocument.findUnique({ where: { businessId_idempotencyKey: { businessId, idempotencyKey } }, include: { lines: true, payments: true } });
            if (replay)
                return replay;
            if (storedKey && storedKey.lockedUntil && storedKey.lockedUntil > new Date() && !storedKey.statusCode) {
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.IDEMPOTENCY_KEY_IN_PROGRESS, 'Order creation is currently in progress. Please wait for confirmation.', common_1.HttpStatus.CONFLICT);
            }
            if (!storedKey) {
                await tx.idempotencyKey.create({ data: { id: (0, uuid_1.v7)(), businessId, key: idempotencyKey, requestHash, lockedUntil: new Date(Date.now() + 30_000), expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) } });
            }
            else {
                await tx.idempotencyKey.update({ where: { id: storedKey.id }, data: { lockedUntil: new Date(Date.now() + 30_000) } });
            }
            const terminal = await tx.billingTerminal.findFirst({ where: { id: dto.terminalId, businessId, branchId: dto.branchId, isActive: true }, include: { defaultLocation: true } });
            if (!terminal)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Active terminal not found for branch', common_1.HttpStatus.NOT_FOUND);
            const taxProfile = await tx.businessTaxProfile.findFirst({ where: { businessId, effectiveFrom: { lte: new Date() }, OR: [{ effectiveTo: null }, { effectiveTo: { gte: new Date() } }] }, orderBy: { effectiveFrom: 'desc' } });
            if (!taxProfile)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'Business tax profile is required before billing', common_1.HttpStatus.CONFLICT);
            const variantIds = [...new Set(dto.lines.map((line) => line.variantId))];
            const variants = await tx.itemVariant.findMany({ where: { businessId, id: { in: variantIds } }, include: { item: { include: { taxRate: true, baseUnit: true } }, conversions: true } });
            if (variants.length !== variantIds.length)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'One or more sale items were not found', common_1.HttpStatus.NOT_FOUND);
            const byId = new Map(variants.map((variant) => [variant.id, variant]));
            const intraState = taxProfile.stateCode === dto.placeOfSupply;
            const composition = taxProfile.registration === 'COMPOSITION';
            const prepared = dto.lines.map((line) => {
                const variant = byId.get(line.variantId);
                const conversion = line.unitId === variant.item.baseUnitId ? new client_1.Prisma.Decimal(1) : variant.conversions.find((entry) => entry.unitId === line.unitId)?.factorToBase;
                if (!conversion)
                    throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, `Invalid sales unit for ${variant.item.name}`, common_1.HttpStatus.BAD_REQUEST);
                const qty = new client_1.Prisma.Decimal(line.quantity);
                const baseQty = qty.mul(conversion).toDecimalPlaces(4);
                const taxRate = variant.item.taxRate;
                const tax = (0, tax_calculator_1.calculateTax)({ quantity: qty, unitPrice: line.unitPrice, discount: line.discount ?? '0', taxRate: taxRate?.rate ?? '0', cessRate: taxRate?.cess ?? '0', priceIncludesTax: variant.item.priceIncludesTax, intraState, exempt: composition || (taxRate?.isExempt ?? false) });
                return { input: line, variant, qty, baseQty, tax };
            });
            const subtotal = prepared.reduce((v, line) => v.plus(line.tax.gross), zero());
            const discountTotal = prepared.reduce((v, line) => v.plus(line.tax.discount), zero());
            const taxableTotal = prepared.reduce((v, line) => v.plus(line.tax.taxableValue), zero());
            const cgst = prepared.reduce((v, line) => v.plus(line.tax.cgst), zero());
            const sgst = prepared.reduce((v, line) => v.plus(line.tax.sgst), zero());
            const igst = prepared.reduce((v, line) => v.plus(line.tax.igst), zero());
            const cess = prepared.reduce((v, line) => v.plus(line.tax.cess), zero());
            const unrounded = taxableTotal.plus(cgst).plus(sgst).plus(igst).plus(cess);
            const grandTotal = money(unrounded);
            const roundOff = grandTotal.minus(unrounded);
            const paidTotal = money(dto.payments.reduce((v, payment) => v.plus(payment.amount), zero()));
            if (paidTotal.lt(0) || paidTotal.gt(grandTotal))
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'Payment total must be between zero and invoice total', common_1.HttpStatus.BAD_REQUEST);
            const year = new Date().getMonth() >= 3 ? new Date().getFullYear() : new Date().getFullYear() - 1;
            const financialYear = `${year}-${String(year + 1).slice(-2)}`;
            let series = await tx.numberSeries.findFirst({ where: { businessId, branchId: dto.branchId, terminalId: dto.terminalId, docType: client_1.SalesDocumentType.INVOICE, financialYear } });
            if (!series)
                series = await tx.numberSeries.create({ data: { id: (0, uuid_1.v7)(), businessId, branchId: dto.branchId, terminalId: dto.terminalId, docType: client_1.SalesDocumentType.INVOICE, financialYear, prefix: terminal.invoiceSeriesPrefix } });
            const allocated = await tx.numberSeries.update({ where: { id: series.id }, data: { nextNumber: { increment: 1 }, version: { increment: 1 } } });
            const sequence = allocated.nextNumber - BigInt(1);
            const docNo = `${series.prefix}/${financialYear}/${sequence.toString().padStart(6, '0')}`;
            const documentId = (0, uuid_1.v7)();
            const requirements = [];
            // Pre-fetch all recipes, recipe lines, and ingredients in batch to eliminate N+1 query loop
            const recipeItemIds = [...new Set(prepared.filter((l) => l.variant.item.kind === 'RECIPE').map((l) => l.variant.item.id))];
            const batchRecipes = recipeItemIds.length
                ? await tx.recipe.findMany({
                    where: { businessId, itemId: { in: recipeItemIds }, isActive: true },
                })
                : [];
            const recipeByItemId = new Map(batchRecipes.map((r) => [r.itemId, r]));
            const recipeIds = batchRecipes.map((r) => r.id);
            const batchRecipeLines = recipeIds.length
                ? await tx.recipeLine.findMany({
                    where: { businessId, recipeId: { in: recipeIds } },
                })
                : [];
            const linesByRecipeId = new Map();
            for (const line of batchRecipeLines) {
                const existing = linesByRecipeId.get(line.recipeId) || [];
                existing.push(line);
                linesByRecipeId.set(line.recipeId, existing);
            }
            const ingredientIds = [...new Set(batchRecipeLines.map((l) => l.ingredientVariantId))];
            const batchIngredients = ingredientIds.length
                ? await tx.itemVariant.findMany({
                    where: { businessId, id: { in: ingredientIds } },
                    include: { item: true, conversions: true },
                })
                : [];
            const ingredientById = new Map(batchIngredients.map((i) => [i.id, i]));
            for (const line of prepared) {
                if (line.variant.item.kind === 'RECIPE') {
                    const recipe = recipeByItemId.get(line.variant.item.id);
                    if (!recipe)
                        throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, `Active recipe missing for ${line.variant.item.name}`, common_1.HttpStatus.CONFLICT);
                    const recipeLines = linesByRecipeId.get(recipe.id) || [];
                    if (!recipeLines.length)
                        throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, `Recipe has no ingredients for ${line.variant.item.name}`, common_1.HttpStatus.CONFLICT);
                    for (const recipeLine of recipeLines) {
                        const ingredient = ingredientById.get(recipeLine.ingredientVariantId);
                        if (!ingredient)
                            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Recipe ingredient is unavailable', common_1.HttpStatus.CONFLICT);
                        const factor = recipeLine.unitId === ingredient.item.baseUnitId ? new client_1.Prisma.Decimal(1) : ingredient.conversions.find((entry) => entry.unitId === recipeLine.unitId)?.factorToBase;
                        if (!factor)
                            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, `Recipe unit conversion missing for ${ingredient.item.name}`, common_1.HttpStatus.CONFLICT);
                        const quantity = line.baseQty.div(recipe.yieldQty).mul(recipeLine.qty).mul(factor).mul(new client_1.Prisma.Decimal(1).plus(recipeLine.wastagePct.div(100))).toDecimalPlaces(4, client_1.Prisma.Decimal.ROUND_HALF_UP);
                        requirements.push({ variantId: ingredient.id, batchId: null, quantity, movement: client_1.StockMovementType.RECIPE_CONSUMPTION, label: ingredient.item.name });
                    }
                }
                else if (line.variant.item.tracksStock) {
                    requirements.push({ variantId: line.variant.id, batchId: line.input.batchId ?? null, quantity: line.baseQty, movement: client_1.StockMovementType.SALE, label: line.variant.item.name });
                }
            }
            const aggregated = new Map();
            for (const entry of requirements) {
                const key = `${entry.variantId}:${entry.batchId ?? ''}:${entry.movement}`;
                const current = aggregated.get(key);
                aggregated.set(key, current ? { ...current, quantity: current.quantity.plus(entry.quantity) } : entry);
            }
            for (const requirement of [...aggregated.values()].sort((a, b) => `${a.variantId}:${a.batchId ?? ''}`.localeCompare(`${b.variantId}:${b.batchId ?? ''}`))) {
                const balance = await tx.stockBalance.findFirst({ where: { businessId, locationId: terminal.defaultLocationId, variantId: requirement.variantId, batchId: requirement.batchId } });
                if (!balance)
                    throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, `No stock balance for ${requirement.label}`, common_1.HttpStatus.CONFLICT);
                const updated = await tx.stockBalance.updateMany({ where: { id: balance.id, businessId, version: balance.version, ...(terminal.defaultLocation.allowNegative ? {} : { onHand: { gte: requirement.quantity } }) }, data: { onHand: { decrement: requirement.quantity }, version: { increment: 1 } } });
                if (updated.count !== 1)
                    throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, `Insufficient or concurrently changed stock for ${requirement.label}`, common_1.HttpStatus.CONFLICT);
                await tx.stockLedger.create({ data: { id: (0, uuid_1.v7)(), businessId, locationId: terminal.defaultLocationId, balanceId: balance.id, variantId: requirement.variantId, batchId: requirement.batchId, qtyDelta: requirement.quantity.negated(), unitCost: balance.avgCost, movementType: requirement.movement, refType: 'SalesDocument', refId: documentId, actorId } });
            }
            const status = paidTotal.eq(grandTotal) ? client_1.SalesDocumentStatus.PAID : paidTotal.gt(0) ? client_1.SalesDocumentStatus.PARTIALLY_PAID : client_1.SalesDocumentStatus.FINALIZED;
            const document = await tx.salesDocument.create({ data: { id: documentId, businessId, branchId: dto.branchId, terminalId: dto.terminalId, docType: client_1.SalesDocumentType.INVOICE, docNo, channel: dto.channel, status, customerId: dto.customerId ?? null, placeOfSupply: dto.placeOfSupply, subtotal, discountTotal, taxableTotal, cgst, sgst, igst, cess, roundOff, grandTotal, paidTotal, balanceDue: grandTotal.minus(paidTotal), idempotencyKey, createdBy: actorId, finalizedAt: new Date(), lines: { create: prepared.map((line) => ({ id: (0, uuid_1.v7)(), businessId, variantId: line.variant.id, batchId: line.input.batchId ?? null, unitId: line.input.unitId, qty: line.qty, baseQty: line.baseQty, mrp: line.variant.item.mrp, unitPrice: new client_1.Prisma.Decimal(line.input.unitPrice), discount: line.tax.discount, taxableValue: line.tax.taxableValue, taxRate: line.variant.item.taxRate?.rate ?? zero(), cgst: line.tax.cgst, sgst: line.tax.sgst, igst: line.tax.igst, cess: line.tax.cess, lineTotal: line.tax.lineTotal, hsnSac: line.variant.item.hsnSac })) }, payments: { create: dto.payments.map((payment) => ({ id: (0, uuid_1.v7)(), businessId, method: payment.method, amount: new client_1.Prisma.Decimal(payment.amount), ...(payment.reference === undefined ? {} : { reference: payment.reference }), status: client_1.PaymentStatus.CAPTURED, receivedBy: actorId })) } }, include: { lines: true, payments: true } });
            if (dto.customerId) {
                const program = await tx.loyaltyProgram.findFirst({ where: { businessId, isActive: true } });
                if (program) {
                    const points = Math.floor(Number(grandTotal.mul(program.earnPointsPerRupee)));
                    if (points > 0) {
                        let wallet = await tx.loyaltyWallet.upsert({ where: { businessId_customerId: { businessId, customerId: dto.customerId } }, create: { id: (0, uuid_1.v7)(), businessId, customerId: dto.customerId }, update: {} });
                        wallet = await tx.loyaltyWallet.update({ where: { id: wallet.id }, data: { pointsBalance: { increment: points }, lifetimeEarned: { increment: points }, version: { increment: 1 } } });
                        await tx.loyaltyTransaction.create({ data: { id: (0, uuid_1.v7)(), businessId, walletId: wallet.id, type: 'EARN', points, balanceAfter: wallet.pointsBalance, monetaryValue: 0, sourceType: 'SALES_DOCUMENT', sourceId: documentId, idempotencyKey: 'invoice:' + documentId + ':earn', ...(program.pointsValidityDays ? { expiresAt: new Date(Date.now() + program.pointsValidityDays * 86400000) } : {}) } });
                    }
                }
            }
            await tx.outboxEvent.create({ data: { id: (0, uuid_1.v7)(), businessId, branchId: dto.branchId, eventType: status === client_1.SalesDocumentStatus.PAID ? 'invoice.paid' : 'invoice.finalized', aggregateId: documentId, payload: { documentId, docNo, customerId: dto.customerId ?? null, grandTotal: grandTotal.toFixed(2) } } });
            await tx.idempotencyKey.update({ where: { businessId_key: { businessId, key: idempotencyKey } }, data: { statusCode: 201, responseBody: { documentId, docNo }, lockedUntil: null } });
            return document;
        });
    }
    openDrawer(businessId, actorId, dto) {
        return this.tenantDb.forTenant(businessId, async (tx) => {
            const terminal = await tx.billingTerminal.findFirst({ where: { id: dto.terminalId, businessId, isActive: true }, select: { id: true, branchId: true } });
            if (!terminal)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Terminal not found', common_1.HttpStatus.NOT_FOUND);
            const existing = await tx.cashDrawerSession.findFirst({ where: { businessId, terminalId: dto.terminalId, status: 'OPEN' } });
            if (existing)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'Cash drawer is already open', common_1.HttpStatus.CONFLICT);
            const drawer = await tx.cashDrawerSession.create({ data: { id: (0, uuid_1.v7)(), businessId, terminalId: dto.terminalId, openingFloat: new client_1.Prisma.Decimal(dto.openingFloat), openedBy: actorId } });
            await tx.outboxEvent.create({ data: { id: (0, uuid_1.v7)(), businessId, branchId: terminal.branchId, eventType: 'cash_drawer.opened', aggregateId: drawer.id, payload: { drawerId: drawer.id, terminalId: dto.terminalId } } });
            return drawer;
        });
    }
    closeDrawer(businessId, actorId, drawerId, dto) {
        return this.tenantDb.forTenant(businessId, async (tx) => {
            const drawer = await tx.cashDrawerSession.findFirst({ where: { id: drawerId, businessId, status: 'OPEN' }, include: { terminal: true } });
            if (!drawer)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Open cash drawer not found', common_1.HttpStatus.NOT_FOUND);
            const cash = await tx.billingPayment.aggregate({ where: { businessId, method: 'CASH', status: 'CAPTURED', createdAt: { gte: drawer.openedAt }, document: { terminalId: drawer.terminalId } }, _sum: { amount: true } });
            const expectedCash = drawer.openingFloat.plus(cash._sum.amount ?? 0);
            const countedCash = new client_1.Prisma.Decimal(dto.countedCash);
            const closed = await tx.cashDrawerSession.update({ where: { id: drawer.id }, data: { status: 'CLOSED', expectedCash, countedCash, variance: countedCash.minus(expectedCash), closedBy: actorId, closedAt: new Date() } });
            await tx.outboxEvent.create({ data: { id: (0, uuid_1.v7)(), businessId, branchId: drawer.terminal.branchId, eventType: 'cash_drawer.closed', aggregateId: drawer.id, payload: { drawerId: drawer.id, variance: countedCash.minus(expectedCash).toFixed(2) } } });
            return closed;
        });
    }
    getInvoice(businessId, documentId) {
        return this.tenantDb.forTenant(businessId, async (tx) => {
            const invoice = await tx.salesDocument.findFirst({ where: { id: documentId, businessId }, include: { lines: { include: { variant: { include: { item: true } }, unit: true } }, payments: true, terminal: true } });
            if (!invoice)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Invoice not found', common_1.HttpStatus.NOT_FOUND);
            const [business, taxProfile] = await Promise.all([
                tx.business.findFirst({ where: { id: businessId }, select: { id: true, name: true, gstin: true, timezone: true } }),
                tx.businessTaxProfile.findFirst({ where: { businessId, effectiveFrom: { lte: invoice.createdAt }, OR: [{ effectiveTo: null }, { effectiveTo: { gte: invoice.createdAt } }] }, orderBy: { effectiveFrom: 'desc' } }),
            ]);
            return { seller: { ...business, taxProfile }, invoice, documentLabel: taxProfile?.registration === 'COMPOSITION' ? 'BILL OF SUPPLY' : 'TAX INVOICE' };
        });
    }
    reconcile(businessId, idempotencyKey) {
        return this.tenantDb.forTenant(businessId, async (tx) => {
            const existing = await tx.salesDocument.findUnique({
                where: { businessId_idempotencyKey: { businessId, idempotencyKey } },
                include: { lines: true, payments: true },
            });
            if (existing) {
                return { status: 'CONFIRMED', document: existing };
            }
            const keyRecord = await tx.idempotencyKey.findUnique({
                where: { businessId_key: { businessId, key: idempotencyKey } },
            });
            if (!keyRecord) {
                return { status: 'NOT_FOUND' };
            }
            if (keyRecord.lockedUntil && keyRecord.lockedUntil > new Date() && !keyRecord.statusCode) {
                return { status: 'IN_PROGRESS', lockedUntil: keyRecord.lockedUntil };
            }
            if (keyRecord.statusCode) {
                return { status: 'CONFIRMED', response: keyRecord.responseBody };
            }
            return { status: 'UNKNOWN' };
        });
    }
    getCustomerLoyalty(businessId, phone) {
        return this.tenantDb.forTenant(businessId, async (tx) => {
            const clean = phone ? String(phone).trim().replace(/\s+/g, '') : '';
            if (!clean) {
                return { found: false, name: 'Walk-in Guest', points: 0, tier: '', timesVisited: 0 };
            }
            const user = await tx.user.findFirst({
                where: {
                    phone: { contains: clean.slice(-10) },
                    isActive: true,
                    deletedAt: null,
                },
                select: { id: true, name: true, phone: true },
            });
            if (!user) {
                return {
                    found: false,
                    name: 'New Guest',
                    phone: clean,
                    points: 0,
                    tier: 'Silver',
                    timesVisited: 0,
                };
            }
            const wallet = await tx.loyaltyWallet.findUnique({
                where: { businessId_customerId: { businessId, customerId: user.id } },
            });
            const salesCount = await tx.salesDocument.count({
                where: { businessId, customerId: user.id },
            });
            const checkInCount = await tx.auditLog.count({
                where: { businessId, actorId: user.id, action: 'customer.checkin' },
            });
            const totalVisits = Math.max(salesCount, checkInCount, 1);
            const tier = totalVisits >= 10 ? 'Platinum' : totalVisits >= 4 ? 'Gold' : 'Silver';
            return {
                found: true,
                customerId: user.id,
                name: user.name,
                phone: user.phone,
                points: wallet?.pointsBalance ?? 0,
                lifetimeEarned: wallet?.lifetimeEarned ?? 0,
                tier,
                timesVisited: totalVisits,
            };
        });
    }
    createQuickSale(businessId, actorId, dto, idempotencyKey) {
        if (idempotencyKey && idempotencyKey.length > 128) {
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.IDEMPOTENCY_KEY_REQUIRED, 'Idempotency-Key must not exceed 128 characters', common_1.HttpStatus.BAD_REQUEST);
        }
        const requestHash = idempotencyKey ? (0, node_crypto_1.createHash)('sha256').update(JSON.stringify(dto)).digest('hex') : null;
        return this.tenantDb.forTenant(businessId, async (tx) => {
            // 1. Idempotency Check & In-Progress Lock
            if (idempotencyKey && requestHash) {
                const storedKey = await tx.idempotencyKey.findUnique({
                    where: { businessId_key: { businessId, key: idempotencyKey } },
                });
                if (storedKey && storedKey.requestHash !== requestHash) {
                    throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.IDEMPOTENCY_KEY_CONFLICT, 'Idempotency-Key was already used with a different request', common_1.HttpStatus.CONFLICT);
                }
                const replay = await tx.salesDocument.findUnique({
                    where: { businessId_idempotencyKey: { businessId, idempotencyKey } },
                    include: { lines: true, payments: true },
                });
                if (replay)
                    return replay;
                if (storedKey?.statusCode && storedKey.responseBody) {
                    return storedKey.responseBody;
                }
                if (storedKey && storedKey.lockedUntil && storedKey.lockedUntil > new Date() && !storedKey.statusCode) {
                    throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.IDEMPOTENCY_KEY_IN_PROGRESS, 'Order creation is currently in progress. Please wait for confirmation.', common_1.HttpStatus.CONFLICT);
                }
                if (!storedKey) {
                    await tx.idempotencyKey.create({
                        data: {
                            id: (0, uuid_1.v7)(),
                            businessId,
                            key: idempotencyKey,
                            requestHash,
                            lockedUntil: new Date(Date.now() + 30_000),
                            expiresAt: new Date(Date.now() + 86_400_000),
                        },
                    });
                }
                else {
                    await tx.idempotencyKey.update({
                        where: { id: storedKey.id },
                        data: { lockedUntil: new Date(Date.now() + 30_000) },
                    });
                }
            }
            // 2. Transactional Validation: Stock & Prices
            if (Array.isArray(dto.lines) && dto.lines.length > 0) {
                const itemIds = dto.lines.map((l) => l.itemId || l.id).filter(Boolean);
                if (itemIds.length > 0) {
                    const dbItems = await tx.item.findMany({
                        where: { businessId, id: { in: itemIds } },
                        include: { variants: true },
                    });
                    const itemMap = new Map(dbItems.map((i) => [i.id, i]));
                    for (const line of dto.lines) {
                        const qty = Number(line.quantity || line.qty || 1);
                        const price = Number(line.unitPrice || line.price || 0);
                        if (price < 0 || qty <= 0) {
                            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'Invalid line price or quantity', common_1.HttpStatus.BAD_REQUEST);
                        }
                        const dbItem = itemMap.get(line.itemId || line.id);
                        if (!dbItem) {
                            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Sale item not found', common_1.HttpStatus.NOT_FOUND);
                        }
                        if (dbItem && dbItem.tracksStock) {
                            const variantId = dbItem.variants[0]?.id || dbItem.id;
                            const balance = await tx.stockBalance.findFirst({
                                where: { businessId, variantId },
                            });
                            if (balance && balance.onHand.lt(qty)) {
                                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.INSUFFICIENT_STOCK, `Insufficient stock for "${dbItem.name}". Available: ${balance.onHand}, requested: ${qty}`, common_1.HttpStatus.CONFLICT);
                            }
                            if (balance) {
                                const stockUpdate = await tx.stockBalance.updateMany({
                                    where: { id: balance.id, businessId, version: balance.version, onHand: { gte: qty } },
                                    data: { onHand: { decrement: qty }, version: { increment: 1 } },
                                });
                                if (stockUpdate.count !== 1) {
                                    throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.INSUFFICIENT_STOCK, `Stock for ${dbItem.name} changed while the sale was being submitted`, common_1.HttpStatus.CONFLICT);
                                }
                            }
                        }
                    }
                }
            }
            // 3. Transactional Validation: Points Redemption
            const pointsToRedeem = Number(dto.pointsRedeemed || 0);
            if (pointsToRedeem > 0 && dto.customerId) {
                const wallet = await tx.loyaltyWallet.findUnique({
                    where: { businessId_customerId: { businessId, customerId: dto.customerId } },
                });
                if (!wallet || wallet.pointsBalance < pointsToRedeem) {
                    throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.INSUFFICIENT_POINTS, `Insufficient loyalty points. Available: ${wallet?.pointsBalance ?? 0}, requested redemption: ${pointsToRedeem}`, common_1.HttpStatus.CONFLICT);
                }
                const walletUpdate = await tx.loyaltyWallet.updateMany({
                    where: { id: wallet.id, version: wallet.version, pointsBalance: { gte: pointsToRedeem } },
                    data: {
                        pointsBalance: { decrement: pointsToRedeem },
                        lifetimeRedeemed: { increment: pointsToRedeem },
                        version: { increment: 1 },
                    },
                });
                if (walletUpdate.count !== 1) {
                    throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.INSUFFICIENT_POINTS, 'Loyalty balance changed while the sale was being submitted', common_1.HttpStatus.CONFLICT);
                }
            }
            // 4. Branch & Document Creation
            let branch = await tx.branch.findFirst({
                where: { businessId, isActive: true },
                orderBy: { isPrimary: 'desc' },
            });
            if (!branch) {
                branch = await tx.branch.create({
                    data: {
                        id: (0, uuid_1.v7)(),
                        businessId,
                        name: 'Main Outlet',
                        code: 'MAIN-01',
                        addressLine1: 'Main Street',
                        city: 'Bhubaneswar',
                        state: 'Odisha',
                        postalCode: '751001',
                        isPrimary: true,
                        isActive: true,
                    },
                });
            }
            const total = new client_1.Prisma.Decimal(dto.grandTotal || 0);
            const sub = new client_1.Prisma.Decimal(dto.subtotal || total);
            const docId = (0, uuid_1.v7)();
            const docNo = dto.docNo || `INV-${Date.now().toString().slice(-6)}`;
            const effectiveIdKey = idempotencyKey || `pos-sale-${docId}`;
            // Resolve customer if phone or customerId provided
            let customerId = dto.customerId || null;
            if (!customerId && dto.customerPhone) {
                const clean = String(dto.customerPhone).trim().replace(/\s+/g, '');
                if (clean.length >= 10) {
                    const matched = await tx.user.findFirst({
                        where: { phone: { contains: clean.slice(-10) }, isActive: true, deletedAt: null },
                        select: { id: true },
                    });
                    if (matched)
                        customerId = matched.id;
                }
            }
            const document = await tx.salesDocument.create({
                data: {
                    id: docId,
                    businessId,
                    branchId: branch.id,
                    customerId: customerId ?? null,
                    docType: client_1.SalesDocumentType.INVOICE,
                    channel: client_1.SalesChannel.COUNTER,
                    status: client_1.SalesDocumentStatus.PAID,
                    placeOfSupply: '21',
                    docNo,
                    subtotal: sub,
                    discountTotal: new client_1.Prisma.Decimal(dto.discount || 0),
                    taxableTotal: sub,
                    cgst: new client_1.Prisma.Decimal(dto.cgst || 0),
                    sgst: new client_1.Prisma.Decimal(dto.sgst || 0),
                    igst: zero(),
                    cess: zero(),
                    roundOff: zero(),
                    grandTotal: total,
                    paidTotal: total,
                    balanceDue: zero(),
                    idempotencyKey: effectiveIdKey,
                    createdBy: actorId,
                    finalizedAt: new Date(),
                },
            });
            // Award loyalty points to customer on successful billing
            if (customerId) {
                const program = await tx.loyaltyProgram.findFirst({ where: { businessId, isActive: true } });
                const earnRate = program ? Number(program.earnPointsPerRupee) : 0;
                const points = Math.floor(Number(total) * earnRate);
                if (points > 0) {
                    let wallet = await tx.loyaltyWallet.findUnique({
                        where: { businessId_customerId: { businessId, customerId } },
                    });
                    if (!wallet) {
                        wallet = await tx.loyaltyWallet.create({
                            data: {
                                id: (0, uuid_1.v7)(),
                                businessId,
                                customerId,
                                pointsBalance: points,
                                lifetimeEarned: points,
                                lifetimeRedeemed: Number(dto.pointsRedeemed || 0),
                                version: 1,
                            },
                        });
                    }
                    else {
                        wallet = await tx.loyaltyWallet.update({
                            where: { id: wallet.id },
                            data: {
                                pointsBalance: { increment: points },
                                lifetimeEarned: { increment: points },
                                version: { increment: 1 },
                            },
                        });
                    }
                    await tx.loyaltyTransaction.create({
                        data: {
                            id: (0, uuid_1.v7)(),
                            businessId,
                            walletId: wallet.id,
                            type: 'EARN',
                            points,
                            balanceAfter: wallet.pointsBalance,
                            monetaryValue: 0,
                            sourceType: 'SALES_DOCUMENT',
                            sourceId: docId,
                            idempotencyKey: `invoice:${docId}:earn`,
                        },
                    });
                }
            }
            // 5. Database Outbox Event (guarantees transactional persistence)
            await tx.outboxEvent.create({
                data: {
                    id: (0, uuid_1.v7)(),
                    businessId,
                    branchId: branch.id,
                    eventType: 'invoice.paid',
                    aggregateId: docId,
                    payload: {
                        documentId: docId,
                        docNo,
                        customerId: customerId ?? null,
                        grandTotal: total.toFixed(2),
                        method: dto.paymentMethod || dto.method || 'CASH',
                    },
                },
            });
            // 6. Complete Idempotency Key
            if (idempotencyKey) {
                await tx.idempotencyKey.update({
                    where: { businessId_key: { businessId, key: idempotencyKey } },
                    data: {
                        statusCode: 201,
                        responseBody: {
                            id: document.id,
                            docNo: document.docNo,
                            grandTotal: total.toFixed(2),
                            status: 'PAID',
                        },
                        lockedUntil: null,
                    },
                });
            }
            return document;
        });
    }
};
exports.SalesService = SalesService;
exports.SalesService = SalesService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [tenant_prisma_service_1.TenantPrismaService])
], SalesService);
//# sourceMappingURL=sales.service.js.map