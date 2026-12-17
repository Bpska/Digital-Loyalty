import { publishBusinessNotification } from '../business-notifications/publish-business-notification';
import { createHash } from 'node:crypto';
import { HttpStatus,Injectable,OnModuleDestroy,OnModuleInit,Optional } from '@nestjs/common';
import { CartFunnelItemType,CartFunnelStatus,HotelBookingStatus,Prisma } from '@prisma/client';
import { ActivityService } from '../activity/activity.service';
import { v7 as uuidv7 } from 'uuid';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';
import { PrismaService } from '../../database/prisma.service';
import { TenantPrismaService } from '../../database/tenant-prisma.service';
import type { ConfirmHotelBookingDto,CreateHotelHoldDto,UpdateHotelBookingStatusDto,CreateBusinessHotelBookingDto,UpdateHotelBookingGuestDto } from './dto/hotel-booking.dto';
import type { CreateHotelQuoteDto } from './dto/hotel-pricing.dto';
import { DAY_MS,dateOnly,datesInRange } from './hotel-ari.rules';
import { canHold,roomDateQuantities } from './hotel-booking.rules';
import { HotelPricingService } from './hotel-pricing.service';
import { calculateWalkInNightlyRates } from './hotel-walkin-pricing';
import { applyHotelSeasonalRate } from './hotel-seasonal-pricing';
import { hotelRoomReadiness } from './hotel-room-readiness';

type LockedInventory={id:string;roomTypeId:string;date:Date;total:number;sold:number;held:number;blocked:number;outOfOrder:number;stopSell:boolean};
@Injectable()
export class HotelBookingService implements OnModuleInit,OnModuleDestroy {
 private expiryTimer?:NodeJS.Timeout;
 constructor(private readonly prisma:PrismaService,private readonly tenants:TenantPrismaService,private readonly pricing:HotelPricingService,@Optional() private readonly activity?:ActivityService){}
 onModuleInit(){if(!this.prisma?.hotelBookingHold)return;this.expiryTimer=setInterval(()=>void this.expireDueHolds(),60_000);this.expiryTimer.unref();void this.expireDueHolds();}
 onModuleDestroy(){if(this.expiryTimer)clearInterval(this.expiryTimer);}

 async createHold(userId:string,key:string,dto:CreateHotelHoldDto){
  this.requireKey(key);await this.pricing.verify(dto.quoteId,dto.signature);
  const quoted=await this.prisma.hotelQuote.findUnique({where:{id:dto.quoteId}});if(!quoted)this.notFound('Quote');
  const freshResult=await this.pricing.quote(quoted.propertyId,quoted.request as unknown as CreateHotelQuoteDto);const fresh=await this.prisma.hotelQuote.findUniqueOrThrow({where:{id:freshResult.quoteId}});
  if(fresh.rulesFingerprint!==quoted.rulesFingerprint||!fresh.grandTotal.equals(quoted.grandTotal))throw new DomainException(ErrorCode.PRICE_CHANGED,'Price or availability rules changed. Review the new quote.',HttpStatus.CONFLICT,{newQuote:freshResult});
  const request=quoted.request as unknown as CreateHotelQuoteDto;const isHourly=request.stayMode==='HOURLY';const checkout=isHourly?new Date(dateOnly(request.checkIn).valueOf()+DAY_MS):dateOnly(request.checkOut);const dates=isHourly?[this.day(dateOnly(request.checkIn))]:datesInRange(request.checkIn,new Date(checkout.valueOf()-DAY_MS).toISOString().slice(0,10)).map((d)=>this.day(d));const required=roomDateQuantities(request,dates);const ids=[...new Set(required.map((v)=>v.roomTypeId))];
  return this.mutate(quoted.businessId,userId,key,'hotel.hold.created',dto,async(tx)=>{
   const [property] = await tx.$queryRaw<Array<{ manualRoomsFull: boolean }>>(Prisma.sql`
     SELECT manual_rooms_full AS "manualRoomsFull" FROM hotel_properties
     WHERE id=${quoted.propertyId}::uuid AND business_id=${quoted.businessId}::uuid FOR SHARE
   `);
   if (property?.manualRoomsFull) throw new DomainException(ErrorCode.SOLD_OUT,'The hotel has paused online room sales.',HttpStatus.CONFLICT);
   const rows=await tx.$queryRaw<LockedInventory[]>(Prisma.sql`SELECT id,room_type_id AS "roomTypeId",date,total,sold,held,blocked,out_of_order AS "outOfOrder",stop_sell AS "stopSell" FROM hotel_inventory_days WHERE business_id=${quoted.businessId}::uuid AND property_id=${quoted.propertyId}::uuid AND room_type_id IN (${Prisma.join(ids)}) AND date>=${dateOnly(request.checkIn)} AND date<${checkout} ORDER BY date,room_type_id FOR UPDATE`);
   const map=new Map(rows.map((r)=>[`${r.roomTypeId}:${this.day(r.date)}`,r]));for(const need of required){const row=map.get(`${need.roomTypeId}:${need.date}`);if(!row||!canHold(row,need.quantity)){void this.activity?.recordServerFunnelTransition({customerId:userId,dedupKey:`hotel-hold-fail:${key}`,cartKey:`hotel:${quoted.propertyId}`,cartItemKey:`hotel:${dto.quoteId}`,businessId:quoted.businessId,itemType:CartFunnelItemType.HOTEL,itemId:quoted.propertyId,itemName:'Hotel Room Stay',amountPaise:Math.round(Number(quoted.grandTotal)*100),stage:CartFunnelStatus.FAILED,eventType:'CHECKOUT_FAILED',reasonCode:'ROOM_UNAVAILABLE',reasonLabel:'Room unavailable'}).catch(()=>{});throw new DomainException(ErrorCode.SOLD_OUT,`Inventory is no longer available on ${need.date}`,HttpStatus.CONFLICT);}}
   const id=uuidv7(),expiresAt=new Date(Date.now()+15*60_000);await tx.hotelBookingHold.create({data:{id,businessId:quoted.businessId,propertyId:quoted.propertyId,customerUserId:userId,quoteId:quoted.id,expiresAt}});
   for(const need of required){const row=map.get(`${need.roomTypeId}:${need.date}`)!;await tx.hotelInventoryDay.update({where:{id:row.id},data:{held:{increment:need.quantity},version:{increment:1}}});await tx.hotelHoldNight.create({data:{id:uuidv7(),businessId:quoted.businessId,holdId:id,inventoryDayId:row.id,roomTypeId:need.roomTypeId,date:dateOnly(need.date),quantity:need.quantity}});}
   return {holdId:id,status:'ACTIVE' as const,expiresAt,quoteId:quoted.id,propertyId:quoted.propertyId,grandTotal:quoted.grandTotal.toFixed(2)};
  }).then((res)=>{void this.activity?.recordServerFunnelTransition({customerId:userId,dedupKey:`hotel-hold:${res.holdId}`,cartKey:`hotel:${quoted.propertyId}`,cartItemKey:`hotel:${dto.quoteId}`,businessId:quoted.businessId,itemType:CartFunnelItemType.HOTEL,itemId:quoted.propertyId,itemName:'Hotel Room Stay',amountPaise:Math.round(Number(quoted.grandTotal)*100),checkoutAttemptId:res.holdId,stage:CartFunnelStatus.CHECKOUT_STARTED,eventType:'CHECKOUT_STARTED'}).catch(()=>{});return res;});
 }

