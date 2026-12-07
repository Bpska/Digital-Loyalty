import { createServer } from '../frontend/node_modules/vite/dist/node/index.js';
import { mkdir, writeFile, readFile, readdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
const root = path.resolve('frontend');
process.chdir(root);
await mkdir(path.join(root, '.local'), { recursive: true });
await writeFile(path.join(root, '.local/profile-qa.html'), '<html><head><meta name="viewport" content="width=device-width, initial-scale=1.0"></head><body><div id="root"></div><script type="module" src="/./.local/profile-qa.jsx"></script></body></html>');
await writeFile(path.join(root, '.local/profile-qa.jsx'), await readFile('../tmp/business-weekly-fixture.jsx','utf8'));
const server = await createServer({ root, optimizeDeps: { include: ['jspdf', 'html2canvas'] }, server: { port: 5186, host: '127.0.0.1', strictPort: true }, logLevel: 'error' });
await server.listen();
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--disable-gpu','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows', '--no-first-run', '--remote-debugging-port=9230', `--user-data-dir=${path.resolve('../tmp/business-weekly-chrome-qa')}`, 'about:blank'], {windowsHide:true,stdio:'ignore'});
const delay = ms => new Promise(resolve=>setTimeout(resolve,ms));
let ws;
try {
 let tabs;
 for(let i=0;i<40;i++){try{tabs=await (await fetch('http://127.0.0.1:9230/json')).json();break;}catch{await delay(250);}}
 if(!tabs) throw Error('Browser did not start');
 ws = new WebSocket(tabs.find(tab=>tab.type==='page').webSocketDebuggerUrl);
 await new Promise(resolve=>ws.addEventListener('open',resolve,{once:true}));
 let seq=0; const pending=new Map();const errors=[];
 ws.addEventListener('message',event=>{const msg=JSON.parse(event.data); if(msg.id){const item=pending.get(msg.id);pending.delete(msg.id);msg.error?item.reject(Error(JSON.stringify(msg.error))):item.resolve(msg.result);}if(msg.method==='Runtime.exceptionThrown')errors.push(msg.params.exceptionDetails.text);});
 const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;setTimeout(()=>{if(pending.has(id)){pending.delete(id);reject(Error('CDP timeout: '+method));}},120000).unref();pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));});
 const evaluate=async(expression)=>{const result=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description||result.exceptionDetails.text);return result.result.value;};
 const assert=(condition,message)=>{if(!condition)throw Error(message);console.log('PASS '+message);};
 const click=async(text)=>evaluate(`(()=>{const button=[...document.querySelectorAll('button')].find(el=>el.textContent.trim()===${JSON.stringify(text)});if(!button)throw Error('Missing button: '+${JSON.stringify(text)});button.click();})()`);
 await send('Runtime.enable');await send('Page.enable');
 await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1100,deviceScaleFactor:1,mobile:false});
 const waitFor=async(expression,label)=>{for(let i=0;i<160;i++){if(await evaluate(expression))return;await delay(100);}throw Error('Timed out: '+label);};
 const fill=async(selector,valueExpression)=>evaluate(`(()=>{const el=document.querySelector(${JSON.stringify(selector)});if(!el)throw Error('Missing field');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,${valueExpression});el.dispatchEvent(new Event('input',{bubbles:true}));})()`);
 const fillLabel=async(label,valueExpression)=>evaluate(`(()=>{const el=[...document.querySelectorAll('dialog label')].find(el=>el.textContent.startsWith(${JSON.stringify(label)}))?.querySelector('input');if(!el)throw Error('Missing label');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,${valueExpression});el.dispatchEvent(new Event('input',{bubbles:true}));})()`);



 await mkdir('../tmp/business-weekly-downloads',{recursive:true});
 await send('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:path.resolve('../tmp/business-weekly-downloads'),eventsEnabled:true});
 let downloaded=0;ws.addEventListener('message',event=>{const message=JSON.parse(event.data);if(message.method==='Browser.downloadProgress'&&message.params.state==='completed')downloaded++;});
 for(const kind of ['CAFE','SALON']){
  await send('Page.navigate',{url:'http://127.0.0.1:5186/.local/profile-qa.html'+(kind==='SALON'?'?salon=1':'')});
  await waitFor(`!!document.querySelector('.weekly-stat-grid')`,'business report');
  const values=kind==='CAFE'?['350.25','150.25']:['600.25','250.10'];
  assert(await evaluate(`document.querySelector('.weekly-stat-grid').textContent.includes('${values[0]}') && document.querySelector('.weekly-stat-grid').textContent.includes('${values[1]}')`),kind+' shows database-verified collections and expenses');
  assert(await evaluate(`!document.querySelector('.hotel-weekly-report').textContent.includes('Rooms booked')`),kind+' has business-specific metrics without hotel room labels');
  await evaluate(`Array.from(document.querySelectorAll('details')).forEach(el=>el.open=true)`);
  assert(await evaluate(`document.querySelector('.hotel-weekly-report').textContent.includes('${kind==='CAFE'?'Cappuccino':'QA Stylist'}')`),kind+' detailed activity uses its own items or stylist records');
  await send('Page.captureScreenshot',{format:'png'}).then(result=>writeFile('../tmp/'+kind.toLowerCase()+'-weekly-desktop.png',Buffer.from(result.data,'base64')));
  await evaluate(`document.querySelector('[aria-label="Profile Menu"]').click()`);await waitFor(`Array.from(document.querySelectorAll('button')).some(el=>el.textContent.trim()==='Weekly Report')`,'profile menu');await click('Weekly Report');
  assert(true,kind+' Weekly Report appears in the Profile menu');
  await evaluate(`document.querySelector('[aria-label="Previous week"]').click()`);await waitFor(`document.body.textContent.includes('No activity or payments recorded')`,'empty week');
  await click('This week');await waitFor(`document.querySelector('.weekly-stat-grid')?.textContent.includes('${values[0]}')`,'restore current week');
  assert(true,kind+' week navigation updates report data');
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await delay(200);
  assert(await evaluate(`document.documentElement.scrollWidth<=390`),kind+' page fits the mobile viewport');
  await send('Page.captureScreenshot',{format:'png'}).then(result=>writeFile('../tmp/'+kind.toLowerCase()+'-weekly-mobile.png',Buffer.from(result.data,'base64')));
  await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1100,deviceScaleFactor:1,mobile:false});
  const before=downloaded;await click('Download report');for(let i=0;i<500&&downloaded===before;i++)await delay(100);assert(downloaded>before,kind+' Download report button saves a branded PDF');
  await evaluate(`window.qaFailure=true`);await click('Refresh');await waitFor(`!!document.querySelector('[role="alert"]')`,'error state');
  assert(await evaluate(`Array.from(document.querySelectorAll('button')).find(el=>el.textContent.includes('Download report')).disabled`),kind+' cannot download stale data after a report error');
  await evaluate(`window.qaFailure=false`);await click('Try again');await waitFor(`!!document.querySelector('.weekly-stat-grid')`,'retry');
 }
 const hotel=await evaluate(`(async()=>{const {downloadWeeklyReport}=await import('/src/modules/hotel/utils/weeklyReportPdf.js');const r=await downloadWeeklyReport(window.qaReports.HOTEL,{save:false});return {pages:r.pages,size:r.blob.size};})()`);
 assert(hotel.pages>=2 && hotel.size>100000,'Hotel PDF still exports correctly using the shared page renderer');
 assert(errors.length===0,'No browser runtime errors in caf? or salon weekly reports');
 await send('Browser.close');
}finally{ws?.close();chrome.kill();await server.close();}
