import 'reflect-metadata';
import { readFile, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../apps/api/src/database/prisma.service';
import { TenantPrismaService } from '../apps/api/src/database/tenant-prisma.service';
import { HotelPricingService } from '../apps/api/src/modules/hotel/hotel-pricing.service';
import {HotelExtranetService} from '../apps/api/src/modules/hotel/hotel-extranet.service';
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
  const analytics=new HotelExtranetService(tenants);
  await db.hotelBooking.update({where:{id:booking!.id},data:{createdAt:new Date('2026-12-02T06:00:00Z')}});
  const sourceRoom=await db.hotelBookingRoom.findFirstOrThrow({where:{bookingId:booking!.id}});
  const {id:sourceId, ...roomData}=sourceRoom;
  await db.hotelBookingRoom.create({data:{...roomData,id:randomUUID(),assignedRoomId:null}});
  await db.hotelFolioPayment.updateMany({where:{businessId},data:{createdAt:new Date('2026-11-29T18:30:00Z')}});
  await db.hotelFolioCharge.updateMany({where:{businessId},data:{createdAt:new Date('2026-12-02T10:00:00Z')}});
  await db.hotelFolioPayment.create({data:{id:randomUUID(),businessId,folioId:booking!.folio!.id,receivedBy:userId,method:'UPI',amount:300.25,createdAt:new Date('2026-12-06T18:29:59Z')}});
  await db.hotelFolioPayment.create({data:{id:randomUUID(),businessId,folioId:booking!.folio!.id,receivedBy:userId,method:'UPI',amount:999,createdAt:new Date('2026-11-29T18:29:59Z')}});
  const secondPropertyId=randomUUID();
  await db.hotelProperty.create({data:{id:secondPropertyId,businessId,name:'Other temporary property',slug:`qa-${secondPropertyId}`,addressLine1:'Other road',city:'Test',state:'Odisha',postalCode:'751024'}});
  for(const [prop,day,amount] of [[propertyId,'2026-11-30',100.15],[propertyId,'2026-12-06',200.2],[propertyId,'2026-11-29',999],[secondPropertyId,'2026-12-01',999]] as const)await db.hotelPropertyExpense.create({data:{id:randomUUID(),propertyId:prop,title:'QA saved expense',category:'UTILITIES',amount,expenseDate:date(day)}});
  const report=await analytics.getWeeklyReport(businessId,propertyId,'2026-12-03');
  assert.equal(report.summary.revenue,800.25);assert.equal(report.summary.expenses,300.35);assert.equal(report.summary.netCash,499.9);
  assert.equal(report.summary.roomsBooked,2);assert.equal(report.summary.reservations,1);
  assert.equal(report.daily.length,7);assert.equal(report.daily[0]!.revenue,500);assert.equal(report.daily[6]!.revenue,300.25);
  assert.equal(report.daily[0]!.expenses,100.15);assert.equal(report.daily[6]!.expenses,200.2);
  assert.equal(report.daily[2]!.roomsBooked,2);assert.equal(report.expenses.length,2);assert.equal(report.payments.length,2);
  assert.equal(report.property.id,propertyId);assert.equal(report.property.name,'Temporary Hotel');assert.equal(report.systemName,'HeyLane');
  const other=await analytics.getWeeklyReport(businessId,secondPropertyId,'2026-12-03');assert.equal(other.summary.revenue,0);assert.equal(other.summary.expenses,999);assert.equal(other.summary.roomsBooked,0);
  await assert.rejects(()=>analytics.getWeeklyReport(randomUUID(),propertyId,'2026-12-03'),/Property not found/);
  await writeFile('tmp/hotel-weekly-report-real.json',JSON.stringify(report,null,2));
  console.log('PASS real database: weekly revenue and expenses reconcile, exact IST boundaries, multi-room booking counts, selected-property separation, foreign-business rejection and complete report payload.');
 } finally {
  for(const model of ['hotelFolioCharge','hotelFolioPayment','hotelStay','hotelRoomAssignment','hotelBookingHistory','hotelBookingNight','hotelBookingRoom','hotelFolio','hotelBooking','hotelBookingHold','hotelQuote','auditLog','outboxEvent','idempotencyKey'] as const)await (db[model] as any).deleteMany({where:{businessId}});
  await db.hotelProperty.deleteMany({where:{businessId}});
  await db.business.deleteMany({where:{id:businessId}});await db.user.deleteMany({where:{id:userId}});await db.$disconnect();
  console.log('Temporary hotel test records removed.');
 }
}
main().catch(error=>{console.error('Hotel weekly report QA failed:',String(error.message).replace(/postgres(?:ql)?:\/\/[^\s`]+/g,'[database URL]'));process.exitCode=1;});
