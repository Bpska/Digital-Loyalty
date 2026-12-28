import { BadRequestException, HttpStatus, Injectable, NotImplementedException, Optional } from '@nestjs/common';
import { RedisCacheService } from '../../infrastructure/redis/redis-cache.service';
import { createHash } from 'node:crypto';
import { invalidHourly, lockHotelSchedule, requireUncommittedHourlyRoom } from './hotel-hourly-stays';
import { frontDeskRevenueDates, hotelRevenuePeriod } from './hotel-revenue-period';
import { hotelDateKey, hotelDayWindow, hotelLocalMidnight, shiftHotelDateKey } from './hotel-local-dates';
import { buildHotelWeeklyReport, hotelReportWeek } from './hotel-weekly-report';
import { applyHotelSeasonalRate } from './hotel-seasonal-pricing';
import { hotelRoomReadiness } from './hotel-room-readiness';
import { Prisma } from '@prisma/client';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { v7 as uuidv7 } from 'uuid';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';
import { TenantPrismaService } from '../../database/tenant-prisma.service';
import { dateOnly, datesInRange } from './hotel-ari.rules';
import type {
  BulkHotelRoomRatesDto,
  CreateDamageClaimDto,
  CreateLostFoundItemDto,
  CreateMaintenanceTicketDto,
  CreateMediaAssetDto,
  UploadMediaDto,
  CreatePromotionOfferDto,
  CreatePropertyExpenseDto,
  EffectiveRatePreviewDto,
  ExecuteNightAuditDto,
  MarkNoShowDto,
  ReplyReviewDto,
  ReportReviewDto,
  SaveDigitalGrcDto,
  SendInboxMessageDto,
  SubmitShiftHandoverDto,
  UpdateExtraPaxConfigDto,
  UpdateHourlyStayConfigDto,
  UpdateKycStatusDto,
  UpdateMaintenanceTicketDto,
  UpdateRestrictionsMatrixDto,
  UpdateRolePermissionsDto,
  UpdateStopSellDto,
  UpdateStorefrontProfileDto,
  CreateSeasonalPricingDto,
  CreateDynamicPricingRuleDto,
  CreatePackageDto,
} from './dto/hotel-extranet.dto';

@Injectable()
export class HotelExtranetService {
  constructor(
    private readonly db: TenantPrismaService,
    @Optional() private readonly cache?: RedisCacheService,
  ) {}

  private async availabilityStatus(tx: Prisma.TransactionClient, businessId: string, propertyId: string, includeOverview: boolean) {
    const property = await tx.hotelProperty.findFirst({ where: { id: propertyId, businessId }, select: { timeZone: true, manualRoomsFull: true } });
    if (!property) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Property not found for business', HttpStatus.NOT_FOUND);
    const now = new Date();
    const date = hotelDateKey(now, property.timeZone);
    const day = dateOnly(date);
    const [totalRooms, bookingRoomCount, overview] = await Promise.all([
      tx.hotelRoom.count({ where: { propertyId, status: 'ACTIVE', housekeepingStatus: { not: 'OUT_OF_SERVICE' }, roomType: { isActive: true } } }),
      tx.hotelBookingRoom.count({ where: { businessId, booking: { propertyId, status: { in: ['PENDING_PAYMENT', 'CONFIRMED', 'CHECKED_IN'] }, checkIn: { lte: day }, checkOut: { gt: day } } } }),
      includeOverview ? this.availabilityOverview(tx, businessId, propertyId, now) : undefined,
    ]);
    const bookedRooms = Math.min(totalRooms, bookingRoomCount);
    const availableRooms = Math.max(0, totalRooms - bookedRooms);
    return {
      propertyId, date, totalRooms, bookedRooms, availableRooms, manualRoomsFull: property.manualRoomsFull,
      soldOut: property.manualRoomsFull || availableRooms === 0,
      ...(overview ? { overview } : {}),
    };
  }

  private async availabilityOverview(tx: Prisma.TransactionClient, businessId: string, propertyId: string, now: Date) {
    const [totalRoomTypes, activeOffers, bookings] = await Promise.all([
      tx.hotelRoomType.count({ where: { propertyId } }),
      tx.hotelPromotion.count({ where: { propertyId, businessId, status: 'ACTIVE', bookingFrom: { lte: now }, bookingTo: { gte: now } } }),
      tx.hotelBooking.groupBy({ by: ['status'], where: { businessId, propertyId }, _count: { _all: true } }),
    ]);
    return {
      totalRoomTypes,
      activeOffers,
      totalBookings: bookings.reduce((total, row) => total + row._count._all, 0),
      pendingBookings: bookings.find(row => row.status === 'PENDING_PAYMENT')?._count._all ?? 0,
      confirmedBookings: bookings.find(row => row.status === 'CONFIRMED')?._count._all ?? 0,
    };
  }

  getAvailabilityStatus(businessId: string, propertyId: string, includeOverview = false) {
    return this.db.forTenant(businessId, tx => this.availabilityStatus(tx, businessId, propertyId, includeOverview));
  }

  updateAvailabilityStatus(businessId: string, propertyId: string, manualRoomsFull: boolean) {
    return this.db.forTenant(businessId, async tx => {
      const changed = await tx.hotelProperty.updateMany({ where: { id: propertyId, businessId }, data: { manualRoomsFull } });
      if (!changed.count) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Property not found for business', HttpStatus.NOT_FOUND);
      return this.availabilityStatus(tx, businessId, propertyId, true);
    });
  }

  private async getActivePropertyId(tx: any, businessId: string, propertyId?: string): Promise<string> {
    const prop = await tx.hotelProperty.findFirst({ where: { businessId, ...(propertyId ? { id: propertyId } : {}) } });
    if (prop) return prop.id;
    throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Property not found for business', HttpStatus.NOT_FOUND);
  }

