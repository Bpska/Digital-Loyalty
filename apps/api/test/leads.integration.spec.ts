import { randomUUID } from 'node:crypto';
import { Test } from '@nestjs/testing';
import { Reflector } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { ValidationPipe } from '@nestjs/common';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { PrismaService } from '../src/database/prisma.service';
import { AuthGuard } from '../src/common/auth/auth.guard';
import { LeadsController } from '../src/modules/leads/leads.controller';
import { LeadsService } from '../src/modules/leads/leads.service';
import { normalizePlatformPermissions } from '../src/common/auth/platform-permissions';

const database=process.env.DINING_TEST_DATABASE_URL;
(database?describe:describe.skip)('Marketing to CEO lead flow with real authentication and PostgreSQL',()=>{
  let db:PrismaService,app:NestFastifyApplication;
  let marketing:string,ceo:string,master:string,outsider:string,marketerId:string,leadId:string;
  const source=`Campaign ${randomUUID()}`;
  const product='CRM integration service';
  const jwt=new JwtService({secret:'crm-test-secret-long-enough',signOptions:{issuer:'crm-test',audience:'crm-client'}});
  const request=async(method:'GET'|'POST'|'PATCH',path:string,token?:string,payload?:unknown)=>{
    const response=await app.inject({method,url:`/api/v1/admin/leads${path}`,headers:token?{authorization:`Bearer ${token}`}:{},...(payload===undefined?{}:{payload:payload as Record<string,unknown>})});
    return {status:response.statusCode,body:response.json()};
  };
  const account=async(role:string|undefined)=>{
    const id=randomUUID(),sessionId=randomUUID();
    await db.user.create({data:{id,name:`CRM ${role || 'business user'}`,platformRole:role==='SUPER_ADMIN'?'SUPER_ADMIN':role?'SUPPORT':'NONE'}});
    if(role) await db.platformStaff.create({data:{id:randomUUID(),userId:id,role,permissions:normalizePlatformPermissions(role),isActive:true}});
    await db.authSession.create({data:{id:sessionId,userId:id,familyId:randomUUID(),deviceId:'heylane-master-panel',platform:'WEB',refreshTokenHash:randomUUID().replace(/-/g,'').padEnd(64,'0'),expiresAt:new Date(Date.now()+3600000)}});
    return {id,token:jwt.sign({sub:id,sessionId,platformRole:role==='SUPER_ADMIN'?'SUPER_ADMIN':role?'SUPPORT':'NONE'})};
  };
  beforeAll(async()=>{
    if(!database || !new URL(database).pathname.includes('dining_integration')) throw new Error('Use a dedicated dining_integration database');
    process.env.DATABASE_URL=database;db=new PrismaService();await db.$connect();
    const module=await Test.createTestingModule({controllers:[LeadsController],providers:[LeadsService,{provide:PrismaService,useValue:db}]}).compile();
    app=module.createNestApplication<NestFastifyApplication>(new FastifyAdapter(),{logger:false});app.setGlobalPrefix('api/v1');
    app.getHttpAdapter().getInstance().addHook('onRequest',async(req:any)=>{req.context={requestId:randomUUID()};});
    app.useGlobalGuards(new AuthGuard(new Reflector(),jwt,new ConfigService({JWT_ACCESS_SECRET:'crm-test-secret-long-enough',JWT_ISSUER:'crm-test',JWT_AUDIENCE:'crm-client'}) as any,db));
    app.useGlobalPipes(new ValidationPipe({whitelist:true,forbidNonWhitelisted:true,transform:true}));
    await app.init();await app.getHttpAdapter().getInstance().ready();
    const marketer=await account('MARKETING');marketerId=marketer.id;marketing=marketer.token;
    ceo=(await account('CEO')).token;master=(await account('SUPER_ADMIN')).token;outsider=(await account(undefined)).token;
  });
  afterAll(async()=>{await app?.close();await db?.$disconnect();});

  it('requires explicit staff permissions and validates input',async()=>{
    expect((await request('GET','')).status).toBe(401);
    expect((await request('GET','',outsider)).status).toBe(403);
    expect((await request('POST','',ceo,{contactName:'Not permitted',source,product,email:'ceo@example.test'})).status).toBe(403);
    expect((await request('POST','',marketing,{contactName:'Missing contact',source,product})).status).toBe(400);
    expect((await request('GET','?from=2026-12-10&to=2026-12-01',ceo)).status).toBe(400);
  });
  it('creates a lead, finds normalized duplicates and prevents concurrent duplicates',async()=>{
    const email=`${randomUUID()}@example.test`;
    const response=await request('POST','',marketing,{contactName:'Asha Contact',company:'Sunrise',email:email.toUpperCase(),phone:`+91 ${String(Date.now()).slice(-10)}`,source,product,notes:'Asked about the service'});
    expect(response.status).toBe(201);leadId=response.body.id;
    expect(response.body.interest).toBe('NOT_ASSESSED');expect(response.body.stage).toBe('NEW');
    const duplicates=await request('GET',`/duplicates?email=${encodeURIComponent(email)}`,marketing);
    expect(duplicates.body.items.map((l:any)=>l.id)).toContain(leadId);
    expect((await request('POST','',marketing,{contactName:'Same email',email,source,product})).status).toBe(409);
    const concurrentEmail=`${randomUUID()}@example.test`;
    const results=await Promise.all([1,2].map(()=>request('POST','',marketing,{contactName:'Concurrent contact',email:concurrentEmail,source,product})));
    expect(results.map(r=>r.status).sort()).toEqual([201,409]);
  });
  it('separates assignment permission and exposes an assigned calling queue',async()=>{
    expect((await request('PATCH',`/${leadId}/assignment`,marketing,{assignedUserId:marketerId})).status).toBe(403);
    expect((await request('PATCH',`/${leadId}`,marketing,{assignedUserId:marketerId})).status).toBe(403);
    expect((await request('PATCH',`/${leadId}/assignment`,master,{assignedUserId:marketerId})).status).toBe(200);
    const queue=await request('GET',`?queue=calling&source=${encodeURIComponent(source)}`,marketing);
    expect(queue.body.items.map((l:any)=>l.id)).toContain(leadId);
  });
  it('records calls, preserves interest on missed calls, and counts attempts separately from leads',async()=>{
    const first={operationId:randomUUID(),calledAt:new Date().toISOString(),result:'ANSWERED',interest:'INTERESTED',notes:'Wants a demonstration',nextFollowUpAt:new Date(Date.now()-60000).toISOString()};
    expect((await request('POST',`/${leadId}/calls`,marketing,first)).status).toBe(201);
    expect((await request('POST',`/${leadId}/calls`,marketing,first)).status).toBe(201);
    expect((await request('POST',`/${leadId}/calls`,marketing,{...first,notes:'Changed payload'})).status).toBe(409);
    const second={operationId:randomUUID(),calledAt:new Date().toISOString(),result:'NO_ANSWER',interest:'NOT_INTERESTED',notes:'No response'};
    expect((await request('POST',`/${leadId}/calls`,marketing,second)).status).toBe(201);
    const detail=await request('GET',`/${leadId}`,ceo);
    expect(detail.body.interest).toBe('INTERESTED');expect(detail.body.stage).toBe('FOLLOW_UP');
    expect(detail.body.lastCallResult).toBe('NO_ANSWER');expect(detail.body.callCount).toBe(2);
    expect(detail.body.calls.every((c:any)=>c.callerId===marketerId)).toBe(true);
    const summary=(await request('GET',`/overview?source=${encodeURIComponent(source)}&product=${encodeURIComponent(product)}`,ceo)).body.summary;
    expect(summary.total.count).toBe(2);expect(summary.attempts.count).toBe(2);expect(summary.reached.count).toBe(1);
    expect(summary.interested.count).toBe(1);expect(summary.notInterested.count).toBe(0);expect(summary.due.count).toBe(1);
    const drilldown=await request('GET',`?metric=attempts&source=${encodeURIComponent(source)}`,ceo);
    expect(drilldown.body.total).toBe(1);expect(drilldown.body.items[0].id).toBe(leadId);
    expect((await request('PATCH',`/${leadId}`,ceo,{stage:'CLOSED'})).status).toBe(403);
  });
  it('uses metric-specific date ranges and shared staff/source/product filters',async()=>{
    const today=new Date().toISOString().slice(0,10);
    const query=`source=${encodeURIComponent(source)}&assignedUserId=${marketerId}&product=${encodeURIComponent(product)}&from=${today}&to=${today}`;
    const summary=(await request('GET',`/overview?${query}`,ceo)).body.summary;
    expect(summary.total.count).toBe(1);expect(summary.attempts.count).toBe(2);expect(summary.reached.count).toBe(1);
    expect(summary.attempts.dateBasis).toBe('Call date');
    const none=(await request('GET',`/overview?assignedUserId=${marketerId}&source=Unrelated`,ceo)).body;
    // An exact unmatched product is independent of a lead's creation date.
    const unmatched=(await request('GET',`/overview?product=does-not-exist-${randomUUID()}`,ceo)).body;
    expect(unmatched.summary.total.count).toBe(0);expect(unmatched.summary.attempts.count).toBe(0);
    const dateOutside=(await request('GET',`/overview?source=${encodeURIComponent(source)}&from=2000-01-01&to=2000-01-02`,ceo)).body;
    expect(dateOutside.summary.attempts.count).toBe(0);
    expect(none.summary.total.count).toBe(0);
  });
  it('preserves latest results for backdated calls and records conversion date',async()=>{
    expect((await request('POST',`/${leadId}/calls`,marketing,{operationId:randomUUID(),calledAt:'2000-01-01T10:00:00Z',result:'ANSWERED',interest:'NOT_INTERESTED'})).status).toBe(201);
    expect((await request('GET',`/${leadId}`,ceo)).body.lastCallResult).toBe('NO_ANSWER');
    expect((await request('PATCH',`/${leadId}`,marketing,{stage:'CONVERTED'})).status).toBe(200);
    const summary=(await request('GET',`/overview?source=${encodeURIComponent(source)}`,ceo)).body.summary;
    expect(summary.converted.count).toBe(1);expect(summary.due.count).toBe(0);
    expect((await request('GET',`?metric=converted&source=${encodeURIComponent(source)}`,ceo)).body.items[0].id).toBe(leadId);
  });
  it('honors do-not-contact and preserves append-only history',async()=>{
    expect((await request('PATCH',`/${leadId}`,marketing,{doNotContact:true})).status).toBe(200);
    expect((await request('POST',`/${leadId}/calls`,marketing,{operationId:randomUUID(),calledAt:new Date().toISOString(),result:'BUSY'})).status).toBe(403);
    expect((await request('GET',`?queue=calling&source=${encodeURIComponent(source)}`,marketing)).body.items.some((l:any)=>l.id===leadId)).toBe(false);
    const attempt=await db.crmLeadCall.findFirstOrThrow({where:{leadId}});
    await expect(db.crmLeadCall.delete({where:{id:attempt.id}})).rejects.toThrow('append-only');
    const history=await request('GET',`/${leadId}?limit=1&page=2`,ceo);
    expect(history.body.calls).toHaveLength(1);expect(history.body.events).toHaveLength(1);
  });
  it('edits lead permissions through the existing access-control model, including revocation',async()=>{
    const target=await account('MARKETING');
    expect((await request('PATCH',`/access/${target.id}`,ceo,{permissions:[],reason:'Not authorized'})).status).toBe(403);
    const saved=await request('PATCH',`/access/${target.id}`,master,{permissions:['leads:read'],reason:'Read-only lead access'});
    expect(saved.status).toBe(200);
    expect((await request('GET','',target.token)).status).toBe(401);
    expect((await db.platformStaff.findUniqueOrThrow({where:{userId:target.id}})).permissions).toEqual(['leads:read']);
    expect((await request('PATCH',`/access/${target.id}`,master,{permissions:[],reason:'Remove lead access'})).status).toBe(200);
    expect(normalizePlatformPermissions('MARKETING',[])).toEqual([]);
    expect((await request('GET','',marketing)).status).toBe(200);
  });
});
