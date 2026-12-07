import { createServer } from '../frontend/node_modules/vite/dist/node/index.js';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
const root = path.resolve('frontend');
process.chdir(root);
await mkdir(path.join(root, '.local'), { recursive: true });
await writeFile(path.join(root, '.local/profile-qa.html'), '<html><head><meta name="viewport" content="width=device-width, initial-scale=1.0"></head><body><div id="root"></div><script type="module" src="/./.local/profile-qa.jsx"></script></body></html>');
await writeFile(path.join(root, '.local/profile-qa.jsx'), await readFile('../tmp/edit-room-page-fixture.jsx','utf8'));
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
 await waitFor(`!!document.querySelector('[aria-label="Copy room 101"]')`,'room card');await click('Edit');
 await waitFor(`document.querySelector('dialog h2')?.textContent==='Edit room #101' && document.querySelectorAll('.room-amenity-group').length===2`,'full room editor');
 assert(await evaluate(`document.querySelector('[aria-label="Room numbers"]').value==='101' && document.querySelector('[aria-label="Floor level"]').value==='2' && document.querySelectorAll('.room-photo-previews img').length===1 && document.querySelector('.room-amenity-group input').checked`),'Edit opens the full form with saved number, floor, photo and amenities');
 assert(await evaluate(`!document.querySelector('[aria-label="Room category"]').disabled && !document.querySelector('[aria-label="Room status"]')`),'Full details editor supports category changes and separates operational status');
 await fill('[aria-label="Room numbers"]',JSON.stringify('111'));await fill('[aria-label="Floor level"]',JSON.stringify('3'));
 await evaluate(`document.querySelectorAll('.room-amenity-toggle')[1].click();document.querySelectorAll('.room-amenity-options input')[1].click()`);
 await delay(600);await send('Page.captureScreenshot',{format:'png'}).then(result=>writeFile('../tmp/edit-room-form.png',Buffer.from(result.data,'base64')));
 await click('Save changes');await waitFor(`!document.querySelector('dialog') && !!document.querySelector('[aria-label="Copy room 111"]')`,'edit saved');
 assert(await evaluate(`window.roomMediaCalls[0].mode==='EDIT_ROOM' && window.roomMediaCalls[0].numbers[0]==='111' && window.roomMediaCalls[0].floor==='3' && window.roomMediaCalls[0].media.length===1 && window.roomMediaCalls[0].amenityCodes.includes('BATHTUB')`),'Room details, photos and amenities save in one request');
 await click('Edit');await waitFor(`document.querySelector('dialog h2')?.textContent==='Edit room #111'`,'reopen');
 assert(await evaluate(`document.querySelector('[aria-label="Room numbers"]').value==='111' && document.querySelector('[aria-label="Floor level"]').value==='3' && Array.from(document.querySelectorAll('.room-amenity-options input')).every(el=>el.checked)`),'Reopening Edit restores the updated room details and individual amenities');
 await evaluate(`document.querySelector('[aria-label="Close room setup"]').click()`);await waitFor(`!document.querySelector('dialog')`,'close edit');
 await evaluate(`document.querySelector('[aria-label="Change status for room 111"]').parentElement.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:700,clientY:450}))`);
 await waitFor(`!!document.querySelector('.room-status-menu')`,'right-click menu');
 await evaluate(`(()=>{for(const [label,value] of [['Room status','OUT_OF_ORDER'],['Housekeeping status','DIRTY']]){const el=document.querySelector('[aria-label="'+label+'"]');Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(el,value);el.dispatchEvent(new Event('change',{bubbles:true}));}})()`);
 await send('Page.captureScreenshot',{format:'png'}).then(result=>writeFile('../tmp/room-status-context.png',Buffer.from(result.data,'base64')));
 await click('Save status');await waitFor(`!document.querySelector('.room-status-menu') && window.statusCalls.length===1`,'status saved');
 assert(await evaluate(`window.statusCalls[0].status==='OUT_OF_ORDER' && window.statusCalls[0].housekeepingStatus==='DIRTY'`),'Right-click controls save room status and housekeeping together');
 await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await evaluate(`document.querySelector('[aria-label="Change status for room 111"]').click()`);await waitFor(`!!document.querySelector('.room-status-menu')`,'status badge');
 assert(await evaluate(`(()=>{const r=document.querySelector('.room-status-menu').getBoundingClientRect();return r.left>=0 && r.right<=390 && r.top>=0 && r.bottom<=844})()`),'Status badge provides mobile access and keeps the controls inside the screen');
 await evaluate(`document.body.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))`);await waitFor(`!document.querySelector('.room-status-menu')`,'outside dismissal');
 assert(errors.length===0,'No browser runtime errors');await send('Browser.close');
}finally{ws?.close();chrome.kill();await server.close();}
