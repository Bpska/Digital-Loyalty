import { readFile, unlink, rmdir } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { PrismaService } from '../apps/api/src/database/prisma.service';
import { SalonService } from '../apps/api/src/modules/salon/salon.service';
async function main() {
 const root=process.cwd();
 const env=await readFile(join(root,'apps/api/.env'),'utf8');
 process.env.DATABASE_URL=env.match(/^DATABASE_URL\s*=\s*(.+)$/m)![1]!.trim().replace(/^['"]|['"]$/g,'');
 process.chdir(join(root,'apps/api'));
 const db=new PrismaService(); const salon=new SalonService(db);
 const businessId=randomUUID();let serviceId:string|undefined;const urls:string[]=[];
 try {
  const image=await salon.uploadServiceMedia(businessId,'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jhV0AAAAASUVORK5CYII=','Style.png');urls.push(image.url);
  const mp4=Buffer.concat([Buffer.from([0,0,0,24]),Buffer.from('ftypisom')]);
  const video=await salon.uploadServiceMedia(businessId,`data:video/mp4;base64,${mp4.toString('base64')}`,'Video-signature.mp4');urls.push(video.url);
  const service=await salon.createService({businessId,name:'Temporary integration check',durationMinutes:37,price:500,media:[image,video]});serviceId=service.id;
  const publicRows=await salon.listServices(businessId,true);
  if(publicRows.length!==1 || publicRows[0].media.length!==2 || publicRows[0].durationMinutes!==37 || publicRows[0].payableAmount!==500)throw Error('Service save and customer read mismatch');
  await salon.updateService(service.id,{durationMinutes:52,media:[image]},businessId);
  const edited=(await salon.listServices(businessId,true))[0];
  if(edited.durationMinutes!==52 || edited.media.length!==1)throw Error('Service edit mismatch');
  await salon.toggleServiceStatus(service.id,businessId);
  if((await salon.listServices(businessId,true)).length!==0)throw Error('Unavailable service leaked to customer');
  console.log('PASS real service upload, database save, customer gallery read, edit and availability filtering.');
 } finally {
  if(serviceId)await salon.deleteService(serviceId,businessId);
  for(const url of urls)await unlink(join(process.cwd(),url));
  if(urls.length)await rmdir(join(process.cwd(),'uploads','salon-services',businessId));
  await db.$disconnect();console.log('Temporary integration records and files removed.');
 }
}
main().catch(e=>{console.error('Integration verification failed:',e.code||e.name);process.exitCode=1;});
