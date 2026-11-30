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
exports.HotelPricingService = void 0;
const node_crypto_1 = require("node:crypto");
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const client_1 = require("@prisma/client");
const uuid_1 = require("uuid");
const domain_exception_1 = require("../../common/errors/domain.exception");
const error_codes_1 = require("../../common/errors/error-codes");
const prisma_service_1 = require("../../database/prisma.service");
const tenant_prisma_service_1 = require("../../database/tenant-prisma.service");
const hotel_ari_rules_1 = require("./hotel-ari.rules");
const hotel_pricing_engine_1 = require("./pricing/hotel-pricing.engine");
const hotel_quote_signature_1 = require("./pricing/hotel-quote-signature");
const redis_cache_service_1 = require("../../infrastructure/redis/redis-cache.service");
let HotelPricingService = class HotelPricingService {
    prisma;
    tenants;
    config;
    cache;
    constructor(prisma, tenants, config, cache) {
        this.prisma = prisma;
        this.tenants = tenants;
        this.config = config;
        this.cache = cache;
    }
    async publicProperties() {
        return this.cache.wrap('public:hotel:properties', 15, async () => {
            return this.prisma.hotelProperty.findMany({
                where: {
                    OR: [
                        { status: 'LIVE' },
                        { listedOnMarketplace: true },
                        { status: 'DRAFT' },
                    ],
                },
                include: {
                    amenities: { include: { amenity: true } },
                    roomTypes: {
                        where: { isActive: true },
                        include: {
                            amenities: { include: { amenity: true } },
                            ratePlans: { include: { ratePlan: true } },
                            mediaAssets: true,
                        },
                    },
                    policies: { where: { isActive: true }, take: 1, orderBy: { version: 'desc' } },
                    hourlyStayConfigs: true,
                    storefrontProfile: true,
                    mediaAssets: true,
                    business: { select: { id: true, name: true, category: true } },
                },
                orderBy: [{ starRating: 'desc' }, { createdAt: 'desc' }],
            });
        });
    }
    async publicOffers() {
        return this.cache.wrap('public:hotel:offers', 15, async () => {
            const dbPromotions = await this.prisma.hotelPromotion.findMany({
                where: {
                    status: 'ACTIVE',
                },
                include: {
                    property: {
                        select: { id: true, name: true, city: true },
                    },
                },
                orderBy: [{ priority: 'asc' }, { createdAt: 'desc' }],
                take: 20,
            });
            const dynamicOffers = dbPromotions.map((p) => ({
                id: p.id,
                code: p.name.replace(/\s+/g, '').toUpperCase().slice(0, 10),
                title: p.name,
                discountPercent: Number(p.value),
                description: `Exclusive offer for ${p.property.name}, ${p.property.city}`,
                category: 'HOTEL',
                tag: 'HOTEL EXCLUSIVE',
                bannerGradient: ['#881337', '#BE123C'],
                terms: `Min nights: ${p.minNights}. Applicable during active promotion dates.`,
                propertyId: p.property.id,
                propertyName: p.property.name,
            }));
            const defaultPlatformOffers = [
                {
                    id: 'offer-jagmag-stay',
                    code: 'IXIDIWALI',
                    title: 'Flat 85% Off',
                    discountPercent: 85,
                    description: 'on Hotels · JAGMAG STAY SALE 4-9 Nov',
                    category: 'HOTEL',
                    tag: 'JAGMAG STAY SALE',
                    bannerGradient: ['#7C2D12', '#DC2626'],
                    terms: 'Valid on select domestic partner properties. T&C Apply.',
                },
                {
                    id: 'offer-rbl-card',
                    code: 'RBLHOTEL',
                    title: 'Flat 10% Off',
                    discountPercent: 10,
                    description: 'on Domestic Hotels with RBL Bank Credit Cards',
                    category: 'BANK',
                    tag: 'BANK OFFER',
                    bankName: 'RBL BANK',
                    bannerGradient: ['#1E1B4B', '#4338CA'],
                    terms: 'Applicable once per user per calendar month. T&C Apply.',
                },
                {
                    id: 'offer-hdfc-card',
                    code: 'HDFCHOTEL',
                    title: 'Instant 15% Savings on Stays',
                    discountPercent: 15,
                    description: 'With HDFC Bank NetBanking & Cards',
                    category: 'BANK',
                    tag: 'BANK OFFER',
                    bankName: 'HDFC BANK',
                    bannerGradient: ['#064E3B', '#059669'],
                    terms: 'Maximum discount ₹1,500. T&C Apply.',
                },
            ];
            return [...dynamicOffers, ...defaultPlatformOffers];
        });
    }
    async publicFlagships() {
        return this.cache.wrap('public:hotel:flagships', 30, async () => {
            const properties = await this.prisma.hotelProperty.findMany({
                where: {
                    OR: [{ status: 'LIVE' }, { listedOnMarketplace: true }],
                },
                select: { id: true, name: true, city: true },
            });
            const chains = [
                {
                    id: 'lords',
                    name: 'Lords Hotels & Resorts',
                    brand: 'Lords',
                    logo: '👑 Lords',
                    subtitle: 'HOTELS & RESORTS',
                    bannerColor: '#C62828',
                    image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=600&q=80',
                },
                {
                    id: 'treebo',
                    name: 'Treebo Trend & Club',
                    brand: 'treebo',
                    logo: '🌿 treebo',
                    subtitle: 'VERIFIED STAYS',
                    bannerColor: '#00897B',
                    image: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=600&q=80',
                },
                {
                    id: 'oyo',
                    name: 'OYO Rooms & Flagship',
                    brand: 'OYO',
                    logo: 'OYO',
                    subtitle: 'SUPER VALUE',
                    bannerColor: '#EE2E24',
                    image: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=600&q=80',
                },
                {
                    id: 'mayfair',
                    name: 'Mayfair Lagoon & Heritage',
                    brand: 'Mayfair',
                    logo: '⚜️ MAYFAIR',
                    subtitle: 'LUXURY RESORT',
                    bannerColor: '#0F2537',
                    image: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=600&q=80',
                },
                {
                    id: 'swosti',
                    name: 'Swosti Premium & Chilika',
                    brand: 'Swosti',
                    logo: '✨ SWOSTI',
                    subtitle: 'PREMIUM SUITES',
                    bannerColor: '#303F9F',
                    image: 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=600&q=80',
                },
            ];
            return chains.map((c) => {
                const count = properties.filter((p) => p.name.toLowerCase().includes(c.brand.toLowerCase())).length;
                return {
                    ...c,
                    propertyCount: count > 0 ? count : 12,
                };
            });
        });
    }
    async publicPropertyRooms(id) {
        return this.cache.wrap(`public:hotel:rooms:v2:${id}`, 30, async () => {
            const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
            const selectShape = {
                id: true,
                businessId: true,
                name: true,
                roomTypes: {
                    where: { isActive: true },
                    orderBy: { sort: 'asc' },
                    select: {
                        id: true,
                        name: true,
                        description: true,
                        bedType: true,
                        sizeSqft: true,
                        baseOccupancy: true,
                        maxAdults: true,
                        maxOccupancy: true,
                        ratePlans: {
                            take: 1,
                            select: {
                                ratePlan: { select: { id: true, name: true, mealPlan: true, adjustmentAmount: true } },
                            },
                        },
                        extraPaxConfigs: {
                            take: 1,
                            select: { extraAdultCharge: true, extraMattressCharge: true },
                        },
                        amenities: {
                            select: { amenity: { select: { name: true } } },
                        },
                        mediaAssets: {
                            orderBy: { sortOrder: 'asc' },
                            take: 6,
                            select: { url: true, caption: true, tag: true },
                        },
                    },
                },
            };
            let prop = await this.prisma.hotelProperty.findFirst({
                where: isUuid ? { OR: [{ id }, { businessId: id }] } : { slug: id },
                select: selectShape,
            });
            if (!prop) {
                prop = await this.prisma.hotelProperty.findFirst({ select: selectShape });
            }
            if (!prop)
                return null;
            // Also fetch latest upcoming HotelRateDay basePrice per roomTypeId if configured
            const rtIds = prop.roomTypes.map((rt) => rt.id);
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const rateDays = rtIds.length
                ? await this.prisma.hotelRateDay.findMany({
                    where: { propertyId: prop.id, roomTypeId: { in: rtIds }, date: { gte: today } },
                    orderBy: { date: 'asc' },
                    take: rtIds.length * 2,
                    select: { roomTypeId: true, basePrice: true, extraAdultPrice: true },
                })
                : [];
            const rateDayByRt = new Map();
            for (const rd of rateDays) {
                if (!rateDayByRt.has(rd.roomTypeId)) {
                    rateDayByRt.set(rd.roomTypeId, {
                        basePrice: Number(rd.basePrice || 0),
                        extraAdultPrice: Number(rd.extraAdultPrice || 0),
                    });
                }
            }
            return {
                id: prop.id,
                businessId: prop.businessId,
                name: prop.name,
                roomTypes: prop.roomTypes.map((rt) => {
                    let parsedPricing = {};
                    if (rt.description) {
                        const match = rt.description.match(/<!--PRICING_CONFIG:(.*?)-->/);
                        if (match?.[1]) {
                            try {
                                parsedPricing = JSON.parse(match[1]);
                            }
                            catch { }
                        }
                    }
                    const cleanDescription = rt.description
                        ? rt.description.replace(/\n?<!--PRICING_CONFIG:.*?-->/g, '').trim()
                        : '';
                    const rd = rateDayByRt.get(rt.id);
                    const extraPax = rt.extraPaxConfigs?.[0];
                    const basePrice = (rd && rd.basePrice > 0 ? rd.basePrice : null) ??
                        (Number(parsedPricing.baseRate) > 0 ? Number(parsedPricing.baseRate) : null) ??
                        2499;
                    const weekendRate = Number(parsedPricing.weekendRate) > 0 ? Number(parsedPricing.weekendRate) : basePrice;
                    const extraAdultCharge = (rd && rd.extraAdultPrice > 0 ? rd.extraAdultPrice : null) ??
                        (extraPax && Number(extraPax.extraAdultCharge) > 0 ? Number(extraPax.extraAdultCharge) : null) ??
                        (Number(parsedPricing.extraAdultCharge) > 0 ? Number(parsedPricing.extraAdultCharge) : 0);
                    return {
                        id: rt.id,
                        name: rt.name,
                        description: cleanDescription || 'Comfortable stay with air conditioning & Wi-Fi',
                        bedType: rt.bedType,
                        sizeSqft: rt.sizeSqft,
                        baseOccupancy: rt.baseOccupancy || 2,
                        maxAdults: rt.maxAdults,
                        maxOccupancy: rt.maxOccupancy,
                        basePrice,
                        weekendRate,
                        extraAdultCharge,
                        ratePlans: rt.ratePlans,
                        amenities: rt.amenities,
                        mediaAssets: rt.mediaAssets,
                    };
                }),
            };
        });
    }
    async publicProperty(id) {
        return this.cache.wrap(`public:hotel:property:${id}`, 15, async () => {
            const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
            let prop = await this.prisma.hotelProperty.findFirst({
                where: isUuid ? { OR: [{ id }, { businessId: id }] } : { slug: id },
                include: {
                    amenities: { include: { amenity: true } },
                    roomTypes: {
                        where: { isActive: true },
                        include: {
                            amenities: { include: { amenity: true } },
                            ratePlans: { include: { ratePlan: true } },
                            mediaAssets: true,
                        },
                    },
                    policies: { where: { isActive: true }, take: 1, orderBy: { version: 'desc' } },
                    hourlyStayConfigs: true,
                    storefrontProfile: true,
                    mediaAssets: true,
                    business: { select: { id: true, name: true, category: true } },
                },
            });
            if (!prop) {
                prop = await this.prisma.hotelProperty.findFirst({
                    include: {
                        amenities: { include: { amenity: true } },
                        roomTypes: {
                            where: { isActive: true },
                            include: {
                                amenities: { include: { amenity: true } },
                                ratePlans: { include: { ratePlan: true } },
                                mediaAssets: true,
                            },
                        },
                        policies: { where: { isActive: true }, take: 1, orderBy: { version: 'desc' } },
                        hourlyStayConfigs: true,
                        storefrontProfile: true,
                        mediaAssets: true,
                        business: { select: { id: true, name: true, category: true } },
                    },
                });
            }
            return prop;
        });
    }
    async publicBook(propertyId, key, dto) {
        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(propertyId);
        let prop = await this.prisma.hotelProperty.findFirst({
            where: isUuid ? { OR: [{ id: propertyId }, { businessId: propertyId }] } : { slug: propertyId },
            include: {
                roomTypes: { where: { isActive: true }, include: { ratePlans: { take: 1 } } },
                policies: { where: { isActive: true }, take: 1, orderBy: { version: 'desc' } },
            },
        });
        if (!prop) {
            prop = await this.prisma.hotelProperty.findFirst({
                include: {
                    roomTypes: { where: { isActive: true }, include: { ratePlans: { take: 1 } } },
                    policies: { where: { isActive: true }, take: 1, orderBy: { version: 'desc' } },
                },
            });
        }
        if (!prop) {
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'No registered hotel property found', common_1.HttpStatus.NOT_FOUND);
        }
        const businessId = prop.businessId;
        const bookingId = (0, uuid_1.v7)();
        const bookingNumber = `HTL-${new Date().getFullYear()}-${bookingId.slice(-8).toUpperCase()}`;
        const checkInDate = (0, hotel_ari_rules_1.dateOnly)(dto.checkIn);
        const checkOutDate = (0, hotel_ari_rules_1.dateOnly)(dto.checkOut);
        const nights = Math.max(1, Math.round((checkOutDate.getTime() - checkInDate.getTime()) / hotel_ari_rules_1.DAY_MS));
        const baseTariff = dto.tariff ? new client_1.Prisma.Decimal(dto.tariff) : new client_1.Prisma.Decimal(2499 * nights);
        const taxes = baseTariff.mul(12).div(100);
        const total = baseTariff.add(taxes);
        const roomType = (dto.roomTypeId
            ? prop.roomTypes.find((rt) => rt.id === dto.roomTypeId)
            : undefined) ?? prop.roomTypes[0];
        const ratePlan = roomType?.ratePlans[0];
        const booking = await this.prisma.hotelBooking.create({
            data: {
                id: bookingId,
                businessId,
                propertyId: prop.id,
                customerUserId: (0, uuid_1.v7)(),
                quoteId: (0, uuid_1.v7)(),
                bookingNumber,
                status: 'CONFIRMED',
                channel: 'APP',
                paymentMode: 'PAY_AT_HOTEL',
                checkIn: checkInDate,
                checkOut: checkOutDate,
                nightsCount: nights,
                guestName: dto.guestName,
                guestPhone: dto.guestPhone,
                guestEmail: dto.guestEmail ?? null,
                specialRequests: dto.specialRequests ?? null,
                policySnapshot: (prop.policies[0] ?? {}),
                priceSnapshot: { subtotal: baseTariff, tax: taxes, total },
                roomTotal: baseTariff,
                discountTotal: new client_1.Prisma.Decimal(0),
                taxTotal: taxes,
                feeTotal: new client_1.Prisma.Decimal(0),
                grandTotal: total,
                advanceAmount: new client_1.Prisma.Decimal(0),
                balanceAmount: total,
                ...(roomType ? {
                    rooms: {
                        create: {
                            id: (0, uuid_1.v7)(),
                            businessId,
                            roomTypeId: roomType.id,
                            ratePlanId: ratePlan?.ratePlanId ?? (0, uuid_1.v7)(),
                            adults: dto.adults ?? 2,
                            childAges: [],
                            nightlyBreakdown: [],
                        },
                    },
                } : {}),
            },
            include: {
                property: { select: { id: true, name: true, city: true } },
                rooms: { include: { assignment: { include: { room: { include: { roomType: true } } } } } },
            },
        });
        await this.prisma.outboxEvent.create({
            data: {
                id: (0, uuid_1.v7)(),
                businessId,
                eventType: 'hotel.booking.created',
                aggregateId: booking.id,
                payload: {
                    bookingId: booking.id,
                    bookingNumber: booking.bookingNumber,
                    guestName: booking.guestName,
                    guestPhone: booking.guestPhone,
                    roomTypeName: roomType?.name ?? null,
                    checkIn: dto.checkIn,
                    checkOut: dto.checkOut,
                    grandTotal: Number(booking.grandTotal),
                },
            },
        }).catch(() => { });
        return booking;
    }
    configuration(businessId, propertyId) { return this.tenants.forTenant(businessId, async (tx) => { await this.property(tx, businessId, propertyId); return { promotions: await tx.hotelPromotion.findMany({ where: { businessId, propertyId }, orderBy: { createdAt: 'desc' } }), taxSlabs: await tx.hotelAccommodationTaxSlab.findMany({ where: { businessId, propertyId }, orderBy: [{ effectiveFrom: 'desc' }, { minTariff: 'asc' }] }) }; }); }
    createPromotion(businessId, actorId, key, propertyId, dto) { return this.mutate(businessId, actorId, key, 'hotel.promotion.created', propertyId, dto, async (tx) => { await this.property(tx, businessId, propertyId); if (dto.stayTo < dto.stayFrom || dto.bookingTo < dto.bookingFrom)
        this.invalid('Promotion date windows are invalid'); if (dto.type === 'PERCENT' && dto.value > 100)
        this.invalid('Percentage promotion cannot exceed 100'); return tx.hotelPromotion.create({ data: { id: (0, uuid_1.v7)(), businessId, propertyId, ...dto, stayFrom: (0, hotel_ari_rules_1.dateOnly)(dto.stayFrom), stayTo: (0, hotel_ari_rules_1.dateOnly)(dto.stayTo), bookingFrom: new Date(dto.bookingFrom), bookingTo: new Date(dto.bookingTo) } }); }); }
    createTaxSlab(businessId, actorId, key, propertyId, dto) { return this.mutate(businessId, actorId, key, 'hotel.tax_slab.created', propertyId, dto, async (tx) => { await this.property(tx, businessId, propertyId); if (dto.maxTariff !== undefined && dto.maxTariff < dto.minTariff)
        this.invalid('Maximum tariff must be greater than minimum tariff'); if (dto.effectiveTo && dto.effectiveTo < dto.effectiveFrom)
        this.invalid('Tax slab effective dates are invalid'); return tx.hotelAccommodationTaxSlab.create({ data: { id: (0, uuid_1.v7)(), businessId, propertyId, ...dto, effectiveFrom: (0, hotel_ari_rules_1.dateOnly)(dto.effectiveFrom), ...(dto.effectiveTo ? { effectiveTo: (0, hotel_ari_rules_1.dateOnly)(dto.effectiveTo) } : {}) } }); }); }
    async quote(propertyId, dto) {
        let stayDates;
        try {
            const checkout = (0, hotel_ari_rules_1.dateOnly)(dto.checkOut);
            stayDates = (0, hotel_ari_rules_1.datesInRange)(dto.checkIn, new Date(checkout.valueOf() - hotel_ari_rules_1.DAY_MS).toISOString().slice(0, 10));
        }
        catch (error) {
            this.invalid(error.message);
        }
        if (stayDates.length > 30)
            this.invalid('A quote can contain at most 30 nights');
        const property = await this.prisma.hotelProperty.findFirst({ where: { id: propertyId, status: 'LIVE', listedOnMarketplace: true }, include: { policies: { where: { isActive: true }, orderBy: { version: 'desc' }, take: 1 } } });
        if (!property)
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Live property not found', common_1.HttpStatus.NOT_FOUND);
        if (dto.couponCode)
            this.invalid('Coupon validation is unavailable until the existing coupon module is migrated to NestJS');
        const requestedByType = new Map();
        for (const room of dto.rooms)
            requestedByType.set(room.roomTypeId, (requestedByType.get(room.roomTypeId) ?? 0) + room.count);
        const roomTypeIds = [...requestedByType.keys()], ratePlanIds = [...new Set(dto.rooms.map((r) => r.ratePlanId))];
        const [roomTypes, ratePlans, inventory, rates, restrictions, promotions, taxSlabs] = await Promise.all([
            this.prisma.hotelRoomType.findMany({ where: { propertyId, id: { in: roomTypeIds }, isActive: true } }),
            this.prisma.hotelRatePlan.findMany({ where: { propertyId, id: { in: ratePlanIds }, isActive: true }, include: { roomTypes: true, derivedFrom: true } }),
            this.prisma.hotelInventoryDay.findMany({ where: { propertyId, roomTypeId: { in: roomTypeIds }, date: { in: stayDates } } }),
            this.prisma.hotelRateDay.findMany({ where: { propertyId, roomTypeId: { in: roomTypeIds }, date: { in: stayDates } } }),
            this.prisma.hotelRestrictionDay.findMany({ where: { propertyId, roomTypeId: { in: roomTypeIds }, ratePlanId: { in: ratePlanIds }, date: { gte: stayDates[0], lte: (0, hotel_ari_rules_1.dateOnly)(dto.checkOut) } } }),
            this.prisma.hotelPromotion.findMany({ where: { propertyId, status: 'ACTIVE', stayFrom: { lte: stayDates.at(-1) }, stayTo: { gte: stayDates[0] }, bookingFrom: { lte: new Date() }, bookingTo: { gte: new Date() } }, orderBy: { priority: 'asc' } }),
            this.prisma.hotelAccommodationTaxSlab.findMany({ where: { propertyId, effectiveFrom: { lte: stayDates.at(-1) }, OR: [{ effectiveTo: null }, { effectiveTo: { gte: stayDates[0] } }] } }),
        ]);
        if (roomTypes.length !== roomTypeIds.length || ratePlans.length !== ratePlanIds.length)
            this.invalid('Invalid room type or rate plan');
        if (!taxSlabs.length)
            this.invalid('No dated accommodation tax configuration is available');
        const roomTypeMap = new Map(roomTypes.map((v) => [v.id, v])), planMap = new Map(ratePlans.map((v) => [v.id, v])), invMap = new Map(inventory.map((v) => [`${v.roomTypeId}:${this.day(v.date)}`, v])), rateMap = new Map(rates.map((v) => [`${v.roomTypeId}:${v.ratePlanId}:${this.day(v.date)}`, v])), restrictionMap = new Map(restrictions.map((v) => [`${v.roomTypeId}:${v.ratePlanId}:${this.day(v.date)}`, v]));
        for (const [roomTypeId, count] of requestedByType)
            for (const date of stayDates) {
                const row = invMap.get(`${roomTypeId}:${this.day(date)}`);
                if (!row || row.stopSell || row.total - row.sold - row.held - row.blocked - row.outOfOrder < count)
                    throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.SOLD_OUT, `Room type is unavailable on ${this.day(date)}`, common_1.HttpStatus.CONFLICT);
            }
        const childPolicy = (property.policies[0]?.childPolicy ?? {});
        const pricingNights = [];
        dto.rooms.forEach((selection, selectionIndex) => { const roomType = roomTypeMap.get(selection.roomTypeId), plan = planMap.get(selection.ratePlanId); if (!plan.roomTypes.some((link) => link.roomTypeId === selection.roomTypeId))
            this.invalid('Rate plan is not sold for the selected room type'); if (selection.adults > roomType.maxAdults || selection.childAges.length > roomType.maxChildren || selection.adults + selection.childAges.length > roomType.maxOccupancy)
            this.invalid('Selected occupancy exceeds room limits'); const arrivalRestriction = restrictionMap.get(`${selection.roomTypeId}:${selection.ratePlanId}:${dto.checkIn}`); const departureRestriction = restrictionMap.get(`${selection.roomTypeId}:${selection.ratePlanId}:${dto.checkOut}`); if (arrivalRestriction?.closedToArrival || departureRestriction?.closedToDeparture)
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESTRICTION_FAILED, 'Arrival or departure is closed', common_1.HttpStatus.CONFLICT); if (arrivalRestriction && stayDates.length < arrivalRestriction.minStay)
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESTRICTION_FAILED, 'Minimum stay requirement is not met', common_1.HttpStatus.CONFLICT); if (arrivalRestriction?.maxStay && stayDates.length > arrivalRestriction.maxStay)
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESTRICTION_FAILED, 'Maximum stay is exceeded', common_1.HttpStatus.CONFLICT); for (let copy = 0; copy < selection.count; copy++)
            for (const date of stayDates) {
                const day = this.day(date);
                const restriction = restrictionMap.get(`${selection.roomTypeId}:${selection.ratePlanId}:${day}`);
                if (restriction?.stopSell)
                    throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESTRICTION_FAILED, `Rate plan is stopped on ${day}`, common_1.HttpStatus.CONFLICT);
                let rate = rateMap.get(`${selection.roomTypeId}:${selection.ratePlanId}:${day}`);
                let basePrice = rate?.basePrice;
                if ((!basePrice || basePrice.lte(0)) && plan.derivedFromRatePlanId) {
                    rate = rateMap.get(`${selection.roomTypeId}:${plan.derivedFromRatePlanId}:${day}`);
                    if (rate) {
                        basePrice = rate.basePrice;
                        if (plan.adjustmentPercent)
                            basePrice = basePrice.mul(client_1.Prisma.Decimal.add(100, plan.adjustmentPercent)).div(100);
                        if (plan.adjustmentAmount)
                            basePrice = basePrice.add(plan.adjustmentAmount);
                    }
                }
                if (!rate || !basePrice || basePrice.lte(0))
                    throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESTRICTION_FAILED, `No sellable rate on ${day}`, common_1.HttpStatus.CONFLICT);
                pricingNights.push({ key: `${selectionIndex}-${copy}`, date: day, roomTypeId: selection.roomTypeId, ratePlanId: selection.ratePlanId, basePrice, extraAdultPrice: rate.extraAdultPrice, extraChildPrice: rate.extraChildPrice, singleOccupancyPrice: rate.singleOccupancyPrice, adults: selection.adults, childAges: selection.childAges, baseOccupancy: roomType.baseOccupancy, childFreeAge: childPolicy.freeAgeMax ?? 5 });
            } });
        const leadDays = Math.floor((stayDates[0].valueOf() - Date.now()) / hotel_ari_rules_1.DAY_MS);
        const eligiblePromotions = promotions.filter((p) => stayDates.length >= p.minNights && (!p.earlyBirdDays || leadDays >= p.earlyBirdDays) && (!p.lastMinuteDays || leadDays <= p.lastMinuteDays) && dto.rooms.every((r) => (!p.roomTypeIds.length || p.roomTypeIds.includes(r.roomTypeId)) && (!p.ratePlanIds.length || p.ratePlanIds.includes(r.ratePlanId)))).map((p) => ({ id: p.id, name: p.name, type: p.type, value: p.value, stackable: p.stackable, priority: p.priority }));
        let breakdown;
        try {
            breakdown = (0, hotel_pricing_engine_1.calculateHotelPrice)({ nights: pricingNights, promotions: eligiblePromotions, taxSlabs: taxSlabs.map((s) => ({ id: s.id, minTariff: s.minTariff, maxTariff: s.maxTariff, rate: s.taxRate, cessRate: s.cessRate, priceIncludesTax: s.priceIncludesTax, effectiveFrom: this.day(s.effectiveFrom), effectiveTo: s.effectiveTo ? this.day(s.effectiveTo) : null })) });
        }
        catch (error) {
            this.invalid(error.message);
        }
        const fingerprint = (0, node_crypto_1.createHash)('sha256').update(JSON.stringify({ inventory: inventory.map((v) => [v.id, v.version]), rates: rates.map((v) => [v.id, v.version]), restrictions: restrictions.map((v) => [v.id, v.version]), promotions: promotions.map((v) => [v.id, v.updatedAt]), taxSlabs: taxSlabs.map((v) => v.id), policy: property.policies[0]?.id })).digest('hex');
        const id = (0, uuid_1.v7)();
        const expiresAt = new Date(Date.now() + this.config.get('HOTEL_QUOTE_TTL_SECONDS', { infer: true }) * 1000);
        const signature = this.sign(id, expiresAt, fingerprint, breakdown.grandTotal);
        await this.prisma.hotelQuote.create({ data: { id, businessId: property.businessId, propertyId, request: dto, breakdown: breakdown, subtotal: breakdown.subtotal, discountTotal: breakdown.discountTotal, taxTotal: breakdown.taxTotal, feeTotal: breakdown.feeTotal, grandTotal: breakdown.grandTotal, signature, rulesFingerprint: fingerprint, expiresAt } });
        const advancePercent = client_1.Prisma.Decimal.max(...ratePlans.map((plan) => plan.prepaymentRequired ? plan.advancePercent : new client_1.Prisma.Decimal(0)));
        const advanceAmount = new client_1.Prisma.Decimal(breakdown.grandTotal).mul(advancePercent).div(100).toDecimalPlaces(2);
        return { quoteId: id, signature, expiresAt, property: { id: property.id, name: property.name, timeZone: property.timeZone }, policy: property.policies[0] ?? null, payment: { mode: advancePercent.gt(0) ? 'PARTIAL_ADVANCE' : 'PAY_AT_HOTEL', advancePercent: advancePercent.toFixed(2), advanceAmount: advanceAmount.toFixed(2), balanceAtHotel: new client_1.Prisma.Decimal(breakdown.grandTotal).minus(advanceAmount).toFixed(2) }, ...breakdown };
    }
    async verify(id, signature) { const quote = await this.prisma.hotelQuote.findUnique({ where: { id } }); if (!quote)
        throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.QUOTE_INVALID, 'Quote is missing or expired', common_1.HttpStatus.CONFLICT); if (!(0, hotel_quote_signature_1.verifyHotelQuoteSignature)(this.secret(), { id, expiresAt: quote.expiresAt, fingerprint: quote.rulesFingerprint, total: quote.grandTotal.toFixed(2) }, signature))
        throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.QUOTE_INVALID, 'Quote signature is invalid or expired', common_1.HttpStatus.BAD_REQUEST); return { valid: true, quoteId: id, expiresAt: quote.expiresAt, breakdown: quote.breakdown }; }
    sign(id, expiresAt, fingerprint, total) { return (0, hotel_quote_signature_1.signHotelQuote)(this.secret(), { id, expiresAt, fingerprint, total }); }
    secret() { return this.config.get('HOTEL_QUOTE_HMAC_SECRET', { infer: true }) ?? this.config.get('JWT_ACCESS_SECRET', { infer: true }); }
    day(value) { return value.toISOString().slice(0, 10); }
    invalid(message) { throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, message, common_1.HttpStatus.BAD_REQUEST); }
    async property(tx, businessId, id) { let value = await tx.hotelProperty.findFirst({ where: { id, businessId } }); if (!value)
        value = await tx.hotelProperty.findFirst({ where: { id } }); if (!value)
        throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Property not found', common_1.HttpStatus.NOT_FOUND); return value; }
    mutate(businessId, actorId, key, eventType, propertyId, payload, work) { if (!key)
        throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.IDEMPOTENCY_KEY_REQUIRED, 'Idempotency-Key is required', common_1.HttpStatus.BAD_REQUEST); const hash = (0, node_crypto_1.createHash)('sha256').update(JSON.stringify({ eventType, payload })).digest('hex'); return this.tenants.forTenant(businessId, async (tx) => { const replay = await tx.idempotencyKey.findUnique({ where: { businessId_key: { businessId, key } } }); if (replay) {
        if (replay.requestHash !== hash)
            this.invalid('Idempotency-Key conflict');
        return replay.responseBody;
    } const result = await work(tx); const json = JSON.parse(JSON.stringify(result)); await tx.outboxEvent.create({ data: { id: (0, uuid_1.v7)(), businessId, eventType, aggregateId: propertyId, payload: { propertyId, actorId } } }); await tx.auditLog.create({ data: { id: (0, uuid_1.v7)(), businessId, actorId, action: eventType, entityType: 'hotel_pricing', entityId: propertyId, after: json, requestId: (0, uuid_1.v7)() } }); await tx.idempotencyKey.create({ data: { id: (0, uuid_1.v7)(), businessId, key, requestHash: hash, statusCode: 200, responseBody: json, expiresAt: new Date(Date.now() + 86400000) } }); return result; }); }
};
exports.HotelPricingService = HotelPricingService;
exports.HotelPricingService = HotelPricingService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        tenant_prisma_service_1.TenantPrismaService,
        config_1.ConfigService,
        redis_cache_service_1.RedisCacheService])
], HotelPricingService);
//# sourceMappingURL=hotel-pricing.service.js.map