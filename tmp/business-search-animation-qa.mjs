import { createServer } from '../frontend/node_modules/vite/dist/node/index.js';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
const root = path.resolve('frontend');
process.chdir(root);
await mkdir(path.join(root, '.local'), { recursive: true });
await writeFile(path.join(root, '.local/profile-qa.html'), '<html><head><meta name="viewport" content="width=device-width, initial-scale=1.0"></head><body><div id="root"></div><script type="module" src="/./.local/profile-qa.jsx"></script></body></html>');
await writeFile(path.join(root, '.local/profile-qa.jsx'), await readFile('../tmp/command-theme-fixture.jsx','utf8'));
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


 for(const category of ['SALON','HOTEL','CAFE']){
 console.log('Checking '+category);
 await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
 await send('Page.navigate',{url:'http://127.0.0.1:5183/.local/profile-qa.html?intro=none&category='+category});
 await waitFor(`!!document.querySelector('header') && !!window.themeStore`,'cafe dashboard');
 for(const [width,height]of [[1440,1050],[390,844]]){
  await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<600});
  await evaluate(`window.dispatchEvent(new CustomEvent('heylane_open_command_palette'))`);
  await waitFor(`!!document.querySelector('.command-panel')`,'search open');
  assert(await evaluate(`(()=>{const panel=document.querySelector('.command-panel'),animation=panel.getAnimations().find(animation=>animation.animationName==='business-search-panel-enter');if(!animation)return false;window.panelEntrance=animation;animation.pause();animation.currentTime=0;return panel.getBoundingClientRect().left>=innerWidth;})()`),'Search begins outside the right edge at '+width+'px');
  await evaluate(`window.panelEntrance.currentTime=160`);await delay(50);
  assert(await evaluate(`(()=>{const bounds=document.querySelector('.command-panel').getBoundingClientRect();return bounds.left>(innerWidth-bounds.width)/2 && bounds.left<innerWidth;})()`),'Search moves smoothly from the right toward the center at '+width+'px');
  await evaluate(`window.panelEntrance.finish()`);
  assert(await evaluate(`(()=>{const bounds=document.querySelector('.command-panel').getBoundingClientRect();return Math.abs(bounds.left+bounds.width/2-document.documentElement.clientWidth/2)<1 && Math.abs(bounds.top+bounds.height/2-innerHeight/2)<1 && document.documentElement.scrollWidth<=innerWidth;})()`),'Search settles in the center without horizontal overflow at '+width+'px');
  await delay(100);
  assert(await evaluate(`document.querySelector('.business-command-palette').scrollLeft===0 && document.activeElement===document.querySelector('[role="combobox"]')`),'Autofocus does not shift the animated panel');
  await evaluate(`document.querySelector('.command-close').click()`);await delay(30);
 }
 await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
 await evaluate(`window.dispatchEvent(new CustomEvent('heylane_open_command_palette'))`);await waitFor(`!!document.querySelector('.command-panel')`,'reduced motion');
 assert(await evaluate(`getComputedStyle(document.querySelector('.command-panel')).animationName==='none'`),'Reduced-motion preference opens the panel without animation');
 }
 assert(errors.length===0,'No search animation runtime exceptions');
 await send('Browser.close');
} finally {ws?.close();chrome.kill();await server.close();}
