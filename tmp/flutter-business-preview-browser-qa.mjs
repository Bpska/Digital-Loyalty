import { createServer } from '../frontend/node_modules/vite/dist/node/index.js';
import { mkdir, writeFile, readFile, readdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
const root = path.resolve('frontend');
process.chdir(root);
await mkdir(path.join(root, '.local'), { recursive: true });
await writeFile(path.join(root, '.local/profile-qa.html'), '<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head><body><div id="root"></div><script type="module" src="/./.local/profile-qa.jsx"></script></body></html>');
await writeFile(path.join(root, '.local/profile-qa.jsx'), await readFile('../tmp/flutter-business-preview-fixture.jsx','utf8'));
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



 for(const category of ['SALON','CAFE']) {
 const label=category==='SALON'?'Salon':'Caf\u00e9'; const title=label+' customer app preview';
 const frameExpr=`document.querySelector('iframe[title="${title}"]')`;const docExpr=frameExpr+'.contentDocument';
 const flutterClick=async text=>evaluate(`(()=>{const d=${docExpr};const el=[...d.querySelectorAll('flt-semantics[role="button"]')].find(el=>el.textContent.trim()===${JSON.stringify(text)}||el.getAttribute('aria-label')===${JSON.stringify(text)});if(!el)throw Error('Missing Flutter button '+${JSON.stringify(text)});el.click();})()`);
 const dump=async()=>console.log(JSON.stringify(await evaluate(`(()=>{const d=${docExpr};return [...d.querySelectorAll('flt-semantics')].map(el=>({role:el.getAttribute('role'),label:el.getAttribute('aria-label'),text:el.childElementCount?null:el.textContent})).filter(x=>x.label||x.text);})()`)));
 await send('Page.navigate',{url:'http://127.0.0.1:5188/.local/profile-qa.html?business='+category});await waitFor(`document.body.textContent.includes('Business Identity')`,'editor');await click('Live App Preview');
 await waitFor(`document.querySelector('[data-mobile-preview-ready="true"]')!==null`,'actual Flutter '+category+' preview');await delay(2000);
 assert(await evaluate(`!!${docExpr}.querySelector('flutter-view')`),category+' embeds actual Flutter mobile screen');
 const expected=category==='SALON'?'/customer/salon/services':'/customer/dining/businesses/qa/menu';
 await waitFor(`window.previewMessages.some(m=>m.type==='request'&&m.path===${JSON.stringify(expected)})`,'business-specific saved data');
 assert(await evaluate(`!window.qaRequests.some(r=>r.url.includes('/public/hotels/'))`),category+' does not request hotel content');
 await send('Input.dispatchMouseEvent',{type:'mouseWheel',x:1150,y:700,deltaX:0,deltaY:520});await delay(1000);await dump();
 await send('Page.captureScreenshot',{format:'png'}).then(result=>writeFile('../tmp/flutter-'+category.toLowerCase()+'-preview.png',Buffer.from(result.data,'base64')));
 if(category==='SALON'){
  await flutterClick('Message to book');await delay(1000);
  assert(await evaluate(`window.previewMessages.some(m=>m.type==='request'&&m.path==='/customer/chat/threads'&&m.data.businessId==='qa')`),'Salon service enquiry opens real mobile chat through isolated preview');
 }else{
  await flutterClick('Enter Table Number');await delay(900);await send('Input.insertText',{text:'1'});await flutterClick('Unlock Menu');await delay(1600);await dump();
  assert(await evaluate(`window.previewMessages.some(m=>m.type==='request'&&m.path==='/customer/dining/resolve')`),'Cafe manual table selection loads actual saved menu');
  await send('Page.captureScreenshot',{format:'png'}).then(result=>writeFile('../tmp/flutter-cafe-menu-preview.png',Buffer.from(result.data,'base64')));
  await flutterClick('Add Signature Latte');await delay(700);
  const rect=await evaluate(`(()=>{const r=${frameExpr}.getBoundingClientRect();return {x:r.x+r.width/2,y:r.bottom-40};})()`);
  await send('Input.dispatchMouseEvent',{type:'mousePressed',...rect,button:'left',clickCount:1});await send('Input.dispatchMouseEvent',{type:'mouseReleased',...rect,button:'left',clickCount:1});await delay(1000);await dump();
  await evaluate(`(()=>{const d=${docExpr};const b=[...d.querySelectorAll('flt-semantics[role="button"]')].find(e=>e.textContent.trim().startsWith('Place Order'));if(!b)throw Error('Missing Place Order');b.click();})()`);await delay(1800);
  assert(await evaluate(`window.previewMessages.some(m=>m.type==='request'&&m.path==='/customer/dining/orders')`),'Cafe actual mobile cart submits a preview order');
  assert(await evaluate(`document.body.textContent.includes('No real order was created')`),'Cafe preview order confirms without creating live records');
  await send('Page.captureScreenshot',{format:'png'}).then(result=>writeFile('../tmp/flutter-cafe-order-preview.png',Buffer.from(result.data,'base64')));

 }
 await click('Business Identity');await evaluate(`(()=>{const e=document.querySelector('textarea');Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(e,'Unsaved business description');e.dispatchEvent(new Event('input',{bubbles:true}));})()`);await delay(800);
 assert(await evaluate(`window.saved===null&&document.querySelector('textarea').value==='Unsaved business description'`),category+' draft edits stay unsaved');
 await click('Hide');assert(await evaluate(`${frameExpr}===null`),category+' Hide closes preview');await click('Preview');await waitFor(`document.querySelector('[data-mobile-preview-ready="true"]')!==null`,'reopened '+category);
 assert(await evaluate(`window.qaRequests.every(r=>r.method==='get')`),category+' preview creates no live orders, bookings or messages');
 }
 assert(errors.length===0,'No browser runtime errors');
 await send('Browser.close');
}finally{ws?.close();chrome.kill();await server.close();}
