import 'reflect-metadata';
import { readFile } from 'node:fs/promises';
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
  assert.ok(booking);const analytics=new HotelExtranetService(tenants);
  await db.hotelRoom.create({data:{id:randomUUID(),propertyId,roomTypeId,number:'102'}});
  await db.hotelBooking.update({where:{id:booking!.id},data:{createdAt:new Date('2027-01-01T05:00:00Z')}});
  await db.hotelFolioPayment.updateMany({where:{businessId},data:{createdAt:new Date('2027-01-01T18:30:00Z')}});
  await db.hotelFolioCharge.updateMany({where:{businessId},data:{createdAt:new Date('2027-01-02T03:00:00Z')}});
  await db.hotelFolioPayment.create({data:{id:randomUUID(),businessId,folioId:booking!.folio!.id,receivedBy:userId,method:'UPI',amount:300,createdAt:new Date('2027-01-01T18:29:59Z')}});
  const period=await analytics.getRevenueAnalytics(businessId,propertyId,'2027-01-02','2027-01-02') as any;
  assert.equal(period.summary.selectedRevenue,500);assert.equal(period.summary.previousRevenue,300);assert.equal(period.summary.adr,1000);assert.equal(period.summary.revpar,500);assert.equal(period.summary.occupiedNights,1);assert.equal(period.summary.occupancyRate,50);assert.equal(period.hourlyTrend[0].revenue,500);assert.equal(period.recentTransactions.length,1);
  const category=await analytics.getRevenueAnalytics(businessId,propertyId,'2027-01-02','2027-01-02',roomTypeId) as any;assert.equal(category.roomTypeBreakdown[0].revenue,500);
  const range=await analytics.getRevenueAnalytics(businessId,propertyId,'2027-01-01','2027-01-02') as any;assert.equal(range.summary.selectedRevenue,800);assert.equal(range.dailyTrend.length,2);
  await assert.rejects(()=>analytics.getRevenueAnalytics(randomUUID(),propertyId,'2027-01-02','2027-01-02'));
  await assert.rejects(()=>analytics.getRevenueAnalytics(businessId,propertyId,'2027-01-03','2027-01-02'));
  const dayKey=(date:Date)=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(date);
  const today=dayKey(new Date());const todayStart=new Date(`${today}T00:00:00+05:30`);const earliest=dayKey(new Date(todayStart.getTime()-6*86400000));
  const currentPaymentId=randomUUID(),olderPaymentId=randomUUID(),historicalPaymentId=randomUUID();
  for(const [id,amount,createdAt] of [[currentPaymentId,111,new Date()],[olderPaymentId,222,new Date(todayStart.getTime()-7*86400000+3600000)],[historicalPaymentId,333,new Date(todayStart.getTime()-30*86400000+3600000)]] as const)await db.hotelFolioPayment.create({data:{id,businessId,folioId:booking!.folio!.id,receivedBy:userId,method:'CASH',amount,createdAt}});
  const front=await analytics.getFrontDeskRevenueAnalytics(businessId,propertyId,earliest,today);
  assert.equal(front.period.earliestDate,earliest);assert.ok(front.recentTransactions.some(t=>t.paymentId===currentPaymentId));assert.ok(!front.recentTransactions.some(t=>t.paymentId===olderPaymentId||t.paymentId===historicalPaymentId));assert.equal(front.summary.previousPeriodAvailable,false);assert.equal(front.summary.previousRevenue,null);assert.equal(front.summary.revGrowthPct,null);
  await assert.rejects(()=>analytics.getFrontDeskRevenueAnalytics(businessId,propertyId,dayKey(new Date(todayStart.getTime()-7*86400000)),today),/seven days/);
  const full=await analytics.getRevenueAnalytics(businessId,propertyId,dayKey(new Date(todayStart.getTime()-30*86400000)),today) as any;assert.ok(full.recentTransactions.some((t:any)=>t.paymentId===olderPaymentId));assert.ok(full.recentTransactions.some((t:any)=>t.paymentId===historicalPaymentId));
  console.log('PASS revenue scopes: Front Desk excludes records older than seven days, hides comparisons outside that window, rejects older requests, and full dashboard history still includes older records.');
  console.log('PASS database revenue: India date boundaries, previous-period comparison, hourly/daily totals, ADR/RevPAR/occupancy, category filter, date-range filtering, tenant isolation and invalid-range rejection.');
 } finally {
  for(const model of ['hotelFolioCharge','hotelFolioPayment','hotelStay','hotelRoomAssignment','hotelBookingHistory','hotelBookingNight','hotelBookingRoom','hotelFolio','hotelBooking','hotelBookingHold','hotelQuote','auditLog','outboxEvent','idempotencyKey'] as const)await (db[model] as any).deleteMany({where:{businessId}});
  await db.hotelProperty.deleteMany({where:{id:propertyId}});
  await db.business.deleteMany({where:{id:businessId}});await db.user.deleteMany({where:{id:userId}});await db.$disconnect();
  console.log('Temporary hotel test records removed.');
 }
}
main().catch(error=>{console.error('Hotel extension QA failed:',String(error.message).replace(/postgres(?:ql)?:\/\/[^\s`]+/g,'[database URL]'));process.exitCode=1;});
