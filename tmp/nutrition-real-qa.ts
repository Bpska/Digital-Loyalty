import {CatalogueService} from '../apps/api/src/modules/catalogue/catalogue.service';
import {DiningService} from '../apps/api/src/modules/restaurant/dining.service';
import {ProductSwitchService} from '../apps/api/src/modules/product-switch/product-switch.service';
import { RestaurantService } from '../apps/api/src/modules/restaurant/restaurant.service';
import { TenantPrismaService } from '../apps/api/src/database/tenant-prisma.service';
import { SalonService } from '../apps/api/src/modules/salon/salon.service';
import 'reflect-metadata';
import { readFile } from 'node:fs/promises';
import { randomUUID, randomBytes } from 'node:crypto';
import assert from 'node:assert/strict';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import * as argon2 from 'argon2';
import { PrismaService } from '../apps/api/src/database/prisma.service';
import { StaffPanelsService } from '../apps/api/src/modules/staff-panels/staff-panels.service';
import { IdentityService } from '../apps/api/src/modules/identity/identity.service';
import { AuthGuard } from '../apps/api/src/common/auth/auth.guard';
import { StaffPanelGuard } from '../apps/api/src/common/auth/staff-panel.guard';


async function main(){
 const env=await readFile('apps/api/.env','utf8');process.env.DATABASE_URL=env.match(/^DATABASE_URL\s*=\s*(.+)$/m)![1]!.trim().replace(/^['"]|['"]$/g,'');
 const db=new PrismaService(),businessId=randomUUID(),userId=randomUUID(),branchId=randomUUID();
 try{
  await db.user.create({data:{id:userId,name:'Temporary Dashboard QA',email:`qa-${userId}@example.invalid`}});
  await db.business.create({data:{id:businessId,name:'Temporary Date Dashboard QA',slug:`qa-${businessId}`,category:'CAFE',status:'ACTIVE'}});
  await db.branch.create({data:{id:branchId,businessId,name:'QA Branch',code:'QA',city:'Test City',addressLine1:'QA Road',state:'Odisha',postalCode:'751024',isPrimary:true}});
  const unitId=randomUUID();
  await db.unit.create({data:{id:unitId,businessId,code:'PCS',name:'Piece',decimalPlaces:0}});
  const cacheData=new Map();const cache={get:async(key)=>cacheData.get(key)||null,set:async(key,value)=>{cacheData.set(key,value);},del:async(key)=>{cacheData.delete(key);}};
  const tenant=new TenantPrismaService(db);const catalogue=new CatalogueService(tenant,cache as any);
  const nutrition={basis:'PER_SERVING',nutrients:[{key:'calories',amount:120,unit:'kcal'},{key:'protein',amount:6.25,unit:'g'},{key:'transFat',amount:0,unit:'g'},{key:'vitamins',name:'Vitamin C',amount:12,unit:'mg'}]};
  const created=await catalogue.create(businessId,{name:'Nutrition QA Coffee',kind:'RECIPE',baseUnitId:unitId,tracksStock:false,sellingPrice:'120',menuDetails:{sellingPrice:'120',servingSize:'180 ml',nutrition}});
  const variant=await db.itemVariant.findFirstOrThrow({where:{businessId,itemId:created.id}});
  assert.deepEqual((variant.attributes as any).menu.nutrition,nutrition);
  const dining=new DiningService(db,tenant,cache as any);
  const menu=await dining.menu(businessId,branchId);assert.equal(menu.items[0].nutrition?.nutrients.length,4);assert.equal(menu.items[0].nutrition?.nutrients[2].amount,0);
  const product=new ProductSwitchService(db,tenant,cache as any);
  const before=await product.getProductSwitch(created.id);assert.equal(before.product.nutrition?.nutrients[1].amount,6.25);
  const updated={basis:'PER_100_G',nutrients:[{key:'sodium',amount:20,unit:'mg'}]};
  await catalogue.update(businessId,created.id,{menuDetails:{sellingPrice:'120',nutrition:updated}});
  const after=await product.getProductSwitch(created.id);assert.equal(after.product.nutrition?.basis,'PER_100_G');assert.deepEqual(after.product.nutrition?.nutrients.map(row=>row.key),['sodium']);
  await catalogue.update(businessId,created.id,{menuDetails:{nutrition:{basis:'PER_SERVING',nutrients:[]}}});
  const cleared=await product.getProductSwitch(created.id);assert.equal(cleared.product.nutrition,null);
  console.log('PASS real database: nutrition create/read/edit/clear, customer menu and product details, explicit zero, units, serving basis and cache invalidation.');
 }finally{
  await db.outboxEvent.deleteMany({where:{businessId}});await db.priceListItem.deleteMany({where:{businessId}});await db.itemVariant.deleteMany({where:{businessId}});await db.item.deleteMany({where:{businessId}});await db.priceList.deleteMany({where:{businessId}});await db.unit.deleteMany({where:{businessId}});await db.business.deleteMany({where:{id:businessId}});await db.user.deleteMany({where:{id:userId}});await db.$disconnect();console.log('Temporary nutrition test business and items removed.');
 }
}
main().catch(error=>{console.error('Nutrition QA failed:',error.code||error.name,String(error.message).replace(/postgres(?:ql)?:\/\/[^\s`]+/g,'[database URL]'));process.exitCode=1;});
