import { createServer } from '../frontend/node_modules/vite/dist/node/index.js';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
const root = path.resolve('frontend');
process.chdir(root);
await mkdir(path.join(root, '.local'), { recursive: true });
await writeFile(path.join(root, '.local/profile-qa.html'), '<html><head><meta name="viewport" content="width=device-width, initial-scale=1.0"></head><body><div id="root"></div><script type="module" src="/./.local/profile-qa.jsx"></script></body></html>');
await writeFile(path.join(root, '.local/profile-qa.jsx'), await readFile('../tmp/owner-breadcrumb-fixture.jsx','utf8'));
const server = await createServer({ root, server: { port: 5183, host: '127.0.0.1', strictPort: true }, logLevel: 'error' });
await server.listen();
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=9227', `--user-data-dir=${path.resolve('../tmp/profile-chrome-qa')}`, 'about:blank'], {windowsHide:true,stdio:'ignore'});
const delay = ms => new Promise(resolve=>setTimeout(resolve,ms));
let ws;
try {
 let tabs;
 for(let i=0;i<40;i++){try{tabs=await (await fetch('http://127.0.0.1:9227/json')).json();break;}catch{await delay(250);}}
 if(!tabs) throw Error('Browser did not start');
 ws = new WebSocket(tabs.find(tab=>tab.type==='page').webSocketDebuggerUrl);
 await new Promise(resolve=>ws.addEventListener('open',resolve,{once:true}));
 let seq=0; const pending=new Map();const errors=[];
 ws.addEventListener('message',event=>{const msg=JSON.parse(event.data); if(msg.id){const item=pending.get(msg.id);pending.delete(msg.id);msg.error?item.reject(Error(JSON.stringify(msg.error))):item.resolve(msg.result);}if(msg.method==='Runtime.exceptionThrown')errors.push(msg.params.exceptionDetails.text);});
 const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));});
 const evaluate=async(expression)=>{const result=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description||result.exceptionDetails.text);return result.result.value;};
 const assert=(condition,message)=>{if(!condition)throw Error(message);console.log('PASS '+message);};
 const click=async(text)=>evaluate(`(()=>{const button=[...document.querySelectorAll('button')].find(el=>el.textContent.trim()===${JSON.stringify(text)});if(!button)throw Error('Missing button: '+${JSON.stringify(text)});button.click();})()`);
 await send('Runtime.enable');await send('Page.enable');
 await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1100,deviceScaleFactor:1,mobile:false});
 for(const category of ['CAFE','HOTEL']){
  const home=category==='HOTEL'?'/hotel/dashboard':'/restaurant/dashboard';
  await send('Page.navigate',{url:`http://127.0.0.1:5183/.local/profile-qa.html?category=${category}`});
  for(let i=0;i<100;i++){if(await evaluate(`!!document.querySelector('nav[aria-label=Breadcrumb]')`))break;await delay(150);}
  const entries=await evaluate(`window.menus.flatMap(group=>group.items.map(item=>({path:item.path,label:item.label,section:group.label})))`);
  for(const entry of entries){
   await evaluate(`window.go(${JSON.stringify(entry.path)})`);await delay(65);
   const expected=entry.path===home?(category==='HOTEL'?'Hotel Dashboard':'Operations Dashboard'):entry.label;
   assert(await evaluate(`document.querySelectorAll('nav[aria-label=Breadcrumb]').length===1 && document.querySelector('nav[aria-label=Breadcrumb] [aria-current=page]').textContent===${JSON.stringify(expected)} && document.querySelector('nav[aria-label=Breadcrumb] a').getAttribute('href')===${JSON.stringify(home)}`),category+' breadcrumb '+entry.path);
  }
  for(const [path,label] of [['/settings/business','My Business Profile'],['/account/profile','Owner Profile'],['/settings/custom-theme','Custom Theme']]){
   await evaluate(`window.go(${JSON.stringify(path)})`);await delay(80);
   assert(await evaluate(`document.querySelector('nav[aria-label=Breadcrumb] [aria-current=page]').textContent===${JSON.stringify(label)} && document.querySelector('nav[aria-label=Breadcrumb] a').getAttribute('href')===${JSON.stringify(home)}`),category+' shared '+label+' retains correct panel');
  }
  const detail=category==='HOTEL'?'/hotel/bookings/booking-123/folio':'/restaurant/tables/table-123/order';
  const current=category==='HOTEL'?'Guest Folio & Checkout':'Table Order';
  const parent=category==='HOTEL'?'/hotel/bookings/booking-123':'/restaurant/tables';
  await evaluate(`window.go(${JSON.stringify(detail)})`);await delay(100);
  assert(await evaluate(`document.querySelector('nav[aria-label=Breadcrumb] [aria-current=page]').textContent===${JSON.stringify(current)} && !document.querySelector('nav[aria-label=Breadcrumb]').textContent.includes('123')`),category+' nested details use readable names');
  await evaluate(`document.querySelector('nav[aria-label=Breadcrumb] a[href="${parent}"]').click()`);await delay(80);
  assert(await evaluate(`window.path===${JSON.stringify(parent)}`),category+' parent link works');
  await evaluate(`window.go(-1)`);await delay(80);assert(await evaluate(`window.path===${JSON.stringify(detail)}`),category+' back works');
  await evaluate(`window.go(1)`);await delay(80);assert(await evaluate(`window.path===${JSON.stringify(parent)}`),category+' forward works');
  await evaluate(`window.go(${JSON.stringify(detail)})`);await delay(100);
  assert(await evaluate(`(()=>{const nav=document.querySelector('nav[aria-label=Breadcrumb]');const h=[...nav.querySelectorAll('a,[aria-current=page]')].map(el=>el.getBoundingClientRect().height);return Math.max(...h)<=28 && Math.max(...h)-Math.min(...h)<=1 && getComputedStyle(nav).borderTopWidth==='0px' && getComputedStyle(nav).boxShadow==='none';})()`),category+' uses uniform compact pills without an outer card');
  let shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});await writeFile(`../tmp/${category.toLowerCase()}-breadcrumb-desktop.png`,Buffer.from(shot.data,'base64'));
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await delay(100);
  assert(await evaluate(`document.documentElement.scrollWidth<=window.innerWidth && document.querySelector('nav[aria-label=Breadcrumb]').getBoundingClientRect().height<=140`),category+' breadcrumb fits mobile');
  shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});await writeFile(`../tmp/${category.toLowerCase()}-breadcrumb-mobile.png`,Buffer.from(shot.data,'base64'));
  await evaluate(`window.setNav('side')`);await delay(150);
  assert(await evaluate(`document.querySelectorAll('nav[aria-label=Breadcrumb]').length===1 && document.querySelector('nav[aria-label=Breadcrumb] a').getAttribute('href')===${JSON.stringify(home)}`),category+' sidebar layout has correct breadcrumb');
  await evaluate(`document.querySelector('nav[aria-label=Breadcrumb] a').click()`);await delay(100);
  assert(await evaluate(`window.path===${JSON.stringify(home)}`),category+' panel link returns to dashboard');
  await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1100,deviceScaleFactor:1,mobile:false});
 }
 assert(errors.length===0,'No browser runtime exceptions');
 await send('Browser.close');
} finally {ws?.close();chrome.kill();await server.close();}
