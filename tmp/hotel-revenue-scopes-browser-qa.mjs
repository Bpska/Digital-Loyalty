import { createServer } from '../frontend/node_modules/vite/dist/node/index.js';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
const root = path.resolve('frontend');
process.chdir(root);
await mkdir(path.join(root, '.local'), { recursive: true });
await writeFile(path.join(root, '.local/profile-qa.html'), '<html><head><meta name="viewport" content="width=device-width, initial-scale=1.0"></head><body><div id="root"></div><script type="module" src="/./.local/profile-qa.jsx"></script></body></html>');
await writeFile(path.join(root, '.local/profile-qa.jsx'), await readFile('../tmp/hotel-revenue-scopes-fixture.jsx','utf8'));
const server = await createServer({ root, server: { port: 5183, host: '127.0.0.1', strictPort: true }, logLevel: 'error' });
await server.listen();
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--disable-gpu','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows', '--no-first-run', '--remote-debugging-port=9227', `--user-data-dir=${path.resolve('../tmp/profile-chrome-qa')}`, 'about:blank'], {windowsHide:true,stdio:'ignore'});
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
 const waitFor=async(expression,label)=>{for(let i=0;i<160;i++){if(await evaluate(expression))return;await delay(100);}throw Error('Timed out: '+label);};
 const fill=async(selector,valueExpression)=>evaluate(`(()=>{const el=document.querySelector(${JSON.stringify(selector)});if(!el)throw Error('Missing field');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,${valueExpression});el.dispatchEvent(new Event('input',{bubbles:true}));})()`);
 const fillLabel=async(label,valueExpression)=>evaluate(`(()=>{const el=[...document.querySelectorAll('dialog label')].find(el=>el.textContent.startsWith(${JSON.stringify(label)}))?.querySelector('input');if(!el)throw Error('Missing label');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,${valueExpression});el.dispatchEvent(new Event('input',{bubbles:true}));})()`);



 await send('Page.navigate',{url:'http://127.0.0.1:5183/.local/profile-qa.html'});
 await waitFor(`window.revenueCalls?.length>0 && document.querySelector('[aria-label="Revenue date range"]')?.options.length===3`,'Front Desk revenue');
 const choose=async value=>evaluate(`(()=>{const el=document.querySelector('[aria-label="Revenue date range"]');Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(el,${JSON.stringify(value)});el.dispatchEvent(new Event('change',{bubbles:true}));})()`);
 assert(await evaluate(`Array.from(document.querySelector('[aria-label="Revenue date range"]').options).map(o=>o.textContent).join(',')==='Today,This Week,Custom Range' && window.revenueCalls.at(-1).url.includes('/front-desk/')`),'Front Desk has only Today, This Week and Custom Range and uses the restricted endpoint');
 await choose('this-week');await waitFor(`document.querySelector('.hotel-revenue-dashboard').getAttribute('aria-busy')==='false'`,'this week');
 assert(await evaluate(`(Date.parse(window.revenueCalls.at(-1).endDate)-Date.parse(window.revenueCalls.at(-1).startDate))/86400000<=6`),'This Week stays within the latest seven days');
 await choose('custom');await waitFor(`!!document.querySelector('[aria-label="Revenue start date"]')`,'custom dates');
 const bounds=await evaluate(`({start:document.querySelector('[aria-label="Revenue start date"]').min,end:document.querySelector('[aria-label="Revenue end date"]').max})`);
 assert((Date.parse(bounds.end)-Date.parse(bounds.start))/86400000===6,'Date pickers expose exactly the latest seven-day window');
 const older=new Date(Date.parse(bounds.start)-86400000).toISOString().slice(0,10);const before=await evaluate(`window.revenueCalls.length`);
 await fill('[aria-label="Revenue start date"]',JSON.stringify(older));await fill('[aria-label="Revenue end date"]',JSON.stringify(bounds.end));await click('Apply Range');
 assert(await evaluate(`window.revenueCalls.length===${before} && document.body.textContent.includes('Choose dates within the latest seven days')`),'Front Desk rejects custom dates outside its seven-day window');
 await fill('[aria-label="Revenue start date"]',JSON.stringify(bounds.start));await click('Apply Range');await waitFor(`window.revenueCalls.at(-1).startDate==='${bounds.start}' && document.querySelector('.hotel-revenue-dashboard').getAttribute('aria-busy')==='false'`,'valid custom range');
 assert(await evaluate(`document.getElementById('hotel-revenue-reports').textContent.includes('${bounds.start}')`),'Front Desk reports use the same bounded date range');
 await choose('today');await delay(700);await send('Page.captureScreenshot',{format:'png'}).then(result=>writeFile('../tmp/front-desk-revenue-week.png',Buffer.from(result.data,'base64')));
 await click('Hotel Dashboard');await waitFor(`Array.from(document.querySelectorAll('header button')).some(b=>b.textContent.includes('Full revenue history'))`,'Hotel Dashboard menu');
 await evaluate(`Array.from(document.querySelectorAll('header button')).find(b=>b.textContent.includes('Full revenue history')).click()`);
 await waitFor(`window.routePath==='/hotel/dashboard/revenue' && document.querySelector('[aria-label="Revenue date range"]')?.options.length===6 && window.revenueCalls.at(-1).url==='/business/hotel/revenue-analytics'`,'full Revenue Dashboard');
 assert(await evaluate(`document.querySelector('main').textContent.includes('Hotel Dashboard') && !!document.getElementById('hotel-revenue-reports')`),'Hotel Dashboard has a separate full Revenue Dashboard with reports');
 await choose('this-year');await waitFor(`window.revenueCalls.at(-1).startDate.endsWith('-01-01') && document.querySelector('.hotel-revenue-dashboard').getAttribute('aria-busy')==='false'`,'full calendar year');
 assert(await evaluate(`window.revenueCalls.at(-1).url==='/business/hotel/revenue-analytics' && !document.body.textContent.includes('Front Desk shows the latest seven days')`),'Full dashboard retains year/month/history filters without the Front Desk limit');
 await choose('custom');await waitFor(`!!document.querySelector('[aria-label="Revenue start date"]')`,'full custom dates');
 assert(await evaluate(`!document.querySelector('[aria-label="Revenue start date"]').min && !document.querySelector('[aria-label="Revenue end date"]').max`),'Full dashboard date inputs are not constrained to seven days');
 await fill('[aria-label="Revenue start date"]',JSON.stringify('2026-01-01'));await fill('[aria-label="Revenue end date"]',JSON.stringify('2026-01-03'));await click('Apply Range');await waitFor(`window.revenueCalls.at(-1).startDate==='2026-01-01' && window.revenueCalls.at(-1).endDate==='2026-01-03'`,'historic full range');
 await click('Export CSV');await waitFor(`window.lastCsv.includes('2026-01-01')`,'historic CSV');assert(true,'Full dashboard exports the selected historical range');
 await choose('today');await delay(700);await send('Page.captureScreenshot',{format:'png'}).then(result=>writeFile('../tmp/hotel-dashboard-full-revenue.png',Buffer.from(result.data,'base64')));
 assert(errors.length===0,'No browser runtime errors across both dashboards');await send('Browser.close');
}finally{ws?.close();chrome.kill();await server.close();}

