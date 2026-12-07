import { createServer } from '../frontend/node_modules/vite/dist/node/index.js';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
const root = path.resolve('frontend');
process.chdir(root);
await mkdir(path.join(root, '.local'), { recursive: true });
await writeFile(path.join(root, '.local/profile-qa.html'), '<html><head><meta name="viewport" content="width=device-width, initial-scale=1.0"></head><body><div id="root"></div><script type="module" src="/./.local/profile-qa.jsx"></script></body></html>');
await writeFile(path.join(root, '.local/profile-qa.jsx'), await readFile('../tmp/category-without-amenities-fixture.jsx','utf8'));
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
 await waitFor(`document.body.textContent.includes('Edit Category')`,'categories page');
 assert(await evaluate(`!document.body.textContent.includes('Private balcony') && !document.body.textContent.includes('Free Wi-Fi')`),'Category cards no longer display amenities');
 await click('Add Category');await waitFor(`!!document.querySelector('[aria-label="Category name"]') && document.querySelectorAll('.room-photo-category').length===3`,'category form');
 assert(await evaluate(`!document.querySelector('.room-setup-amenities') && !document.querySelector('dialog').textContent.toLowerCase().includes('amenities')`),'Add Category has details and media without amenities');
 await fill('[aria-label="Category name"]',JSON.stringify('Room-only Facilities'));await click('Create category');await waitFor(`!document.querySelector('dialog') && window.categoryCalls.length===1`,'saved');
 assert(await evaluate(`!('amenityCodes' in window.categoryCalls[0])`),'Category save omits amenity fields');
 await evaluate(`Array.from(document.querySelectorAll('button')).find(b=>b.textContent.trim()==='Edit Category').click()`);await waitFor(`!!document.querySelector('[aria-label="Category name"]')`,'edit category');
 assert(await evaluate(`!document.querySelector('.room-setup-amenities')`),'Edit Category also excludes amenities');
 await evaluate(`document.querySelector('[aria-label="Close room setup"]').click()`);await waitFor(`!document.querySelector('dialog')`,'closed');
 await evaluate(`Array.from(document.querySelectorAll('button')).find(b=>b.textContent.trim().startsWith('Media')).click()`);await waitFor(`!!document.querySelector('.category-media-gallery')`,'gallery');
 assert(await evaluate(`!document.querySelector('.category-media-gallery').textContent.toLowerCase().includes('amenities')`),'Category gallery does not display amenities');
 await send('Page.navigate',{url:'http://127.0.0.1:5183/.local/profile-qa.html?manage=1'});await waitFor(`!!document.querySelector('[aria-label="Copy room 101"]')`,'rooms');await click('Add Room');await waitFor(`document.querySelectorAll('.room-amenity-toggle').length>0`,'room amenities');
 assert(await evaluate(`!!document.querySelector('.room-setup-amenities') && document.querySelectorAll('.room-amenity-options input').length===2`),'Add Room still has amenities checklists');
 assert(errors.length===0,'No browser runtime errors');await send('Browser.close');
}finally{ws?.close();chrome.kill();await server.close();}
