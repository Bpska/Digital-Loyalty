import { createServer } from '../frontend/node_modules/vite/dist/node/index.js';
import { mkdir, writeFile, readFile, readdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
const root = path.resolve('frontend');
process.chdir(root);
await mkdir(path.join(root, '.local'), { recursive: true });
await writeFile(path.join(root, '.local/profile-qa.html'), '<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head><body><div id="root"></div><script type="module" src="/./.local/profile-qa.jsx"></script></body></html>');
await writeFile(path.join(root, '.local/profile-qa.jsx'), await readFile('../tmp/flutter-hotel-preview-fixture.jsx','utf8'));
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



 await send('Page.navigate',{url:'http://127.0.0.1:5188/.local/profile-qa.html'});await waitFor(`document.body.textContent.includes('Business Identity')`,'editor');await click('Live App Preview');
 await waitFor(`document.querySelector('[data-mobile-preview-ready="true"]')!==null`,'actual Flutter preview');
 await delay(2500);
 const docExpr = `document.querySelector('iframe[title="Hotel customer app preview"]').contentDocument`;
 const flutterClick=async text=>evaluate(`(()=>{const d=${docExpr};const el=[...d.querySelectorAll('flt-semantics[role="button"]')].find(el=>el.textContent.trim()===${JSON.stringify(text)}||el.getAttribute('aria-label')===${JSON.stringify(text)});if(!el)throw Error('Missing Flutter button '+${JSON.stringify(text)});el.click();})()`);
 const dump=async()=>console.log(JSON.stringify(await evaluate(`(()=>{const d=${docExpr};return [...d.querySelectorAll('flt-semantics')].map(el=>({role:el.getAttribute('role'),label:el.getAttribute('aria-label'),text:el.childElementCount?null:el.textContent})).filter(x=>x.label||x.text);})()`)));
 assert(await evaluate(`!!${docExpr}.querySelector('flutter-view')`),'Hotel profile embeds the actual compiled Flutter app');
 await flutterClick('See all 1 photos & videos');await delay(1200);await dump();
 await send('Page.captureScreenshot',{format:'png'}).then(result=>writeFile('../tmp/flutter-hotel-preview-gallery.png',Buffer.from(result.data,'base64')));
 // Reload only the iframe to return to the profile for independent room tests.
 await evaluate(`document.querySelector('iframe[title="Hotel customer app preview"]').contentWindow.location.reload()`);await waitFor(`document.querySelector('[data-mobile-preview-ready="true"]')!==null`,'preview reload');await delay(2000);
 await flutterClick('Select Room');await delay(2500);await dump();
 await flutterClick('Reserve Room (Pay at Hotel)');await delay(1500);await dump();
 const fillFlutter=async(label,value)=>evaluate(`(()=>{const d=${docExpr};const el=d.querySelector('input[aria-label="'+${JSON.stringify(label)}+'"]');if(!el)throw Error('Missing Flutter field');el.focus();Object.getOwnPropertyDescriptor(el.ownerDocument.defaultView.HTMLInputElement.prototype,'value').set.call(el,${JSON.stringify(value)});el.dispatchEvent(new el.ownerDocument.defaultView.Event('input',{bubbles:true}));})()`);
 const tap=async(x,y)=>{await send('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',clickCount:1});await send('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',clickCount:1});};
 await tap(1100,624);await send('Input.insertText',{text:'Preview Guest'});await tap(1100,676);await send('Input.insertText',{text:'9876543210'});await delay(1200);
 await flutterClick('Reserve Room (Pay at Hotel)');await delay(2500);
 console.log('BOOK_REQUESTS',await evaluate(`window.previewMessages.filter(m=>m.type==='request').map(m=>({path:m.path,method:m.method}))`));
 assert(await evaluate(`window.previewMessages.some(m=>m.type==='request'&&m.path.endsWith('/book'))`),'Actual mobile booking form submits through preview-only bridge');
 await send('Page.captureScreenshot',{format:'png'}).then(result=>writeFile('../tmp/flutter-hotel-preview-booking.png',Buffer.from(result.data,'base64')));
 await click('Business Identity');await evaluate(`(()=>{const e=[...document.querySelectorAll('textarea')][0];Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(e,'Unsaved live hotel description');e.dispatchEvent(new Event('input',{bubbles:true}));})()`);
 await delay(800);
 assert(await evaluate(`window.previewMessages.some(m=>m.type==='rendered')&&window.saved===null`),'Draft updates do not save or refresh the owner page');
 await click('Hide');assert(await evaluate(`document.querySelector('iframe[title="Hotel customer app preview"]')===null`),'Top Hide button closes the actual app preview');await click('Preview');await delay(3000);
 assert(await evaluate(`document.querySelector('[data-mobile-preview-ready="true"]')!==null`),'Top Preview button restores the actual app preview');
 // A mobile source change must replace only the iframe, preserving unsaved owner edits.
 await evaluate(`window.ownerPageMarker='preserved';window.originalPreviewSrc=document.querySelector('iframe[title="Hotel customer app preview"]').src`);
 const sourceFile='../mobile/customer_app/lib/main_owner_preview.dart';const source=await readFile(sourceFile,'utf8');
 try {
  await writeFile(sourceFile,source+'\n// Owner preview source watcher verification.\n');
  await waitFor(`window.ownerPageMarker==='preserved'&&document.querySelector('iframe[title="Hotel customer app preview"]')?.src!==window.originalPreviewSrc&&document.querySelector('[data-mobile-preview-ready="true"]')!==null`,'automatic Flutter source rebuild');
  assert(await evaluate(`document.querySelector('textarea')?.value==='Unsaved live hotel description'`),'Mobile UI source rebuild preserves the owner page and unsaved draft');
 } finally {await writeFile(sourceFile,source);}
 console.log(await evaluate(`window.previewMessages.filter(m=>m.type==='request').map(m=>({path:m.path,method:m.method}))`));
 await send('Page.captureScreenshot',{format:'png'}).then(result=>writeFile('../tmp/flutter-hotel-preview-rooms.png',Buffer.from(result.data,'base64')));
 assert(await evaluate(`window.qaRequests.every(r=>['get','head'].includes(r.method))`),'Preview has made no real data mutations');
 assert(errors.length===0,'No parent browser runtime errors');
 await send('Browser.close');
}finally{ws?.close();chrome.kill();await server.close();}
