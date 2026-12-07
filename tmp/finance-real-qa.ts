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
  const otherBranch=randomUUID();
  await db.branch.create({data:{id:otherBranch,businessId,name:'Other branch',code:'OTHER',city:'Test City',addressLine1:'QA Road',state:'Odisha',postalCode:'751024'}});
  for(const [date,total,status,docType,bId] of [
   ['2026-12-03T18:29:59Z',50,'PAID','INVOICE',branchId],
   ['2026-12-03T18:30:00Z',100,'PAID','INVOICE',branchId],
   ['2026-12-04T18:29:59Z',300,'PAID','ORDER',branchId],
   ['2026-12-04T18:30:00Z',900,'PAID','INVOICE',branchId],
   ['2026-12-04T12:00:00Z',999,'OPEN','ORDER',branchId],
   ['2026-12-04T12:00:00Z',999,'DRAFT','INVOICE',branchId],
   ['2026-12-04T12:00:00Z',999,'VOID','INVOICE',branchId],
   ['2026-12-04T12:00:00Z',999,'PAID','CREDIT_NOTE',branchId],
   ['2026-12-04T12:00:00Z',999,'PAID','INVOICE',otherBranch],
  ] as const){
   const id=randomUUID();await db.salesDocument.create({data:{id,businessId,branchId:bId,createdBy:userId,idempotencyKey:id,docNo:`QA-${id}`,docType,channel:'COUNTER',status,placeOfSupply:'21',subtotal:total,discountTotal:0,taxableTotal:total,cgst:0,sgst:0,igst:0,cess:0,roundOff:0,grandTotal:total,paidTotal:status==='PAID'?total:0,balanceDue:0,createdAt:new Date(date)}});
  }
  const service=new RestaurantService(new TenantPrismaService(db));
  const report=await service.getFinanceAnalytics(businessId,branchId,'2026-12-04','2026-12-04');
  assert.equal(report.current.revenue,400);assert.equal(report.current.orders,2);assert.equal(report.current.averageOrderValue,200);assert.equal(report.previous.revenue,50);assert.equal(report.changes.revenue.percent,700);
  const empty=await service.getFinanceAnalytics(businessId,branchId,'2026-12-06','2026-12-06');assert.equal(empty.current.revenue,0);assert.equal(empty.current.averageOrderValue,0);
  await assert.rejects(()=>service.getFinanceAnalytics(businessId,randomUUID(),'2026-12-04','2026-12-04'));
  console.log('PASS real database: finance revenue, order value, comparison, midnight boundaries, excluded open/draft/void/credit notes, branch isolation and empty dates.');
 }finally{
  await db.salesDocument.deleteMany({where:{businessId}});await db.business.deleteMany({where:{id:businessId}});await db.user.deleteMany({where:{id:userId}});await db.$disconnect();console.log('Temporary finance business and invoices removed.');
 }
}
main().catch(error=>{console.error('Finance QA failed:',error.code||error.name,String(error.message).replace(/postgres(?:ql)?:\/\/[^\s`]+/g,'[database URL]'));process.exitCode=1;});
