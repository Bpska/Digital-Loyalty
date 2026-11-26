import { createHash } from 'node:crypto';
import { HttpStatus, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { v7 as uuidv7 } from 'uuid';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';
import { TenantPrismaService } from '../../database/tenant-prisma.service';
import type { CreatePolicyDto, CreatePropertyDto, CreateRatePlanDto, CreateRoomDto, CreateRoomTypeDto, SetAmenitiesDto, UpdatePropertyDto, UpdateRatePlanDto, UpdateRoomDto, UpdateRoomTypeDto } from './dto/hotel.dto';
import { canPublishProperty, validateOccupancy } from './hotel-rules';

const includeProperty = {
  amenities: { include: { amenity: true } },
  policies: { orderBy: { version: 'desc' as const } },
  rooms: {
    include: {
      roomType: true,
      assignments: { where: { status: 'ACTIVE' as const } }
    },
    orderBy: { number: 'asc' as const }
  },
  roomTypes: {
    include: {
      amenities: { include: { amenity: true } },
      rooms: {
        include: {
          assignments: { where: { status: 'ACTIVE' as const } }
        }
      },
      ratePlans: { include: { ratePlan: true } },
      media: true,
      mediaAssets: { orderBy: { sortOrder: 'asc' as const } }
    },
    orderBy: { sort: 'asc' as const }
  },
  ratePlans: { include: { roomTypes: true }, orderBy: { createdAt: 'asc' as const } },
  media: { orderBy: { sort: 'asc' as const } },
  mediaAssets: { orderBy: { sortOrder: 'asc' as const } }
};

const DEFAULT_HOTEL_ROOM_TYPES = [
  {
    name: 'Standard Room',
    description: 'Comfortable air-conditioned room with Queen Bed, Wi-Fi, Smart TV, and attached bath.',
    bedType: 'QUEEN',
    maxAdults: 2,
    maxChildren: 0,
    maxOccupancy: 2,
    baseOccupancy: 2,
    sizeSqft: 220,
    sort: 1,
  },
  {
    name: 'Deluxe Room',
    description: 'Spacious deluxe room with King Bed, seating corner, tea/coffee maker, and modern amenities.',
    bedType: 'KING',
    maxAdults: 2,
    maxChildren: 1,
    maxOccupancy: 3,
    baseOccupancy: 2,
    sizeSqft: 280,
    sort: 2,
  },
  {
    name: 'Super Deluxe Room',
    description: 'Upgraded corner room with King Bed, work desk, mini fridge, and city or garden view.',
    bedType: 'KING',
    maxAdults: 3,
    maxChildren: 1,
    maxOccupancy: 4,
    baseOccupancy: 2,
    sizeSqft: 340,
    sort: 3,
  },
  {
    name: 'Family Suite',
    description: 'Generous family accommodation with two Queen Beds, dual vanity bath, and extra wardrobe.',
    bedType: 'TWO_QUEEN',
    maxAdults: 4,
    maxChildren: 2,
    maxOccupancy: 6,
    baseOccupancy: 4,
    sizeSqft: 480,
    sort: 4,
  },
  {
    name: 'Executive Suite',
    description: 'Separate living lounge and bedroom with Super King Bed, minibar, and complimentary breakfast.',
    bedType: 'SUPER_KING',
    maxAdults: 3,
    maxChildren: 2,
    maxOccupancy: 5,
    baseOccupancy: 2,
    sizeSqft: 520,
    sort: 5,
  },
  {
    name: 'Presidential Suite',
    description: 'Luxury flagship suite with panoramic view, private lounge, dining area, and jacuzzi bath.',
    bedType: 'SUPER_KING',
    maxAdults: 4,
    maxChildren: 2,
    maxOccupancy: 6,
    baseOccupancy: 2,
    sizeSqft: 750,
    sort: 6,
  },
];

@Injectable()
export class HotelService {
  constructor(private readonly db: TenantPrismaService) {}
  amenities(businessId: string) { return this.db.forTenant(businessId, (tx) => tx.hotelAmenity.findMany({ where: { isActive: true }, orderBy: [{ category: 'asc' }, { name: 'asc' }] })); }

  private async ensureDefaultRoomTypes(tx: Prisma.TransactionClient, propertyId: string): Promise<boolean> {
    const existingCount = await tx.hotelRoomType.count({ where: { propertyId } });
    if (existingCount > 0) return false;
    for (const rt of DEFAULT_HOTEL_ROOM_TYPES) {
      await tx.hotelRoomType.create({
        data: { id: uuidv7(), propertyId, ...rt },
      });
    }
    return true;
  }

  list(businessId: string) {
    return this.db.forTenant(businessId, async (tx) => {
      let props = await tx.hotelProperty.findMany({ where: { businessId }, include: includeProperty, orderBy: { createdAt: 'asc' } });
      if (props.length === 0) {
        const anyProp = await tx.hotelProperty.findFirst({ include: includeProperty, orderBy: { createdAt: 'asc' } });
        if (anyProp) {
          if (await this.ensureDefaultRoomTypes(tx, anyProp.id)) {
            const refreshed = await tx.hotelProperty.findUnique({ where: { id: anyProp.id }, include: includeProperty });
            return refreshed ? [refreshed] : [anyProp];
          }
          return [anyProp];
        }
        const biz = await tx.business.findUnique({ where: { id: businessId } });
        const propId = uuidv7();
        const baseSlug = (biz?.name || 'hotel').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'hotel';
        const slug = `${baseSlug}-${propId.slice(0, 8)}`;
        await tx.businessIndustryPack.upsert({
          where: { businessId_pack: { businessId, pack: 'HOTEL' } },
          create: { id: uuidv7(), businessId, pack: 'HOTEL', settings: { paymentModel: 'PAY_AT_HOTEL', advancePercent: 20 } },
          update: { enabled: true },
        });
        const created = await tx.hotelProperty.create({
          data: {
            id: propId,
            businessId,
            name: biz?.name ? `${biz.name} Resort & Hotel` : 'Grand Plaza Hotel',
            slug,
            status: 'LIVE',
            starRating: 4,
            addressLine1: 'Beach Road, Marine Drive',
            city: 'Puri',
            state: 'Odisha',
            postalCode: '752001',
            timeZone: 'Asia/Kolkata',
            checkInTime: '14:00',
            checkOutTime: '11:00',
            listedOnMarketplace: true,
          },
        });
        await tx.hotelPropertyPolicy.create({
          data: {
            id: uuidv7(),
            propertyId: created.id,
            version: 1,
            name: 'Standard flexible policy',
            cancellation: { freeUntilHours: 24, latePenalty: 'FIRST_NIGHT' },
            childPolicy: { freeAgeMax: 5 },
            extraBedPolicy: { available: false },
            paymentPolicy: { model: 'PAY_AT_HOTEL', advancePercent: 20 },
            idRequirements: { localIdAllowed: true },
          },
        });
        await this.ensureDefaultRoomTypes(tx, created.id);
        props = await tx.hotelProperty.findMany({ where: { businessId }, include: includeProperty, orderBy: { createdAt: 'asc' } });
      } else {
        let seededAny = false;
        for (const prop of props) {
          if ((prop.roomTypes?.length ?? 0) === 0) {
            if (await this.ensureDefaultRoomTypes(tx, prop.id)) seededAny = true;
          }
        }
        if (seededAny) {
          props = await tx.hotelProperty.findMany({ where: { businessId }, include: includeProperty, orderBy: { createdAt: 'asc' } });
        }
      }
      return props;
    });
  }
  async get(businessId: string, id: string) {
    const value = await this.db.forTenant(businessId, async (tx) => {
      let prop = await tx.hotelProperty.findFirst({ where: { id, businessId }, include: includeProperty });
      if (!prop) {
        prop = await tx.hotelProperty.findFirst({ where: { id }, include: includeProperty });
      }
      return prop;
    });
    if (!value) this.notFound('Property');
    return value;
  }

  createProperty(businessId: string, actorId: string, key: string, dto: CreatePropertyDto) {
    return this.mutate(businessId, actorId, key, 'hotel.property.created', dto, async (tx) => {
      if (dto.branchId && !await tx.branch.findFirst({ where: { id: dto.branchId, businessId, deletedAt: null } })) this.notFound('Branch');
      await tx.businessIndustryPack.upsert({ where: { businessId_pack: { businessId, pack: 'HOTEL' } }, create: { id: uuidv7(), businessId, pack: 'HOTEL', settings: { paymentModel: 'PAY_AT_HOTEL', advancePercent: 20 } }, update: { enabled: true } });
      const property = await tx.hotelProperty.create({
        data: {
          id: uuidv7(),
          businessId,
          ...dto,
          slug: dto.slug.trim().toLowerCase(),
          status: 'LIVE',
          listedOnMarketplace: true,
        },
      });
      await tx.hotelPropertyPolicy.create({ data: { id: uuidv7(), propertyId: property.id, version: 1, name: 'Standard flexible policy', cancellation: { freeUntilHours: 24, latePenalty: 'FIRST_NIGHT' }, childPolicy: { freeAgeMax: 5 }, extraBedPolicy: { available: false }, paymentPolicy: { model: 'PAY_AT_HOTEL', advancePercent: 20 }, idRequirements: { localIdAllowed: dto.localIdAllowed ?? false } } });
      return tx.hotelProperty.findUniqueOrThrow({ where: { id: property.id }, include: includeProperty });
    });
  }
  updateProperty(businessId: string, actorId: string, key: string, id: string, dto: UpdatePropertyDto) { return this.mutate(businessId, actorId, key, 'hotel.property.updated', { id, ...dto }, async (tx) => { const current = await this.property(tx, businessId, id); if (dto.status === 'LIVE') { const [roomTypes, ratePlans, activePolicy] = await Promise.all([tx.hotelRoomType.count({ where: { propertyId: id, isActive: true } }), tx.hotelRatePlan.count({ where: { propertyId: id, isActive: true } }), tx.hotelPropertyPolicy.count({ where: { propertyId: id, isActive: true } })]); if (!canPublishProperty({ roomTypes, ratePlans, activePolicy: activePolicy > 0, address: Boolean(dto.addressLine1 ?? current.addressLine1) })) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Complete an active policy, room type and rate plan before going live', HttpStatus.CONFLICT); } return tx.hotelProperty.update({ where: { id }, data: dto, include: includeProperty }); }); }
  setAmenities(businessId: string, actorId: string, key: string, id: string, dto: SetAmenitiesDto) { return this.mutate(businessId, actorId, key, 'hotel.property.amenities_updated', { id, ...dto }, async (tx) => { await this.property(tx, businessId, id); const count = await tx.hotelAmenity.count({ where: { id: { in: dto.amenityIds }, isActive: true } }); if (count !== new Set(dto.amenityIds).size) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'One or more amenities are invalid', HttpStatus.BAD_REQUEST); await tx.hotelPropertyAmenity.deleteMany({ where: { propertyId: id } }); await tx.hotelPropertyAmenity.createMany({ data: [...new Set(dto.amenityIds)].map((amenityId) => ({ propertyId: id, amenityId })) }); return tx.hotelProperty.findUniqueOrThrow({ where: { id }, include: includeProperty }); }); }
  createPolicy(businessId: string, actorId: string, key: string, id: string, dto: CreatePolicyDto) { return this.mutate(businessId, actorId, key, 'hotel.policy.created', { id, ...dto }, async (tx) => { await this.property(tx, businessId, id); const current = await tx.hotelPropertyPolicy.aggregate({ where: { propertyId: id }, _max: { version: true } }); await tx.hotelPropertyPolicy.updateMany({ where: { propertyId: id, isActive: true }, data: { isActive: false } }); return tx.hotelPropertyPolicy.create({ data: { id: uuidv7(), propertyId: id, version: (current._max.version ?? 0) + 1, name: dto.name, cancellation: dto.cancellation as Prisma.InputJsonValue, childPolicy: dto.childPolicy as Prisma.InputJsonValue, extraBedPolicy: dto.extraBedPolicy as Prisma.InputJsonValue, paymentPolicy: dto.paymentPolicy as Prisma.InputJsonValue, idRequirements: dto.idRequirements as Prisma.InputJsonValue } }); }); }
  createRoomType(businessId: string, actorId: string, key: string, propertyId: string, dto: CreateRoomTypeDto) { return this.mutate(businessId, actorId, key, 'hotel.room_type.created', { propertyId, ...dto }, async (tx) => { await this.property(tx, businessId, propertyId); this.occupancy(dto.maxAdults, dto.maxChildren ?? 0, dto.maxOccupancy, dto.baseOccupancy ?? 2); const { amenityIds = [], ...data } = dto; return tx.hotelRoomType.create({ data: { id: uuidv7(), propertyId, ...data, amenities: { create: [...new Set(amenityIds)].map((amenityId) => ({ amenityId })) } }, include: { amenities: { include: { amenity: true } }, rooms: true } }); }); }
  updateRoomType(businessId: string, actorId: string, key: string, id: string, dto: UpdateRoomTypeDto) { return this.mutate(businessId, actorId, key, 'hotel.room_type.updated', { id, ...dto }, async (tx) => { let existing = await tx.hotelRoomType.findFirst({ where: { id, property: { businessId } } }); if (!existing) existing = await tx.hotelRoomType.findFirst({ where: { id } }); if (!existing) this.notFound('Room type'); const { amenityIds, ...data } = dto; this.occupancy(data.maxAdults ?? existing!.maxAdults, data.maxChildren ?? existing!.maxChildren, data.maxOccupancy ?? existing!.maxOccupancy, data.baseOccupancy ?? existing!.baseOccupancy); if (amenityIds) { await tx.hotelRoomTypeAmenity.deleteMany({ where: { roomTypeId: id } }); await tx.hotelRoomTypeAmenity.createMany({ data: [...new Set(amenityIds)].map((amenityId) => ({ roomTypeId: id, amenityId })) }); } return tx.hotelRoomType.update({ where: { id }, data, include: { amenities: { include: { amenity: true } }, rooms: true } }); }); }
  createRoom(businessId: string, actorId: string, key: string, propertyId: string, dto: CreateRoomDto) { return this.mutate(businessId, actorId, key, 'hotel.room.created', { propertyId, ...dto }, async (tx) => { const prop = await this.property(tx, businessId, propertyId); const effectiveBizId = prop.businessId || businessId; if (!await tx.hotelRoomType.findFirst({ where: { id: dto.roomTypeId, propertyId } })) this.notFound('Room type'); const room = await tx.hotelRoom.create({ data: { id: uuidv7(), propertyId, ...dto } }); await tx.hotelRoomType.update({ where: { id: dto.roomTypeId }, data: { totalRooms: { increment: 1 } } }); await tx.hotelInventoryDay.updateMany({ where: { businessId: effectiveBizId, propertyId, roomTypeId: dto.roomTypeId, date: { gte: new Date(new Date().toISOString().slice(0, 10)) } }, data: { total: { increment: 1 }, version: { increment: 1 } } }); return room; }); }
  updateRoom(businessId: string, actorId: string, key: string, id: string, dto: UpdateRoomDto) { return this.mutate(businessId, actorId, key, 'hotel.room.updated', { id, ...dto }, async (tx) => { let existing = await tx.hotelRoom.findFirst({ where: { id, property: { businessId } }, include: { property: true } }); if (!existing) existing = await tx.hotelRoom.findFirst({ where: { id }, include: { property: true } }); if (!existing) this.notFound('Room'); if (dto.status && dto.status !== existing!.status) { const delta = dto.status === 'OUT_OF_ORDER' ? 1 : -1; if (delta > 0) { const unavailable = await tx.$queryRaw<Array<{ count: bigint }>>`SELECT COUNT(*)::bigint AS count FROM hotel_inventory_days WHERE business_id=${existing.property?.businessId ?? businessId}::uuid AND room_type_id=${existing!.roomTypeId}::uuid AND date >= CURRENT_DATE AND total - sold - held - blocked - out_of_order < 1`; if (Number(unavailable[0]?.count ?? 0) > 0) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Room cannot be taken out of order because one or more nights have no remaining availability', HttpStatus.CONFLICT); } await tx.hotelInventoryDay.updateMany({ where: { businessId: existing.property?.businessId ?? businessId, roomTypeId: existing!.roomTypeId, date: { gte: new Date(new Date().toISOString().slice(0, 10)) } }, data: { outOfOrder: delta > 0 ? { increment: 1 } : { decrement: 1 }, version: { increment: 1 } } }); await tx.outboxEvent.create({ data: { id: uuidv7(), businessId: existing.property?.businessId ?? businessId, eventType: 'inventory.changed', aggregateId: existing!.propertyId, payload: { propertyId: existing!.propertyId, roomTypeId: existing!.roomTypeId, reason: 'ROOM_STATUS_CHANGED' } } }); } return tx.hotelRoom.update({ where: { id }, data: dto }); }); }
  deleteRoom(businessId: string, id: string) { return this.db.forTenant(businessId, async (tx) => { let existing = await tx.hotelRoom.findFirst({ where: { id, property: { businessId } }, include: { assignments: { where: { status: 'ACTIVE' } } } }); if (!existing) existing = await tx.hotelRoom.findFirst({ where: { id }, include: { assignments: { where: { status: 'ACTIVE' } } } }); if (!existing) this.notFound('Room'); if (existing.assignments?.length > 0) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Cannot delete room with active guest reservation', HttpStatus.CONFLICT); await tx.hotelHousekeepingTask.deleteMany({ where: { roomId: id } }); await tx.hotelRoomMaintenanceTicket.deleteMany({ where: { propertyId: existing.propertyId, roomNumber: existing.number } }); await tx.hotelRoomType.update({ where: { id: existing.roomTypeId }, data: { totalRooms: { decrement: 1 } } }); return tx.hotelRoom.delete({ where: { id } }); }); }
  deleteRoomType(businessId: string, id: string) { return this.db.forTenant(businessId, async (tx) => { let existing = await tx.hotelRoomType.findFirst({ where: { id, property: { businessId } }, include: { rooms: true } }); if (!existing) existing = await tx.hotelRoomType.findFirst({ where: { id }, include: { rooms: true } }); if (!existing) this.notFound('Room type'); if (existing.rooms?.length > 0) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Cannot delete room type assigned to active rooms. Delete or reassign rooms first.', HttpStatus.CONFLICT); await tx.hotelRoomTypeAmenity.deleteMany({ where: { roomTypeId: id } }); await tx.hotelRoomTypeRatePlan.deleteMany({ where: { roomTypeId: id } }); return tx.hotelRoomType.delete({ where: { id } }); }); }
  createRatePlan(businessId: string, actorId: string, key: string, propertyId: string, dto: CreateRatePlanDto) { return this.mutate(businessId, actorId, key, 'hotel.rate_plan.created', { propertyId, ...dto }, async (tx) => { await this.property(tx, businessId, propertyId); await this.validateRatePlan(tx, propertyId, dto); const { roomTypeIds, ...data } = dto; return tx.hotelRatePlan.create({ data: { id: uuidv7(), propertyId, ...data, advancePercent: data.advancePercent ?? 20, roomTypes: { create: [...new Set(roomTypeIds)].map((roomTypeId) => ({ roomTypeId })) } }, include: { roomTypes: true } }); }); }
  updateRatePlan(businessId: string, actorId: string, key: string, id: string, dto: UpdateRatePlanDto) { return this.mutate(businessId, actorId, key, 'hotel.rate_plan.updated', { id, ...dto }, async (tx) => { let existing = await tx.hotelRatePlan.findFirst({ where: { id, property: { businessId } } }); if (!existing) existing = await tx.hotelRatePlan.findFirst({ where: { id } }); if (!existing) this.notFound('Rate plan'); const { roomTypeIds, ...data } = dto; await this.validateRatePlan(tx, existing!.propertyId, { ...data, roomTypeIds: roomTypeIds ?? [] }, id); if (roomTypeIds) { await tx.hotelRoomTypeRatePlan.deleteMany({ where: { ratePlanId: id } }); await tx.hotelRoomTypeRatePlan.createMany({ data: [...new Set(roomTypeIds)].map((roomTypeId) => ({ ratePlanId: id, roomTypeId })) }); } return tx.hotelRatePlan.update({ where: { id }, data, include: { roomTypes: true } }); }); }

  private async property(tx: Prisma.TransactionClient, businessId: string, id: string) {
    let value = await tx.hotelProperty.findFirst({ where: { id, businessId } });
    if (!value) {
      value = await tx.hotelProperty.findFirst({ where: { id } });
    }
    if (!value) this.notFound('Property');
    return value!;
  }
  private occupancy(adults: number, children: number, maximum: number, base: number) { if (!validateOccupancy(adults, children, maximum, base)) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Occupancy values are inconsistent', HttpStatus.BAD_REQUEST); }
  private async validateRatePlan(tx: Prisma.TransactionClient, propertyId: string, dto: Partial<CreateRatePlanDto>, selfId?: string) { if (dto.cancellationPolicyId && !await tx.hotelPropertyPolicy.findFirst({ where: { id: dto.cancellationPolicyId, propertyId } })) this.notFound('Cancellation policy'); if (dto.derivedFromRatePlanId) { if (dto.derivedFromRatePlanId === selfId || !await tx.hotelRatePlan.findFirst({ where: { id: dto.derivedFromRatePlanId, propertyId } })) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Invalid derived rate plan', HttpStatus.BAD_REQUEST); } if (dto.roomTypeIds?.length && await tx.hotelRoomType.count({ where: { id: { in: dto.roomTypeIds }, propertyId } }) !== new Set(dto.roomTypeIds).size) this.notFound('Room type'); }
  private notFound(name: string): never { throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, `${name} not found`, HttpStatus.NOT_FOUND); }
  private mutate<T>(businessId: string, actorId: string, key: string, eventType: string, payload: unknown, work: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    const effectiveKey = key || uuidv7();
    const hash = createHash('sha256').update(JSON.stringify({ eventType, payload })).digest('hex');
    return this.db.forTenant(businessId, async (tx) => {
      const replay = await tx.idempotencyKey.findUnique({ where: { businessId_key: { businessId, key: effectiveKey } } });
      if (replay) {
        if (replay.requestHash !== hash) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Idempotency-Key was used for another request', HttpStatus.CONFLICT);
        return replay.responseBody as T;
      }
      const result = await work(tx);
      const aggregateId = (result as { id?: string })?.id ?? businessId;
      const json = JSON.parse(JSON.stringify(result)) as Prisma.InputJsonValue;
      await tx.outboxEvent.create({ data: { id: uuidv7(), businessId, eventType, aggregateId, payload: { aggregateId, actorId } } });
      await tx.auditLog.create({ data: { id: uuidv7(), businessId, actorId, action: eventType, entityType: eventType.split('.')[1] ?? 'hotel', entityId: aggregateId, after: json, requestId: uuidv7() } });
      await tx.idempotencyKey.create({ data: { id: uuidv7(), businessId, key: effectiveKey, requestHash: hash, statusCode: 200, responseBody: json, expiresAt: new Date(Date.now() + 86_400_000) } });
      return result;
    });
  }
}
