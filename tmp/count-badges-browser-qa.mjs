import { createServer } from '../frontend/node_modules/vite/dist/node/index.js';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
const root = path.resolve('frontend');
process.chdir(root);
await mkdir(path.join(root, '.local'), { recursive: true });
await writeFile(path.join(root, '.local/profile-qa.html'), '<html><head><meta name="viewport" content="width=device-width, initial-scale=1.0"></head><body><div id="root"></div><script type="module" src="/./.local/profile-qa.jsx"></script></body></html>');
await writeFile(path.join(root, '.local/profile-qa.jsx'), await readFile('../tmp/count-badges-fixture.jsx','utf8'));
const server = await createServer({ root, server: { port: 5183, host: '127.0.0.1', strictPort: true }, logLevel: 'error' });
await server.listen();
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--disable-gpu', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--no-first-run', '--remote-debugging-port=9227', `--user-data-dir=${path.resolve('../tmp/profile-chrome-qa')}`, 'about:blank'], {windowsHide:true,stdio:'ignore'});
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
 await send('Page.bringToFront');
 for(const category of ['HOTEL','CAFE','SALON']){
 await send('Page.navigate',{url:'http://127.0.0.1:5183/.local/profile-qa.html?category='+category});
 if(category==='HOTEL'){
 await waitFor(`document.querySelector('.booking-source-tabs')?.textContent.includes('All Bookings')`,'hotel filters loaded');
 assert(await evaluate(`[...document.querySelectorAll('.booking-source-tabs span')].every(el=>el.textContent.trim()!=='0')`),'hotel hides all empty source badges');
 assert(await evaluate(`[...document.querySelectorAll('.booking-source-tabs span')].filter(el=>el.textContent.trim()==='1').length===2`),'hotel retains both non-zero source badges');
 assert(await evaluate(`document.querySelector('tbody')?.textContent.includes('Paid: '+String.fromCharCode(0x20b9)+'0')`),'financial zero remains visible');
 await click('Walk-Ins');await waitFor(`document.querySelector('tbody').textContent.includes('No reservations')`,'empty tab still works');
 }else if(category==='CAFE'){
 await waitFor(`[...document.querySelectorAll('button')].some(el=>el.textContent.trim()==='All Active (1)')`,'cafe kitchen loaded');
 assert(await evaluate(`[...document.querySelectorAll('button')].some(el=>el.textContent.trim()==='New (1)')`),'cafe retains non-zero kitchen tab counts');
 assert(await evaluate(`![...document.querySelectorAll('button')].some(el=>/^(Cooking|Ready)\s*\(0\)$/.test(el.textContent.trim()))`),'cafe hides zero kitchen tab counts');
 await click('Ready');
 }else{
 await waitFor(`[...document.querySelectorAll('button')].some(el=>el.textContent.trim()==='All Bookings (1)')`,'salon booking filters loaded');
 assert(await evaluate(`![...document.querySelectorAll('button')].some(el=>/\(0\)/.test(el.textContent))`),'salon hides empty booking tab counts');
 assert(await evaluate(`[...document.querySelectorAll('button')].filter(el=>/\(1\)/.test(el.textContent)).length>=2`),'salon retains positive booking counts');
 }
 }
 assert(errors.length===0,'no browser exceptions across three panels');
} finally {if(ws){try{ws.send(JSON.stringify({id:99999,method:'Browser.close'}));}catch{}ws.close();}chrome.kill();await server.close();}
