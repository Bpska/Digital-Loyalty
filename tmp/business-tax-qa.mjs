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
window.saved = null; window.taxConfig = { registration:'UNREGISTERED',stateCode:'21',gstin:'',defaultGstRate:0,priceIncludesTax:false,configured:false }; window.taxSaves = 0;
httpClient.defaults.adapter = async config => {
 let data = {};
 if (config.url==='/business/setup/tax') { if(config.method==='patch'){window.taxConfig={...JSON.parse(config.data),configured:true};window.taxSaves++;} data=window.taxConfig; }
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
 await click('Tax & GST');await delay(200);
 assert(await evaluate(`!!document.querySelector('[aria-label="GST registration"]')`),'Tax settings are editable inside Business Profile');
 const setField=async(label,value)=>{await evaluate(`(()=>{const field=document.querySelector('[aria-label="'+${JSON.stringify(label)}+'"]');const proto=field.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(field,${JSON.stringify(value)});field.dispatchEvent(new Event(field.tagName==='SELECT'?'change':'input',{bubbles:true}));})()`);await delay(100);};
 await setField('GST registration','REGULAR');
 await setField('GSTIN','21ABCDE1234F1Z5');
 await setField('Default service GST percentage','18');
 assert(await evaluate(`document.body.innerText.includes('1,180.00')`),'Exclusive GST example adds the saved rate');
 await setField('State of registration','29');await click('Save Tax & GST');await delay(100);
 assert(await evaluate(`window.taxSaves===0 && document.body.innerText.includes('selected state code')`),'Mismatched GSTIN/state cannot be saved');
 await setField('State of registration','21');await click('Save Changes');await delay(200);
 assert(await evaluate(`window.taxSaves===1 && window.taxConfig.defaultGstRate===18 && window.taxConfig.gstin==='21ABCDE1234F1Z5' && window.saved===null`),'Header saves tax configuration to its backend endpoint');
 await click('Contact');await click('Tax & GST');await delay(200);
 assert(await evaluate(`document.querySelector('[aria-label="Default service GST percentage"]').value==='18'`),'Saved business GST reloads when returning to the tab');
 await setField('Service pricing','INCLUSIVE');
 assert(await evaluate(`document.body.innerText.includes('847.46') && document.body.innerText.includes('152.54')`),'Inclusive price preview extracts GST without increasing the price');
 await click('Save Tax & GST');await delay(150);
 assert(await evaluate(`window.taxConfig.priceIncludesTax===true`),'Inclusive pricing preference persists');
 let screenshot=await send('Page.captureScreenshot',{format:'png'});await writeFile('../tmp/business-tax-desktop.png',Buffer.from(screenshot.data,'base64'));
 await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await delay(200);
 assert(await evaluate(`document.documentElement.scrollWidth<=window.innerWidth`),'Tax form fits the mobile viewport');
 screenshot=await send('Page.captureScreenshot',{format:'png'});await writeFile('../tmp/business-tax-mobile.png',Buffer.from(screenshot.data,'base64'));
 assert(errors.length===0,'No browser runtime exceptions');
 await send('Browser.close');
} finally {ws?.close();chrome.kill();await server.close();}