 async confirm(userId:string,key:string,holdId:string,dto:ConfirmHotelBookingDto){
  this.requireKey(key);const found=await this.prisma.hotelBookingHold.findFirst({where:{id:holdId,customerUserId:userId}});if(!found)this.notFound('Booking hold');
  return this.mutate(found.businessId,userId,key,'hotel.booking.confirmed',{holdId,dto},async(tx)=>{
   const locked=await tx.$queryRaw<Array<{id:string;status:string;expiresAt:Date;quoteId:string;propertyId:string}>>(Prisma.sql`SELECT id,status,expires_at AS "expiresAt",quote_id AS "quoteId",property_id AS "propertyId" FROM hotel_booking_holds WHERE id=${holdId}::uuid FOR UPDATE`);const hold=locked[0];if(!hold||hold.status!=='ACTIVE')throw new DomainException(ErrorCode.QUOTE_INVALID,'Booking hold is no longer active',HttpStatus.CONFLICT);if(hold.expiresAt<=new Date()){await this.releaseHold(tx,found.businessId,holdId,'EXPIRED');throw new DomainException(ErrorCode.QUOTE_INVALID,'Booking hold expired',HttpStatus.CONFLICT);}
   const quote=await tx.hotelQuote.findUniqueOrThrow({where:{id:hold.quoteId}});const request=quote.request as unknown as CreateHotelQuoteDto;const nights=await tx.hotelHoldNight.findMany({where:{holdId},orderBy:[{date:'asc'},{roomTypeId:'asc'}]});const invIds=nights.map((n)=>n.inventoryDayId);await tx.$queryRaw(Prisma.sql`SELECT id FROM hotel_inventory_days WHERE id IN (${Prisma.join(invIds)}) ORDER BY date,room_type_id FOR UPDATE`);
   const bookingId=uuidv7(),bookingNumber=`HTL-${new Date().getUTCFullYear()}-${bookingId.replaceAll('-','').slice(-10).toUpperCase()}`;const policy=await tx.hotelPropertyPolicy.findFirst({where:{propertyId:hold.propertyId,isActive:true},orderBy:{version:'desc'}});const breakdown=quote.breakdown as unknown as {nightly:Array<{key:string;date:string;roomTypeId:string;ratePlanId:string}>};const plans=await tx.hotelRatePlan.findMany({where:{id:{in:[...new Set(request.rooms.map((r)=>r.ratePlanId))]}}});const advancePercent=Prisma.Decimal.max(...plans.map((p)=>p.prepaymentRequired?p.advancePercent:new Prisma.Decimal(0)));const advanceAmount=quote.grandTotal.mul(advancePercent).div(100).toDecimalPlaces(2);const paymentRequired=advanceAmount.gt(0);const initialStatus=paymentRequired?'PENDING_PAYMENT' as const:'CONFIRMED' as const;const isHourlyBooking=request.stayMode==='HOURLY';const resolvedArrivalTime=dto.arrivalTime??(isHourlyBooking?request.checkInTime:undefined);
   const booking=await tx.hotelBooking.create({data:{id:bookingId,businessId:found.businessId,propertyId:hold.propertyId,customerUserId:userId,holdId,quoteId:quote.id,bookingNumber,status:initialStatus,channel:'APP',paymentMode:paymentRequired?'PARTIAL_ADVANCE':'PAY_AT_HOTEL',checkIn:dateOnly(request.checkIn),checkOut:isHourlyBooking?dateOnly(request.checkIn):dateOnly(request.checkOut),nightsCount:isHourlyBooking?0:new Set(breakdown.nightly.map((n)=>n.date)).size,guestName:dto.guestName,guestPhone:dto.guestPhone,...(dto.guestEmail?{guestEmail:dto.guestEmail}:{}),...(resolvedArrivalTime?{arrivalTime:resolvedArrivalTime}:{}),...(dto.specialRequests?{specialRequests:dto.specialRequests}:{}),policySnapshot:(policy??{}) as unknown as Prisma.InputJsonValue,priceSnapshot:quote.breakdown as Prisma.InputJsonValue,roomTotal:quote.subtotal,discountTotal:quote.discountTotal,taxTotal:quote.taxTotal,feeTotal:quote.feeTotal,grandTotal:quote.grandTotal,advanceAmount,balanceAmount:quote.grandTotal,...(paymentRequired?{paymentExpiresAt:new Date(Date.now()+30*60_000)}:{})}});
   for(const night of nights){await tx.hotelInventoryDay.update({where:{id:night.inventoryDayId},data:{held:{decrement:night.quantity},sold:{increment:night.quantity},version:{increment:1}}});await tx.hotelBookingNight.create({data:{id:uuidv7(),businessId:found.businessId,bookingId,inventoryDayId:night.inventoryDayId,roomTypeId:night.roomTypeId,date:night.date,quantity:night.quantity}});}
   for(const [index,selection] of request.rooms.entries())for(let copy=0;copy<selection.count;copy++){const key=`${index}-${copy}`;await tx.hotelBookingRoom.create({data:{id:uuidv7(),businessId:found.businessId,bookingId,roomTypeId:selection.roomTypeId,ratePlanId:selection.ratePlanId,adults:selection.adults,childAges:selection.childAges,nightlyBreakdown:breakdown.nightly.filter((n)=>n.key===key) as unknown as Prisma.InputJsonValue}});}
   const roomCount=request.rooms.reduce((sum,room)=>sum+room.count,0);
   await publishBusinessNotification(tx,{businessId:found.businessId,sourceKey:`hotel-booking:${bookingId}`,kind:'HOTEL',title:isHourlyBooking?'New hourly room booking':'New app room booking',message:isHourlyBooking?`${booking.guestName} booked ${roomCount} room(s) for ${request.packHours??3}h hourly stay on ${request.checkIn}${resolvedArrivalTime?` at ${resolvedArrivalTime}`:''}. Booking ${bookingNumber}${paymentRequired?' ? Awaiting advance payment':''}.`:`${booking.guestName} booked ${roomCount} room(s), ${request.checkIn} to ${request.checkOut}. Booking ${bookingNumber}${paymentRequired?' ? Awaiting advance payment':''}.`,actionPath:'/hotel/front-desk/bookings'});
   await tx.hotelBookingHold.update({where:{id:holdId},data:{status:'CONVERTED',convertedAt:new Date()}});await tx.hotelBookingHistory.create({data:{id:uuidv7(),businessId:found.businessId,bookingId,actorId:userId,toStatus:initialStatus,reason:paymentRequired?'Awaiting required advance payment':'Customer confirmed pay-at-hotel booking'}});await this.event(tx,found.businessId,paymentRequired?'notification.booking.payment_required':'notification.booking.confirmed',bookingId,{customerUserId:userId,bookingNumber,advanceAmount:advanceAmount.toFixed(2)});return booking;
  }).then((booking)=>{void this.activity?.recordServerFunnelTransition({customerId:userId,dedupKey:`hotel-booking:${booking.id}:${booking.status}`,cartKey:`hotel:${booking.propertyId}`,cartItemKey:`hotel:${booking.quoteId}`,businessId:found.businessId,itemType:CartFunnelItemType.HOTEL,itemId:booking.propertyId,itemName:`Hotel Booking ${booking.bookingNumber}`,amountPaise:Math.round(Number(booking.grandTotal)*100),checkoutAttemptId:holdId,orderOrBookingId:booking.id,stage:booking.status==='PENDING_PAYMENT'?CartFunnelStatus.PENDING:CartFunnelStatus.COMPLETED,eventType:booking.status==='PENDING_PAYMENT'?'ORDER_SUBMITTED':'BOOKING_CONFIRMED'}).catch(()=>{});return booking;});
 }

