import { createHash } from 'node:crypto';
import { HttpStatus,Injectable,OnModuleDestroy,OnModuleInit,Optional } from '@nestjs/common';
import { CartFunnelItemType,CartFunnelStatus,HotelBookingStatus,Prisma } from '@prisma/client';
import { ActivityService } from '../activity/activity.service';
import { v7 as uuidv7 } from 'uuid';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';
import { PrismaService } from '../../database/prisma.service';
import { TenantPrismaService } from '../../database/tenant-prisma.service';
import type { ConfirmHotelBookingDto,CreateHotelHoldDto,UpdateHotelBookingStatusDto,CreateBusinessHotelBookingDto } from './dto/hotel-booking.dto';
import type { CreateHotelQuoteDto } from './dto/hotel-pricing.dto';
import { DAY_MS,dateOnly,datesInRange } from './hotel-ari.rules';
import { canHold,roomDateQuantities } from './hotel-booking.rules';
import { HotelPricingService } from './hotel-pricing.service';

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
  const request=quoted.request as unknown as CreateHotelQuoteDto;const checkout=dateOnly(request.checkOut);const dates=datesInRange(request.checkIn,new Date(checkout.valueOf()-DAY_MS).toISOString().slice(0,10)).map((d)=>this.day(d));const required=roomDateQuantities(request,dates);const ids=[...new Set(required.map((v)=>v.roomTypeId))];
  return this.mutate(quoted.businessId,userId,key,'hotel.hold.created',dto,async(tx)=>{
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
   const bookingId=uuidv7(),bookingNumber=`HTL-${new Date().getUTCFullYear()}-${bookingId.replaceAll('-','').slice(-10).toUpperCase()}`;const policy=await tx.hotelPropertyPolicy.findFirst({where:{propertyId:hold.propertyId,isActive:true},orderBy:{version:'desc'}});const breakdown=quote.breakdown as unknown as {nightly:Array<{key:string;date:string;roomTypeId:string;ratePlanId:string}>};const plans=await tx.hotelRatePlan.findMany({where:{id:{in:[...new Set(request.rooms.map((r)=>r.ratePlanId))]}}});const advancePercent=Prisma.Decimal.max(...plans.map((p)=>p.prepaymentRequired?p.advancePercent:new Prisma.Decimal(0)));const advanceAmount=quote.grandTotal.mul(advancePercent).div(100).toDecimalPlaces(2);const paymentRequired=advanceAmount.gt(0);const initialStatus=paymentRequired?'PENDING_PAYMENT' as const:'CONFIRMED' as const;
   const booking=await tx.hotelBooking.create({data:{id:bookingId,businessId:found.businessId,propertyId:hold.propertyId,customerUserId:userId,holdId,quoteId:quote.id,bookingNumber,status:initialStatus,channel:'APP',paymentMode:paymentRequired?'PARTIAL_ADVANCE':'PAY_AT_HOTEL',checkIn:dateOnly(request.checkIn),checkOut:dateOnly(request.checkOut),nightsCount:new Set(breakdown.nightly.map((n)=>n.date)).size,guestName:dto.guestName,guestPhone:dto.guestPhone,...(dto.guestEmail?{guestEmail:dto.guestEmail}:{}),...(dto.arrivalTime?{arrivalTime:dto.arrivalTime}:{}),...(dto.specialRequests?{specialRequests:dto.specialRequests}:{}),policySnapshot:(policy??{}) as unknown as Prisma.InputJsonValue,priceSnapshot:quote.breakdown as Prisma.InputJsonValue,roomTotal:quote.subtotal,discountTotal:quote.discountTotal,taxTotal:quote.taxTotal,feeTotal:quote.feeTotal,grandTotal:quote.grandTotal,advanceAmount,balanceAmount:quote.grandTotal,...(paymentRequired?{paymentExpiresAt:new Date(Date.now()+30*60_000)}:{})}});
   for(const night of nights){await tx.hotelInventoryDay.update({where:{id:night.inventoryDayId},data:{held:{decrement:night.quantity},sold:{increment:night.quantity},version:{increment:1}}});await tx.hotelBookingNight.create({data:{id:uuidv7(),businessId:found.businessId,bookingId,inventoryDayId:night.inventoryDayId,roomTypeId:night.roomTypeId,date:night.date,quantity:night.quantity}});}
   for(const [index,selection] of request.rooms.entries())for(let copy=0;copy<selection.count;copy++){const key=`${index}-${copy}`;await tx.hotelBookingRoom.create({data:{id:uuidv7(),businessId:found.businessId,bookingId,roomTypeId:selection.roomTypeId,ratePlanId:selection.ratePlanId,adults:selection.adults,childAges:selection.childAges,nightlyBreakdown:breakdown.nightly.filter((n)=>n.key===key) as unknown as Prisma.InputJsonValue}});}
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

  async createBusinessBooking(businessId: string, actorId: string, key: string, dto: CreateBusinessHotelBookingDto) {
    this.requireKey(key);
    return this.mutate(businessId, actorId, key, 'hotel.business_booking.created', dto, async (tx) => {
      const property = await tx.hotelProperty.findFirst({
        where: { id: dto.propertyId, businessId }
      });
      if (!property) this.notFound('Property');
      const targetBizId = businessId;

      const roomType = await tx.hotelRoomType.findFirst({
        where: { id: dto.roomTypeId, propertyId: dto.propertyId }
      });
      if (!roomType) this.notFound('Room Type');

      let ratePlan = await tx.hotelRatePlan.findFirst({
        where: { propertyId: dto.propertyId, isActive: true }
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
      const diffTime = Math.abs(checkOutDate.getTime() - checkInDate.getTime());
      const nightsCount = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));

      const total = new Prisma.Decimal(dto.totalAmount || 0);
      const advance = new Prisma.Decimal(dto.advanceAmount || 0);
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
          channel: (dto.channel as any) || 'DIRECT',
          paymentMode: advance.gt(0) ? 'PARTIAL_ADVANCE' : 'PAY_AT_HOTEL',
          checkIn: checkInDate,
          checkOut: checkOutDate,
          nightsCount,
          guestName: dto.guestName,
          guestPhone: dto.guestPhone,
          ...(dto.guestEmail ? { guestEmail: dto.guestEmail } : {}),
          ...(dto.specialRequests ? { specialRequests: dto.specialRequests } : {}),
          policySnapshot: {},
          priceSnapshot: { total: total.toFixed(2), advance: advance.toFixed(2) },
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
          adults: Number(dto.adults || 1),
          childAges: dto.children ? Array(Number(dto.children)).fill(6) : [],
          nightlyBreakdown: []
        }
      });

      if (dto.roomId) {
        await tx.hotelRoomAssignment.create({
          data: {
            id: uuidv7(),
            businessId: targetBizId,
            propertyId: dto.propertyId,
            bookingId,
            bookingRoomId,
            roomId: dto.roomId,
            checkIn: checkInDate,
            checkOut: checkOutDate,
            status: 'ACTIVE',
            assignedBy: actorId
          }
        });
        if (dto.autoCheckIn) {
          await tx.hotelRoom.update({
            where: { id: dto.roomId },
            data: { housekeepingStatus: 'CLEAN' }
          });
        }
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
            identityVerified: true,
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
          reason: dto.autoCheckIn ? 'Walk-in instant check-in' : 'Direct booking created at front desk'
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
  changeStatus(businessId:string,actorId:string,key:string,id:string,dto:UpdateHotelBookingStatusDto){return this.mutate(businessId,actorId,key,'hotel.booking.status_changed',{id,dto},async(tx)=>{const rows=await tx.$queryRaw<Array<{id:string;status:HotelBookingStatus}>>(Prisma.sql`SELECT id,status FROM hotel_bookings WHERE id=${id}::uuid AND business_id=${businessId}::uuid FOR UPDATE`);const current=rows[0];if(!current)this.notFound('Booking');const allowed:Record<string,HotelBookingStatus[]>={PENDING_PAYMENT:['CANCELLED','EXPIRED'],CONFIRMED:['CANCELLED','NO_SHOW'],CHECKED_OUT:['CLOSED']};if(!allowed[current.status]?.includes(dto.status))throw new DomainException(ErrorCode.VALIDATION_FAILED,`Cannot change ${current.status} to ${dto.status}`,HttpStatus.CONFLICT);if(dto.status==='CANCELLED'||dto.status==='NO_SHOW'||dto.status==='EXPIRED')await this.releaseBooking(tx,businessId,id);const updated=await tx.hotelBooking.update({where:{id},data:{status:dto.status,version:{increment:1},...(dto.status==='CANCELLED'?{cancelledAt:new Date()}:{})}});await tx.hotelBookingHistory.create({data:{id:uuidv7(),businessId,bookingId:id,actorId,fromStatus:current.status,toStatus:dto.status,...(dto.reason?{reason:dto.reason}:{})}});await this.event(tx,businessId,'notification.booking.status_changed',id,{status:dto.status});return updated;});}

 async expireDueHolds(){const due=await this.prisma.hotelBookingHold.findMany({where:{status:'ACTIVE',expiresAt:{lte:new Date()}},select:{id:true,businessId:true},take:100});for(const item of due)try{await this.tenants.forTenant(item.businessId,async(tx)=>{const rows=await tx.$queryRaw<Array<{id:string}>>(Prisma.sql`SELECT id FROM hotel_booking_holds WHERE id=${item.id}::uuid AND status='ACTIVE' FOR UPDATE SKIP LOCKED`);if(rows.length)await this.releaseHold(tx,item.businessId,item.id,'EXPIRED');});}catch{/* retry next minute */}}
 private async releaseHold(tx:Prisma.TransactionClient,businessId:string,holdId:string,status:'EXPIRED'|'RELEASED'){const nights=await tx.hotelHoldNight.findMany({where:{holdId}});for(const night of nights)await tx.hotelInventoryDay.update({where:{id:night.inventoryDayId},data:{held:{decrement:night.quantity},version:{increment:1}}});await tx.hotelBookingHold.update({where:{id:holdId},data:{status,releasedAt:new Date()}});await this.event(tx,businessId,`hotel.hold.${status.toLowerCase()}`,holdId,{holdId});}
 private async releaseBooking(tx:Prisma.TransactionClient,businessId:string,bookingId:string){const nights=await tx.hotelBookingNight.findMany({where:{bookingId}});for(const night of nights){await tx.$queryRaw(Prisma.sql`SELECT id FROM hotel_inventory_days WHERE id=${night.inventoryDayId}::uuid FOR UPDATE`);await tx.hotelInventoryDay.update({where:{id:night.inventoryDayId},data:{sold:{decrement:night.quantity},version:{increment:1}}});}await this.event(tx,businessId,'hotel.inventory.released',bookingId,{bookingId});}
 private mutate<T>(businessId:string,actorId:string,key:string,eventType:string,payload:unknown,work:(tx:Prisma.TransactionClient)=>Promise<T>){this.requireKey(key);const hash=createHash('sha256').update(JSON.stringify({eventType,payload})).digest('hex');return this.tenants.forTenant(businessId,async(tx)=>{const replay=await tx.idempotencyKey.findUnique({where:{businessId_key:{businessId,key}}});if(replay){if(replay.requestHash!==hash)throw new DomainException(ErrorCode.IDEMPOTENCY_KEY_CONFLICT,'Idempotency-Key was used for another request',HttpStatus.CONFLICT);if(replay.lockedUntil&&replay.lockedUntil>new Date()&&!replay.statusCode)throw new DomainException(ErrorCode.IDEMPOTENCY_KEY_IN_PROGRESS,'Hotel booking operation is in progress. Please wait for confirmation.',HttpStatus.CONFLICT);if(replay.statusCode)return replay.responseBody as T;}await tx.idempotencyKey.create({data:{id:uuidv7(),businessId,key,requestHash:hash,lockedUntil:new Date(Date.now()+30_000),expiresAt:new Date(Date.now()+86_400_000)}});const result=await work(tx),json=JSON.parse(JSON.stringify(result)) as Prisma.InputJsonValue,aggregateId=(result as {id?:string;holdId?:string})?.id??(result as {holdId?:string})?.holdId??businessId;await this.event(tx,businessId,eventType,aggregateId,{actorId});await tx.auditLog.create({data:{id:uuidv7(),businessId,actorId,action:eventType,entityType:'hotel_booking',entityId:aggregateId,after:json,requestId:uuidv7()}});await tx.idempotencyKey.update({where:{businessId_key:{businessId,key}},data:{statusCode:200,responseBody:json,lockedUntil:null}});return result;});}
 private event(tx:Prisma.TransactionClient,businessId:string,eventType:string,aggregateId:string,payload:Prisma.InputJsonObject){return tx.outboxEvent.create({data:{id:uuidv7(),businessId,eventType,aggregateId,payload}})}
 private requireKey(key?:string){if(!key||key.length>128)throw new DomainException(ErrorCode.IDEMPOTENCY_KEY_REQUIRED,'A valid Idempotency-Key header is required',HttpStatus.BAD_REQUEST)}private notFound(name:string):never{throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND,`${name} not found`,HttpStatus.NOT_FOUND)}private day(value:Date){return value.toISOString().slice(0,10);}
}
