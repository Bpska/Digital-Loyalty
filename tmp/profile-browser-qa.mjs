import { createServer } from '../frontend/node_modules/vite/dist/node/index.js';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
const root = path.resolve('frontend');
process.chdir(root);
await mkdir(path.join(root, '.local'), { recursive: true });
await writeFile(path.join(root, '.local/profile-qa.html'), '<html><head><meta name="viewport" content="width=device-width, initial-scale=1.0"></head><body><div id="root"></div><script type="module" src="/./.local/profile-qa.jsx"></script></body></html>');
await writeFile(path.join(root, '.local/profile-qa.jsx'), `
import React from 'react'; import { createRoot } from 'react-dom/client'; import { BrowserRouter } from 'react-router-dom';
import '/src/index.css'; import Editor from '/src/modules/settings/pages/HeyLanePageEditor.jsx';
import { httpClient } from '/src/core/api/httpClient.js'; import { useAuthStore } from '/src/shared/store/authStore.js';
const user = { id:'qa', businessId:'qa', phone:'+919876543210', business:{ id:'qa', name:'Studio Bloom Salon', category:'SALON' }};
useAuthStore.setState({user, fetchCurrentUser:async()=>{}});
window.saved = null;
httpClient.defaults.adapter = async config => {
 let data = {};
 if (config.url === '/branches') data = [{id:'qa-branch', name:'Studio Bloom Salon', business:user.business, isPrimary:true, addressLine1:'Patia Main Road', city:'Bhubaneswar', state:'Odisha', postalCode:'751024', latitude:20.3539, longitude:85.8203, metadata:{tagline:'Your everyday beauty ritual',description:'Hair, beauty and wellness in a calm, welcoming space.',coverPhotos:['http://127.0.0.1:5183/salon_interior_illustration.png'], openingHours:Object.fromEntries(['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'].map(day=>[day,{open:'09:00',close:'21:00',closed:day==='Sunday'}]))}}];
 if (config.url.includes('vibe')) data={overallScore:4.8,totalReviews:12,recommendationRate:98,reviews:[{guestName:'Priya',rating:5,comment:'Lovely service.'}]};
 if (config.url.includes('upload-media')) {window.uploaded=JSON.parse(config.data);data={url:'/uploads/qa-logo.png'};}
 if (config.method==='patch' && config.url.includes('/branches/')) {window.saved=JSON.parse(config.data);data={id:'qa-branch'};}
 return {data,status:200,statusText:'OK',headers:{},config};
};
createRoot(document.getElementById('root')).render(<BrowserRouter><Editor /></BrowserRouter>);
`);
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
 await send('Page.navigate',{url:'http://127.0.0.1:5183/.local/profile-qa.html'});
 for(let i=0;i<80;i++){if(await evaluate(`document.body.innerText.includes('Business Identity')`))break;await delay(250);}
 assert(await evaluate(`document.body.innerText.includes('Business Identity') && document.body.innerText.includes('Exact business location')`),'Identity includes map location picker');
 assert(await evaluate(`![...document.querySelectorAll('button')].some(el=>['Location','Vibe & Offers'].includes(el.textContent.trim()))`),'Duplicate location and offers tabs removed');
 for(let i=0;i<80;i++) {if(await evaluate(`!!document.querySelector('.gm-style')`))break;await delay(250);}
 assert(await evaluate(`!!document.querySelector('.gm-style') && !document.querySelector('.gm-err-content')`),'Google Maps JavaScript loads with supplied key');
 const mapRect = await evaluate(`(()=>{const r=document.querySelector('[aria-label="Select exact business location on Google Maps"]').getBoundingClientRect();return {x:r.x+r.width/2+80,y:r.y+r.height/2};})()`);
 await evaluate(`document.querySelector('[aria-label="Select exact business location on Google Maps"]').scrollIntoView({block:'center'})`);await delay(200);
 const mapClick = await evaluate(`(()=>{const r=document.querySelector('[aria-label="Select exact business location on Google Maps"]').getBoundingClientRect();return {x:r.x+r.width/2+80,y:r.y+r.height/2};})()`);
 await send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...mapClick});await send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...mapClick});await delay(700);
 await click('Save Changes');await delay(100);
 assert(await evaluate(`typeof window.saved?.latitude==='number' || typeof window.saved?.longitude==='number'`),'Clicking Google Map saves selected coordinates');
 await evaluate(`window.scrollTo(0,0)`);
 await click('Hours');await delay(100);
 assert(await evaluate(`document.querySelectorAll('input[type=time]').length===12`),'Hours show six open days and one closed day');
 await click('Copy Monday to all days');await delay(100);
 assert(await evaluate(`document.querySelectorAll('input[type=time]').length===14`),'Copy Monday opens all seven days');
 assert(await evaluate(`document.querySelector('input[type=time]').getBoundingClientRect().width < 150`),'Time fields stay compact');
 await click('Live App Preview');await delay(100);
 assert(await evaluate(`document.body.innerText.includes('Studio Bloom Salon') && !document.body.innerText.includes('640') && !document.body.innerText.includes('filter coffee')`),'Preview uses salon profile without fabricated cafe content');
 assert(await evaluate(`(()=>{const phone=document.querySelector('[aria-label="Customer app preview"]');const details=[...document.querySelectorAll('h2')].find(el=>el.textContent==='See your business come to life');return phone.getBoundingClientRect().left > details.getBoundingClientRect().left;})()`),'Phone preview is on the right');
 let screenshot=await send('Page.captureScreenshot',{format:'png'});await writeFile('../tmp/profile-preview-desktop.png',Buffer.from(screenshot.data,'base64'));
 await click('Save Changes');await delay(200);
 assert(await evaluate(`window.saved?.metadata.openingHours.Sunday.closed === false && window.saved.metadata.storefrontName==='Studio Bloom Salon'`),'Save persists edited hours and profile metadata');
 await click('Business Identity');await delay(500);
 const input=await send('DOM.getDocument');const node=await send('DOM.querySelector',{nodeId:input.root.nodeId,selector:'input[aria-label="Upload business logo"]'});
 await send('DOM.setFileInputFiles',{nodeId:node.nodeId,files:[path.resolve('public/salon_interior_illustration.png')]});await delay(500);
 assert(await evaluate(`!!window.uploaded?.dataUrl.startsWith('data:image/png;base64,')`),'Device logo uses backend upload endpoint');
 await click('Save Changes');await delay(200);
 assert(await evaluate(`window.saved?.metadata.logoUrl==='/uploads/qa-logo.png'`),'Save persists uploaded logo URL');
 await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await click('Hours');await delay(200);
 assert(await evaluate(`document.documentElement.scrollWidth<=window.innerWidth`),'Hours fit mobile viewport');
 screenshot=await send('Page.captureScreenshot',{format:'png'});await writeFile('../tmp/profile-hours-mobile.png',Buffer.from(screenshot.data,'base64'));
 assert(errors.length===0,'No browser runtime exceptions');
 await send('Browser.close');
} finally {ws?.close();chrome.kill();await server.close();}