 customerBookings(userId:string){return this.prisma.hotelBooking.findMany({where:{customerUserId:userId},include:{property:{select:{id:true,name:true,city:true}},rooms:{include:{assignment:{include:{room:{include:{roomType:true}}}}}}},orderBy:{createdAt:'desc'}})}
 async customerBooking(userId:string,id:string){const value=await this.prisma.hotelBooking.findFirst({where:{id,customerUserId:userId},include:{property:true,rooms:{include:{assignment:{include:{room:{include:{roomType:true}}}}}},history:{orderBy:{createdAt:'asc'}}}});if(!value)this.notFound('Booking');return value;}
   businessBookings(businessId: string, propertyId?: string, status?: string) {
    return this.tenants.forTenant(businessId, async (tx) => {
      return tx.hotelBooking.findMany({
        where: {
          businessId,
          ...(propertyId ? { propertyId } : {}),
          ...(status ? { status: status as HotelBookingStatus } : {})
        },
        include: {
          property: { select: { name: true } },
          rooms: {
            include: {
              assignment: {
                include: {
                  room: {
                    include: {
                      roomType: true
                    }
                  }
                }
              }
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      });
    });
  }
 async businessBooking(businessId:string,id:string){return this.tenants.forTenant(businessId,async(tx)=>{const value=await tx.hotelBooking.findFirst({where:{businessId,id},include:{property:true,rooms:{include:{assignment:{include:{room:{include:{roomType:true}}}}}},inventoryNights:true,history:{orderBy:{createdAt:'asc'}}}});if(!value)this.notFound('Booking');return value;});}

 async extensionQuote(businessId:string,id:string,checkOut:string){
  const booking=await this.businessBooking(businessId,id);
  const request=this.extensionRequest(booking,checkOut);
  await this.tenants.forTenant(businessId,tx=>this.checkExtensionRooms(tx,businessId,id,booking.checkOut,dateOnly(checkOut)));
  const quote=await this.pricing.quote(booking.propertyId,request,{businessId,originalCheckIn:this.day(booking.checkIn)});
  return {...quote,expectedCheckOut:this.day(booking.checkOut),checkOut,additionalNights:Math.round((dateOnly(checkOut).valueOf()-booking.checkOut.valueOf())/DAY_MS),newGrandTotal:booking.grandTotal.add(quote.grandTotal).toFixed(2)};
 }

 async extendStay(businessId:string,actorId:string,key:string,id:string,dto:import('./dto/hotel-booking.dto').ExtendHotelBookingDto){
  return this.mutate(businessId,actorId,key,'hotel.booking.extended',{id,dto},async tx=>{
   await tx.$queryRaw(Prisma.sql`SELECT id FROM hotel_bookings WHERE id=${id}::uuid AND business_id=${businessId}::uuid FOR UPDATE`);
   const booking=await tx.hotelBooking.findFirst({where:{id,businessId},include:{rooms:{orderBy:{id:'asc'}}}});
   if(!booking)this.notFound('Booking');
   const request=this.extensionRequest(booking,dto.checkOut);
   if(this.day(booking.checkOut)!==dto.expectedCheckOut)throw new DomainException(ErrorCode.PRICE_CHANGED,'Checkout date changed. Review a fresh extension quote.',HttpStatus.CONFLICT);
   await this.pricing.verify(dto.quoteId,dto.signature);
   const quote=await tx.hotelQuote.findFirst({where:{id:dto.quoteId,businessId,propertyId:booking.propertyId}});
   // Compare canonical fields: JSONB does not preserve object key order.
   if(!quote||this.extensionRequestKey(quote.request as unknown as CreateHotelQuoteDto)!==this.extensionRequestKey(request))throw new DomainException(ErrorCode.QUOTE_INVALID,'Extension quote does not match this booking and dates',HttpStatus.CONFLICT);
   const freshResult=await this.pricing.quote(booking.propertyId,request,{businessId,originalCheckIn:this.day(booking.checkIn)});
   const fresh=await tx.hotelQuote.findUniqueOrThrow({where:{id:freshResult.quoteId}});
   if(!fresh.grandTotal.equals(quote!.grandTotal)||fresh.rulesFingerprint!==quote!.rulesFingerprint)throw new DomainException(ErrorCode.PRICE_CHANGED,'Rates or availability changed. Review a fresh extension quote.',HttpStatus.CONFLICT);
   const checkout=dateOnly(dto.checkOut),dates=datesInRange(this.day(booking.checkOut),this.day(new Date(checkout.valueOf()-DAY_MS))).map(d=>this.day(d));
   const required=roomDateQuantities(request,dates),ids=[...new Set(required.map(n=>n.roomTypeId))];
   const rows=await tx.$queryRaw<Array<LockedInventory & {day:string}>>(Prisma.sql`SELECT id,room_type_id AS "roomTypeId",date,to_char(date,'YYYY-MM-DD') AS day,total,sold,held,blocked,out_of_order AS "outOfOrder",stop_sell AS "stopSell" FROM hotel_inventory_days WHERE business_id=${businessId}::uuid AND property_id=${booking.propertyId}::uuid AND room_type_id IN (${Prisma.join(ids.map(value=>Prisma.sql`${value}::uuid`))}) AND date>=${this.day(booking.checkOut)}::date AND date<${dto.checkOut}::date ORDER BY date,room_type_id FOR UPDATE`);
   const inventory=new Map(rows.map(r=>[`${r.roomTypeId}:${r.day}`,r]));
   for(const need of required){const row=inventory.get(`${need.roomTypeId}:${need.date}`);if(!row||!canHold(row,need.quantity))throw new DomainException(ErrorCode.SOLD_OUT,`No rooms available on ${need.date}`,HttpStatus.CONFLICT);}
   await this.checkExtensionRooms(tx,businessId,id,booking.checkOut,checkout,true);
   for(const need of required){const row=inventory.get(`${need.roomTypeId}:${need.date}`)!;await tx.hotelInventoryDay.update({where:{id:row.id},data:{sold:{increment:need.quantity},version:{increment:1}}});await tx.hotelBookingNight.create({data:{id:uuidv7(),businessId,bookingId:id,inventoryDayId:row.id,roomTypeId:need.roomTypeId,date:dateOnly(need.date),quantity:need.quantity}});}
   const nightly=(quote!.breakdown as unknown as {nightly:Array<{key:string}>}).nightly;
   for(const [index,room] of booking.rooms.entries())await tx.hotelBookingRoom.update({where:{id:room.id},data:{nightlyBreakdown:[...(Array.isArray(room.nightlyBreakdown)?room.nightlyBreakdown:[]),...nightly.filter(n=>n.key===`${index}-0`)] as Prisma.InputJsonValue}});
   await tx.hotelRoomAssignment.updateMany({where:{businessId,bookingId:id,status:'ACTIVE'},data:{checkOut:checkout}});
   await tx.$queryRaw(Prisma.sql`SELECT id FROM hotel_folios WHERE booking_id=${id}::uuid AND business_id=${businessId}::uuid FOR UPDATE`);
   const folio=await tx.hotelFolio.findFirst({where:{businessId,bookingId:id}});
   if(folio?.status==='CLOSED')throw new DomainException(ErrorCode.VALIDATION_FAILED,'A closed folio cannot be extended',HttpStatus.CONFLICT);
   if(folio){
    await tx.hotelFolioCharge.create({data:{id:uuidv7(),businessId,folioId:folio.id,type:'ACCOMMODATION',description:`Stay extension ${this.day(booking.checkOut)} to ${dto.checkOut}`,quantity:1,unitPrice:quote!.grandTotal.minus(quote!.taxTotal),taxableValue:quote!.grandTotal.minus(quote!.taxTotal),taxAmount:quote!.taxTotal,total:quote!.grandTotal,sourceType:'STAY_EXTENSION',sourceId:quote!.id,postedBy:actorId}});
    await tx.hotelFolio.update({where:{id:folio.id},data:{chargeTotal:{increment:quote!.grandTotal},balance:{increment:quote!.grandTotal},status:'OPEN'}});
   }
   const snapshot=booking.priceSnapshot as Prisma.InputJsonObject;
   const updated=await tx.hotelBooking.update({where:{id},data:{checkOut:checkout,nightsCount:{increment:dates.length},roomTotal:{increment:quote!.subtotal},discountTotal:{increment:quote!.discountTotal},taxTotal:{increment:quote!.taxTotal},feeTotal:{increment:quote!.feeTotal},grandTotal:{increment:quote!.grandTotal},balanceAmount:folio?folio.balance.add(quote!.grandTotal):booking.balanceAmount.add(quote!.grandTotal),...(folio?{paidAmount:folio.paymentTotal}:{}),priceSnapshot:{...snapshot,extensions:[...(Array.isArray(snapshot.extensions)?snapshot.extensions:[]),{quoteId:quote!.id,from:this.day(booking.checkOut),to:dto.checkOut,breakdown:quote!.breakdown}]} as Prisma.InputJsonValue,version:{increment:1}}});
   await tx.hotelBookingHistory.create({data:{id:uuidv7(),businessId,bookingId:id,actorId,fromStatus:booking.status,toStatus:booking.status,reason:`Stay extended from ${this.day(booking.checkOut)} to ${dto.checkOut}; additional charge ${quote!.grandTotal.toFixed(2)}`}});
   return updated;
  });
 }

 private extensionRequest(booking:{status:string;checkIn:Date;checkOut:Date;rooms:Array<{id:string;roomTypeId:string;ratePlanId:string;adults:number;childAges:Prisma.JsonValue}>},checkOut:string):CreateHotelQuoteDto{
  if(!['CONFIRMED','CHECKED_IN'].includes(booking.status))throw new DomainException(ErrorCode.VALIDATION_FAILED,'Only confirmed or checked-in bookings can be extended',HttpStatus.CONFLICT);
  let end:Date;try{end=dateOnly(checkOut);}catch{throw new DomainException(ErrorCode.VALIDATION_FAILED,'Enter a valid checkout date',HttpStatus.BAD_REQUEST);}
  if(end<=booking.checkOut||end.valueOf()-booking.checkOut.valueOf()>30*DAY_MS)throw new DomainException(ErrorCode.VALIDATION_FAILED,'Choose a later checkout date, up to 30 additional nights',HttpStatus.BAD_REQUEST);
  if(!booking.rooms.length)throw new DomainException(ErrorCode.VALIDATION_FAILED,'Booking has no rooms to extend',HttpStatus.CONFLICT);
  return {checkIn:this.day(booking.checkOut),checkOut,rooms:[...booking.rooms].sort((a,b)=>a.id.localeCompare(b.id)).map(r=>({roomTypeId:r.roomTypeId,ratePlanId:r.ratePlanId,count:1,adults:r.adults,childAges:r.childAges as number[]}))};
 }
 private extensionRequestKey(request:CreateHotelQuoteDto){return JSON.stringify([request.checkIn,request.checkOut,request.rooms.map(r=>[r.roomTypeId,r.ratePlanId,r.count,r.adults,r.childAges])]);}
 private async checkExtensionRooms(tx:Prisma.TransactionClient,businessId:string,bookingId:string,start:Date,end:Date,lock=false){
  const assignments=await tx.hotelRoomAssignment.findMany({where:{businessId,bookingId,status:'ACTIVE'}}),ids=assignments.map(a=>a.roomId);
  if(!ids.length)return;
  if(lock)await tx.$queryRaw(Prisma.sql`SELECT id FROM hotel_rooms WHERE id IN (${Prisma.join(ids.map(value=>Prisma.sql`${value}::uuid`))}) ORDER BY id FOR UPDATE`);
  const conflict=await tx.hotelRoomAssignment.findFirst({where:{businessId,roomId:{in:ids},bookingId:{not:bookingId},status:'ACTIVE',checkIn:{lt:end},checkOut:{gt:start}},include:{room:true}});
  if(conflict)throw new DomainException(ErrorCode.SOLD_OUT,`Room ${conflict.room.number} is reserved during the extension. Assign an available room before extending.`,HttpStatus.CONFLICT);
 }

  async createBusinessBooking(businessId: string, actorId: string, key: string, dto: CreateBusinessHotelBookingDto) {
    this.requireKey(key);
    return this.mutate(businessId, actorId, key, 'hotel.business_booking.created', dto, async (tx) => {
      const property = await tx.hotelProperty.findFirst({
        where: { id: dto.propertyId, businessId }
      });
      if (!property) this.notFound('Property');
      const targetBizId = businessId;

      const roomType = await tx.hotelRoomType.findFirst({
        where: { id: dto.roomTypeId, propertyId: dto.propertyId, isActive: true }
      });
      if (!roomType) this.notFound('Room Type');
      const adults = Number(dto.adults || 1);
      const children = Number(dto.children || 0);
      if (adults > roomType.maxAdults || children > roomType.maxChildren || adults + children > roomType.maxOccupancy) {
        throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Guest count exceeds the selected room category capacity', HttpStatus.BAD_REQUEST);
      }

      const linkedPlan = await tx.hotelRoomTypeRatePlan.findFirst({
        where: { roomTypeId: dto.roomTypeId, ratePlan: { isActive: true } },
        include: { ratePlan: true },
        orderBy: { ratePlan: { createdAt: 'asc' } }
      });
      let ratePlan = linkedPlan?.ratePlan ?? await tx.hotelRatePlan.findFirst({
        where: { propertyId: dto.propertyId, isActive: true },
        orderBy: { createdAt: 'asc' }
      });
      if (!ratePlan) {
        let policy = await tx.hotelPropertyPolicy.findFirst({
          where: { propertyId: dto.propertyId }
        });
        if (!policy) {
          policy = await tx.hotelPropertyPolicy.create({
            data: {
              id: uuidv7(),
              propertyId: dto.propertyId,
              name: 'Standard Cancellation Policy',
              version: 1,
              cancellation: {},
              childPolicy: {},
              extraBedPolicy: {},
              paymentPolicy: {},
              idRequirements: {},
              isActive: true
            }
          });
        }
        ratePlan = await tx.hotelRatePlan.create({
          data: {
            id: uuidv7(),
            propertyId: dto.propertyId,
            name: 'Standard Direct Rate',
            cancellationPolicyId: policy.id,
            mealPlan: 'EP',
            refundable: true,
            prepaymentRequired: false,
            advancePercent: new Prisma.Decimal(0),
            isActive: true
          }
        });
      }

      const checkInStr = String(dto.checkIn).slice(0, 10);
      const checkOutStr = String(dto.checkOut).slice(0, 10);
      const checkInDate = dateOnly(checkInStr);
      const checkOutDate = dateOnly(checkOutStr);
      if (checkOutDate <= checkInDate) {
        throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Check-out date must be after check-in date', HttpStatus.BAD_REQUEST);
      }
      if (dto.autoCheckIn && dto.identityVerified !== true) {
        throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Confirm guest ID / KYC verification before instant check-in.', HttpStatus.BAD_REQUEST);
      }
      // Resolve and lock physical inventory before creating a checked-in booking.
      // The row lock serializes competing walk-ins; the overlap check is repeated
      // after the lock so an earlier transaction cannot claim the same room.
      let assignedRoom = null as Awaited<ReturnType<typeof tx.hotelRoom.findFirst>>;
      if (dto.roomId) {
        const requested = await tx.hotelRoom.findFirst({ where: { id: dto.roomId, propertyId: dto.propertyId } });
        if (!requested) {
          throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Selected room was not found in this property', HttpStatus.NOT_FOUND);
        }
        if (requested.roomTypeId !== dto.roomTypeId) {
          throw new DomainException(ErrorCode.VALIDATION_FAILED, `Room #${requested.number} does not belong to the selected room category`, HttpStatus.BAD_REQUEST);
        }
        if (requested.status !== 'ACTIVE' || requested.housekeepingStatus === 'OUT_OF_SERVICE') {
          throw new DomainException(ErrorCode.SOLD_OUT, `Room #${requested.number} is under maintenance or inactive`, HttpStatus.CONFLICT);
        }
        await tx.$queryRaw(Prisma.sql`SELECT id FROM hotel_rooms WHERE id=${requested.id}::uuid FOR UPDATE`);
        const freshRoom = await tx.hotelRoom.findUniqueOrThrow({ where: { id: requested.id } });
        if (dto.autoCheckIn && hotelRoomReadiness(freshRoom) !== 'READY') {
          throw new DomainException(ErrorCode.SOLD_OUT, `Room #${freshRoom.number} must be clean/inspected before instant check-in`, HttpStatus.CONFLICT);
        }
        const overlap = await tx.hotelRoomAssignment.findFirst({
          where: { roomId: freshRoom.id, status: 'ACTIVE', checkIn: { lt: checkOutDate }, checkOut: { gt: checkInDate } },
          select: { id: true }
        });
        if (overlap) {
          throw new DomainException(ErrorCode.SOLD_OUT, `Room #${freshRoom.number} is already reserved or occupied for those dates`, HttpStatus.CONFLICT);
        }
        assignedRoom = freshRoom;
      } else if (dto.autoCheckIn) {
        const roomCandidates = await tx.hotelRoom.findMany({ where: { propertyId: dto.propertyId, roomTypeId: dto.roomTypeId, status: 'ACTIVE', housekeepingStatus: { in: ['CLEAN', 'INSPECTED'] } }, orderBy: { number: 'asc' } });
        for (const candidate of roomCandidates) {
          const locked = await tx.$queryRaw<Array<{ id: string }>>(Prisma.sql`SELECT id FROM hotel_rooms WHERE id=${candidate.id}::uuid AND property_id=${dto.propertyId}::uuid AND status='ACTIVE' AND housekeeping_status IN ('CLEAN','INSPECTED') FOR UPDATE SKIP LOCKED`);
          if (!locked.length || hotelRoomReadiness(candidate) !== 'READY') continue;
          const overlap = await tx.hotelRoomAssignment.findFirst({
            where: { roomId: candidate.id, status: 'ACTIVE', checkIn: { lt: checkOutDate }, checkOut: { gt: checkInDate } },
            select: { id: true }
          });
          if (overlap) continue;
          assignedRoom = candidate;
          break;
        }
      }
      if (dto.autoCheckIn && !assignedRoom) {
        throw new DomainException(ErrorCode.SOLD_OUT, 'No clean, available room exists for this category and date range. The walk-in was not created.', HttpStatus.CONFLICT);
      }
      const nightsCount = Math.round((checkOutDate.getTime() - checkInDate.getTime()) / DAY_MS);
      const configuredRates = await tx.hotelRateDay.findMany({
        where: { propertyId: dto.propertyId, roomTypeId: dto.roomTypeId, ratePlanId: ratePlan.id, date: { gte: checkInDate, lt: checkOutDate } }
      });
      const seasonalRules = await tx.hotelSeasonalPricingRule.findMany({
        where: { propertyId: dto.propertyId, isActive: true, startDate: { lt: checkOutDate }, endDate: { gte: checkInDate }, OR: [{ roomTypeId: null }, { roomTypeId: dto.roomTypeId }] }
      });
      let nightlyBreakdown: Array<{ date: string; amount: number }>;
      try {
        nightlyBreakdown = calculateWalkInNightlyRates({
          checkIn: checkInDate,
          checkOut: checkOutDate,
          description: roomType.description,
          dateRates: configuredRates.map((rate) => ({ date: rate.date, basePrice: Number(rate.basePrice) }))
        }).map(night => ({
          ...night,
          amount: Number(applyHotelSeasonalRate(new Prisma.Decimal(night.amount), dto.roomTypeId, night.date, nightsCount, seasonalRules.map(rule => ({ ...rule, startDate: rule.startDate.toISOString().slice(0, 10), endDate: rule.endDate.toISOString().slice(0, 10) }))).basePrice.toFixed(2)),
        }));
      } catch (error) {
        throw new DomainException(ErrorCode.RESTRICTION_FAILED, error instanceof Error ? error.message : 'No valid room rate is available for these dates', HttpStatus.CONFLICT);
      }
      const total = nightlyBreakdown.reduce((sum, night) => sum.add(new Prisma.Decimal(night.amount)), new Prisma.Decimal(0));
      const advance = new Prisma.Decimal(dto.advanceAmount ?? 0);
      if (advance.lt(0) || advance.gt(total)) {
        throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Advance payment must be between zero and the booking total', HttpStatus.BAD_REQUEST);
      }
      const balance = total.minus(advance);
      const bookingId = uuidv7();
      const bookingNumber = `BK-${new Date().getFullYear()}-${bookingId.replaceAll('-', '').slice(-8).toUpperCase()}`;

      const booking = await tx.hotelBooking.create({
        data: {
          id: bookingId,
          businessId: targetBizId,
          propertyId: dto.propertyId,
          customerUserId: actorId,
          quoteId: uuidv7(),
          bookingNumber,
          status: dto.autoCheckIn ? 'CHECKED_IN' : 'CONFIRMED',
          channel: dto.channel ?? 'WALK_IN',
          paymentMode: advance.gt(0) ? 'PARTIAL_ADVANCE' : 'PAY_AT_HOTEL',
          checkIn: checkInDate,
          checkOut: checkOutDate,
          nightsCount,
          guestName: dto.guestName,
          guestPhone: dto.guestPhone,
          ...(dto.guestEmail ? { guestEmail: dto.guestEmail } : {}),
          ...(dto.specialRequests ? { specialRequests: dto.specialRequests } : {}),
          policySnapshot: {},
          priceSnapshot: { total: total.toFixed(2), advance: advance.toFixed(2), nightly: nightlyBreakdown },
          roomTotal: total,
          discountTotal: new Prisma.Decimal(0),
          taxTotal: new Prisma.Decimal(0),
          feeTotal: new Prisma.Decimal(0),
          grandTotal: total,
          paidAmount: advance,
          balanceAmount: balance,
          advanceAmount: advance
        }
      });

      const bookingRoomId = uuidv7();
      await tx.hotelBookingRoom.create({
        data: {
          id: bookingRoomId,
          businessId: targetBizId,
          bookingId,
          roomTypeId: dto.roomTypeId,
          ratePlanId: ratePlan.id,
          adults,
          childAges: children ? Array(children).fill(null) : [],
          nightlyBreakdown: []
        }
      });

      if (assignedRoom) {
        await tx.hotelRoomAssignment.create({
          data: {
            id: uuidv7(),
            businessId: targetBizId,
            propertyId: dto.propertyId,
            bookingId,
            bookingRoomId,
            roomId: assignedRoom.id,
            checkIn: checkInDate,
            checkOut: checkOutDate,
            status: 'ACTIVE',
            assignedBy: actorId
          }
        });
      }

      const folioId = uuidv7();
      await tx.hotelFolio.create({
        data: {
          id: folioId,
          businessId: targetBizId,
          propertyId: dto.propertyId,
          bookingId,
          folioNumber: `FOL-${bookingNumber.slice(-10)}`,
          chargeTotal: total,
          paymentTotal: advance,
          balance: balance,
          status: balance.lte(0) && advance.gt(0) ? 'SETTLED' : 'OPEN'
        }
      });

      await tx.hotelFolioCharge.create({
        data: {
          id: uuidv7(),
          businessId: targetBizId,
          folioId,
          type: 'ACCOMMODATION',
          description: `Room Booking ${bookingNumber} (${roomType.name})`,
          quantity: nightsCount,
          unitPrice: total.div(nightsCount).toDecimalPlaces(2),
          taxableValue: total,
          taxAmount: new Prisma.Decimal(0),
          total: total,
          sourceType: 'BOOKING',
          sourceId: bookingId,
          postedBy: actorId
        }
      });

      if (advance.gt(0)) {
        await tx.hotelFolioPayment.create({
          data: {
            id: uuidv7(),
            businessId: targetBizId,
            folioId,
            method: (dto.paymentMode as any) || 'CASH',
            amount: advance,
            reference: 'Front Desk advance payment',
            receivedBy: actorId
          }
        });
      }

      if (dto.autoCheckIn) {
        await tx.hotelStay.create({
          data: {
            id: uuidv7(),
            businessId: targetBizId,
            propertyId: dto.propertyId,
            bookingId,
            checkedInBy: actorId,
            identityVerified: Boolean(dto.identityVerified),
            checkedInAt: new Date()
          }
        });
      }

      await tx.hotelBookingHistory.create({
        data: {
          id: uuidv7(),
          businessId: targetBizId,
          bookingId,
          actorId,
          toStatus: dto.autoCheckIn ? 'CHECKED_IN' : 'CONFIRMED',
          reason: dto.autoCheckIn
            ? `Walk-in instant check-in; Room ${assignedRoom!.number} assigned`
            : assignedRoom
              ? `Direct booking created at front desk; Room ${assignedRoom.number} assigned`
              : 'Direct booking created at front desk'
        }
      });

     return tx.hotelBooking.findUnique({
       where: { id: bookingId },
       include: {
         rooms: {
           include: {
             assignment: {
               include: { room: true }
             }
           }
         },
         folio: true
       }
     });
   });
 }
  changeStatus(businessId:string,actorId:string,key:string,id:string,dto:UpdateHotelBookingStatusDto){return this.mutate(businessId,actorId,key,'hotel.booking.status_changed',{id,dto},async(tx)=>{const rows=await tx.$queryRaw<Array<{id:string;status:HotelBookingStatus}>>(Prisma.sql`SELECT id,status FROM hotel_bookings WHERE id=${id}::uuid AND business_id=${businessId}::uuid FOR UPDATE`);const current=rows[0];if(!current)this.notFound('Booking');const allowed:Record<string,HotelBookingStatus[]>={PENDING_PAYMENT:['CANCELLED','EXPIRED'],CONFIRMED:['CANCELLED','NO_SHOW'],CHECKED_OUT:['CLOSED']};if(!allowed[current.status]?.includes(dto.status))throw new DomainException(ErrorCode.VALIDATION_FAILED,`Cannot change ${current.status} to ${dto.status}`,HttpStatus.CONFLICT);if(dto.status==='CANCELLED'){await this.cancelUnpaidFolio(tx,businessId,actorId,id);}if(dto.status==='CANCELLED'||dto.status==='NO_SHOW'||dto.status==='EXPIRED')await this.releaseBooking(tx,businessId,id);const updated=await tx.hotelBooking.update({where:{id},data:{status:dto.status,version:{increment:1},...(dto.status==='CANCELLED'?{cancelledAt:new Date()}:{})}});await tx.hotelBookingHistory.create({data:{id:uuidv7(),businessId,bookingId:id,actorId,fromStatus:current.status,toStatus:dto.status,...(dto.reason?{reason:dto.reason}:{})}});await this.event(tx,businessId,'notification.booking.status_changed',id,{status:dto.status});return updated;});}

 updateGuest(businessId: string, actorId: string, key: string, id: string, dto: UpdateHotelBookingGuestDto) {
   return this.mutate(businessId, actorId, key, 'hotel.booking.guest_updated', { id, dto }, async tx => {
     const guestName = dto.guestName.trim();
     if (guestName.length < 2) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Enter the guest name.', HttpStatus.BAD_REQUEST);
     const updated = await tx.hotelBooking.updateMany({
       where: { id, businessId },
       data: { guestName, guestPhone: dto.guestPhone, ...(dto.guestEmail !== undefined ? { guestEmail: dto.guestEmail } : {}), version: { increment: 1 } },
     });
     if (!updated.count) this.notFound('Booking');
     return { id };
   });
 }

 private async cancelUnpaidFolio(tx:Prisma.TransactionClient,businessId:string,actorId:string,bookingId:string){
  const booking=await tx.hotelBooking.findFirst({where:{id:bookingId,businessId},select:{paidAmount:true}});
  if(!booking)this.notFound('Booking');
  if(booking.paidAmount.gt(0))throw new DomainException(ErrorCode.VALIDATION_FAILED,'This reservation has recorded payments. Process the applicable refund or cancellation settlement before cancelling it.',HttpStatus.CONFLICT);
  const folio=await tx.hotelFolio.findFirst({where:{businessId,bookingId,status:{in:['OPEN','SETTLED']}}});
  if(!folio){await tx.hotelBooking.update({where:{id:bookingId},data:{balanceAmount:new Prisma.Decimal(0)}});return;}
  const payments=await tx.hotelFolioPayment.findMany({where:{businessId,folioId:folio.id},select:{amount:true}});
  const paid=payments.reduce((sum,payment)=>sum.add(payment.amount),new Prisma.Decimal(0));
  if(paid.gt(0))throw new DomainException(ErrorCode.VALIDATION_FAILED,'This reservation has recorded payments. Process the applicable refund or cancellation settlement before cancelling it.',HttpStatus.CONFLICT);
  await tx.hotelFolioCharge.updateMany({where:{businessId,folioId:folio.id,type:'ACCOMMODATION',voidedAt:null},data:{voidedAt:new Date(),voidedBy:actorId,voidReason:'Unpaid reservation cancelled; accommodation charge reversed'}});
  const charges=await tx.hotelFolioCharge.findMany({where:{businessId,folioId:folio.id,voidedAt:null},select:{total:true}});
  const chargeTotal=charges.reduce((sum,charge)=>sum.add(charge.total),new Prisma.Decimal(0));
  const remaining=chargeTotal;
  await tx.hotelFolio.update({where:{id:folio.id},data:{chargeTotal,paymentTotal:paid,balance:remaining,status:remaining.gt(0)?'OPEN':'VOID',...(remaining.gt(0)?{}:{closedAt:new Date()})}});
  await tx.hotelBooking.update({where:{id:bookingId},data:{paidAmount:paid,balanceAmount:remaining}});
 }

 async expireDueHolds(){const due=await this.prisma.hotelBookingHold.findMany({where:{status:'ACTIVE',expiresAt:{lte:new Date()}},select:{id:true,businessId:true},take:100});for(const item of due)try{await this.tenants.forTenant(item.businessId,async(tx)=>{const rows=await tx.$queryRaw<Array<{id:string}>>(Prisma.sql`SELECT id FROM hotel_booking_holds WHERE id=${item.id}::uuid AND status='ACTIVE' FOR UPDATE SKIP LOCKED`);if(rows.length)await this.releaseHold(tx,item.businessId,item.id,'EXPIRED');});}catch{/* retry next minute */}}
 private async releaseHold(tx:Prisma.TransactionClient,businessId:string,holdId:string,status:'EXPIRED'|'RELEASED'){const nights=await tx.hotelHoldNight.findMany({where:{holdId}});for(const night of nights)await tx.hotelInventoryDay.update({where:{id:night.inventoryDayId},data:{held:{decrement:night.quantity},version:{increment:1}}});await tx.hotelBookingHold.update({where:{id:holdId},data:{status,releasedAt:new Date()}});await this.event(tx,businessId,`hotel.hold.${status.toLowerCase()}`,holdId,{holdId});}
 private async releaseBooking(tx:Prisma.TransactionClient,businessId:string,bookingId:string){const nights=await tx.hotelBookingNight.findMany({where:{bookingId}});for(const night of nights){await tx.$queryRaw(Prisma.sql`SELECT id FROM hotel_inventory_days WHERE id=${night.inventoryDayId}::uuid FOR UPDATE`);await tx.hotelInventoryDay.update({where:{id:night.inventoryDayId},data:{sold:{decrement:night.quantity},version:{increment:1}}});}await tx.hotelRoomAssignment.updateMany({where:{businessId,bookingId,status:'ACTIVE'},data:{status:'RELEASED',releasedAt:new Date()}});await this.event(tx,businessId,'hotel.inventory.released',bookingId,{bookingId});}
 private mutate<T>(businessId:string,actorId:string,key:string,eventType:string,payload:unknown,work:(tx:Prisma.TransactionClient)=>Promise<T>){this.requireKey(key);const hash=createHash('sha256').update(JSON.stringify({eventType,payload})).digest('hex');return this.tenants.forTenant(businessId,async(tx)=>{const replay=await tx.idempotencyKey.findUnique({where:{businessId_key:{businessId,key}}});if(replay){if(replay.requestHash!==hash)throw new DomainException(ErrorCode.IDEMPOTENCY_KEY_CONFLICT,'Idempotency-Key was used for another request',HttpStatus.CONFLICT);if(replay.lockedUntil&&replay.lockedUntil>new Date()&&!replay.statusCode)throw new DomainException(ErrorCode.IDEMPOTENCY_KEY_IN_PROGRESS,'Hotel booking operation is in progress. Please wait for confirmation.',HttpStatus.CONFLICT);if(replay.statusCode)return replay.responseBody as T;}await tx.idempotencyKey.create({data:{id:uuidv7(),businessId,key,requestHash:hash,lockedUntil:new Date(Date.now()+30_000),expiresAt:new Date(Date.now()+86_400_000)}});const result=await work(tx),json=JSON.parse(JSON.stringify(result)) as Prisma.InputJsonValue,aggregateId=(result as {id?:string;holdId?:string})?.id??(result as {holdId?:string})?.holdId??businessId;await this.event(tx,businessId,eventType,aggregateId,{actorId});await tx.auditLog.create({data:{id:uuidv7(),businessId,actorId,action:eventType,entityType:'hotel_booking',entityId:aggregateId,after:json,requestId:uuidv7()}});await tx.idempotencyKey.update({where:{businessId_key:{businessId,key}},data:{statusCode:200,responseBody:json,lockedUntil:null}});return result;});}
 private event(tx:Prisma.TransactionClient,businessId:string,eventType:string,aggregateId:string,payload:Prisma.InputJsonObject){return tx.outboxEvent.create({data:{id:uuidv7(),businessId,eventType,aggregateId,payload}})}
 private requireKey(key?:string){if(!key||key.length>128)throw new DomainException(ErrorCode.IDEMPOTENCY_KEY_REQUIRED,'A valid Idempotency-Key header is required',HttpStatus.BAD_REQUEST)}private notFound(name:string):never{throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND,`${name} not found`,HttpStatus.NOT_FOUND)}private day(value:Date){return value.toISOString().slice(0,10);}
}
