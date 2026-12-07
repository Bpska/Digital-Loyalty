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
import '/src/index.css'; import Editor from '/src/modules/salon/pages/SalonDashboardPage.jsx';
import { httpClient } from '/src/core/api/httpClient.js'; import { useAuthStore } from '/src/shared/store/authStore.js';
const user = { id:'qa', businessId:'qa', phone:'+919876543210', business:{ id:'qa', name:'Studio Bloom Salon', category:'SALON' }};
useAuthStore.setState({user, fetchCurrentUser:async()=>{}});
window.saved=null;localStorage.setItem('klyro_salon_bookings',JSON.stringify(Array.from({length:4},(_,i)=>({id:'qa-'+i,customerName:'Salon client',serviceName:'Hair cut',serviceCategory:'Hair Care',amount:148,bookingDate:new Date().toISOString().slice(0,10),bookingTime:'11:00 AM',status:'COMPLETED'}))));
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
 for(let i=0;i<80;i++){if(await evaluate(`document.body.innerText.includes('Recent Appointments')`))break;await delay(250);}
 assert(await evaluate(`(()=>{const headings=[...document.querySelectorAll('h2')];const glance=headings.find(el=>el.textContent.includes('at a Glance')).parentElement;const staff=headings.find(el=>el.textContent.includes('Stylist & Staff Status')).parentElement.parentElement;const recent=document.querySelector('aside[aria-label="Recent appointments"]');return Math.abs(glance.getBoundingClientRect().top-staff.getBoundingClientRect().top)<2 && glance.getBoundingClientRect().left>staff.getBoundingClientRect().left && glance.getBoundingClientRect().top>recent.getBoundingClientRect().bottom;})()`),'Today at a Glance occupies the marked lower-right position beside the staff card');
 console.log(await evaluate(`(()=>{const a=document.querySelector('aside[aria-label="Recent appointments"]');const t=[...document.querySelectorAll('h2')].find(el=>el.textContent.includes('Top Services')).parentElement.parentElement;return {aside:a.getBoundingClientRect().toJSON(),card:a.firstElementChild.getBoundingClientRect().toJSON(),top:t.getBoundingClientRect().toJSON()};})()`));
 const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});await writeFile('../tmp/dashboard-large-debug.png',Buffer.from(shot.data,'base64'));
 assert(await evaluate(`(()=>{const aside=document.querySelector('aside[aria-label="Recent appointments"]');const top=[...document.querySelectorAll('h2')].find(el=>el.textContent.includes('Top Services')).parentElement.parentElement;const card=aside.firstElementChild;return aside.getBoundingClientRect().height>600 && Math.abs(aside.getBoundingClientRect().bottom-top.getBoundingClientRect().bottom)<2 && Math.abs(card.getBoundingClientRect().height-aside.getBoundingClientRect().height)<2;})()`),'Recent Appointments fills the full marked height through the first analytics row');
 assert(await evaluate(`document.querySelectorAll('[aria-label="Recent appointment list"] button[aria-label^="View appointment"]').length===4`),'Readable appointment cards remain keyboard accessible');
 let screenshot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});await writeFile('../tmp/salon-dashboard-stack.png',Buffer.from(screenshot.data,'base64'));
 await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await delay(200);
 assert(await evaluate(`document.documentElement.scrollWidth<=window.innerWidth`),'Stacked dashboard fits mobile viewport');
 assert(errors.length===0,'No browser runtime exceptions');
 await send('Browser.close');
} finally {ws?.close();chrome.kill();await server.close();}
