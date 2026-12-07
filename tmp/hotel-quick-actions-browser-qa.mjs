import { createServer } from '../frontend/node_modules/vite/dist/node/index.js';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
const root = path.resolve('frontend');
process.chdir(root);
await mkdir(path.join(root, '.local'), { recursive: true });
await writeFile(path.join(root, '.local/profile-qa.html'), '<html><head><meta name="viewport" content="width=device-width, initial-scale=1.0"></head><body><div id="root"></div><script type="module" src="/./.local/profile-qa.jsx"></script></body></html>');
await writeFile(path.join(root, '.local/profile-qa.jsx'), await readFile('../tmp/hotel-quick-actions-fixture.jsx','utf8'));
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
 await waitFor(`!!document.querySelector('[aria-label="Hotel Quick Actions"]')`,'hotel dashboard');await evaluate(`document.querySelector('[aria-label="Hotel Quick Actions"]').click()`);
 await waitFor(`!!document.getElementById('hotel-dashboard-quick-actions')`,'quick actions');
 assert(await evaluate(`document.getElementById('hotel-dashboard-quick-actions').getBoundingClientRect().width>=370`),'Quick Actions has a stable full dropdown width');
 assert(await evaluate(`(()=>{const buttons=[...document.querySelectorAll('.hotel-quick-actions-primary > button')];const heights=buttons.map(el=>el.getBoundingClientRect().height);return buttons.length===6 && Math.max(...heights)-Math.min(...heights)<1 && buttons.every(el=>{const label=el.querySelector('span').getBoundingClientRect(),r=el.getBoundingClientRect();return label.left>=r.left && label.right<=r.right && label.bottom<=r.bottom;})})()`),'Six action cards have equal heights with labels contained inside their own cards');
 assert(await evaluate(`Array.from(document.querySelectorAll('.hotel-quick-actions-secondary button')).every(el=>el.getBoundingClientRect().height>=44 && el.querySelector('svg').getBoundingClientRect().width>=13)`),'Operations shortcuts align their icons and labels consistently');
 await send('Page.captureScreenshot',{format:'png'}).then(result=>writeFile('../tmp/hotel-quick-actions-desktop.png',Buffer.from(result.data,'base64')));
 await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await delay(500);
 console.log(await evaluate(`(()=>{const r=document.getElementById('hotel-dashboard-quick-actions').getBoundingClientRect(),b=document.querySelector('[aria-label=\"Hotel Quick Actions\"]').getBoundingClientRect();return {left:r.left,right:r.right,buttonLeft:b.left,buttonRight:b.right,body:document.body.scrollWidth}})()`));
 await send('Page.captureScreenshot',{format:'png'}).then(result=>writeFile('../tmp/hotel-quick-actions-mobile.png',Buffer.from(result.data,'base64')));
 assert(await evaluate(`(()=>{const r=document.getElementById('hotel-dashboard-quick-actions').getBoundingClientRect();return r.left>=0 && r.right<=390})()`),'Quick Actions fits inside the mobile viewport');
 assert(await evaluate(`Array.from(document.querySelectorAll('.hotel-quick-actions-primary button')).every(el=>el.scrollWidth<=el.clientWidth)`),'Mobile action labels do not overflow their buttons');
 await send('Page.captureScreenshot',{format:'png'}).then(result=>writeFile('../tmp/hotel-quick-actions-mobile.png',Buffer.from(result.data,'base64')));
 assert(errors.length===0,'No browser runtime errors');await send('Browser.close');
}finally{ws?.close();chrome.kill();await server.close();}
