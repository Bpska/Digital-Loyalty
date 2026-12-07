import 'reflect-metadata';
import {readFile,unlink} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';
import {PrismaService} from '../apps/api/src/database/prisma.service';
import {TenantPrismaService} from '../apps/api/src/database/tenant-prisma.service';
import {HotelExtranetService} from '../apps/api/src/modules/hotel/hotel-extranet.service';
import {ConfigService} from '@nestjs/config';
import {HotelPricingService} from '../apps/api/src/modules/hotel/hotel-pricing.service';
import {HotelService} from '../apps/api/src/modules/hotel/hotel.service';
async function main(){
 const env=await readFile('apps/api/.env','utf8');process.env.DATABASE_URL=env.match(/^DATABASE_URL\s*=\s*(.+)$/m)![1]!.trim().replace(/^['"]|['"]$/g,'');
 const db=new PrismaService(),businessId=randomUUID(),actor=randomUUID(),propertyId=randomUUID(),typeId=randomUUID();
 const service=new HotelService(new TenantPrismaService(db));
 let uploadPath='';
 try{
 const upload=await new HotelExtranetService(new TenantPrismaService(db)).uploadMediaFile(businessId,{dataUrl:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl6Wn0AAAAASUVORK5CYII=',filename:'qa.png'});uploadPath='.'+upload.url;assert.ok((await readFile(uploadPath)).length>0);
 await db.user.create({data:{id:actor,name:'Room setup QA',email:`qa-${actor}@example.invalid`}});
 await db.business.create({data:{id:businessId,name:'Temporary room setup QA',slug:`qa-${businessId}`,category:'HOTEL',status:'ACTIVE'}});
 await db.hotelProperty.create({data:{id:propertyId,businessId,name:'Temporary Hotel',slug:`qa-${propertyId}`,addressLine1:'QA road',city:'Test City',state:'Odisha',postalCode:'751024'}});
 await db.hotelRoomType.create({data:{id:typeId,propertyId,name:'QA Double',maxAdults:2,maxOccupancy:2,bedType:'Double',totalRooms:0}});
 await db.hotelInventoryDay.create({data:{id:randomUUID(),businessId,propertyId,roomTypeId:typeId,date:new Date('2027-06-01'),total:0}});
 const legacy=await service.saveRoomSetup(businessId,actor,randomUUID(),propertyId,{mode:'CATEGORY_DETAILS',roomTypeId:typeId,numbers:[],floor:'1',amenityCodes:['WIFI'],media:[]});
 const room=await service.saveRoomSetup(businessId,actor,randomUUID(),propertyId,{mode:'CREATE_ROOMS',roomTypeId:typeId,numbers:['101'],floor:'1',amenityCodes:['WIFI','BATHTUB'],media:[]});
 const details={name:'Edited Category',bedType:'KING',maxAdults:2,maxChildren:0,maxOccupancy:2,baseOccupancy:2};
 const edited=await service.saveCategorySetup(businessId,actor,randomUUID(),propertyId,{roomTypeId:typeId,details,media:[]});
 assert.equal(edited.category.amenities.length,1);assert.equal(edited.category.amenities[0]!.amenity.code,'WIFI');
 assert.deepEqual((await db.hotelRoom.findUniqueOrThrow({where:{id:room.rooms[0]!.id}})).amenityCodes,['WIFI','BATHTUB']);
 const fresh=await service.saveCategorySetup(businessId,actor,randomUUID(),propertyId,{details:{...details,name:'New Category'},media:[]});assert.equal(fresh.category.amenities.length,0);
 console.log('PASS: category saves need no amenities, new categories add no amenities, and editing category details preserves existing room amenities and legacy defaults.');
 }finally{
 if(uploadPath)await unlink(uploadPath);

 for(const model of ['auditLog','outboxEvent','idempotencyKey'] as const)await db[model].deleteMany({where:{businessId}});
 await db.hotelProperty.deleteMany({where:{id:propertyId}});await db.business.deleteMany({where:{id:businessId}});await db.user.deleteMany({where:{id:actor}});await db.$disconnect();console.log('Temporary QA records removed.');
 }
}
main().catch(e=>{console.error(String(e.message).replace(/postgres(?:ql)?:\/\/[^\s`]+/g,'[database URL]'));process.exitCode=1;});
