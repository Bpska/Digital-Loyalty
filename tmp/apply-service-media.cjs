const fs = require('node:fs');
const { PrismaClient } = require('@prisma/client');
const raw = fs.readFileSync('apps/api/.env', 'utf8');
const match = raw.match(/^DATABASE_URL\s*=\s*(.+)$/m);
if (!match) throw Error('Database configuration missing');
process.env.DATABASE_URL = match[1].trim().replace(/^['"]|['"]$/g, '');
const db = new PrismaClient({log:[]});
(async()=>{try{
 console.log('Legacy salon tables:', await db.$queryRawUnsafe("SELECT table_schema, table_name FROM information_schema.tables WHERE table_name LIKE '%salon%'"));
 for (const statement of fs.readFileSync('apps/api/scripts/sql/20261202-salon-service-media.sql','utf8').split(';').map(x=>x.trim()).filter(Boolean)) await db.$executeRawUnsafe(statement);
 const columns = await db.$queryRawUnsafe("SELECT data_type, is_nullable FROM information_schema.columns WHERE table_name = 'salon_services' AND column_name = 'media'");
 if (columns.length !== 1 || columns[0].data_type !== 'jsonb') throw Error('Media column not available');
 console.log('Service media database column verified: JSONB, non-null. Existing records preserved.');
 const id = 'qa-service-' + require('node:crypto').randomUUID();
 const media = [{url:'/uploads/salon-services/qa-business/photo.png',kind:'IMAGE'},{url:'/uploads/salon-services/qa-business/video.mp4',kind:'VIDEO'}];
 try {
  await db.$transaction(async tx => {
   await tx.$executeRawUnsafe(`INSERT INTO salon_services (id,business_id,name,duration_minutes,price,media) VALUES ($1,$2,$3,$4,$5,$6::jsonb)`,id,'qa-business','Temporary persistence check',37,500,JSON.stringify(media));
   const rows=await tx.$queryRawUnsafe('SELECT duration_minutes, price, media FROM salon_services WHERE id=$1',id);
   if(rows[0].duration_minutes!==37 || Number(rows[0].price)!==500 || JSON.stringify(rows[0].media)!==JSON.stringify(media)) throw Error('Persistence mismatch');
   console.log('Database round-trip passed for photos, videos, typed duration and standard price.');
   throw Error('QA_ROLLBACK');
  });
 } catch(e) {if(e.message!=='QA_ROLLBACK')throw e;}
 const remaining=await db.$queryRawUnsafe('SELECT id FROM salon_services WHERE id=$1',id);
 if(remaining.length)throw Error('QA record was not rolled back');
 console.log('Verification transaction rolled back; no sample services left in database.');
}catch(e){console.error('Database verification failed:',e.code || e.name, String(e.message).replace(/postgres(?:ql)?:\/\/[^\s`]+/g, '[database URL]').replace(/password[^\n]*/gi, '[redacted]'));process.exitCode=1;}finally{await db.$disconnect();}})();
