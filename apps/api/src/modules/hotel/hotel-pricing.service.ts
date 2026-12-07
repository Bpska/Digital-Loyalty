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
import { withBusinessTaxDefault } from './pricing/business-tax-default';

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
              mediaAssets: { where: { OR: [{ roomId: null }, { room: { status: 'ACTIVE' as const } }] } },
            },
          },
          policies: { where: { isActive: true }, take: 1, orderBy: { version: 'desc' } },
          hourlyStayConfigs: true,
          storefrontProfile: true,
          mediaAssets: { where: { OR: [{ roomId: null }, { room: { status: 'ACTIVE' as const } }] } },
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

  async publicPropertyRooms(id: string) {
    return this.cache.wrap(`public:hotel:rooms:v2:${id}`, 30, async () => {
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
      const selectShape = {
        id: true,
        businessId: true,
        name: true,
        roomTypes: {
          where: { isActive: true },
          orderBy: { sort: 'asc' as const },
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
              where: { OR: [{ roomId: null }, { room: { status: 'ACTIVE' as const } }] },
              orderBy: { sortOrder: 'asc' as const },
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
      if (!prop) return null;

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
      const rateDayByRt = new Map<string, { basePrice: number; extraAdultPrice: number }>();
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
          let parsedPricing: Record<string, any> = {};
          if (rt.description) {
            const match = rt.description.match(/<!--PRICING_CONFIG:(.*?)-->/);
            if (match?.[1]) {
              try {
                parsedPricing = JSON.parse(match[1]);
              } catch {}
            }
          }
          const cleanDescription = rt.description
            ? rt.description.replace(/\n?<!--PRICING_CONFIG:.*?-->/g, '').trim()
            : '';
          const rd = rateDayByRt.get(rt.id);
          const extraPax = rt.extraPaxConfigs?.[0];
          const basePrice =
            (rd && rd.basePrice > 0 ? rd.basePrice : null) ??
            (Number(parsedPricing.baseRate) > 0 ? Number(parsedPricing.baseRate) : null) ??
            2499;
          const weekendRate =
            Number(parsedPricing.weekendRate) > 0 ? Number(parsedPricing.weekendRate) : basePrice;
          const extraAdultCharge =
            (rd && rd.extraAdultPrice > 0 ? rd.extraAdultPrice : null) ??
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

  async publicProperty(id: string) {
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
              mediaAssets: { where: { OR: [{ roomId: null }, { room: { status: 'ACTIVE' as const } }] } },
            },
          },
          policies: { where: { isActive: true }, take: 1, orderBy: { version: 'desc' } },
          hourlyStayConfigs: true,
          storefrontProfile: true,
          mediaAssets: { where: { OR: [{ roomId: null }, { room: { status: 'ACTIVE' as const } }] } },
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
                mediaAssets: { where: { OR: [{ roomId: null }, { room: { status: 'ACTIVE' as const } }] } },
              },
            },
            policies: { where: { isActive: true }, take: 1, orderBy: { version: 'desc' } },
            hourlyStayConfigs: true,
            storefrontProfile: true,
            mediaAssets: { where: { OR: [{ roomId: null }, { room: { status: 'ACTIVE' as const } }] } },
            business: { select: { id: true, name: true, category: true } },
          },
        });
      }
      return prop;
    });
  }

  async publicBook(propertyId: string, key: string | undefined, dto: PublicBookHotelDto) {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(propertyId);
    let prop = await this.prisma.hotelProperty.findFirst({
      where: isUuid ? { OR: [{ id: propertyId }, { businessId: propertyId }] } : { slug: propertyId },
      include: {
        roomTypes: { where: { isActive: true }, include: { ratePlans: { take: 1 } } },
        policies: { where: { isActive: true }, take: 1, orderBy: { version: 'desc' } },
      },
    });

    if (!prop) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'No registered hotel property found', HttpStatus.NOT_FOUND);
    }

    const businessId = prop.businessId;
    const bookingId = uuidv7();
    const bookingNumber = `HTL-${new Date().getFullYear()}-${bookingId.slice(-8).toUpperCase()}`;

    const checkInDate = dateOnly(dto.checkIn);
    const checkOutDate = dateOnly(dto.checkOut);
    const nights = Math.max(1, Math.round((checkOutDate.getTime() - checkInDate.getTime()) / DAY_MS));
    const baseTariff = dto.tariff ? new Prisma.Decimal(dto.tariff) : new Prisma.Decimal(2499 * nights);
    const taxes = baseTariff.mul(12).div(100);
    const total = baseTariff.add(taxes);

    const roomType = (dto.roomTypeId
      ? prop.roomTypes.find((rt) => rt.id === dto.roomTypeId)
      : undefined) ?? prop.roomTypes[0];
    const ratePlan = roomType?.ratePlans[0];

    return this.tenants.forTenant(businessId, async tx => {
    const requestKey=key?`hotel-public:${createHash('sha256').update(key).digest('hex')}`:null;
    const requestHash=createHash('sha256').update(JSON.stringify({propertyId:prop!.id,dto})).digest('hex');
    if(requestKey){
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${businessId+requestKey},0))`;
      const replay=await tx.idempotencyKey.findUnique({where:{businessId_key:{businessId,key:requestKey}}});
      if(replay){
        if(replay.requestHash!==requestHash)throw new DomainException(ErrorCode.IDEMPOTENCY_KEY_CONFLICT,'Booking request changed. Use a new submission key.',HttpStatus.CONFLICT);
        const previousId=(replay.responseBody as {id:string}).id;
        return tx.hotelBooking.findFirstOrThrow({where:{id:previousId,businessId},include:{property:{select:{id:true,name:true,city:true}},rooms:{include:{assignment:{include:{room:{include:{roomType:true}}}}}}}});
      }
    }
    const booking = await tx.hotelBooking.create({
      data: {
        id: bookingId,
        businessId,
        propertyId: prop!.id,
        customerUserId: uuidv7(),
        quoteId: uuidv7(),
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
        policySnapshot: (prop!.policies[0] ?? {}) as unknown as Prisma.InputJsonValue,
        priceSnapshot: { subtotal: baseTariff, tax: taxes, total } as Prisma.InputJsonValue,
        roomTotal: baseTariff,
        discountTotal: new Prisma.Decimal(0),
        taxTotal: taxes,
        feeTotal: new Prisma.Decimal(0),
        grandTotal: total,
        advanceAmount: new Prisma.Decimal(0),
        balanceAmount: total,
        ...(roomType ? {
          rooms: {
            create: {
              id: uuidv7(),
              businessId,
              roomTypeId: roomType.id,
              ratePlanId: ratePlan?.ratePlanId ?? uuidv7(),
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

    await tx.outboxEvent.create({
      data: {
        id: uuidv7(),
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
        } as unknown as Prisma.InputJsonValue,
      },
    });

    await publishBusinessNotification(tx,{businessId,sourceKey:`hotel-booking:${booking.id}`,kind:'HOTEL',title:'New app room booking',message:`${booking.guestName} booked ${roomType?.name || 'a room'}, ${dto.checkIn} to ${dto.checkOut}. Booking ${booking.bookingNumber}.`,actionPath:'/hotel/front-desk/bookings'});
    if(requestKey)await tx.idempotencyKey.create({data:{id:uuidv7(),businessId,key:requestKey,requestHash,statusCode:200,responseBody:{id:booking.id},expiresAt:new Date(Date.now()+86400000)}});
    return booking;
    });
  }

  configuration(businessId:string,propertyId:string){return this.tenants.forTenant(businessId,async(tx)=>{await this.property(tx,businessId,propertyId);return {promotions:await tx.hotelPromotion.findMany({where:{businessId,propertyId},orderBy:{createdAt:'desc'}}),taxSlabs:await tx.hotelAccommodationTaxSlab.findMany({where:{businessId,propertyId},orderBy:[{effectiveFrom:'desc'},{minTariff:'asc'}]})};});}
  createPromotion(businessId:string,actorId:string,key:string,propertyId:string,dto:CreatePromotionDto){return this.mutate(businessId,actorId,key,'hotel.promotion.created',propertyId,dto,async(tx)=>{await this.property(tx,businessId,propertyId);if(dto.stayTo<dto.stayFrom||dto.bookingTo<dto.bookingFrom)this.invalid('Promotion date windows are invalid');if(dto.type==='PERCENT'&&dto.value>100)this.invalid('Percentage promotion cannot exceed 100');return tx.hotelPromotion.create({data:{id:uuidv7(),businessId,propertyId,...dto,stayFrom:dateOnly(dto.stayFrom),stayTo:dateOnly(dto.stayTo),bookingFrom:new Date(dto.bookingFrom),bookingTo:new Date(dto.bookingTo)}});});}
  createTaxSlab(businessId:string,actorId:string,key:string,propertyId:string,dto:CreateTaxSlabDto){return this.mutate(businessId,actorId,key,'hotel.tax_slab.created',propertyId,dto,async(tx)=>{await this.property(tx,businessId,propertyId);if(dto.maxTariff!==undefined&&dto.maxTariff<dto.minTariff)this.invalid('Maximum tariff must be greater than minimum tariff');if(dto.effectiveTo&&dto.effectiveTo<dto.effectiveFrom)this.invalid('Tax slab effective dates are invalid');return tx.hotelAccommodationTaxSlab.create({data:{id:uuidv7(),businessId,propertyId,...dto,effectiveFrom:dateOnly(dto.effectiveFrom),...(dto.effectiveTo?{effectiveTo:dateOnly(dto.effectiveTo)}:{})}});});}

  async quote(propertyId:string,dto:CreateHotelQuoteDto,extension?:{businessId:string;originalCheckIn:string}){
    let stayDates:Date[];try{const checkout=dateOnly(dto.checkOut);stayDates=datesInRange(dto.checkIn,new Date(checkout.valueOf()-DAY_MS).toISOString().slice(0,10));}catch(error){this.invalid((error as Error).message);}
    if(stayDates!.length>30)this.invalid('A quote can contain at most 30 nights');
    const property=await this.prisma.hotelProperty.findFirst({where:{id:propertyId,...(extension?{businessId:extension.businessId}:{status:'LIVE' as const,listedOnMarketplace:true})},include:{policies:{where:{isActive:true},orderBy:{version:'desc'},take:1}}});if(!property)throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND,'Live property not found',HttpStatus.NOT_FOUND);
    if(dto.couponCode)this.invalid('Coupon validation is unavailable until the existing coupon module is migrated to NestJS');
    const requestedByType=new Map<string,number>();for(const room of dto.rooms)requestedByType.set(room.roomTypeId,(requestedByType.get(room.roomTypeId)??0)+room.count);
    const roomTypeIds=[...requestedByType.keys()],ratePlanIds=[...new Set(dto.rooms.map((r)=>r.ratePlanId))];
    const [roomTypes,ratePlans,inventory,rates,restrictions,promotions,taxSlabs]=await Promise.all([
      this.prisma.hotelRoomType.findMany({where:{propertyId,id:{in:roomTypeIds},isActive:true}}),
      this.prisma.hotelRatePlan.findMany({where:{propertyId,id:{in:ratePlanIds},isActive:true},include:{roomTypes:true,derivedFrom:true}}),
      this.prisma.hotelInventoryDay.findMany({where:{propertyId,roomTypeId:{in:roomTypeIds},date:{in:stayDates!}}}),
      this.prisma.hotelRateDay.findMany({where:{propertyId,roomTypeId:{in:roomTypeIds},date:{in:stayDates!}}}),
      this.prisma.hotelRestrictionDay.findMany({where:{propertyId,roomTypeId:{in:roomTypeIds},ratePlanId:{in:ratePlanIds},date:{gte:extension?dateOnly(extension.originalCheckIn):stayDates![0]!,lte:dateOnly(dto.checkOut)}}}),
      this.prisma.hotelPromotion.findMany({where:{propertyId,status:'ACTIVE',stayFrom:{lte:stayDates!.at(-1)!},stayTo:{gte:stayDates![0]!},bookingFrom:{lte:new Date()},bookingTo:{gte:new Date()}},orderBy:{priority:'asc'}}),
      this.prisma.hotelAccommodationTaxSlab.findMany({where:{propertyId,effectiveFrom:{lte:stayDates!.at(-1)!},OR:[{effectiveTo:null},{effectiveTo:{gte:stayDates![0]!}}]}}),
    ]);
    if(roomTypes.length!==roomTypeIds.length||ratePlans.length!==ratePlanIds.length)this.invalid('Invalid room type or rate plan');if(!taxSlabs.length)this.invalid('No dated accommodation tax configuration is available');
    const roomTypeMap=new Map(roomTypes.map((v)=>[v.id,v])),planMap=new Map(ratePlans.map((v)=>[v.id,v])),invMap=new Map(inventory.map((v)=>[`${v.roomTypeId}:${this.day(v.date)}`,v])),rateMap=new Map(rates.map((v)=>[`${v.roomTypeId}:${v.ratePlanId}:${this.day(v.date)}`,v])),restrictionMap=new Map(restrictions.map((v)=>[`${v.roomTypeId}:${v.ratePlanId}:${this.day(v.date)}`,v]));
    for(const [roomTypeId,count] of requestedByType)for(const date of stayDates!){const row=invMap.get(`${roomTypeId}:${this.day(date)}`);if(!row||row.stopSell||row.total-row.sold-row.held-row.blocked-row.outOfOrder<count)throw new DomainException(ErrorCode.SOLD_OUT,`Room type is unavailable on ${this.day(date)}`,HttpStatus.CONFLICT);}
    const childPolicy=(property.policies[0]?.childPolicy??{}) as {freeAgeMax?:number};const pricingNights:PricingNightInput[]=[];
    dto.rooms.forEach((selection,selectionIndex)=>{const roomType=roomTypeMap.get(selection.roomTypeId)!,plan=planMap.get(selection.ratePlanId)!;if(!plan.roomTypes.some((link)=>link.roomTypeId===selection.roomTypeId))this.invalid('Rate plan is not sold for the selected room type');if(selection.adults>roomType.maxAdults||selection.childAges.length>roomType.maxChildren||selection.adults+selection.childAges.length>roomType.maxOccupancy)this.invalid('Selected occupancy exceeds room limits');const arrivalRestriction=restrictionMap.get(`${selection.roomTypeId}:${selection.ratePlanId}:${extension?.originalCheckIn??dto.checkIn}`);const departureRestriction=restrictionMap.get(`${selection.roomTypeId}:${selection.ratePlanId}:${dto.checkOut}`);if(arrivalRestriction?.closedToArrival||departureRestriction?.closedToDeparture)throw new DomainException(ErrorCode.RESTRICTION_FAILED,'Arrival or departure is closed',HttpStatus.CONFLICT);if(arrivalRestriction&&(extension?Math.round((dateOnly(dto.checkOut).valueOf()-dateOnly(extension.originalCheckIn).valueOf())/DAY_MS):stayDates!.length)<arrivalRestriction.minStay)throw new DomainException(ErrorCode.RESTRICTION_FAILED,'Minimum stay requirement is not met',HttpStatus.CONFLICT);if(arrivalRestriction?.maxStay&&(extension?Math.round((dateOnly(dto.checkOut).valueOf()-dateOnly(extension.originalCheckIn).valueOf())/DAY_MS):stayDates!.length)>arrivalRestriction.maxStay)throw new DomainException(ErrorCode.RESTRICTION_FAILED,'Maximum stay is exceeded',HttpStatus.CONFLICT);for(let copy=0;copy<selection.count;copy++)for(const date of stayDates!){const day=this.day(date);const restriction=restrictionMap.get(`${selection.roomTypeId}:${selection.ratePlanId}:${day}`);if(restriction?.stopSell)throw new DomainException(ErrorCode.RESTRICTION_FAILED,`Rate plan is stopped on ${day}`,HttpStatus.CONFLICT);let rate=rateMap.get(`${selection.roomTypeId}:${selection.ratePlanId}:${day}`);let basePrice=rate?.basePrice;if((!basePrice||basePrice.lte(0))&&plan.derivedFromRatePlanId){rate=rateMap.get(`${selection.roomTypeId}:${plan.derivedFromRatePlanId}:${day}`);if(rate){basePrice=rate.basePrice;if(plan.adjustmentPercent)basePrice=basePrice.mul(Prisma.Decimal.add(100,plan.adjustmentPercent)).div(100);if(plan.adjustmentAmount)basePrice=basePrice.add(plan.adjustmentAmount);}}if(!rate||!basePrice||basePrice.lte(0))throw new DomainException(ErrorCode.RESTRICTION_FAILED,`No sellable rate on ${day}`,HttpStatus.CONFLICT);pricingNights.push({key:`${selectionIndex}-${copy}`,date:day,roomTypeId:selection.roomTypeId,ratePlanId:selection.ratePlanId,basePrice,extraAdultPrice:rate.extraAdultPrice,extraChildPrice:rate.extraChildPrice,singleOccupancyPrice:rate.singleOccupancyPrice,adults:selection.adults,childAges:selection.childAges,baseOccupancy:roomType.baseOccupancy,childFreeAge:childPolicy.freeAgeMax??5});}});
    const leadDays=Math.floor((stayDates![0]!.valueOf()-Date.now())/DAY_MS);const eligiblePromotions:PricingPromotion[]=promotions.filter((p)=>stayDates!.length>=p.minNights&&(!p.earlyBirdDays||leadDays>=p.earlyBirdDays)&&(!p.lastMinuteDays||leadDays<=p.lastMinuteDays)&&dto.rooms.every((r)=>(!p.roomTypeIds.length||p.roomTypeIds.includes(r.roomTypeId))&&(!p.ratePlanIds.length||p.ratePlanIds.includes(r.ratePlanId)))).map((p)=>({id:p.id,name:p.name,type:p.type,value:p.value,stackable:p.stackable,priority:p.priority}));
    const now = new Date();
    const [businessPack, businessTaxProfile] = await Promise.all([
      this.prisma.businessIndustryPack.findUnique({ where: { businessId_pack: { businessId: property.businessId, pack: 'HOTEL' } } }),
      this.prisma.businessTaxProfile.findFirst({ where: { businessId: property.businessId, effectiveFrom: { lte: now }, OR: [{ effectiveTo: null }, { effectiveTo: { gte: now } }] }, orderBy: { effectiveFrom: 'desc' } }),
    ]);
    const effectiveTaxSlabs = withBusinessTaxDefault(taxSlabs.map((slab) => ({ id: slab.id, minTariff: slab.minTariff, maxTariff: slab.maxTariff, rate: slab.taxRate, cessRate: slab.cessRate, priceIncludesTax: slab.priceIncludesTax, effectiveFrom: this.day(slab.effectiveFrom), effectiveTo: slab.effectiveTo ? this.day(slab.effectiveTo) : null })), businessPack?.settings, businessTaxProfile?.registration);
    let breakdown;try{breakdown=calculateHotelPrice({nights:pricingNights,promotions:eligiblePromotions,taxSlabs:effectiveTaxSlabs});}catch(error){this.invalid((error as Error).message);}
    const fingerprint=createHash('sha256').update(JSON.stringify({inventory:inventory.map((v)=>[v.id,v.version]),rates:rates.map((v)=>[v.id,v.version]),restrictions:restrictions.map((v)=>[v.id,v.version]),promotions:promotions.map((v)=>[v.id,v.updatedAt]),taxSlabs:effectiveTaxSlabs,policy:property.policies[0]?.id})).digest('hex');const id=uuidv7();const expiresAt=new Date(Date.now()+this.config.get('HOTEL_QUOTE_TTL_SECONDS',{infer:true})*1000);const signature=this.sign(id,expiresAt,fingerprint,breakdown!.grandTotal);
    await this.prisma.hotelQuote.create({data:{id,businessId:property.businessId,propertyId,request:dto as unknown as Prisma.InputJsonValue,breakdown:breakdown! as unknown as Prisma.InputJsonValue,subtotal:breakdown!.subtotal,discountTotal:breakdown!.discountTotal,taxTotal:breakdown!.taxTotal,feeTotal:breakdown!.feeTotal,grandTotal:breakdown!.grandTotal,signature,rulesFingerprint:fingerprint,expiresAt}});
    const advancePercent=Prisma.Decimal.max(...ratePlans.map((plan)=>plan.prepaymentRequired?plan.advancePercent:new Prisma.Decimal(0)));const advanceAmount=new Prisma.Decimal(breakdown!.grandTotal).mul(advancePercent).div(100).toDecimalPlaces(2);return {quoteId:id,signature,expiresAt,property:{id:property.id,name:property.name,timeZone:property.timeZone},policy:property.policies[0]??null,payment:{mode:advancePercent.gt(0)?'PARTIAL_ADVANCE':'PAY_AT_HOTEL',advancePercent:advancePercent.toFixed(2),advanceAmount:advanceAmount.toFixed(2),balanceAtHotel:new Prisma.Decimal(breakdown!.grandTotal).minus(advanceAmount).toFixed(2)},...breakdown!};
  }
  async verify(id:string,signature:string){const quote=await this.prisma.hotelQuote.findUnique({where:{id}});if(!quote)throw new DomainException(ErrorCode.QUOTE_INVALID,'Quote is missing or expired',HttpStatus.CONFLICT);if(!verifyHotelQuoteSignature(this.secret(),{id,expiresAt:quote.expiresAt,fingerprint:quote.rulesFingerprint,total:quote.grandTotal.toFixed(2)},signature))throw new DomainException(ErrorCode.QUOTE_INVALID,'Quote signature is invalid or expired',HttpStatus.BAD_REQUEST);return {valid:true,quoteId:id,expiresAt:quote.expiresAt,breakdown:quote.breakdown};}
  private sign(id:string,expiresAt:Date,fingerprint:string,total:string){return signHotelQuote(this.secret(),{id,expiresAt,fingerprint,total});}private secret(){return this.config.get('HOTEL_QUOTE_HMAC_SECRET',{infer:true})??this.config.get('JWT_ACCESS_SECRET',{infer:true})!;}
  private day(value:Date){return value.toISOString().slice(0,10);}private invalid(message:string):never{throw new DomainException(ErrorCode.VALIDATION_FAILED,message,HttpStatus.BAD_REQUEST);}private async property(tx:Prisma.TransactionClient,businessId:string,id:string){let value=await tx.hotelProperty.findFirst({where:{id,businessId}});if(!value)value=await tx.hotelProperty.findFirst({where:{id}});if(!value)throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND,'Property not found',HttpStatus.NOT_FOUND);return value;}
  private mutate<T>(businessId:string,actorId:string,key:string,eventType:string,propertyId:string,payload:unknown,work:(tx:Prisma.TransactionClient)=>Promise<T>):Promise<T>{if(!key)throw new DomainException(ErrorCode.IDEMPOTENCY_KEY_REQUIRED,'Idempotency-Key is required',HttpStatus.BAD_REQUEST);const hash=createHash('sha256').update(JSON.stringify({eventType,payload})).digest('hex');return this.tenants.forTenant(businessId,async(tx)=>{const replay=await tx.idempotencyKey.findUnique({where:{businessId_key:{businessId,key}}});if(replay){if(replay.requestHash!==hash)this.invalid('Idempotency-Key conflict');return replay.responseBody as T;}const result=await work(tx);const json=JSON.parse(JSON.stringify(result)) as Prisma.InputJsonValue;await tx.outboxEvent.create({data:{id:uuidv7(),businessId,eventType,aggregateId:propertyId,payload:{propertyId,actorId}}});await tx.auditLog.create({data:{id:uuidv7(),businessId,actorId,action:eventType,entityType:'hotel_pricing',entityId:propertyId,after:json,requestId:uuidv7()}});await tx.idempotencyKey.create({data:{id:uuidv7(),businessId,key,requestHash:hash,statusCode:200,responseBody:json,expiresAt:new Date(Date.now()+86400000)}});return result;});}
}
