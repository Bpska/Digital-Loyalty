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
const user = { id:'qa', businessId:'qa', phone:'+919876543210', business:{ id:'qa', name:'Studio Bloom Salon', category:new URLSearchParams(location.search).get('category') || 'SALON' }};
useAuthStore.setState({user, fetchCurrentUser:async()=>{}});
window.saved = null;
httpClient.defaults.adapter = async config => {
 let data = {};
 if (config.url === '/branches') data = [{id:'qa-branch', name:'Studio Bloom Salon', business:user.business, isPrimary:true, addressLine1:'Patia Main Road', city:'Bhubaneswar', state:'Odisha', postalCode:'751024', latitude:20.3539, longitude:85.8203, metadata:{tagline:'Your everyday beauty ritual',description:'Hair, beauty and wellness in a calm, welcoming space.',coverPhotos:['http://127.0.0.1:5187/salon_interior_illustration.png'], openingHours:Object.fromEntries(['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'].map(day=>[day,{open:'09:00',close:'21:00',closed:day==='Sunday'}]))}}];
 if (config.url.includes('vibe')) data={overallScore:4.8,totalReviews:12,recommendationRate:98,reviews:[{guestName:'Priya',rating:5,comment:'Lovely service.'}]};
 if (config.url.includes('upload-media')) {window.uploaded=JSON.parse(config.data);data={url:'/uploads/qa-logo.png'};}
 if (config.method==='patch' && config.url.includes('/branches/')) {window.saved=JSON.parse(config.data);data={id:'qa-branch'};}
 return {data,status:200,statusText:'OK',headers:{},config};
};
createRoot(document.getElementById('root')).render(<BrowserRouter><Editor /></BrowserRouter>);
`);
const server = await createServer({ root, server: { port: 5187, host: '127.0.0.1', strictPort: true }, logLevel: 'error' });
await server.listen();
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--disable-gpu','--disable-background-timer-throttling','--disable-renderer-backgrounding', '--no-first-run', '--remote-debugging-port=9231', `--user-data-dir=${path.resolve('../tmp/photo-layout-chrome-qa')}`, 'about:blank'], {windowsHide:true,stdio:'ignore'});
const delay = ms => new Promise(resolve=>setTimeout(resolve,ms));
let ws;
try {
 let tabs;
 for(let i=0;i<40;i++){try{tabs=await (await fetch('http://127.0.0.1:9231/json')).json();break;}catch{await delay(250);}}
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
 const waitFor=async expression=>{for(let i=0;i<160;i++){if(await evaluate(expression))return;await delay(100);}throw Error('Timed out waiting for editor');};
 for(const category of ['HOTEL','CAFE','SALON']){
  await send('Page.navigate',{url:'http://127.0.0.1:5187/.local/profile-qa.html?category='+category});
  await waitFor(`document.body.textContent.includes('Business Identity')`);
  const wide=await evaluate(`document.querySelector('[data-profile-tabs]').getBoundingClientRect().width`);
  await click('Preview');await waitFor(`!!document.querySelector('[data-profile-preview]')`);await delay(200);
  assert(await evaluate(`(()=>{const t=document.querySelector('[data-profile-tabs]').getBoundingClientRect(),p=document.querySelector('[data-profile-preview]').getBoundingClientRect();return t.width<${wide}*.75 && Math.abs(t.top-p.top)<2 && p.left>t.right && document.querySelector('[data-profile-tabs]').querySelectorAll('button').length===7;})()`),category+' tabs occupy the left editing column and preview aligns at their top right');
  if(category==='HOTEL')await send('Page.captureScreenshot',{format:'png'}).then(result=>writeFile('../tmp/profile-compact-tabs-top-preview.png',Buffer.from(result.data,'base64')));
  await click('Live App Preview');await delay(200);
  assert(await evaluate(`(()=>{const t=document.querySelector('[data-profile-tabs]').getBoundingClientRect(),p=document.querySelector('[data-profile-preview]').getBoundingClientRect();return Math.abs(t.top-p.top)<2 && p.left>t.right;})()`),category+' dedicated Live App Preview retains the same top-aligned layout');
  await click('Photos');await delay(150);
  assert(await evaluate(`document.querySelector('[aria-label="Cover photos"]').getBoundingClientRect().top<document.querySelector('[aria-label="Highlight photos"]').getBoundingClientRect().top`),category+' photo upload ordering is preserved');
 }
 await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await delay(250);
 assert(await evaluate(`document.documentElement.scrollWidth<=window.innerWidth`),'Profile layout fits the mobile viewport');
 assert(errors.length===0,'No browser runtime errors');await send('Browser.close');
}finally{ws?.close();chrome.kill();await server.close();}
