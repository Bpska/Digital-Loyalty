import { createServer } from '../frontend/node_modules/vite/dist/node/index.js';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
const root = path.resolve('frontend');
process.chdir(root);
await mkdir(path.join(root, '.local'), { recursive: true });
await writeFile(path.join(root, '.local/profile-qa.html'), '<html><head><meta name="viewport" content="width=device-width, initial-scale=1.0"></head><body><div id="root"></div><script type="module" src="/./.local/profile-qa.jsx"></script></body></html>');
await writeFile(path.join(root, '.local/profile-qa.jsx'), await readFile('../tmp/breadcrumb-fixture.jsx','utf8'));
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
 await send('Page.navigate',{url:'http://127.0.0.1:5183/.local/profile-qa.html'});
 for(let i=0;i<100;i++){if(await evaluate(`!!document.querySelector('nav[aria-label=Breadcrumb]')`))break;await delay(150);}
 const crumbs=()=>evaluate(`Array.from(document.querySelector('nav[aria-label=Breadcrumb]').querySelectorAll('li')).map(li=>li.textContent)`);
 assert(JSON.stringify(await crumbs())===JSON.stringify(['Salon Owner Panel','Appointments','Walk-in / Client Booking']),'Walk-in breadcrumb shows panel, section and current subsection');
 assert(await evaluate(`!document.body.innerText.includes('Back to All Appointments')`),'Marked back bar is replaced by shared breadcrumb');
 await evaluate(`document.querySelector('nav[aria-label=Breadcrumb] a[href="/salon/bookings"]').click()`);await delay(150);
 assert(await evaluate(`window.path==='/salon/bookings' && document.querySelector('[aria-current=page]').textContent==='All Bookings & Slots'`),'Appointments link navigates to booking overview');
 await evaluate(`window.go(-1)`);await delay(150);
 assert(await evaluate(`window.path==='/salon/book'`),'Browser back returns to walk-in');
 await evaluate(`window.go(1)`);await delay(150);
 assert(await evaluate(`window.path==='/salon/bookings'`),'Browser forward restores booking overview');
 const entries=await evaluate(`window.menus.flatMap(group=>group.items.map(item=>({path:item.path,label:item.label})))`);
 for(const entry of entries){
  await evaluate(`window.go(${JSON.stringify(entry.path)})`);await delay(80);
  assert(await evaluate(`document.querySelectorAll('nav[aria-label=Breadcrumb]').length===1 && document.querySelector('nav[aria-label=Breadcrumb] [aria-current=page]').textContent===${JSON.stringify(entry.path==='/salon/dashboard'?'Salon Dashboard':entry.label)}`),'Correct shared trail for '+entry.path);
 }
 await evaluate(`window.go('/salon/staff/salary/staff-123')`);await delay(120);
 assert(await evaluate(`document.querySelector('[aria-current=page]').textContent==='Salary Details' && !document.querySelector('nav[aria-label=Breadcrumb]').textContent.includes('staff-123')`),'Detail trail uses readable names and keeps parent salary link');
 for(const [path,label] of [['/settings/business','My Business Profile'],['/account/profile','Owner Profile'],['/settings/custom-theme','Custom Theme'],['/salon/loyalty/rewards','Rewards']]){
  await evaluate(`window.go(${JSON.stringify(path)})`);await delay(100);
  assert(await evaluate(`document.querySelector('nav[aria-label=Breadcrumb] [aria-current=page]').textContent===${JSON.stringify(label)}`),'Correct trail for '+label);
 }
 await evaluate(`window.go('/salon/book')`);await delay(100);
 let shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});await writeFile('../tmp/salon-breadcrumb-desktop.png',Buffer.from(shot.data,'base64'));
 await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await delay(150);
 assert(await evaluate(`document.documentElement.scrollWidth<=window.innerWidth && document.querySelector('nav[aria-label=Breadcrumb]').getBoundingClientRect().height<140`),'Breadcrumb wraps cleanly without mobile overflow');
 shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});await writeFile('../tmp/salon-breadcrumb-mobile.png',Buffer.from(shot.data,'base64'));
 await evaluate(`window.setNav('side')`);await delay(200);
 assert(await evaluate(`document.querySelectorAll('nav[aria-label=Breadcrumb]').length===1 && document.querySelector('[aria-current=page]').textContent==='Walk-in / Client Booking'`),'Breadcrumb also appears in sidebar navigation layout');
 await evaluate(`document.querySelector('nav[aria-label=Breadcrumb] a').click()`);await delay(120);
 assert(await evaluate(`window.path==='/salon/dashboard'`),'Panel link returns to salon dashboard');
 await evaluate(`window.go('/salon/services/new')`);await delay(150);
 assert(await evaluate(`(()=>{const nav=document.querySelector('nav[aria-label=Breadcrumb]');const heights=[...nav.querySelectorAll('a,[aria-current=page]')].map(el=>el.getBoundingClientRect().height);return Math.max(...heights)-Math.min(...heights)<=1 && Math.max(...heights)<=28;})()`),'All breadcrumb pills have the same compact height');
 assert(await evaluate(`(()=>{const nav=document.querySelector('nav[aria-label=Breadcrumb]');const title=document.querySelector('main h1');const gap=title.getBoundingClientRect().top-nav.getBoundingClientRect().bottom;return gap>=0 && gap<=8 && !document.body.innerText.includes('All services');})()`),'Add Service begins directly below breadcrumb without duplicate back row');
 assert(errors.length===0,'No browser runtime exceptions');
 await send('Browser.close');
} finally {ws?.close();chrome.kill();await server.close();}
