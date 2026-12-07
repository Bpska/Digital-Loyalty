import { createServer } from '../frontend/node_modules/vite/dist/node/index.js';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
const root = path.resolve('frontend');
process.chdir(root);
await mkdir(path.join(root, '.local'), { recursive: true });
await writeFile(path.join(root, '.local/profile-qa.html'), '<html><head><meta name="viewport" content="width=device-width, initial-scale=1.0"></head><body><div id="root"></div><script type="module" src="/./.local/profile-qa.jsx"></script></body></html>');
await writeFile(path.join(root, '.local/profile-qa.jsx'), await readFile('../tmp/cross-business-fixture.jsx','utf8'));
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
 const visit=async(category,view='profile')=>{
  await send('Page.navigate',{url:`http://127.0.0.1:5183/.local/profile-qa.html?category=${category}&view=${view}`});
  for(let i=0;i<100;i++){const ready=await evaluate(`document.body.innerText.includes(${JSON.stringify(view==='dashboard'?'Today at a Glance':view==='owner'?'Set profile photo':'Business Identity')})`);if(ready)return;await delay(150);}
  throw Error(`Could not load ${category} ${view}`);
 };
 for(const category of ['CAFE','HOTEL']) {
  await visit(category);
  assert(await evaluate(`!window.navMenus.find(group=>group.id==='discovery-explore').items.some(item=>['own-heylane-page','hotel-storefront'].includes(item.id)) && !window.navMenus.flatMap(group=>group.items||[]).some(item=>item.path==='/billing/invoices')`),category+' navigation keeps profiles and GST out of Discovery and billing');
  assert(await evaluate(`!!document.querySelector('input[aria-label="Upload business logo"]') && document.body.innerText.includes('Exact business location')`),category+' identity has device logo upload and map picker');
  let doc=await send('DOM.getDocument');let input=await send('DOM.querySelector',{nodeId:doc.root.nodeId,selector:'input[aria-label="Upload business logo"]'});
  await send('DOM.setFileInputFiles',{nodeId:input.nodeId,files:[path.resolve('public/cafe_storefront_illustration.png')]});await delay(300);
  await click('Save Changes');await delay(200);
  assert(await evaluate(`!!window.saved?.metadata.logoUrl`),category+' logo persists via branch profile API');
  await click('Hours');await delay(100);assert(await evaluate(`document.querySelectorAll('input[type=time]').length===14`),category+' compact seven-day hours editor is available');
  await click('Tax & GST');await delay(200);assert(await evaluate(`!!document.querySelector('[aria-label="GSTIN"]')`),category+' editable GST configuration is inside Business Profile');
  await click('Save Tax & GST');await delay(100);assert(await evaluate(`window.taxConfig.defaultGstRate===18`),category+' GST save succeeds');
  await click('Live App Preview');await delay(100);
  assert(await evaluate(`(()=>{const preview=document.querySelector('[aria-label="Customer app preview"]');const tabs=[...document.querySelectorAll('button')].find(el=>el.textContent.trim()==='Live App Preview').parentElement;return preview.getBoundingClientRect().left>tabs.getBoundingClientRect().right && getComputedStyle(preview.querySelector('.no-scrollbar')).scrollbarWidth==='none';})()`),category+' live preview is raised on the right with hidden scrollbar');
  if(category==='HOTEL')assert(await evaluate(`document.querySelector('[aria-label="Customer app preview"]').textContent.includes('15:00')`),'Hotel preview retains existing check-in time');
  await visit(category,'owner');assert(await evaluate(`document.body.textContent.includes('Owner Profile') && !!document.querySelector('input[aria-label="Upload owner profile photo"]')`),category+' Owner Profile supports account photo upload');
  await visit(category,'dashboard');
  assert(await evaluate(`(()=>{const aside=document.querySelector('aside[aria-label="Recent business activity"]');const all=[...document.querySelectorAll('h2')];const summary=all.find(el=>el.textContent.includes('at a Glance')).parentElement;return aside.getBoundingClientRect().height>600 && summary.getBoundingClientRect().top>=aside.getBoundingClientRect().bottom && summary.getBoundingClientRect().left>=aside.getBoundingClientRect().left-2;})()`),category+' dashboard has tall activity panel with lower-right financial summary');
  assert(await evaluate(`document.querySelector('aside').querySelectorAll('button[aria-label^="View "]').length>0`),category+' recent activity contains real-data-shaped clickable cards');
  let shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});await writeFile(`../tmp/${category.toLowerCase()}-dashboard-unified.png`,Buffer.from(shot.data,'base64'));
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await delay(100);assert(await evaluate(`document.documentElement.scrollWidth<=window.innerWidth`),category+' dashboard fits mobile viewport');
  await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1100,deviceScaleFactor:1,mobile:false});
 }
 assert(errors.length===0,'No browser runtime exceptions across both business panels');
 await send('Browser.close');
} finally {ws?.close();chrome.kill();await server.close();}
