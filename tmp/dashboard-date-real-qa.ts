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
  for(const [date,total]of [['2026-12-01T20:00:00Z',100],['2026-12-02T18:29:59Z',200],['2026-12-02T18:30:00Z',400]] as const){
   const id=randomUUID();await db.salesDocument.create({data:{id,businessId,branchId,createdBy:userId,idempotencyKey:id,docNo:`QA-${id}`,docType:'INVOICE',channel:'COUNTER',status:'PAID',placeOfSupply:'21',subtotal:total,discountTotal:0,taxableTotal:total,cgst:0,sgst:0,igst:0,cess:0,roundOff:0,grandTotal:total,paidTotal:total,balanceDue:0,createdAt:new Date(date)}});
  }
  const service=new RestaurantService(new TenantPrismaService(db));
  const first=await service.getDashboardAnalytics(businessId,branchId,'2026-12-02');assert.equal(first.kpis.todaySales,300);assert.equal(first.recentOrders.length,2);assert.equal(first.glance.today.grossSales,300);
  const next=await service.getDashboardAnalytics(businessId,branchId,'2026-12-03');assert.equal(next.kpis.todaySales,400);assert.equal(next.recentOrders.length,1);
  const empty=await service.getDashboardAnalytics(businessId,branchId,'2026-12-04');assert.equal(empty.kpis.todaySales,0);assert.equal(empty.recentOrders.length,0);assert.equal(empty.glance.today.grossSales,0);assert.equal(empty.kpis.allTimeSales,700);
  const all=await service.getDashboardAnalytics(businessId,branchId,'2026-12-04','allTime');assert.equal(all.recentOrders.length,3);
  console.log('PASS real database: selected-day totals, midnight boundaries, recent orders, financial summary, empty days and all-time scope.');
 }finally{
  await db.salesDocument.deleteMany({where:{businessId}});await db.business.deleteMany({where:{id:businessId}});await db.user.deleteMany({where:{id:userId}});await db.$disconnect();console.log('Temporary dashboard business and invoices removed.');
 }
}
main().catch(error=>{console.error('Dashboard date QA failed:',error.code||error.name,String(error.message).replace(/postgres(?:ql)?:\/\/[^\s`]+/g,'[database URL]'));process.exitCode=1;});
