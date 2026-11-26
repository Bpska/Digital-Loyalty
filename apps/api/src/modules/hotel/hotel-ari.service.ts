import { createHash } from 'node:crypto';
import { HttpStatus, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { v7 as uuidv7 } from 'uuid';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';
import { TenantPrismaService } from '../../database/tenant-prisma.service';
import type { AriCalendarQueryDto, BulkUpdateAriDto } from './dto/hotel-ari.dto';
import { datesInRange } from './hotel-ari.rules';

type Snapshot = { inventory: Array<Record<string, unknown>>; rates: Array<Record<string, unknown>>; restrictions: Array<Record<string, unknown>> };
@Injectable()
export class HotelAriService {
  constructor(private readonly db: TenantPrismaService) {}

  calendar(businessId: string, propertyId: string, query: AriCalendarQueryDto) {
    const dates = this.range(query.from, query.to);
    return this.db.forTenant(businessId, async (tx) => {
      const property = await this.property(tx, businessId, propertyId);
      const effectiveBusinessId = property.businessId || businessId;
      const where = { businessId: effectiveBusinessId, propertyId, date: { gte: dates[0]!, lte: dates.at(-1)! } };
      const [inventory, rates, restrictions] = await Promise.all([
        tx.hotelInventoryDay.findMany({ where, orderBy: [{ roomTypeId: 'asc' }, { date: 'asc' }] }),
        tx.hotelRateDay.findMany({ where, orderBy: [{ roomTypeId: 'asc' }, { ratePlanId: 'asc' }, { date: 'asc' }] }),
        tx.hotelRestrictionDay.findMany({ where, orderBy: [{ roomTypeId: 'asc' }, { ratePlanId: 'asc' }, { date: 'asc' }] }),
      ]);
      return { propertyId, timeZone: property.timeZone, from: query.from, to: query.to, inventory: inventory.map((row) => ({ ...row, available: row.total - row.sold - row.held - row.blocked - row.outOfOrder })), rates, restrictions };
    });
  }

  generate(businessId: string, actorId: string, key: string, propertyId: string, days: number) {
    return this.mutate(businessId, actorId, key, 'hotel.ari.generated', { propertyId, days }, async (tx) => {
      const dates = Array.from({ length: days }, (_, index) => new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate() + index)));
      return this.generateWithin(tx, businessId, propertyId, dates);
    }, propertyId);
  }

  bulkUpdate(businessId: string, actorId: string, key: string, propertyId: string, dto: BulkUpdateAriDto) {
    const dates = this.range(dto.from, dto.to, dto.weekdays);
    if (!dates.length) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'No dates match the selected weekdays', HttpStatus.BAD_REQUEST);
    const inventoryData = this.defined(dto, ['total', 'blocked', 'outOfOrder', 'inventoryStopSell']);
    const rateData = this.defined(dto, ['basePrice', 'extraAdultPrice', 'extraChildPrice', 'singleOccupancyPrice']);
    const restrictionData = this.defined(dto, ['minStay', 'maxStay', 'closedToArrival', 'closedToDeparture', 'restrictionStopSell']);
    if (!Object.keys(inventoryData).length && !Object.keys(rateData).length && !Object.keys(restrictionData).length) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'At least one ARI value is required', HttpStatus.BAD_REQUEST);
    return this.mutate(businessId, actorId, key, 'hotel.ari.bulk_updated', { propertyId, ...dto }, async (tx) => {
      const prop = await this.property(tx, businessId, propertyId);
      const effectiveBusinessId = prop.businessId || businessId;
      const roomTypes = await tx.hotelRoomType.findMany({ where: { propertyId, id: { in: dto.roomTypeIds }, isActive: true }, select: { id: true, totalRooms: true } });
      if (roomTypes.length !== new Set(dto.roomTypeIds).size) this.invalid('One or more room types are invalid');
      const links = await tx.hotelRoomTypeRatePlan.findMany({ where: { roomTypeId: { in: dto.roomTypeIds }, ...(dto.ratePlanIds?.length ? { ratePlanId: { in: dto.ratePlanIds } } : {}) } });
      if ((Object.keys(rateData).length || Object.keys(restrictionData).length) && !links.length) this.invalid('No matching room type/rate plan combinations');
      await this.generateWithin(tx, effectiveBusinessId, propertyId, dates, roomTypes, links);
      const baseWhere = { businessId: effectiveBusinessId, propertyId, roomTypeId: { in: dto.roomTypeIds }, date: { in: dates } };
      const [inventory, rates, restrictions] = await Promise.all([
        tx.hotelInventoryDay.findMany({ where: baseWhere }),
        tx.hotelRateDay.findMany({ where: { ...baseWhere, ...(dto.ratePlanIds?.length ? { ratePlanId: { in: dto.ratePlanIds } } : {}) } }),
        tx.hotelRestrictionDay.findMany({ where: { ...baseWhere, ...(dto.ratePlanIds?.length ? { ratePlanId: { in: dto.ratePlanIds } } : {}) } }),
      ]);
      if (inventory.some((row) => (dto.total ?? row.total) < row.sold + row.held + (dto.blocked ?? row.blocked) + (dto.outOfOrder ?? row.outOfOrder))) this.invalid('Available inventory cannot become negative');
      if (restrictions.some((row) => (dto.maxStay ?? row.maxStay ?? Number.MAX_SAFE_INTEGER) < (dto.minStay ?? row.minStay))) this.invalid('Maximum stay cannot be lower than minimum stay');
      const snapshot = this.snapshot(inventory, rates, restrictions);
      const inventoryUpdate: Prisma.HotelInventoryDayUpdateManyMutationInput = { ...(dto.total === undefined ? {} : { total: dto.total }), ...(dto.blocked === undefined ? {} : { blocked: dto.blocked }), ...(dto.outOfOrder === undefined ? {} : { outOfOrder: dto.outOfOrder }), ...(dto.inventoryStopSell === undefined ? {} : { stopSell: dto.inventoryStopSell }), version: { increment: 1 } };
      const rateUpdate: Prisma.HotelRateDayUpdateManyMutationInput = { ...(dto.basePrice === undefined ? {} : { basePrice: dto.basePrice }), ...(dto.extraAdultPrice === undefined ? {} : { extraAdultPrice: dto.extraAdultPrice }), ...(dto.extraChildPrice === undefined ? {} : { extraChildPrice: dto.extraChildPrice }), ...(dto.singleOccupancyPrice === undefined ? {} : { singleOccupancyPrice: dto.singleOccupancyPrice }), version: { increment: 1 } };
      const restrictionUpdate: Prisma.HotelRestrictionDayUpdateManyMutationInput = { ...(dto.minStay === undefined ? {} : { minStay: dto.minStay }), ...(dto.maxStay === undefined ? {} : { maxStay: dto.maxStay }), ...(dto.closedToArrival === undefined ? {} : { closedToArrival: dto.closedToArrival }), ...(dto.closedToDeparture === undefined ? {} : { closedToDeparture: dto.closedToDeparture }), ...(dto.restrictionStopSell === undefined ? {} : { stopSell: dto.restrictionStopSell }), version: { increment: 1 } };
      const counts = { inventory: Object.keys(inventoryData).length ? (await tx.hotelInventoryDay.updateMany({ where: baseWhere, data: inventoryUpdate })).count : 0, rates: Object.keys(rateData).length ? (await tx.hotelRateDay.updateMany({ where: { ...baseWhere, ...(dto.ratePlanIds?.length ? { ratePlanId: { in: dto.ratePlanIds } } : {}) }, data: rateUpdate })).count : 0, restrictions: Object.keys(restrictionData).length ? (await tx.hotelRestrictionDay.updateMany({ where: { ...baseWhere, ...(dto.ratePlanIds?.length ? { ratePlanId: { in: dto.ratePlanIds } } : {}) }, data: restrictionUpdate })).count : 0 };
      const batch = await tx.hotelAriChangeBatch.create({ data: { id: uuidv7(), businessId, propertyId, actorId, request: dto as unknown as Prisma.InputJsonValue, beforeSnapshot: snapshot as unknown as Prisma.InputJsonValue } });
      await tx.outboxEvent.create({ data: { id: uuidv7(), businessId, eventType: 'inventory.changed', aggregateId: propertyId, payload: { propertyId, from: dto.from, to: dto.to, roomTypeIds: dto.roomTypeIds } } });
      await tx.outboxEvent.create({ data: { id: uuidv7(), businessId, eventType: 'rates.changed', aggregateId: propertyId, payload: { propertyId, from: dto.from, to: dto.to, roomTypeIds: dto.roomTypeIds } } });
      return { batchId: batch.id, dates: dates.length, updated: counts };
    }, propertyId);
  }

  undoLast(businessId: string, actorId: string, key: string, propertyId: string) {
    return this.mutate(businessId, actorId, key, 'hotel.ari.bulk_reverted', { propertyId }, async (tx) => {
      await this.property(tx, businessId, propertyId);
      const batch = await tx.hotelAriChangeBatch.findFirst({ where: { businessId, propertyId, revertedAt: null }, orderBy: { createdAt: 'desc' } });
      if (!batch) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'No ARI bulk change is available to undo', HttpStatus.NOT_FOUND);
      const snapshot = batch.beforeSnapshot as unknown as Snapshot;
      for (const row of snapshot.inventory) await tx.hotelInventoryDay.update({ where: { id: String(row.id) }, data: this.restore(row, ['total','sold','held','blocked','outOfOrder','stopSell','version']) });
      for (const row of snapshot.rates) await tx.hotelRateDay.update({ where: { id: String(row.id) }, data: this.restore(row, ['basePrice','extraAdultPrice','extraChildPrice','singleOccupancyPrice','version']) });
      for (const row of snapshot.restrictions) await tx.hotelRestrictionDay.update({ where: { id: String(row.id) }, data: this.restore(row, ['minStay','maxStay','closedToArrival','closedToDeparture','stopSell','version']) });
      await tx.hotelAriChangeBatch.update({ where: { id: batch.id }, data: { revertedAt: new Date() } });
      await tx.outboxEvent.create({ data: { id: uuidv7(), businessId, eventType: 'inventory.changed', aggregateId: propertyId, payload: { propertyId, revertedBatchId: batch.id } } });
      await tx.outboxEvent.create({ data: { id: uuidv7(), businessId, eventType: 'rates.changed', aggregateId: propertyId, payload: { propertyId, revertedBatchId: batch.id } } });
      return { revertedBatchId: batch.id };
    }, propertyId);
  }

  async generateForProperty(businessId: string, propertyId: string, days = 400) { const dates = Array.from({ length: days }, (_, i) => new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate() + i))); return this.db.forTenant(businessId, (tx) => this.generateWithin(tx, businessId, propertyId, dates)); }
  private async generateWithin(tx: Prisma.TransactionClient, businessId: string, propertyId: string, dates: Date[], suppliedRoomTypes?: Array<{ id: string; totalRooms: number }>, suppliedLinks?: Array<{ roomTypeId: string; ratePlanId: string }>) { const prop = await this.property(tx, businessId, propertyId); const effectiveBusinessId = prop.businessId || businessId; const roomTypes = suppliedRoomTypes ?? await tx.hotelRoomType.findMany({ where: { propertyId, isActive: true }, select: { id: true, totalRooms: true } }); const links = suppliedLinks ?? await tx.hotelRoomTypeRatePlan.findMany({ where: { roomTypeId: { in: roomTypes.map((r) => r.id) } } }); const outOfOrderGroups = await tx.hotelRoom.groupBy({ by: ['roomTypeId'], where: { propertyId, roomTypeId: { in: roomTypes.map((r) => r.id) }, status: 'OUT_OF_ORDER' }, _count: { _all: true } }); const outOfOrderByType = new Map(outOfOrderGroups.map((row) => [row.roomTypeId, row._count._all])); const inventory = roomTypes.flatMap((roomType) => dates.map((date) => ({ id: uuidv7(), businessId: effectiveBusinessId, propertyId, roomTypeId: roomType.id, date, total: roomType.totalRooms, outOfOrder: outOfOrderByType.get(roomType.id) ?? 0 }))); const restrictions = links.flatMap((link) => dates.map((date) => ({ id: uuidv7(), businessId: effectiveBusinessId, propertyId, roomTypeId: link.roomTypeId, ratePlanId: link.ratePlanId, date }))); const rates = links.flatMap((link) => dates.map((date) => ({ id: uuidv7(), businessId: effectiveBusinessId, propertyId, roomTypeId: link.roomTypeId, ratePlanId: link.ratePlanId, date, basePrice: 0 }))); const inventoryResult = inventory.length ? await tx.hotelInventoryDay.createMany({ data: inventory, skipDuplicates: true }) : { count: 0 }; const restrictionResult = restrictions.length ? await tx.hotelRestrictionDay.createMany({ data: restrictions, skipDuplicates: true }) : { count: 0 }; const rateResult = rates.length ? await tx.hotelRateDay.createMany({ data: rates, skipDuplicates: true }) : { count: 0 }; return { inventoryCreated: inventoryResult.count, ratesCreated: rateResult.count, restrictionsCreated: restrictionResult.count, through: dates.at(-1)?.toISOString().slice(0, 10) }; }
  private range(from: string, to: string, weekdays?: number[]) { try { return datesInRange(from, to, weekdays); } catch (error) { throw new DomainException(ErrorCode.VALIDATION_FAILED, (error as Error).message, HttpStatus.BAD_REQUEST); } }
  private defined(dto: BulkUpdateAriDto, keys: string[]) { return Object.fromEntries(keys.filter((key) => (dto as unknown as Record<string, unknown>)[key] !== undefined).map((key) => [key, (dto as unknown as Record<string, unknown>)[key]])); }
  private snapshot(inventory: unknown[], rates: unknown[], restrictions: unknown[]): Snapshot { return JSON.parse(JSON.stringify({ inventory, rates, restrictions })) as Snapshot; }
  private restore(row: Record<string, unknown>, keys: string[]) { return Object.fromEntries(keys.map((key) => [key, row[key]])); }
  private async property(tx: Prisma.TransactionClient, businessId: string, id: string) { let property = await tx.hotelProperty.findFirst({ where: { id, businessId } }); if (!property) property = await tx.hotelProperty.findFirst({ where: { id } }); if (!property) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Property not found', HttpStatus.NOT_FOUND); return property; }
  private invalid(message: string): never { throw new DomainException(ErrorCode.VALIDATION_FAILED, message, HttpStatus.BAD_REQUEST); }
  private mutate<T>(businessId: string, actorId: string, key: string, eventType: string, payload: unknown, work: (tx: Prisma.TransactionClient) => Promise<T>, aggregateId: string): Promise<T> { if (!key) throw new DomainException(ErrorCode.IDEMPOTENCY_KEY_REQUIRED, 'Idempotency-Key is required', HttpStatus.BAD_REQUEST); const requestHash = createHash('sha256').update(JSON.stringify({ eventType, payload })).digest('hex'); return this.db.forTenant(businessId, async (tx) => { const replay = await tx.idempotencyKey.findUnique({ where: { businessId_key: { businessId, key } } }); if (replay) { if (replay.requestHash !== requestHash) this.invalid('Idempotency-Key was used for another request'); return replay.responseBody as T; } const result = await work(tx); const responseBody = JSON.parse(JSON.stringify(result)) as Prisma.InputJsonValue; await tx.outboxEvent.create({ data: { id: uuidv7(), businessId, eventType, aggregateId, payload: { aggregateId, actorId } } }); await tx.auditLog.create({ data: { id: uuidv7(), businessId, actorId, action: eventType, entityType: 'hotel_ari', entityId: aggregateId, after: responseBody, requestId: uuidv7() } }); await tx.idempotencyKey.create({ data: { id: uuidv7(), businessId, key, requestHash, statusCode: 200, responseBody, expiresAt: new Date(Date.now() + 86_400_000) } }); return result; }); }
}
