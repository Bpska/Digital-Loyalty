import 'reflect-metadata';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../apps/api/src/database/prisma.service';
import { TenantPrismaService } from '../apps/api/src/database/tenant-prisma.service';
import { HotelPricingService } from '../apps/api/src/modules/hotel/hotel-pricing.service';
import { HotelOperationsService } from '../apps/api/src/modules/hotel/hotel-operations.service';
import { HotelBookingService } from '../apps/api/src/modules/hotel/hotel-booking.service';

async function main() {
 const env=await readFile('apps/api/.env','utf8');
 process.env.DATABASE_URL=env.match(/^DATABASE_URL\s*=\s*(.+)$/m)![1]!.trim().replace(/^['"]|['"]$/g,'');
 const db=new PrismaService(),businessId=randomUUID(),userId=randomUUID(),propertyId=randomUUID(),roomTypeId=randomUUID(),policyId=randomUUID(),ratePlanId=randomUUID(),roomId=randomUUID();
 const tenants=new TenantPrismaService(db);
 const pricing=new HotelPricingService(db,tenants,new ConfigService({HOTEL_QUOTE_TTL_SECONDS:900,HOTEL_QUOTE_HMAC_SECRET:'qa-extension-secret'}) as any,{} as any);
 const service=new HotelBookingService(db,tenants,pricing);
 const date=(value:string)=>new Date(`${value}T00:00:00Z`);
 try {
  await db.user.create({data:{id:userId,name:'Temporary extension QA',email:`qa-${userId}@example.invalid`}});
  await db.business.create({data:{id:businessId,name:'Temporary extension QA',slug:`qa-${businessId}`,category:'HOTEL',status:'ACTIVE'}});
  await db.hotelProperty.create({data:{id:propertyId,businessId,name:'Temporary Hotel',slug:`qa-${propertyId}`,addressLine1:'QA road',city:'Test City',state:'Odisha',postalCode:'751024'}});
  await db.hotelPropertyPolicy.create({data:{id:policyId,propertyId,version:1,name:'QA policy',cancellation:{},childPolicy:{},extraBedPolicy:{},paymentPolicy:{},idRequirements:{}}});
  await db.hotelRoomType.create({data:{id:roomTypeId,propertyId,name:'QA Double',maxAdults:2,maxOccupancy:2,bedType:'Double',totalRooms:2}});
  await db.hotelRoom.create({data:{id:roomId,propertyId,roomTypeId,number:'101'}});
  await db.hotelRatePlan.create({data:{id:ratePlanId,propertyId,name:'QA Rate',cancellationPolicyId:policyId,prepaymentRequired:false,roomTypes:{create:{roomTypeId}}}});
  await db.hotelAccommodationTaxSlab.create({data:{id:randomUUID(),businessId,propertyId,name:'QA tax',minTariff:0,taxRate:12,cessRate:0,priceIncludesTax:false,effectiveFrom:date('2026-01-01')}});
  for(const day of ['2027-01-03','2027-01-04','2027-01-05','2027-01-06']){
   await db.hotelInventoryDay.create({data:{id:randomUUID(),businessId,propertyId,roomTypeId,date:date(day),total:2}});
   await db.hotelRateDay.create({data:{id:randomUUID(),businessId,propertyId,roomTypeId,ratePlanId,date:date(day),basePrice:1000}});
  }
  const booking=await service.createBusinessBooking(businessId,userId,randomUUID(),{propertyId,roomTypeId,roomId,channel:'WALK_IN',guestName:'QA Guest',guestPhone:'9876543210',checkIn:'2027-01-01',checkOut:'2027-01-03',totalAmount:2000,advanceAmount:500,autoCheckIn:true,adults:2});
  assert.ok(booking);
  const id=booking!.id;
  const operations=new HotelOperationsService(tenants);
  const dirtyRoomId=randomUUID();
  await db.hotelRoom.create({data:{id:dirtyRoomId,propertyId,roomTypeId,number:'102',housekeepingStatus:'DIRTY'}});
  const slotId=booking!.rooms[0]!.id;
  await assert.rejects(()=>operations.assignRooms(businessId,userId,randomUUID(),id,{assignments:[{bookingRoomId:slotId,roomId:dirtyRoomId}]}),/clean and ready/);
  await assert.rejects(()=>operations.assignRooms(randomUUID(),userId,randomUUID(),id,{assignments:[{bookingRoomId:slotId,roomId}]}));
  await operations.assignRooms(businessId,userId,randomUUID(),id,{assignments:[{bookingRoomId:slotId,roomId}],reason:'Verify existing room allocation'});
  const extraSlot=randomUUID();
  await db.hotelBookingRoom.create({data:{id:extraSlot,businessId,bookingId:id,roomTypeId,ratePlanId,adults:1,childAges:[],nightlyBreakdown:[]}});
  await assert.rejects(()=>operations.assignRooms(businessId,userId,randomUUID(),id,{assignments:[{bookingRoomId:slotId,roomId},{bookingRoomId:extraSlot,roomId}]}),/different physical room/);
  await db.hotelBookingRoom.delete({where:{id:extraSlot}});
  console.log('PASS database allocation: existing assignment, dirty-room rejection, duplicate-room rejection and tenant isolation.');
  await assert.rejects(()=>service.extensionQuote(randomUUID(),id,'2027-01-04'));
  await assert.rejects(()=>service.extensionQuote(businessId,id,'2027-01-03'));
  await assert.rejects(()=>service.extensionQuote(businessId,id,'2027-02-10'));
  const preview=await service.extensionQuote(businessId,id,'2027-01-04');
  assert.equal(preview.additionalNights,1);assert.equal(preview.grandTotal,'1120.00'); // configured accommodation slab applies
  const payload={checkOut:'2027-01-04',expectedCheckOut:preview.expectedCheckOut,quoteId:preview.quoteId,signature:preview.signature};
  const key=randomUUID();
  const result=await service.extendStay(businessId,userId,key,id,payload);
  assert.equal(String(result.grandTotal),'3120');assert.equal(result.nightsCount,3);
  await service.extendStay(businessId,userId,key,id,payload); // retry must not charge twice
  const persisted=await db.hotelBooking.findUniqueOrThrow({where:{id},include:{folio:{include:{charges:true}},roomAssignments:true,inventoryNights:true}});
  assert.equal(persisted.checkOut.toISOString().slice(0,10),'2027-01-04');assert.equal(persisted.paidAmount.toNumber(),500);assert.equal(persisted.balanceAmount.toNumber(),2620);
  assert.equal(persisted.roomAssignments[0]!.checkOut.toISOString().slice(0,10),'2027-01-04');assert.equal(persisted.folio!.chargeTotal.toNumber(),3120);assert.equal(persisted.folio!.balance.toNumber(),2620);assert.equal(persisted.folio!.charges.filter(c=>c.sourceType==='STAY_EXTENSION').length,1);assert.equal(persisted.inventoryNights.length,1);
  await assert.rejects(()=>service.extendStay(businessId,userId,randomUUID(),id,payload));
  const competing=await service.createBusinessBooking(businessId,userId,randomUUID(),{propertyId,roomTypeId,roomId,channel:'PHONE',guestName:'Other QA Guest',guestPhone:'9876543210',checkIn:'2027-01-04',checkOut:'2027-01-06',totalAmount:2000});
  await assert.rejects(()=>service.extensionQuote(businessId,id,'2027-01-05'),/reserved/);
  await db.hotelRoomAssignment.deleteMany({where:{bookingId:competing!.id}});
  const stale=await service.extensionQuote(businessId,id,'2027-01-05');
  await db.hotelRateDay.updateMany({where:{propertyId,date:date('2027-01-04')},data:{basePrice:1500,version:{increment:1}}});
  await assert.rejects(()=>service.extendStay(businessId,userId,randomUUID(),id,{checkOut:'2027-01-05',expectedCheckOut:stale.expectedCheckOut,quoteId:stale.quoteId,signature:stale.signature}),/changed/);
  await db.hotelInventoryDay.updateMany({where:{propertyId,date:date('2027-01-04')},data:{sold:2}});
  await assert.rejects(()=>service.extensionQuote(businessId,id,'2027-01-05'),/unavailable/);
  await db.hotelBooking.update({where:{id},data:{status:'CHECKED_OUT'}});
  await assert.rejects(()=>service.extensionQuote(businessId,id,'2027-01-05'),/Only confirmed/);
  await db.hotelInventoryDay.updateMany({where:{propertyId,date:date('2027-01-04')},data:{sold:0}});
  const unassigned=await service.createBusinessBooking(businessId,userId,randomUUID(),{propertyId,roomTypeId,channel:'PHONE',guestName:'Unassigned QA Guest',guestPhone:'9876543210',checkIn:'2027-01-02',checkOut:'2027-01-04',totalAmount:2000});
  await db.hotelBookingRoom.create({data:{id:randomUUID(),businessId,bookingId:unassigned!.id,roomTypeId,ratePlanId,adults:2,childAges:[],nightlyBreakdown:[]}});
  await db.hotelFolioCharge.deleteMany({where:{folioId:unassigned!.folio!.id}});
  await db.hotelFolio.delete({where:{id:unassigned!.folio!.id}}); // customer-style reservation has no folio until check-in
  const multi=await service.extensionQuote(businessId,unassigned!.id,'2027-01-05');
  assert.equal(multi.grandTotal,'3360.00');
  await service.extendStay(businessId,userId,randomUUID(),unassigned!.id,{checkOut:'2027-01-05',expectedCheckOut:multi.expectedCheckOut,quoteId:multi.quoteId,signature:multi.signature});
  const updatedMulti=await db.hotelBooking.findUniqueOrThrow({where:{id:unassigned!.id},include:{inventoryNights:true,rooms:true}});
  assert.equal(updatedMulti.inventoryNights[0]!.quantity,2);assert.equal(updatedMulti.grandTotal.toNumber(),5360);
  assert.ok(updatedMulti.rooms.every(r=>(r.nightlyBreakdown as any[]).length===1));
  console.log('PASS database: extra-night pricing, configured accommodation GST, booking dates/totals, assignment dates, folio charges/balance, retained payments, retry safety, stale date/rate rejection, room conflict, sold-out rejection, closed stay rejection tenant isolation, and multi-room confirmed reservations without a folio.');
 } finally {
  for(const model of ['hotelFolioCharge','hotelFolioPayment','hotelStay','hotelRoomAssignment','hotelBookingHistory','hotelBookingNight','hotelBookingRoom','hotelFolio','hotelBooking','hotelBookingHold','hotelQuote','auditLog','outboxEvent','idempotencyKey'] as const)await (db[model] as any).deleteMany({where:{businessId}});
  await db.hotelProperty.deleteMany({where:{id:propertyId}});
  await db.business.deleteMany({where:{id:businessId}});await db.user.deleteMany({where:{id:userId}});await db.$disconnect();
  console.log('Temporary hotel test records removed.');
 }
}
main().catch(error=>{console.error('Hotel extension QA failed:',String(error.message).replace(/postgres(?:ql)?:\/\/[^\s`]+/g,'[database URL]'));process.exitCode=1;});
