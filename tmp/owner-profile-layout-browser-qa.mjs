import { createServer } from '../frontend/node_modules/vite/dist/node/index.js';
import { mkdir, writeFile, readFile, readdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
const root = path.resolve('frontend');
process.chdir(root);
await mkdir(path.join(root, '.local'), { recursive: true });
await writeFile(path.join(root, '.local/profile-qa.html'), '<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head><body><div id="root"></div><script type="module" src="/./.local/profile-qa.jsx"></script></body></html>');
await writeFile(path.join(root, '.local/profile-qa.jsx'), await readFile('../tmp/owner-profile-layout-fixture.jsx','utf8'));
const server = await createServer({ root, optimizeDeps: { include: ['jspdf', 'html2canvas'] }, server: { port: 5188, host: '127.0.0.1', strictPort: true }, logLevel: 'error' });
await server.listen();
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--disable-gpu','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows', '--no-first-run', '--remote-debugging-port=9232', `--user-data-dir=${path.resolve('../tmp/flutter-hotel-preview-qa')}`, 'about:blank'], {windowsHide:true,stdio:'ignore'});
const delay = ms => new Promise(resolve=>setTimeout(resolve,ms));
let ws;
try {
 let tabs;
 for(let i=0;i<40;i++){try{tabs=await (await fetch('http://127.0.0.1:9232/json')).json();break;}catch{await delay(250);}}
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
 const waitFor=async(expression,label)=>{for(let i=0;i<1200;i++){if(await evaluate(expression))return;await delay(100);}throw Error('Timed out: '+label);};
 const fill=async(selector,valueExpression)=>evaluate(`(()=>{const el=document.querySelector(${JSON.stringify(selector)});if(!el)throw Error('Missing field');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,${valueExpression});el.dispatchEvent(new Event('input',{bubbles:true}));})()`);
 const fillLabel=async(label,valueExpression)=>evaluate(`(()=>{const el=[...document.querySelectorAll('dialog label')].find(el=>el.textContent.startsWith(${JSON.stringify(label)}))?.querySelector('input');if(!el)throw Error('Missing label');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,${valueExpression});el.dispatchEvent(new Event('input',{bubbles:true}));})()`);



 for(const category of ['HOTEL','CAFE','SALON']){
  await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1100,deviceScaleFactor:1,mobile:false});
  await send('Page.navigate',{url:'http://127.0.0.1:5188/.local/profile-qa.html?business='+category});
  await waitFor(`document.querySelector('#owner-active-sessions')?.children.length===4`,'first four sessions');
  const tops=await evaluate(`[...document.querySelector('form').querySelectorAll('input')].map(e=>Math.round(e.getBoundingClientRect().top))`);
  assert(tops.length===3&&new Set(tops).size===1,category+' password inputs align at the same height');
  assert(await evaluate(`document.querySelector('#owner-active-sessions').children.length===4`),category+' starts with four sessions');
  await click('Show more (3)');assert(await evaluate(`document.querySelector('#owner-active-sessions').children.length===7&&document.querySelector('[aria-controls="owner-active-sessions"]').getAttribute('aria-expanded')==='true'`),category+' Show more reveals remaining sessions');
  await click('Show less');assert(await evaluate(`document.querySelector('#owner-active-sessions').children.length===4`),category+' Show less restores four sessions');
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await delay(250);
  const mobile=await evaluate(`(()=>{const boxes=[...document.querySelector('form').querySelectorAll('input')].map(e=>e.getBoundingClientRect());return {stacked:boxes[0].top<boxes[1].top&&boxes[1].top<boxes[2].top,overflow:document.documentElement.scrollWidth>window.innerWidth};})()`);
  assert(mobile.stacked&&!mobile.overflow,category+' mobile password fields stack without horizontal overflow');
 }
 await send('Page.navigate',{url:'http://127.0.0.1:5188/.local/profile-qa.html?business=HOTEL&count=4'});await waitFor(`document.querySelector('#owner-active-sessions')?.children.length===4`,'four-session threshold');
 assert(await evaluate(`document.querySelector('[aria-controls="owner-active-sessions"]')===null`),'Show more stays hidden when there are only four sessions');
 await send('Page.navigate',{url:'http://127.0.0.1:5188/.local/profile-qa.html?business=HOTEL&count=0'});await waitFor(`document.body.textContent.includes('No active sessions found.')`,'empty sessions');
 assert(await evaluate(`document.querySelector('[aria-controls="owner-active-sessions"]')===null`),'Empty session list has no Show more button');
 assert(errors.length===0,'No browser runtime errors');
 await send('Browser.close');
}finally{ws?.close();chrome.kill();await server.close();}
