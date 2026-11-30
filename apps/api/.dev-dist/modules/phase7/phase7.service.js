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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Phase7Service = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const node_crypto_1 = require("node:crypto");
const uuid_1 = require("uuid");
const domain_exception_1 = require("../../common/errors/domain.exception");
const error_codes_1 = require("../../common/errors/error-codes");
const tenant_prisma_service_1 = require("../../database/tenant-prisma.service");
const redis_cache_service_1 = require("../../infrastructure/redis/redis-cache.service");
const sales_service_1 = require("../sales/sales.service");
const loyalty_rules_1 = require("./loyalty.rules");
const loyalty_analytics_1 = require("./loyalty.analytics");
const coupon_activity_1 = require("./coupon.activity");
const loyalty_config_1 = require("./loyalty.config");
const hash = (value) => (0, node_crypto_1.createHash)('sha256').update(value).digest('hex');
const json = (value) => JSON.parse(JSON.stringify(value));
let Phase7Service = class Phase7Service {
    db;
    sales;
    cache;
    constructor(db, sales, cache) {
        this.db = db;
        this.sales = sales;
        this.cache = cache;
    }
    couponActivity(businessId) { return this.db.forTenant(businessId, tx => (0, coupon_activity_1.couponActivity)(tx, businessId)); }
    async loyaltyQr(businessId, actorId, branchId) {
        return this.db.forTenant(businessId, async (tx) => {
            const branch = await tx.branch.findFirst({ where: { id: branchId, businessId, isActive: true, deletedAt: null } });
            if (!branch)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Active branch not found', common_1.HttpStatus.NOT_FOUND);
            const prior = await tx.auditLog.findFirst({ where: { businessId, entityId: branchId, action: 'loyalty.qr.created' }, orderBy: { createdAt: 'desc' } });
            const saved = prior?.after;
            if (typeof saved?.qrPayload === 'string')
                return { branchId, branchName: branch.name, qrPayload: saved.qrPayload };
            const token = (0, node_crypto_1.randomBytes)(32).toString('base64url');
            const qrPayload = JSON.stringify({ businessId, branchId, token });
            await tx.auditLog.create({ data: { id: (0, uuid_1.v7)(), businessId, actorId, action: 'loyalty.qr.created', entityType: 'branch', entityId: branchId, requestId: (0, uuid_1.v7)(), after: { qrPayload, tokenHash: hash(token) } } });
            return { branchId, branchName: branch.name, qrPayload };
        });
    }
    async registerTerminal(businessId, dto) { const secret = (0, node_crypto_1.randomBytes)(32).toString('base64url'); const terminal = await this.db.forTenant(businessId, async (tx) => { const billing = await tx.billingTerminal.findFirst({ where: { id: dto.terminalId, businessId, branchId: dto.branchId, isActive: true } }); if (!billing)
        throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Active billing terminal not found', common_1.HttpStatus.NOT_FOUND); return tx.offlineTerminal.upsert({ where: { businessId_deviceId: { businessId, deviceId: dto.deviceId } }, create: { id: (0, uuid_1.v7)(), businessId, ...dto, secretHash: hash(secret) }, update: { branchId: dto.branchId, terminalId: dto.terminalId, label: dto.label, secretHash: hash(secret), revokedAt: null, lastSeenAt: new Date() } }); }); return { ...terminal, secretHash: undefined, terminalSecret: secret }; }
    async sync(businessId, actorId, dto) { const terminal = await this.db.forTenant(businessId, tx => tx.offlineTerminal.findFirst({ where: { id: dto.offlineTerminalId, businessId, revokedAt: null } })); if (!terminal || terminal.secretHash !== hash(dto.terminalSecret))
        throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.AUTH_INVALID_CREDENTIALS, 'Invalid or revoked offline terminal', common_1.HttpStatus.UNAUTHORIZED); const results = []; for (const operation of dto.operations) {
        const payloadHash = hash(JSON.stringify(operation.payload));
        const prior = await this.db.forTenant(businessId, tx => tx.offlineOperation.findUnique({ where: { businessId_clientOperationId: { businessId, clientOperationId: operation.clientOperationId } } }));
        if (prior) {
            if (prior.payloadHash !== payloadHash)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.IDEMPOTENCY_KEY_CONFLICT, 'Offline operation ID was reused with another payload', common_1.HttpStatus.CONFLICT);
            results.push(prior);
            continue;
        }
        const receiptId = (0, uuid_1.v7)();
        await this.db.forTenant(businessId, tx => tx.offlineOperation.create({ data: { id: receiptId, businessId, offlineTerminalId: terminal.id, clientOperationId: operation.clientOperationId, operationType: operation.operationType, payloadHash, payload: json(operation.payload), occurredAt: new Date(operation.occurredAt) } }));
        try {
            if (operation.operationType !== 'FINALIZE_SALE')
                throw new Error('UNSUPPORTED_OPERATION');
            if (operation.payload.terminalId !== terminal.terminalId || operation.payload.branchId !== terminal.branchId)
                throw new Error('TERMINAL_SCOPE_MISMATCH');
            if (operation.payload.payments.some(p => p.method !== 'CASH' && p.method !== 'CREDIT'))
                throw new Error('ONLINE_PAYMENT_NOT_ALLOWED_OFFLINE');
            const document = await this.sales.finalize(businessId, actorId, 'offline:' + operation.clientOperationId, operation.payload);
            const applied = await this.db.forTenant(businessId, tx => tx.offlineOperation.update({ where: { id: receiptId }, data: { status: 'APPLIED', result: json({ documentId: document.id, docNo: document.docNo }), appliedAt: new Date() } }));
            results.push(applied);
        }
        catch (error) {
            const message = error instanceof Error ? error.message : 'Offline operation conflict';
            const conflict = await this.db.forTenant(businessId, tx => tx.offlineOperation.update({ where: { id: receiptId }, data: { status: 'CONFLICT', conflictCode: message.slice(0, 80), conflictMessage: message.slice(0, 500) } }));
            results.push(conflict);
        }
    } await this.db.forTenant(businessId, tx => tx.offlineTerminal.update({ where: { id: terminal.id }, data: { lastSeenAt: new Date(), lastSyncCursor: new Date() } })); return { serverTime: new Date().toISOString(), results }; }
    changes(businessId, cursor) { const since = cursor ? new Date(cursor) : new Date(0); return this.db.forTenant(businessId, async (tx) => ({ cursor: new Date().toISOString(), events: await tx.outboxEvent.findMany({ where: { businessId, occurredAt: { gt: since } }, orderBy: [{ occurredAt: 'asc' }, { id: 'asc' }], take: 500, select: { id: true, eventType: true, aggregateId: true, payload: true, occurredAt: true } }) })); }
    async generateGst(businessId, actorId, dto) { const start = new Date(dto.from + 'T00:00:00.000Z'), end = new Date(dto.to + 'T23:59:59.999Z'); if (start > end)
        throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'Invalid GST export period', common_1.HttpStatus.BAD_REQUEST); return this.db.forTenant(businessId, async (tx) => { const [business, docs] = await Promise.all([tx.business.findFirstOrThrow({ where: { id: businessId }, select: { gstin: true, legalName: true, name: true } }), tx.salesDocument.findMany({ where: { businessId, finalizedAt: { gte: start, lte: end }, status: { in: ['FINALIZED', 'PARTIALLY_PAID', 'PAID'] } }, include: { lines: true }, orderBy: { finalizedAt: 'asc' } })]); const invoices = docs.map(d => ({ inum: d.docNo, idt: d.finalizedAt?.toISOString().slice(0, 10), val: d.grandTotal.toFixed(2), pos: d.placeOfSupply, txval: d.taxableTotal.toFixed(2), camt: d.cgst.toFixed(2), samt: d.sgst.toFixed(2), iamt: d.igst.toFixed(2), csamt: d.cess.toFixed(2), items: d.lines.map(l => ({ hsn: l.hsnSac, qty: l.qty.toString(), txval: l.taxableValue.toFixed(2), rt: l.taxRate.toString() })) })); const payload = { adapter: dto.type, schemaVersion: 'phase7-v1', gstin: business.gstin, legalName: business.legalName ?? business.name, period: { from: dto.from, to: dto.to }, invoices }; const checksum = hash(JSON.stringify(payload)); const taxable = docs.reduce((v, d) => v.plus(d.taxableTotal), new client_1.Prisma.Decimal(0)); const tax = docs.reduce((v, d) => v.plus(d.cgst).plus(d.sgst).plus(d.igst).plus(d.cess), new client_1.Prisma.Decimal(0)); return tx.gstExport.create({ data: { id: (0, uuid_1.v7)(), businessId, type: dto.type, periodFrom: start, periodTo: end, schemaVersion: 'phase7-v1', checksum, payload: json(payload), invoiceCount: docs.length, taxableTotal: taxable, taxTotal: tax, generatedBy: actorId } }); }); }
    listGst(businessId) { return this.db.forTenant(businessId, tx => tx.gstExport.findMany({ where: { businessId }, orderBy: { createdAt: 'desc' }, take: 50 })); }
    configureLoyalty(businessId, dto) { (0, loyalty_config_1.validateLoyaltyConfig)(dto.config); if (dto.maxRedeemPercent !== undefined && Number(dto.maxRedeemPercent) > 100)
        throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'Maximum redemption percentage cannot exceed 100', common_1.HttpStatus.BAD_REQUEST); return this.db.forTenant(businessId, async (tx) => { const existing = await tx.loyaltyProgram.findUnique({ where: { businessId } }); const prevCfg = (existing?.config && typeof existing.config === 'object' && !Array.isArray(existing.config)) ? existing.config : {}; const mergedCfg = dto.config ? { ...prevCfg, ...dto.config } : prevCfg; const payload = { name: dto.name ?? existing?.name ?? 'HeyLane Loyalty Rewards', earnPointsPerRupee: dto.earnPointsPerRupee !== undefined ? new client_1.Prisma.Decimal(dto.earnPointsPerRupee) : (existing?.earnPointsPerRupee ?? new client_1.Prisma.Decimal('0.1000')), redemptionValuePerPoint: dto.redemptionValuePerPoint !== undefined ? new client_1.Prisma.Decimal(dto.redemptionValuePerPoint) : (existing?.redemptionValuePerPoint ?? new client_1.Prisma.Decimal('0.2500')), minRedeemPoints: dto.minRedeemPoints ?? existing?.minRedeemPoints ?? 100, maxRedeemPercent: dto.maxRedeemPercent !== undefined ? new client_1.Prisma.Decimal(dto.maxRedeemPercent) : (existing?.maxRedeemPercent ?? new client_1.Prisma.Decimal('50.00')), pointsValidityDays: dto.pointsValidityDays ?? existing?.pointsValidityDays ?? 365, config: json(mergedCfg), isActive: true }; return tx.loyaltyProgram.upsert({ where: { businessId }, create: { id: (0, uuid_1.v7)(), businessId, ...payload }, update: payload }); }).then(async (program) => { await this.cache?.delPattern('customer:*:dashboard:*'); return program; }); }
    getLoyaltyProgram(businessId) { return this.db.forTenant(businessId, tx => tx.loyaltyProgram.findUnique({ where: { businessId } })); }
    loyaltyAnalytics(businessId, timeRange) { return this.db.forTenant(businessId, tx => (0, loyalty_analytics_1.loadLoyaltyAnalytics)(tx, businessId, timeRange)); }
    listLoyaltyWallets(businessId) { return this.db.forTenant(businessId, async (tx) => { const wallets = await tx.loyaltyWallet.findMany({ where: { businessId }, orderBy: { updatedAt: 'desc' }, take: 100 }); const customerIds = wallets.map(w => w.customerId); const users = customerIds.length > 0 ? await tx.user.findMany({ where: { id: { in: customerIds } }, select: { id: true, name: true, email: true, phone: true, createdAt: true } }) : []; const userMap = new Map(users.map(u => [u.id, u])); return wallets.map(w => { const u = userMap.get(w.customerId); return { id: w.id, customerId: w.customerId, pointsBalance: w.pointsBalance, lifetimeEarned: w.lifetimeEarned, lifetimeRedeemed: w.lifetimeRedeemed, updatedAt: w.updatedAt.toISOString(), customer: u ? { id: u.id, name: u.name, email: u.email, phone: u.phone, joinedAt: u.createdAt.toISOString() } : null }; }); }); }
    wallet(businessId, customerId) { return this.db.forTenant(businessId, async (tx) => { const program = await tx.loyaltyProgram.findUnique({ where: { businessId } }); const wallet = await tx.loyaltyWallet.findUnique({ where: { businessId_customerId: { businessId, customerId } } }); const transactions = wallet ? await tx.loyaltyTransaction.findMany({ where: { businessId, walletId: wallet.id }, orderBy: { createdAt: 'desc' }, take: 50 }) : []; return { program, wallet: wallet ? { ...wallet, transactions } : null }; }); }
    adjust(businessId, actorId, key, dto) { return this.db.forTenant(businessId, async (tx) => { if (!key)
        throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.IDEMPOTENCY_KEY_REQUIRED, 'Idempotency-Key is required', common_1.HttpStatus.BAD_REQUEST); const existing = await tx.loyaltyTransaction.findUnique({ where: { businessId_idempotencyKey: { businessId, idempotencyKey: key } } }); if (existing)
        return existing; let wallet = await tx.loyaltyWallet.upsert({ where: { businessId_customerId: { businessId, customerId: dto.customerId } }, create: { id: (0, uuid_1.v7)(), businessId, customerId: dto.customerId }, update: {} }); const balance = wallet.pointsBalance + dto.points; if (balance < 0)
        throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'Insufficient loyalty points', common_1.HttpStatus.CONFLICT); wallet = await tx.loyaltyWallet.update({ where: { id: wallet.id }, data: { pointsBalance: balance, version: { increment: 1 }, ...(dto.points > 0 ? { lifetimeEarned: { increment: dto.points } } : { lifetimeRedeemed: { increment: -dto.points } }) } }); await tx.outboxEvent.create({ data: { id: (0, uuid_1.v7)(), businessId, eventType: 'loyalty.adjusted', aggregateId: wallet.id, payload: { customerId: dto.customerId, points: dto.points, actorId } } }); return tx.loyaltyTransaction.create({ data: { id: (0, uuid_1.v7)(), businessId, walletId: wallet.id, type: 'ADJUST', points: dto.points, balanceAfter: balance, sourceType: 'MANUAL', sourceId: actorId, idempotencyKey: key, monetaryValue: 0 } }); }); }
    redeem(businessId, key, dto) { return this.db.forTenant(businessId, async (tx) => { if (!key)
        throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.IDEMPOTENCY_KEY_REQUIRED, 'Idempotency-Key is required', common_1.HttpStatus.BAD_REQUEST); const existing = await tx.loyaltyTransaction.findUnique({ where: { businessId_idempotencyKey: { businessId, idempotencyKey: key } } }); if (existing)
        return existing; const program = await tx.loyaltyProgram.findFirst({ where: { businessId, isActive: true } }); const wallet = await tx.loyaltyWallet.findUnique({ where: { businessId_customerId: { businessId, customerId: dto.customerId } } }); if (!program || !wallet || !(0, loyalty_rules_1.canRedeem)(dto.points, wallet.pointsBalance, program.minRedeemPoints))
        throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'Loyalty redemption is below the minimum or exceeds the wallet balance', common_1.HttpStatus.CONFLICT); const value = (0, loyalty_rules_1.redemptionValue)(dto.points, program.redemptionValuePerPoint); const maximum = new client_1.Prisma.Decimal(dto.invoiceTotal).mul(program.maxRedeemPercent).div(100); if (value.gt(maximum))
        throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'Loyalty redemption exceeds the invoice limit', common_1.HttpStatus.CONFLICT); const updated = await tx.loyaltyWallet.updateMany({ where: { id: wallet.id, version: wallet.version, pointsBalance: { gte: dto.points } }, data: { pointsBalance: { decrement: dto.points }, lifetimeRedeemed: { increment: dto.points }, version: { increment: 1 } } }); if (updated.count !== 1)
        throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'Loyalty wallet changed; retry redemption', common_1.HttpStatus.CONFLICT); await tx.outboxEvent.create({ data: { id: (0, uuid_1.v7)(), businessId, eventType: 'loyalty.redeemed', aggregateId: wallet.id, payload: { customerId: dto.customerId, points: dto.points, value: value.toFixed(2), sourceId: dto.sourceId } } }); return tx.loyaltyTransaction.create({ data: { id: (0, uuid_1.v7)(), businessId, walletId: wallet.id, type: 'REDEEM', points: -dto.points, balanceAfter: wallet.pointsBalance - dto.points, monetaryValue: value, sourceType: 'SALES_DOCUMENT', sourceId: dto.sourceId, idempotencyKey: key } }); }); }
};
exports.Phase7Service = Phase7Service;
exports.Phase7Service = Phase7Service = __decorate([
    (0, common_1.Injectable)(),
    __param(2, (0, common_1.Optional)()),
    __metadata("design:paramtypes", [tenant_prisma_service_1.TenantPrismaService, sales_service_1.SalesService, redis_cache_service_1.RedisCacheService])
], Phase7Service);
//# sourceMappingURL=phase7.service.js.map