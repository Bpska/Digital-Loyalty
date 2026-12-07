import { createServer } from '../frontend/node_modules/vite/dist/node/index.js';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
const root = path.resolve('frontend');
process.chdir(root);
await mkdir(path.join(root, '.local'), { recursive: true });
await writeFile(path.join(root, '.local/profile-qa.html'), '<html><head><meta name="viewport" content="width=device-width, initial-scale=1.0"></head><body><div id="root"></div><script type="module" src="/./.local/profile-qa.jsx"></script></body></html>');
await writeFile(path.join(root, '.local/profile-qa.jsx'), await readFile('../tmp/copy-room-page-fixture.jsx','utf8'));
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
 await waitFor(`!!document.querySelector('[aria-label="Copy room 101"]')`,'source card');await evaluate(`document.querySelector('[aria-label="Copy room 101"]').click()`);
 await waitFor(`!!document.querySelector('.hotel-copy-room[open]')`,'copy dialog');await delay(550);
 await fill('[aria-label="Number of copies"]',JSON.stringify('2'));await fill('[aria-label="New room numbers"]',JSON.stringify('201'));await click('Create copies');
 assert(await evaluate(`window.copyCalls.length===0 && document.querySelector('[role="alert"]').textContent.includes('2 unique')`),'Mismatched copy count is rejected before creating rooms');
 await fill('[aria-label="New room numbers"]',JSON.stringify('201-202'));
 await send('Page.captureScreenshot',{format:'png'}).then(result=>writeFile('../tmp/copy-room-dialog.png',Buffer.from(result.data,'base64')));
 await click('Create copies');await waitFor(`!document.querySelector('dialog') && !!document.querySelector('[aria-label="Copy room 202"]')`,'copies created');
 assert(await evaluate(`window.copyCalls[0].sourceRoomId.endsWith('000010') && window.copyCalls[0].copies===2 && window.copyCalls[0].numbers.join(',')==='201,202'`),'Copy action submits source room, number of copies and unique room numbers');
 assert(await evaluate(`Array.from(document.querySelectorAll('button')).filter(b=>b.textContent.includes('Add photos and video')).length===2`),'Both new room cards show an upload reminder without inheriting source media');
 await evaluate(`Array.from(document.querySelectorAll('button')).find(b=>b.textContent.includes('Upload for room #201')).click()`);
 await waitFor(`document.querySelector('dialog h2')?.textContent.includes('#201')`,'individual room media');
 assert(await evaluate(`document.querySelectorAll('.room-photo-previews img').length===0 && !document.querySelector('.room-setup-amenities')`),'Copied room media opens empty and is independent of shared category amenities');
 for(const [selector,name,type] of [['.room-photo-upload input','bed.png','image/png'],['input[aria-label="Upload room video"]','walkthrough.mp4','video/mp4']])await evaluate(`(()=>{const input=document.querySelector(${JSON.stringify(selector)});const transfer=new DataTransfer();transfer.items.add(new File(['room media'],${JSON.stringify(name)},{type:${JSON.stringify(type)}}));input.files=transfer.files;input.dispatchEvent(new Event('change',{bubbles:true}));})()`);
 await click('Save changes');await waitFor(`!document.querySelector('dialog') && window.roomMediaCalls.length===1`,'room media saved');
 assert(await evaluate(`window.roomMediaCalls[0].mode==='ROOM_MEDIA' && window.roomMediaCalls[0].roomId==='copy-201' && window.roomMediaCalls[0].media.length===2`),'Photos and video save against the selected room');
 assert(await evaluate(`window.property.roomTypes[0].mediaAssets.length===1 && window.property.roomTypes[0].rooms.find(r=>r.number==='202').mediaAssets.length===0 && Array.from(document.querySelectorAll('button')).filter(b=>b.textContent.includes('Add photos and video')).length===1`),'Uploading removes only that room reminder and leaves the original and other copy unchanged');
 await send('Page.captureScreenshot',{format:'png'}).then(result=>writeFile('../tmp/copy-room-cards.png',Buffer.from(result.data,'base64')));
 await evaluate(`document.querySelector('[aria-label="Copy room 201"]').click()`);await waitFor(`!!document.querySelector('.hotel-copy-room[open]')`,'copy existing copy');
 await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await delay(600);
 assert(await evaluate(`document.querySelector('dialog').getBoundingClientRect().width<=390 && document.querySelector('dialog').getBoundingClientRect().height<=844`),'Copy dialog fits a mobile screen');
 await send('Page.captureScreenshot',{format:'png'}).then(result=>writeFile('../tmp/copy-room-mobile.png',Buffer.from(result.data,'base64')));
 await evaluate(`document.querySelector('[aria-label="Close copy room"]').click()`);await waitFor(`!document.querySelector('dialog')`,'close');
 assert(errors.length===0,'No browser runtime exceptions');await send('Browser.close');
}finally{ws?.close();chrome.kill();await server.close();}
