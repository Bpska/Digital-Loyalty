import 'reflect-metadata';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { randomUUID, randomBytes } from 'node:crypto';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import * as argon2 from 'argon2';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { PrismaService } from '../apps/api/src/database/prisma.service';
import { StaffPanelsService } from '../apps/api/src/modules/staff-panels/staff-panels.service';
import { SaveStaffPanelDto } from '../apps/api/src/modules/staff-panels/staff-panels.dto';
import { IdentityService } from '../apps/api/src/modules/identity/identity.service';
import { AuthGuard } from '../apps/api/src/common/auth/auth.guard';
import { StaffPanelGuard } from '../apps/api/src/common/auth/staff-panel.guard';
import { SalonService } from '../apps/api/src/modules/salon/salon.service';
async function main(){
 const env=await readFile('apps/api/.env','utf8');process.env.DATABASE_URL=env.match(/^DATABASE_URL\s*=\s*(.+)$/m)![1]!.trim().replace(/^['"]|['"]$/g,'');
 const db=new PrismaService();const panels=new StaffPanelsService(db),salon=new SalonService(db);await panels.onModuleInit();await salon.onModuleInit();
 const businessId=randomUUID(),ownerId=randomUUID();const password=randomBytes(18).toString('base64url'),email=`owner-${ownerId}@example.invalid`;
 const config=new ConfigService({JWT_ACCESS_SECRET:randomBytes(48).toString('hex'),JWT_ISSUER:'staff-browser-qa',JWT_AUDIENCE:'staff-browser-qa',ACCESS_TOKEN_TTL_SECONDS:600,WEB_REFRESH_TTL_DAYS:1,MOBILE_REFRESH_TTL_DAYS:1});const jwt=new JwtService();
 const identity=new IdentityService(db,jwt,config as any,{} as any),auth=new AuthGuard(new Reflector(),jwt,config as any,db),scope=new StaffPanelGuard(db);
 await db.user.create({data:{id:ownerId,name:'QA Salon Owner',email,passwordHash:await argon2.hash(password)}});
 const business=await db.business.create({data:{id:businessId,name:'Studio Bloom QA Salon',slug:`qa-staff-browser-${businessId}`,category:(process.argv[2] || 'SALON'),status:'ACTIVE'}});
 await db.membership.create({data:{id:randomUUID(),businessId,userId:ownerId,role:'OWNER'}});
 const branch=await db.branch.create({data:{id:randomUUID(),businessId,name:business.name,code:'QA',addressLine1:'Main Road',city:'Bhubaneswar',state:'Odisha',postalCode:'751024',isPrimary:true}});
 const cleanup=async()=>{const users=await db.membership.findMany({where:{businessId},select:{userId:true}});for(const table of ['salon_payments','salon_bookings','customer_notifications','salon_staff_attendance','salon_staff_salary_payments','salon_staff'])await db.$executeRawUnsafe(`DELETE FROM ${table} WHERE business_id::text=$1`,businessId);await db.business.delete({where:{id:businessId}});await db.user.deleteMany({where:{id:{in:users.map(item=>item.userId)}}});await db.$disconnect();console.log('Temporary browser QA business and staff accounts removed.');};
 const server=createServer(async(req,res)=>{
  res.setHeader('Access-Control-Allow-Origin','http://127.0.0.1:5183');res.setHeader('Access-Control-Allow-Headers','authorization,content-type,idempotency-key');res.setHeader('Access-Control-Allow-Methods','GET,POST,PATCH,DELETE,OPTIONS');res.setHeader('Content-Type','application/json');
  if(req.method==='OPTIONS'){res.writeHead(204).end();return;}
  const send=(code:number,data:any)=>{res.writeHead(code);res.end(JSON.stringify(data));};
  const url=new URL(req.url!,'http://127.0.0.1:5199');const path=url.pathname.replace(/^\/api\/v1/,'');
  if(path==='/qa/close'){send(200,{closed:true});server.close(async()=>{await cleanup();});return;}
  try{
   const chunks=[];for await(const chunk of req)chunks.push(chunk);const body=chunks.length?JSON.parse(Buffer.concat(chunks).toString()):{};
   if(path==='/qa/owner-session'){send(200,await identity.login({email,password,deviceId:'browser-owner-qa',platform:'WEB'} as any,{}));return;}
   if(path==='/auth/login'){send(200,await identity.login(body,{}));return;}
   if(path==='/auth/refresh'){send(200,await identity.refresh(body));return;}
   const request:any={headers:req.headers,context:{},url:'/api/v1'+path,method:req.method,body,query:Object.fromEntries(url.searchParams)};
   const ctx:any={getHandler:()=>function handler(){},getClass:()=>class Controller{},switchToHttp:()=>({getRequest:()=>request})};await auth.canActivate(ctx);await scope.canActivate(ctx);const p=request.context.principal;
   let data:any;
   if(path==='/auth/me')data=await identity.me(p.userId,p.businessId);
   else if((path==='/auth/logout'||path==='/auth/logout-everywhere')) {await identity.logoutEverywhere(p.userId);data={loggedOut:true};}
   else if(path==='/branches')data=[{...branch,business}];
   else if(path==='/tenancy/current')data=business;
   else if(path==='/tenancy/staff-panels/options')data=await panels.options(p);
   else if(path==='/tenancy/staff-panels'&&req.method==='GET')data=await panels.list(p);
   else if(path.startsWith('/tenancy/staff-panels')&&['POST','PATCH'].includes(req.method!)){
    const dto=plainToInstance(SaveStaffPanelDto,body);const errors=await validate(dto);if(errors.length){send(400,{message:errors.map(error=>error.property+' is invalid').join(', ')});return;}
    data=await panels.save(p,dto,req.method==='PATCH'?path.split('/').at(-1):undefined);
   }else if(path.startsWith('/tenancy/staff-panels/')&&req.method==='DELETE')data=await panels.remove(p,path.split('/').at(-1)!);
   else if(path==='/business/workforce/staff')data=req.method==='POST'?await salon.createStaff({...body,businessId:p.businessId}):await salon.listStaff(p.businessId);
   else if(path==='/business/workforce/attendance')data=req.method==='POST'?await salon.saveStaffAttendance({...body,businessId:p.businessId}):await salon.getStaffAttendance(p.businessId,url.searchParams.get('monthKey')||'2026-12');
   else if(path==='/business/workforce/salaries')data=req.method==='POST'?await salon.recordSalaryPayment({...body,businessId:p.businessId}):await salon.listSalaryPayments(p.businessId);
   else if(path==='/business/salon/payments')data=await salon.listPayments(p.businessId);
   else if(path==='/business/salon/checkout/bookings')data=await salon.listCheckoutBookings(p.businessId);
   else if(/^\/business\/salon\/bookings\/[^/]+\/checkout$/.test(path))data=await salon.checkoutBooking(p.businessId,path.split('/')[4],body);
   else if(path==='/business/salon/bookings')data=req.method==='POST'?await salon.createBooking({...body,businessId:p.businessId},'WALK_IN'):await salon.listBookings(p.businessId);
   else if(path==='/business/salon/staff')data=await salon.listStaff(p.businessId);
   else if(path==='/business/salon/services')data=await salon.listServices(p.businessId);
   else data=[];
   send(200,data);
  }catch(error:any){send(error.getStatus?.()||500,{message:error.message||'Request failed'});}
 });
 server.listen(5199,'127.0.0.1',()=>console.log('Staff browser QA API ready on 127.0.0.1:5199 (temporary records only).'));
}
main().catch(error=>{console.error('QA API failed:',error.code||error.name);process.exitCode=1;});
