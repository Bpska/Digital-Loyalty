import { createServer } from '../frontend/node_modules/vite/dist/node/index.js';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
const root = path.resolve('frontend');
process.chdir(root);
await mkdir(path.join(root, '.local'), { recursive: true });
await writeFile(path.join(root, '.local/profile-qa.html'), '<html><head><meta name="viewport" content="width=device-width, initial-scale=1.0"></head><body><div id="root"></div><script type="module" src="/./.local/profile-qa.jsx"></script></body></html>');
await writeFile(path.join(root, '.local/profile-qa.jsx'), await readFile('../tmp/dashboard-date-fixture.jsx','utf8'));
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
 const waitFor=async(expression,label)=>{for(let i=0;i<160;i++){if(await evaluate(expression))return;await delay(100);}throw Error('Timed out: '+label);};
 const fill=async(selector,valueExpression)=>evaluate(`(()=>{const el=document.querySelector(${JSON.stringify(selector)});if(!el)throw Error('Missing field');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,${valueExpression});el.dispatchEvent(new Event('input',{bubbles:true}));})()`);
 const fillLabel=async(label,valueExpression)=>evaluate(`(()=>{const el=[...document.querySelectorAll('dialog label')].find(el=>el.textContent.startsWith(${JSON.stringify(label)}))?.querySelector('input');if(!el)throw Error('Missing label');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,${valueExpression});el.dispatchEvent(new Event('input',{bubbles:true}));})()`);


 for(const category of ['CAFE','SALON','HOTEL']){
  await send('Page.navigate',{url:'http://127.0.0.1:5183/.local/profile-qa.html?intro=none&category='+category});
  await waitFor(`!!document.querySelector('[aria-label="Choose dashboard date"]')`,'date picker '+category);
  async function selectDate(date){
   await evaluate(`document.querySelector('[aria-label="Choose dashboard date"]').click()`);
   await waitFor(`!!document.querySelector('[aria-label="Dashboard date"]')`,'date input');
   await fill('[aria-label="Dashboard date"]',JSON.stringify(date));await click('Apply');
   await waitFor(`!document.querySelector('[aria-label="Dashboard date"]')`,'date applied');await delay(250);
  }
  await selectDate('2026-11-02');
  assert(await evaluate(`document.querySelector('[aria-label="Choose dashboard date"]').textContent.includes('02 Nov 2026')`),category+' selected date is shown in the dashboard header');
  const label=category==='CAFE'?'02 Nov 2026 Sales':'02 Nov 2026 Revenue';
  const value=await evaluate(`(()=>{const label=Array.from(document.querySelectorAll('span,div')).find(el=>el.childElementCount===0&&el.textContent===${JSON.stringify(label)});return label?.parentElement?.textContent||'';})()`);
  assert(value.includes('360')&&!value.includes('999'),category+' selected-date KPI shows the matching amount');
  await evaluate(`document.querySelector('[aria-label="Choose dashboard date"]').click()`);await click('Refresh data');await delay(250);
  assert(await evaluate(`document.querySelector('[aria-label="Choose dashboard date"]').textContent.includes('02 Nov 2026')`),category+' refreshing preserves the selected date');
  assert(await evaluate(`document.body.innerText.includes(${JSON.stringify(category==='HOTEL'?'Client Two':category==='SALON'?'Client Two':'Second Service')})`),category+' matching orders/bookings are visible');
  await selectDate('2026-11-04');
  assert(await evaluate(`document.body.innerText.includes('04 Nov 2026 at a Glance') && !document.body.innerText.includes('Client One') && !document.body.innerText.includes('Client Two') && !document.body.innerText.includes('Second Service')`),category+' empty date does not fall back to unrelated bookings or sales');
  await evaluate(`document.querySelector('[aria-label="Choose dashboard date"]').click()`);
  assert(await evaluate(`!document.body.innerText.includes('Full DB History')`),category+' old Full DB History wording is removed');
  if(category==='CAFE')assert(await evaluate(`window.requestDates.includes('2026-11-02')&&window.requestDates.includes('2026-11-04')`),'Cafe sends the selected date to the analytics API');
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await delay(100);
  assert(await evaluate(`(()=>{const menu=document.querySelector('[aria-label="Dashboard date and period"]').getBoundingClientRect();return menu.left>=0&&menu.right<=innerWidth;})()`),category+' date picker fits mobile');
  await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1100,deviceScaleFactor:1,mobile:false});
 }
 assert(errors.length===0,'No dashboard date-filter runtime exceptions');
 await send('Browser.close');
} finally {ws?.close();chrome.kill();await server.close();}
