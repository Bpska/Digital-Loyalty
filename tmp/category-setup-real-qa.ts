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
 const payload={details:{name:'Visual Deluxe',description:'Bright room with a garden view',bedType:'QUEEN',maxAdults:2,maxChildren:1,maxOccupancy:3,baseOccupancy:2,sizeSqft:320,view:'Garden',smoking:false},amenityCodes:['WIFI','BATHTUB'],media:[{url:uploadPath.slice(1),tag:'Bed',caption:'Category bed',isCover:true},{url:'/uploads/hotel/category.mp4',tag:'VIDEO',isCover:false}]};
 const key=randomUUID();const result=await service.saveCategorySetup(businessId,actor,key,propertyId,payload);const categoryId=result.category.id;
 assert.equal(result.category.totalRooms,0);assert.equal(result.category.mediaAssets.length,2);assert.equal(result.category.amenities.length,2);assert.equal(result.category.view,'Garden');assert.equal(result.category.sizeSqft,320);
 await service.saveCategorySetup(businessId,actor,key,propertyId,payload);assert.equal(await db.hotelRoomType.count({where:{propertyId}}),2);
 await assert.rejects(()=>service.saveCategorySetup(businessId,actor,randomUUID(),propertyId,{...payload,details:{...payload.details,name:' visual deluxe '}}),/already exists/);
 await assert.rejects(()=>service.saveCategorySetup(randomUUID(),actor,randomUUID(),propertyId,payload),/not found/);
 await assert.rejects(()=>service.saveCategorySetup(businessId,actor,randomUUID(),propertyId,{...payload,details:{...payload.details,name:'Invalid Capacity',maxOccupancy:9}}),/inconsistent/);
 await assert.rejects(()=>service.saveCategorySetup(businessId,actor,randomUUID(),propertyId,{...payload,details:{...payload.details,name:'Invalid Amenities'},amenityCodes:['INVALID_QA']}),/unavailable/);
 assert.equal(await db.hotelRoomType.count({where:{propertyId}}),2);
 const room=await service.saveRoomSetup(businessId,actor,randomUUID(),propertyId,{mode:'CREATE_ROOMS',roomTypeId:categoryId,numbers:['901'],floor:'9',amenityCodes:['BALCONY'],media:[{url:'/uploads/hotel/own.png',tag:'Bathroom',isCover:true}]});
 const bed=result.category.mediaAssets.find(m=>m.tag==='Bed')!,video=result.category.mediaAssets.find(m=>m.tag==='VIDEO')!;
 const edited=await service.saveCategorySetup(businessId,actor,randomUUID(),propertyId,{...payload,roomTypeId:categoryId,details:{...payload.details,name:'Edited Deluxe'},amenityCodes:['DESK'],media:[{id:bed.id,url:bed.url,tag:'Bed',caption:'Updated category photo',isCover:true}],removeMediaIds:[video.id]});
 assert.equal(edited.category.name,'Edited Deluxe');assert.equal(edited.category.mediaAssets.length,1);assert.equal(edited.category.mediaAssets[0]!.caption,'Updated category photo');assert.equal(edited.category.amenities[0]!.amenity.code,'DESK');assert.equal(edited.category.rooms[0]!.mediaAssets.length,1);assert.deepEqual(edited.category.rooms[0]!.amenityCodes,['BALCONY']);
 await assert.rejects(()=>service.saveCategorySetup(businessId,actor,randomUUID(),propertyId,{...payload,roomTypeId:categoryId,details:{...payload.details,name:'Wrong Media'},media:[{id:room.rooms[0]!.mediaAssets[0]!.id,url:'/uploads/hotel/own.png',tag:'Bed',isCover:true}]}),/Category media/);
 assert.equal((await db.hotelRoomType.findUniqueOrThrow({where:{id:categoryId}})).name,'Edited Deluxe');
 const empty=await service.saveCategorySetup(businessId,actor,randomUUID(),propertyId,{...payload,details:{...payload.details,name:'Empty New Category'},media:[]});assert.equal(empty.category.mediaAssets.length,0);
 const owner=await service.get(businessId,propertyId);const saved=owner.roomTypes.find(t=>t.id===categoryId)!;assert.equal(saved.mediaAssets.length,1);assert.equal(saved.rooms[0]!.mediaAssets.length,1);
 console.log('PASS category setup: complete details, categorized photos/video, amenities, atomic create/edit, safe retries, duplicate name validation, capacity validation, tenant isolation, wrong-media rejection, independent room preservation and empty uploads for new categories.');
 }finally{
 if(uploadPath)await unlink(uploadPath);

 for(const model of ['auditLog','outboxEvent','idempotencyKey'] as const)await db[model].deleteMany({where:{businessId}});
 await db.hotelProperty.deleteMany({where:{id:propertyId}});await db.business.deleteMany({where:{id:businessId}});await db.user.deleteMany({where:{id:actor}});await db.$disconnect();console.log('Temporary QA records removed.');
 }
}
main().catch(e=>{console.error(String(e.message).replace(/postgres(?:ql)?:\/\/[^\s`]+/g,'[database URL]'));process.exitCode=1;});
