import { createServer } from '../frontend/node_modules/vite/dist/node/index.js';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
const root = path.resolve('frontend');
process.chdir(root);
await mkdir(path.join(root, '.local'), { recursive: true });
await writeFile(path.join(root, '.local/profile-qa.html'), '<html><head><meta name="viewport" content="width=device-width, initial-scale=1.0"></head><body><div id="root"></div><script type="module" src="/./.local/profile-qa.jsx"></script></body></html>');
await writeFile(path.join(root, '.local/profile-qa.jsx'), await readFile('../tmp/right-exit-fixture.jsx','utf8'));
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
 const exit=async(selector,button,label)=>{
  await waitFor(`!!document.querySelector(${JSON.stringify(selector)})`,'open '+label);await delay(500);
  const state=await evaluate(`(()=>{const p=document.querySelector(${JSON.stringify(selector)});const start=p.getBoundingClientRect().left;document.querySelector(${JSON.stringify(button)}).click();const animation=p.getAnimations().find(a=>a.id==='business-panel-exit-right');if(!animation)return {animated:false};animation.pause();animation.currentTime=160;window.exitAnimation=animation;return {animated:true,connected:p.isConnected,closing:p.dataset.rightSlideClosing,shift:p.getBoundingClientRect().left-start};})()`);
  assert(state.animated&&state.connected&&state.closing==='true'&&state.shift>10,label+' moves right while staying mounted during closing');
  await evaluate(`window.exitAnimation.finish()`);await waitFor(`!document.querySelector(${JSON.stringify(selector)})`,'closed '+label);
 };
 for(const category of ['CAFE','SALON','HOTEL']){
  await send('Page.navigate',{url:'http://127.0.0.1:5183/.local/profile-qa.html?category='+category});await waitFor(`document.body.innerText.includes('No staff panels yet')`,'page');
  await click('Create staff panel');await exit('dialog[open]','[aria-label="Close staff panel form"]',category+' staff panel');
  await evaluate(`window.dispatchEvent(new CustomEvent('heylane_open_command_palette'))`);await exit('.command-panel','[aria-label="Close search"]',category+' search');
  await evaluate(`document.querySelector('[aria-label="Notifications"]').click()`);await exit('[aria-label="Notifications panel"]','[aria-label="Close notifications"]',category+' notifications');
  if(category==='CAFE'){
   await evaluate(`window.navigateTest('/inventory/categories')`);await waitFor(`document.body.innerText.includes('+ Add Category')`,'categories');await click('+ Add Category');await exit('.category-dialog-panel','[aria-label="Close category dialog"]','Add Category');
   await evaluate(`window.navigateTest('/inventory/items/new')`);await waitFor(`document.body.innerText.includes('Add First Item')`,'items');await click('Add Item');await exit('.category-dialog-panel','[aria-label="Close item dialog"]','Add Item');
   await click('Add Item');await waitFor(`!!document.querySelector('.category-dialog-panel')`,'reopen item');await delay(500);await evaluate(`document.querySelector('.category-dialog-actions button[type="button"]').click()`);await waitFor(`!document.querySelector('.category-dialog-panel')`,'Cancel closes');
   await click('Add Item');await waitFor(`!!document.querySelector('.category-dialog-panel')`,'item reduce');await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});await evaluate(`document.querySelector('[aria-label="Close item dialog"]').click()`);await waitFor(`!document.querySelector('.category-dialog-panel')`,'reduced motion');
   assert(await evaluate(`document.body.style.overflow!=='hidden'`),'Reduced motion closes immediately and restores page scrolling');await send('Emulation.setEmulatedMedia',{features:[]});
  }
  if(category==='HOTEL'){await evaluate(`window.navigateTest('/hotel/qa-drawer')`);await exit('[aria-label="Hotel booking actions"]','[aria-label="Close hotel booking actions"]','Hotel action drawer');}
 }
 assert(errors.length===0,'No browser runtime errors');await send('Browser.close');
} finally {ws?.close();chrome.kill();await server.close();}
