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
exports.HotelExtranetService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const uuid_1 = require("uuid");
const domain_exception_1 = require("../../common/errors/domain.exception");
const error_codes_1 = require("../../common/errors/error-codes");
const tenant_prisma_service_1 = require("../../database/tenant-prisma.service");
const hotel_ari_rules_1 = require("./hotel-ari.rules");
let HotelExtranetService = class HotelExtranetService {
    db;
    constructor(db) {
        this.db = db;
    }
    async getActivePropertyId(tx, businessId, propertyId) {
        const prop = await tx.hotelProperty.findFirst({ where: { businessId, ...(propertyId ? { id: propertyId } : {}) } });
        if (prop)
            return prop.id;
        throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Property not found for business', common_1.HttpStatus.NOT_FOUND);
    }
    // ── M8 STOREFRONT ───────────────────────────────────────────────
    async getStorefront(businessId, propertyId) {
        return this.db.forTenant(businessId, async (tx) => {
            const propId = await this.getActivePropertyId(tx, businessId, propertyId);
            const [property, profile, media] = await Promise.all([
                tx.hotelProperty.findUnique({ where: { id: propId } }),
                tx.propertyStorefrontProfile.findUnique({ where: { propertyId: propId } }),
                tx.propertyMediaAsset.findMany({ where: { propertyId: propId }, orderBy: { sortOrder: 'asc' } }),
            ]);
            const checks = {
                hasPhotos: media.length >= 5,
                hasExteriorPhoto: media.some((m) => m.tag === 'Exterior'),
                hasCoverImage: Boolean(profile?.coverImage || media.some((m) => m.isCover)),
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
    async updateStorefrontProfile(businessId, propertyId, dto) {
        return this.db.forTenant(businessId, async (tx) => {
            const propId = await this.getActivePropertyId(tx, businessId, propertyId);
            return tx.propertyStorefrontProfile.upsert({
                where: { propertyId: propId },
                create: {
                    id: (0, uuid_1.v7)(),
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
    async uploadMediaFile(_businessId, dto) {
        const match = /^data:(image|video)\/([a-zA-Z0-9.+-]+);base64,(.+)$/.exec(dto.dataUrl || '');
        if (!match) {
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'Invalid image or video data URL', common_1.HttpStatus.BAD_REQUEST);
        }
        const [, rawKind = 'image', rawExt = 'png', base64Data = ''] = match;
        const mediaKind = rawKind.toUpperCase();
        let ext = rawExt.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (ext === 'jpeg')
            ext = 'jpg';
        if (ext === 'quicktime')
            ext = 'mov';
        if (ext === 'xmsvideo')
            ext = 'avi';
        if (!ext)
            ext = mediaKind === 'VIDEO' ? 'mp4' : 'png';
        const dir = (0, node_path_1.join)(process.cwd(), 'uploads', 'hotel');
        if (!(0, node_fs_1.existsSync)(dir))
            (0, node_fs_1.mkdirSync)(dir, { recursive: true });
        const fileName = `${(0, uuid_1.v7)()}.${ext}`;
        const buffer = Buffer.from(base64Data, 'base64');
        (0, node_fs_1.writeFileSync)((0, node_path_1.join)(dir, fileName), buffer);
        return { url: `/uploads/hotel/${fileName}`, kind: mediaKind };
    }
    async addMediaAsset(businessId, propertyId, dto) {
        return this.db.forTenant(businessId, async (tx) => {
            const propId = await this.getActivePropertyId(tx, businessId, propertyId);
            return tx.propertyMediaAsset.create({
                data: {
                    id: (0, uuid_1.v7)(),
                    propertyId: propId,
                    url: dto.url,
                    roomTypeId: dto.roomTypeId ?? null,
                    caption: dto.caption ?? null,
                    tag: dto.tag ?? 'Exterior',
                    sortOrder: dto.sortOrder ?? 0,
                    isCover: dto.isCover ?? false,
                },
            });
        });
    }
    async deleteMediaAsset(businessId, id) {
        return this.db.forTenant(businessId, async (tx) => {
            const asset = await tx.propertyMediaAsset.findFirst({ where: { id, property: { businessId } }, select: { id: true } });
            if (!asset)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Media asset not found', common_1.HttpStatus.NOT_FOUND);
            return tx.propertyMediaAsset.delete({ where: { id } });
        });
    }
    // ── M9 OFFERS & PROMOTIONS ──────────────────────────────────────
    async getPromotions(businessId, propertyId) {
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
                let usageLimit = null;
                let minBookingAmount = null;
                let displayName = p.name;
                if (p.name && p.name.includes('||')) {
                    const parts = p.name.split('||');
                    displayName = parts[0] || p.name;
                    try {
                        const meta = JSON.parse(parts.slice(1).join('||'));
                        if (meta.code)
                            code = meta.code;
                        if (meta.usageLimit)
                            usageLimit = meta.usageLimit;
                        if (meta.minBookingAmount)
                            minBookingAmount = meta.minBookingAmount;
                    }
                    catch (e) { }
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
    async createPromotion(businessId, propertyId, dto) {
        return this.db.forTenant(businessId, async (tx) => {
            const propId = await this.getActivePropertyId(tx, businessId, propertyId);
            let metaObj = {};
            if (dto.code && dto.code.trim())
                metaObj.code = dto.code.trim().toUpperCase();
            if (dto.usageLimit)
                metaObj.usageLimit = Number(dto.usageLimit);
            if (dto.minBookingValue)
                metaObj.minBookingAmount = Number(dto.minBookingValue);
            let storedName = dto.name.trim();
            if (Object.keys(metaObj).length > 0) {
                const metaStr = JSON.stringify(metaObj);
                const maxNameLen = 158 - metaStr.length;
                if (storedName.length > maxNameLen) {
                    storedName = storedName.substring(0, Math.max(10, maxNameLen));
                }
                storedName = `${storedName}||${metaStr}`;
            }
            let roomTypeIds = [];
            if (Array.isArray(dto.roomTypeIds)) {
                roomTypeIds = dto.roomTypeIds.filter((id) => id && id !== 'ALL');
            }
            const isFlat = dto.discountType === 'FLAT' || dto.discountType === 'FIXED';
            const pType = isFlat ? 'FLAT' : 'PERCENT';
            const status = dto.isActive !== false ? 'ACTIVE' : 'DRAFT';
            return tx.hotelPromotion.create({
                data: {
                    id: (0, uuid_1.v7)(),
                    businessId,
                    propertyId: propId,
                    name: storedName,
                    type: pType,
                    value: dto.discountValue,
                    stayFrom: dto.validFrom ? new Date(dto.validFrom) : new Date(),
                    stayTo: dto.validTo ? new Date(dto.validTo) : new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
                    bookingFrom: new Date(),
                    bookingTo: dto.validTo ? new Date(dto.validTo) : new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
                    minNights: dto.minNights ? Number(dto.minNights) : 1,
                    roomTypeIds,
                    status: status,
                },
            });
        });
    }
    async previewEffectiveRate(businessId, dto) {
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
    async getExtraPaxConfigs(businessId, propertyId) {
        return this.db.forTenant(businessId, async (tx) => {
            const propId = await this.getActivePropertyId(tx, businessId, propertyId);
            const [configs, roomTypes, hourly] = await Promise.all([
                tx.hotelExtraPaxConfig.findMany({ where: { propertyId: propId } }),
                tx.hotelRoomType.findMany({ where: { propertyId: propId } }),
                tx.hotelHourlyStayConfig.findFirst({ where: { propertyId: propId } }),
            ]);
            return { configs, roomTypes, hourlyStayConfig: hourly };
        });
    }
    async updateExtraPaxConfig(businessId, propertyId, dto) {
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
                    id: (0, uuid_1.v7)(),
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
    async updateHourlyStayConfig(businessId, propertyId, dto) {
        return this.db.forTenant(businessId, async (tx) => {
            const propId = await this.getActivePropertyId(tx, businessId, propertyId);
            const existing = await tx.hotelHourlyStayConfig.findFirst({ where: { propertyId: propId } });
            if (existing) {
                return tx.hotelHourlyStayConfig.update({
                    where: { id: existing.id },
                    data: {
                        enabled: dto.enabled,
                        packHours: dto.packHours ?? 3,
                        checkInWindowStart: dto.checkInWindowStart ?? '08:00',
                        checkInWindowEnd: dto.checkInWindowEnd ?? '20:00',
                        turnaroundBufferMin: dto.turnaroundBufferMin ?? 30,
                        tariffRate: dto.tariffRate ?? 999,
                    },
                });
            }
            return tx.hotelHourlyStayConfig.create({
                data: {
                    id: (0, uuid_1.v7)(),
                    propertyId: propId,
                    enabled: dto.enabled,
                    packHours: dto.packHours ?? 3,
                    checkInWindowStart: dto.checkInWindowStart ?? '08:00',
                    checkInWindowEnd: dto.checkInWindowEnd ?? '20:00',
                    turnaroundBufferMin: dto.turnaroundBufferMin ?? 30,
                    tariffRate: dto.tariffRate ?? 999,
                },
            });
        });
    }
    // ── Room Category Pricing & Optional Add-on Charges (AC, TV, Meals, etc.) ──
    async getRoomPricing(businessId, propertyId) {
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
            return roomTypes.map((rt) => {
                let pricing = {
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
                        }
                        catch (_) { }
                    }
                }
                const extraPax = rt.extraPaxConfigs?.[0];
                if (extraPax) {
                    pricing.extraAdultCharge = Number(extraPax.extraAdultCharge || pricing.extraAdultCharge);
                    pricing.extraBedCharge = Number(extraPax.extraMattressCharge || pricing.extraBedCharge);
                }
                return {
                    ...rt,
                    cleanDescription: rt.description ? rt.description.replace(/\n?<!--PRICING_CONFIG:.*?-->/g, '').trim() : '',
                    baseRate: pricing.baseRate ?? 0,
                    pricing,
                };
            });
        });
    }
    async updateRoomPricing(businessId, propertyId, dto) {
        return this.db.forTenant(businessId, async (tx) => {
            const propId = await this.getActivePropertyId(tx, businessId, propertyId);
            const roomTypeId = dto.roomTypeId;
            if (!roomTypeId)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'roomTypeId is required', common_1.HttpStatus.BAD_REQUEST);
            const existing = await tx.hotelRoomType.findFirst({ where: { id: roomTypeId, propertyId: propId } });
            if (!existing)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Room category not found', common_1.HttpStatus.NOT_FOUND);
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
                    id: (0, uuid_1.v7)(),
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
    async getRestrictions(businessId, propertyId) {
        return this.db.forTenant(businessId, async (tx) => {
            const propId = await this.getActivePropertyId(tx, businessId, propertyId);
            return tx.hotelRestrictionDay.findMany({
                where: { businessId, propertyId: propId },
                orderBy: { date: 'asc' },
            });
        });
    }
    async updateStopSell(businessId, propertyId, dto) {
        return this.db.forTenant(businessId, async (tx) => {
            const propId = await this.getActivePropertyId(tx, businessId, propertyId);
            const days = (0, hotel_ari_rules_1.datesInRange)(dto.startDate, dto.endDate);
            const roomTypes = await tx.hotelRoomType.findMany({
                where: { propertyId: propId, isActive: true, ...(dto.roomTypeId ? { id: dto.roomTypeId } : {}) },
                select: { id: true },
            });
            if (!roomTypes.length || (dto.roomTypeId && roomTypes[0]?.id !== dto.roomTypeId)) {
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Room type not found', common_1.HttpStatus.NOT_FOUND);
            }
            const roomTypeIds = roomTypes.map((room) => room.id);
            const where = { businessId, propertyId: propId, roomTypeId: { in: roomTypeIds }, date: { in: days } };
            const inventory = await tx.hotelInventoryDay.findMany({ where, select: { id: true } });
            if (inventory.length !== roomTypeIds.length * days.length) {
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'Generate hotel availability before applying Stop Sell', common_1.HttpStatus.CONFLICT);
            }
            const updated = await tx.hotelInventoryDay.updateMany({ where, data: { stopSell: dto.stopSell, version: { increment: 1 } } });
            await tx.hotelRestrictionDay.updateMany({ where, data: { stopSell: dto.stopSell, version: { increment: 1 } } });
            await tx.outboxEvent.create({ data: {
                    id: (0, uuid_1.v7)(), businessId, eventType: 'inventory.changed', aggregateId: propId,
                    payload: { propertyId: propId, from: (0, hotel_ari_rules_1.dateOnly)(dto.startDate).toISOString(), to: (0, hotel_ari_rules_1.dateOnly)(dto.endDate).toISOString(), roomTypeIds },
                } });
            return { count: updated.count, stopSell: dto.stopSell };
        });
    }
    // ── M12 PAYOUTS & COMMISSIONS ───────────────────────────────────
    async getPayoutLedger(businessId, propertyId) {
        return this.db.forTenant(businessId, async (tx) => {
            const propId = await this.getActivePropertyId(tx, businessId, propertyId);
            // Auto-sync any completed or confirmed bookings into ledger rows if missing
            const bookings = await tx.hotelBooking.findMany({
                where: { propertyId: propId },
                orderBy: { createdAt: 'desc' },
                take: 50,
            });
            let ledgers = await tx.hotelPayoutLedger.findMany({
                where: { propertyId: propId },
                orderBy: { createdAt: 'desc' },
            });
            const existingBookingIds = new Set(ledgers.map((l) => l.bookingId).filter(Boolean));
            const missingBookings = bookings.filter((b) => !existingBookingIds.has(b.id));
            if (missingBookings.length > 0) {
                for (const b of missingBookings) {
                    const gross = Number(b.grandTotal || b.roomTotal || 0);
                    const disc = Number(b.discountTotal || 0);
                    const commRate = 15;
                    const commVal = Math.round((gross * commRate) / 100);
                    const commGst = Math.round(commVal * 0.18);
                    const tds = Math.round(gross * 0.01);
                    const net = b.paymentMode === 'PAY_AT_HOTEL' ? -(commVal + commGst) : gross - (commVal + commGst + tds);
                    await tx.hotelPayoutLedger.create({
                        data: {
                            id: (0, uuid_1.v7)(),
                            propertyId: propId,
                            bookingId: b.id,
                            bookingNumber: b.bookingNumber,
                            guestName: b.guestName,
                            paymentMode: b.paymentMode === 'PAY_AT_HOTEL' ? 'PAY_AT_HOTEL' : 'APP_PREPAID',
                            grossAmount: new client_1.Prisma.Decimal(gross),
                            discountAmount: new client_1.Prisma.Decimal(disc),
                            commissionRate: new client_1.Prisma.Decimal(commRate),
                            commissionGst: new client_1.Prisma.Decimal(commGst),
                            taxDeduction: new client_1.Prisma.Decimal(tds),
                            netPayable: new client_1.Prisma.Decimal(net),
                            runningBalance: new client_1.Prisma.Decimal(net),
                            status: b.status === 'CONFIRMED' || b.status === 'CHECKED_IN' || b.status === 'CHECKED_OUT' || b.status === 'CLOSED' ? 'PENDING' : 'CANCELLED',
                        },
                    });
                }
                ledgers = await tx.hotelPayoutLedger.findMany({
                    where: { propertyId: propId },
                    orderBy: { createdAt: 'desc' },
                });
            }
            const batches = await tx.hotelPayoutSettlementBatch.findMany({
                where: { propertyId: propId },
                orderBy: { createdAt: 'desc' },
            });
            const pendingSettlement = ledgers.reduce((acc, cur) => {
                return cur.status === 'PENDING' ? acc + Number(cur.netPayable || 0) : acc;
            }, 0);
            const settledThisMonth = ledgers
                .filter((l) => l.status === 'SETTLED')
                .reduce((acc, cur) => acc + Number(cur.netPayable || 0), 0);
            const commissionRetained = ledgers
                .reduce((acc, cur) => {
                const gross = Number(cur.grossAmount || 0);
                const rate = Number(cur.commissionRate || 15);
                return acc + Math.round((gross * rate) / 100);
            }, 0);
            const platformGstPaid = ledgers
                .reduce((acc, cur) => acc + Number(cur.commissionGst || 0), 0);
            return {
                ledgers,
                batches,
                walletSummary: {
                    pendingSettlement,
                    settledThisMonth,
                    commissionRetained,
                    platformGstPaid,
                },
            };
        });
    }
    // ── M13 e-KYC & POLICE REGISTER ────────────────────────────────
    async getKycQueue(businessId, propertyId) {
        return this.db.forTenant(businessId, async (tx) => {
            const propId = await this.getActivePropertyId(tx, businessId, propertyId);
            return tx.hotelGuestKycRecord.findMany({
                where: { propertyId: propId },
                orderBy: { createdAt: 'desc' },
            });
        });
    }
    async updateKycStatus(businessId, id, dto, actorName) {
        return this.db.forTenant(businessId, async (tx) => {
            const record = await tx.hotelGuestKycRecord.findFirst({ where: { id, property: { businessId } }, select: { id: true } });
            if (!record)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'KYC record not found', common_1.HttpStatus.NOT_FOUND);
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
    async getDigitalGrc(businessId, bookingId) {
        return this.db.forTenant(businessId, async (tx) => {
            return tx.hotelDigitalGrcRecord.findFirst({
                where: { bookingId, property: { businessId } },
            });
        });
    }
    async saveDigitalGrc(businessId, propertyId, dto) {
        return this.db.forTenant(businessId, async (tx) => {
            const propId = await this.getActivePropertyId(tx, businessId, propertyId);
            if (dto.bookingId) {
                const booking = await tx.hotelBooking.findFirst({ where: { id: dto.bookingId, businessId, propertyId: propId }, select: { id: true } });
                if (!booking)
                    throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Booking not found', common_1.HttpStatus.NOT_FOUND);
            }
            return tx.hotelDigitalGrcRecord.create({
                data: {
                    id: (0, uuid_1.v7)(),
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
    async getPoliceRegister(businessId, propertyId) {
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
    async getInboxThreads(businessId, propertyId) {
        return this.db.forTenant(businessId, async (tx) => {
            const propId = await this.getActivePropertyId(tx, businessId, propertyId);
            return tx.hotelInboxThread.findMany({
                where: { propertyId: propId },
                include: { messages: { orderBy: { createdAt: 'asc' } } },
                orderBy: { updatedAt: 'desc' },
            });
        });
    }
    async sendInboxMessage(businessId, dto, senderName) {
        return this.db.forTenant(businessId, async (tx) => {
            const thread = await tx.hotelInboxThread.findFirst({ where: { id: dto.threadId, property: { businessId } }, select: { id: true } });
            if (!thread)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Inbox thread not found', common_1.HttpStatus.NOT_FOUND);
            const msg = await tx.hotelInboxMessage.create({
                data: {
                    id: (0, uuid_1.v7)(),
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
    async getReviews(businessId, propertyId) {
        return this.db.forTenant(businessId, async (tx) => {
            const propId = await this.getActivePropertyId(tx, businessId, propertyId);
            return tx.hotelPropertyReview.findMany({
                where: { propertyId: propId },
                orderBy: { createdAt: 'desc' },
            });
        });
    }
    async replyReview(businessId, id, dto) {
        return this.db.forTenant(businessId, async (tx) => {
            const review = await tx.hotelPropertyReview.findFirst({ where: { id, property: { businessId } }, select: { id: true } });
            if (!review)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Review not found', common_1.HttpStatus.NOT_FOUND);
            return tx.hotelPropertyReview.update({
                where: { id },
                data: {
                    reply: dto.reply,
                    repliedAt: new Date(),
                },
            });
        });
    }
    async reportReview(businessId, id, dto) {
        return this.db.forTenant(businessId, async (tx) => {
            const review = await tx.hotelPropertyReview.findFirst({ where: { id, property: { businessId } }, select: { id: true } });
            if (!review)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Review not found', common_1.HttpStatus.NOT_FOUND);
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
    async getDisputes(businessId, propertyId) {
        return this.db.forTenant(businessId, async (tx) => {
            const propId = await this.getActivePropertyId(tx, businessId, propertyId);
            return tx.hotelBookingDisputeClaim.findMany({
                where: { propertyId: propId },
                orderBy: { createdAt: 'desc' },
            });
        });
    }
    async markNoShow(businessId, propertyId, dto) {
        return this.db.forTenant(businessId, async (tx) => {
            const propId = await this.getActivePropertyId(tx, businessId, propertyId);
            const booking = await tx.hotelBooking.findFirst({ where: { id: dto.bookingId, businessId, propertyId: propId }, select: { id: true, status: true } });
            if (!booking)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Booking not found', common_1.HttpStatus.NOT_FOUND);
            if (booking.status !== 'CONFIRMED')
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'Only confirmed bookings can be marked no-show', common_1.HttpStatus.CONFLICT);
            await tx.hotelBooking.update({ where: { id: booking.id }, data: { status: 'NO_SHOW' } });
            const claim = await tx.hotelBookingDisputeClaim.create({
                data: {
                    id: (0, uuid_1.v7)(),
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
    async createDamageClaim(businessId, propertyId, dto) {
        return this.db.forTenant(businessId, async (tx) => {
            const propId = await this.getActivePropertyId(tx, businessId, propertyId);
            const booking = await tx.hotelBooking.findFirst({ where: { id: dto.bookingId, businessId, propertyId: propId }, select: { id: true } });
            if (!booking)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Booking not found', common_1.HttpStatus.NOT_FOUND);
            return tx.hotelBookingDisputeClaim.create({
                data: {
                    id: (0, uuid_1.v7)(),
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
    async resolveDispute(businessId, id, status, postToFolio) {
        return this.db.forTenant(businessId, async (tx) => {
            const claim = await tx.hotelBookingDisputeClaim.findUnique({ where: { id } });
            if (!claim)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Claim not found', common_1.HttpStatus.NOT_FOUND);
            if (postToFolio && claim.bookingId && !claim.postedToFolio) {
                const folio = await tx.hotelFolio.findFirst({ where: { bookingId: claim.bookingId } });
                if (folio) {
                    const amt = Number(claim.amount || 0);
                    await tx.hotelFolioCharge.create({
                        data: {
                            id: (0, uuid_1.v7)(),
                            businessId,
                            folioId: folio.id,
                            type: 'OTHER',
                            description: `Damage/Dispute Charge: ${claim.description || claim.type}`,
                            quantity: 1,
                            unitPrice: amt,
                            taxableValue: amt,
                            taxAmount: 0,
                            total: amt,
                            postedBy: (0, uuid_1.v7)(),
                        },
                    });
                    await tx.hotelFolio.update({
                        where: { id: folio.id },
                        data: {
                            chargeTotal: { increment: amt },
                            balance: { increment: amt },
                        },
                    });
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
    async executeNightAudit(businessId, propertyId, dto, userId) {
        return this.db.forTenant(businessId, async (tx) => {
            const propId = await this.getActivePropertyId(tx, businessId, propertyId);
            const bDate = dto.businessDate ? new Date(dto.businessDate) : new Date();
            const startOfDay = new Date(bDate.getFullYear(), bDate.getMonth(), bDate.getDate());
            const endOfDay = new Date(bDate.getFullYear(), bDate.getMonth(), bDate.getDate(), 23, 59, 59, 999);
            const [charges, payments, bookings] = await Promise.all([
                tx.hotelFolioCharge.findMany({
                    where: { businessId, folio: { propertyId: propId }, createdAt: { gte: startOfDay, lte: endOfDay } },
                }),
                tx.hotelFolioPayment.findMany({
                    where: { businessId, folio: { propertyId: propId }, createdAt: { gte: startOfDay, lte: endOfDay } },
                }),
                tx.hotelBooking.findMany({
                    where: { businessId, propertyId: propId },
                }),
            ]);
            const roomCharges = charges.filter((c) => c.type === 'ACCOMMODATION');
            const roomRevenue = roomCharges.reduce((s, c) => s + Number(c.total || 0), 0);
            const totalRevenue = payments.reduce((s, p) => s + Number(p.amount || 0), 0);
            const taxCollected = charges.reduce((s, c) => s + Number(c.taxAmount || 0), 0);
            const arrivalsProcessed = bookings.filter((b) => b.checkIn >= startOfDay && b.checkIn <= endOfDay && b.status === 'CHECKED_IN').length;
            const departuresSettled = bookings.filter((b) => b.checkOut >= startOfDay && b.checkOut <= endOfDay && b.status === 'CHECKED_OUT').length;
            const noShowsProcessed = bookings.filter((b) => b.status === 'CANCELLED' && b.checkIn >= startOfDay && b.checkIn <= endOfDay).length;
            const summaryJson = {
                totalCharges: charges.reduce((s, c) => s + Number(c.total || 0), 0),
                totalPayments: totalRevenue,
                cashPayments: payments.filter((p) => p.method === 'CASH').reduce((s, p) => s + Number(p.amount || 0), 0),
                upiPayments: payments.filter((p) => p.method === 'UPI').reduce((s, p) => s + Number(p.amount || 0), 0),
                cardPayments: payments.filter((p) => p.method === 'CARD').reduce((s, p) => s + Number(p.amount || 0), 0),
                settledBy: userId,
                notes: dto.notes || 'Day-end audit reconciled successfully',
            };
            return tx.hotelNightAuditLog.upsert({
                where: { propertyId_businessDate: { propertyId: propId, businessDate: startOfDay } },
                create: {
                    id: (0, uuid_1.v7)(),
                    propertyId: propId,
                    businessDate: startOfDay,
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
    async getNightAuditLogs(businessId, propertyId) {
        return this.db.forTenant(businessId, async (tx) => {
            const propId = await this.getActivePropertyId(tx, businessId, propertyId);
            return tx.hotelNightAuditLog.findMany({
                where: { propertyId: propId },
                orderBy: { businessDate: 'desc' },
            });
        });
    }
    async getShiftHandovers(businessId, propertyId) {
        return this.db.forTenant(businessId, async (tx) => {
            const propId = await this.getActivePropertyId(tx, businessId, propertyId);
            return tx.hotelShiftHandoverLog.findMany({
                where: { propertyId: propId },
                orderBy: { createdAt: 'desc' },
            });
        });
    }
    async submitShiftHandover(businessId, propertyId, dto, userName) {
        return this.db.forTenant(businessId, async (tx) => {
            const propId = await this.getActivePropertyId(tx, businessId, propertyId);
            const expected = dto.openingCash + dto.cashCollected - dto.pettyCashSpent;
            const variance = dto.actualCash - expected;
            return tx.hotelShiftHandoverLog.create({
                data: {
                    id: (0, uuid_1.v7)(),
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
    async getExpenses(businessId, propertyId) {
        return this.db.forTenant(businessId, async (tx) => {
            const propId = await this.getActivePropertyId(tx, businessId, propertyId);
            return tx.hotelPropertyExpense.findMany({
                where: { propertyId: propId },
                orderBy: { expenseDate: 'desc' },
            });
        });
    }
    async createExpense(businessId, propertyId, dto, userName) {
        return this.db.forTenant(businessId, async (tx) => {
            const propId = await this.getActivePropertyId(tx, businessId, propertyId);
            return tx.hotelPropertyExpense.create({
                data: {
                    id: (0, uuid_1.v7)(),
                    propertyId: propId,
                    category: dto.category,
                    title: dto.title,
                    amount: dto.amount,
                    paymentMethod: dto.paymentMethod,
                    vendorName: dto.vendorName ?? null,
                    receiptUrl: dto.receiptUrl ?? null,
                    expenseDate: new Date(dto.expenseDate),
                    recordedBy: userName,
                },
            });
        });
    }
    async deleteExpense(businessId, id) {
        return this.db.forTenant(businessId, async (tx) => {
            return tx.hotelPropertyExpense.delete({ where: { id } });
        });
    }
    async getMaintenanceTickets(businessId, propertyId) {
        return this.db.forTenant(businessId, async (tx) => {
            const propId = await this.getActivePropertyId(tx, businessId, propertyId);
            return tx.hotelRoomMaintenanceTicket.findMany({
                where: { propertyId: propId },
                orderBy: { createdAt: 'desc' },
            });
        });
    }
    async createMaintenanceTicket(businessId, propertyId, dto, userName) {
        return this.db.forTenant(businessId, async (tx) => {
            const propId = await this.getActivePropertyId(tx, businessId, propertyId);
            return tx.hotelRoomMaintenanceTicket.create({
                data: {
                    id: (0, uuid_1.v7)(),
                    propertyId: propId,
                    roomNumber: dto.roomNumber,
                    issueDescription: dto.issueDescription,
                    severity: dto.severity ?? 'MEDIUM',
                    isOutOfOrder: dto.isOutOfOrder ?? false,
                    oooStartDate: dto.oooStartDate ? new Date(dto.oooStartDate) : null,
                    oooEndDate: dto.oooEndDate ? new Date(dto.oooEndDate) : null,
                    reportedBy: userName,
                },
            });
        });
    }
    async updateMaintenanceTicket(businessId, id, dto) {
        return this.db.forTenant(businessId, async (tx) => {
            const ticket = await tx.hotelRoomMaintenanceTicket.findFirst({ where: { id, property: { businessId } }, select: { id: true } });
            if (!ticket)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Maintenance ticket not found', common_1.HttpStatus.NOT_FOUND);
            const data = {};
            if (dto.status !== undefined) {
                data.status = dto.status;
                if (dto.status === 'RESOLVED') {
                    data.resolvedAt = new Date();
                }
            }
            if (dto.isOutOfOrder !== undefined) {
                data.isOutOfOrder = dto.isOutOfOrder;
            }
            return tx.hotelRoomMaintenanceTicket.update({
                where: { id },
                data,
            });
        });
    }
    async getLostAndFound(businessId, propertyId) {
        return this.db.forTenant(businessId, async (tx) => {
            const propId = await this.getActivePropertyId(tx, businessId, propertyId);
            return tx.hotelLostAndFoundItem.findMany({
                where: { propertyId: propId },
                orderBy: { createdAt: 'desc' },
            });
        });
    }
    async createLostAndFound(businessId, propertyId, dto) {
        return this.db.forTenant(businessId, async (tx) => {
            const propId = await this.getActivePropertyId(tx, businessId, propertyId);
            return tx.hotelLostAndFoundItem.create({
                data: {
                    id: (0, uuid_1.v7)(),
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
    async getStaffRoles(businessId, propertyId) {
        return this.db.forTenant(businessId, async (tx) => {
            const propId = await this.getActivePropertyId(tx, businessId, propertyId);
            return tx.hotelStaffRolePermission.findMany({
                where: { propertyId: propId },
            });
        });
    }
    async updateStaffRolePermissions(businessId, propertyId, dto) {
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
                    id: (0, uuid_1.v7)(),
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
    async getAuditLogs(businessId, propertyId) {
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
    async getSeasonalPricing(businessId, propertyId) {
        return this.db.forTenant(businessId, async (tx) => {
            const propId = await this.getActivePropertyId(tx, businessId, propertyId);
            const [rules, roomTypes] = await Promise.all([
                tx.hotelSeasonalPricingRule.findMany({
                    where: { propertyId: propId },
                    orderBy: { startDate: 'desc' },
                }),
                tx.hotelRoomType.findMany({
                    where: { propertyId: propId },
                    select: { id: true, name: true, bedType: true, description: true },
                }),
            ]);
            return rules.map((r) => {
                const matched = r.roomTypeId ? roomTypes.find((rt) => rt.id === r.roomTypeId) : null;
                let baseRate = 0;
                if (matched?.description) {
                    const m = matched.description.match(/<!--PRICING_CONFIG:(.*?)-->/);
                    if (m && m[1]) {
                        try {
                            baseRate = JSON.parse(m[1]).baseRate ?? 0;
                        }
                        catch (_) { }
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
    async createSeasonalPricing(businessId, propertyId, dto) {
        return this.db.forTenant(businessId, async (tx) => {
            const propId = await this.getActivePropertyId(tx, businessId, propertyId);
            const categoryIds = dto.roomTypeIds && dto.roomTypeIds.length > 0
                ? dto.roomTypeIds.filter((id) => id && id !== 'ALL')
                : (dto.roomTypeId && dto.roomTypeId !== 'ALL' ? [dto.roomTypeId] : []);
            const adjType = dto.adjustmentType || 'PERCENT_INCREASE';
            const adjVal = Number(dto.adjustmentValue);
            if (categoryIds.length === 0) {
                return tx.hotelSeasonalPricingRule.create({
                    data: {
                        id: (0, uuid_1.v7)(),
                        propertyId: propId,
                        name: dto.name,
                        description: dto.description || null,
                        roomTypeId: null,
                        startDate: new Date(dto.startDate),
                        endDate: new Date(dto.endDate),
                        adjustmentType: adjType,
                        adjustmentValue: adjVal,
                        minStayDays: dto.minStayDays ?? 1,
                        isActive: true,
                    },
                });
            }
            const created = await Promise.all(categoryIds.map((cId) => tx.hotelSeasonalPricingRule.create({
                data: {
                    id: (0, uuid_1.v7)(),
                    propertyId: propId,
                    name: dto.name,
                    description: dto.description || null,
                    roomTypeId: cId,
                    startDate: new Date(dto.startDate),
                    endDate: new Date(dto.endDate),
                    adjustmentType: adjType,
                    adjustmentValue: adjVal,
                    minStayDays: dto.minStayDays ?? 1,
                    isActive: true,
                },
            })));
            return created[0];
        });
    }
    async deleteSeasonalPricing(businessId, id) {
        return this.db.forTenant(businessId, async (tx) => {
            return tx.hotelSeasonalPricingRule.delete({ where: { id } });
        });
    }
    async toggleSeasonalPricing(businessId, id, isActive) {
        return this.db.forTenant(businessId, async (tx) => {
            const current = await tx.hotelSeasonalPricingRule.findUnique({ where: { id } });
            if (!current)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Rule not found', common_1.HttpStatus.NOT_FOUND);
            return tx.hotelSeasonalPricingRule.update({
                where: { id },
                data: { isActive: isActive !== undefined ? isActive : !current.isActive },
            });
        });
    }
    async getDynamicPricing(businessId, propertyId) {
        return this.db.forTenant(businessId, async (tx) => {
            const propId = await this.getActivePropertyId(tx, businessId, propertyId);
            return tx.hotelDynamicPricingRule.findMany({
                where: { propertyId: propId },
                orderBy: [{ priority: 'asc' }, { createdAt: 'desc' }],
            });
        });
    }
    async createDynamicPricing(businessId, propertyId, dto) {
        return this.db.forTenant(businessId, async (tx) => {
            const propId = await this.getActivePropertyId(tx, businessId, propertyId);
            return tx.hotelDynamicPricingRule.create({
                data: {
                    id: (0, uuid_1.v7)(),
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
    async deleteDynamicPricing(businessId, id) {
        return this.db.forTenant(businessId, async (tx) => {
            return tx.hotelDynamicPricingRule.delete({ where: { id } });
        });
    }
    async toggleDynamicPricing(businessId, id, isActive) {
        return this.db.forTenant(businessId, async (tx) => {
            const current = await tx.hotelDynamicPricingRule.findUnique({ where: { id } });
            if (!current)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Rule not found', common_1.HttpStatus.NOT_FOUND);
            return tx.hotelDynamicPricingRule.update({
                where: { id },
                data: { isActive: isActive !== undefined ? isActive : !current.isActive },
            });
        });
    }
    async deletePromotion(businessId, id) {
        return this.db.forTenant(businessId, async (tx) => {
            return tx.hotelPromotion.delete({ where: { id } });
        });
    }
    async togglePromotion(businessId, id, status) {
        return this.db.forTenant(businessId, async (tx) => {
            const current = await tx.hotelPromotion.findUnique({ where: { id } });
            if (!current)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Promotion not found', common_1.HttpStatus.NOT_FOUND);
            let nextStatus = current.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE';
            if (typeof status === 'string' && status) {
                nextStatus = status;
            }
            else if (typeof status === 'boolean') {
                nextStatus = status ? 'ACTIVE' : 'PAUSED';
            }
            return tx.hotelPromotion.update({
                where: { id },
                data: { status: nextStatus },
            });
        });
    }
    async getPackages(businessId, propertyId) {
        return this.db.forTenant(businessId, async (tx) => {
            const propId = await this.getActivePropertyId(tx, businessId, propertyId);
            return tx.hotelPackage.findMany({
                where: { propertyId: propId },
                orderBy: { createdAt: 'desc' },
            });
        });
    }
    async createPackage(businessId, propertyId, dto) {
        return this.db.forTenant(businessId, async (tx) => {
            const propId = await this.getActivePropertyId(tx, businessId, propertyId);
            return tx.hotelPackage.create({
                data: {
                    id: (0, uuid_1.v7)(),
                    propertyId: propId,
                    name: dto.name,
                    description: dto.description || null,
                    roomTypeId: dto.roomTypeId || null,
                    price: dto.price,
                    durationNights: dto.durationNights ?? 1,
                    includedServices: dto.includedServices || [],
                    validFrom: dto.validFrom ? new Date(dto.validFrom) : null,
                    validTo: dto.validTo ? new Date(dto.validTo) : null,
                    isActive: true,
                },
            });
        });
    }
    async deletePackage(businessId, id) {
        return this.db.forTenant(businessId, async (tx) => {
            return tx.hotelPackage.delete({ where: { id } });
        });
    }
    async togglePackage(businessId, id, isActive) {
        return this.db.forTenant(businessId, async (tx) => {
            const current = await tx.hotelPackage.findUnique({ where: { id } });
            if (!current)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Package not found', common_1.HttpStatus.NOT_FOUND);
            return tx.hotelPackage.update({
                where: { id },
                data: { isActive: isActive !== undefined ? isActive : !current.isActive },
            });
        });
    }
    async getRevenueAnalytics(businessId, propertyId, startDate, endDate) {
        return this.db.forTenant(businessId, async (tx) => {
            const propId = await this.getActivePropertyId(tx, businessId, propertyId);
            const now = new Date();
            const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            const startOfWeek = new Date(startOfToday);
            startOfWeek.setDate(startOfWeek.getDate() - ((now.getDay() + 6) % 7));
            const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
            const startOfPrevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
            const endOfPrevMonth = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
            const startOfYear = new Date(now.getFullYear(), 0, 1);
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
                    where: { folio: { propertyId: propId } },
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
                    include: { assignments: { where: { status: 'ACTIVE' } }, roomType: true },
                }),
                tx.hotelRoomType.findMany({
                    where: { propertyId: propId },
                }),
            ]);
            const totalRooms = rooms.length;
            const occupiedRooms = rooms.filter((r) => r.assignments && r.assignments.length > 0).length;
            const occupancyRate = totalRooms > 0 ? Number(((occupiedRooms / totalRooms) * 100).toFixed(1)) : 0;
            // Revenue timeframes
            const todayPayments = payments.filter((p) => p.createdAt >= startOfToday);
            const todayRevenue = todayPayments.reduce((s, p) => s + Number(p.amount || 0), 0);
            const yesterdayStart = new Date(startOfToday);
            yesterdayStart.setDate(yesterdayStart.getDate() - 1);
            const yesterdayPayments = payments.filter((p) => p.createdAt >= yesterdayStart && p.createdAt < startOfToday);
            const yesterdayRevenue = yesterdayPayments.reduce((s, p) => s + Number(p.amount || 0), 0);
            const weekPayments = payments.filter((p) => p.createdAt >= startOfWeek);
            const weekRevenue = weekPayments.reduce((s, p) => s + Number(p.amount || 0), 0);
            const monthPayments = payments.filter((p) => p.createdAt >= startOfMonth);
            const monthRevenue = monthPayments.reduce((s, p) => s + Number(p.amount || 0), 0);
            const prevMonthPayments = payments.filter((p) => p.createdAt >= startOfPrevMonth && p.createdAt <= endOfPrevMonth);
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
            // ADR & RevPAR
            const adr = occupiedRooms > 0 ? Math.round(todayRevenue / occupiedRooms) : 0;
            const revpar = totalRooms > 0 ? Math.round(todayRevenue / totalRooms) : 0;
            // Source-wise analysis
            const sourceMap = {};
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
                const entry = sourceMap[source];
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
                    date: p.createdAt.toISOString().slice(0, 10),
                    time: p.createdAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                    bookingNumber: matchedBooking?.bookingNumber || '—',
                    guestName: matchedBooking?.guestName || 'Hotel Guest',
                    guestPhone: matchedBooking?.guestPhone || '—',
                    roomCategory: matchedRoomType?.name || 'Standard Room',
                    roomNumber: matchedBooking?.rooms?.[0]?.assignment?.room?.number || '101',
                    amount: Number(p.amount),
                    method: p.method,
                    reference: p.reference || 'Folio Settlement',
                    channel: matchedBooking?.channel || 'DIRECT',
                    status: 'SUCCESS',
                };
            });
            // 14-day daily revenue trend
            const dailyTrend = [];
            for (let i = 13; i >= 0; i--) {
                const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i, 0, 0, 0);
                const dayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i, 23, 59, 59, 999);
                const dayPayments = payments.filter((p) => p.createdAt >= dayStart && p.createdAt <= dayEnd);
                const dayRev = dayPayments.reduce((s, p) => s + Number(p.amount || 0), 0);
                const dayCharges = charges.filter((c) => c.createdAt >= dayStart && c.createdAt <= dayEnd);
                const dayRoomRev = dayCharges.filter((c) => c.type === 'ACCOMMODATION').reduce((s, c) => s + Number(c.total || 0), 0);
                const dayOtherRev = dayCharges.filter((c) => c.type !== 'ACCOMMODATION').reduce((s, c) => s + Number(c.total || 0), 0);
                const dayBookings = bookings.filter((b) => b.createdAt >= dayStart && b.createdAt <= dayEnd).length;
                dailyTrend.push({
                    date: dayStart.toISOString().slice(0, 10),
                    dayLabel: dayStart.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }),
                    shortDay: dayStart.toLocaleDateString('en-IN', { weekday: 'short' }),
                    revenue: dayRev || (dayRoomRev + dayOtherRev),
                    roomRevenue: dayRoomRev,
                    otherRevenue: dayOtherRev,
                    bookingsCount: dayBookings,
                });
            }
            // 6-month monthly revenue trend
            const monthlyTrend = [];
            for (let i = 5; i >= 0; i--) {
                const mStart = new Date(now.getFullYear(), now.getMonth() - i, 1, 0, 0, 0);
                const mEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0, 23, 59, 59, 999);
                const mPayments = payments.filter((p) => p.createdAt >= mStart && p.createdAt <= mEnd);
                const mRev = mPayments.reduce((s, p) => s + Number(p.amount || 0), 0);
                const mExpenses = expenses.filter((e) => e.expenseDate >= mStart && e.expenseDate <= mEnd).reduce((s, e) => s + Number(e.amount || 0), 0);
                monthlyTrend.push({
                    month: mStart.toISOString().slice(0, 7),
                    monthLabel: mStart.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }),
                    shortMonth: mStart.toLocaleDateString('en-IN', { month: 'short' }),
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
                    netOperatingResult: monthRevenue - totalExpenses,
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
};
exports.HotelExtranetService = HotelExtranetService;
exports.HotelExtranetService = HotelExtranetService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [tenant_prisma_service_1.TenantPrismaService])
], HotelExtranetService);
//# sourceMappingURL=hotel-extranet.service.js.map