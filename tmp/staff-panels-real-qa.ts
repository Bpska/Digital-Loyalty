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
 const db=new PrismaService();const panels=new StaffPanelsService(db);await panels.onModuleInit();await new SalonService(db).onModuleInit();
 const businessId=randomUUID(),ownerId=randomUUID();let staffId:string|undefined;
 const password=randomBytes(18).toString('base64url');const email=`salon-staff-${randomUUID()}@example.invalid`;
 const config=new ConfigService({JWT_ACCESS_SECRET:randomBytes(48).toString('hex'),JWT_ISSUER:'staff-qa',JWT_AUDIENCE:'staff-qa',ACCESS_TOKEN_TTL_SECONDS:120,WEB_REFRESH_TTL_DAYS:1,MOBILE_REFRESH_TTL_DAYS:1});const jwt=new JwtService();
 const identity=new IdentityService(db,jwt,config as any,{} as any);const auth=new AuthGuard(new Reflector(),jwt,config as any,db);const scope=new StaffPanelGuard(db);
 const principal={userId:ownerId,sessionId:randomUUID(),businessId,membershipRole:'OWNER',platformRole:'NONE'};
 const check=async(token:string,url:string,method='GET',body?:any)=>{
  const req:any={headers:{authorization:`Bearer ${token}`},context:{},url,method,body,query:{}};const ctx:any={getHandler:()=>function handler(){},getClass:()=>class Controller{},switchToHttp:()=>({getRequest:()=>req})};
  await auth.canActivate(ctx);await scope.canActivate(ctx);return req.context.principal;
 };
 try{
  await db.user.create({data:{id:ownerId,name:'Temporary QA Owner',email:`owner-${ownerId}@example.invalid`}});
  await db.business.create({data:{id:businessId,name:'Temporary staff QA salon',slug:`qa-${businessId}`,category:'SALON',status:'ACTIVE'}});
  await db.membership.create({data:{id:randomUUID(),businessId,userId:ownerId,role:'OWNER'}});
  assert.equal((await panels.list(principal)).length,0);const options=await panels.options(principal);assert.equal(options.sections.length,7);
  const dto={staffName:'Temporary Cashier',panelName:'Cashier Panel',email,password,roleTag:'CASHIER',allowedItems:['salon-payments-all']};
  await panels.save(principal,dto);const list=await panels.list(principal);assert.equal(list.length,1);staffId=list[0].userId;
  assert.equal('password' in list[0],false);assert.equal('passwordHash' in list[0],false);
  const stored=await db.user.findUniqueOrThrow({where:{id:staffId}});assert.notEqual(stored.passwordHash,password);assert(await argon2.verify(stored.passwordHash!,password));
  console.log('PASS database panel save, correct business membership and hashed password; no demo records.');
  await assert.rejects(()=>identity.login({email,password:'salon123'} as any,{}));
  const signed=await identity.login({email,password,platform:'WEB',deviceId:'staff-qa'} as any,{});assert.deepEqual(signed.user.staffPanel?.allowedPaths,['/salon/payments']);
  const me=await identity.me(staffId!,businessId);assert.deepEqual(me.staffPanel?.allowedPaths,['/salon/payments']);
  await check(signed.tokens.accessToken,'/api/v1/business/salon/payments');
  await assert.rejects(()=>check(signed.tokens.accessToken,'/api/v1/business/salon/bookings'));
  await assert.rejects(()=>check(signed.tokens.accessToken,'/api/v1/tenancy/staff-panels'));
  await assert.rejects(()=>check('mock-owner','/api/v1/business/salon/payments'));
  assert.deepEqual(await new SalonService(db).listPayments(businessId),[]);assert.deepEqual(await new SalonService(db).listBookings(businessId),[]);assert.deepEqual(await new SalonService(db).listStaff(businessId),[]);
  console.log('PASS real password login, persisted permissions, allowed API access and denied unassigned APIs.');
  await assert.rejects(()=>panels.save(principal,{...dto,staffName:'Duplicate'}));
  assert.equal((await panels.list(principal)).length,1);
  await assert.rejects(()=>panels.save({...principal,businessId:randomUUID()}, {...dto,allowedItems:['salon-bookings-all']},list[0].id));
  await panels.save(principal,{...dto,allowedItems:['salon-bookings-all'],password:undefined},list[0].id);
  await check(signed.tokens.accessToken,'/api/v1/business/salon/bookings');
  await assert.rejects(()=>check(signed.tokens.accessToken,'/api/v1/business/salon/payments'));
  console.log('PASS duplicate-email rejection, cross-business isolation and immediate permission updates.');
  await panels.remove(principal,list[0].id);
  await assert.rejects(()=>identity.login({email,password} as any,{}));
  await assert.rejects(()=>check(signed.tokens.accessToken,'/api/v1/business/salon/bookings'));
  console.log('PASS removed staff cannot sign in and existing sessions stay revoked.');
  const tables=await db.$queryRawUnsafe<any[]>("SELECT table_name FROM information_schema.tables WHERE table_name LIKE 'salon_%' ORDER BY table_name");console.log('Configured salon tables:',tables.map(row=>row.table_name).join(', '));
 }finally{
  await db.business.deleteMany({where:{id:businessId}});await db.user.deleteMany({where:{id:{in:[ownerId,...(staffId?[staffId]:[])]}}});await db.$disconnect();console.log('Temporary QA accounts and business removed.');
 }
}
main().catch(error=>{console.error('Staff integration failed:',error.code||error.name,String(error.message).replace(/postgres(?:ql)?:\/\/[^\s`]+/g,'[database URL]'));process.exitCode=1;});
