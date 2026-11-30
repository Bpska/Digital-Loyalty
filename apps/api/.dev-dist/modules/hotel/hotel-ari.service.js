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
exports.HotelAriService = void 0;
const node_crypto_1 = require("node:crypto");
const common_1 = require("@nestjs/common");
const uuid_1 = require("uuid");
const domain_exception_1 = require("../../common/errors/domain.exception");
const error_codes_1 = require("../../common/errors/error-codes");
const tenant_prisma_service_1 = require("../../database/tenant-prisma.service");
const hotel_ari_rules_1 = require("./hotel-ari.rules");
let HotelAriService = class HotelAriService {
    db;
    constructor(db) {
        this.db = db;
    }
    calendar(businessId, propertyId, query) {
        const dates = this.range(query.from, query.to);
        return this.db.forTenant(businessId, async (tx) => {
            const property = await this.property(tx, businessId, propertyId);
            const effectiveBusinessId = property.businessId || businessId;
            const where = { businessId: effectiveBusinessId, propertyId, date: { gte: dates[0], lte: dates.at(-1) } };
            const [inventory, rates, restrictions] = await Promise.all([
                tx.hotelInventoryDay.findMany({ where, orderBy: [{ roomTypeId: 'asc' }, { date: 'asc' }] }),
                tx.hotelRateDay.findMany({ where, orderBy: [{ roomTypeId: 'asc' }, { ratePlanId: 'asc' }, { date: 'asc' }] }),
                tx.hotelRestrictionDay.findMany({ where, orderBy: [{ roomTypeId: 'asc' }, { ratePlanId: 'asc' }, { date: 'asc' }] }),
            ]);
            return { propertyId, timeZone: property.timeZone, from: query.from, to: query.to, inventory: inventory.map((row) => ({ ...row, available: row.total - row.sold - row.held - row.blocked - row.outOfOrder })), rates, restrictions };
        });
    }
    generate(businessId, actorId, key, propertyId, days) {
        return this.mutate(businessId, actorId, key, 'hotel.ari.generated', { propertyId, days }, async (tx) => {
            const dates = Array.from({ length: days }, (_, index) => new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate() + index)));
            return this.generateWithin(tx, businessId, propertyId, dates);
        }, propertyId);
    }
    bulkUpdate(businessId, actorId, key, propertyId, dto) {
        const dates = this.range(dto.from, dto.to, dto.weekdays);
        if (!dates.length)
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'No dates match the selected weekdays', common_1.HttpStatus.BAD_REQUEST);
        const inventoryData = this.defined(dto, ['total', 'blocked', 'outOfOrder', 'inventoryStopSell']);
        const rateData = this.defined(dto, ['basePrice', 'extraAdultPrice', 'extraChildPrice', 'singleOccupancyPrice']);
        const restrictionData = this.defined(dto, ['minStay', 'maxStay', 'closedToArrival', 'closedToDeparture', 'restrictionStopSell']);
        if (!Object.keys(inventoryData).length && !Object.keys(rateData).length && !Object.keys(restrictionData).length)
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'At least one ARI value is required', common_1.HttpStatus.BAD_REQUEST);
        return this.mutate(businessId, actorId, key, 'hotel.ari.bulk_updated', { propertyId, ...dto }, async (tx) => {
            const prop = await this.property(tx, businessId, propertyId);
            const effectiveBusinessId = prop.businessId || businessId;
            const roomTypes = await tx.hotelRoomType.findMany({ where: { propertyId, id: { in: dto.roomTypeIds }, isActive: true }, select: { id: true, totalRooms: true } });
            if (roomTypes.length !== new Set(dto.roomTypeIds).size)
                this.invalid('One or more room types are invalid');
            const links = await tx.hotelRoomTypeRatePlan.findMany({ where: { roomTypeId: { in: dto.roomTypeIds }, ...(dto.ratePlanIds?.length ? { ratePlanId: { in: dto.ratePlanIds } } : {}) } });
            if ((Object.keys(rateData).length || Object.keys(restrictionData).length) && !links.length)
                this.invalid('No matching room type/rate plan combinations');
            await this.generateWithin(tx, effectiveBusinessId, propertyId, dates, roomTypes, links);
            const baseWhere = { businessId: effectiveBusinessId, propertyId, roomTypeId: { in: dto.roomTypeIds }, date: { in: dates } };
            const [inventory, rates, restrictions] = await Promise.all([
                tx.hotelInventoryDay.findMany({ where: baseWhere }),
                tx.hotelRateDay.findMany({ where: { ...baseWhere, ...(dto.ratePlanIds?.length ? { ratePlanId: { in: dto.ratePlanIds } } : {}) } }),
                tx.hotelRestrictionDay.findMany({ where: { ...baseWhere, ...(dto.ratePlanIds?.length ? { ratePlanId: { in: dto.ratePlanIds } } : {}) } }),
            ]);
            if (inventory.some((row) => (dto.total ?? row.total) < row.sold + row.held + (dto.blocked ?? row.blocked) + (dto.outOfOrder ?? row.outOfOrder)))
                this.invalid('Available inventory cannot become negative');
            if (restrictions.some((row) => (dto.maxStay ?? row.maxStay ?? Number.MAX_SAFE_INTEGER) < (dto.minStay ?? row.minStay)))
                this.invalid('Maximum stay cannot be lower than minimum stay');
            const snapshot = this.snapshot(inventory, rates, restrictions);
            const inventoryUpdate = { ...(dto.total === undefined ? {} : { total: dto.total }), ...(dto.blocked === undefined ? {} : { blocked: dto.blocked }), ...(dto.outOfOrder === undefined ? {} : { outOfOrder: dto.outOfOrder }), ...(dto.inventoryStopSell === undefined ? {} : { stopSell: dto.inventoryStopSell }), version: { increment: 1 } };
            const rateUpdate = { ...(dto.basePrice === undefined ? {} : { basePrice: dto.basePrice }), ...(dto.extraAdultPrice === undefined ? {} : { extraAdultPrice: dto.extraAdultPrice }), ...(dto.extraChildPrice === undefined ? {} : { extraChildPrice: dto.extraChildPrice }), ...(dto.singleOccupancyPrice === undefined ? {} : { singleOccupancyPrice: dto.singleOccupancyPrice }), version: { increment: 1 } };
            const restrictionUpdate = { ...(dto.minStay === undefined ? {} : { minStay: dto.minStay }), ...(dto.maxStay === undefined ? {} : { maxStay: dto.maxStay }), ...(dto.closedToArrival === undefined ? {} : { closedToArrival: dto.closedToArrival }), ...(dto.closedToDeparture === undefined ? {} : { closedToDeparture: dto.closedToDeparture }), ...(dto.restrictionStopSell === undefined ? {} : { stopSell: dto.restrictionStopSell }), version: { increment: 1 } };
            const counts = { inventory: Object.keys(inventoryData).length ? (await tx.hotelInventoryDay.updateMany({ where: baseWhere, data: inventoryUpdate })).count : 0, rates: Object.keys(rateData).length ? (await tx.hotelRateDay.updateMany({ where: { ...baseWhere, ...(dto.ratePlanIds?.length ? { ratePlanId: { in: dto.ratePlanIds } } : {}) }, data: rateUpdate })).count : 0, restrictions: Object.keys(restrictionData).length ? (await tx.hotelRestrictionDay.updateMany({ where: { ...baseWhere, ...(dto.ratePlanIds?.length ? { ratePlanId: { in: dto.ratePlanIds } } : {}) }, data: restrictionUpdate })).count : 0 };
            const batch = await tx.hotelAriChangeBatch.create({ data: { id: (0, uuid_1.v7)(), businessId, propertyId, actorId, request: dto, beforeSnapshot: snapshot } });
            await tx.outboxEvent.create({ data: { id: (0, uuid_1.v7)(), businessId, eventType: 'inventory.changed', aggregateId: propertyId, payload: { propertyId, from: dto.from, to: dto.to, roomTypeIds: dto.roomTypeIds } } });
            await tx.outboxEvent.create({ data: { id: (0, uuid_1.v7)(), businessId, eventType: 'rates.changed', aggregateId: propertyId, payload: { propertyId, from: dto.from, to: dto.to, roomTypeIds: dto.roomTypeIds } } });
            return { batchId: batch.id, dates: dates.length, updated: counts };
        }, propertyId);
    }
    undoLast(businessId, actorId, key, propertyId) {
        return this.mutate(businessId, actorId, key, 'hotel.ari.bulk_reverted', { propertyId }, async (tx) => {
            await this.property(tx, businessId, propertyId);
            const batch = await tx.hotelAriChangeBatch.findFirst({ where: { businessId, propertyId, revertedAt: null }, orderBy: { createdAt: 'desc' } });
            if (!batch)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'No ARI bulk change is available to undo', common_1.HttpStatus.NOT_FOUND);
            const snapshot = batch.beforeSnapshot;
            for (const row of snapshot.inventory)
                await tx.hotelInventoryDay.update({ where: { id: String(row.id) }, data: this.restore(row, ['total', 'sold', 'held', 'blocked', 'outOfOrder', 'stopSell', 'version']) });
            for (const row of snapshot.rates)
                await tx.hotelRateDay.update({ where: { id: String(row.id) }, data: this.restore(row, ['basePrice', 'extraAdultPrice', 'extraChildPrice', 'singleOccupancyPrice', 'version']) });
            for (const row of snapshot.restrictions)
                await tx.hotelRestrictionDay.update({ where: { id: String(row.id) }, data: this.restore(row, ['minStay', 'maxStay', 'closedToArrival', 'closedToDeparture', 'stopSell', 'version']) });
            await tx.hotelAriChangeBatch.update({ where: { id: batch.id }, data: { revertedAt: new Date() } });
            await tx.outboxEvent.create({ data: { id: (0, uuid_1.v7)(), businessId, eventType: 'inventory.changed', aggregateId: propertyId, payload: { propertyId, revertedBatchId: batch.id } } });
            await tx.outboxEvent.create({ data: { id: (0, uuid_1.v7)(), businessId, eventType: 'rates.changed', aggregateId: propertyId, payload: { propertyId, revertedBatchId: batch.id } } });
            return { revertedBatchId: batch.id };
        }, propertyId);
    }
    async generateForProperty(businessId, propertyId, days = 400) { const dates = Array.from({ length: days }, (_, i) => new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate() + i))); return this.db.forTenant(businessId, (tx) => this.generateWithin(tx, businessId, propertyId, dates)); }
    async generateWithin(tx, businessId, propertyId, dates, suppliedRoomTypes, suppliedLinks) { const prop = await this.property(tx, businessId, propertyId); const effectiveBusinessId = prop.businessId || businessId; const roomTypes = suppliedRoomTypes ?? await tx.hotelRoomType.findMany({ where: { propertyId, isActive: true }, select: { id: true, totalRooms: true } }); const links = suppliedLinks ?? await tx.hotelRoomTypeRatePlan.findMany({ where: { roomTypeId: { in: roomTypes.map((r) => r.id) } } }); const outOfOrderGroups = await tx.hotelRoom.groupBy({ by: ['roomTypeId'], where: { propertyId, roomTypeId: { in: roomTypes.map((r) => r.id) }, status: 'OUT_OF_ORDER' }, _count: { _all: true } }); const outOfOrderByType = new Map(outOfOrderGroups.map((row) => [row.roomTypeId, row._count._all])); const inventory = roomTypes.flatMap((roomType) => dates.map((date) => ({ id: (0, uuid_1.v7)(), businessId: effectiveBusinessId, propertyId, roomTypeId: roomType.id, date, total: roomType.totalRooms, outOfOrder: outOfOrderByType.get(roomType.id) ?? 0 }))); const restrictions = links.flatMap((link) => dates.map((date) => ({ id: (0, uuid_1.v7)(), businessId: effectiveBusinessId, propertyId, roomTypeId: link.roomTypeId, ratePlanId: link.ratePlanId, date }))); const rates = links.flatMap((link) => dates.map((date) => ({ id: (0, uuid_1.v7)(), businessId: effectiveBusinessId, propertyId, roomTypeId: link.roomTypeId, ratePlanId: link.ratePlanId, date, basePrice: 0 }))); const inventoryResult = inventory.length ? await tx.hotelInventoryDay.createMany({ data: inventory, skipDuplicates: true }) : { count: 0 }; const restrictionResult = restrictions.length ? await tx.hotelRestrictionDay.createMany({ data: restrictions, skipDuplicates: true }) : { count: 0 }; const rateResult = rates.length ? await tx.hotelRateDay.createMany({ data: rates, skipDuplicates: true }) : { count: 0 }; return { inventoryCreated: inventoryResult.count, ratesCreated: rateResult.count, restrictionsCreated: restrictionResult.count, through: dates.at(-1)?.toISOString().slice(0, 10) }; }
    range(from, to, weekdays) { try {
        return (0, hotel_ari_rules_1.datesInRange)(from, to, weekdays);
    }
    catch (error) {
        throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, error.message, common_1.HttpStatus.BAD_REQUEST);
    } }
    defined(dto, keys) { return Object.fromEntries(keys.filter((key) => dto[key] !== undefined).map((key) => [key, dto[key]])); }
    snapshot(inventory, rates, restrictions) { return JSON.parse(JSON.stringify({ inventory, rates, restrictions })); }
    restore(row, keys) { return Object.fromEntries(keys.map((key) => [key, row[key]])); }
    async property(tx, businessId, id) { let property = await tx.hotelProperty.findFirst({ where: { id, businessId } }); if (!property)
        throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Property not found', common_1.HttpStatus.NOT_FOUND); return property; }
    invalid(message) { throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, message, common_1.HttpStatus.BAD_REQUEST); }
    mutate(businessId, actorId, key, eventType, payload, work, aggregateId) { if (!key)
        throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.IDEMPOTENCY_KEY_REQUIRED, 'Idempotency-Key is required', common_1.HttpStatus.BAD_REQUEST); const requestHash = (0, node_crypto_1.createHash)('sha256').update(JSON.stringify({ eventType, payload })).digest('hex'); return this.db.forTenant(businessId, async (tx) => { const replay = await tx.idempotencyKey.findUnique({ where: { businessId_key: { businessId, key } } }); if (replay) {
        if (replay.requestHash !== requestHash)
            this.invalid('Idempotency-Key was used for another request');
        return replay.responseBody;
    } const result = await work(tx); const responseBody = JSON.parse(JSON.stringify(result)); await tx.outboxEvent.create({ data: { id: (0, uuid_1.v7)(), businessId, eventType, aggregateId, payload: { aggregateId, actorId } } }); await tx.auditLog.create({ data: { id: (0, uuid_1.v7)(), businessId, actorId, action: eventType, entityType: 'hotel_ari', entityId: aggregateId, after: responseBody, requestId: (0, uuid_1.v7)() } }); await tx.idempotencyKey.create({ data: { id: (0, uuid_1.v7)(), businessId, key, requestHash, statusCode: 200, responseBody, expiresAt: new Date(Date.now() + 86_400_000) } }); return result; }); }
};
exports.HotelAriService = HotelAriService;
exports.HotelAriService = HotelAriService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [tenant_prisma_service_1.TenantPrismaService])
], HotelAriService);
//# sourceMappingURL=hotel-ari.service.js.map