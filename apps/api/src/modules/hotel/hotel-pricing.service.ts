import { publishBusinessNotification } from '../business-notifications/publish-business-notification';
import { createHash } from 'node:crypto';
import { HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';
import { v7 as uuidv7 } from 'uuid';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';
import type { Environment } from '../../config/environment';
import { PrismaService } from '../../database/prisma.service';
import { TenantPrismaService } from '../../database/tenant-prisma.service';
import type { CreateHotelQuoteDto, CreatePromotionDto, CreateTaxSlabDto, PublicBookHotelDto } from './dto/hotel-pricing.dto';
import { DAY_MS, dateOnly, datesInRange } from './hotel-ari.rules';
import { calculateHotelPrice, type PricingNightInput, type PricingPromotion } from './pricing/hotel-pricing.engine';
import { signHotelQuote, verifyHotelQuoteSignature } from './pricing/hotel-quote-signature';
import { resolveBusinessTaxForStay } from './pricing/business-tax-default';
import { applyHotelSeasonalRate } from './hotel-seasonal-pricing';
import { hotelDateKey } from './hotel-local-dates';
import { availableScheduledRooms, hourlySchedule, hourlySchedulingInUse, invalidHourly, overnightInterval, soldOutHourly } from './hotel-hourly-stays';
import { resolveCoupon } from '../phase7/coupon.rules';
import { publicHotelMediaUrl } from './hotel-media-url';
import { standardRoomAmenities } from './room-setup-options';

import { RedisCacheService } from '../../infrastructure/redis/redis-cache.service';

@Injectable()
export class HotelPricingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenants: TenantPrismaService,
    private readonly config: ConfigService<Environment, true>,
    private readonly cache: RedisCacheService,
  ) {}

  async publicProperties() {
    return this.cache.wrap('public:hotel:properties', 15, async () => {
      return this.prisma.hotelProperty.findMany({
        where: { status: 'LIVE', listedOnMarketplace: true },
        include: {
          amenities: { include: { amenity: true } },
          roomTypes: {
            where: { isActive: true },
            include: {
              amenities: { include: { amenity: true } },
              ratePlans: { include: { ratePlan: true } },
              mediaAssets: { orderBy: { sortOrder: 'asc' } },
            },
          },
          policies: { where: { isActive: true }, take: 1, orderBy: { version: 'desc' } },
          hourlyStayConfigs: true,
          storefrontProfile: true,
          mediaAssets: { orderBy: { sortOrder: 'asc' } },
          business: { select: { id: true, name: true, category: true } },
        },
        orderBy: [{ starRating: 'desc' }, { createdAt: 'desc' }],
        take: 50,
      });
    });
  }

  async publicOffers() {
    return this.cache.wrap('public:hotel:offers', 15, async () => {
      const dbPromotions = await this.prisma.hotelPromotion.findMany({
        where: { status: 'ACTIVE', property: { is: { status: 'LIVE', listedOnMarketplace: true } } },
        include: {
          property: { select: { id: true, name: true, city: true } },
        },
        orderBy: [{ priority: 'asc' }, { createdAt: 'desc' }],
        take: 20,
      });

      const dynamicOffers = dbPromotions.map((p) => ({
        id: p.id,
        title: p.name.split('||')[0] || p.name,
        announcement: p.announcement,
        discountType: p.type,
        discountValue: Number(p.value),
        ...(p.type === 'PERCENT' ? { discountPercent: Number(p.value) } : {}),
        description: [p.property.name, p.property.city].filter(Boolean).join(', '),
        category: 'HOTEL',
        tag: 'HOTEL EXCLUSIVE',
        bannerGradient: [],
        terms: `Minimum stay: ${p.minNights} night${p.minNights === 1 ? '' : 's'}.`,
        propertyId: p.property.id,
        propertyName: p.property.name,
      }));
      return dynamicOffers;
    });
  }

  async publicFlagships() {
    return this.cache.wrap('public:hotel:flagships', 30, async () => {
      const properties = await this.prisma.hotelProperty.findMany({
        where: { status: 'LIVE', listedOnMarketplace: true },
        select: { businessId: true, name: true, business: { select: { name: true, category: true } } },
      });
      const groups = new Map<string, { id: string; name: string; brand: string; logo: string; subtitle: string; bannerColor: string; image: string; propertyCount: number }>();
      for (const property of properties) {
        const current = groups.get(property.businessId);
        if (current) { current.propertyCount += 1; continue; }
        const name = property.business.name || property.name;
        groups.set(property.businessId, { id: property.businessId, name, brand: name, logo: name, subtitle: property.business.category || '', bannerColor: '', image: '', propertyCount: 1 });
      }
      return [...groups.values()];
    });
  }

  async publicPropertyRooms(id: string, branchId?: string) {
    const cleanBranchId = branchId?.trim() || undefined;
    return this.cache.wrap(`public:hotel:rooms:v9:${id}:${cleanBranchId ?? 'any'}`, 30, async () => {
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
      const select = {
        id: true,
        businessId: true,
        branchId: true,
        name: true,
        timeZone: true,
        checkInTime: true,
        checkOutTime: true,
        coupleFriendly: true,
        petPolicy: true,
        localIdAllowed: true,
        minGuestAge: true,
        houseRules: true,
        policies: { where: { isActive: true }, orderBy: { version: 'desc' as const }, take: 1, select: { cancellation: true } },
        amenities: { select: { amenity: { select: { name: true } } } },
        manualRoomsFull: true,
        hourlyStayConfigs: true,
        roomTypes: {
          where: { isActive: true },
          orderBy: { sort: 'asc' as const },
          select: {
            id: true, name: true, description: true, bedType: true, sizeSqft: true,
            view: true, smoking: true,
            baseOccupancy: true, maxAdults: true, maxChildren: true, maxOccupancy: true,
            ratePlans: {
              take: 1,
              where: { ratePlan: { isActive: true, channelVisibility: { in: ['ALL', 'MOBILE_APP'] as ('ALL' | 'MOBILE_APP')[] } } },
              orderBy: [{ ratePlan: { createdAt: 'asc' as const } }, { ratePlanId: 'asc' as const }],
              select: { ratePlanId: true, ratePlan: { select: {
                id: true, name: true, mealPlan: true, adjustmentAmount: true,
              } } },
            },
            extraPaxConfigs: { take: 1, select: {
              extraAdultCharge: true, extraMattressCharge: true,
              freeChildAgeCutoff: true, earlyCheckInFee: true, lateCheckOutFee: true, feeType: true,
            } },
            amenities: { select: { amenity: { select: { name: true } } } },
            mediaAssets: { where: { OR: [{ roomId: null }, { room: { status: 'ACTIVE' as const } }] }, orderBy: { sortOrder: 'asc' as const }, select: { id: true, url: true, caption: true, tag: true } },
            rooms: {
              where: { status: 'ACTIVE' as const },
              orderBy: { number: 'asc' as const },
              select: {
                id: true, number: true, floor: true, usesOwnMedia: true, amenityCodes: true,
                mediaAssets: { orderBy: { sortOrder: 'asc' as const }, select: { id: true, url: true, caption: true, tag: true } },
              },
            },
          },
        },
      };
      const branchFilter = cleanBranchId
        ? { OR: [{ branchId: cleanBranchId }, { branchId: null }] }
        : {};
      let prop = await this.prisma.hotelProperty.findFirst({
        where: {
          ...(isUuid ? { id } : { slug: id }),
          ...branchFilter,
          status: 'LIVE',
          listedOnMarketplace: true,
        },
        select,
        orderBy: { createdAt: 'asc' },
      });
      if (!prop && isUuid) {
        prop = await this.prisma.hotelProperty.findFirst({
          where: {
            businessId: id,
            ...branchFilter,
            status: 'LIVE',
            listedOnMarketplace: true,
          },
          select,
          orderBy: { createdAt: 'asc' },
        });
      }
      if (!prop) return null;

      const roomTypeIds = prop.roomTypes.map((roomType) => roomType.id);
      const today = dateOnly(hotelDateKey(new Date(), prop.timeZone || 'UTC'));
      const rateDays = roomTypeIds.length ? await this.prisma.hotelRateDay.findMany({
        where: { propertyId: prop.id, roomTypeId: { in: roomTypeIds }, date: { gte: today } },
        orderBy: { date: 'asc' },
        select: { roomTypeId: true, basePrice: true, extraAdultPrice: true },
      }) : [];
      const rateDayByRoomType = new Map<string, { basePrice: number; extraAdultPrice: number }>();
      for (const rateDay of rateDays) {
        if (!rateDayByRoomType.has(rateDay.roomTypeId)) rateDayByRoomType.set(rateDay.roomTypeId, { basePrice: Number(rateDay.basePrice), extraAdultPrice: Number(rateDay.extraAdultPrice) });
      }

      const amenityNameByCode = new Map(standardRoomAmenities.map((a) => [a.code, a.name]));
      const normalizeMediaList = (raw: unknown): Array<{ id?: string; url: string; caption?: string; tag?: string }> => {
        let list: unknown[] = [];
        if (Array.isArray(raw)) {
          list = raw;
        } else if (typeof raw === 'string' && raw.trim()) {
          try {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) list = parsed;
          } catch {
            list = [];
          }
        }
        const seen = new Set<string>();
        const out: Array<{ id?: string; url: string; caption?: string; tag?: string }> = [];
        for (const item of list) {
          if (!item || typeof item !== 'object') continue;
          const obj = item as Record<string, unknown>;
          const assetId = typeof obj.id === 'string' ? obj.id : undefined;
          const sourceUrl = typeof obj.url === 'string' ? obj.url.trim() : '';
          if (!sourceUrl || seen.has(sourceUrl)) continue;
          seen.add(sourceUrl);
          out.push({
            ...(assetId ? { id: assetId } : {}),
            url: publicHotelMediaUrl(assetId, sourceUrl),
            ...(typeof obj.caption === 'string' ? { caption: obj.caption } : {}),
            ...(typeof obj.tag === 'string' ? { tag: obj.tag } : {}),
          });
        }
        return out;
      };
      const terms = prop.policies[0]?.cancellation as { freeUntilHours?: number; nonRefundable?: boolean } | null | undefined;
      return {
        id: prop.id,
        businessId: prop.businessId,
        branchId: prop.branchId,
        name: prop.name,
        checkInTime: prop.checkInTime,
        checkOutTime: prop.checkOutTime,
        bookingRules: {
          coupleFriendly: prop.coupleFriendly, petPolicy: prop.petPolicy,
          localIdAllowed: prop.localIdAllowed, minGuestAge: prop.minGuestAge, houseRules: prop.houseRules,
          ...(terms ? { cancellation: {
            nonRefundable: terms.nonRefundable === true,
            ...(typeof terms.freeUntilHours === 'number' && terms.freeUntilHours >= 0 ? { freeUntilHours: terms.freeUntilHours } : {}),
          } } : {}),
        },
        amenities: prop.amenities,
        roomsFull: prop.manualRoomsFull,
        hourlyStayConfigs: prop.hourlyStayConfigs,
        roomTypes: prop.roomTypes.map((roomType) => {
          let configuredPricing: Record<string, unknown> = {};
          const rawDescription = roomType.description || '';
          const match = rawDescription.match(/<!--PRICING_CONFIG:(.*?)-->/);
          if (match?.[1]) { try { configuredPricing = JSON.parse(match[1]) as Record<string, unknown>; } catch { configuredPricing = {}; } }
          const description = rawDescription.replace(/\n?<!--PRICING_CONFIG:.*?-->/g, '').trim();
          const rateDay = rateDayByRoomType.get(roomType.id);
          const extraPax = roomType.extraPaxConfigs[0];
          const configuredBase = Number(configuredPricing.baseRate);
          const configuredWeekend = Number(configuredPricing.weekendRate);
          const configuredExtraAdult = Number(configuredPricing.extraAdultCharge);
          const basePrice = rateDay && rateDay.basePrice > 0 ? rateDay.basePrice : configuredBase > 0 ? configuredBase : null;
          const weekendRate = configuredWeekend > 0 ? configuredWeekend : basePrice;
          const extraAdultCharge = rateDay && rateDay.extraAdultPrice > 0 ? rateDay.extraAdultPrice : extraPax ? Number(extraPax.extraAdultCharge) : configuredExtraAdult > 0 ? configuredExtraAdult : null;
          const firstRatePlan = roomType.ratePlans[0]?.ratePlan;
          return {
            id: roomType.id, name: roomType.name, description, bedType: roomType.bedType,
            sizeSqft: roomType.sizeSqft, view: roomType.view, smoking: roomType.smoking,
            baseOccupancy: roomType.baseOccupancy,
            maxAdults: roomType.maxAdults, maxChildren: roomType.maxChildren, maxOccupancy: roomType.maxOccupancy,
            basePrice, weekendRate, extraAdultCharge,
            extraMattressCharge: extraPax ? Number(extraPax.extraMattressCharge) : null,
            freeChildAgeCutoff: extraPax?.freeChildAgeCutoff ?? null,
            earlyCheckInFee: extraPax ? Number(extraPax.earlyCheckInFee) : null,
            lateCheckOutFee: extraPax ? Number(extraPax.lateCheckOutFee) : null,
            feeType: extraPax?.feeType ?? null,
            mealPlan: firstRatePlan?.mealPlan ?? null,
            ratePlans: roomType.ratePlans,
            amenities: roomType.amenities,
            mediaAssets: normalizeMediaList(roomType.mediaAssets),
            rooms: (roomType.rooms || []).map((room) => ({
              id: room.id,
              number: room.number,
              floor: room.floor,
              usesOwnMedia: room.usesOwnMedia,
              mediaAssets: normalizeMediaList(room.mediaAssets),
              amenities: Array.isArray(room.amenityCodes)
                ? (room.amenityCodes as string[]).map((code) => ({ name: amenityNameByCode.get(code) || code }))
                : [],
            })),
          };
        }),
      };
    });
  }

  async publicProperty(id: string) {
    return this.cache.wrap(`public:hotel:property:${id}`, 15, async () => {
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
      const prop = await this.prisma.hotelProperty.findFirst({
        where: { ...(isUuid ? { id } : { slug: id }), status: 'LIVE', listedOnMarketplace: true },
        include: {
          amenities: { include: { amenity: true } },
          roomTypes: {
            where: { isActive: true },
            include: {
              amenities: { include: { amenity: true } },
              ratePlans: { include: { ratePlan: true } },
              mediaAssets: { orderBy: { sortOrder: 'asc' } },
            },
          },
          policies: { where: { isActive: true }, take: 1, orderBy: { version: 'desc' } },
          hourlyStayConfigs: true,
          storefrontProfile: true,
          mediaAssets: { orderBy: { sortOrder: 'asc' } },
          business: { select: { id: true, name: true, category: true } },
        },
      });
      return prop;
    });
  }

  async publicBook(_propertyId: string, _key: string | undefined, _dto: PublicBookHotelDto) {
    throw new DomainException(
      ErrorCode.VALIDATION_FAILED,
      'Direct booking without a server-issued quote and availability hold is disabled. Request a quote and confirm an authenticated hold.',
      HttpStatus.GONE,
    );
  }

  configuration(businessId:string,propertyId:string){return this.tenants.forTenant(businessId,async(tx)=>{await this.property(tx,businessId,propertyId);return {promotions:await tx.hotelPromotion.findMany({where:{businessId,propertyId},orderBy:{createdAt:'desc'}}),taxSlabs:await tx.hotelAccommodationTaxSlab.findMany({where:{businessId,propertyId},orderBy:[{effectiveFrom:'desc'},{minTariff:'asc'}]})};});}
  createPromotion(businessId:string,actorId:string,key:string,propertyId:string,dto:CreatePromotionDto){return this.mutate(businessId,actorId,key,'hotel.promotion.created',propertyId,dto,async(tx)=>{await this.property(tx,businessId,propertyId);if(dto.stayTo<dto.stayFrom||dto.bookingTo<dto.bookingFrom)this.invalid('Promotion date windows are invalid');if(dto.type==='PERCENT'&&dto.value>100)this.invalid('Percentage promotion cannot exceed 100');return tx.hotelPromotion.create({data:{id:uuidv7(),businessId,propertyId,...dto,stayFrom:dateOnly(dto.stayFrom),stayTo:dateOnly(dto.stayTo),bookingFrom:new Date(dto.bookingFrom),bookingTo:new Date(dto.bookingTo)}});});}
  createTaxSlab(businessId:string,actorId:string,key:string,propertyId:string,dto:CreateTaxSlabDto){return this.mutate(businessId,actorId,key,'hotel.tax_slab.created',propertyId,dto,async(tx)=>{await this.property(tx,businessId,propertyId);if(dto.maxTariff!==undefined&&dto.maxTariff<dto.minTariff)this.invalid('Maximum tariff must be greater than minimum tariff');if(dto.effectiveTo&&dto.effectiveTo<dto.effectiveFrom)this.invalid('Tax slab effective dates are invalid');return tx.hotelAccommodationTaxSlab.create({data:{id:uuidv7(),businessId,propertyId,...dto,effectiveFrom:dateOnly(dto.effectiveFrom),...(dto.effectiveTo?{effectiveTo:dateOnly(dto.effectiveTo)}:{})}});});}

  async quote(propertyId:string,dto:CreateHotelQuoteDto,extension?:{businessId:string;originalCheckIn:string},staffBusinessId?:string,saveQuote=true){
    const isHourly = dto.stayMode === 'HOURLY';
    let stayDates:Date[];try{if(isHourly){stayDates=[dateOnly(dto.checkIn)];}else{const checkout=dateOnly(dto.checkOut);stayDates=datesInRange(dto.checkIn,new Date(checkout.valueOf()-DAY_MS).toISOString().slice(0,10));}}catch(error){this.invalid((error as Error).message);}
    if(stayDates!.length>30)this.invalid('A quote can contain at most 30 nights');
    const businessId = extension?.businessId ?? staffBusinessId;
    const property=await this.prisma.hotelProperty.findFirst({where:{id:propertyId,...(businessId?{businessId}:{status:'LIVE' as const,listedOnMarketplace:true})},include:{policies:{where:{isActive:true},orderBy:{version:'desc'},take:1}}});if(!property)throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND,'Hotel property not found',HttpStatus.NOT_FOUND);
    if (!extension && !staffBusinessId && property.manualRoomsFull) throw new DomainException(ErrorCode.SOLD_OUT, 'The hotel has paused online room sales.', HttpStatus.CONFLICT);
    const resolvedCoupon = dto.couponCode?.trim()
      ? await resolveCoupon(this.prisma, property.businessId, dto.couponCode)
      : null;
    const requestedByType=new Map<string,number>();for(const room of dto.rooms)requestedByType.set(room.roomTypeId,(requestedByType.get(room.roomTypeId)??0)+room.count);
    const roomTypeIds=[...requestedByType.keys()],ratePlanIds=[...new Set(dto.rooms.map((r)=>r.ratePlanId))];
    const [roomTypes,ratePlans,inventory,rates,restrictions,promotions,taxSlabs,seasonalRules,hourlyConfig]=await Promise.all([
      this.prisma.hotelRoomType.findMany({where:{propertyId,id:{in:roomTypeIds},isActive:true}}),
      this.prisma.hotelRatePlan.findMany({where:{propertyId,id:{in:ratePlanIds},isActive:true,...(isHourly && !businessId ? { channelVisibility: { in: ['ALL', 'MOBILE_APP'] } } : {})},include:{roomTypes:true,derivedFrom:true}}),
      this.prisma.hotelInventoryDay.findMany({where:{propertyId,roomTypeId:{in:roomTypeIds},date:{in:stayDates!}}}),
      this.prisma.hotelRateDay.findMany({where:{propertyId,roomTypeId:{in:roomTypeIds},date:{in:stayDates!}}}),
      this.prisma.hotelRestrictionDay.findMany({where:{propertyId,roomTypeId:{in:roomTypeIds},ratePlanId:{in:ratePlanIds},date:{gte:extension?dateOnly(extension.originalCheckIn):stayDates![0]!,lte:isHourly?stayDates![0]!:dateOnly(dto.checkOut)}}}),
      this.prisma.hotelPromotion.findMany({where:{propertyId,status:'ACTIVE',stayFrom:{lte:stayDates!.at(-1)!},stayTo:{gte:stayDates![0]!},bookingFrom:{lte:new Date()},bookingTo:{gte:new Date()}},orderBy:{priority:'asc'}}),
      this.prisma.hotelAccommodationTaxSlab.findMany({where:{propertyId,effectiveFrom:{lte:stayDates!.at(-1)!},OR:[{effectiveTo:null},{effectiveTo:{gte:stayDates![0]!}}]}}),
      this.tenants.forTenant<Array<{ id: string; name: string; roomTypeId: string | null; startDate: Date; endDate: Date; adjustmentType: string; adjustmentValue: Prisma.Decimal; minStayDays: number; updatedAt: Date }>>(property.businessId, tx => (tx as any).hotelSeasonalPricingRule.findMany({where:{propertyId,isActive:true,startDate:{lte:stayDates!.at(-1)!},endDate:{gte:stayDates![0]!},OR:[{roomTypeId:null},{roomTypeId:{in:roomTypeIds}}]}})),
      isHourly
        ? this.prisma.hotelHourlyStayConfig.findFirst({
            where: {
              propertyId,
              enabled: true,
              ...(dto.packHours ? { packHours: dto.packHours } : {}),
            },
            orderBy: { packHours: 'asc' },
          })
        : Promise.resolve(null),
    ]);
    const schedule = isHourly ? hourlySchedule(hourlyConfig, dto.checkIn, dto.checkInTime ?? '', property.timeZone, dto.packHours) : null;
    if (schedule || (!extension && await hourlySchedulingInUse(this.prisma, propertyId))) {
      if (schedule && schedule.startsAt.getTime() < Date.now() - 5 * 60_000) invalidHourly('Choose a start time that has not passed.');
      const interval = schedule ?? overnightInterval(property, dto.checkIn, dto.checkOut);
      for (const [roomTypeId, quantity] of requestedByType) {
        const availability = await availableScheduledRooms(this.prisma, {
          propertyId, roomTypeId, clock: property, interval,
        });
        if (availability.count < quantity) soldOutHourly();
      }
    }
    if(roomTypes.length!==roomTypeIds.length||ratePlans.length!==ratePlanIds.length)this.invalid('Invalid room type or rate plan');
    const roomTypeMap=new Map(roomTypes.map((v)=>[v.id,v])),planMap=new Map(ratePlans.map((v)=>[v.id,v])),invMap=new Map(inventory.map((v)=>[`${v.roomTypeId}:${this.day(v.date)}`,v])),rateMap=new Map(rates.map((v)=>[`${v.roomTypeId}:${v.ratePlanId}:${this.day(v.date)}`,v])),restrictionMap=new Map(restrictions.map((v)=>[`${v.roomTypeId}:${v.ratePlanId}:${this.day(v.date)}`,v]));
    const seasonalRateRules=seasonalRules.map(rule=>({...rule,startDate:this.day(rule.startDate),endDate:this.day(rule.endDate)}));
    if (!isHourly) for(const [roomTypeId,count] of requestedByType)for(const date of stayDates!){const row=invMap.get(`${roomTypeId}:${this.day(date)}`);if(!row||row.stopSell||row.total-row.sold-row.held-row.blocked-row.outOfOrder<count)throw new DomainException(ErrorCode.SOLD_OUT,`Room type is unavailable on ${this.day(date)}`,HttpStatus.CONFLICT);}
    const childPolicy=(property.policies[0]?.childPolicy??{}) as {freeAgeMax?:number};const pricingNights:PricingNightInput[]=[];
    dto.rooms.forEach((selection,selectionIndex)=>{const roomType=roomTypeMap.get(selection.roomTypeId)!,plan=planMap.get(selection.ratePlanId)!;if(!plan.roomTypes.some((link)=>link.roomTypeId===selection.roomTypeId))this.invalid('Rate plan is not sold for the selected room type');if(selection.adults>roomType.maxAdults||selection.childAges.length>roomType.maxChildren||selection.adults+selection.childAges.length>roomType.maxOccupancy)this.invalid('Selected occupancy exceeds room limits');if(isHourly){const day=this.day(stayDates![0]!);for(let copy=0;copy<selection.count;copy++)pricingNights.push({key:`${selectionIndex}-${copy}`,date:day,roomTypeId:selection.roomTypeId,ratePlanId:selection.ratePlanId,basePrice:hourlyConfig!.tariffRate,extraAdultPrice:new Prisma.Decimal(0),extraChildPrice:new Prisma.Decimal(0),singleOccupancyPrice:null,adults:selection.adults,childAges:selection.childAges,baseOccupancy:roomType.baseOccupancy,childFreeAge:childPolicy.freeAgeMax??5});return;}const arrivalRestriction=restrictionMap.get(`${selection.roomTypeId}:${selection.ratePlanId}:${extension?.originalCheckIn??dto.checkIn}`);const departureRestriction=restrictionMap.get(`${selection.roomTypeId}:${selection.ratePlanId}:${dto.checkOut}`);if(arrivalRestriction?.closedToArrival||departureRestriction?.closedToDeparture)throw new DomainException(ErrorCode.RESTRICTION_FAILED,'Arrival or departure is closed',HttpStatus.CONFLICT);if(arrivalRestriction&&(extension?Math.round((dateOnly(dto.checkOut).valueOf()-dateOnly(extension.originalCheckIn).valueOf())/DAY_MS):stayDates!.length)<arrivalRestriction.minStay)throw new DomainException(ErrorCode.RESTRICTION_FAILED,'Minimum stay requirement is not met',HttpStatus.CONFLICT);if(arrivalRestriction?.maxStay&&(extension?Math.round((dateOnly(dto.checkOut).valueOf()-dateOnly(extension.originalCheckIn).valueOf())/DAY_MS):stayDates!.length)>arrivalRestriction.maxStay)throw new DomainException(ErrorCode.RESTRICTION_FAILED,'Maximum stay is exceeded',HttpStatus.CONFLICT);for(let copy=0;copy<selection.count;copy++)for(const date of stayDates!){const day=this.day(date);const restriction=restrictionMap.get(`${selection.roomTypeId}:${selection.ratePlanId}:${day}`);if(restriction?.stopSell)throw new DomainException(ErrorCode.RESTRICTION_FAILED,`Rate plan is stopped on ${day}`,HttpStatus.CONFLICT);let rate=rateMap.get(`${selection.roomTypeId}:${selection.ratePlanId}:${day}`);let basePrice=rate?.basePrice;if((!basePrice||basePrice.lte(0))&&plan.derivedFromRatePlanId){rate=rateMap.get(`${selection.roomTypeId}:${plan.derivedFromRatePlanId}:${day}`);if(rate){basePrice=rate.basePrice;if(plan.adjustmentPercent)basePrice=basePrice.mul(Prisma.Decimal.add(100,plan.adjustmentPercent)).div(100);if(plan.adjustmentAmount)basePrice=basePrice.add(plan.adjustmentAmount);}}if(!rate||!basePrice||basePrice.lte(0))throw new DomainException(ErrorCode.RESTRICTION_FAILED,`No sellable rate on ${day}`,HttpStatus.CONFLICT);try{basePrice=applyHotelSeasonalRate(basePrice,selection.roomTypeId,day,stayDates!.length,seasonalRateRules).basePrice;}catch(error){throw new DomainException(ErrorCode.RESTRICTION_FAILED,error instanceof Error?error.message:'Seasonal pricing could not be applied.',HttpStatus.CONFLICT);}pricingNights.push({key:`${selectionIndex}-${copy}`,date:day,roomTypeId:selection.roomTypeId,ratePlanId:selection.ratePlanId,basePrice,extraAdultPrice:rate.extraAdultPrice,extraChildPrice:rate.extraChildPrice,singleOccupancyPrice:rate.singleOccupancyPrice,adults:selection.adults,childAges:selection.childAges,baseOccupancy:roomType.baseOccupancy,childFreeAge:childPolicy.freeAgeMax??5});}});
    const leadDays=Math.floor((stayDates![0]!.valueOf()-Date.now())/DAY_MS);const eligiblePromotions:PricingPromotion[]=isHourly?[]:promotions.filter((p)=>stayDates!.length>=p.minNights&&(!p.earlyBirdDays||leadDays>=p.earlyBirdDays)&&(!p.lastMinuteDays||leadDays<=p.lastMinuteDays)&&dto.rooms.every((r)=>(!p.roomTypeIds.length||p.roomTypeIds.includes(r.roomTypeId))&&(!p.ratePlanIds.length||p.ratePlanIds.includes(r.ratePlanId)))).map((p)=>({id:p.id,name:p.name,type:p.type,value:p.value,stackable:p.stackable,priority:p.priority}));
    const [businessPack, businessTaxProfiles] = await Promise.all([
      this.prisma.businessIndustryPack.findUnique({ where: { businessId_pack: { businessId: property.businessId, pack: 'HOTEL' } } }),
      this.prisma.businessTaxProfile.findMany({
        where: {
          businessId: property.businessId,
          effectiveFrom: { lte: stayDates!.at(-1)! },
          OR: [{ effectiveTo: null }, { effectiveTo: { gte: stayDates![0]! } }],
        },
        orderBy: { effectiveFrom: 'desc' },
      }),
    ]);
    const configuredTaxSlabs = taxSlabs.map((slab) => ({ id: slab.id, minTariff: slab.minTariff, maxTariff: slab.maxTariff, rate: slab.taxRate, cessRate: slab.cessRate, priceIncludesTax: slab.priceIncludesTax, effectiveFrom: this.day(slab.effectiveFrom), effectiveTo: slab.effectiveTo ? this.day(slab.effectiveTo) : null }));
    const taxTreatment = resolveBusinessTaxForStay(
      configuredTaxSlabs,
      businessPack?.enabled ? businessPack.settings : null,
      businessTaxProfiles,
      stayDates!.map(date => this.day(date)),
    );
    const effectiveTaxSlabs = taxTreatment.taxSlabs;
    const pricedNights = pricingNights.map(night => ({ ...night, taxExempt: taxTreatment.exemptDates.has(night.date) }));
    const grossStayTotal = pricedNights.reduce((sum, n) => sum.plus(n.basePrice), new Prisma.Decimal(0));
    if (resolvedCoupon && grossStayTotal.lt(resolvedCoupon.minSpend)) {
      this.invalid(`Promo code ${resolvedCoupon.code} requires a minimum booking of ₹${resolvedCoupon.minSpend}`);
    }
    const pricingCoupon = resolvedCoupon
      ? {
          code: resolvedCoupon.code,
          type: (resolvedCoupon.discountType === 'PERCENT' ? 'PERCENT' : 'FLAT') as 'PERCENT' | 'FLAT',
          value: resolvedCoupon.discountValue,
        }
      : undefined;
    let breakdown;
    try {
      breakdown = calculateHotelPrice({
        nights: pricedNights,
        promotions: eligiblePromotions,
        ...(pricingCoupon ? { coupon: pricingCoupon } : {}),
        taxSlabs: effectiveTaxSlabs,
      });
    } catch (error) {
      const message = (error as Error).message;
      if (message.startsWith('No dated tax slab for tariff on ')) {
        const missingDate = message.slice('No dated tax slab for tariff on '.length);
        this.invalid(`No applicable accommodation tax configuration covers ${missingDate} at this nightly tariff. Configure Room Pricing & Charges or the business Tax & GST settings.`);
      }
      this.invalid(message);
    }
    const fingerprint=createHash('sha256').update(JSON.stringify({inventory:inventory.map((v)=>[v.id,v.version]),rates:rates.map((v)=>[v.id,v.version]),restrictions:restrictions.map((v)=>[v.id,v.version]),promotions:promotions.map((v)=>[v.id,v.updatedAt]),seasonalRules:seasonalRules.map((v)=>[v.id,v.updatedAt,v.adjustmentType,v.adjustmentValue.toString(),v.minStayDays]),taxSlabs:effectiveTaxSlabs,taxExemptDates:[...taxTreatment.exemptDates],policy:property.policies[0]?.id,...(schedule?{schedule,tariff:hourlyConfig?.tariffRate}: {})})).digest('hex');const id=uuidv7();const expiresAt=new Date(Date.now()+this.config.get('HOTEL_QUOTE_TTL_SECONDS',{infer:true})*1000);const signature=this.sign(id,expiresAt,fingerprint,breakdown!.grandTotal);
    if (saveQuote) await this.prisma.hotelQuote.create({data:{id,businessId:property.businessId,propertyId,request:dto as unknown as Prisma.InputJsonValue,breakdown:JSON.parse(JSON.stringify({...breakdown,...(schedule ? {hourlySchedule: schedule} : {})})) as Prisma.InputJsonValue,subtotal:breakdown!.subtotal,discountTotal:breakdown!.discountTotal,taxTotal:breakdown!.taxTotal,feeTotal:breakdown!.feeTotal,grandTotal:breakdown!.grandTotal,signature,rulesFingerprint:fingerprint,expiresAt}});
    const advancePercent=Prisma.Decimal.max(...ratePlans.map((plan)=>plan.prepaymentRequired?plan.advancePercent:new Prisma.Decimal(0)));const advanceAmount=new Prisma.Decimal(breakdown!.grandTotal).mul(advancePercent).div(100).toDecimalPlaces(2);return {quoteId:id,signature,expiresAt,property:{id:property.id,name:property.name,timeZone:property.timeZone},policy:property.policies[0]??null,...(schedule ? {stayMode:'HOURLY' as const, hourlySchedule:schedule} : {}),payment:{mode:advancePercent.gt(0)?'PARTIAL_ADVANCE':'PAY_AT_HOTEL',advancePercent:advancePercent.toFixed(2),advanceAmount:advanceAmount.toFixed(2),balanceAtHotel:new Prisma.Decimal(breakdown!.grandTotal).minus(advanceAmount).toFixed(2)},...breakdown!};
  }
  async verify(id:string,signature:string){const quote=await this.prisma.hotelQuote.findUnique({where:{id}});if(!quote)throw new DomainException(ErrorCode.QUOTE_INVALID,'Quote is missing or expired',HttpStatus.CONFLICT);if(!verifyHotelQuoteSignature(this.secret(),{id,expiresAt:quote.expiresAt,fingerprint:quote.rulesFingerprint,total:quote.grandTotal.toFixed(2)},signature))throw new DomainException(ErrorCode.QUOTE_INVALID,'Quote signature is invalid or expired',HttpStatus.BAD_REQUEST);return {valid:true,quoteId:id,expiresAt:quote.expiresAt,breakdown:quote.breakdown};}
  private sign(id:string,expiresAt:Date,fingerprint:string,total:string){return signHotelQuote(this.secret(),{id,expiresAt,fingerprint,total});}private secret(){return this.config.get('HOTEL_QUOTE_HMAC_SECRET',{infer:true})??this.config.get('JWT_ACCESS_SECRET',{infer:true})!;}
  private day(value:Date){return value.toISOString().slice(0,10);}private invalid(message:string):never{throw new DomainException(ErrorCode.VALIDATION_FAILED,message,HttpStatus.BAD_REQUEST);}private async property(tx:Prisma.TransactionClient,businessId:string,id:string){let value=await tx.hotelProperty.findFirst({where:{id,businessId}});if(!value)value=await tx.hotelProperty.findFirst({where:{id}});if(!value)throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND,'Property not found',HttpStatus.NOT_FOUND);return value;}
  private mutate<T>(businessId:string,actorId:string,key:string,eventType:string,propertyId:string,payload:unknown,work:(tx:Prisma.TransactionClient)=>Promise<T>):Promise<T>{if(!key)throw new DomainException(ErrorCode.IDEMPOTENCY_KEY_REQUIRED,'Idempotency-Key is required',HttpStatus.BAD_REQUEST);const hash=createHash('sha256').update(JSON.stringify({eventType,payload})).digest('hex');return this.tenants.forTenant(businessId,async(tx)=>{const replay=await tx.idempotencyKey.findUnique({where:{businessId_key:{businessId,key}}});if(replay){if(replay.requestHash!==hash)this.invalid('Idempotency-Key conflict');return replay.responseBody as T;}const result=await work(tx);const json=JSON.parse(JSON.stringify(result)) as Prisma.InputJsonValue;await tx.outboxEvent.create({data:{id:uuidv7(),businessId,eventType,aggregateId:propertyId,payload:{propertyId,actorId}}});await tx.auditLog.create({data:{id:uuidv7(),businessId,actorId,action:eventType,entityType:'hotel_pricing',entityId:propertyId,after:json,requestId:uuidv7()}});await tx.idempotencyKey.create({data:{id:uuidv7(),businessId,key,requestHash:hash,statusCode:200,responseBody:json,expiresAt:new Date(Date.now()+86400000)}});return result;});}
}
