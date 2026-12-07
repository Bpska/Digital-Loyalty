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
 const db=new PrismaService(),panels=new StaffPanelsService(db),salon=new SalonService(db);
 const bizIds:string[]=[],userIds:string[]=[];
 const config=new ConfigService({JWT_ACCESS_SECRET:randomBytes(48).toString('hex'),JWT_ISSUER:'qa',JWT_AUDIENCE:'qa',ACCESS_TOKEN_TTL_SECONDS:120,WEB_REFRESH_TTL_DAYS:1,MOBILE_REFRESH_TTL_DAYS:1});const jwt=new JwtService();
 const identity=new IdentityService(db,jwt,config as any,{} as any);const auth=new AuthGuard(new Reflector(),jwt,config as any,db),scope=new StaffPanelGuard(db);
 const check=async(token:string,url:string,method='GET')=>{const req:any={headers:{authorization:`Bearer ${token}`},context:{},url,method,query:{}};const ctx:any={getHandler:()=>function(){},getClass:()=>class {},switchToHttp:()=>({getRequest:()=>req})};await auth.canActivate(ctx);await scope.canActivate(ctx);};
 try{
  await panels.onModuleInit();await salon.onModuleInit();
  for(const category of ['CAFE','HOTEL'] as const){
   const businessId=randomUUID(),ownerId=randomUUID();bizIds.push(businessId);userIds.push(ownerId);
   await db.user.create({data:{id:ownerId,name:'Temporary Workforce QA',email:`qa-${ownerId}@example.invalid`}});
   await db.business.create({data:{id:businessId,name:'Temporary Workforce QA',slug:`qa-${businessId}`,category,status:'ACTIVE'}});
   await db.membership.create({data:{id:randomUUID(),businessId,userId:ownerId,role:'OWNER'}});
   const p:any={userId:ownerId,businessId,membershipRole:'OWNER',platformRole:'NONE'};
   const options=await panels.options(p);assert.equal(options.kind,category);assert(!options.presets.STYLIST);assert.equal(options.sections.find(g=>g.items.some(i=>i.id==='create-staff-panel'))!.items.length,5);
   const staff=await salon.createStaff({businessId,name:'Temporary Employee',gender:'Female',age:25,phone:'9000000000',role:category==='CAFE'?'Barista':'Housekeeper',baseSalary:10000,joiningDate:'2026-12-01',status:'ACTIVE'} as any);
   await salon.saveStaffAttendance({businessId,staffId:staff.id,monthKey:'2026-12',daysData:{1:'PRESENT',2:'HALF_DAY',3:'OFF'}});
   assert.equal((await salon.getStaffAttendance(businessId,'2026-12'))[staff.id]['2'],'HALF_DAY');
   const dto={businessId,staffId:staff.id,monthKey:'2026-12',paidAmount:9500,paymentMethod:'BANK_TRANSFER'};
   const first=await salon.recordSalaryPayment(dto),second=await salon.recordSalaryPayment(dto);assert.equal(first.id,second.id);assert.equal((await salon.listSalaryPayments(businessId,staff.id)).length,1);
   await salon.revertSalaryPayment(businessId,staff.id,'2026-12');assert.equal((await salon.listSalaryPayments(businessId,staff.id)).length,0);
   const password=randomBytes(18).toString('base64url'),email=`qa-${randomUUID()}@example.invalid`,prefix=category==='CAFE'?'cafe':'hotel';
   const panel={staffName:'Temporary Payroll Staff',panelName:'Payroll QA',email,password,roleTag:'ACCOUNTANT',allowedItems:[`${prefix}-staff-salary`]};
   await panels.save(p,panel);const saved=(await panels.list(p))[0];userIds.push(saved.userId);
   const signed=await identity.login({email,password,platform:'WEB',deviceId:'qa'} as any,{});
   assert.deepEqual(signed.user.staffPanel?.allowedPaths,[category==='CAFE'?'/restaurant/staff/salary':'/hotel/staff/salary']);
   await check(signed.tokens.accessToken,'/business/workforce/salaries');await check(signed.tokens.accessToken,'/business/workforce/attendance');
   await assert.rejects(()=>check(signed.tokens.accessToken,'/auth/change-password','POST'));await assert.rejects(()=>check(signed.tokens.accessToken,'/business/workforce/staff','POST'));
   await assert.rejects(()=>panels.save(p,{...panel,allowedItems:['salon-bookings-all']},saved.id));await assert.rejects(()=>panels.save(p,{...panel,roleTag:'STYLIST'},saved.id));
   if(bizIds.length>1)await assert.rejects(()=>salon.saveStaffAttendance({businessId:bizIds[0],staffId:staff.id,monthKey:'2026-12',daysData:{1:'PRESENT'}}));
   await panels.remove(p,saved.id);await assert.rejects(()=>check(signed.tokens.accessToken,'/business/workforce/salaries'));
   console.log(`PASS ${category}: roster, attendance, payroll save/reload/revert, repeat-payment protection, relevant roles/features, real login, permissions and revocation.`);
  }
 }finally{
  for(const id of bizIds){for(const table of ['salon_staff_attendance','salon_staff_salary_payments','salon_staff'])await db.$executeRawUnsafe(`DELETE FROM ${table} WHERE business_id=$1`,id);await db.business.deleteMany({where:{id}});}
  await db.user.deleteMany({where:{id:{in:userIds}}});await db.$disconnect();console.log('Temporary workforce businesses and accounts removed.');
 }
}
main().catch(error=>{console.error('Workforce QA failed:',error.code||error.name,String(error.message).replace(/postgres(?:ql)?:\/\/[^\s`]+/g,'[database URL]'));process.exitCode=1;});
