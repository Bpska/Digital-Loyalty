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
 const category=await service.saveRoomSetup(businessId,actor,randomUUID(),propertyId,{mode:'CATEGORY_DETAILS',roomTypeId:typeId,numbers:[],floor:'1',amenityCodes:['WIFI'],media:[{url:'/uploads/hotel/legacy.png',tag:'Bed',caption:'Category default',isCover:true}]});
 const payload={mode:'CREATE_ROOMS' as const,roomTypeId:typeId,numbers:['101','102'],floor:'1',amenityCodes:['WIFI','BATHTUB'],media:[{url:uploadPath.slice(1),tag:'Bed',caption:'Only this batch',isCover:true},{url:'/uploads/hotel/first.mp4',tag:'VIDEO',isCover:false}]};
 const key=randomUUID();const first=await service.saveRoomSetup(businessId,actor,key,propertyId,payload);
 assert.equal(first.rooms.length,2);assert.ok(first.rooms.every(room=>room.usesOwnMedia&&room.mediaAssets.length===2));assert.deepEqual(first.rooms[0]!.amenityCodes,['WIFI','BATHTUB']);
 assert.equal(first.category.mediaAssets.length,1);assert.equal(first.category.mediaAssets[0]!.url,'/uploads/hotel/legacy.png');assert.equal(first.category.amenities.length,1);
 assert.notEqual(first.rooms[0]!.mediaAssets[0]!.id,first.rooms[1]!.mediaAssets[0]!.id);
 await service.saveRoomSetup(businessId,actor,key,propertyId,payload);assert.equal(await db.hotelRoom.count({where:{propertyId}}),2);assert.equal(await db.propertyMediaAsset.count({where:{propertyId}}),5);
 const empty=await service.saveRoomSetup(businessId,actor,randomUUID(),propertyId,{...payload,numbers:['103'],media:[]});assert.ok(empty.rooms[0]!.usesOwnMedia);assert.equal(empty.rooms[0]!.mediaAssets.length,0);
 const different=await service.saveRoomSetup(businessId,actor,randomUUID(),propertyId,{...payload,numbers:['104'],media:[{url:'/uploads/hotel/different.png',tag:'Bathroom',isCover:true}]});assert.equal(different.rooms[0]!.mediaAssets[0]!.url,'/uploads/hotel/different.png');
 const same=await service.saveRoomSetup(businessId,actor,randomUUID(),propertyId,{...payload,numbers:['105'],media:[payload.media[0]!]});assert.equal(same.rooms[0]!.mediaAssets[0]!.url,uploadPath.slice(1));
 await assert.rejects(()=>service.saveRoomSetup(businessId,actor,randomUUID(),propertyId,{...payload,numbers:['107'],media:[{id:first.rooms[0]!.mediaAssets[0]!.id,url:uploadPath.slice(1),tag:'Bed',isCover:true}]}),/new room/);
 const room=first.rooms[0]!;const edited=await service.saveRoomSetup(businessId,actor,randomUUID(),propertyId,{...payload,mode:'EDIT_ROOM',roomId:room.id,numbers:['101'],media:room.mediaAssets.filter(m=>m.tag==='VIDEO').map(m=>({id:m.id,url:m.url,tag:m.tag,isCover:false})),removeMediaIds:room.mediaAssets.filter(m=>m.tag!=='VIDEO').map(m=>m.id)});
 assert.equal(edited.room!.mediaAssets.length,1);assert.equal(await db.propertyMediaAsset.count({where:{roomId:first.rooms[1]!.id}}),2);
 const single=await service.createRoom(businessId,actor,randomUUID(),propertyId,{number:'106',roomTypeId:typeId,floor:'2'});assert.ok(single.usesOwnMedia);assert.equal(await db.propertyMediaAsset.count({where:{roomId:single.id}}),0);
 const fetched=await service.get(businessId,propertyId);assert.ok(fetched.roomTypes[0]!.rooms.every(r=>r.usesOwnMedia));assert.equal(fetched.roomTypes[0]!.rooms.find(r=>r.number==='103')!.mediaAssets.length,0);assert.equal(fetched.roomTypes[0]!.mediaAssets.length,1);
 assert.equal((await db.hotelInventoryDay.findFirstOrThrow({where:{propertyId}})).total,6);
 const pricing=new HotelPricingService(db,new TenantPrismaService(db),new ConfigService({HOTEL_QUOTE_TTL_SECONDS:900,HOTEL_QUOTE_HMAC_SECRET:'qa-room-media-secret'}) as any,{wrap:async(_key:unknown,_ttl:unknown,work:()=>Promise<unknown>)=>work()} as any);
 const publicProperty=await pricing.publicProperty(propertyId);assert.ok(publicProperty!.roomTypes[0]!.mediaAssets.some(m=>m.url==='/uploads/hotel/different.png'));
 console.log('PASS customer read: room photos remain available in the category gallery returned to the app.');
 console.log('PASS: new room media stays separate, blank room does not inherit category media, different and repeated uploads allowed, per-room deletion isolation, batch isolation, retries, existing media ID rejection, single-room creation, category preservation and inventory counts.');
 }finally{
 if(uploadPath)await unlink(uploadPath);

 for(const model of ['auditLog','outboxEvent','idempotencyKey'] as const)await db[model].deleteMany({where:{businessId}});
 await db.hotelProperty.deleteMany({where:{id:propertyId}});await db.business.deleteMany({where:{id:businessId}});await db.user.deleteMany({where:{id:actor}});await db.$disconnect();console.log('Temporary QA records removed.');
 }
}
main().catch(e=>{console.error(String(e.message).replace(/postgres(?:ql)?:\/\/[^\s`]+/g,'[database URL]'));process.exitCode=1;});
