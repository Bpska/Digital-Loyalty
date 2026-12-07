import 'reflect-metadata';
import {readFile,writeFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';
import {PrismaService} from '../apps/api/src/database/prisma.service';
import {TenantPrismaService} from '../apps/api/src/database/tenant-prisma.service';
import {BusinessWeeklyReportService} from '../apps/api/src/modules/reports/business-weekly-report.service';
async function main(){
const env=await readFile('apps/api/.env','utf8');process.env.DATABASE_URL=env.match(/^DATABASE_URL\s*=\s*(.+)$/m)![1]!.trim().replace(/^['"]|['"]$/g,'');
const db=new PrismaService(),userId=randomUUID(),cafeId=randomUUID(),salonId=randomUUID();const ids=[cafeId,salonId];
const reportService=new BusinessWeeklyReportService(new TenantPrismaService(db));
try{
 await db.user.create({data:{id:userId,name:'Temporary Weekly QA',email:`weekly-${userId}@example.invalid`}});
 for(const [id,kind] of [[cafeId,'CAFE'],[salonId,'SALON']] as const){
  await db.business.create({data:{id,name:`Weekly QA ${kind}`,slug:`weekly-${id}`,category:kind,status:'ACTIVE'}});
  await db.branch.create({data:{id:randomUUID(),businessId:id,name:`QA ${kind} branch`,code:'MAIN',isPrimary:true,addressLine1:'QA Road',city:'Test City',state:'Odisha',postalCode:'751024'}});
  await db.$executeRawUnsafe(`INSERT INTO salon_staff (id,business_id,name,role) VALUES ($1,$2,$3,'STAFF')`,`${id}-staff`,id,'QA Stylist');
  await db.$executeRawUnsafe(`INSERT INTO salon_staff_salary_payments (id,business_id,staff_id,month_key,paid_amount,payment_method,payment_date) VALUES ($1,$2,$3,'2026-12',$4,'CASH',$5)`,randomUUID(),id,`${id}-staff`,kind==='CAFE'?50.1:250.1,new Date('2026-12-02T05:00:00Z'));
 }
 const branches=await db.branch.findMany({where:{businessId:cafeId}});const branchId=branches[0]!.id;const otherBranch=randomUUID();await db.branch.create({data:{id:otherBranch,businessId:cafeId,name:'Second cafe branch',code:'SECOND',addressLine1:'QA Road',city:'Test City',state:'Odisha',postalCode:'751024'}});
 const unitId=randomUUID(),itemId=randomUUID(),variantId=randomUUID();
 await db.unit.create({data:{id:unitId,businessId:cafeId,code:'EA',name:'Each'}});
 await db.item.create({data:{id:itemId,businessId:cafeId,baseUnitId:unitId,name:'Cappuccino',kind:'GOODS'}});
 await db.itemVariant.create({data:{id:variantId,businessId:cafeId,itemId,name:'Regular',sku:'QA-CAP'}});
 let firstDoc='';
 for(const [b,total,status,when] of [[branchId,250.25,'PAID','2026-11-29T18:30:00Z'],[otherBranch,100,'PAID','2026-12-06T18:29:59Z'],[branchId,999,'DRAFT','2026-12-02T05:00:00Z'],[branchId,999,'VOID','2026-12-02T05:00:00Z']] as const){
  const id=randomUUID();if(!firstDoc)firstDoc=id;
  await db.salesDocument.create({data:{id,businessId:cafeId,branchId:b,createdBy:userId,idempotencyKey:id,docNo:`QA-${id}`,docType:'INVOICE',channel:'COUNTER',status,placeOfSupply:'21',subtotal:total,discountTotal:0,taxableTotal:total,cgst:0,sgst:0,igst:0,cess:0,roundOff:0,grandTotal:total,paidTotal:status==='PAID'?total:0,balanceDue:0,createdAt:new Date(when)}});
  await db.salesLine.create({data:{id:randomUUID(),businessId:cafeId,documentId:id,variantId,unitId,qty:2,baseQty:2,unitPrice:total/2,discount:0,taxableValue:total,taxRate:0,cgst:0,sgst:0,igst:0,cess:0,lineTotal:total}});
  if(status==='PAID')await db.billingPayment.create({data:{id:randomUUID(),businessId:cafeId,documentId:id,method:'UPI',amount:total,status:'CAPTURED',receivedBy:userId,createdAt:new Date(when)}});
 }
 for(const [when,status] of [['2026-11-29T18:29:59Z','CAPTURED'],['2026-12-02T05:00:00Z','FAILED']] as const)await db.billingPayment.create({data:{id:randomUUID(),businessId:cafeId,documentId:firstDoc,method:'UPI',amount:999,status,receivedBy:userId,createdAt:new Date(when)}});
 const supplierId=randomUUID();await db.supplier.create({data:{id:supplierId,businessId:cafeId,name:'QA Supplier',code:'QA'}});
 await db.supplierPayment.create({data:{id:randomUUID(),businessId:cafeId,supplierId,amount:100.15,method:'CASH',paidAt:new Date('2026-12-01T05:00:00Z'),createdBy:userId}});
 for(const [number,day,status,completed,created] of [['SLN-DONE','2026-12-02','COMPLETED','2026-12-02T05:00:00Z','2026-12-01T05:00:00Z'],['SLN-PENDING','2026-12-03','PENDING',null,'2026-12-01T05:00:00Z'],['SLN-CANCEL','2026-12-04','CANCELLED',null,'2026-12-01T05:00:00Z'],['SLN-FUTURE','2027-01-05','CONFIRMED',null,'2026-12-05T05:00:00Z'],['SLN-OLD','2026-11-29','COMPLETED','2026-12-02T05:00:00Z','2026-11-28T05:00:00Z']] as const){
 await db.$executeRawUnsafe(`INSERT INTO salon_bookings (id,booking_number,business_id,customer_name,customer_phone,service_name,amount,booking_date,booking_time,status,source,staff_name,created_at,completed_at) VALUES ($1,$2,$3,'QA Client','9876543210','Haircut',400.25,$4,'10:00 AM',$5,'APP','QA Stylist',$6,$7)`,randomUUID(),number,salonId,day,status,new Date(created),completed?new Date(completed):null);
 }
 for(const [receipt,amount,status,when,service] of [['REC-1',400.25,'SUCCESS','2026-11-29T18:30:00Z','Haircut'],['REC-2',200,'SUCCESS','2026-12-06T18:29:59Z','Facial'],['REC-BEFORE',999,'SUCCESS','2026-11-29T18:29:59Z','Haircut'],['REC-FAILED',999,'FAILED','2026-12-02T05:00:00Z','Haircut']] as const){
 await db.$executeRawUnsafe(`INSERT INTO salon_payments (id,receipt_number,business_id,customer_name,service_name,staff_name,amount,payment_method,status,created_at) VALUES ($1,$2,$3,'QA Client',$4,'QA Stylist',$5,'CASH',$6,$7)`,randomUUID(),receipt,salonId,service,amount,status,new Date(when));
 }
 const cafe=await reportService.get(cafeId,'CAFE','2026-12-03');const salon=await reportService.get(salonId,'SALON','2026-12-03');
 assert.equal(cafe.summary.revenue,350.25);assert.equal(cafe.summary.expenses,150.25);assert.equal(cafe.summary.netCash,200);assert.equal(cafe.summary.activity,2);assert.equal((cafe as any).summary.itemsSold,4);assert.equal((cafe as any).topItems[0].amount,350.25);assert.equal(cafe.daily[0]!.revenue,250.25);assert.equal(cafe.daily[6]!.revenue,100);
 assert.equal(salon.summary.revenue,600.25);assert.equal(salon.summary.expenses,250.1);assert.equal(salon.summary.netCash,350.15);assert.equal(salon.summary.activity,3);assert.equal((salon as any).summary.completed,2);assert.equal((salon as any).summary.newBookings,4);assert.equal((salon as any).staff[0].completed,2);
 await assert.rejects(()=>reportService.get(cafeId,'SALON','2026-12-03'),/Business not found/);await assert.rejects(()=>reportService.get(salonId,'CAFE','2026-12-03'),/Business not found/);
 await writeFile('tmp/cafe-weekly-real.json',JSON.stringify(cafe));await writeFile('tmp/salon-weekly-real.json',JSON.stringify(salon));
 console.log('PASS real DB: cafe bills, items, supplier/payroll expenses, cross-branch totals, salon appointment/completion/new-booking metrics, service/stylist collections, IST boundaries, excluded failed/draft/void records, and business/category isolation.');
}finally{
 for(const id of ids){for(const table of ['salon_payments','salon_bookings','salon_staff_salary_payments','salon_staff'])await db.$executeRawUnsafe(`DELETE FROM ${table} WHERE business_id=$1`,id);}
 await db.billingPayment.deleteMany({where:{businessId:{in:ids}}});await db.salesLine.deleteMany({where:{businessId:{in:ids}}});await db.salesDocument.deleteMany({where:{businessId:{in:ids}}});await db.supplierPayment.deleteMany({where:{businessId:{in:ids}}});await db.supplier.deleteMany({where:{businessId:{in:ids}}});await db.itemVariant.deleteMany({where:{businessId:{in:ids}}});await db.item.deleteMany({where:{businessId:{in:ids}}});await db.unit.deleteMany({where:{businessId:{in:ids}}});await db.business.deleteMany({where:{id:{in:ids}}});await db.user.deleteMany({where:{id:userId}});await db.$disconnect();console.log('Temporary test business records removed.');
}}
main().catch(e=>{console.error('Weekly business QA failed:',String(e.message).replace(/postgres(?:ql)?:\/\/[^\s`]+/g,'[database URL]'));process.exitCode=1;});
