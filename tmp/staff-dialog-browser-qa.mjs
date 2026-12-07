import { createServer } from '../frontend/node_modules/vite/dist/node/index.js';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
const root = path.resolve('frontend');
process.chdir(root);
await mkdir(path.join(root, '.local'), { recursive: true });
await writeFile(path.join(root, '.local/profile-qa.html'), '<html><head><meta name="viewport" content="width=device-width, initial-scale=1.0"></head><body><div id="root"></div><script type="module" src="/./.local/profile-qa.jsx"></script></body></html>');
await writeFile(path.join(root, '.local/profile-qa.jsx'), await readFile('../tmp/staff-dialog-fixture.jsx','utf8'));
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
 const waitFor=async(expression,label)=>{for(let i=0;i<160;i++){if(await evaluate(expression))return;await delay(100);}throw Error('Timed out: '+label);};
 const fill=async(selector,valueExpression)=>evaluate(`(()=>{const el=document.querySelector(${JSON.stringify(selector)});if(!el)throw Error('Missing field');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,${valueExpression});el.dispatchEvent(new Event('input',{bubbles:true}));})()`);
 const fillLabel=async(label,valueExpression)=>evaluate(`(()=>{const el=[...document.querySelectorAll('dialog label')].find(el=>el.textContent.startsWith(${JSON.stringify(label)}))?.querySelector('input');if(!el)throw Error('Missing label');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,${valueExpression});el.dispatchEvent(new Event('input',{bubbles:true}));})()`);
 for(const category of ['CAFE','SALON','HOTEL']){
  await send('Page.navigate',{url:'http://127.0.0.1:5183/.local/profile-qa.html?category='+category});
  await waitFor(`document.body.innerText.includes('No staff panels yet')`,'staff page '+category);await click('Create staff panel');
  await waitFor(`!!document.querySelector('dialog[open]')`,'staff dialog');
  assert(await evaluate(`document.querySelector('dialog').getAnimations().some(animation=>animation.animationName==='business-search-panel-enter')`),category+' staff dialog slides in from the right');await delay(550);
  assert(await evaluate(`(()=>{const r=document.querySelector('dialog').getBoundingClientRect();return Math.abs(r.left+r.width/2-innerWidth/2)<2&&Math.abs(r.top+r.height/2-innerHeight/2)<2})()`),category+' staff dialog settles in the center');
  assert(await evaluate(`getComputedStyle(document.querySelector('dialog')).backgroundColor==='rgb(255, 255, 255)'&&getComputedStyle(document.querySelector('.staff-panel-submit')).backgroundColor==='rgb(17, 17, 17)'`),category+' staff form matches the default panel theme');
  assert(await evaluate(`window.catalog.every(group=>group.items.every(item=>!!document.querySelector('input[aria-label="Allow '+CSS.escape(item.label)+'"]')))`),category+' form keeps all relevant permission choices');
  await click('Cashier');await fill('[aria-label="Staff name"]',JSON.stringify('QA Cashier'));await fill('[aria-label="Login email"]',JSON.stringify('staff-qa@example.invalid'));await fill('[aria-label="Login password"]',JSON.stringify('Temporary-QA-Password-42'));
  await evaluate(`document.querySelector('[aria-label="Show password"]').click()`);
  assert(await evaluate(`document.querySelector('[aria-label="Login password"]').type==='text'`),category+' password visibility toggle works');
  await evaluate(`window.themeStore.getState().saveTheme({id:'qa-custom',navBg:'#082f49',sectionBg:'#0f172a',pageBg:'#020617',textColor:'#e2e8f0',mutedTextColor:'#94a3b8',borderColor:'#334155',accentColor:'#22d3ee',accentTextColor:'#082f49'})`);
  assert(await evaluate(`getComputedStyle(document.querySelector('dialog')).backgroundColor==='rgb(15, 23, 42)'&&getComputedStyle(document.querySelector('.staff-panel-submit')).backgroundColor==='rgb(34, 211, 238)'&&getComputedStyle(document.querySelector('[aria-label="Staff name"]')).color==='rgb(226, 232, 240)'`),category+' custom colors update the dialog and controls live');
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:700,deviceScaleFactor:1,mobile:true});await delay(150);
  assert(await evaluate(`(()=>{const r=document.querySelector('dialog').getBoundingClientRect();const a=document.querySelector('.staff-panel-actions').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&a.bottom<=innerHeight&&document.querySelector('.staff-panel-body').scrollHeight>document.querySelector('.staff-panel-body').clientHeight})()`),category+' mobile form scrolls with visible header and actions');
  if(category==='CAFE')await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true}).then(shot=>writeFile('../tmp/staff-dialog-custom-mobile.png',Buffer.from(shot.data,'base64')));
  await click('Create staff login');await waitFor(`!document.querySelector('dialog')&&!!window.savedPanel`,'staff save');
  assert(await evaluate(`window.savedPanel.staffName==='QA Cashier'&&window.savedPanel.allowedItems.length===1&&!document.body.innerText.includes('Temporary-QA-Password-42')`),category+' saving preserves credentials and exact selected permissions');
  await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1100,deviceScaleFactor:1,mobile:false});
  await click('Create staff panel');await waitFor(`!!document.querySelector('dialog[open]')`,'reopen');
  await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
  await waitFor(`!document.querySelector('dialog')`,'Escape closes dialog');
  assert(await evaluate(`document.body.style.overflow!=='hidden'`),category+' closing restores page scrolling');
 }
 assert(errors.length===0,'No browser runtime errors');
 await send('Browser.close');
} finally {ws?.close();chrome.kill();await server.close();}