  // ── M8 STOREFRONT ───────────────────────────────────────────────
  async getStorefront(businessId: string, propertyId?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      const [property, profile, media] = await Promise.all([
        tx.hotelProperty.findUnique({ where: { id: propId } }),
        tx.propertyStorefrontProfile.findUnique({ where: { propertyId: propId } }),
        tx.propertyMediaAsset.findMany({ where: { propertyId: propId }, orderBy: { sortOrder: 'asc' } }),
      ]);

      const checks = {
        hasPhotos: media.length >= 5,
        hasExteriorPhoto: media.some((m: any) => m.tag === 'Exterior'),
        hasCoverImage: Boolean(profile?.coverImage || media.some((m: any) => m.isCover)),
        hasDescription: Boolean(property?.description && property.description.length > 50),
        hasLocation: Boolean(property?.latitude && property?.longitude),
        hasDistances: Boolean(profile?.railwayDistanceKm || profile?.airportDistanceKm),
        hasHouseRules: Boolean(property?.houseRules),
      };
      const totalChecks = Object.keys(checks).length;
      const passedChecks = Object.values(checks).filter(Boolean).length;
      const calculatedScore = Math.round((passedChecks / totalChecks) * 100);

      return {
        property,
        profile: profile || {
          completenessScore: calculatedScore,
          railwayDistanceKm: null,
          busStandDistanceKm: null,
          airportDistanceKm: null,
          arrivalInstructions: '',
        },
        media,
        completeness: {
          score: profile?.completenessScore ?? calculatedScore,
          checklist: checks,
        },
      };
    });
  }

  async updateStorefrontProfile(businessId: string, propertyId: string | undefined, dto: UpdateStorefrontProfileDto) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      return tx.propertyStorefrontProfile.upsert({
        where: { propertyId: propId },
        create: {
          id: uuidv7(),
          propertyId: propId,
          coverImage: dto.coverImage ?? null,
          tagline: dto.tagline ?? null,
          description: dto.description ?? null,
          railwayDistanceKm: dto.railwayDistanceKm ?? null,
          busStandDistanceKm: dto.busStandDistanceKm ?? null,
          airportDistanceKm: dto.airportDistanceKm ?? null,
          arrivalInstructions: dto.arrivalInstructions ?? null,
          completenessScore: dto.completenessScore ?? 65,
        },
        update: {
          coverImage: dto.coverImage ?? null,
          tagline: dto.tagline ?? null,
          description: dto.description ?? null,
          railwayDistanceKm: dto.railwayDistanceKm ?? null,
          busStandDistanceKm: dto.busStandDistanceKm ?? null,
          airportDistanceKm: dto.airportDistanceKm ?? null,
          arrivalInstructions: dto.arrivalInstructions ?? null,
          completenessScore: dto.completenessScore ?? 65,
        },
      });
    });
  }

  async uploadMediaFile(_businessId: string, dto: UploadMediaDto) {
    const match = /^data:(image|video)\/([a-zA-Z0-9.+-]+);base64,(.+)$/.exec(dto.dataUrl || '');
    if (!match) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Invalid image or video data URL', HttpStatus.BAD_REQUEST);
    }
    const [, rawKind = 'image', rawExt = 'png', base64Data = ''] = match;
    const allowed = rawKind === 'image' ? ['jpeg','jpg','png','webp','avif','gif'] : ['mp4','webm','quicktime'];
    if (!allowed.includes(rawExt.toLowerCase())) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Unsupported hotel media format', HttpStatus.BAD_REQUEST);
    const mediaKind = rawKind.toUpperCase();
    let ext = rawExt.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (ext.includes('svg')) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, 'SVG media uploads are not permitted', HttpStatus.BAD_REQUEST);
    }
    if (ext === 'jpeg') ext = 'jpg';
    if (ext === 'quicktime') ext = 'mov';
    if (ext === 'xmsvideo') ext = 'avi';
    if (!ext) ext = mediaKind === 'VIDEO' ? 'mp4' : 'png';

    const dir = join(process.cwd(), 'uploads', 'hotel');
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
    const fileName = `${uuidv7()}.${ext}`;
    const buffer = Buffer.from(base64Data, 'base64');
    if (!buffer.length || buffer.length > (rawKind === 'image' ? 8 : 30) * 1024 * 1024) throw new DomainException(ErrorCode.VALIDATION_FAILED, rawKind === 'image' ? 'Photos must be between 1 byte and 8 MB' : 'Videos must be between 1 byte and 30 MB', HttpStatus.BAD_REQUEST);
    writeFileSync(join(dir, fileName), buffer);
    return { url: `/uploads/hotel/${fileName}`, kind: mediaKind };
  }

  private async resolveActorName(tx: any, userId?: string): Promise<string> {
    if (!userId) return 'Staff';
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)) {
      return userId;
    }
    const actor = await tx.user.findUnique({ where: { id: userId }, select: { name: true, email: true } });
    return actor?.name?.trim() || actor?.email?.trim() || 'Staff';
  }

  private async runIdempotent<T>(
    tx: any,
    businessId: string,
    key: string | undefined,
    scope: string,
    payload: unknown,
    work: () => Promise<T>,
  ): Promise<T> {
    if (!key) return work();
    const hash = createHash('sha256').update(JSON.stringify({ scope, payload })).digest('hex');
    const replay = await tx.idempotencyKey.findUnique({ where: { businessId_key: { businessId, key } } });
    if (replay) {
      if (replay.requestHash !== hash) {
        throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Idempotency-Key conflict', HttpStatus.CONFLICT);
      }
      return replay.responseBody as T;
    }
    const result = await work();
    const json = JSON.parse(JSON.stringify(result)) as Prisma.InputJsonValue;
    await tx.idempotencyKey.create({
      data: {
        id: uuidv7(),
        businessId,
        key,
        requestHash: hash,
        statusCode: 200,
        responseBody: json,
        expiresAt: new Date(Date.now() + 86400000),
      },
    });
    return result;
  }

  async addMediaAsset(businessId: string, propertyId: string | undefined, dto: CreateMediaAssetDto) {
    const cleanUrl = String(dto.url || '').trim();
    if (!cleanUrl.startsWith('/uploads/') && !/^https?:\/\//i.test(cleanUrl)) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Media URL must reference an uploaded asset or valid http(s) URL.', HttpStatus.BAD_REQUEST);
    }
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      return tx.propertyMediaAsset.create({
        data: {
          id: uuidv7(),
          propertyId: propId,
          url: cleanUrl,
          roomTypeId: dto.roomTypeId ?? null,
          caption: dto.caption ?? null,
          tag: dto.tag ?? 'Exterior',
          sortOrder: dto.sortOrder ?? 0,
          isCover: dto.isCover ?? false,
        },
      });
    });
  }

  async deleteMediaAsset(businessId: string, id: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const asset = await tx.propertyMediaAsset.findFirst({ where: { id, property: { businessId } }, select: { id: true } });
      if (!asset) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Media asset not found', HttpStatus.NOT_FOUND);
      return tx.propertyMediaAsset.delete({ where: { id } });
    });
  }

  // ── M9 OFFERS & PROMOTIONS ──────────────────────────────────────
  async getPromotions(businessId: string, propertyId?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      const [promos, roomTypes] = await Promise.all([
        tx.hotelPromotion.findMany({
          where: { propertyId: propId },
          orderBy: { createdAt: 'desc' },
        }),
        tx.hotelRoomType.findMany({
          where: { propertyId: propId },
          select: { id: true, name: true },
        }),
      ]);

      const roomTypeMap = new Map(roomTypes.map((rt) => [rt.id, rt.name]));

      return promos.map((p) => {
        let code = '';
        let usageLimit: number | null = null;
        let minBookingAmount: number | null = null;
        let displayName = p.name;

        if (p.name && p.name.includes('||')) {
          const parts = p.name.split('||');
          displayName = parts[0] || p.name;
          try {
            const meta = JSON.parse(parts.slice(1).join('||'));
            if (meta.code) code = meta.code;
            if (meta.usageLimit) usageLimit = meta.usageLimit;
            if (meta.minBookingAmount) minBookingAmount = meta.minBookingAmount;
          } catch (e) {}
        }

        const roomCategoryNames = (p.roomTypeIds || []).map((id) => roomTypeMap.get(id) || id);

        return {
          ...p,
          displayName,
          code,
          usageLimit,
          minBookingAmount,
          roomCategoryNames,
          applicableCategories: (p.roomTypeIds && p.roomTypeIds.length > 0) ? roomCategoryNames : ['All Room Categories'],
        };
      });
    });
  }

  async createPromotion(businessId: string, propertyId: string | undefined, dto: CreatePromotionOfferDto) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);

      let metaObj: any = {};
      if (dto.code && dto.code.trim()) metaObj.code = dto.code.trim().toUpperCase();
      if (dto.usageLimit) metaObj.usageLimit = Number(dto.usageLimit);
      if (dto.minBookingValue) metaObj.minBookingAmount = Number(dto.minBookingValue);

      let storedName = dto.name.trim();
      if (Object.keys(metaObj).length > 0) {
        const metaStr = JSON.stringify(metaObj);
        const maxNameLen = 158 - metaStr.length;
        if (storedName.length > maxNameLen) {
          storedName = storedName.substring(0, Math.max(10, maxNameLen));
        }
        storedName = `${storedName}||${metaStr}`;
      }

      let roomTypeIds: string[] = [];
      if (Array.isArray(dto.roomTypeIds)) {
        roomTypeIds = dto.roomTypeIds.filter((id) => id && id !== 'ALL');
      }

      const isFlat = dto.discountType === 'FLAT' || (dto.discountType as any) === 'FIXED';
      const pType = isFlat ? 'FLAT' : 'PERCENT';
      const status = dto.isActive !== false ? 'ACTIVE' : 'DRAFT';

      return tx.hotelPromotion.create({
        data: {
          id: uuidv7(),
          businessId,
          propertyId: propId,
          name: storedName,
          announcement: dto.announcement?.trim() || null,
          type: pType as any,
          value: dto.discountValue,
          stayFrom: dto.validFrom ? new Date(dto.validFrom) : new Date(),
          stayTo: dto.validTo ? new Date(dto.validTo) : new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
          bookingFrom: new Date(),
          bookingTo: dto.validTo ? new Date(dto.validTo) : new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
          minNights: dto.minNights ? Number(dto.minNights) : 1,
          roomTypeIds,
          status: status as any,
        },
      });
    });
  }

  async previewEffectiveRate(businessId: string, dto: EffectiveRatePreviewDto) {
    const discount = dto.discountType === 'PERCENTAGE'
      ? (dto.baseTariff * dto.discountValue) / 100
      : dto.discountValue;
    const effectiveRate = Math.max(0, dto.baseTariff - discount);
    const isValid = effectiveRate >= dto.floorRate;

    return {
      baseTariff: dto.baseTariff,
      discountAmount: discount,
      effectiveRate,
      floorRate: dto.floorRate,
      isValid,
      message: isValid
        ? 'Effective rate is above the room floor rate limit.'
        : `Cannot apply: effective rate ₹${effectiveRate} drops below minimum floor rate ₹${dto.floorRate}.`,
    };
  }

  // ── M10 EXTRA GUESTS & ADD-ONS ──────────────────────────────────
  async getExtraPaxConfigs(businessId: string, propertyId?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      const [configs, roomTypes, hourlyList] = await Promise.all([
        tx.hotelExtraPaxConfig.findMany({ where: { propertyId: propId } }),
        tx.hotelRoomType.findMany({ where: { propertyId: propId } }),
        tx.hotelHourlyStayConfig.findMany({
          where: { propertyId: propId },
          orderBy: { packHours: 'asc' },
        }),
      ]);
      const primaryHourly = hourlyList.find((h) => h.enabled) ?? hourlyList[0] ?? null;
      return { configs, roomTypes, hourlyStayConfig: primaryHourly, hourlyStayConfigs: hourlyList };
    });
  }

  async updateExtraPaxConfig(businessId: string, propertyId: string | undefined, dto: UpdateExtraPaxConfigDto) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      return tx.hotelExtraPaxConfig.upsert({
        where: {
          propertyId_roomTypeId: {
            propertyId: propId,
            roomTypeId: dto.roomTypeId,
          },
        },
        create: {
          id: uuidv7(),
          propertyId: propId,
          roomTypeId: dto.roomTypeId,
          baseOccupancy: dto.baseOccupancy ?? 2,
          maxOccupancy: dto.maxOccupancy ?? 3,
          freeChildAgeCutoff: dto.freeChildAgeCutoff ?? 5,
          extraAdultCharge: dto.extraAdultCharge ?? 500,
          extraMattressCharge: dto.extraMattressCharge ?? 300,
          earlyCheckInFee: dto.earlyCheckInFee ?? 400,
          lateCheckOutFee: dto.lateCheckOutFee ?? 400,
          feeType: dto.feeType ?? 'FLAT',
        },
        update: {
          baseOccupancy: dto.baseOccupancy ?? 2,
          maxOccupancy: dto.maxOccupancy ?? 3,
          freeChildAgeCutoff: dto.freeChildAgeCutoff ?? 5,
          extraAdultCharge: dto.extraAdultCharge ?? 500,
          extraMattressCharge: dto.extraMattressCharge ?? 300,
          earlyCheckInFee: dto.earlyCheckInFee ?? 400,
          lateCheckOutFee: dto.lateCheckOutFee ?? 400,
          feeType: dto.feeType ?? 'FLAT',
        },
      });
    });
  }

  async updateHourlyStayConfig(businessId: string, propertyId: string | undefined, dto: UpdateHourlyStayConfigDto) {
    const saved = await this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      await lockHotelSchedule(tx, propId);
      const existingRows = await tx.hotelHourlyStayConfig.findMany({
        where: { propertyId: propId },
        orderBy: { packHours: 'asc' },
      });
      const base = existingRows.find((r) => r.enabled) ?? existingRows[0];
      const start = dto.checkInWindowStart ?? base?.checkInWindowStart ?? '08:00';
      const end = dto.checkInWindowEnd ?? base?.checkInWindowEnd ?? '20:00';
      const buffer = dto.turnaroundBufferMin ?? base?.turnaroundBufferMin ?? 30;
      if (start > end) invalidHourly('Latest check-in must be at or after earliest check-in.');

      const tiersToSave =
        Array.isArray(dto.tiers) && dto.tiers.length > 0
          ? dto.tiers
          : [
              {
                packHours: dto.packHours ?? base?.packHours ?? 3,
                enabled: dto.enabled ?? base?.enabled ?? false,
                tariffRate: dto.tariffRate ?? Number(base?.tariffRate ?? 999),
              },
            ];

      const upserted = [];
      for (const tier of tiersToSave) {
        if (![3, 6, 12].includes(tier.packHours)) {
          invalidHourly('Hourly tier must be 3, 6, or 12 hours.');
        }
        const existingTier = await tx.hotelHourlyStayConfig.findFirst({
          where: { propertyId: propId, packHours: tier.packHours },
        });
        const row = existingTier
          ? await tx.hotelHourlyStayConfig.update({
              where: { id: existingTier.id },
              data: {
                enabled: Boolean(tier.enabled),
                tariffRate: tier.tariffRate,
                checkInWindowStart: start,
                checkInWindowEnd: end,
                turnaroundBufferMin: buffer,
              },
            })
          : await tx.hotelHourlyStayConfig.create({
              data: {
                id: uuidv7(),
                propertyId: propId,
                packHours: tier.packHours,
                enabled: Boolean(tier.enabled),
                tariffRate: tier.tariffRate,
                checkInWindowStart: start,
                checkInWindowEnd: end,
                turnaroundBufferMin: buffer,
              },
            });
        upserted.push(row);
      }
      // Keep shared window/buffer synced across any untouched rows for this property.
      await tx.hotelHourlyStayConfig.updateMany({
        where: { propertyId: propId },
        data: {
          checkInWindowStart: start,
          checkInWindowEnd: end,
          turnaroundBufferMin: buffer,
        },
      });
      return tx.hotelHourlyStayConfig.findMany({
        where: { propertyId: propId },
        orderBy: { packHours: 'asc' },
      });
    });
    if (this.cache) {
      await Promise.all([
        this.cache.delPattern('public:hotel:properties*'),
        this.cache.delPattern('public:hotel:rooms:*'),
      ]);
    }
    return {
      hourlyStayConfig: saved.find((r) => r.enabled) ?? saved[0] ?? null,
      hourlyStayConfigs: saved,
    };
  }

  // ── Room Category Pricing & Optional Add-on Charges (AC, TV, Meals, etc.) ──
  async getRoomPricing(businessId: string, propertyId?: string, checkIn?: string, checkOut?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      const roomTypes = await tx.hotelRoomType.findMany({
        where: { propertyId: propId },
        include: {
          amenities: { include: { amenity: true } },
          rooms: true,
          ratePlans: true,
          extraPaxConfigs: true,
        },
        orderBy: { sort: 'asc' },
      });

      const dateRangeValid = Boolean(checkIn && checkOut && /^\d{4}-\d{2}-\d{2}$/.test(checkIn) && /^\d{4}-\d{2}-\d{2}$/.test(checkOut) && checkOut > checkIn);
      const roomTypeIds = roomTypes.map((rt) => rt.id);
      const [links, dateRates, seasonalRules] = dateRangeValid ? await Promise.all([
        tx.hotelRoomTypeRatePlan.findMany({ where: { roomTypeId: { in: roomTypeIds }, ratePlan: { isActive: true } }, include: { ratePlan: true }, orderBy: { ratePlan: { createdAt: 'asc' } } }),
        tx.hotelRateDay.findMany({ where: { propertyId: propId, roomTypeId: { in: roomTypeIds }, date: { gte: new Date(`${checkIn}T00:00:00.000Z`), lt: new Date(`${checkOut}T00:00:00.000Z`) } } }),
        (tx as any).hotelSeasonalPricingRule.findMany({
          where: {
            propertyId: propId,
            isActive: true,
            startDate: { lt: new Date(`${checkOut}T00:00:00.000Z`) },
            endDate: { gte: new Date(`${checkIn}T00:00:00.000Z`) },
            OR: [{ roomTypeId: null }, { roomTypeId: { in: roomTypeIds } }],
          },
        }),
      ]) : [[], [], []];
      const normalizedSeasonalRules = (seasonalRules || []).map((rule: any) => ({
        ...rule,
        startDate: rule.startDate.toISOString().slice(0, 10),
        endDate: rule.endDate.toISOString().slice(0, 10),
      }));
      const fallbackPlan = dateRangeValid && roomTypes.some((roomType) => !links.some((link) => link.roomTypeId === roomType.id))
        ? await tx.hotelRatePlan.findFirst({ where: { propertyId: propId, isActive: true }, orderBy: { createdAt: 'asc' } })
        : null;
      return roomTypes.map((rt) => {
        let pricing: any = {
          baseRate: 0,
          weekendRate: 0,
          extraAdultCharge: 0,
          extraChildCharge: 0,
          extraBedCharge: 0,
          optionalCharges: {
            ac: { enabled: false, charge: 0, label: 'Air Conditioning (AC)' },
            tv: { enabled: false, charge: 0, label: 'Smart / Cable TV' },
            wifi: { enabled: false, charge: 0, label: 'Wi-Fi' },
            breakfast: { enabled: false, charge: 0, label: 'Breakfast' },
            custom: [],
          },
        };

        if (rt.description) {
          const match = rt.description.match(/<!--PRICING_CONFIG:(.*?)-->/);
          if (match && match[1]) {
            try {
              const parsed = JSON.parse(match[1]);
              pricing = { ...pricing, ...parsed };
            } catch (_) {}
          }
        }

        const extraPax = rt.extraPaxConfigs?.[0];
        if (extraPax) {
          pricing.extraAdultCharge = Number(extraPax.extraAdultCharge || pricing.extraAdultCharge);
          pricing.extraBedCharge = Number(extraPax.extraMattressCharge || pricing.extraBedCharge);
        }

        const ratePlanId = links.find((link) => link.roomTypeId === rt.id)?.ratePlanId ?? fallbackPlan?.id;
        const applicableRates = dateRates.filter((rate) => rate.roomTypeId === rt.id && rate.ratePlanId === ratePlanId);
        const dateRateMap = Object.fromEntries(applicableRates.map((rate) => [rate.date.toISOString().slice(0, 10), Number(rate.basePrice)]));
        const seasonalRates: Record<string, number> = {};
        const appliedSeasonalRules: Array<{ name: string; minStayDays: number }> = [];
        if (dateRangeValid) {
          const stayNights = Math.max(1, Math.round((dateOnly(checkOut!).getTime() - dateOnly(checkIn!).getTime()) / 86400000));
          for (const d = dateOnly(checkIn!); d < dateOnly(checkOut!); d.setUTCDate(d.getUTCDate() + 1)) {
            const dk = d.toISOString().slice(0, 10);
            const isWeekend = d.getUTCDay() === 0 || d.getUTCDay() === 6;
            const dateOverride = Number(dateRateMap[dk] || 0);
            const fallbackNightRate = isWeekend && Number(pricing.weekendRate || 0) > 0 ? Number(pricing.weekendRate) : Number(pricing.baseRate || 0);
            const rawNightRate = dateOverride > 0 ? dateOverride : fallbackNightRate;
            if (rawNightRate > 0) {
              try {
                const seasonal = applyHotelSeasonalRate(new Prisma.Decimal(rawNightRate), rt.id, dk, stayNights, normalizedSeasonalRules);
                seasonalRates[dk] = Number(seasonal.basePrice.toFixed(2));
                const matchedRule = seasonal.ruleId ? normalizedSeasonalRules.find((r: any) => r.id === seasonal.ruleId) : null;
                if (matchedRule && !appliedSeasonalRules.some((r) => r.name === matchedRule.name)) {
                  appliedSeasonalRules.push({ name: matchedRule.name, minStayDays: matchedRule.minStayDays });
                }
              } catch {
                seasonalRates[dk] = rawNightRate;
              }
            }
          }
        }
        return {
          ...rt,
          cleanDescription: rt.description ? rt.description.replace(/\n?<!--PRICING_CONFIG:.*?-->/g, '').trim() : '',
          baseRate: pricing.baseRate ?? 0,
          dateRates: dateRateMap,
          seasonalRates,
          appliedSeasonalRules,
          hasDateRates: applicableRates.some((rate) => Number(rate.basePrice) > 0),
          pricing,
        };
      });
    });
  }

  async updateRoomPricing(businessId: string, propertyId: string | undefined, dto: any) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      const roomTypeId = dto.roomTypeId;
      if (!roomTypeId) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'roomTypeId is required', HttpStatus.BAD_REQUEST);

      const existing = await tx.hotelRoomType.findFirst({ where: { id: roomTypeId, propertyId: propId } });
      if (!existing) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Room category not found', HttpStatus.NOT_FOUND);

      const cleanText = existing.description ? existing.description.replace(/\n?<!--PRICING_CONFIG:.*?-->/g, '').trim() : '';
      const pricingConfig = {
        baseRate: Number(dto.baseRate || 2500),
        weekendRate: Number(dto.weekendRate || Math.round(Number(dto.baseRate || 2500) * 1.15)),
        extraAdultCharge: Number(dto.extraAdultCharge || 500),
        extraChildCharge: Number(dto.extraChildCharge || 300),
        extraBedCharge: Number(dto.extraBedCharge || 600),
        optionalCharges: dto.optionalCharges || {
          ac: { enabled: true, charge: 350, label: 'Air Conditioning (AC)', note: 'Customer can opt-out to save ₹350/day' },
          tv: { enabled: true, charge: 150, label: 'Smart / Cable TV', note: 'Customer can opt-out to save ₹150/day' },
          wifi: { enabled: false, charge: 100, label: 'High-Speed Wi-Fi', note: 'Optional 100 Mbps internet' },
          breakfast: { enabled: false, charge: 250, label: 'Daily Breakfast', note: 'Buffet breakfast per guest' },
          custom: [],
        },
      };

      const newDescription = cleanText
        ? `${cleanText}\n<!--PRICING_CONFIG:${JSON.stringify(pricingConfig)}-->`
        : `<!--PRICING_CONFIG:${JSON.stringify(pricingConfig)}-->`;

      const updatedRoomType = await tx.hotelRoomType.update({
        where: { id: roomTypeId },
        data: { description: newDescription },
      });

      // Synchronize with extraPaxConfig
      await tx.hotelExtraPaxConfig.upsert({
        where: { propertyId_roomTypeId: { propertyId: propId, roomTypeId } },
        create: {
          id: uuidv7(),
          propertyId: propId,
          roomTypeId,
          baseOccupancy: existing.baseOccupancy,
          maxOccupancy: existing.maxOccupancy,
          extraAdultCharge: pricingConfig.extraAdultCharge,
          extraMattressCharge: pricingConfig.extraBedCharge,
          feeType: 'FLAT',
        },
        update: {
          extraAdultCharge: pricingConfig.extraAdultCharge,
          extraMattressCharge: pricingConfig.extraBedCharge,
        },
      });

      return {
        ...updatedRoomType,
        cleanDescription: cleanText,
        baseRate: pricingConfig.baseRate,
        pricing: pricingConfig,
      };
    });
  }

  // ── M11 RESTRICTIONS & STOP-SELL ────────────────────────────────
  async updateRoomRates(businessId: string, propertyId: string, dto: BulkHotelRoomRatesDto) {
    const ids = dto.items.map(item => item.roomTypeId);
    if (new Set(ids).size !== ids.length) throw new BadRequestException('Each room category can appear only once.');

    return this.db.forTenant(businessId, async tx => {
      await this.getActivePropertyId(tx, businessId, propertyId);
      const locked = await tx.$queryRaw<Array<{ id: string; name: string; description: string | null }>>(Prisma.sql`
        SELECT id, name, description FROM hotel_room_types
        WHERE property_id = ${propertyId}::uuid AND id IN (${Prisma.join(ids.map(id => Prisma.sql`${id}::uuid`))})
        ORDER BY id FOR UPDATE
      `);
      if (locked.length !== ids.length) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'One or more room categories do not belong to this property.', HttpStatus.NOT_FOUND);
      const requestedRates = new Map(dto.items.map(item => [item.roomTypeId, item]));
      const updates = locked.map(category => {
        const { baseRate, expectedBaseRate } = requestedRates.get(category.id)!;
        const description = category.description ?? '';
        const match = /<!--PRICING_CONFIG:(.*?)-->/s.exec(description);
        let pricing: Record<string, unknown> = {};
        if (match?.[1]) {
          try {
            const saved: unknown = JSON.parse(match[1]);
            if (saved && typeof saved === 'object' && !Array.isArray(saved)) pricing = { ...saved };
          } catch {
            throw new DomainException(ErrorCode.VALIDATION_FAILED, `Existing pricing for ${category.name} could not be read. Open its pricing editor first.`, HttpStatus.CONFLICT);
          }
        }
        if (Number(pricing.baseRate ?? 0) !== expectedBaseRate) {
          throw new DomainException(ErrorCode.VALIDATION_FAILED, `The base rate for ${category.name} changed. Refresh the saved prices and try again.`, HttpStatus.CONFLICT);
        }
        const config = `<!--PRICING_CONFIG:${JSON.stringify({ ...pricing, baseRate })}-->`;
        return { id: category.id, baseRate, description: match ? description.replace(match[0], () => config) : [description, config].filter(Boolean).join('\n') };
      });
      for (const item of updates) {
        await tx.hotelRoomType.update({ where: { id: item.id }, data: { description: item.description } });
      }
      return updates.map(item => ({ roomTypeId: item.id, baseRate: item.baseRate }));
    });
  }

  async getRestrictions(businessId: string, propertyId?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      return tx.hotelRestrictionDay.findMany({
        where: { businessId, propertyId: propId },
        orderBy: { date: 'asc' },
      });
    });
  }

  async updateStopSell(businessId: string, propertyId: string | undefined, dto: UpdateStopSellDto) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      const days = datesInRange(dto.startDate, dto.endDate);
      const roomTypes = await tx.hotelRoomType.findMany({
        where: { propertyId: propId, isActive: true, ...(dto.roomTypeId ? { id: dto.roomTypeId } : {}) },
        select: { id: true },
      });
      if (!roomTypes.length || (dto.roomTypeId && roomTypes[0]?.id !== dto.roomTypeId)) {
        throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Room type not found', HttpStatus.NOT_FOUND);
      }
      const roomTypeIds = roomTypes.map((room) => room.id);
      const where = { businessId, propertyId: propId, roomTypeId: { in: roomTypeIds }, date: { in: days } };
      const inventory = await tx.hotelInventoryDay.findMany({ where, select: { id: true } });
      if (inventory.length !== roomTypeIds.length * days.length) {
        throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Generate hotel availability before applying Stop Sell', HttpStatus.CONFLICT);
      }
      const updated = await tx.hotelInventoryDay.updateMany({ where, data: { stopSell: dto.stopSell, version: { increment: 1 } } });
      await tx.hotelRestrictionDay.updateMany({ where, data: { stopSell: dto.stopSell, version: { increment: 1 } } });
      await tx.outboxEvent.create({ data: {
        id: uuidv7(), businessId, eventType: 'inventory.changed', aggregateId: propId,
        payload: { propertyId: propId, from: dateOnly(dto.startDate).toISOString(), to: dateOnly(dto.endDate).toISOString(), roomTypeIds },
      } });
      return { count: updated.count, stopSell: dto.stopSell };
    });
  }

  // ── M12 PAYOUTS & COMMISSIONS ───────────────────────────────────
  async getPayoutLedger(businessId: string, propertyId?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      const property = await tx.hotelProperty.findFirst({
        where: { id: propId, businessId },
        select: { id: true, timeZone: true },
      });
      const timeZone = property?.timeZone || 'Asia/Kolkata';
      const currentMonthKey = hotelDateKey(new Date(), timeZone).slice(0, 7);

      // Ledger rows represent recorded partner settlements. Cross-check real booking channel & payment state.
      const rawLedgers = await tx.hotelPayoutLedger.findMany({
        where: { propertyId: propId },
        orderBy: { createdAt: 'desc' },
      });

      const bookingIds = rawLedgers.map((l: any) => l.bookingId).filter(Boolean);
      const bookingNumbers = rawLedgers.map((l: any) => l.bookingNumber).filter(Boolean);
      const relatedBookings = (bookingIds.length > 0 || bookingNumbers.length > 0)
        ? await tx.hotelBooking.findMany({
            where: {
              propertyId: propId,
              OR: [
                ...(bookingIds.length > 0 ? [{ id: { in: bookingIds } }] : []),
                ...(bookingNumbers.length > 0 ? [{ bookingNumber: { in: bookingNumbers } }] : []),
              ],
            },
            select: {
              id: true,
              bookingNumber: true,
              channel: true,
              status: true,
              paymentMode: true,
              paidAmount: true,
              grandTotal: true,
            },
          })
        : [];

      const byBookingId = new Map(relatedBookings.map((b) => [b.id, b]));
      const byBookingNumber = new Map(relatedBookings.map((b) => [b.bookingNumber, b]));
      const directChannels = new Set(['DIRECT', 'WALK_IN', 'PHONE']);

      const ledgers = rawLedgers.map((l: any) => {
        const linked = (l.bookingId && byBookingId.get(l.bookingId)) || (l.bookingNumber && byBookingNumber.get(l.bookingNumber)) || null;
        const resolvedChannel = String(l.channel || linked?.channel || 'APP').toUpperCase();
        const isDirectChannel = directChannels.has(resolvedChannel);
        const grossAmount = Number(l.grossAmount || 0);
        const discountAmount = Number(l.discountAmount || 0);
        const rawRate = Number(l.commissionRate ?? 0);
        const isNoShowWaived = linked?.status === 'NO_SHOW' && rawRate === 0;
        const commissionEligible = !isDirectChannel && !isNoShowWaived && rawRate > 0;
        const effectiveRate = commissionEligible ? rawRate : 0;
        const commissionableBase = Math.max(0, grossAmount - discountAmount);
        const commissionAmount = Number(((commissionableBase * effectiveRate) / 100).toFixed(2));
        const commissionGst = commissionEligible ? Number(l.commissionGst || 0) : 0;
        const resolvedPaymentMode = linked
          ? (Number(linked.paidAmount || 0) >= Number(linked.grandTotal || 0) && Number(linked.grandTotal || 0) > 0
              ? 'PREPAID'
              : Number(linked.paidAmount || 0) > 0
                ? 'PARTIAL_ADVANCE'
                : 'PAY_AT_HOTEL')
          : (l.paymentMode === 'APP_PREPAID' ? 'PREPAID' : l.paymentMode);
        const paidAmount = linked ? Number(linked.paidAmount || 0) : (resolvedPaymentMode === 'PREPAID' ? grossAmount : 0);
        const paymentStatus = linked
          ? (paidAmount >= Number(linked.grandTotal || 0) && paidAmount > 0 ? 'PAID' : paidAmount > 0 ? 'PARTIAL' : 'UNPAID')
          : (resolvedPaymentMode === 'PREPAID' ? 'PAID' : 'UNPAID');

        return {
          ...l,
          date: hotelDateKey(l.createdAt, timeZone),
          channel: resolvedChannel,
          isDirectChannel,
          commissionEligible,
          commissionEligibilityReason: isDirectChannel
            ? `Direct ${resolvedChannel} booking (0% OTA commission)`
            : isNoShowWaived
              ? 'Commission waived (Verified No-Show)'
              : effectiveRate > 0
                ? `${resolvedChannel} agreement (${effectiveRate}%)`
                : 'No active commission agreement',
          paymentMode: resolvedPaymentMode,
          paymentStatus,
          paidAmount,
          commissionRate: effectiveRate,
          commissionAmount,
          commissionGst,
        };
      });

      const batches = await tx.hotelPayoutSettlementBatch.findMany({
        where: { propertyId: propId },
        orderBy: { createdAt: 'desc' },
      });

      const pendingSettlement = ledgers.reduce((acc: number, cur: any) => {
        if (!cur.commissionEligible || cur.isDirectChannel) return acc;
        return cur.status === 'PENDING' ? acc + Number(cur.netPayable || 0) : acc;
      }, 0);

      const settledThisMonth = ledgers
        .filter((l: any) => l.status === 'SETTLED' && hotelDateKey(l.settledAt || l.updatedAt || l.createdAt, timeZone).slice(0, 7) === currentMonthKey)
        .reduce((acc: number, cur: any) => acc + Number(cur.netPayable || 0), 0);

      const commissionRetained = ledgers
        .filter((l: any) => l.commissionEligible)
        .reduce((acc: number, cur: any) => acc + Number(cur.commissionAmount || 0), 0);

      const platformGstPaid = ledgers
        .filter((l: any) => l.commissionEligible)
        .reduce((acc: number, cur: any) => acc + Number(cur.commissionGst || 0), 0);

      return {
        ledgers,
        batches,
        walletSummary: {
          pendingSettlement: Number(pendingSettlement.toFixed(2)),
          settledThisMonth: Number(settledThisMonth.toFixed(2)),
          commissionRetained: Number(commissionRetained.toFixed(2)),
          platformGstPaid: Number(platformGstPaid.toFixed(2)),
        },
      };
    });
  }

  // ── M13 e-KYC & POLICE REGISTER ────────────────────────────────
  async getKycQueue(businessId: string, propertyId?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      return tx.hotelGuestKycRecord.findMany({
        where: { propertyId: propId },
        orderBy: { createdAt: 'desc' },
      });
    });
  }

  async updateKycStatus(businessId: string, id: string, dto: UpdateKycStatusDto, actorName: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const record = await tx.hotelGuestKycRecord.findFirst({ where: { id, property: { businessId } }, select: { id: true } });
      if (!record) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'KYC record not found', HttpStatus.NOT_FOUND);
      return tx.hotelGuestKycRecord.update({
        where: { id },
        data: {
          status: dto.status,
          rejectionReason: dto.rejectionReason ?? null,
          verifiedAt: dto.status === 'APPROVED' ? new Date() : null,
          verifiedBy: actorName,
        },
      });
    });
  }

  async getDigitalGrc(businessId: string, bookingId: string) {
    return this.db.forTenant(businessId, async (tx) => {
      return tx.hotelDigitalGrcRecord.findFirst({
        where: { bookingId, property: { businessId } },
      });
    });
  }

  async saveDigitalGrc(businessId: string, propertyId: string | undefined, dto: SaveDigitalGrcDto) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      if (dto.bookingId) {
        const booking = await tx.hotelBooking.findFirst({ where: { id: dto.bookingId, businessId, propertyId: propId }, select: { id: true } });
        if (!booking) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Booking not found', HttpStatus.NOT_FOUND);
      }
      return tx.hotelDigitalGrcRecord.create({
        data: {
          id: uuidv7(),
          propertyId: propId,
          bookingId: dto.bookingId ?? null,
          bookingNumber: dto.bookingNumber ?? null,
          guestName: dto.guestName,
          guestPhone: dto.guestPhone ?? null,
          guestEmail: dto.guestEmail ?? null,
          arrivedFrom: dto.arrivedFrom ?? null,
          goingTo: dto.goingTo ?? null,
          vehicleNumber: dto.vehicleNumber ?? null,
          emergencyContact: dto.emergencyContact ?? null,
          emergencyPhone: dto.emergencyPhone ?? null,
          signatureData: dto.signatureData ?? null,
        },
      });
    });
  }

  async getPoliceRegister(businessId: string, propertyId?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      return tx.hotelBooking.findMany({
        where: { propertyId: propId },
        include: { rooms: { include: { assignment: { include: { room: true } } } } },
        orderBy: { checkIn: 'desc' },
      });
    });
  }

  // ── M14 INBOX & CHAT ────────────────────────────────────────────
  async getInboxThreads(businessId: string, propertyId?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      return tx.hotelInboxThread.findMany({
        where: { propertyId: propId },
        include: { messages: { orderBy: { createdAt: 'asc' } } },
        orderBy: { updatedAt: 'desc' },
      });
    });
  }

  async sendInboxMessage(businessId: string, dto: SendInboxMessageDto, senderName: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const thread = await tx.hotelInboxThread.findFirst({ where: { id: dto.threadId, property: { businessId } }, select: { id: true } });
      if (!thread) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Inbox thread not found', HttpStatus.NOT_FOUND);
      const msg = await tx.hotelInboxMessage.create({
        data: {
          id: uuidv7(),
          threadId: dto.threadId,
          senderType: 'HOTEL',
          senderName,
          message: dto.message,
          isAutoReply: dto.isAutoReply ?? false,
        },
      });

      await tx.hotelInboxThread.update({
        where: { id: dto.threadId },
        data: {
          lastMessage: dto.message.slice(0, 500),
          updatedAt: new Date(),
        },
      });

      return msg;
    });
  }

  // ── M15 REVIEWS ─────────────────────────────────────────────────
  async getReviews(businessId: string, propertyId?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      return tx.hotelPropertyReview.findMany({
        where: { propertyId: propId },
        orderBy: { createdAt: 'desc' },
      });
    });
  }

  async replyReview(businessId: string, id: string, dto: ReplyReviewDto) {
    return this.db.forTenant(businessId, async (tx) => {
      const review = await tx.hotelPropertyReview.findFirst({ where: { id, property: { businessId } }, select: { id: true } });
      if (!review) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Review not found', HttpStatus.NOT_FOUND);
      return tx.hotelPropertyReview.update({
        where: { id },
        data: {
          reply: dto.reply,
          repliedAt: new Date(),
        },
      });
    });
  }

  async reportReview(businessId: string, id: string, dto: ReportReviewDto) {
    return this.db.forTenant(businessId, async (tx) => {
      const review = await tx.hotelPropertyReview.findFirst({ where: { id, property: { businessId } }, select: { id: true } });
      if (!review) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Review not found', HttpStatus.NOT_FOUND);
      return tx.hotelPropertyReview.update({
        where: { id },
        data: {
          isReported: true,
          reportReason: dto.reason,
        },
      });
    });
  }

  // ── M16 DISPUTES & CLAIMS ───────────────────────────────────────
  async getDisputes(businessId: string, propertyId?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      return tx.hotelBookingDisputeClaim.findMany({
        where: { propertyId: propId },
        orderBy: { createdAt: 'desc' },
      });
    });
  }

  async markNoShow(businessId: string, propertyId: string | undefined, dto: MarkNoShowDto) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      const booking = await tx.hotelBooking.findFirst({ where: { id: dto.bookingId, businessId, propertyId: propId }, select: { id: true, status: true } });
      if (!booking) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Booking not found', HttpStatus.NOT_FOUND);
      if (booking.status !== 'CONFIRMED') throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Only confirmed bookings can be marked no-show', HttpStatus.CONFLICT);
      await tx.hotelBooking.update({ where: { id: booking.id }, data: { status: 'NO_SHOW' } });
      await tx.hotelPayoutLedger.updateMany({
        where: { propertyId: propId, bookingId: booking.id, status: 'PENDING' },
        data: { commissionRate: 0, commissionGst: 0 },
      });
      const claim = await tx.hotelBookingDisputeClaim.create({
        data: {
          id: uuidv7(),
          propertyId: propId,
          bookingId: dto.bookingId,
          type: 'NO_SHOW',
          status: 'RESOLVED',
          description: dto.notes ?? 'Guest did not arrive past 23:00 cutoff window.',
          resolvedAt: new Date(),
        },
      });

      return claim;
    });
  }

  async createDamageClaim(businessId: string, propertyId: string | undefined, dto: CreateDamageClaimDto) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      const booking = await tx.hotelBooking.findFirst({ where: { id: dto.bookingId, businessId, propertyId: propId }, select: { id: true } });
      if (!booking) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Booking not found', HttpStatus.NOT_FOUND);
      return tx.hotelBookingDisputeClaim.create({
        data: {
          id: uuidv7(),
          propertyId: propId,
          bookingId: dto.bookingId,
          type: 'DAMAGE_CLAIM',
          status: 'OPEN',
          amount: dto.amount,
          description: dto.description,
          photoUrls: dto.photoUrls ?? null,
          postedToFolio: dto.postToFolio ?? false,
        },
      });
    });
  }

  async resolveDispute(businessId: string, id: string, status?: string, postToFolio?: boolean) {
    return this.db.forTenant(businessId, async (tx) => {
      const claim = await tx.hotelBookingDisputeClaim.findFirst({ where: { id, property: { businessId } } });
      if (!claim) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Claim not found', HttpStatus.NOT_FOUND);

      if (postToFolio && claim.bookingId && !claim.postedToFolio) {
        const folio = await tx.hotelFolio.findFirst({ where: { bookingId: claim.bookingId, businessId } });
        if (folio) {
          if (folio.status === 'CLOSED') {
            throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Cannot post damage charges onto a closed folio.', HttpStatus.CONFLICT);
          }
          const amt = Number(claim.amount || 0);
          if (amt > 0) {
            await tx.hotelFolioCharge.create({
              data: {
                id: uuidv7(),
                businessId,
                folioId: folio.id,
                type: 'OTHER',
                description: `Damage/Dispute Charge: ${claim.description || claim.type}`,
                quantity: 1,
                unitPrice: amt,
                taxableValue: amt,
                taxAmount: 0,
                total: amt,
                postedBy: uuidv7(),
              },
            });
            const nextChargeTotal = Number(folio.chargeTotal || 0) + amt;
            const nextBalance = Math.max(0, nextChargeTotal - Number(folio.paymentTotal || 0));
            await tx.hotelFolio.update({
              where: { id: folio.id },
              data: {
                chargeTotal: { increment: amt },
                balance: nextBalance,
                status: nextBalance > 0.009 ? 'OPEN' : 'SETTLED',
              },
            });
            await tx.hotelBooking.update({
              where: { id: claim.bookingId },
              data: {
                grandTotal: nextChargeTotal,
                balanceAmount: nextBalance,
              },
            });
          }
        }
      }

      return tx.hotelBookingDisputeClaim.update({
        where: { id },
        data: {
          status: status || 'RESOLVED',
          postedToFolio: postToFolio ? true : claim.postedToFolio,
          resolvedAt: new Date(),
        },
      });
    });
  }

  // ── M17 OPERATIONS & RBAC ───────────────────────────────────────
  async executeNightAudit(businessId: string, propertyId: string | undefined, dto: ExecuteNightAuditDto, userId: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      const { timeZone } = await tx.hotelProperty.findUniqueOrThrow({ where: { id: propId }, select: { timeZone: true } });
      const businessDay = dto.businessDate?.slice(0, 10) || hotelDateKey(new Date(), timeZone);
      const bDate = dateOnly(businessDay);
      const startOfDay = hotelLocalMidnight(businessDay, timeZone);
      const endOfDay = hotelLocalMidnight(shiftHotelDateKey(businessDay, 1), timeZone);

      const [charges, payments, bookings, expenses] = await Promise.all([
        tx.hotelFolioCharge.findMany({
          where: { businessId, folio: { propertyId: propId }, createdAt: { gte: startOfDay, lt: endOfDay }, voidedAt: null },
          include: { folio: { select: { booking: { select: { stayMode: true } } } } },
        }),
        tx.hotelFolioPayment.findMany({
          where: { businessId, folio: { propertyId: propId }, createdAt: { gte: startOfDay, lt: endOfDay } },
        }),
        tx.hotelBooking.findMany({
          where: { businessId, propertyId: propId },
        }),
        tx.hotelPropertyExpense.findMany({
          where: { propertyId: propId, expenseDate: bDate },
        }),
      ]);

      const roomCharges = charges.filter((c) => c.type === 'ACCOMMODATION');
      const roomRevenue = roomCharges.reduce((s, c) => s + Number(c.total || 0), 0);
      const totalRevenue = payments.reduce((s, p) => s + Number(p.amount || 0), 0);
      const taxCollected = charges.reduce((s, c) => s + Number(c.taxAmount || 0), 0);
      const expenseTotal = expenses.reduce((s, ex) => s + Number(ex.amount || 0), 0);
      const cashExpenses = expenses.filter((ex) => ex.paymentMethod === 'CASH').reduce((s, ex) => s + Number(ex.amount || 0), 0);

      const onBusinessDay = (date: Date) => date.getTime() === bDate.getTime();
      const arrivalsProcessed = bookings.filter(b => onBusinessDay(b.checkIn) && ['CHECKED_IN', 'CHECKED_OUT'].includes(b.status)).length;
      const departuresSettled = bookings.filter(b => onBusinessDay(b.checkOut) && b.status === 'CHECKED_OUT').length;
      const noShowsProcessed = bookings.filter(b => b.status === 'NO_SHOW' && onBusinessDay(b.checkIn)).length;
      const hourlyBookings = bookings.filter(b => b.stayMode === 'HOURLY' && onBusinessDay(b.checkIn) && ['CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT'].includes(b.status)).length;
      const hourlyRoomRevenue = roomCharges.filter(charge => charge.folio.booking.stayMode === 'HOURLY').reduce((sum, charge) => sum + Number(charge.total), 0);

      const summaryJson = {
        hourlyBookings,
        hourlyRoomRevenue,
        totalCharges: charges.reduce((s, c) => s + Number(c.total || 0), 0),
        totalPayments: totalRevenue,
        cashPayments: payments.filter((p) => p.method === 'CASH').reduce((s, p) => s + Number(p.amount || 0), 0),
        upiPayments: payments.filter((p) => p.method === 'UPI').reduce((s, p) => s + Number(p.amount || 0), 0),
        cardPayments: payments.filter((p) => p.method === 'CARD').reduce((s, p) => s + Number(p.amount || 0), 0),
        expenseTotal,
        cashExpenses,
        settledBy: userId,
        notes: dto.notes || 'Day-end audit reconciled successfully',
      };

      return tx.hotelNightAuditLog.upsert({
        where: { propertyId_businessDate: { propertyId: propId, businessDate: bDate } },
        create: {
          id: uuidv7(),
          propertyId: propId,
          businessDate: bDate,
          totalRevenue,
          roomRevenue,
          taxCollected,
          arrivalsProcessed,
          departuresSettled,
          noShowsProcessed,
          isLocked: true,
          lockedBy: userId,
          lockedAt: new Date(),
          summaryJson,
        },
        update: {
          totalRevenue,
          roomRevenue,
          taxCollected,
          arrivalsProcessed,
          departuresSettled,
          noShowsProcessed,
          isLocked: true,
          lockedBy: userId,
          lockedAt: new Date(),
          summaryJson,
        },
      });
    });
  }

  async getNightAuditLogs(businessId: string, propertyId?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      return tx.hotelNightAuditLog.findMany({
        where: { propertyId: propId },
        orderBy: { businessDate: 'desc' },
      });
    });
  }

  async getShiftHandovers(businessId: string, propertyId?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      return tx.hotelShiftHandoverLog.findMany({
        where: { propertyId: propId },
        orderBy: { createdAt: 'desc' },
      });
    });
  }

  async submitShiftHandover(businessId: string, propertyId: string | undefined, dto: SubmitShiftHandoverDto, userName: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      const expected = dto.openingCash + dto.cashCollected - dto.pettyCashSpent;
      const variance = dto.actualCash - expected;

      return tx.hotelShiftHandoverLog.create({
        data: {
          id: uuidv7(),
          propertyId: propId,
          shiftName: dto.shiftName,
          openedBy: userName,
          openingCash: dto.openingCash,
          cashCollected: dto.cashCollected,
          upiCollected: dto.upiCollected,
          cardCollected: dto.cardCollected,
          pettyCashSpent: dto.pettyCashSpent,
          expectedCash: expected,
          actualCash: dto.actualCash,
          variance,
          varianceReason: dto.varianceReason ?? null,
          handoverNotes: dto.handoverNotes ?? null,
          signedOff: true,
        },
      });
    });
  }

  async getExpenses(businessId: string, propertyId?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      return tx.hotelPropertyExpense.findMany({
        where: { propertyId: propId },
        orderBy: { expenseDate: 'desc' },
      });
    });
  }

  async createExpense(businessId: string, propertyId: string | undefined, dto: CreatePropertyExpenseDto, userId: string, idempotencyKey?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      let expenseDate: Date;
      try {
        expenseDate = dateOnly(dto.expenseDate);
      } catch {
        throw new BadRequestException('Expense date must be a valid calendar date.');
      }
      if (!Number.isFinite(Number(dto.amount)) || Number(dto.amount) <= 0) {
        throw new BadRequestException('Expense amount must be greater than zero.');
      }
      return this.runIdempotent(tx, businessId, idempotencyKey, 'hotel.expense.created', { propId, ...dto }, async () => {
        const actorName = await this.resolveActorName(tx, userId);
        const created = await tx.hotelPropertyExpense.create({
          data: {
            id: uuidv7(),
            propertyId: propId,
            category: dto.category.trim(),
            title: dto.title.trim(),
            amount: Number(dto.amount),
            paymentMethod: dto.paymentMethod.trim(),
            vendorName: dto.vendorName?.trim() || null,
            receiptUrl: dto.receiptUrl?.trim() || null,
            expenseDate,
            recordedBy: actorName,
          },
        });
        await tx.hotelSystemAuditLog.create({
          data: {
            id: uuidv7(),
            propertyId: propId,
            userName: actorName,
            actionType: 'EXPENSE_CREATED',
            entityType: 'PROPERTY_EXPENSE',
            entityId: created.id,
            afterJson: { userId, title: created.title, category: created.category, amount: Number(created.amount), paymentMethod: created.paymentMethod },
          },
        });
        return created;
      });
    });
  }

  async deleteExpense(businessId: string, id: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const existing = await tx.hotelPropertyExpense.findFirst({ where: { id, property: { businessId } } });
      if (!existing) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Expense voucher not found', HttpStatus.NOT_FOUND);
      await tx.hotelPropertyExpense.delete({ where: { id } });
      await tx.hotelSystemAuditLog.create({
        data: {
          id: uuidv7(),
          propertyId: existing.propertyId,
          userName: 'Staff User',
          actionType: 'EXPENSE_DELETED',
          entityType: 'PROPERTY_EXPENSE',
          entityId: existing.id,
          afterJson: { title: existing.title, amount: Number(existing.amount) },
        },
      });
      return existing;
    });
  }

  async getMaintenanceTickets(businessId: string, propertyId?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      return tx.hotelRoomMaintenanceTicket.findMany({
        where: { propertyId: propId },
        orderBy: { createdAt: 'desc' },
      });
    });
  }

  async createMaintenanceTicket(businessId: string, propertyId: string | undefined, dto: CreateMaintenanceTicketDto, userId: string, idempotencyKey?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      const property = await tx.hotelProperty.findFirst({ where: { id: propId, businessId }, select: { businessId: true, timeZone: true } });
      const roomNumber = dto.roomNumber.trim();
      const room = await tx.hotelRoom.findFirst({ where: { propertyId: propId, number: roomNumber }, include: { property: { select: { businessId: true } } } });
      if (!room) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Room not found for this property', HttpStatus.NOT_FOUND);
      let startDate: Date | null = null;
      let endDate: Date | null = null;
      if (dto.oooStartDate) {
        try { startDate = dateOnly(dto.oooStartDate); } catch { throw new BadRequestException('Block start date must be a valid calendar date.'); }
      }
      if (dto.oooEndDate) {
        try { endDate = dateOnly(dto.oooEndDate); } catch { throw new BadRequestException('Block end date must be a valid calendar date.'); }
      }
      if (startDate && endDate && endDate < startDate) {
        throw new BadRequestException('Block end date must be on or after the block start date.');
      }

      return this.runIdempotent(tx, businessId, idempotencyKey, 'hotel.maintenance.created', { propId, ...dto }, async () => {
        const actorName = await this.resolveActorName(tx, userId);
        if (dto.isOutOfOrder) await lockHotelSchedule(tx, propId);
        await tx.$queryRaw(Prisma.sql`SELECT id FROM hotel_rooms WHERE id=${room.id}::uuid FOR UPDATE`);
        const currentRoom = dto.isOutOfOrder ? await tx.hotelRoom.findUniqueOrThrow({ where: { id: room.id } }) : room;
        if (dto.isOutOfOrder && currentRoom.status !== 'OUT_OF_ORDER') {
          await requireUncommittedHourlyRoom(tx, room.id);
          const effectiveBusinessId = room.property?.businessId ?? property?.businessId ?? businessId;
          const todayKey = hotelDateKey(new Date(), property?.timeZone || 'Asia/Kolkata');
          const effectiveStart = startDate ?? dateOnly(todayKey);
          const dateFilter = endDate
            ? { gte: effectiveStart, lte: endDate }
            : { gte: effectiveStart };
          const unavailable = await tx.$queryRaw<Array<{ count: bigint }>>(Prisma.sql`
            SELECT COUNT(*)::bigint AS count
            FROM hotel_inventory_days
            WHERE business_id = ${effectiveBusinessId}::uuid
              AND property_id = ${propId}::uuid
              AND room_type_id = ${currentRoom.roomTypeId}::uuid
              AND date >= ${effectiveStart}::date
              ${endDate ? Prisma.sql`AND date <= ${endDate}::date` : Prisma.empty}
              AND total - sold - held - blocked - out_of_order < 1
          `);
          if (Number(unavailable[0]?.count ?? 0) > 0) {
            throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Room cannot be blocked because committed bookings use its remaining inventory during the selected period.', HttpStatus.CONFLICT);
          }
          await tx.hotelInventoryDay.updateMany({
            where: { businessId: effectiveBusinessId, propertyId: propId, roomTypeId: currentRoom.roomTypeId, date: dateFilter },
            data: { outOfOrder: { increment: 1 }, version: { increment: 1 } },
          });
          await tx.hotelRoom.update({ where: { id: room.id }, data: { status: 'OUT_OF_ORDER' } });
          await tx.outboxEvent.create({ data: { id: uuidv7(), businessId: effectiveBusinessId, eventType: 'inventory.changed', aggregateId: propId, payload: { propertyId: propId, roomTypeId: currentRoom.roomTypeId, reason: 'MAINTENANCE_BLOCK' } } });
        }
        const ticket = await tx.hotelRoomMaintenanceTicket.create({
          data: {
            id: uuidv7(),
            propertyId: propId,
            roomNumber,
            issueDescription: dto.issueDescription.trim(),
            severity: dto.severity ?? 'MEDIUM',
            isOutOfOrder: dto.isOutOfOrder ?? false,
            oooStartDate: startDate,
            oooEndDate: endDate,
            reportedBy: actorName,
          },
        });
        await tx.hotelSystemAuditLog.create({
          data: {
            id: uuidv7(),
            propertyId: propId,
            userName: actorName,
            actionType: 'MAINTENANCE_CREATED',
            entityType: 'MAINTENANCE_TICKET',
            entityId: ticket.id,
            afterJson: { userId, roomNumber: ticket.roomNumber, severity: ticket.severity, isOutOfOrder: ticket.isOutOfOrder },
          },
        });
        return ticket;
      });
    });
  }

  async updateMaintenanceTicket(businessId: string, id: string, dto: UpdateMaintenanceTicketDto) {
    return this.db.forTenant(businessId, async (tx) => {
      const ticket = await tx.hotelRoomMaintenanceTicket.findFirst({
        where: { id, property: { businessId } },
        select: {
          id: true,
          propertyId: true,
          roomNumber: true,
          status: true,
          isOutOfOrder: true,
          oooStartDate: true,
          oooEndDate: true,
          property: { select: { timeZone: true } },
        },
      });
      if (!ticket) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Maintenance ticket not found', HttpStatus.NOT_FOUND);
      const nextStatus = dto.status ?? ticket.status;
      const isClosingOrReleasing = nextStatus === 'RESOLVED' || nextStatus === 'CLOSED' || dto.isOutOfOrder === false;
      const data: any = {};
      if (dto.status !== undefined) {
        data.status = dto.status;
        if (dto.status === 'RESOLVED' || dto.status === 'CLOSED') {
          data.resolvedAt = new Date();
        }
      }
      if (dto.isOutOfOrder !== undefined) {
        data.isOutOfOrder = dto.isOutOfOrder;
      } else if (nextStatus === 'RESOLVED' || nextStatus === 'CLOSED') {
        data.isOutOfOrder = false;
      }

      const updated = await tx.hotelRoomMaintenanceTicket.update({
        where: { id },
        data,
      });

      if (ticket.isOutOfOrder && isClosingOrReleasing) {
        const room = await tx.hotelRoom.findFirst({
          where: { propertyId: ticket.propertyId, number: ticket.roomNumber },
        });
        if (room) {
          await tx.$queryRaw(Prisma.sql`SELECT id FROM hotel_rooms WHERE id=${room.id}::uuid FOR UPDATE`);
          const remainingBlocking = await tx.hotelRoomMaintenanceTicket.count({
            where: {
              propertyId: ticket.propertyId,
              roomNumber: ticket.roomNumber,
              id: { not: ticket.id },
              isOutOfOrder: true,
              status: { in: ['OPEN', 'IN_PROGRESS'] },
            },
          });
          if (remainingBlocking === 0 && room.status === 'OUT_OF_ORDER') {
            const todayKey = hotelDateKey(new Date(), ticket.property?.timeZone || 'Asia/Kolkata');
            const effectiveStart = ticket.oooStartDate ?? dateOnly(todayKey);
            await tx.$executeRaw(Prisma.sql`
              UPDATE hotel_inventory_days
              SET out_of_order = GREATEST(0, out_of_order - 1),
                  version = version + 1
              WHERE business_id = ${businessId}::uuid
                AND property_id = ${ticket.propertyId}::uuid
                AND room_type_id = ${room.roomTypeId}::uuid
                AND date >= ${effectiveStart}::date
                ${ticket.oooEndDate ? Prisma.sql`AND date <= ${ticket.oooEndDate}::date` : Prisma.empty}
                AND out_of_order > 0
            `);
            // Restore room status to ACTIVE without overriding housekeepingStatus
            // so dirty/uninspected rooms still require cleaning/inspection readiness.
            await tx.hotelRoom.update({ where: { id: room.id }, data: { status: 'ACTIVE' } });
            await tx.outboxEvent.create({
              data: {
                id: uuidv7(),
                businessId,
                eventType: 'inventory.changed',
                aggregateId: ticket.propertyId,
                payload: { propertyId: ticket.propertyId, roomTypeId: room.roomTypeId, reason: 'MAINTENANCE_RELEASED' },
              },
            });
          }
        }
      }

      const roomAfterUpdate = await tx.hotelRoom.findFirst({ where: { propertyId: ticket.propertyId, number: ticket.roomNumber } });
      await tx.hotelSystemAuditLog.create({
        data: {
          id: uuidv7(),
          propertyId: ticket.propertyId,
          userName: 'Maintenance Staff',
          actionType: 'MAINTENANCE_UPDATED',
          entityType: 'MAINTENANCE_TICKET',
          entityId: updated.id,
          afterJson: {
            roomNumber: updated.roomNumber,
            status: updated.status,
            isOutOfOrder: updated.isOutOfOrder,
            readiness: roomAfterUpdate ? hotelRoomReadiness(roomAfterUpdate) : null,
          },
        },
      });
      return updated;
    });
  }

  async getLostAndFound(businessId: string, propertyId?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      return tx.hotelLostAndFoundItem.findMany({
        where: { propertyId: propId },
        orderBy: { createdAt: 'desc' },
      });
    });
  }

  async createLostAndFound(businessId: string, propertyId: string | undefined, dto: CreateLostFoundItemDto) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      return tx.hotelLostAndFoundItem.create({
        data: {
          id: uuidv7(),
          propertyId: propId,
          roomNumber: dto.roomNumber,
          itemName: dto.itemName,
          locationFound: dto.locationFound ?? null,
          foundBy: dto.foundBy ?? null,
          guestName: dto.guestName ?? null,
          guestPhone: dto.guestPhone ?? null,
        },
      });
    });
  }

  async getStaffRoles(businessId: string, propertyId?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      return tx.hotelStaffRolePermission.findMany({
        where: { propertyId: propId },
      });
    });
  }

  async updateStaffRolePermissions(businessId: string, propertyId: string | undefined, dto: UpdateRolePermissionsDto) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      return tx.hotelStaffRolePermission.upsert({
        where: {
          propertyId_roleName: {
            propertyId: propId,
            roleName: dto.roleName,
          },
        },
        create: {
          id: uuidv7(),
          propertyId: propId,
          roleName: dto.roleName,
          permissionsJson: dto.permissions,
        },
        update: {
          permissionsJson: dto.permissions,
          updatedAt: new Date(),
        },
      });
    });
  }

  async getAuditLogs(businessId: string, propertyId?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      return tx.hotelSystemAuditLog.findMany({
        where: { propertyId: propId },
        orderBy: { createdAt: 'desc' },
        take: 100,
      });
    });
  }

  // ── 3. PRICING & REVENUE ──────────────────────────────────────────
  async getSeasonalPricing(businessId: string, propertyId?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      const [rules, roomTypes] = await Promise.all([
        (tx as any).hotelSeasonalPricingRule.findMany({
          where: { propertyId: propId },
          orderBy: { startDate: 'desc' },
        }),
        tx.hotelRoomType.findMany({
          where: { propertyId: propId },
          select: { id: true, name: true, bedType: true, description: true },
        }),
      ]);

      return rules.map((r: any) => {
        const matched = r.roomTypeId ? roomTypes.find((rt) => rt.id === r.roomTypeId) : null;
        let baseRate = 0;
        if (matched?.description) {
          const m = matched.description.match(/<!--PRICING_CONFIG:(.*?)-->/);
          if (m && m[1]) {
            try {
              baseRate = JSON.parse(m[1]).baseRate ?? 0;
            } catch (_) {}
          }
        }
        return {
          ...r,
          roomTypeName: matched ? matched.name : 'All Room Categories',
          roomType: matched || null,
          categoryBaseRate: baseRate,
        };
      });
    });
  }

  async createSeasonalPricing(businessId: string, propertyId: string | undefined, dto: CreateSeasonalPricingDto) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      const categoryIds = [...new Set(dto.roomTypeIds?.length
        ? dto.roomTypeIds.filter((id) => id && id !== 'ALL')
        : (dto.roomTypeId && dto.roomTypeId !== 'ALL' ? [dto.roomTypeId] : []))];
      const adjType = dto.adjustmentType || 'PERCENT_INCREASE';
      const adjVal = Number(dto.adjustmentValue);
      const minStayDays = dto.minStayDays ?? 1;
      let startDate: Date; let endDate: Date;
      try { startDate = dateOnly(dto.startDate); endDate = dateOnly(dto.endDate); }
      catch { throw new BadRequestException('Season start and end must be valid calendar dates.'); }
      if (endDate < startDate) throw new BadRequestException('Season end date must be on or after its start date.');
      if (!dto.name?.trim()) throw new BadRequestException('A season name is required.');
      if (!['FIXED_PRICE', 'FIXED_AMOUNT', 'PERCENT_INCREASE', 'MULTIPLIER'].includes(adjType)) throw new BadRequestException('Choose a supported seasonal adjustment type.');
      if (!Number.isFinite(adjVal) || adjVal <= 0 || (adjType === 'PERCENT_INCREASE' && adjVal > 500)) throw new BadRequestException('Enter a valid positive seasonal adjustment.');
      if (adjType === 'MULTIPLIER' && (adjVal <= 1 || adjVal > 6 || new Prisma.Decimal(adjVal).decimalPlaces() > 2)) {
        throw new BadRequestException('Enter a multiplier greater than 1 and up to 6, with at most two decimal places.');
      }
      if (!Number.isInteger(minStayDays) || minStayDays < 1) throw new BadRequestException('Minimum stay must be at least one night.');
      if (categoryIds.length && await tx.hotelRoomType.count({ where: { propertyId: propId, id: { in: categoryIds } } }) !== categoryIds.length) {
        throw new BadRequestException('One or more selected room categories do not belong to this property.');
      }

      // Only festival multipliers have a defined overlap policy.
      await tx.$queryRaw`SELECT id FROM hotel_properties WHERE id = ${propId}::uuid FOR UPDATE`;
      const overlap = await (tx as any).hotelSeasonalPricingRule.findFirst({
        where: {
          propertyId: propId,
          isActive: true,
          startDate: { lte: endDate },
          endDate: { gte: startDate },
          ...(adjType === 'MULTIPLIER' ? { adjustmentType: { not: 'MULTIPLIER' } } : {}),
          ...(categoryIds.length ? { OR: [{ roomTypeId: null }, { roomTypeId: { in: categoryIds } }] } : {}),
        },
        select: { id: true, name: true },
      });
      if (overlap) throw new BadRequestException(`This date range overlaps active seasonal pricing rule "${overlap.name}". Resolve the existing rule before adding another.`);

      const targets = categoryIds.length ? categoryIds : [null];
      const created = [];
      for (const roomTypeId of targets) {
        created.push(await (tx as any).hotelSeasonalPricingRule.create({
          data: {
            id: uuidv7(), propertyId: propId, name: dto.name.trim(), description: dto.description?.trim() || null,
            roomTypeId, startDate, endDate, adjustmentType: adjType, adjustmentValue: adjVal, minStayDays, isActive: true,
          },
        }));
      }
      return created[0];
    });
  }

  async deleteSeasonalPricing(businessId: string, id: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const current = await (tx as any).hotelSeasonalPricingRule.findFirst({
        where: { id, property: { businessId } },
      });
      if (!current) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Seasonal pricing rule not found', HttpStatus.NOT_FOUND);
      return (tx as any).hotelSeasonalPricingRule.delete({ where: { id } });
    });
  }

  async toggleSeasonalPricing(businessId: string, id: string, isActive?: boolean) {
    return this.db.forTenant(businessId, async (tx) => {
      const current = await tx.hotelSeasonalPricingRule.findFirst({ where: { id, property: { businessId } } });
      if (!current) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Rule not found', HttpStatus.NOT_FOUND);
      const nextActive = isActive !== undefined ? isActive : !current.isActive;
      if (nextActive && !current.isActive) {
        await tx.$queryRaw`SELECT id FROM hotel_properties WHERE id = ${current.propertyId}::uuid FOR UPDATE`;
        const overlap = await (tx as any).hotelSeasonalPricingRule.findFirst({
          where: {
            propertyId: current.propertyId, isActive: true, id: { not: id },
            startDate: { lte: current.endDate }, endDate: { gte: current.startDate },
            ...(current.adjustmentType === 'MULTIPLIER' ? { adjustmentType: { not: 'MULTIPLIER' } } : {}),
            ...(current.roomTypeId ? { OR: [{ roomTypeId: null }, { roomTypeId: current.roomTypeId }] } : {}),
          },
          select: { id: true, name: true },
        });
        if (overlap) throw new BadRequestException(`Cannot activate this rule because its dates overlap active seasonal pricing rule "${overlap.name}".`);
      }
      return (tx as any).hotelSeasonalPricingRule.update({
        where: { id },
        data: { isActive: nextActive },
      });
    });
  }

  async getDynamicPricing(businessId: string, propertyId?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      return (tx as any).hotelDynamicPricingRule.findMany({
        where: { propertyId: propId },
        orderBy: [{ priority: 'asc' }, { createdAt: 'desc' }],
      });
    });
  }

  async createDynamicPricing(businessId: string, propertyId: string | undefined, dto: CreateDynamicPricingRuleDto) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      return (tx as any).hotelDynamicPricingRule.create({
        data: {
          id: uuidv7(),
          propertyId: propId,
          name: dto.name,
          roomTypeId: dto.roomTypeId || null,
          minOccupancyPct: dto.minOccupancyPct ?? 0,
          maxOccupancyPct: dto.maxOccupancyPct ?? 100,
          adjustmentType: dto.adjustmentType || 'PERCENT_INCREASE',
          adjustmentValue: dto.adjustmentValue,
          minAllowedPrice: dto.minAllowedPrice || null,
          maxAllowedPrice: dto.maxAllowedPrice || null,
          startDate: dto.startDate ? new Date(dto.startDate) : null,
          endDate: dto.endDate ? new Date(dto.endDate) : null,
          priority: dto.priority ?? 1,
          isActive: true,
        },
      });
    });
  }

  async deleteDynamicPricing(businessId: string, id: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const current = await (tx as any).hotelDynamicPricingRule.findFirst({
        where: { id, property: { businessId } },
      });
      if (!current) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Rule not found', HttpStatus.NOT_FOUND);
      return (tx as any).hotelDynamicPricingRule.delete({ where: { id } });
    });
  }

  async toggleDynamicPricing(businessId: string, id: string, isActive?: boolean) {
    return this.db.forTenant(businessId, async (tx) => {
      const current = await (tx as any).hotelDynamicPricingRule.findFirst({
        where: { id, property: { businessId } },
      });
      if (!current) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Rule not found', HttpStatus.NOT_FOUND);
      return (tx as any).hotelDynamicPricingRule.update({
        where: { id },
        data: { isActive: isActive !== undefined ? isActive : !current.isActive },
      });
    });
  }

  async deletePromotion(businessId: string, id: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const current = await tx.hotelPromotion.findFirst({
        where: { id, property: { businessId } },
      });
      if (!current) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Promotion not found', HttpStatus.NOT_FOUND);
      return tx.hotelPromotion.delete({ where: { id } });
    });
  }

  async togglePromotion(businessId: string, id: string, status?: string | boolean) {
    return this.db.forTenant(businessId, async (tx) => {
      const current = await tx.hotelPromotion.findFirst({
        where: { id, property: { businessId } },
      });
      if (!current) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Promotion not found', HttpStatus.NOT_FOUND);
      let nextStatus = current.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE';
      if (typeof status === 'string' && status) {
        nextStatus = status;
      } else if (typeof status === 'boolean') {
        nextStatus = status ? 'ACTIVE' : 'PAUSED';
      }
      return tx.hotelPromotion.update({
        where: { id },
        data: { status: nextStatus as any },
      });
    });
  }

  async getPackages(businessId: string, propertyId?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      return (tx as any).hotelPackage.findMany({
        where: { propertyId: propId },
        orderBy: { createdAt: 'desc' },
      });
    });
  }

  async createPackage(businessId: string, propertyId: string | undefined, dto: CreatePackageDto, idempotencyKey?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      if (!dto.name?.trim()) {
        throw new BadRequestException('Package name is required.');
      }
      if (!Number.isFinite(Number(dto.price)) || Number(dto.price) <= 0) {
        throw new BadRequestException('Package price must be greater than zero.');
      }
      const durationNights = dto.durationNights ?? 1;
      if (!Number.isInteger(durationNights) || durationNights < 1) {
        throw new BadRequestException('Minimum stay nights must be a whole number of at least 1.');
      }
      if (dto.roomTypeId) {
        const roomType = await tx.hotelRoomType.findFirst({ where: { id: dto.roomTypeId, propertyId: propId }, select: { id: true } });
        if (!roomType) {
          throw new BadRequestException('Selected room category does not belong to this property.');
        }
      }
      let validFrom: Date | null = null;
      let validTo: Date | null = null;
      if (dto.validFrom) {
        try { validFrom = dateOnly(dto.validFrom); } catch { throw new BadRequestException('Package validFrom must be a valid calendar date.'); }
      }
      if (dto.validTo) {
        try { validTo = dateOnly(dto.validTo); } catch { throw new BadRequestException('Package validTo must be a valid calendar date.'); }
      }
      if (validFrom && validTo && validTo < validFrom) {
        throw new BadRequestException('Package end date must be on or after the start date.');
      }
      return this.runIdempotent(tx, businessId, idempotencyKey, 'hotel.package.created', { propId, ...dto }, async () => {
        return (tx as any).hotelPackage.create({
          data: {
            id: uuidv7(),
            propertyId: propId,
            name: dto.name.trim(),
            description: dto.description?.trim() || null,
            roomTypeId: dto.roomTypeId || null,
            price: Number(dto.price),
            durationNights,
            includedServices: Array.isArray(dto.includedServices) ? dto.includedServices.map((s) => String(s).trim()).filter(Boolean) : [],
            validFrom,
            validTo,
            isActive: dto.isActive ?? true,
          },
        });
      });
    });
  }

  async deletePackage(businessId: string, id: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const current = await (tx as any).hotelPackage.findFirst({
        where: { id, property: { businessId } },
      });
      if (!current) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Package not found', HttpStatus.NOT_FOUND);
      return (tx as any).hotelPackage.delete({ where: { id } });
    });
  }

  async togglePackage(businessId: string, id: string, isActive?: boolean) {
    return this.db.forTenant(businessId, async (tx) => {
      const current = await (tx as any).hotelPackage.findFirst({
        where: { id, property: { businessId } },
      });
      if (!current) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Package not found', HttpStatus.NOT_FOUND);
      return (tx as any).hotelPackage.update({
        where: { id },
        data: { isActive: isActive !== undefined ? isActive : !current.isActive },
      });
    });
  }

  async getWeeklyReport(businessId: string, propertyId?: string, date?: string) {
    const generatedAt = new Date();
    const week = hotelReportWeek(date, generatedAt);
    return this.db.forTenant(businessId, async tx => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      const timestamps = { gte: week.start, lt: week.until };
      const [property, bookings, payments, expenses, refunds, charges] = await Promise.all([
        tx.hotelProperty.findFirstOrThrow({ where: { id: propId, businessId }, select: { id: true, name: true, addressLine1: true, city: true, state: true, gstin: true, business: { select: { name: true } } } }),
        tx.hotelBooking.findMany({ where: { businessId, propertyId: propId, createdAt: timestamps }, include: { rooms: { select: { id: true } } }, orderBy: { createdAt: 'asc' } }),
        tx.hotelFolioPayment.findMany({ where: { businessId, createdAt: timestamps, folio: { propertyId: propId } }, include: { folio: { select: { booking: { select: { bookingNumber: true, guestName: true } } } } }, orderBy: { createdAt: 'asc' } }),
        tx.hotelPropertyExpense.findMany({ where: { propertyId: propId, expenseDate: { gte: new Date(`${week.startDate}T00:00:00Z`), lte: new Date(`${week.endDate}T00:00:00Z`) } }, orderBy: { expenseDate: 'asc' } }),
        tx.hotelRefund.findMany({ where: { businessId, status: 'PROCESSED', processedAt: timestamps, booking: { propertyId: propId } }, include: { booking: { select: { bookingNumber: true } } }, orderBy: { processedAt: 'asc' } }),
        tx.hotelFolioCharge.findMany({ where: { businessId, createdAt: timestamps, voidedAt: null, folio: { propertyId: propId } } }),
      ]);
      return { systemName: 'HeyLane', generatedAt: generatedAt.toISOString(), property: { id: property.id, name: property.name, businessName: property.business.name, address: [property.addressLine1, property.city, property.state].filter(Boolean).join(', '), gstin: property.gstin }, ...buildHotelWeeklyReport({ bookings, payments, expenses, refunds, charges }, week) };
    });
  }

  async getFrontDeskRevenueAnalytics(businessId:string,propertyId?:string,startDate?:string,endDate?:string,roomTypeId?:string){
    const timeZone = await this.db.forTenant(businessId, async tx => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      const property = await tx.hotelProperty.findFirst({ where: { id: propId, businessId }, select: { timeZone: true } });
      return property?.timeZone || 'Asia/Kolkata';
    });
    const range=frontDeskRevenueDates(startDate,endDate,new Date(),timeZone);
    const data=await this.getRevenueAnalytics(businessId,propertyId,range.startDate,range.endDate,roomTypeId);
    if(!('period' in data))throw new BadRequestException('Choose a revenue date range.');
    const previousPeriodAvailable=data.period.previousStartDate>=range.earliestDate;
    return {...data,period:{...data.period,earliestDate:range.earliestDate,latestDate:range.latestDate,previousStartDate:previousPeriodAvailable?data.period.previousStartDate:null,previousEndDate:previousPeriodAvailable?data.period.previousEndDate:null},summary:{...data.summary,previousPeriodAvailable,previousRevenue:previousPeriodAvailable?data.summary.previousRevenue:null,revGrowthPct:previousPeriodAvailable?data.summary.revGrowthPct:null,adrGrowthPct:previousPeriodAvailable?data.summary.adrGrowthPct:null,revparGrowthPct:previousPeriodAvailable?data.summary.revparGrowthPct:null,occupancyGrowthPct:previousPeriodAvailable?data.summary.occupancyGrowthPct:null}};
  }

  async getRevenueAnalytics(businessId: string, propertyId?: string, startDate?: string, endDate?: string, roomTypeId?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      const now = new Date();
      const property = await tx.hotelProperty.findFirst({ where: { id: propId, businessId }, select: { timeZone: true } });
      const timeZone = property?.timeZone || 'Asia/Kolkata';
      const todayKey = hotelDateKey(now, timeZone);
      const todayWindow = hotelDayWindow(now, timeZone);
      const startOfToday = todayWindow.startOfToday;
      const startOfTomorrow = todayWindow.startOfTomorrow;
      const startOfWeek = todayWindow.startOfWeek;
      const monthFirstKey = `${todayKey.slice(0, 7)}-01`;
      const nextMonthFirstKey = new Date(Date.UTC(Number(todayKey.slice(0, 4)), Number(todayKey.slice(5, 7)), 1)).toISOString().slice(0, 10);
      const startOfMonth = hotelLocalMidnight(monthFirstKey, timeZone);
      const startOfNextMonth = hotelLocalMidnight(nextMonthFirstKey, timeZone);
      const previousMonthKey = shiftHotelDateKey(monthFirstKey, -1).slice(0, 7);
      const startOfPrevMonth = hotelLocalMidnight(`${previousMonthKey}-01`, timeZone);
      const endOfPrevMonth = startOfMonth;
      const startOfYear = hotelLocalMidnight(`${todayKey.slice(0, 4)}-01-01`, timeZone);

      const [bookings, folios, charges, payments, expenses, rooms, roomTypes] = await Promise.all([
        tx.hotelBooking.findMany({
          where: { propertyId: propId },
          include: { rooms: { include: { assignment: { include: { room: true } } } } },
          orderBy: { createdAt: 'desc' },
        }),
        tx.hotelFolio.findMany({
          where: { propertyId: propId },
          include: { charges: true, payments: true },
        }),
        tx.hotelFolioCharge.findMany({
          where: { folio: { propertyId: propId }, voidedAt: null },
          orderBy: { createdAt: 'desc' },
        }),
        tx.hotelFolioPayment.findMany({
          where: { folio: { propertyId: propId } },
          orderBy: { createdAt: 'desc' },
        }),
        tx.hotelPropertyExpense.findMany({
          where: { propertyId: propId },
          orderBy: { expenseDate: 'desc' },
        }),
        tx.hotelRoom.findMany({
          where: { propertyId: propId },
          include: { assignments: { where: { status: 'ACTIVE', booking: { status: 'CHECKED_IN' } } }, roomType: true },
        }),
        tx.hotelRoomType.findMany({
          where: { propertyId: propId },
        }),
      ]);

      if(startDate||endDate||roomTypeId){
        if(!startDate||!endDate)throw new BadRequestException('Choose both the start and end date.');
        return hotelRevenuePeriod({bookings,folios,charges,payments,expenses,rooms,roomTypes},startDate,endDate,roomTypeId,timeZone);
      }
      const totalRooms = rooms.length;
      const occupiedRooms = rooms.filter((r) => r.assignments && r.assignments.length > 0).length;
      const occupancyRate = totalRooms > 0 ? Number(((occupiedRooms / totalRooms) * 100).toFixed(1)) : 0;

      // Revenue timeframes
      const todayPayments = payments.filter((p) => p.createdAt >= startOfToday && p.createdAt < startOfTomorrow);
      const todayRevenue = todayPayments.reduce((s, p) => s + Number(p.amount || 0), 0);

      const yesterdayStart = hotelLocalMidnight(shiftHotelDateKey(todayKey, -1), timeZone);
      const yesterdayPayments = payments.filter((p) => p.createdAt >= yesterdayStart && p.createdAt < startOfToday);
      const yesterdayRevenue = yesterdayPayments.reduce((s, p) => s + Number(p.amount || 0), 0);

      const weekPayments = payments.filter((p) => p.createdAt >= startOfWeek);
      const weekRevenue = weekPayments.reduce((s, p) => s + Number(p.amount || 0), 0);

      const monthPayments = payments.filter((p) => p.createdAt >= startOfMonth && p.createdAt < startOfNextMonth);
      const monthRevenue = monthPayments.reduce((s, p) => s + Number(p.amount || 0), 0);

      const prevMonthPayments = payments.filter((p) => p.createdAt >= startOfPrevMonth && p.createdAt < endOfPrevMonth);
      const prevMonthRevenue = prevMonthPayments.reduce((s, p) => s + Number(p.amount || 0), 0);

      const yearPayments = payments.filter((p) => p.createdAt >= startOfYear);
      const yearRevenue = yearPayments.reduce((s, p) => s + Number(p.amount || 0), 0);

      // Total Room vs Other Revenue
      const roomCharges = charges.filter((c) => c.type === 'ACCOMMODATION');
      const otherCharges = charges.filter((c) => c.type !== 'ACCOMMODATION');
      const totalRoomRevenue = roomCharges.reduce((s, c) => s + Number(c.total || 0), 0);
      const totalOtherRevenue = otherCharges.reduce((s, c) => s + Number(c.total || 0), 0);
      const totalDiscounts = bookings.reduce((s, b) => s + Number(b.discountTotal || 0), 0);
      const totalExpenses = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);
      const monthExpenses = expenses.filter((e) => e.expenseDate.toISOString().slice(0, 7) === todayKey.slice(0, 7)).reduce((s, e) => s + Number(e.amount || 0), 0);

      // ADR & RevPAR
      const currentDayMetrics = hotelRevenuePeriod({ bookings, folios, charges, payments, expenses, rooms, roomTypes }, todayKey, todayKey, undefined, timeZone).summary;
      const adr = currentDayMetrics.adr;
      const revpar = currentDayMetrics.revpar;

      // Source-wise analysis
      const sourceMap: Record<string, { count: number; value: number; collected: number; cancelled: number }> = {};
      bookings.forEach((b) => {
        const src = b.channel || 'DIRECT';
        if (!sourceMap[src]) {
          sourceMap[src] = { count: 0, value: 0, collected: 0, cancelled: 0 };
        }
        sourceMap[src].count += 1;
        sourceMap[src].value += Number(b.grandTotal || b.roomTotal || 0);
        sourceMap[src].collected += Number(b.paidAmount || 0);
        if (b.status === 'CANCELLED') {
          sourceMap[src].cancelled += 1;
        }
      });

      const bookingSources = Object.keys(sourceMap).map((source) => {
        const entry = sourceMap[source]!;
        return {
          source,
          count: entry.count,
          totalValue: entry.value,
          collected: entry.collected,
          cancelled: entry.cancelled,
          sharePct: bookings.length > 0 ? Number(((entry.count / bookings.length) * 100).toFixed(1)) : 0,
          avgBookingValue: entry.count > 0 ? Math.round(entry.value / entry.count) : 0,
        };
      });

      // Room-type breakdown
      const roomTypeBreakdown = roomTypes.map((rt) => {
        const rtBookings = bookings.filter((b) => b.rooms?.some((br) => br.roomTypeId === rt.id));
        const rtRev = rtBookings.reduce((s, b) => s + Number(b.grandTotal || 0), 0);
        return {
          roomTypeId: rt.id,
          name: rt.name,
          baseOccupancy: rt.baseOccupancy,
          maxOccupancy: rt.maxOccupancy,
          totalRooms: rt.totalRooms,
          bookingsCount: rtBookings.length,
          revenue: rtRev,
          avgRate: rtBookings.length > 0 ? Math.round(rtRev / rtBookings.length) : 0,
        };
      });

      // Recent Revenue Transactions
      const recentTransactions = payments.slice(0, 50).map((p) => {
        const matchedFolio = folios.find((f) => f.id === p.folioId);
        const matchedBooking = matchedFolio ? bookings.find((b) => b.id === matchedFolio.bookingId) : null;
        const matchedRoom = matchedBooking?.rooms?.[0];
        const matchedRoomType = matchedRoom ? roomTypes.find((rt) => rt.id === matchedRoom.roomTypeId) : null;

        return {
          id: p.id,
          date: hotelDateKey(p.createdAt, timeZone),
          time: p.createdAt.toLocaleTimeString('en-IN', { timeZone, hour: '2-digit', minute: '2-digit' }),
          bookingNumber: matchedBooking?.bookingNumber || '—',
          guestName: matchedBooking?.guestName || '',
          guestPhone: matchedBooking?.guestPhone || '—',
          roomCategory: matchedRoomType?.name || '',
          roomNumber: matchedBooking?.rooms?.[0]?.assignment?.room?.number || '',
          amount: Number(p.amount),
          method: p.method,
          reference: p.reference || '',
          channel: matchedBooking?.channel || 'DIRECT',
          status: 'SUCCESS',
        };
      });

      // Keep cash collection and recognized charges separate in the daily trend.
      const dailyTrend = [];
      for (let i = 13; i >= 0; i--) {
        const date = shiftHotelDateKey(todayKey, -i);
        const dayStart = hotelLocalMidnight(date, timeZone);
        const dayEnd = hotelLocalMidnight(shiftHotelDateKey(date, 1), timeZone);
        const dayPayments = payments.filter((p) => p.createdAt >= dayStart && p.createdAt < dayEnd);
        const dayRev = dayPayments.reduce((s, p) => s + Number(p.amount || 0), 0);
        const dayCharges = charges.filter((c) => c.createdAt >= dayStart && c.createdAt < dayEnd);
        const dayRoomRev = dayCharges.filter((c) => c.type === 'ACCOMMODATION').reduce((s, c) => s + Number(c.total || 0), 0);
        const dayOtherRev = dayCharges.filter((c) => c.type !== 'ACCOMMODATION').reduce((s, c) => s + Number(c.total || 0), 0);
        const dayBookings = bookings.filter((b) => b.createdAt >= dayStart && b.createdAt < dayEnd).length;
        const labelDate = new Date(`${date}T12:00:00.000Z`);

        dailyTrend.push({
          date,
          dayLabel: labelDate.toLocaleDateString('en-IN', { timeZone, weekday: 'short', day: 'numeric', month: 'short' }),
          shortDay: labelDate.toLocaleDateString('en-IN', { timeZone, weekday: 'short' }),
          revenue: dayRev,
          collectedRevenue: dayRev,
          recognizedRevenue: dayRoomRev + dayOtherRev,
          roomRevenue: dayRoomRev,
          otherRevenue: dayOtherRev,
          bookingsCount: dayBookings,
        });
      }

      // 6-month monthly revenue trend
      const monthlyTrend = [];
      for (let i = 5; i >= 0; i--) {
        const monthFirst = new Date(Date.UTC(Number(todayKey.slice(0, 4)), Number(todayKey.slice(5, 7)) - 1 - i, 1));
        const monthKey = monthFirst.toISOString().slice(0, 7);
        const nextMonthFirst = new Date(Date.UTC(monthFirst.getUTCFullYear(), monthFirst.getUTCMonth() + 1, 1)).toISOString().slice(0, 10);
        const mStart = hotelLocalMidnight(`${monthKey}-01`, timeZone);
        const mEnd = hotelLocalMidnight(nextMonthFirst, timeZone);
        const mPayments = payments.filter((p) => p.createdAt >= mStart && p.createdAt < mEnd);
        const mRev = mPayments.reduce((s, p) => s + Number(p.amount || 0), 0);
        const mExpenses = expenses.filter((e) => e.expenseDate.toISOString().slice(0, 7) === monthKey).reduce((s, e) => s + Number(e.amount || 0), 0);

        monthlyTrend.push({
          month: monthKey,
          monthLabel: new Date(`${monthKey}-15T12:00:00.000Z`).toLocaleDateString('en-IN', { timeZone, month: 'short', year: 'numeric' }),
          shortMonth: new Date(`${monthKey}-15T12:00:00.000Z`).toLocaleDateString('en-IN', { timeZone, month: 'short' }),
          revenue: mRev,
          expenses: mExpenses,
          netProfit: mRev - mExpenses,
        });
      }

      // Period comparisons
      const prevMonthRev = prevMonthRevenue > 0 ? prevMonthRevenue : 0;
      const revGrowthPct = prevMonthRev > 0
        ? Number((((monthRevenue - prevMonthRev) / prevMonthRev) * 100).toFixed(1))
        : (monthRevenue > 0 ? 100 : 0);

      return {
        summary: {
          todayRevenue,
          yesterdayRevenue,
          weekRevenue,
          monthRevenue,
          prevMonthRevenue,
          yearRevenue,
          totalRoomRevenue,
          totalOtherRevenue,
          totalDiscounts,
          totalExpenses,
          monthExpenses,
          netOperatingResult: monthRevenue - monthExpenses,
          occupancyRate,
          adr,
          revpar,
          totalRooms,
          occupiedRooms,
          totalBookingsCount: bookings.length,
          revGrowthPct,
          adrGrowthPct: 0,
          revparGrowthPct: 0,
          occupancyGrowthPct: 0,
        },
        bookingSources,
        roomTypeBreakdown,
        recentTransactions,
        dailyTrend,
        monthlyTrend,
      };
    });
  }
}
