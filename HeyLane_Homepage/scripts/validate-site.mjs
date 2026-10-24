import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';

const root=process.cwd();
const metadata=JSON.parse(await readFile(path.join(root,'src/content/page-metadata.json'),'utf8'));
const assetMap=JSON.parse(await readFile(path.join(root,'src/content/asset-map.json'),'utf8'));
const config=JSON.parse(await readFile(path.join(root,'config/launch-config.json'),'utf8'));
const failures=[]; const results=[];
const decode=value=>value.replaceAll('&amp;','&').replaceAll('&quot;','"').replaceAll('&#39;',"'");
const match=(html,pattern)=>html.match(pattern)?.[1]||'';

for(const page of metadata){
  const file=page.path==='/'?path.join(root,'dist/index.html'):path.join(root,'dist',...page.path.split('/').filter(Boolean),'index.html');
  let html='';
  try{html=await readFile(file,'utf8')}catch{failures.push(`${page.path}: missing generated HTML`);continue}
  const checks=[
    ['title',decode(match(html,/<title>([^<]+)<\/title>/))===page.title],
    ['description',decode(match(html,/<meta name="description" content="([^"]+)"/))===page.description],
    ['canonical',match(html,/<link rel="canonical" href="([^"]+)"/)===page.canonical],
    ['robots',match(html,/<meta name="robots" content="([^"]+)"/)===page.robots],
    ['one H1',(html.match(/<h1(?:\s|>)/g)||[]).length===1],
    ['visible H1',html.includes(page.h1)],
    ['faithful hero',html.includes(assetMap.pages[page.path].hero_svg_faithful)],
    ['initial HTML',!html.includes('<div id="root"></div>')],
    ['JSON-LD',html.includes('application/ld+json')],
  ];
  checks.filter(([,pass])=>!pass).forEach(([name])=>failures.push(`${page.path}: ${name}`));
  if(/href="#"/.test(html))failures.push(`${page.path}: placeholder href`);
  if(/FAQPage|AggregateRating|SearchAction|LocalBusiness/.test(html))failures.push(`${page.path}: unsupported schema`);
  results.push({route:page.path,checks:checks.length});
}

const sitemap=await readFile(path.join(root,'dist/sitemap.xml'),'utf8');
for(const page of metadata){
  const included=sitemap.includes(`<loc>${page.canonical}</loc>`);
  if(included!==page.sitemap)failures.push(`${page.path}: sitemap membership`);
}
if(config.confirmed_cities.some(city=>!city.verified||city.status!=='live'))failures.push('config: unverified city supplied');
const systemAppPath=path.resolve(root,'../frontend/src/App.jsx');
try{
  const systemApp=await readFile(systemAppPath,'utf8');
  for(const [name,url] of [['business signup',config.business_signup_url],['business login',config.business_login_url]]){
    if(!url){failures.push(`config: ${name} URL is not connected`);continue}
    if(url.startsWith('/')&&!systemApp.includes(`path="${url}"`))failures.push(`system: ${name} route ${url} is not registered`);
    else results.push({integration:name,route:url,verified:true});
  }
}catch{
  failures.push('system: existing frontend route registry could not be verified');
}

const clientFiles=(await import('node:fs/promises')).readdir(path.join(root,'dist/assets'));
for(const name of await clientFiles){
  if(name.endsWith('.js')){
    const bytes=(await stat(path.join(root,'dist/assets',name))).size;
    const gzipTarget=150*1024;
    results.push({asset:name,bytes,note:'raw bytes; build output reports gzip separately',gzipTarget});
  }
}

console.log(JSON.stringify({passed:failures.length===0,routes:metadata.length,assertions:metadata.length*9+2,failures,results},null,2));
if(failures.length)process.exitCode=1;
