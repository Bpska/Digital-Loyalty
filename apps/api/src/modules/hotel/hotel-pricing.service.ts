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
    return this.cache.wrap('public:hotel:properties', 300, async () => {
      return this.prisma.hotelProperty.findMany({
        where: { status: 'LIVE', listedOnMarketplace: true },
        include: {
          amenities: { include: { amenity: true } },
          roomTypes: {
            where: { isActive: true },
            include: {
              amenities: { include: { amenity: true } },
              ratePlans: { include: { ratePlan: true } },
            },
          },
          policies: { where: { isActive: true }, take: 1, orderBy: { version: 'desc' } },
        },
        orderBy: { starRating: 'desc' },
      });
    });
  }

  async publicProperty(id: string) {
    return this.cache.wrap(`public:hotel:property:${id}`, 300, async () => {
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
      let prop = await this.prisma.hotelProperty.findFirst({
        where: isUuid ? { id, status: 'LIVE' } : { slug: id, status: 'LIVE' },
        include: {
          amenities: { include: { amenity: true } },
          roomTypes: {
            where: { isActive: true },
            include: {
              amenities: { include: { amenity: true } },
              ratePlans: { include: { ratePlan: true } },
            },
          },
          policies: { where: { isActive: true }, take: 1, orderBy: { version: 'desc' } },
        },
      });
      if (!prop) {
        prop = await this.prisma.hotelProperty.findFirst({
          where: { status: 'LIVE' },
          include: {
            amenities: { include: { amenity: true } },
            roomTypes: {
              where: { isActive: true },
              include: {
                amenities: { include: { amenity: true } },
                ratePlans: { include: { ratePlan: true } },
              },
            },
            policies: { where: { isActive: true }, take: 1, orderBy: { version: 'desc' } },
          },
        });
      }
      if (!prop) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Property not found', HttpStatus.NOT_FOUND);
      return prop;
    });
  }

  async publicBook(propertyId: string, key: string | undefined, dto: PublicBookHotelDto) {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(propertyId);
    let prop = await this.prisma.hotelProperty.findFirst({
      where: isUuid ? { id: propertyId } : { slug: propertyId },
      include: {
        roomTypes: { where: { isActive: true }, take: 1, include: { ratePlans: { take: 1 } } },
        policies: { where: { isActive: true }, take: 1, orderBy: { version: 'desc' } },
      },
    });

    if (!prop) {
      prop = await this.prisma.hotelProperty.findFirst({
        include: {
          roomTypes: { where: { isActive: true }, take: 1, include: { ratePlans: { take: 1 } } },
          policies: { where: { isActive: true }, take: 1, orderBy: { version: 'desc' } },
        },
      });
    }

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

    const roomType = prop.roomTypes[0];
    const ratePlan = roomType?.ratePlans[0];

    const booking = await this.prisma.hotelBooking.create({
      data: {
        id: bookingId,
        businessId,
        propertyId: prop.id,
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
        policySnapshot: (prop.policies[0] ?? {}) as unknown as Prisma.InputJsonValue,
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

    return booking;
  }

  configuration(businessId:string,propertyId:string){return this.tenants.forTenant(businessId,async(tx)=>{await this.property(tx,businessId,propertyId);return {promotions:await tx.hotelPromotion.findMany({where:{businessId,propertyId},orderBy:{createdAt:'desc'}}),taxSlabs:await tx.hotelAccommodationTaxSlab.findMany({where:{businessId,propertyId},orderBy:[{effectiveFrom:'desc'},{minTariff:'asc'}]})};});}
  createPromotion(businessId:string,actorId:string,key:string,propertyId:string,dto:CreatePromotionDto){return this.mutate(businessId,actorId,key,'hotel.promotion.created',propertyId,dto,async(tx)=>{await this.property(tx,businessId,propertyId);if(dto.stayTo<dto.stayFrom||dto.bookingTo<dto.bookingFrom)this.invalid('Promotion date windows are invalid');if(dto.type==='PERCENT'&&dto.value>100)this.invalid('Percentage promotion cannot exceed 100');return tx.hotelPromotion.create({data:{id:uuidv7(),businessId,propertyId,...dto,stayFrom:dateOnly(dto.stayFrom),stayTo:dateOnly(dto.stayTo),bookingFrom:new Date(dto.bookingFrom),bookingTo:new Date(dto.bookingTo)}});});}
  createTaxSlab(businessId:string,actorId:string,key:string,propertyId:string,dto:CreateTaxSlabDto){return this.mutate(businessId,actorId,key,'hotel.tax_slab.created',propertyId,dto,async(tx)=>{await this.property(tx,businessId,propertyId);if(dto.maxTariff!==undefined&&dto.maxTariff<dto.minTariff)this.invalid('Maximum tariff must be greater than minimum tariff');if(dto.effectiveTo&&dto.effectiveTo<dto.effectiveFrom)this.invalid('Tax slab effective dates are invalid');return tx.hotelAccommodationTaxSlab.create({data:{id:uuidv7(),businessId,propertyId,...dto,effectiveFrom:dateOnly(dto.effectiveFrom),...(dto.effectiveTo?{effectiveTo:dateOnly(dto.effectiveTo)}:{})}});});}

  async quote(propertyId:string,dto:CreateHotelQuoteDto){
    let stayDates:Date[];try{const checkout=dateOnly(dto.checkOut);stayDates=datesInRange(dto.checkIn,new Date(checkout.valueOf()-DAY_MS).toISOString().slice(0,10));}catch(error){this.invalid((error as Error).message);}
    if(stayDates!.length>30)this.invalid('A quote can contain at most 30 nights');
    const property=await this.prisma.hotelProperty.findFirst({where:{id:propertyId,status:'LIVE',listedOnMarketplace:true},include:{policies:{where:{isActive:true},orderBy:{version:'desc'},take:1}}});if(!property)throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND,'Live property not found',HttpStatus.NOT_FOUND);
    if(dto.couponCode)this.invalid('Coupon validation is unavailable until the existing coupon module is migrated to NestJS');
    const requestedByType=new Map<string,number>();for(const room of dto.rooms)requestedByType.set(room.roomTypeId,(requestedByType.get(room.roomTypeId)??0)+room.count);
    const roomTypeIds=[...requestedByType.keys()],ratePlanIds=[...new Set(dto.rooms.map((r)=>r.ratePlanId))];
    const [roomTypes,ratePlans,inventory,rates,restrictions,promotions,taxSlabs]=await Promise.all([
      this.prisma.hotelRoomType.findMany({where:{propertyId,id:{in:roomTypeIds},isActive:true}}),
      this.prisma.hotelRatePlan.findMany({where:{propertyId,id:{in:ratePlanIds},isActive:true},include:{roomTypes:true,derivedFrom:true}}),
      this.prisma.hotelInventoryDay.findMany({where:{propertyId,roomTypeId:{in:roomTypeIds},date:{in:stayDates!}}}),
      this.prisma.hotelRateDay.findMany({where:{propertyId,roomTypeId:{in:roomTypeIds},date:{in:stayDates!}}}),
      this.prisma.hotelRestrictionDay.findMany({where:{propertyId,roomTypeId:{in:roomTypeIds},ratePlanId:{in:ratePlanIds},date:{gte:stayDates![0]!,lte:dateOnly(dto.checkOut)}}}),
      this.prisma.hotelPromotion.findMany({where:{propertyId,status:'ACTIVE',stayFrom:{lte:stayDates!.at(-1)!},stayTo:{gte:stayDates![0]!},bookingFrom:{lte:new Date()},bookingTo:{gte:new Date()}},orderBy:{priority:'asc'}}),
      this.prisma.hotelAccommodationTaxSlab.findMany({where:{propertyId,effectiveFrom:{lte:stayDates!.at(-1)!},OR:[{effectiveTo:null},{effectiveTo:{gte:stayDates![0]!}}]}}),
    ]);
    if(roomTypes.length!==roomTypeIds.length||ratePlans.length!==ratePlanIds.length)this.invalid('Invalid room type or rate plan');if(!taxSlabs.length)this.invalid('No dated accommodation tax configuration is available');
    const roomTypeMap=new Map(roomTypes.map((v)=>[v.id,v])),planMap=new Map(ratePlans.map((v)=>[v.id,v])),invMap=new Map(inventory.map((v)=>[`${v.roomTypeId}:${this.day(v.date)}`,v])),rateMap=new Map(rates.map((v)=>[`${v.roomTypeId}:${v.ratePlanId}:${this.day(v.date)}`,v])),restrictionMap=new Map(restrictions.map((v)=>[`${v.roomTypeId}:${v.ratePlanId}:${this.day(v.date)}`,v]));
    for(const [roomTypeId,count] of requestedByType)for(const date of stayDates!){const row=invMap.get(`${roomTypeId}:${this.day(date)}`);if(!row||row.stopSell||row.total-row.sold-row.held-row.blocked-row.outOfOrder<count)throw new DomainException(ErrorCode.SOLD_OUT,`Room type is unavailable on ${this.day(date)}`,HttpStatus.CONFLICT);}
    const childPolicy=(property.policies[0]?.childPolicy??{}) as {freeAgeMax?:number};const pricingNights:PricingNightInput[]=[];
    dto.rooms.forEach((selection,selectionIndex)=>{const roomType=roomTypeMap.get(selection.roomTypeId)!,plan=planMap.get(selection.ratePlanId)!;if(!plan.roomTypes.some((link)=>link.roomTypeId===selection.roomTypeId))this.invalid('Rate plan is not sold for the selected room type');if(selection.adults>roomType.maxAdults||selection.childAges.length>roomType.maxChildren||selection.adults+selection.childAges.length>roomType.maxOccupancy)this.invalid('Selected occupancy exceeds room limits');const arrivalRestriction=restrictionMap.get(`${selection.roomTypeId}:${selection.ratePlanId}:${dto.checkIn}`);const departureRestriction=restrictionMap.get(`${selection.roomTypeId}:${selection.ratePlanId}:${dto.checkOut}`);if(arrivalRestriction?.closedToArrival||departureRestriction?.closedToDeparture)throw new DomainException(ErrorCode.RESTRICTION_FAILED,'Arrival or departure is closed',HttpStatus.CONFLICT);if(arrivalRestriction&&stayDates!.length<arrivalRestriction.minStay)throw new DomainException(ErrorCode.RESTRICTION_FAILED,'Minimum stay requirement is not met',HttpStatus.CONFLICT);if(arrivalRestriction?.maxStay&&stayDates!.length>arrivalRestriction.maxStay)throw new DomainException(ErrorCode.RESTRICTION_FAILED,'Maximum stay is exceeded',HttpStatus.CONFLICT);for(let copy=0;copy<selection.count;copy++)for(const date of stayDates!){const day=this.day(date);const restriction=restrictionMap.get(`${selection.roomTypeId}:${selection.ratePlanId}:${day}`);if(restriction?.stopSell)throw new DomainException(ErrorCode.RESTRICTION_FAILED,`Rate plan is stopped on ${day}`,HttpStatus.CONFLICT);let rate=rateMap.get(`${selection.roomTypeId}:${selection.ratePlanId}:${day}`);let basePrice=rate?.basePrice;if((!basePrice||basePrice.lte(0))&&plan.derivedFromRatePlanId){rate=rateMap.get(`${selection.roomTypeId}:${plan.derivedFromRatePlanId}:${day}`);if(rate){basePrice=rate.basePrice;if(plan.adjustmentPercent)basePrice=basePrice.mul(Prisma.Decimal.add(100,plan.adjustmentPercent)).div(100);if(plan.adjustmentAmount)basePrice=basePrice.add(plan.adjustmentAmount);}}if(!rate||!basePrice||basePrice.lte(0))throw new DomainException(ErrorCode.RESTRICTION_FAILED,`No sellable rate on ${day}`,HttpStatus.CONFLICT);pricingNights.push({key:`${selectionIndex}-${copy}`,date:day,roomTypeId:selection.roomTypeId,ratePlanId:selection.ratePlanId,basePrice,extraAdultPrice:rate.extraAdultPrice,extraChildPrice:rate.extraChildPrice,singleOccupancyPrice:rate.singleOccupancyPrice,adults:selection.adults,childAges:selection.childAges,baseOccupancy:roomType.baseOccupancy,childFreeAge:childPolicy.freeAgeMax??5});}});
    const leadDays=Math.floor((stayDates![0]!.valueOf()-Date.now())/DAY_MS);const eligiblePromotions:PricingPromotion[]=promotions.filter((p)=>stayDates!.length>=p.minNights&&(!p.earlyBirdDays||leadDays>=p.earlyBirdDays)&&(!p.lastMinuteDays||leadDays<=p.lastMinuteDays)&&dto.rooms.every((r)=>(!p.roomTypeIds.length||p.roomTypeIds.includes(r.roomTypeId))&&(!p.ratePlanIds.length||p.ratePlanIds.includes(r.ratePlanId)))).map((p)=>({id:p.id,name:p.name,type:p.type,value:p.value,stackable:p.stackable,priority:p.priority}));
    let breakdown;try{breakdown=calculateHotelPrice({nights:pricingNights,promotions:eligiblePromotions,taxSlabs:taxSlabs.map((s)=>({id:s.id,minTariff:s.minTariff,maxTariff:s.maxTariff,rate:s.taxRate,cessRate:s.cessRate,priceIncludesTax:s.priceIncludesTax,effectiveFrom:this.day(s.effectiveFrom),effectiveTo:s.effectiveTo?this.day(s.effectiveTo):null}))});}catch(error){this.invalid((error as Error).message);}
    const fingerprint=createHash('sha256').update(JSON.stringify({inventory:inventory.map((v)=>[v.id,v.version]),rates:rates.map((v)=>[v.id,v.version]),restrictions:restrictions.map((v)=>[v.id,v.version]),promotions:promotions.map((v)=>[v.id,v.updatedAt]),taxSlabs:taxSlabs.map((v)=>v.id),policy:property.policies[0]?.id})).digest('hex');const id=uuidv7();const expiresAt=new Date(Date.now()+this.config.get('HOTEL_QUOTE_TTL_SECONDS',{infer:true})*1000);const signature=this.sign(id,expiresAt,fingerprint,breakdown!.grandTotal);
    await this.prisma.hotelQuote.create({data:{id,businessId:property.businessId,propertyId,request:dto as unknown as Prisma.InputJsonValue,breakdown:breakdown! as unknown as Prisma.InputJsonValue,subtotal:breakdown!.subtotal,discountTotal:breakdown!.discountTotal,taxTotal:breakdown!.taxTotal,feeTotal:breakdown!.feeTotal,grandTotal:breakdown!.grandTotal,signature,rulesFingerprint:fingerprint,expiresAt}});
    const advancePercent=Prisma.Decimal.max(...ratePlans.map((plan)=>plan.prepaymentRequired?plan.advancePercent:new Prisma.Decimal(0)));const advanceAmount=new Prisma.Decimal(breakdown!.grandTotal).mul(advancePercent).div(100).toDecimalPlaces(2);return {quoteId:id,signature,expiresAt,property:{id:property.id,name:property.name,timeZone:property.timeZone},policy:property.policies[0]??null,payment:{mode:advancePercent.gt(0)?'PARTIAL_ADVANCE':'PAY_AT_HOTEL',advancePercent:advancePercent.toFixed(2),advanceAmount:advanceAmount.toFixed(2),balanceAtHotel:new Prisma.Decimal(breakdown!.grandTotal).minus(advanceAmount).toFixed(2)},...breakdown!};
  }
  async verify(id:string,signature:string){const quote=await this.prisma.hotelQuote.findUnique({where:{id}});if(!quote)throw new DomainException(ErrorCode.QUOTE_INVALID,'Quote is missing or expired',HttpStatus.CONFLICT);if(!verifyHotelQuoteSignature(this.secret(),{id,expiresAt:quote.expiresAt,fingerprint:quote.rulesFingerprint,total:quote.grandTotal.toFixed(2)},signature))throw new DomainException(ErrorCode.QUOTE_INVALID,'Quote signature is invalid or expired',HttpStatus.BAD_REQUEST);return {valid:true,quoteId:id,expiresAt:quote.expiresAt,breakdown:quote.breakdown};}
  private sign(id:string,expiresAt:Date,fingerprint:string,total:string){return signHotelQuote(this.secret(),{id,expiresAt,fingerprint,total});}private secret(){return this.config.get('HOTEL_QUOTE_HMAC_SECRET',{infer:true})??this.config.get('JWT_ACCESS_SECRET',{infer:true})!;}
  private day(value:Date){return value.toISOString().slice(0,10);}private invalid(message:string):never{throw new DomainException(ErrorCode.VALIDATION_FAILED,message,HttpStatus.BAD_REQUEST);}private async property(tx:Prisma.TransactionClient,businessId:string,id:string){const value=await tx.hotelProperty.findFirst({where:{id,businessId}});if(!value)throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND,'Property not found',HttpStatus.NOT_FOUND);return value;}
  private mutate<T>(businessId:string,actorId:string,key:string,eventType:string,propertyId:string,payload:unknown,work:(tx:Prisma.TransactionClient)=>Promise<T>):Promise<T>{if(!key)throw new DomainException(ErrorCode.IDEMPOTENCY_KEY_REQUIRED,'Idempotency-Key is required',HttpStatus.BAD_REQUEST);const hash=createHash('sha256').update(JSON.stringify({eventType,payload})).digest('hex');return this.tenants.forTenant(businessId,async(tx)=>{const replay=await tx.idempotencyKey.findUnique({where:{businessId_key:{businessId,key}}});if(replay){if(replay.requestHash!==hash)this.invalid('Idempotency-Key conflict');return replay.responseBody as T;}const result=await work(tx);const json=JSON.parse(JSON.stringify(result)) as Prisma.InputJsonValue;await tx.outboxEvent.create({data:{id:uuidv7(),businessId,eventType,aggregateId:propertyId,payload:{propertyId,actorId}}});await tx.auditLog.create({data:{id:uuidv7(),businessId,actorId,action:eventType,entityType:'hotel_pricing',entityId:propertyId,after:json,requestId:uuidv7()}});await tx.idempotencyKey.create({data:{id:uuidv7(),businessId,key,requestHash:hash,statusCode:200,responseBody:json,expiresAt:new Date(Date.now()+86400000)}});return result;});}
}
