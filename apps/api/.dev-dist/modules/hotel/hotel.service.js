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
exports.HotelService = void 0;
const registered_hotel_property_1 = require("./registered-hotel-property");
const node_crypto_1 = require("node:crypto");
const common_1 = require("@nestjs/common");
const uuid_1 = require("uuid");
const domain_exception_1 = require("../../common/errors/domain.exception");
const error_codes_1 = require("../../common/errors/error-codes");
const tenant_prisma_service_1 = require("../../database/tenant-prisma.service");
const hotel_rules_1 = require("./hotel-rules");
const includeProperty = {
    amenities: { include: { amenity: true } },
    policies: { orderBy: { version: 'desc' } },
    rooms: {
        include: {
            roomType: true,
            assignments: { where: { status: 'ACTIVE' } }
        },
        orderBy: { number: 'asc' }
    },
    roomTypes: {
        include: {
            amenities: { include: { amenity: true } },
            rooms: {
                include: {
                    assignments: { where: { status: 'ACTIVE' } }
                }
            },
            ratePlans: { include: { ratePlan: true } },
            media: true,
            mediaAssets: { orderBy: { sortOrder: 'asc' } }
        },
        orderBy: { sort: 'asc' }
    },
    ratePlans: { include: { roomTypes: true }, orderBy: { createdAt: 'asc' } },
    media: { orderBy: { sort: 'asc' } },
    mediaAssets: { orderBy: { sortOrder: 'asc' } }
};
let HotelService = class HotelService {
    db;
    constructor(db) {
        this.db = db;
    }
    amenities(businessId) { return this.db.forTenant(businessId, (tx) => tx.hotelAmenity.findMany({ where: { isActive: true }, orderBy: [{ category: 'asc' }, { name: 'asc' }] })); }
    list(businessId) {
        return this.db.forTenant(businessId, async (tx) => {
            await (0, registered_hotel_property_1.ensureRegisteredHotelProperty)(tx, businessId);
            return tx.hotelProperty.findMany({
                where: { businessId }, include: includeProperty, orderBy: { createdAt: 'asc' },
            });
        });
    }
    async get(businessId, id) {
        const value = await this.db.forTenant(businessId, (tx) => tx.hotelProperty.findFirst({ where: { id, businessId }, include: includeProperty }));
        if (!value)
            this.notFound('Property');
        return value;
    }
    createProperty(businessId, actorId, key, dto) {
        return this.mutate(businessId, actorId, key, 'hotel.property.created', dto, async (tx) => {
            if (dto.branchId && !await tx.branch.findFirst({ where: { id: dto.branchId, businessId, deletedAt: null } }))
                this.notFound('Branch');
            await tx.businessIndustryPack.upsert({ where: { businessId_pack: { businessId, pack: 'HOTEL' } }, create: { id: (0, uuid_1.v7)(), businessId, pack: 'HOTEL', settings: { paymentModel: 'PAY_AT_HOTEL', advancePercent: 20 } }, update: { enabled: true } });
            const property = await tx.hotelProperty.create({
                data: {
                    id: (0, uuid_1.v7)(),
                    businessId,
                    ...dto,
                    slug: dto.slug.trim().toLowerCase(),
                    status: 'LIVE',
                    listedOnMarketplace: true,
                },
            });
            await tx.hotelPropertyPolicy.create({ data: { id: (0, uuid_1.v7)(), propertyId: property.id, version: 1, name: 'Standard flexible policy', cancellation: { freeUntilHours: 24, latePenalty: 'FIRST_NIGHT' }, childPolicy: { freeAgeMax: 5 }, extraBedPolicy: { available: false }, paymentPolicy: { model: 'PAY_AT_HOTEL', advancePercent: 20 }, idRequirements: { localIdAllowed: dto.localIdAllowed ?? false } } });
            return tx.hotelProperty.findUniqueOrThrow({ where: { id: property.id }, include: includeProperty });
        });
    }
    updateProperty(businessId, actorId, key, id, dto) { return this.mutate(businessId, actorId, key, 'hotel.property.updated', { id, ...dto }, async (tx) => { const current = await this.property(tx, businessId, id); if (dto.status === 'LIVE') {
        const [roomTypes, ratePlans, activePolicy] = await Promise.all([tx.hotelRoomType.count({ where: { propertyId: id, isActive: true } }), tx.hotelRatePlan.count({ where: { propertyId: id, isActive: true } }), tx.hotelPropertyPolicy.count({ where: { propertyId: id, isActive: true } })]);
        if (!(0, hotel_rules_1.canPublishProperty)({ roomTypes, ratePlans, activePolicy: activePolicy > 0, address: Boolean(dto.addressLine1 ?? current.addressLine1) }))
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'Complete an active policy, room type and rate plan before going live', common_1.HttpStatus.CONFLICT);
    } return tx.hotelProperty.update({ where: { id }, data: dto, include: includeProperty }); }); }
    setAmenities(businessId, actorId, key, id, dto) { return this.mutate(businessId, actorId, key, 'hotel.property.amenities_updated', { id, ...dto }, async (tx) => { await this.property(tx, businessId, id); const count = await tx.hotelAmenity.count({ where: { id: { in: dto.amenityIds }, isActive: true } }); if (count !== new Set(dto.amenityIds).size)
        throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'One or more amenities are invalid', common_1.HttpStatus.BAD_REQUEST); await tx.hotelPropertyAmenity.deleteMany({ where: { propertyId: id } }); await tx.hotelPropertyAmenity.createMany({ data: [...new Set(dto.amenityIds)].map((amenityId) => ({ propertyId: id, amenityId })) }); return tx.hotelProperty.findUniqueOrThrow({ where: { id }, include: includeProperty }); }); }
    createPolicy(businessId, actorId, key, id, dto) { return this.mutate(businessId, actorId, key, 'hotel.policy.created', { id, ...dto }, async (tx) => { await this.property(tx, businessId, id); const current = await tx.hotelPropertyPolicy.aggregate({ where: { propertyId: id }, _max: { version: true } }); await tx.hotelPropertyPolicy.updateMany({ where: { propertyId: id, isActive: true }, data: { isActive: false } }); return tx.hotelPropertyPolicy.create({ data: { id: (0, uuid_1.v7)(), propertyId: id, version: (current._max.version ?? 0) + 1, name: dto.name, cancellation: dto.cancellation, childPolicy: dto.childPolicy, extraBedPolicy: dto.extraBedPolicy, paymentPolicy: dto.paymentPolicy, idRequirements: dto.idRequirements } }); }); }
    createRoomType(businessId, actorId, key, propertyId, dto) { return this.mutate(businessId, actorId, key, 'hotel.room_type.created', { propertyId, ...dto }, async (tx) => { await this.property(tx, businessId, propertyId); this.occupancy(dto.maxAdults, dto.maxChildren ?? 0, dto.maxOccupancy, dto.baseOccupancy ?? 2); const { amenityIds = [], ...data } = dto; return tx.hotelRoomType.create({ data: { id: (0, uuid_1.v7)(), propertyId, ...data, amenities: { create: [...new Set(amenityIds)].map((amenityId) => ({ amenityId })) } }, include: { amenities: { include: { amenity: true } }, rooms: true } }); }); }
    updateRoomType(businessId, actorId, key, id, dto) { return this.mutate(businessId, actorId, key, 'hotel.room_type.updated', { id, ...dto }, async (tx) => { let existing = await tx.hotelRoomType.findFirst({ where: { id, property: { businessId } } }); if (!existing)
        this.notFound('Room type'); const { amenityIds, ...data } = dto; this.occupancy(data.maxAdults ?? existing.maxAdults, data.maxChildren ?? existing.maxChildren, data.maxOccupancy ?? existing.maxOccupancy, data.baseOccupancy ?? existing.baseOccupancy); if (amenityIds) {
        await tx.hotelRoomTypeAmenity.deleteMany({ where: { roomTypeId: id } });
        await tx.hotelRoomTypeAmenity.createMany({ data: [...new Set(amenityIds)].map((amenityId) => ({ roomTypeId: id, amenityId })) });
    } return tx.hotelRoomType.update({ where: { id }, data, include: { amenities: { include: { amenity: true } }, rooms: true } }); }); }
    createRoom(businessId, actorId, key, propertyId, dto) { return this.mutate(businessId, actorId, key, 'hotel.room.created', { propertyId, ...dto }, async (tx) => { const prop = await this.property(tx, businessId, propertyId); const effectiveBizId = prop.businessId || businessId; if (!await tx.hotelRoomType.findFirst({ where: { id: dto.roomTypeId, propertyId } }))
        this.notFound('Room type'); const room = await tx.hotelRoom.create({ data: { id: (0, uuid_1.v7)(), propertyId, ...dto } }); await tx.hotelRoomType.update({ where: { id: dto.roomTypeId }, data: { totalRooms: { increment: 1 } } }); await tx.hotelInventoryDay.updateMany({ where: { businessId: effectiveBizId, propertyId, roomTypeId: dto.roomTypeId, date: { gte: new Date(new Date().toISOString().slice(0, 10)) } }, data: { total: { increment: 1 }, version: { increment: 1 } } }); return room; }); }
    updateRoom(businessId, actorId, key, id, dto) { return this.mutate(businessId, actorId, key, 'hotel.room.updated', { id, ...dto }, async (tx) => { let existing = await tx.hotelRoom.findFirst({ where: { id, property: { businessId } }, include: { property: true } }); if (!existing)
        this.notFound('Room'); if (dto.status && dto.status !== existing.status) {
        const delta = dto.status === 'OUT_OF_ORDER' ? 1 : -1;
        if (delta > 0) {
            const unavailable = await tx.$queryRaw `SELECT COUNT(*)::bigint AS count FROM hotel_inventory_days WHERE business_id=${existing.property?.businessId ?? businessId}::uuid AND room_type_id=${existing.roomTypeId}::uuid AND date >= CURRENT_DATE AND total - sold - held - blocked - out_of_order < 1`;
            if (Number(unavailable[0]?.count ?? 0) > 0)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'Room cannot be taken out of order because one or more nights have no remaining availability', common_1.HttpStatus.CONFLICT);
        }
        await tx.hotelInventoryDay.updateMany({ where: { businessId: existing.property?.businessId ?? businessId, roomTypeId: existing.roomTypeId, date: { gte: new Date(new Date().toISOString().slice(0, 10)) } }, data: { outOfOrder: delta > 0 ? { increment: 1 } : { decrement: 1 }, version: { increment: 1 } } });
        await tx.outboxEvent.create({ data: { id: (0, uuid_1.v7)(), businessId: existing.property?.businessId ?? businessId, eventType: 'inventory.changed', aggregateId: existing.propertyId, payload: { propertyId: existing.propertyId, roomTypeId: existing.roomTypeId, reason: 'ROOM_STATUS_CHANGED' } } });
    } return tx.hotelRoom.update({ where: { id }, data: dto }); }); }
    deleteRoom(businessId, id) { return this.db.forTenant(businessId, async (tx) => { let existing = await tx.hotelRoom.findFirst({ where: { id, property: { businessId } }, include: { assignments: { where: { status: 'ACTIVE' } } } }); if (!existing)
        this.notFound('Room'); if (existing.assignments?.length > 0)
        throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'Cannot delete room with active guest reservation', common_1.HttpStatus.CONFLICT); await tx.hotelHousekeepingTask.deleteMany({ where: { roomId: id } }); await tx.hotelRoomMaintenanceTicket.deleteMany({ where: { propertyId: existing.propertyId, roomNumber: existing.number } }); await tx.hotelRoomType.update({ where: { id: existing.roomTypeId }, data: { totalRooms: { decrement: 1 } } }); return tx.hotelRoom.delete({ where: { id } }); }); }
    deleteRoomType(businessId, id) { return this.db.forTenant(businessId, async (tx) => { let existing = await tx.hotelRoomType.findFirst({ where: { id, property: { businessId } }, include: { rooms: true } }); if (!existing)
        this.notFound('Room type'); if (existing.rooms?.length > 0)
        throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'Cannot delete room type assigned to active rooms. Delete or reassign rooms first.', common_1.HttpStatus.CONFLICT); await tx.hotelRoomTypeAmenity.deleteMany({ where: { roomTypeId: id } }); await tx.hotelRoomTypeRatePlan.deleteMany({ where: { roomTypeId: id } }); return tx.hotelRoomType.delete({ where: { id } }); }); }
    createRatePlan(businessId, actorId, key, propertyId, dto) { return this.mutate(businessId, actorId, key, 'hotel.rate_plan.created', { propertyId, ...dto }, async (tx) => { await this.property(tx, businessId, propertyId); await this.validateRatePlan(tx, propertyId, dto); const { roomTypeIds, ...data } = dto; return tx.hotelRatePlan.create({ data: { id: (0, uuid_1.v7)(), propertyId, ...data, advancePercent: data.advancePercent ?? 20, roomTypes: { create: [...new Set(roomTypeIds)].map((roomTypeId) => ({ roomTypeId })) } }, include: { roomTypes: true } }); }); }
    updateRatePlan(businessId, actorId, key, id, dto) { return this.mutate(businessId, actorId, key, 'hotel.rate_plan.updated', { id, ...dto }, async (tx) => { let existing = await tx.hotelRatePlan.findFirst({ where: { id, property: { businessId } } }); if (!existing)
        this.notFound('Rate plan'); const { roomTypeIds, ...data } = dto; await this.validateRatePlan(tx, existing.propertyId, { ...data, roomTypeIds: roomTypeIds ?? [] }, id); if (roomTypeIds) {
        await tx.hotelRoomTypeRatePlan.deleteMany({ where: { ratePlanId: id } });
        await tx.hotelRoomTypeRatePlan.createMany({ data: [...new Set(roomTypeIds)].map((roomTypeId) => ({ ratePlanId: id, roomTypeId })) });
    } return tx.hotelRatePlan.update({ where: { id }, data, include: { roomTypes: true } }); }); }
    async property(tx, businessId, id) {
        let value = await tx.hotelProperty.findFirst({ where: { id, businessId } });
        if (!value)
            this.notFound('Property');
        return value;
    }
    occupancy(adults, children, maximum, base) { if (!(0, hotel_rules_1.validateOccupancy)(adults, children, maximum, base))
        throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'Occupancy values are inconsistent', common_1.HttpStatus.BAD_REQUEST); }
    async validateRatePlan(tx, propertyId, dto, selfId) { if (dto.cancellationPolicyId && !await tx.hotelPropertyPolicy.findFirst({ where: { id: dto.cancellationPolicyId, propertyId } }))
        this.notFound('Cancellation policy'); if (dto.derivedFromRatePlanId) {
        if (dto.derivedFromRatePlanId === selfId || !await tx.hotelRatePlan.findFirst({ where: { id: dto.derivedFromRatePlanId, propertyId } }))
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'Invalid derived rate plan', common_1.HttpStatus.BAD_REQUEST);
    } if (dto.roomTypeIds?.length && await tx.hotelRoomType.count({ where: { id: { in: dto.roomTypeIds }, propertyId } }) !== new Set(dto.roomTypeIds).size)
        this.notFound('Room type'); }
    notFound(name) { throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, `${name} not found`, common_1.HttpStatus.NOT_FOUND); }
    mutate(businessId, actorId, key, eventType, payload, work) {
        const effectiveKey = key || (0, uuid_1.v7)();
        const hash = (0, node_crypto_1.createHash)('sha256').update(JSON.stringify({ eventType, payload })).digest('hex');
        return this.db.forTenant(businessId, async (tx) => {
            const replay = await tx.idempotencyKey.findUnique({ where: { businessId_key: { businessId, key: effectiveKey } } });
            if (replay) {
                if (replay.requestHash !== hash)
                    throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'Idempotency-Key was used for another request', common_1.HttpStatus.CONFLICT);
                return replay.responseBody;
            }
            const result = await work(tx);
            const aggregateId = result?.id ?? businessId;
            const json = JSON.parse(JSON.stringify(result));
            await tx.outboxEvent.create({ data: { id: (0, uuid_1.v7)(), businessId, eventType, aggregateId, payload: { aggregateId, actorId } } });
            await tx.auditLog.create({ data: { id: (0, uuid_1.v7)(), businessId, actorId, action: eventType, entityType: eventType.split('.')[1] ?? 'hotel', entityId: aggregateId, after: json, requestId: (0, uuid_1.v7)() } });
            await tx.idempotencyKey.create({ data: { id: (0, uuid_1.v7)(), businessId, key: effectiveKey, requestHash: hash, statusCode: 200, responseBody: json, expiresAt: new Date(Date.now() + 86_400_000) } });
            return result;
        });
    }
};
exports.HotelService = HotelService;
exports.HotelService = HotelService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [tenant_prisma_service_1.TenantPrismaService])
], HotelService);
//# sourceMappingURL=hotel.service.js.map