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

async function main(){
 const env=await readFile('apps/api/.env','utf8');process.env.DATABASE_URL=env.match(/^DATABASE_URL\s*=\s*(.+)$/m)![1]!.trim().replace(/^['"]|['"]$/g,'');
 const db=new PrismaService();
 try {
 const testBusinesses=await db.business.findMany({where:{name:{in:['Notification QA HOTEL','Notification QA CAFE','Notification QA SALON']},slug:{startsWith:'qa-'}},select:{id:true,slug:true}});
 if(testBusinesses.some(business=>business.slug!==`qa-${business.id}`))throw Error('Unexpected QA business');
  for(const businessId of testBusinesses.map(business=>business.id)){
   await db.$executeRaw`DELETE FROM business_notifications WHERE business_id=${businessId}::uuid`;
   await db.$executeRawUnsafe('DELETE FROM customer_notifications WHERE business_id=$1',businessId);
   await db.$executeRawUnsafe('DELETE FROM salon_bookings WHERE business_id=$1',businessId);
   for(const model of ['hotelFolioCharge','hotelFolioPayment','hotelStay','hotelRoomAssignment','hotelBookingHistory','hotelBookingNight','hotelBookingRoom','hotelFolio','hotelBooking','hotelBookingHold','hotelQuote','kitchenOrderTicketLine','kitchenOrderTicket','discountApplication','billingPayment','salesLine','salesDocument','tableSession','diningTable','kitchenStation','outboxEvent','auditLog','idempotencyKey','priceListItem','itemVariant','item','priceList','unit'] as const)await (db[model] as any).deleteMany({where:{businessId}});
   await db.hotelProperty.deleteMany({where:{businessId}});await db.business.deleteMany({where:{id:businessId}});
  }

 const testUsers=await db.user.findMany({where:{name:'Notification QA',email:{endsWith:'@example.invalid'},memberships:{none:{}}},select:{id:true,email:true}});
 for(const user of testUsers)if(user.email===`qa-${user.id}@example.invalid`)await db.user.delete({where:{id:user.id}});
 console.log('Removed temporary notification QA businesses and users.');
 }finally{await db.$disconnect();}
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
