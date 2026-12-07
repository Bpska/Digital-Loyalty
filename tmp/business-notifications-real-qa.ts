import 'reflect-metadata';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../apps/api/src/database/prisma.service';
import { TenantPrismaService } from '../apps/api/src/database/tenant-prisma.service';
import { BusinessNotificationsService } from '../apps/api/src/modules/business-notifications/business-notifications.service';
import { BusinessNotificationsController } from '../apps/api/src/modules/business-notifications/business-notifications.controller';
import { publishBusinessNotification } from '../apps/api/src/modules/business-notifications/publish-business-notification';
import { HotelPricingService } from '../apps/api/src/modules/hotel/hotel-pricing.service';
import { SalonService } from '../apps/api/src/modules/salon/salon.service';
import { CatalogueService } from '../apps/api/src/modules/catalogue/catalogue.service';
import { RestaurantService } from '../apps/api/src/modules/restaurant/restaurant.service';
import { DiningService } from '../apps/api/src/modules/restaurant/dining.service';

async function main() {
 const env=await readFile('apps/api/.env','utf8');process.env.DATABASE_URL=env.match(/^DATABASE_URL\s*=\s*(.+)$/m)![1]!.trim().replace(/^['"]|['"]$/g,'');
 const db=new PrismaService(),tenants=new TenantPrismaService(db),ownerId=randomUUID(),secondOwner=randomUUID();
 const businesses={HOTEL:randomUUID(),CAFE:randomUUID(),SALON:randomUUID()};
 const notifications=new BusinessNotificationsService(db,tenants);
 const cache={get:async()=>null,set:async()=>{},del:async()=>{},wrap:async(_key,_ttl,fn)=>fn()};
 try {
  await notifications.onModuleInit();
  for(const id of [ownerId,secondOwner])await db.user.create({data:{id,name:'Notification QA',email:`qa-${id}@example.invalid`}});
  for(const [category,id] of Object.entries(businesses))await db.business.create({data:{id,name:`Notification QA ${category}`,slug:`qa-${id}`,category,status:'ACTIVE'}});
  // Real customer mobile hotel's public booking endpoint service.
  const propertyId=randomUUID(),roomTypeId=randomUUID(),policyId=randomUUID(),planId=randomUUID();
  await db.hotelProperty.create({data:{id:propertyId,businessId:businesses.HOTEL,name:'Notification QA hotel',slug:`qa-${propertyId}`,addressLine1:'QA road',city:'Test',state:'Odisha',postalCode:'751024'}});
  await db.hotelPropertyPolicy.create({data:{id:policyId,propertyId,version:1,name:'QA policy',cancellation:{},childPolicy:{},extraBedPolicy:{},paymentPolicy:{},idRequirements:{}}});
  await db.hotelRoomType.create({data:{id:roomTypeId,propertyId,name:'QA Double',maxAdults:2,maxOccupancy:2,bedType:'Double'}});
  await db.hotelRatePlan.create({data:{id:planId,propertyId,name:'QA plan',cancellationPolicyId:policyId,roomTypes:{create:{roomTypeId}}}});
  const pricing=new HotelPricingService(db,tenants,new ConfigService() as any,cache as any);
  const hotelKey=randomUUID();
  const hotelBooking=await pricing.publicBook(propertyId,hotelKey,{guestName:'Mobile hotel guest',guestPhone:'9876543210',checkIn:'2027-01-01',checkOut:'2027-01-03',roomTypeId,tariff:2000});
  const hotelRetry=await pricing.publicBook(propertyId,hotelKey,{guestName:'Mobile hotel guest',guestPhone:'9876543210',checkIn:'2027-01-01',checkOut:'2027-01-03',roomTypeId,tariff:2000});
  assert.equal(hotelRetry.id,hotelBooking.id);
  await assert.rejects(()=>pricing.publicBook(randomUUID(),randomUUID(),{guestName:'Unknown property',guestPhone:'9876543210',checkIn:'2027-01-01',checkOut:'2027-01-03',tariff:2000}));
  const hotelFeed=await notifications.list(businesses.HOTEL,ownerId);
  assert.equal(hotelFeed.unreadCount,1);assert.ok(hotelFeed.notifications[0]!.message.includes(hotelBooking.bookingNumber));assert.equal(hotelFeed.notifications[0]!.kind,'HOTEL');
  // Real customer salon booking, excluding an owner-entered walk-in.
  const salon=new SalonService(db);await salon.onModuleInit();
  const salonDto={businessId:businesses.SALON,customerName:'Mobile salon guest',customerPhone:'9876543210',serviceName:'QA Haircut',amount:100,bookingDate:'2027-01-02',bookingTime:'10:00 AM'};
  await salon.createBooking(salonDto,'MOBILE_APP');await salon.createBooking({...salonDto,customerName:'Walk-in guest'},'WALK_IN');
  const salonFeed=await notifications.list(businesses.SALON,ownerId);
  assert.equal(salonFeed.unreadCount,1);assert.equal(salonFeed.notifications[0]!.kind,'SALON');assert.ok(salonFeed.notifications[0]!.message.includes('QA Haircut'));
  // Real cafe customer order, including retry/idempotency path.
  const branchId=randomUUID(),unitId=randomUUID(),tableId=randomUUID(),cafeId=businesses.CAFE;
  await db.branch.create({data:{id:branchId,businessId:cafeId,name:'QA branch',code:'QA',city:'Test',addressLine1:'QA road',state:'Odisha',postalCode:'751024',isPrimary:true}});
  await db.unit.create({data:{id:unitId,businessId:cafeId,code:'PCS',name:'Piece',decimalPlaces:0}});
  const catalogue=new CatalogueService(tenants,cache as any);
  const item=await catalogue.create(cafeId,{name:'QA Coffee',kind:'RECIPE',baseUnitId:unitId,tracksStock:false,sellingPrice:'100',menuDetails:{sellingPrice:'100',availableChannels:['Dine-in']}});
  const variant=await db.itemVariant.findFirstOrThrow({where:{businessId:cafeId,itemId:item.id}});
  await db.diningTable.create({data:{id:tableId,businessId:cafeId,branchId,code:'QA1',name:'QA 1'}});
  const restaurant=new RestaurantService(tenants),dining=new DiningService(db,tenants,restaurant),orderKey=randomUUID();
  const order={businessId:cafeId,branchId,tableId,customerName:'Mobile cafe guest',items:[{variantId:variant.id,quantity:1}]};
  await dining.submit(ownerId,orderKey,order);await dining.submit(ownerId,orderKey,order);
  const cafeFeed=await notifications.list(cafeId,ownerId);
  assert.equal(cafeFeed.unreadCount,1);assert.equal(cafeFeed.notifications[0]!.kind,'CAFE');assert.ok(cafeFeed.notifications[0]!.message.includes('Mobile cafe guest'));
  // Persist read state independently from popup dismissal and independently per user/business.
  const hotelAlert=hotelFeed.notifications[0]!;
  await notifications.dismiss(businesses.HOTEL,ownerId,hotelAlert.id);
  const dismissed=await notifications.list(businesses.HOTEL,ownerId);assert.equal(dismissed.notifications.length,1);assert.equal(dismissed.notifications[0]!.dismissed,true);assert.equal(dismissed.unreadCount,1);
  await notifications.markRead(businesses.HOTEL,ownerId,[hotelAlert.id]);assert.equal((await notifications.list(businesses.HOTEL,ownerId)).unreadCount,0);
  assert.equal((await notifications.list(businesses.HOTEL,secondOwner)).unreadCount,1);
  await notifications.markRead(cafeId,ownerId,[salonFeed.notifications[0]!.id]);assert.equal((await notifications.list(businesses.SALON,ownerId)).unreadCount,1);
  await notifications.dismiss(cafeId,ownerId,hotelAlert.id);assert.equal((await notifications.list(cafeId,ownerId)).notifications.some(n=>n.id===hotelAlert.id),false);
  const info={businessId:businesses.HOTEL,sourceKey:'test-later-booking',kind:'HOTEL' as const,title:'Later booking',message:'A new booking after the panel was opened',actionPath:'/hotel/front-desk/bookings'};
  await db.$transaction(tx=>publishBusinessNotification(tx,info));await db.$transaction(tx=>publishBusinessNotification(tx,info));
  assert.equal((await notifications.list(businesses.HOTEL,ownerId)).unreadCount,1);
  await assert.rejects(()=>db.$transaction(async tx=>{await publishBusinessNotification(tx,{...info,sourceKey:'rolled-back'});throw new Error('Rollback test');}));
  assert.equal((await notifications.list(businesses.HOTEL,ownerId)).notifications.length,2);
  const controller=new BusinessNotificationsController(notifications);
  assert.throws(()=>controller.list({userId:ownerId,sessionId:'qa',platformRole:'USER',businessId:cafeId,membershipRole:'STAFF'}),/owner access/);
  console.log('PASS real database: mobile hotel booking, mobile cafe order, cafe retry deduplication, mobile salon booking, excluded salon walk-ins, durable history, separate read/dismiss state, new alerts after read, per-user state, business isolation, rollback safety and owner-only endpoint.');
 } finally {
  for(const businessId of Object.values(businesses)){
   await db.$executeRaw`DELETE FROM business_notifications WHERE business_id=${businessId}::uuid`;
   await db.$executeRawUnsafe('DELETE FROM customer_notifications WHERE business_id=$1',businessId);
   await db.$executeRawUnsafe('DELETE FROM salon_bookings WHERE business_id=$1',businessId);
   for(const model of ['hotelFolioCharge','hotelFolioPayment','hotelStay','hotelRoomAssignment','hotelBookingHistory','hotelBookingNight','hotelBookingRoom','hotelFolio','hotelBooking','hotelBookingHold','hotelQuote','kitchenOrderTicketLine','kitchenOrderTicket','discountApplication','billingPayment','salesLine','salesDocument','tableSession','diningTable','kitchenStation','outboxEvent','auditLog','idempotencyKey','priceListItem','itemVariant','item','priceList','unit'] as const)await (db[model] as any).deleteMany({where:{businessId}});
   await db.hotelProperty.deleteMany({where:{businessId}});await db.business.deleteMany({where:{id:businessId}});
  }
  await db.user.deleteMany({where:{id:{in:[ownerId,secondOwner]}}});await db.$disconnect();console.log('Temporary notification test businesses and records removed.');
 }
}
main().catch(error=>{console.error('Notification QA failed:',String(error.message).replace(/postgres(?:ql)?:\/\/[^\s`]+/g,'[database URL]'));process.exitCode=1;});
